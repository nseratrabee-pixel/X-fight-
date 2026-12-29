/* ================================================
   Aws Fight 3D — المرحلة 4: القتال الكامل
   ================================================ */

// ============ حالة اللعبة ============
const game = {
  running: false,
  paused: false,
  mode: 'campaign',
  stage: 1,
  fighters: [],
  projectiles: [],
  effects: [],
  timer: 60,
  battleEnded: false,
  enemyConfig: null,
  time: 0
};

// ============ دوال مساعدة للحفظ ============
function getSave() {
  try {
    return JSON.parse(localStorage.getItem(GAME_CONST.STORAGE_KEY) || '{}');
  } catch(e) { return {}; }
}
function setSave(data) {
  try {
    localStorage.setItem(GAME_CONST.STORAGE_KEY, JSON.stringify(data));
  } catch(e) {}
}
function getCurrentFighter() { return getSave().currentFighter || 'aws'; }
function getUpgradeHp() { return getSave().upgradeHp || 1; }
function getUpgradeAtk() { return getSave().upgradeAtk || 1; }

// ============ توسيع فئة Fighter للقتال ============
const _baseUpdate = Fighter.prototype.update;

Fighter.prototype.takeDamage = function(amount, blocked) {
  if (this.ko || this.hp <= 0) return 0;
  if (blocked) amount = Math.round(amount * GAME_CONST.BLOCK_REDUCTION);
  amount = Math.round(amount);

  this.hp = Math.max(0, this.hp - amount);
  this.energy = Math.min(GAME_CONST.MAX_ENERGY,
    (this.energy || 0) + GAME_CONST.ENERGY_ON_TAKE_HIT);
  this.hitFlash = 0.2;

  if (!blocked && !this.ko) {
    this.state = 'hit';
    this.stateTime = 0;
    this.attackCd = Math.max(this.attackCd || 0, 0.3);
  }

  if (this.hp <= 0) {
    this.ko = true;
    this.state = 'ko';
    this.stateTime = 0;
    this.vx = 0;
  }
  return amount;
};

Fighter.prototype.checkHit = function() {
  if (this.hitDone) return;
  if (typeof game === 'undefined' || !game.fighters || game.fighters.length < 2) return;

  const enemy = game.fighters[0] === this ? game.fighters[1] : game.fighters[0];
  if (!enemy || enemy.ko) return;

  const myX = this.root.position.x;
  const enemyX = enemy.root.position.x;
  const dist = Math.abs(enemyX - myX);
  const dir = enemyX > myX ? 1 : -1;
  if (dir !== this.facing) return;

  const range = this.state === 'punch' ? 2.2 : 2.6;
  if (dist > range) return;

  this.hitDone = true;
  const blocked = enemy.blocking;

  let baseDmg = this.state === 'punch' ? GAME_CONST.PUNCH_DAMAGE : GAME_CONST.KICK_DAMAGE;
  if (!this.onGround) baseDmg = Math.round(baseDmg * 1.25);
  baseDmg = Math.round(baseDmg * (this.config.damageMultiplier || 1) * (this.damageMult || 1));

  const actual = enemy.takeDamage(baseDmg, blocked);

  this.energy = Math.min(GAME_CONST.MAX_ENERGY,
    (this.energy || 0) + (blocked ? GAME_CONST.ENERGY_ON_BLOCK : GAME_CONST.ENERGY_ON_HIT));

  const hitPos = new THREE.Vector3(enemyX, 1.5, 0);

  if (blocked) {
        spawnShockwave(hitPos, 0xffdd00, 1.2);
    spawnSparks(hitPos, accent, 22);
    spawnSparks(hitPos, 0xffdd00, 14);
    spawnDamageNumber(hitPos.clone().setY(2.3), 'صد!', '#88ccff');
    playSound('block');
  } else {
    const accent = enemy.config.accentColor;
    spawnShockwave(hitPos, 0xffdd00, 1.0);
    spawnSparks(hitPos, accent, 14);
    spawnSparks(hitPos, 0xffdd00, 6);
    // 🎨 أحمر/ذهبي حسب قوة الضربة
    const dmgColor = actual >= 40 ? '#ffdd00' : '#ff4444';
    spawnDamageNumber(hitPos.clone().setY(2.4), `-${actual}!`, dmgColor);
    if (typeof triggerShake === 'function') triggerShake(0.4);
    playSound('hit');

        this.combo = (this.combo || 0) + 1;
    this.comboTimer = 2.2;
    if (this.combo >= 2) {
      showComboBanner(`${this.combo}x ضربة متتالية!`);
      if (this.combo === 2 && typeof announce === 'function') {
        announce('ضربة متتالية!', { rate: 1.3, pitch: 1.15 });
      }
    }
    if (actual >= 30 && typeof announce === 'function') {
      announce('ضربة قوية!', { rate: 1.2, pitch: 1.1 });
    }

    if (enemy.hp <= 0) playSound('ko');
  }
};

