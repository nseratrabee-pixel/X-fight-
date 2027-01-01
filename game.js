/* ================================================
   XFight 3D — نظام القتال، الحفظ، الذكاء الاصطناعي والمؤثرات
   ================================================ */

const game = {
  mode: 'menu',
  stage: 1,
  fighters: [],
  effects: [],
  projectiles: [],
  running: false,
  battleEnded: false,
  timer: GAME_CONST.ROUND_TIME,
  timerAccum: 0,
  aiTimer: 0,
  aiAction: null,
  lastReward: 0,
  enemyConfig: null
};

// ============ الحفظ والإدارة ============
function getSave() {
  try {
    const raw = localStorage.getItem(GAME_CONST.STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Object.assign({}, DEFAULT_SAVE, parsed);
    }
  } catch (e) {}
  return Object.assign({}, DEFAULT_SAVE);
}

function setSave(data) {
  try {
    localStorage.setItem(GAME_CONST.STORAGE_KEY, JSON.stringify(data));
  } catch (e) {}
}

function getGold() { return getSave().gold || 0; }
function setGold(val) { const s = getSave(); s.gold = Math.max(0, Math.round(val)); setSave(s); }
function addGold(val) { setGold(getGold() + val); }

function getOwnedFighters() {
  const s = getSave();
  return Array.isArray(s.owned) ? s.owned : ['aws_legend', 'zill_dark'];
}

function ownFighter(id) {
  const s = getSave();
  if (!Array.isArray(s.owned)) s.owned = ['aws_legend', 'zill_dark'];
  if (!s.owned.includes(id)) s.owned.push(id);
  setSave(s);
}

function getCurrentFighter() {
  const s = getSave();
  const id = s.currentFighter || 'aws_legend';
  if (FIGHTERS_DATA[id] && !FIGHTERS_DATA[id].lockedLegacy) return id;
  return 'aws_legend';
}

function setCurrentFighter(id) {
  const s = getSave();
  s.currentFighter = id;
  setSave(s);
}

function getUpgradeAtk() { return getSave().upgradeAtk || 1; }
function getUpgradeHp() { return getSave().upgradeHp || 1; }
function getMaxStage() { return getSave().maxStage || 1; }
function getPlayerName() { return getSave().playerName || ''; }

// ============ نظام القلوب ============
function regenHearts() {
  const s = getSave();
  if (s.hearts >= HEARTS.MAX) {
    s.heartsLastRegen = null;
    setSave(s);
    return;
  }
  const now = Date.now();
  if (!s.heartsLastRegen) {
    s.heartsLastRegen = now;
    setSave(s);
    return;
  }
  const elapsed = now - s.heartsLastRegen;
  const gained = Math.floor(elapsed / HEARTS.REGEN_MS);
  if (gained > 0) {
    s.hearts = Math.min(HEARTS.MAX, (s.hearts || 0) + gained);
    s.heartsLastRegen = s.hearts >= HEARTS.MAX ? null : (s.heartsLastRegen + gained * HEARTS.REGEN_MS);
    setSave(s);
  }
}

function getHearts() {
  regenHearts();
  const s = getSave();
  return typeof s.hearts === 'number' ? s.hearts : HEARTS.MAX;
}

function useHeart() {
  const s = getSave();
  if ((s.hearts || 0) <= 0) return false;
  s.hearts -= 1;
  if (!s.heartsLastRegen) s.heartsLastRegen = Date.now();
  setSave(s);
  return true;
}

function addHeart(count) {
  const s = getSave();
  s.hearts = Math.min(HEARTS.MAX, (s.hearts || 0) + (count || 1));
  if (s.hearts >= HEARTS.MAX) s.heartsLastRegen = null;
  setSave(s);
}
// ============ المؤثرات البصرية (تشققات الأرضية + الموجات + الشرر + المقذوفات) ============
function spawnGroundCrack(pos) {
  if (typeof scene === 'undefined' || !scene) return;
  const group = new THREE.Group();
  group.position.set(pos.x, 0.02, pos.z || 0);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.15, 1.15, 16),
    new THREE.MeshBasicMaterial({ color: 0xff8800, side: THREE.DoubleSide, transparent: true, opacity: 0.75, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
    const lineGeo = new THREE.PlaneGeometry(0.08, 1.35 + Math.random() * 0.5);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffdd44, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false });
    const crack = new THREE.Mesh(lineGeo, lineMat);
    crack.rotation.x = -Math.PI / 2;
    crack.rotation.z = angle;
    crack.position.set(Math.sin(angle) * 0.65, 0.005, Math.cos(angle) * 0.65);
    group.add(crack);
  }

  scene.add(group);
  game.effects.push({
    mesh: group, life: 0, maxLife: 0.95,
    update: (e) => {
      const p = e.life / e.maxLife;
      e.mesh.children.forEach(c => {
        if (c.material) c.material.opacity = (1 - p) * 0.85;
      });
    }
  });
}

function spawnShockwave(pos, color, scale) {
  if (typeof scene === 'undefined' || !scene) return;
  scale = scale || 1;
  const geo = new THREE.RingGeometry(0.3, 0.45, 32);
  const mat = new THREE.MeshBasicMaterial({ color: color || 0xffdd00, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
  const ring = new THREE.Mesh(geo, mat);
  ring.position.copy(pos);
  ring.position.z = (pos.z || 0) + 0.2;
  scene.add(ring);
  game.effects.push({
    mesh: ring, life: 0, maxLife: 0.55, scale: scale,
    update: (e) => {
      const p = e.life / e.maxLife;
      const s = 1 + p * 7 * e.scale;
      e.mesh.scale.set(s, s, s);
      e.mesh.material.opacity = 0.9 * (1 - p);
      if (typeof camera !== 'undefined' && camera) e.mesh.lookAt(camera.position);
    }
  });
}

function spawnSparks(pos, color, count) {
  if (typeof scene === 'undefined' || !scene) return;
  count = count || 12;
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 5, 5),
      new THREE.MeshBasicMaterial({ color: color || 0xffaa00, transparent: true, opacity: 1 })
    );
    m.position.copy(pos);
    scene.add(m);
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.5 + Math.random() * 5.5;
    const vy = 1.5 + Math.random() * 4.5;
    game.effects.push({
      mesh: m, life: 0, maxLife: 0.35 + Math.random() * 0.2,
      vx: Math.cos(angle) * speed, vy: vy, vz: Math.sin(angle) * speed,
      update: (e, dt) => {
        e.mesh.position.x += e.vx * dt;
        e.mesh.position.y += e.vy * dt;
        e.mesh.position.z += e.vz * dt;
        e.vy -= 14 * dt;
        const p = e.life / e.maxLife;
        e.mesh.material.opacity = 1 - p;
        e.mesh.scale.setScalar(1 - p * 0.6);
      }
    });
  }
}

function createProjectile(pos, dir, color, dmg, owner) {
  if (typeof scene === 'undefined' || !scene) return;
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 12),
    new THREE.MeshBasicMaterial({ color: color || 0x00ffaa, transparent: true, opacity: 0.92 })
  );
  ball.position.set(pos.x + dir * 0.8, (pos.y || 0) + 1.5, pos.z || 0);
  scene.add(ball);
  game.projectiles.push({
    mesh: ball, vx: dir * 13, dmg: dmg || 25, owner: owner, life: 0, maxLife: 1.4
  });
}