Fighter.prototype.triggerSpecial = function() {
  const pos = this.root.position.clone();
  pos.y = this.y + 1.5;
  pos.x += this.facing * 0.9;
  const dmg = Math.round(GAME_CONST.SPECIAL_DAMAGE *
    (this.config.damageMultiplier || 1) * (this.damageMult || 1));
  createProjectile(pos, this.facing, this.config.accentColor, dmg, this);
  spawnShockwave(pos.clone(), this.config.accentColor, 1.4);
  if (typeof triggerShake === 'function') triggerShake(0.6);
  playSound('special');
};

Fighter.prototype.update = function(dt, inputs) {
  if (this.ko) {
    _baseUpdate.call(this, dt, {});
    return;
  }

  // طاقة + كومبو
  this.energy = Math.min(GAME_CONST.MAX_ENERGY,
    (this.energy || 0) + GAME_CONST.ENERGY_REGEN * dt);
  this.comboTimer = Math.max(0, (this.comboTimer || 0) - dt);
  if (this.comboTimer <= 0) this.combo = 0;

  // منع الضربة الخاصة بدون طاقة
  let eff = inputs;
  if (inputs.special && (this.energy || 0) < GAME_CONST.MAX_ENERGY) {
    eff = Object.assign({}, inputs, { special: false });
  }

  const prevState = this.state;
  _baseUpdate.call(this, dt, eff);

  // تفعيل الضربة الخاصة عند بدء الحالة
  if (prevState !== 'special' && this.state === 'special') {
    this.energy = 0;
    this.triggerSpecial();
  }

  // كشف الإصابة
  if (this.state === 'punch' && this.stateTime < 0.18) this.checkHit();
  else if (this.state === 'kick' && this.stateTime < 0.22) this.checkHit();

  // إنهاء حالة الإصابة
  if (this.state === 'hit' && this.stateTime > 0.22) {
    this.state = 'idle';
    this.stateTime = 0;
  }
};

// ============ المؤثرات ============
function spawnShockwave(pos, color, scale) {
  scale = scale || 1;
  const geo = new THREE.RingGeometry(0.3, 0.45, 32);
  const mat = new THREE.MeshBasicMaterial({
    color, side: THREE.DoubleSide, transparent: true, opacity: 0.9
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.position.copy(pos);
  ring.position.z = -0.3;
  scene.add(ring);
  game.effects.push({
    mesh: ring, life: 0, maxLife: 0.55, scale,
    update: (e, dt) => {
      const p = e.life / e.maxLife;
      const s = 1 + p * 7 * e.scale;
      e.mesh.scale.set(s, s, s);
      e.mesh.material.opacity = 0.9 * (1 - p);
      e.mesh.lookAt(camera.position);
    }
  });
}

function spawnSparks(pos, color, count) {
  count = count || 12;
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 5, 5),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 })
    );
    m.position.copy(pos);
    scene.add(m);
    game.effects.push({
      mesh: m, life: 0, maxLife: 0.4 + Math.random() * 0.4,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 7,
        Math.random() * 5 + 1,
        (Math.random() - 0.5) * 5
      ),
      update: (e, dt) => {
        e.mesh.position.addScaledVector(e.vel, dt);
        e.vel.y -= 18 * dt;
        const p = e.life / e.maxLife;
        e.mesh.material.opacity = 1 - p;
        const s = 1 - p * 0.5;
        e.mesh.scale.set(s, s, s);
      }
    });
  }
}

function spawnDamageNumber(worldPos, text, color) {
  if (!worldPos || !camera) return;
  const v = worldPos.clone().project(camera);
  const x = (v.x * 0.5 + 0.5) * innerWidth;
  const y = (-v.y * 0.5 + 0.5) * innerHeight;
  const el = document.createElement('div');
  el.className = 'damage-number';
  el.textContent = text;
  el.style.color = color;
  el.style.left = x + 'px';
  el.style.top = y + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 850);
}

function showComboBanner(text) {
  const el = document.createElement('div');
  el.className = 'combo-banner';
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

function updateEffects(dt) {
  for (let i = game.effects.length - 1; i >= 0; i--) {
    const e = game.effects[i];
    e.life += dt;
    if (e.life >= e.maxLife) {
      scene.remove(e.mesh);
      if (e.mesh.geometry) e.mesh.geometry.dispose();
      if (e.mesh.material) {
        if (Array.isArray(e.mesh.material)) e.mesh.material.forEach(m => m.dispose());
        else e.mesh.material.dispose();
      }
      game.effects.splice(i, 1);
    } else {
      e.update(e, dt);
    }
  }
}

// ============ المقذوفات (الضربة الخاصة) ============
function createProjectile(pos, dir, color, damage, owner) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 12, 12),
    new THREE.MeshBasicMaterial({ color })
  );
  mesh.position.copy(pos);
  scene.add(mesh);

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 12, 12),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, depthWrite: false })
  );
  mesh.add(glow);

  const light = new THREE.PointLight(color, 2, 6);
  mesh.add(light);

  game.projectiles.push({
    mesh, dir, damage, color, owner,
    life: 0, maxLife: 2.5, vx: dir * 12
  });
}

function updateProjectiles(dt) {
  for (let i = game.projectiles.length - 1; i >= 0; i--) {
    const p = game.projectiles[i];
    p.life += dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.rotation.x += dt * 8;
    p.mesh.rotation.y += dt * 6;

    let hit = false;
    const enemy = p.owner
      ? (game.fighters[0] === p.owner ? game.fighters[1] : game.fighters[0])
      : null;

    if (enemy && !enemy.ko) {
      const dx = enemy.root.position.x - p.mesh.position.x;
      const dy = Math.abs(p.mesh.position.y - (enemy.y + 1.5));
      if (Math.abs(dx) < 1.3 && dy < 1.6) {
        const actual = enemy.takeDamage(p.damage, false);
        spawnShockwave(p.mesh.position.clone(), p.color, 1.3);
        spawnSparks(p.mesh.position.clone(), p.color, 16);
        spawnDamageNumber(p.mesh.position.clone().setY(2.6), `-${actual}!`, '#ffdd00');
        if (typeof triggerShake === 'function') triggerShake(0.5);
        playSound('hit');
        if (enemy.hp <= 0) playSound('ko');
        hit = true;
      }
    }

    if (hit || p.life >= p.maxLife || Math.abs(p.mesh.position.x) > 12) {
      scene.remove(p.mesh);
      p.mesh.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
          else o.material.dispose();
        }
      });
      game.projectiles.splice(i, 1);
    }
  }
}

// ============ الذكاء الاصطناعي ============
function getAIInputs(ai, player, dt) {
  const inputs = {
    left: false, right: false, jump: false,
    punch: false, kick: false, block: false, special: false
  };
  if (!player || player.ko || ai.ko) return inputs;

  const cfg = game.enemyConfig || STAGES[0];
  const dx = player.root.position.x - ai.root.position.x;
  const dist = Math.abs(dx);
  const dir = dx >= 0 ? 1 : -1;

  if (!ai._ai) {
    ai._ai = { timer: 0, action: 'idle', moveDir: 0, blockTimer: 0 };
  }
  const st = ai._ai;
  st.timer -= dt;
  st.blockTimer = Math.max(0, st.blockTimer - dt);

  const aggression = ai.isBoss ? 1.4 : 1.0;
  const delay = (cfg.aiDelay || 0.8) / aggression;

  if (st.timer <= 0) {
    st.timer = delay * (0.7 + Math.random() * 0.6);

    if (dist > 3.0) {
      st.action = 'walk';
      st.moveDir = dir;
    } else if (dist < 2.4) {
      const r = Math.random();
      if (ai.energy >= GAME_CONST.MAX_ENERGY && r < 0.18 * aggression) {
        st.action = 'special';
      } else if (r < 0.45) {
        st.action = 'punch';
      } else if (r < 0.72) {
        st.action = 'kick';
      } else if (r < 0.88) {
        st.action = 'block';
        st.blockTimer = 0.4 + Math.random() * 0.4;
      } else {
        st.action = 'retreat';
        st.moveDir = -dir;
      }
    } else {
      st.action = 'walk';
      st.moveDir = dir;
    }
  }

  if (st.action === 'walk') {
    if (st.moveDir > 0) inputs.right = true;
    else inputs.left = true;
  } else if (st.action === 'punch') {
    inputs.punch = true;
    st.action = 'idle';
  } else if (st.action === 'kick') {
    inputs.kick = true;
    st.action = 'idle';
  } else if (st.action === 'special') {
    inputs.special = true;
    st.action = 'idle';
  } else if (st.action === 'block') {
    st.blockTimer = Math.max(st.blockTimer, 0.3);
    st.action = 'idle';
  } else if (st.action === 'retreat') {
    if (st.moveDir > 0) inputs.right = true;
    else inputs.left = true;
    st.action = 'idle';
  }

  if (st.blockTimer > 0) inputs.block = true;
  return inputs;
}