function showFloatingDamage(pos, dmg, isSpecial) {
  const div = document.createElement('div');
  div.className = 'floating-dmg' + (isSpecial ? ' crit' : '');
  div.textContent = '-' + Math.round(dmg);
  div.style.cssText = `
    position:fixed; left:50%; top:38%; transform:translate(-50%,-50%);
    color:${isSpecial ? '#ffdd00' : '#ff4444'}; font-size:${isSpecial ? '30px' : '22px'};
    font-weight:900; text-shadow:0 2px 8px #000; pointer-events:none; z-index:999;
    transition:all 0.65s ease-out;
  `;
  document.body.appendChild(div);
  requestAnimationFrame(() => {
    div.style.top = '28%';
    div.style.opacity = '0';
  });
  setTimeout(() => div.remove(), 700);
}
// ============ ربط نظام الضربات والإصابة والضربة الخاصة ============
if (typeof Fighter !== 'undefined') {
  Fighter.prototype.checkHit = function () {
    if (this.hitDone || this.ko) return;
    if (!game.fighters || game.fighters.length < 2) return;

    const enemy = game.fighters[0] === this ? game.fighters[1] : game.fighters[0];
    if (!enemy || enemy.ko) return;

    const myX = this.root.position.x;
    const myZ = this.root.position.z || 0;
    const enemyX = enemy.root.position.x;
    const enemyZ = enemy.root.position.z || 0;

    const dx = enemyX - myX;
    const dz = Math.abs(enemyZ - myZ);
    const reach = this.state === 'kick' ? 2.5 : 2.1;

    if (Math.abs(dx) <= reach && dz <= 1.25 && Math.sign(dx) === this.facing) {
      this.hitDone = true;

      const baseDmg = this.state === 'kick' ? GAME_CONST.KICK_DAMAGE : GAME_CONST.PUNCH_DAMAGE;
      const mult = (this.config.damageMultiplier || 1) * (this.damageMult || 1);
      let rawDmg = baseDmg * mult;

      this.combo = (this.combo || 0) + 1;
      this.comboTimer = 1.6;
      if (this.combo >= 3) rawDmg *= 1.15;

      const actual = enemy.takeDamage(rawDmg, this.state === 'kick');

      if (actual > 0) {
        this.energy = Math.min(GAME_CONST.MAX_ENERGY, (this.energy || 0) + GAME_CONST.ENERGY_ON_HIT);
        enemy.root.position.x += this.facing * (this.state === 'kick' ? 0.55 : 0.35);

        const hitPos = new THREE.Vector3((myX + enemyX) / 2, (enemy.y || 0) + 1.4, (myZ + enemyZ) / 2);
        const accent = this.config.accentColor || 0x00ff88;
        spawnShockwave(hitPos, 0xffdd00, 0.9);
        spawnSparks(hitPos, accent, 14);
        spawnSparks(hitPos, 0xffdd00, 6);

        if (this.state === 'kick' || actual >= 15) {
          spawnGroundCrack(new THREE.Vector3(enemyX, 0.02, enemyZ));
        }

        if (typeof triggerShake === 'function') triggerShake(this.state === 'kick' ? 0.32 : 0.18);
        if (typeof playSound === 'function') playSound(this.state === 'kick' ? 'kick' : 'punch');
        if (typeof announce === 'function') {
          if (this.combo === 3) announce('كومبو رائع!', { rate: 1.2, pitch: 1.25 });
          else if (this.combo >= 5) announce('ضربات متتالية مدمرة!', { rate: 1.25, pitch: 1.3 });
        }
      } else {
        this.energy = Math.min(GAME_CONST.MAX_ENERGY, (this.energy || 0) + GAME_CONST.ENERGY_ON_BLOCK);
        if (typeof playSound === 'function') playSound('block');
      }
    }
  };

  Fighter.prototype.takeDamage = function (dmg, isKick) {
    if (this.ko) return 0;
    const actual = this.blocking ? Math.round(dmg * GAME_CONST.BLOCK_REDUCTION) : Math.round(dmg);
    this.hp = Math.max(0, this.hp - actual);
    this.energy = Math.min(GAME_CONST.MAX_ENERGY, (this.energy || 0) + GAME_CONST.ENERGY_ON_TAKE_HIT);

    if (!this.blocking && actual > 0) {
      if (typeof this.triggerHurt === 'function') this.triggerHurt();
      showFloatingDamage(this.root.position, actual, isKick && actual >= 16);
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.ko = true;
      this.state = 'ko';
      this.stateTime = 0;
      this.vy = 5.5;
      this.onGround = false;
    }
    return actual;
  };

  Fighter.prototype.triggerSpecial = function () {
    const pos = this.root.position.clone();
    pos.x += this.facing * 0.5;
    const dmg = Math.round(GAME_CONST.SPECIAL_DAMAGE * (this.config.damageMultiplier || 1) * (this.damageMult || 1));
    createProjectile(pos, this.facing, this.config.accentColor, dmg, this);
    spawnShockwave(pos.clone(), this.config.accentColor, 1.4);
    if (typeof triggerShake === 'function') triggerShake(0.55);
    if (typeof playSound === 'function') playSound('special');
    if (typeof announce === 'function') announce('ضربة خاصة!', { rate: 1.25, pitch: 1.2 });
  };

  const _origUpdate = Fighter.prototype.update;
  Fighter.prototype.update = function (dt, inputs) {
    if (this.ko) {
      _origUpdate.call(this, dt, {});
      return;
    }

    this.energy = Math.min(GAME_CONST.MAX_ENERGY, (this.energy || 0) + GAME_CONST.ENERGY_REGEN * dt);
    this.comboTimer = Math.max(0, (this.comboTimer || 0) - dt);
    if (this.comboTimer <= 0) this.combo = 0;

    let eff = inputs || {};
    if (eff.special && (this.energy || 0) < GAME_CONST.MAX_ENERGY) {
      eff = Object.assign({}, eff, { special: false });
    }

    const prevState = this.state;
    _origUpdate.call(this, dt, eff);

    if (prevState !== 'special' && this.state === 'special') {
      this.energy = 0;
      this.triggerSpecial();
    }

    // اندفاع هجومي نحو الخصم أثناء الضرب
    if ((this.state === 'punch' || this.state === 'kick') && this.stateTime < 0.16) {
      if (game.fighters && game.fighters.length >= 2) {
        const enemy = game.fighters[0] === this ? game.fighters[1] : game.fighters[0];
        if (enemy && !enemy.ko) {
          const dx = enemy.root.position.x - this.root.position.x;
          const dz = (enemy.root.position.z || 0) - (this.root.position.z || 0);
          if (Math.abs(dx) > 1.45 && Math.abs(dx) < 3.6) {
            this.root.position.x += Math.sign(dx) * 6.0 * dt;
          }
          if (Math.abs(dz) > 0.2 && Math.abs(dz) < 2.2) {
            this.root.position.z += Math.sign(dz) * 4.0 * dt;
          }
        }
      }
    }

    if (this.state === 'punch' && this.stateTime > 0.16) this.checkHit();
    else if (this.state === 'kick' && this.stateTime > 0.20) this.checkHit();
  };
}
// ============ الذكاء الاصطناعي (AI) ============
function getAIInputs(ai, player, dt) {
  const inputs = {
    left: false, right: false, up: false, down: false,
    jump: false, punch: false, kick: false, block: false, special: false
  };
  if (!ai || !player || ai.ko || player.ko) return inputs;

  const dx = player.root.position.x - ai.root.position.x;
  const dz = (player.root.position.z || 0) - (ai.root.position.z || 0);
  const absDx = Math.abs(dx);
  const absDz = Math.abs(dz);
  const stageCfg = STAGES[(game.stage || 1) - 1] || STAGES[0];
  const aggro = Math.min(0.95, 0.45 + (game.stage || 1) * 0.006);

  if (absDx > 2.0) {
    if (dx > 0) inputs.right = true;
    else inputs.left = true;
  } else if (absDx < 1.35 && Math.random() < 0.08) {
    if (dx > 0) inputs.left = true;
    else inputs.right = true;
  }

  if (absDz > 0.45) {
    if (dz > 0) inputs.down = true;
    else inputs.up = true;
  }

  if ((player.state === 'punch' || player.state === 'kick' || player.state === 'special') && absDx < 2.6 && Math.random() < aggro * 0.65) {
    inputs.block = true;
    return inputs;
  }

  game.aiTimer = (game.aiTimer || 0) - dt;
  if (game.aiTimer <= 0 && absDx <= 2.35 && absDz <= 1.15) {
    game.aiTimer = stageCfg.aiDelay || 0.42;
    if ((ai.energy || 0) >= GAME_CONST.MAX_ENERGY && Math.random() < 0.75) {
      inputs.special = true;
    } else if (Math.random() < 0.52) {
      inputs.punch = true;
    } else {
      inputs.kick = true;
    }
  }

  return inputs;
}