// ============ تحديث HUD ============
function updateTimerHUD() {
  const el = document.getElementById('timer');
  if (!el) return;
  const secs = Math.ceil(game.timer);
  el.textContent = secs;
  el.classList.toggle('warn', secs <= 10);
}

function updateHUD(f0, f1) {
  const p1Pct = Math.max(0, Math.round((f0.hp / f0.maxHp) * 100));
  const p2Pct = Math.max(0, Math.round((f1.hp / f1.maxHp) * 100));

  document.getElementById('p1-hp').style.width = p1Pct + '%';
  document.getElementById('p1-en').style.width =
    (f0.energy / GAME_CONST.MAX_ENERGY * 100) + '%';
  document.getElementById('p2-hp').style.width = p2Pct + '%';
  document.getElementById('p2-en').style.width =
    (f1.energy / GAME_CONST.MAX_ENERGY * 100) + '%';

  const p1P = document.getElementById('p1-hp-percent');
  const p2P = document.getElementById('p2-hp-percent');
  if (p1P) p1P.textContent = p1Pct + '%';
  if (p2P) p2P.textContent = p2Pct + '%';

  const spBtn = document.getElementById('btn-special');
  if (spBtn) spBtn.classList.toggle('ready', f0.energy >= GAME_CONST.MAX_ENERGY);
}

// ============ تدفق المعركة ============
function clearBattle() {
  game.fighters.forEach(f => f && f.dispose());
  game.fighters = [];

  game.projectiles.forEach(p => {
    if (p.mesh) {
      scene.remove(p.mesh);
      p.mesh.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
          else o.material.dispose();
        }
      });
    }
  });
  game.projectiles = [];

  game.effects.forEach(e => {
    if (e.mesh) {
      scene.remove(e.mesh);
      if (e.mesh.geometry) e.mesh.geometry.dispose();
      if (e.mesh.material) {
        if (Array.isArray(e.mesh.material)) e.mesh.material.forEach(m => m.dispose());
        else e.mesh.material.dispose();
      }
    }
  });
  game.effects = [];

  game.battleEnded = false;
}
function hideAllScreensNow() {
  ['menu-screen', 'shop-screen', 'create-room-screen', 'join-room-screen',
   'welcome-screen', 'profile-screen', 'result-banner', 'continue-prompt',
   'no-hearts-modal'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add('hidden');
      el.style.display = '';   // ⚠️ إعادة تصفير inline style دائماً
    }
  });
}

function startCampaignBattle(stageNum) {
  // فحص القلوب
  if (typeof getHearts === 'function' && getHearts() <= 0) {
    if (typeof fighterToast === 'function') {
      fighterToast('😔 لا توجد قلوب - انتظر التجديد أو اشترِ من المتجر');
    }
    return;
  }

  if (typeof stopDemo === 'function' && demo.active) {
    demo.active = false;
    demo.fighters.forEach(f => f && f.dispose());
    demo.fighters = [];
  }
  clearBattle();

  if (typeof stageNum !== 'number') {
    const save = getSave();
    stageNum = Math.min(save.maxStage || 1, 100);
  }

  game.mode = 'campaign';
  game.stage = stageNum;
  game.enemyConfig = STAGES[stageNum - 1];
  game.running = false;
  game.battleEnded = false;
  game.timer = GAME_CONST.ROUND_TIME;
  game.time = 0;

  // حفظ التقدم
  const save = getSave();
  if (stageNum > (save.maxStage || 1)) {
    save.maxStage = Math.min(100, stageNum);
    setSave(save);
  }

      hideAllScreensNow();
  // 🔒 إخفاء بالـ class فقط — لا نلمس style.display (يسبب تجميد النتيجة لاحقاً)
  setTimeout(() => { if (typeof hideAllScreensNow === 'function') hideAllScreensNow(); }, 100);
  if (typeof setCameraOrbit === 'function') setCameraOrbit(false);
  // تطبيق ثيم الحلبة حسب المرحلة
  const stageTheme = (STAGES[stageNum - 1] && STAGES[stageNum - 1].arenaTheme) || 'classic';
  if (typeof applyArenaTheme === 'function') applyArenaTheme(stageTheme);

  // لاعب — مع اسم اللاعب المسجّل
  const basePlayerCfg = FIGHTERS_DATA[getCurrentFighter()] || FIGHTERS_DATA.aws;
  const playerName = (typeof getPlayerName === 'function' && getPlayerName()) || basePlayerCfg.name;
  const playerCfg = Object.assign({}, basePlayerCfg, { name: playerName });
    const player = new Fighter(playerCfg, -2.5, 1);
    
  player.isPlayer = true;
  // 🏃 سرعة عالية جداً لاستجابة PUBG Mobile
  player.speed = (playerCfg.speed || 5.5) * 2.0;
  player.maxHp = 100 + ((getUpgradeHp() - 1) * GAME_CONST.UPGRADE_HP_PER_LEVEL);
  player.hp = player.maxHp;
  player.damageMult = 1 + ((getUpgradeAtk() - 1) * GAME_CONST.UPGRADE_DAMAGE_PER_LEVEL);
  player.energy = 0;

  // عدو
  const stageCfg = STAGES[stageNum - 1];
  let enemyCfg;
  if (stageCfg.boss && stageCfg.bossStyle) {
    enemyCfg = FIGHTERS_DATA[stageCfg.bossStyle];
  } else {
    const keys = Object.keys(FIGHTERS_DATA).filter(k => k !== getCurrentFighter());
    enemyCfg = FIGHTERS_DATA[keys[Math.floor(Math.random() * keys.length)]];
  }

  const enemy = new Fighter(enemyCfg, 2.5, -1);
  enemy.isBoss = stageCfg.boss || false;
  enemy.maxHp = stageCfg.hp;
  enemy.hp = stageCfg.hp;
  enemy.damageMult = stageCfg.damage;
    enemy.speed = stageCfg.speed * 1.4;
  enemy.energy = 0;
  if (stageCfg.boss) enemy.root.scale.setScalar(0.85 * 1.25);

  game.fighters = [player, enemy];

  // HUD
  document.getElementById('hud-top').style.display = 'flex';
  document.getElementById('controls').style.display = 'flex';
  document.getElementById('room-status').textContent =
    `المرحلة ${stageNum}${stageCfg.boss ? ' 👑' : ''} - ${stageCfg.name}`;
  document.getElementById('p1-name').textContent = playerCfg.name;
  document.getElementById('p1-portrait').textContent = playerCfg.portrait || '👤';
  document.getElementById('p2-name').textContent = enemyCfg.name;
  document.getElementById('p2-portrait').textContent = enemyCfg.portrait || '🥷';
  document.getElementById('p1-hp').style.width = '100%';
  document.getElementById('p1-en').style.width = '0%';
  document.getElementById('p2-hp').style.width = '100%';
  document.getElementById('p2-en').style.width = '0%';
  document.getElementById('timer').textContent = GAME_CONST.ROUND_TIME;
  document.getElementById('timer').classList.remove('warn');

  // إعادة تعيين المدخلات
  if (typeof demo !== 'undefined' && demo.inputs) {
    for (const k in demo.inputs) demo.inputs[k] = false;
  }

  if (typeof fighterToast === 'function') {
    fighterToast(`المرحلة ${stageNum}: ${stageCfg.name}`);
  }

  // 🔄 استهلاك القلب الآن يحدث عند الخسارة فقط (في endBattle)
  if (typeof updateHeartsHUD === 'function') updateHeartsHUD();

  // إعادة تعيين سحب الكاميرا
  if (typeof battleCameraDragAngle !== 'undefined') battleCameraDragAngle = 0;

  // تفعيل منطقة سحب الكاميرا
  const cda = document.getElementById('camera-drag-area');
  if (cda) cda.classList.add('active');

    if (typeof announce === 'function') {
    announce('استعد!', { rate: 1.15, pitch: 1.25 });
  }

  setTimeout(() => {
    if (typeof announce === 'function') {
      announce('قاتل!', { rate: 1.2, pitch: 1.35 });
    }
    game.running = true;
    playSound('click');
    if (typeof startBattleMusic === 'function') startBattleMusic();
  }, 1400);
}