// ============ تنظيف الحلبة وبدء المعركة ============
function clearFighters() {
  if (Array.isArray(game.fighters)) {
    game.fighters.forEach(f => { if (f && typeof f.dispose === 'function') f.dispose(); });
  }
  game.fighters = [];
}

function clearEffects() {
  if (typeof scene !== 'undefined' && scene) {
    game.effects.forEach(e => e.mesh && scene.remove(e.mesh));
    game.projectiles.forEach(p => p.mesh && scene.remove(p.mesh));
  }
  game.effects = [];
  game.projectiles = [];
}

function clearBattle() {
  game.running = false;
  clearFighters();
  clearEffects();
}

function startCampaignBattle(stageNum) {
  if (typeof stageNum !== 'number') {
    const save = getSave();
    stageNum = Math.min(save.maxStage || 1, 100);
  }

  clearBattle();
  if (typeof stopDemo === 'function') stopDemo();

  game.mode = 'campaign';
  game.stage = stageNum;
  game.timer = GAME_CONST.ROUND_TIME;
  game.timerAccum = 0;
  game.battleEnded = false;
  game.running = false;
  game.aiTimer = 0;
  game.aiAction = null;

  const save = getSave();
  if (stageNum > (save.maxStage || 1)) {
    save.maxStage = Math.min(100, stageNum);
    setSave(save);
  }

  if (typeof hideAllScreensNow === 'function') hideAllScreensNow();
  setTimeout(() => { if (typeof hideAllScreensNow === 'function') hideAllScreensNow(); }, 100);
  if (typeof setCameraOrbit === 'function') setCameraOrbit(false);

  const stageTheme = (STAGES[stageNum - 1] && STAGES[stageNum - 1].arenaTheme) || 'classic';
  if (typeof applyArenaTheme === 'function') applyArenaTheme(stageTheme);

  // 1) تطور شخصية اللاعب تلقائياً كل 10 مراحل
  const curId = getCurrentFighter();
  let basePlayerCfg = Object.assign({}, FIGHTERS_DATA[curId] || FIGHTERS_DATA.aws_legend);
  if (typeof PLAYER_STAGE_EVOLUTIONS !== 'undefined' && Array.isArray(PLAYER_STAGE_EVOLUTIONS)) {
    let evo = PLAYER_STAGE_EVOLUTIONS[0];
    for (let i = 0; i < PLAYER_STAGE_EVOLUTIONS.length; i++) {
      if (stageNum >= PLAYER_STAGE_EVOLUTIONS[i].minStage) evo = PLAYER_STAGE_EVOLUTIONS[i];
    }
    if (evo) {
      basePlayerCfg.primaryColor = evo.primaryColor;
      basePlayerCfg.accentColor = evo.accentColor;
      basePlayerCfg.style = evo.style;
      basePlayerCfg.customTint = (evo.id !== 'aws_legend');
    }
  }

  const playerName = getPlayerName() || basePlayerCfg.name;
  const playerCfg = Object.assign({}, basePlayerCfg, { name: playerName });
  const player = new Fighter(playerCfg, -2.0, 1);

  player.isPlayer = true;
  player.speed = (playerCfg.speed || 5.8) * 0.95;
  player.maxHp = 120 + ((getUpgradeHp() - 1) * GAME_CONST.UPGRADE_HP_PER_LEVEL);
  player.hp = player.maxHp;
  player.damageMult = 1 + ((getUpgradeAtk() - 1) * GAME_CONST.UPGRADE_DAMAGE_PER_LEVEL);
  player.energy = 0;

  // 2) خصم من الـ 20 شخصية (يتجدد كل 10 مراحل وللزعماء)
  const stageCfg = STAGES[stageNum - 1];
  const aiProf = stageCfg.aiProfile || (typeof AI_ROSTER_20 !== 'undefined' ? AI_ROSTER_20[0] : FIGHTERS_DATA.zill_dark);
  const enemyCfg = Object.assign({}, aiProf, {
    id: 'ai_tier_' + Math.floor((stageNum - 1) / 10),
    customTint: true
  });

  const enemy = new Fighter(enemyCfg, 2.0, -1);
  enemy.isBoss = stageCfg.boss || false;
  enemy.maxHp = stageCfg.hp;
  enemy.hp = stageCfg.hp;
  enemy.damageMult = stageCfg.damage;
  enemy.speed = (stageCfg.speed || 4.5) * 0.88;
  enemy.energy = 0;
  if (stageCfg.boss) enemy.root.scale.setScalar(1.15);

  game.fighters = [player, enemy];

  document.getElementById('hud-top').style.display = 'flex';
  document.getElementById('controls').style.display = 'flex';
  document.getElementById('room-status').textContent =
    `المرحلة ${stageNum}${stageCfg.boss ? ' 👑' : ''} - ${stageCfg.name}`;
  document.getElementById('p1-name').textContent = playerCfg.name;
  document.getElementById('p1-portrait').textContent = playerCfg.portrait || '🛡️';
  document.getElementById('p2-name').textContent = enemyCfg.name;
  document.getElementById('p2-portrait').textContent = enemyCfg.portrait || '👹';
  document.getElementById('p1-hp').style.width = '100%';
  document.getElementById('p1-en').style.width = '0%';
  document.getElementById('p2-hp').style.width = '100%';
  document.getElementById('p2-en').style.width = '0%';
  document.getElementById('timer').textContent = GAME_CONST.ROUND_TIME;
  document.getElementById('timer').classList.remove('warn');

  if (typeof demo !== 'undefined' && demo.inputs) {
    for (const k in demo.inputs) demo.inputs[k] = false;
  }

  if (typeof fighterToast === 'function') fighterToast(`المرحلة ${stageNum}: ${stageCfg.name}`);
  if (typeof updateHeartsHUD === 'function') updateHeartsHUD();
  if (typeof battleCameraDragAngle !== 'undefined') battleCameraDragAngle = 0;

  const cda = document.getElementById('camera-drag-area');
  if (cda) cda.classList.add('active');

  if (typeof announce === 'function') announce(`${playerCfg.name} ضد ${enemyCfg.name}!`, { rate: 1.15, pitch: 1.2 });

  setTimeout(() => {
    if (typeof announce === 'function') announce('ابدأ!', { rate: 1.2, pitch: 1.35 });
    game.running = true;
    if (typeof playSound === 'function') playSound('click');
    if (typeof startBattleMusic === 'function') startBattleMusic();
  }, 1500);
}
// ============ إنهاء المعركة وتحديث الشريط العلوي (HUD) ============
function endBattle(reason) {
  if (game.battleEnded) return;
  game.battleEnded = true;
  game.running = false;

  try {
    if (typeof stopBattleMusic === 'function') stopBattleMusic();
    const cda = document.getElementById('camera-drag-area');
    if (cda) cda.classList.remove('active');
  } catch (e) {}

  const f0 = game.fighters[0];
  const f1 = game.fighters[1];
  if (!f0 || !f1) return;

  let playerWon = false;
  if (reason === 'timeout') playerWon = f0.hp >= f1.hp;
  else playerWon = (f1.hp <= 0 && f0.hp > 0);

  if (game.mode === 'online' && typeof mp !== 'undefined' && mp) {
    const iAmP1 = mp.isHost;
    playerWon = iAmP1 ? (f1.hp <= 0 || (reason === 'timeout' && f0.hp >= f1.hp))
                      : (f0.hp <= 0 || (reason === 'timeout' && f1.hp >= f0.hp));
  }

  try {
    if (typeof announce === 'function') {
      if (reason === 'ko') announce('الضربة القاضية!', { rate: 1.15, pitch: 1.3 });
      setTimeout(() => {
        const wn = playerWon ? f0.config.name : f1.config.name;
        announce(`الفائز ${wn}!`, { rate: 1.1, pitch: 1.15 });
      }, 950);
    }
  } catch (e) {}

  let reward = 0;
  if (game.mode === 'campaign') {
    const stg = STAGES[(game.stage || 1) - 1] || STAGES[0];
    if (playerWon) {
      reward = stg.reward || 100;
      addGold(reward);
      const s = getSave();
      if ((game.stage || 1) >= (s.maxStage || 1)) {
        s.maxStage = Math.min(100, (game.stage || 1) + 1);
        setSave(s);
      }
      if (typeof playSound === 'function') playSound('win');
    } else {
      useHeart();
      if (typeof playSound === 'function') playSound('lose');
    }
  } else {
    reward = playerWon ? 150 : 30;
    addGold(reward);
  }

  game.lastReward = reward;

  setTimeout(() => {
    const prompt = document.getElementById('continue-prompt');
    const txt = document.getElementById('continue-text');
    if (prompt && txt) {
      txt.textContent = playerWon ? `🎉 انتصار! (+${reward} 🪙)` : '💔 هزيمة!';
      prompt.classList.remove('hidden');
    } else if (typeof showResultBanner === 'function') {
      showResultBanner(playerWon, reward);
    }
  }, 1200);
}