function endBattle(reason) {
  if (game.battleEnded) return;
  game.battleEnded = true;
  game.running = false;

  // إيقاف الأنظمة بأمان
  try {
    if (typeof stopBattleMusic === 'function') stopBattleMusic();
    const cda = document.getElementById('camera-drag-area');
    if (cda) cda.classList.remove('active');
  } catch(e) { console.warn('endBattle stop error:', e); }

  const f0 = game.fighters[0];
  const f1 = game.fighters[1];
  if (!f0 || !f1) return;

  let playerWon = false;
  if (reason === 'timeout') playerWon = f0.hp >= f1.hp;
  else playerWon = (f1.hp <= 0 && f0.hp > 0);

  // 🎙️ تعليق صوتي عند النهاية
  try {
    if (typeof announce === 'function') {
      if (reason === 'ko') {
        announce('الضربة القاضية!', { rate: 1.15, pitch: 1.3 });
        setTimeout(() => {
          const wn = playerWon ? f0.config.name : f1.config.name;
          announce(`انتصر ${wn}!`, { rate: 1.1, pitch: 1.15 });
        }, 950);
      } else {
        const wn = playerWon ? f0.config.name : f1.config.name;
        announce(`انتهى الوقت! انتصر ${wn}`, { rate: 1.1 });
      }
    }
  } catch(e) {}

  // 🩸 القلب ينقص عند الخسارة فقط (الحملة)
  if (game.mode === 'campaign' && !playerWon) {
    try {
      if (typeof consumeHeart === 'function') consumeHeart();
      if (typeof updateHeartsHUD === 'function') updateHeartsHUD();
    } catch(e) {}
  }

  // 🏆 فتح الزعماء عند إكمال 100
  if (game.mode === 'campaign' && playerWon && game.stage >= 100) {
    try {
      const save = getSave();
      if (!save.bossUnlocked) { save.bossUnlocked = true; setSave(save); }
    } catch(e) {}
  }

  game.pendingResult = { won: playerWon, reason: reason };

  // 🔒 أخفِ الـ continue-prompt نهائياً (تجاوزناه)
  try {
    const prompt = document.getElementById('continue-prompt');
    if (prompt) { prompt.classList.add('hidden'); prompt.style.display = 'none'; }
  } catch(e) {}

  // 🎬 اترك لحظة KO (سقوط المقاتل) ثم أظهر النتيجة فوراً
  setTimeout(() => {
    try {
      finalizeResult();
    } catch(e) {
      console.error('finalizeResult error:', e);
      try { showResult(playerWon, 0); } catch(e2) { console.error('showResult error:', e2); }
    }
  }, 700);
}

// ============ الدالة التي تُظهر النتيجة النهائية بعد الضغط على "متابعة" ============
function finalizeResult() {
  try {
    const prompt = document.getElementById('continue-prompt');
    if (prompt) { prompt.classList.add('hidden'); prompt.style.display = 'none'; }
  } catch(e) {}

  const pr = game.pendingResult || { won: false, reason: 'ko' };
  game.pendingResult = null;

  if (game.mode === 'campaign') {
    if (pr.won) {
      try {
        const reward = STAGES[game.stage - 1].reward;
        const save = getSave();
        save.gold = (save.gold || 0) + reward;
        save.maxStage = Math.max(save.maxStage || 1, Math.min(100, game.stage + 1));
        setSave(save);
        const gd = document.getElementById('gold-display');
        const sg = document.getElementById('shop-gold');
        if (gd) gd.textContent = save.gold;
        if (sg) sg.textContent = save.gold;
        showResult(true, reward);
      } catch(e) {
        console.error('finalizeResult camp error:', e);
        showResult(true, 0);
      }
    } else {
      showResult(false, 0);
    }
  } else if (game.mode === 'online' && typeof handleOnlineBattleEnd === 'function') {
    handleOnlineBattleEnd(pr.reason);
  }

  if (typeof startMenuMusic === 'function') startMenuMusic();
}


function showResult(won, goldEarned) {
  const banner = document.getElementById('result-banner');
  if (!banner) { console.error('❌ result-banner غير موجود'); return; }

  // ⚠️ أهم إصلاح: صفّر أي inline style يمنع الظهور
  banner.style.display = '';
  banner.classList.remove('hidden');
  void banner.offsetHeight; // force reflow

  const title = document.getElementById('result-title');
  const sub = document.getElementById('result-sub');
  const nextBtn = document.getElementById('btn-result-next');
  const adDouble = document.getElementById('btn-ad-double');
  const adContinue = document.getElementById('btn-ad-continue');

  if (title) {
    title.textContent = won ? 'فوز!' : 'خسارة';
    title.className = 'result-title ' + (won ? 'win' : 'lose');
  }
  if (sub) {
    if (won) {
      sub.textContent = `ربحت ${goldEarned} عملة ذهبية! 🪙`;
      if (game.stage >= 100) sub.textContent += ' — 🏆 أكملت الـ 100 مرحلة! أنت الأسطورة!';
    } else {
      sub.textContent = 'حاول مرة أخرى!';
    }
  }
  if (adDouble) adDouble.style.display = won ? 'inline-block' : 'none';
  if (adContinue) adContinue.style.display = won ? 'none' : 'inline-block';
  if (nextBtn) {
    if (won && game.stage >= 100) nextBtn.textContent = '🏠 القائمة الرئيسية';
    else if (won) nextBtn.textContent = '➡ المرحلة التالية';
    else nextBtn.textContent = '🔄 إعادة المحاولة';
  }
}