function updateHUD(f0, f1) {
  if (!f0 || !f1) return;
  const p1Pct = Math.max(0, Math.min(100, Math.round((f0.hp / f0.maxHp) * 100)));
  const p2Pct = Math.max(0, Math.min(100, Math.round((f1.hp / f1.maxHp) * 100)));

  const p1HpEl = document.getElementById('p1-hp');
  const p2HpEl = document.getElementById('p2-hp');
  const p1Txt = document.getElementById('p1-hp-percent');
  const p2Txt = document.getElementById('p2-hp-percent');
  const p1En = document.getElementById('p1-en');
  const p2En = document.getElementById('p2-en');

  if (p1HpEl) p1HpEl.style.width = p1Pct + '%';
  if (p2HpEl) p2HpEl.style.width = p2Pct + '%';
  if (p1Txt) p1Txt.textContent = p1Pct + '%';
  if (p2Txt) p2Txt.textContent = p2Pct + '%';
  if (p1En) p1En.style.width = Math.min(100, Math.round(f0.energy || 0)) + '%';
  if (p2En) p2En.style.width = Math.min(100, Math.round(f1.energy || 0)) + '%';
}
// ============ حلقة التحديث الرئيسية للعبة (updateGame) ============
function updateGame(dt) {
  // تحديث المؤثرات البصرية
  for (let i = game.effects.length - 1; i >= 0; i--) {
    const e = game.effects[i];
    e.life += dt;
    if (e.life >= e.maxLife) {
      if (typeof scene !== 'undefined' && scene && e.mesh) scene.remove(e.mesh);
      game.effects.splice(i, 1);
    } else if (e.update) {
      e.update(e, dt);
    }
  }

  // تحديث المقذوفات (الضربة الخاصة)
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const p = game.projectiles[i];
    p.life += dt;
    p.mesh.position.x += p.vx * dt;

    let hitTarget = false;
    if (game.fighters && game.fighters.length >= 2) {
      const target = game.fighters[0] === p.owner ? game.fighters[1] : game.fighters[0];
      if (target && !target.ko) {
        const dist = Math.abs(target.root.position.x - p.mesh.position.x);
        const distZ = Math.abs((target.root.position.z || 0) - (p.mesh.position.z || 0));
        if (dist < 1.1 && distZ < 1.2) {
          hitTarget = true;
          target.takeDamage(p.dmg, true);
          spawnShockwave(p.mesh.position, p.mesh.material.color.getHex(), 1.3);
          spawnGroundCrack(new THREE.Vector3(target.root.position.x, 0.02, target.root.position.z || 0));
          if (typeof triggerShake === 'function') triggerShake(0.45);
        }
      }
    }

    if (hitTarget || p.life >= p.maxLife) {
      if (typeof scene !== 'undefined' && scene && p.mesh) scene.remove(p.mesh);
      game.projectiles.splice(i, 1);
    }
  }

  if (!game.running || game.battleEnded) return;

  // المؤقت
  game.timerAccum += dt;
  if (game.timerAccum >= 1) {
    game.timerAccum -= 1;
    game.timer = Math.max(0, game.timer - 1);
    const tEl = document.getElementById('timer');
    if (tEl) {
      tEl.textContent = game.timer;
      if (game.timer <= 10) tEl.classList.add('warn');
    }
    if (game.timer <= 0) {
      endBattle('timeout');
      return;
    }
  }

  if (game.fighters && game.fighters.length >= 2) {
    const f0 = game.fighters[0];
    const f1 = game.fighters[1];

    // 1) منع تداخل الأجسام (التصادم الفيزيائي)
    if (typeof resolveFighterCollision === 'function') {
      resolveFighterCollision(f0, f1);
    }

    // 2) شحن الروح (HP) والطاقة (Energy) بشكل خفيف عند الابتعاد عن الخصم
    if (!f0.ko && !f1.ko) {
      const distBetween = Math.hypot(
        f1.root.position.x - f0.root.position.x,
        (f1.root.position.z || 0) - (f0.root.position.z || 0)
      );
      if (distBetween > 4.4) {
        if (f0.hp < f0.maxHp && f0.state !== 'hurt' && f0.state !== 'hit') {
          f0.hp = Math.min(f0.maxHp, f0.hp + 2.2 * dt);
        }
        f0.energy = Math.min(GAME_CONST.MAX_ENERGY, (f0.energy || 0) + 4.5 * dt);

        if (f1.hp < f1.maxHp && f1.state !== 'hurt' && f1.state !== 'hit') {
          f1.hp = Math.min(f1.maxHp, f1.hp + 1.8 * dt);
        }
        f1.energy = Math.min(GAME_CONST.MAX_ENERGY, (f1.energy || 0) + 4.0 * dt);
      }
    }

    const emptyInputs = {
      left: false, right: false, up: false, down: false,
      jump: false, punch: false, kick: false, block: false, special: false
    };
    const playerInputs = (typeof demo !== 'undefined' && demo && demo.inputs)
      ? demo.inputs
      : emptyInputs;

    let inputs0 = emptyInputs;
    let inputs1 = emptyInputs;

    if (game.mode === 'campaign') {
      inputs0 = playerInputs;
      inputs1 = getAIInputs(f1, f0, dt);
    } else if (game.mode === 'online' && typeof mp !== 'undefined' && mp) {
      if (mp.isHost) {
        inputs0 = playerInputs;
        inputs1 = mp.remoteInputs || emptyInputs;
      } else {
        inputs0 = mp.remoteInputs || emptyInputs;
        inputs1 = playerInputs;
      }
    } else {
      inputs0 = playerInputs;
    }

    // 3) حرية الاتجاه أثناء المشي، والالتفاف نحو الخصم عند الهجوم أو الوقوف
    if (!f0.ko && !f1.ko) {
      const dx = f1.root.position.x - f0.root.position.x;
      f0.facing = dx >= 0 ? 1 : -1;
      const isAtk0 = (f0.state === 'punch' || f0.state === 'kick' || f0.state === 'special');
      if (!isAtk0 && inputs0.left && !inputs0.right) f0.root.rotation.y = -Math.PI / 2;
      else if (!isAtk0 && inputs0.right && !inputs0.left) f0.root.rotation.y = Math.PI / 2;
      else f0.root.rotation.y = f0.facing * Math.PI / 2;

      const dx2 = f0.root.position.x - f1.root.position.x;
      f1.facing = dx2 >= 0 ? 1 : -1;
      const isAtk1 = (f1.state === 'punch' || f1.state === 'kick' || f1.state === 'special');
      if (!isAtk1 && inputs1.left && !inputs1.right) f1.root.rotation.y = -Math.PI / 2;
      else if (!isAtk1 && inputs1.right && !inputs1.left) f1.root.rotation.y = Math.PI / 2;
      else f1.root.rotation.y = f1.facing * Math.PI / 2;
    }

    f0.update(dt, inputs0);
    f1.update(dt, inputs1);

    if (game.mode === 'online' && typeof onOnlineFrame === 'function') {
      onOnlineFrame(dt, f0, f1);
    }

    updateHUD(f0, f1);

    if (!game.battleEnded && (f0.hp <= 0 || f1.hp <= 0)) {
      endBattle('ko');
    }
  }
}

console.log('✓ game.js تم تحميله بنجاح بالكامل');