function hideResult() {
  document.getElementById('result-banner').classList.add('hidden');
}

function showMainMenu() {
  document.getElementById('hud-top').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  document.getElementById('menu-screen').classList.remove('hidden');
  if (typeof setCameraOrbit === 'function') setCameraOrbit(true);
  game.running = false;
  game.battleEnded = false;
  clearBattle();
  hideResult();
}

// ============ خطافات الإعلانات ============
function showInterstitialAd() {
  console.log('[AdMob] Interstitial ad would show here');
  return Promise.resolve();
}

function showRewardedAd(callback) {
  console.log('[AdMob] Rewarded ad would show here (3s simulation)');
  if (typeof fighterToast === 'function') {
    fighterToast('📺 جاري تشغيل الإعلان...');
  }
  setTimeout(() => {
    if (typeof fighterToast === 'function') {
      fighterToast('✓ اكتمل الإعلان!');
    }
    callback(true);
  }, 3000);
  return Promise.resolve();
}

// ============ الحلقة الرئيسية ============
function updateGame(dt) {
  // المؤثرات والمقذوفات تُحدّث دائماً (حتى بعد انتهاء المعركة)
  updateProjectiles(dt);
  updateEffects(dt);

  if (!game.running || game.paused) return;

  game.time += dt;

  // المؤقت
  game.timer -= dt;
  if (game.timer <= 0) {
    game.timer = 0;
    if (!game.battleEnded) endBattle('timeout');
  }
  updateTimerHUD();

  // المقاتلون
  if (game.fighters[0] && game.fighters[1]) {
    const f0 = game.fighters[0];
    const f1 = game.fighters[1];

    // مواجهة بعضهم
    if (!f0.ko && !f1.ko) {
      const dx = f1.root.position.x - f0.root.position.x;
      f0.facing = dx >= 0 ? 1 : -1;
      f0.root.rotation.y = f0.facing * Math.PI / 2;
      const dx2 = f0.root.position.x - f1.root.position.x;
      f1.facing = dx2 >= 0 ? 1 : -1;
      f1.root.rotation.y = f1.facing * Math.PI / 2;
    }

    const playerInputs = (typeof demo !== 'undefined' && demo && demo.inputs)
      ? demo.inputs
      : { left: false, right: false, jump: false, punch: false, kick: false, block: false, special: false };

            let inputs0, inputs1;
    if (game.mode === 'campaign') {
      inputs0 = playerInputs;
      inputs1 = getAIInputs(f1, f0, dt);
    } else if (game.mode === 'online' && typeof mp !== 'undefined' && mp) {
      const emptyInputs = { left:false, right:false, up:false, down:false, jump:false, punch:false, kick:false, block:false, special:false };
    } else {
      inputs0 = playerInputs;
      inputs1 = {};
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

// ============ ربط الأزرار ============
function setupGameButtons() {
  // زر "متابعة للنتيجة"
  const continueBtn = document.getElementById('btn-continue-to-result');
  if (continueBtn) {
    continueBtn.onclick = () => {
      playSound('click');
      finalizeResult();
    };
  }
  // زر الحملة → استئناف من آخر مرحلة
  const campaignBtn = document.getElementById('btn-campaign');
  if (campaignBtn) {
    campaignBtn.onclick = () => {
      playSound('click');
      if (typeof getHearts === 'function' && getHearts() <= 0) {
        // 🩸 عرض Modal الخيارات
        const modal = document.getElementById('no-hearts-modal');
        if (modal) modal.classList.remove('hidden');
        return;
      }
      const save = getSave();
      startCampaignBattle(Math.min(save.maxStage || 1, 100));
    };
  }

  // أزرار النتيجة
  const nextBtn = document.getElementById('btn-result-next');
  if (nextBtn) {
    nextBtn.onclick = () => {
      playSound('click');
      hideResult();
      const f0 = game.fighters[0];
      const f1 = game.fighters[1];
      const won = f1 && f1.hp <= 0 && f0 && f0.hp > 0;
            if (won) {
        if (game.stage >= 100) showMainMenu();
        else {
          // 📺 إعلان تلقائي كل 3 مراحل
          if (game.stage % 3 === 0 && typeof showInterstitialAd === 'function') {
            showInterstitialAd();
          }
          if (typeof getHearts === 'function' && getHearts() <= 0) {
            if (typeof fighterToast === 'function') {
              fighterToast('😔 لا توجد قلوب - اشترِ من المتجر');
            }
            showMainMenu();
            return;
          }
          startCampaignBattle(game.stage + 1);
        }
      } else {
        if (typeof getHearts === 'function' && getHearts() <= 0) {
          if (typeof fighterToast === 'function') {
            fighterToast('😔 لا توجد قلوب - اشترِ من المتجر');
          }
          showMainMenu();
          return;
        }
        startCampaignBattle(game.stage);
      }
    };
   }
  const menuBtn = document.getElementById('btn-result-menu');
  if (menuBtn) {
    menuBtn.onclick = () => {
      playSound('click');
      showMainMenu();
    };
  }

  const adDoubleBtn = document.getElementById('btn-ad-double');
  if (adDoubleBtn) {
    adDoubleBtn.onclick = () => {
      playSound('click');
      showRewardedAd((success) => {
        if (success) {
          const reward = STAGES[game.stage - 1].reward;
          const save = getSave();
          save.gold = (save.gold || 0) + reward;
          setSave(save);
          document.getElementById('gold-display').textContent = save.gold;
          document.getElementById('shop-gold').textContent = save.gold;
          if (typeof fighterToast === 'function') {
            fighterToast(`✓ ربحت ${reward} ذهبية إضافية!`);
          }
          playSound('coin');
          adDoubleBtn.style.display = 'none';
        }
      });
    };
  // 🩸 أزرار Modal "لا توجد قلوب"
  const waitHeartBtn = document.getElementById('btn-wait-heart');
  if (waitHeartBtn) {
    waitHeartBtn.onclick = () => {
      playSound('click');
      const modal = document.getElementById('no-hearts-modal');
      if (modal) modal.classList.add('hidden');
      if (typeof fighterToast === 'function') {
        fighterToast('⏳ انتظر 30 دقيقة لتجديد قلب');
      }
    };
  }

  const adHeartModalBtn = document.getElementById('btn-watch-ad-heart-modal');
  if (adHeartModalBtn) {
    adHeartModalBtn.onclick = () => {
      playSound('click');
      showRewardedAd((success) => {
        if (success) {
          if (typeof addHeart === 'function') addHeart();
          if (typeof updateHeartsHUD === 'function') updateHeartsHUD();
          const modal = document.getElementById('no-hearts-modal');
          if (modal) modal.classList.add('hidden');
          if (typeof fighterToast === 'function') fighterToast('✓ ربحت قلباً!');
          playSound('coin');
        }
      });
    };
  }

  const closeHeartsModalBtn = document.getElementById('btn-close-hearts-modal');
  if (closeHeartsModalBtn) {
    closeHeartsModalBtn.onclick = () => {
      playSound('click');
      const modal = document.getElementById('no-hearts-modal');
      if (modal) modal.classList.add('hidden');
    };
  }
  }

  const adContinueBtn = document.getElementById('btn-ad-continue');
  if (adContinueBtn) {
    adContinueBtn.onclick = () => {
      playSound('click');
      showRewardedAd((success) => {
        if (success) {
          const f0 = game.fighters[0];
          const f1 = game.fighters[1];
          if (f0 && f1) {
            f0.hp = Math.round(f0.maxHp * 0.5);
            f0.ko = false;
            f0.state = 'idle';
            f0.stateTime = 0;
            f1.hp = Math.round(f1.maxHp * 0.5);
            game.battleEnded = false;
            game.timer = 30;
            game.running = true;
            hideResult();
            if (typeof fighterToast === 'function') {
              fighterToast('حياة إضافية! استمر في القتال');
            }
            adContinueBtn.style.display = 'none';
          }
        }
      });
    };
  }
}

// تشغيل ربط الأزرار بعد fighter.js (الذي يستخدم setTimeout 0)
setTimeout(setupGameButtons, 100);

console.log('✓ المرحلة 4 جاهزة — القتال الكامل مفعّل');