/* ================================================
   XFight 3D — المقاتلون المدرعون ونظام القتال الواقعي
   ================================================ */

// ============ إنشاء لافتة اسم فوق المقاتل ============
function createNameSprite(name, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(0,0,0,0.82)';
  ctx.beginPath();
  const r = 34, x = 10, y = 22, w = 492, h = 84;
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 50px Cairo, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 256, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.6, 1);
  sprite.renderOrder = 999;
  return sprite;
}

// ============ بناء نموذج مقاتل مدرع واقعي ============
function createFighterModel(config) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const accent = config.accentColor;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: config.bodyColor,
    metalness: 0.88,
    roughness: 0.25
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x07080c,
    metalness: 0.75,
    roughness: 0.4
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x3b4454,
    metalness: 0.92,
    roughness: 0.2
  });
  const accentMat = new THREE.MeshBasicMaterial({ color: accent });
  const accentGlowMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 1.4,
    metalness: 0.65,
    roughness: 0.2
  });
  const accentMetalMat = new THREE.MeshStandardMaterial({
    color: accent,
    metalness: 0.92,
    roughness: 0.18,
    emissive: accent,
    emissiveIntensity: 0.25
  });

  const parts = {};

  // ============ الجذع المدرع (TORSO) ============
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 1.91;
  body.add(torsoGroup);
  parts.torsoGroup = torsoGroup;

  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 1.12, 0.44),
    bodyMat
  );
  torso.castShadow = true;
  torso.receiveShadow = true;
  torsoGroup.add(torso);

  // درع الصدر الأمامي المزدوج
  for (const side of [-1, 1]) {
    const pecPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.42, 0.1),
      steelMat
    );
    pecPlate.position.set(side * 0.21, 0.22, 0.23);
    pecPlate.rotation.y = side * 0.12;
    pecPlate.castShadow = true;
    torsoGroup.add(pecPlate);
  }

  // مفاعل الطاقة في الصدر
  const chestCoreRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.13, 0.025, 8, 20),
    accentMetalMat
  );
  chestCoreRing.position.set(0, 0.22, 0.28);
  torsoGroup.add(chestCoreRing);

  const chestCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 12, 12),
    accentGlowMat
  );
  chestCore.position.set(0, 0.22, 0.29);
  torsoGroup.add(chestCore);

  // ألواح البطن المدرعة
  for (let row = 0; row < 3; row++) {
    const abPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.11, 0.08),
      darkMat
    );
    abPlate.position.set(0, -0.08 - row * 0.13, 0.23);
    torsoGroup.add(abPlate);
  }

  // درع الظهر والعمود الفقري المتوهج
  const backPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.65, 0.1),
    steelMat
  );
  backPlate.position.set(0, 0.12, -0.24);
  torsoGroup.add(backPlate);

  const spineGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.75, 0.05),
    accentGlowMat
  );
  spineGlow.position.set(0, 0.08, -0.29);
  torsoGroup.add(spineGlow);

  // ============ الرأس والخوذة القتالية ============
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.85;
  torsoGroup.add(headGroup);
  parts.headGroup = headGroup;

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 0.18, 10),
    darkMat
  );
  headGroup.add(neck);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 18, 18),
    bodyMat
  );
  head.position.y = 0.29;
  head.castShadow = true;
  headGroup.add(head);

  const jawGuard = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.16, 0.26),
    steelMat
  );
  jawGuard.position.set(0, 0.18, 0.12);
  headGroup.add(jawGuard);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.09, 0.1),
    accentGlowMat
  );
  visor.position.set(0, 0.31, 0.24);
  headGroup.add(visor);

  const helmetCrest = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.14, 0.44),
    accentMetalMat
  );
  helmetCrest.position.set(0, 0.56, -0.02);
  headGroup.add(helmetCrest);

  // ============ الذراعان المدرعتان ============
  function makeArm(side) {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.58, 0.54, 0);
    torsoGroup.add(shoulderGroup);

    const pad = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 14, 14),
      steelMat
    );
    pad.scale.set(1.05, 0.88, 1.05);
    pad.castShadow = true;
    shoulderGroup.add(pad);

    const padTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.06, 0.32),
      accentGlowMat
    );
    padTrim.position.y = 0.08;
    shoulderGroup.add(padTrim);

    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.55, 10),
      bodyMat
    );
    upperArm.position.y = -0.3;
    upperArm.castShadow = true;
    shoulderGroup.add(upperArm);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.y = -0.58;
    shoulderGroup.add(elbowGroup);

    const elbow = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 10),
      steelMat
    );
    elbowGroup.add(elbow);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.1, 0.5, 10),
      bodyMat
    );
    forearm.position.y = -0.25;
    forearm.castShadow = true;
    elbowGroup.add(forearm);

    const gauntlet = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.28, 0.26),
      steelMat
    );
    gauntlet.position.y = -0.32;
    elbowGroup.add(gauntlet);

    const gauntletLine = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.05, 0.28),
      accentGlowMat
    );
    gauntletLine.position.y = -0.32;
    elbowGroup.add(gauntletLine);

    const fist = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 0.26),
      accentMetalMat
    );
    fist.position.y = -0.58;
    fist.castShadow = true;
    elbowGroup.add(fist);

    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 12),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.65,
        depthWrite: false
      })
    );
    aura.position.y = -0.58;
    aura.visible = false;
    elbowGroup.add(aura);

    return { shoulderGroup, elbowGroup, aura };
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);
  parts.armL = armL.shoulderGroup;
  parts.armR = armR.shoulderGroup;
  parts.elbowL = armL.elbowGroup;
  parts.elbowR = armR.elbowGroup;
  parts.fistAuraL = armL.aura;
  parts.fistAuraR = armR.aura;

     // ============ الخصر والحزام ============
  const waist = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.28, 0.4),
    darkMat
  );
  waist.position.y = -0.55;
  waist.castShadow = true;
  torsoGroup.add(waist);

  const waistPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.2, 0.08),
    accentGlowMat
  );
  waistPlate.position.set(0, -0.55, 0.22);
  torsoGroup.add(waistPlate);

  // ============ الساقان المدرعتان ============
  function makeLeg(side) {
    const hipGroup = new THREE.Group();
    hipGroup.position.set(side * 0.24, -0.72, 0);
    torsoGroup.add(hipGroup);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.15, 0.55, 10),
      bodyMat
    );
    thigh.position.y = -0.28;
    thigh.castShadow = true;
    hipGroup.add(thigh);

    const thighGuard = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.36, 0.24),
      steelMat
    );
    thighGuard.position.set(side * 0.16, -0.26, 0);
    hipGroup.add(thighGuard);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.y = -0.55;
    hipGroup.add(kneeGroup);

    const knee = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.22, 0.26),
      accentMetalMat
    );
    kneeGroup.add(knee);

    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.13, 0.5, 10),
      bodyMat
    );
    shin.position.y = -0.28;
    shin.castShadow = true;
    kneeGroup.add(shin);

    const shinGuard = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.42, 0.08),
      steelMat
    );
    shinGuard.position.set(0, -0.28, 0.13);
    kneeGroup.add(shinGuard);

    const foot = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.16, 0.4),
      darkMat
    );
    foot.position.set(0, -0.57, 0.09);
    foot.castShadow = true;
    foot.receiveShadow = true;
    kneeGroup.add(foot);

    const footAura = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 10, 10),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.65,
        depthWrite: false
      })
    );
    footAura.position.set(0, -0.55, 0.15);
    footAura.visible = false;
    kneeGroup.add(footAura);

    return { hipGroup, kneeGroup, footAura };
  }

  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  parts.hipL = legL.hipGroup;
  parts.hipR = legR.hipGroup;
  parts.kneeL = legL.kneeGroup;
  parts.kneeR = legR.kneeGroup;
  parts.footAuraL = legL.footAura;
  parts.footAuraR = legR.footAura;

  // ============ إضافات الشخصيات الاحترافية ============
  if (config.style === 'gold') {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.32, 0.16, 8),
      accentGlowMat
    );
    crown.position.y = 0.58;
    headGroup.add(crown);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.028, 8, 24),
      new THREE.MeshBasicMaterial({ color: accent })
    );
    halo.position.y = 0.78;
    halo.rotation.x = Math.PI / 2;
    headGroup.add(halo);

    // أجنحة درع ذهبية خلف الكتفين
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.14, 0.05),
        accentMetalMat
      );
      wing.position.set(side * 0.45, 0.35, -0.28);
      wing.rotation.z = side * 0.45;
      wing.rotation.y = -side * 0.25;
      torsoGroup.add(wing);
    }

  } else if (config.style === 'dark_lord') {
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.46, 6),
        new THREE.MeshStandardMaterial({
          color: 0x1a0010,
          metalness: 0.95,
          roughness: 0.2,
          emissive: 0x660011,
          emissiveIntensity: 0.5
        })
      );
      horn.position.set(side * 0.17, 0.62, -0.05);
      horn.rotation.z = -side * 0.35;
      horn.rotation.x = -0.15;
      horn.castShadow = true;
      headGroup.add(horn);
    }

    visor.material = new THREE.MeshBasicMaterial({ color: 0xff0022 });
    const cape = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 1.6),
      new THREE.MeshStandardMaterial({
        color: 0x660000,
        emissive: 0xaa0000,
        emissiveIntensity: 0.45,
        side: THREE.DoubleSide,
        roughness: 0.85,
        metalness: 0.15
      })
    );
    cape.position.set(0, -0.4, -0.34);
    cape.rotation.x = 0.12;
    cape.castShadow = true;
    torsoGroup.add(cape);
    parts.cape = cape;

    for (const side of [-1, 1]) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.34, 6),
        accentMetalMat
      );
      spike.position.set(side * 0.66, 0.78, 0);
      spike.rotation.z = -side * 0.3;
      torsoGroup.add(spike);
    }

  } else if (config.style === 'aws_legend' || config.style === 'cyber') {
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.04, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0x00ff88 })
    );
    crown.position.y = 0.62;
    crown.rotation.x = Math.PI / 2;
    headGroup.add(crown);

    // شفرات طاقة على الساعدين
    for (const side of [-1, 1]) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.45, 0.12),
        accentGlowMat
      );
      blade.position.set(side * 0.16, -0.3, -0.14);
      (side === -1 ? parts.elbowL : parts.elbowR).add(blade);
    }

    const auraOpacity = config.style === 'aws_legend' ? 0.25 : 0.14;
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(1.0, 16, 16),
      new THREE.MeshBasicMaterial({
        color: config.accentColor,
        transparent: true,
        opacity: auraOpacity,
        depthWrite: false
      })
    );
    aura.position.y = 1.6;
    aura.scale.set(1, 1.5, 1);
    body.add(aura);
    parts.aura = aura;
    parts.auraBaseOpacity = auraOpacity;
  }

  // ============ لافتة الاسم فوق الرأس ============
  const nameSprite = createNameSprite(
    config.name,
    '#' + config.accentColor.toString(16).padStart(6, '0')
  );
  nameSprite.position.y = 3.9;
  root.add(nameSprite);
  parts.nameSprite = nameSprite;

  root.scale.setScalar(0.85);
  return { root, body, parts };
}

// ============ فئة المقاتل ونظام القتال الواقعي ============
class Fighter {
  constructor(config, x, facing) {
    this.config = config;
    const model = createFighterModel(config);
    this.root = model.root;
    this.body = model.body;
    this.parts = model.parts;

    this.root.position.set(x, 0, 0);
    this.root.rotation.y = facing * Math.PI / 2;
    scene.add(this.root);

    this.facing = facing;
    this.state = 'idle';
    this.stateTime = 0;
    this.elapsedTime = 0;

    this.speed = config.speed || 5.8;
    this.vx = 0;
    this.vz = 0;
    this.vy = 0;
    this.y = 0;
    this.onGround = true;

    this.attackCd = 0;
    this.blocking = false;
    this.hitDone = false;
    this.ko = false;

    // نظام الكومبو وردة الفعل الواقعية
    this.comboStep = 0;
    this.lastAttackTime = 0;
    this.hurtTimer = 0;

    this.energy = 0;
    this.hp = 100;
    this.maxHp = 100;
  }

  // استدعاء ردة فعل واقعية عند تلقي ضربة (من game.js)
  triggerHurt(heavy = false) {
    if (this.ko) return;
    this.hurtTimer = heavy ? 0.35 : 0.2;
    if (!this.blocking && this.state !== 'special') {
      this.state = 'hurt';
      this.stateTime = 0;
    }
    // دفع المقاتل للخلف قليلاً عند الإصابة
    const target = (typeof game !== 'undefined' && game.fighters) ? game.fighters.find(f => f !== this) : null;
    if (target) {
      const dx = this.root.position.x - target.root.position.x;
      const dz = this.root.position.z - target.root.position.z;
      const len = Math.sqrt(dx * dx + dz * dz) || 1;
      const knockback = this.blocking ? 0.25 : (heavy ? 0.85 : 0.45);
      this.root.position.x += (dx / len) * knockback;
      this.root.position.z += (dz / len) * knockback;
    }
  }

  update(dt, inputs) {
    this.stateTime += dt;
    this.elapsedTime += dt;
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);

    if (this.ko) {
      this.animate(dt);
      return;
    }

    const target = (typeof game !== 'undefined' && game.fighters) ? game.fighters.find(f => f !== this) : null;

    // ============ الصد ============
    if (inputs.block && this.onGround && this.hurtTimer <= 0 &&
        (this.state === 'idle' || this.state === 'walk' || this.state === 'block')) {
      this.blocking = true;
      this.state = 'block';
    } else {
      this.blocking = false;
      if (this.state === 'block') this.state = 'idle';
    }

    // ============ الحركة (360° سلسة) ============
    if (!this.blocking && this.hurtTimer <= 0 &&
        (this.state === 'idle' || this.state === 'walk' || this.state === 'jump')) {
      let mx = 0, mz = 0;
      if (inputs.left)  mx -= 1;
      if (inputs.right) mx += 1;
      if (inputs.up)    mz -= 1;
      if (inputs.down)  mz += 1;

      if ((mx !== 0 || mz !== 0) && this.onGround) {
        const len = Math.sqrt(mx * mx + mz * mz);
        this.vx = (mx / len) * this.speed * 0.62;
        this.vz = (mz / len) * this.speed * 0.62;
        if (this.state !== 'jump') this.state = 'walk';
      } else if (this.onGround) {
        this.vx *= Math.pow(0.0001, dt);
        this.vz *= Math.pow(0.0001, dt);
        if (this.state === 'walk') this.state = 'idle';
      }

      if (inputs.jump && this.onGround && this.state !== 'jump') {
        this.vy = 12.5;
        this.onGround = false;
        this.state = 'jump';
        this.stateTime = 0;
      }
    } else if (this.state === 'punch' || this.state === 'kick' || this.state === 'special') {
      // اندفاع واقعي للأمام نحو الخصم أثناء الضرب (Lunge)
      if (target && this.stateTime < 0.16) {
        const dx = target.root.position.x - this.root.position.x;
        const dz = target.root.position.z - this.root.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz) || 1;
        if (dist > 1.35) {
          const lungeSpeed = this.state === 'special' ? 7.5 : 5.2;
          this.vx = (dx / dist) * lungeSpeed;
          this.vz = (dz / dist) * lungeSpeed;
        } else {
          this.vx = 0;
          this.vz = 0;
        }
      } else {
        this.vx *= 0.8;
        this.vz *= 0.8;
      }
    }

    // تطبيق الحركة في X و Z
    this.root.position.x += this.vx * dt;
    this.root.position.z += (this.vz || 0) * dt;

    // قفل النظر على الخصم دائماً (Lock-On)
    if (target) {
      const dx = target.root.position.x - this.root.position.x;
      const dz = target.root.position.z - this.root.position.z;
      this.facing = dx >= 0 ? 1 : -1;
      this.root.rotation.y = Math.atan2(dx, dz);
    }

    // حدود الحلبة الدائرية
    const ARENA_R = 5.5;
    const rNow = Math.sqrt(
      this.root.position.x * this.root.position.x +
      this.root.position.z * this.root.position.z
    );
    if (rNow > ARENA_R) {
      const k = ARENA_R / rNow;
      this.root.position.x *= k;
      this.root.position.z *= k;
    }

    // فيزياء رأسية
    if (!this.onGround) {
      this.vy -= 26 * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.onGround = true;
        this.vy = 0;
        if (this.state === 'jump') this.state = 'idle';
      }
      this.root.position.y = this.y;
    }

    // ============ الهجمات المتتالية (Combo System) ============
    const canAttack = this.onGround && this.attackCd <= 0 && this.hurtTimer <= 0 &&
                      (this.state === 'idle' || this.state === 'walk');

    if (inputs.punch && canAttack) {
      if (this.elapsedTime - this.lastAttackTime < 1.1) {
        this.comboStep = (this.comboStep + 1) % 2; // تبديل بين اللكمة اليمنى واليسرى
      } else {
        this.comboStep = 0;
      }
      this.lastAttackTime = this.elapsedTime;
      this.state = 'punch';
      this.stateTime = 0;
      this.attackCd = 0.42;
      this.hitDone = false;
    } else if (inputs.kick && canAttack) {
      this.comboStep = (this.elapsedTime - this.lastAttackTime < 1.2) ? 1 : 0;
      this.lastAttackTime = this.elapsedTime;
      this.state = 'kick';
      this.stateTime = 0;
      this.attackCd = 0.56;
      this.hitDone = false;
    } else if (inputs.special && canAttack) {
      this.state = 'special';
      this.stateTime = 0;
      this.attackCd = 1.1;
      this.hitDone = false;
    }

    // ============ الخروج من الحالات ============
    if (this.state === 'punch' && this.stateTime > 0.30) this.state = 'idle';
    else if (this.state === 'kick' && this.stateTime > 0.40) this.state = 'idle';
    else if (this.state === 'special' && this.stateTime > 0.72) this.state = 'idle';
    else if (this.state === 'hurt' && this.hurtTimer <= 0) this.state = 'idle';

    this.animate(dt);
  }

     animate(dt) {
    const P = this.parts;
    const s = this.state;
    const t = this.stateTime;
    const time = this.elapsedTime;
    const smooth = Math.min(1, dt * 26);

    let armRx = -0.22, armRz = 0.16, armLx = -0.22, armLz = -0.16;
    let elbowRx = -0.45, elbowLx = -0.45;
    let hipRx = 0, hipLx = 0;
    let kneeRx = 0.12, kneeLx = 0.12;
    let bodyRotX = 0, bodyRotY = 0, bodyRotZ = 0, bodyY = 0;
    let showAuraR = false, showAuraL = false;
    let showFootR = false, showFootL = false;

    if (s === 'idle') {
      bodyY = Math.abs(Math.sin(time * 3.2)) * 0.03;
      armRx = -0.35 + Math.sin(time * 3.2) * 0.06;
      armLx = -0.45 - Math.sin(time * 3.2) * 0.06;
      elbowRx = -0.75;
      elbowLx = -0.85;
      bodyRotY = 0.18;

    } else if (s === 'walk') {
      const w = Math.sin(time * 13) * 0.65;
      hipRx = w;
      hipLx = -w;
      kneeRx = Math.max(0, -w * 0.65) + 0.12;
      kneeLx = Math.max(0, w * 0.65) + 0.12;
      armRx = -w * 0.45 - 0.35;
      armLx = w * 0.45 - 0.35;
      elbowRx = -0.7;
      elbowLx = -0.7;
      bodyY = Math.abs(Math.cos(time * 13)) * 0.04;

    } else if (s === 'punch') {
      const p = t < 0.12 ? t / 0.12 : Math.max(0, 1 - (t - 0.12) / 0.18);
      if (this.comboStep === 0) {
        armRx = -Math.PI * 0.52 * p - 0.2;
        elbowRx = -0.45 * (1 - p);
        armLx = -0.6;
        elbowLx = -0.9;
        bodyRotY = -0.35 * p;
        bodyRotX = 0.12 * p;
        showAuraR = p > 0.45;
      } else {
        armLx = -Math.PI * 0.55 * p - 0.2;
        elbowLx = -0.5 * (1 - p);
        armRx = -0.6;
        elbowRx = -0.9;
        bodyRotY = 0.4 * p;
        bodyRotX = 0.14 * p;
        showAuraL = p > 0.45;
      }

    } else if (s === 'kick') {
      const p = t < 0.16 ? t / 0.16 : Math.max(0, 1 - (t - 0.16) / 0.24);
      if (this.comboStep === 0) {
        hipRx = -Math.PI * 0.58 * p;
        kneeRx = 0.1 * (1 - p);
        armLx = -Math.PI * 0.35 * p;
        armRx = 0.25 * p;
        bodyRotX = -0.18 * p;
        showFootR = p > 0.45;
      } else {
        hipLx = -Math.PI * 0.65 * p;
        kneeLx = 0.1 * (1 - p);
        bodyRotY = -0.45 * p;
        bodyRotZ = -0.22 * p;
        armRx = -0.4;
        armLx = 0.3 * p;
        showFootL = p > 0.45;
      }

    } else if (s === 'block') {
      armRx = -Math.PI * 0.62;
      armLx = -Math.PI * 0.62;
      armRz = 0.35;
      armLz = -0.35;
      elbowRx = -Math.PI * 0.48;
      elbowLx = -Math.PI * 0.48;
      bodyRotX = -0.08;

    } else if (s === 'jump') {
      hipRx = -0.65;
      hipLx = -0.45;
      kneeRx = 0.65;
      kneeLx = 0.55;
      armRx = -Math.PI * 0.55;
      armLx = -Math.PI * 0.55;

    } else if (s === 'hurt') {
      const p = Math.sin(Math.min(1, t / 0.22) * Math.PI);
      bodyRotX = -0.35 * p;
      bodyRotZ = (Math.random() - 0.5) * 0.12 * p;
      armRx = 0.25 * p;
      armLx = 0.25 * p;

    } else if (s === 'special') {
      const p = Math.min(1, t / 0.28);
      armRx = -Math.PI * 0.65 * p;
      armLx = -Math.PI * 0.65 * p;
      armRz = -0.25 * p;
      armLz = 0.25 * p;
      bodyRotX = 0.18 * p;
      showAuraR = true;
      showAuraL = true;
      showFootR = true;
      showFootL = true;

    } else if (s === 'ko') {
      const p = Math.min(1, t / 0.6);
      bodyRotX = -Math.PI * 0.5 * p;
      bodyY = 0.4 * p;
      armRx = 0.3 * p;
      armLx = -0.3 * p;
    }

    P.armR.rotation.x += (armRx - P.armR.rotation.x) * smooth;
    P.armR.rotation.z += (armRz - P.armR.rotation.z) * smooth;
    P.armL.rotation.x += (armLx - P.armL.rotation.x) * smooth;
    P.armL.rotation.z += (armLz - P.armL.rotation.z) * smooth;
    P.elbowR.rotation.x += (elbowRx - P.elbowR.rotation.x) * smooth;
    P.elbowL.rotation.x += (elbowLx - P.elbowL.rotation.x) * smooth;
    P.hipR.rotation.x += (hipRx - P.hipR.rotation.x) * smooth;
    P.hipL.rotation.x += (hipLx - P.hipL.rotation.x) * smooth;
    P.kneeR.rotation.x += (kneeRx - P.kneeR.rotation.x) * smooth;
    P.kneeL.rotation.x += (kneeLx - P.kneeL.rotation.x) * smooth;

    this.body.rotation.x += (bodyRotX - this.body.rotation.x) * smooth;
    this.body.rotation.y += (bodyRotY - this.body.rotation.y) * smooth;
    this.body.rotation.z += (bodyRotZ - this.body.rotation.z) * smooth;

    if (s === 'ko') {
      this.body.position.y = bodyY;
    } else {
      this.body.position.y += (bodyY - this.body.position.y) * smooth;
    }

    P.fistAuraR.visible = showAuraR;
    P.fistAuraL.visible = showAuraL;
    if (P.footAuraR) P.footAuraR.visible = showFootR;
    if (P.footAuraL) P.footAuraL.visible = showFootL;

    const pulseSc = 1 + Math.sin(time * 22) * 0.18;
    if (showAuraR) P.fistAuraR.scale.setScalar(pulseSc);
    if (showAuraL) P.fistAuraL.scale.setScalar(pulseSc);
    if (showFootR && P.footAuraR) P.footAuraR.scale.setScalar(pulseSc);
    if (showFootL && P.footAuraL) P.footAuraL.scale.setScalar(pulseSc);

    if (P.aura && P.auraBaseOpacity !== undefined) {
      P.aura.material.opacity = P.auraBaseOpacity * (0.7 + 0.3 * Math.sin(time * 3));
      const auraScale = 1 + 0.05 * Math.sin(time * 2.5);
      P.aura.scale.set(auraScale, 1.5 * auraScale, auraScale);
    }

    if (P.cape) {
      P.cape.rotation.x = 0.12 + Math.sin(time * 4) * 0.16;
      P.cape.rotation.z = Math.sin(time * 3) * 0.05;
    }
  }

  dispose() {
    scene.remove(this.root);
    this.root.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
        else o.material.dispose();
      }
    });
  }
}

// ============ وضع تجريبي ============
const demo = {
  active: false,
  fighters: [],
  inputs: {
    left: false, right: false, up: false, down: false,
    jump: false, punch: false, kick: false, block: false, special: false
  }
};

function fighterToast(msg) {
  const el = document.getElementById('status-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2500);
}

function startDemo() {
  if (demo.active) return;
  demo.active = true;

  const f1 = new Fighter(FIGHTERS_DATA.aws_legend, -2.5, 1);
  const f2 = new Fighter(FIGHTERS_DATA.zill_dark, 2.5, -1);
  demo.fighters = [f1, f2];

  if (typeof setCameraOrbit === 'function') setCameraOrbit(false);
  document.getElementById('hud-top').style.display = 'flex';
  document.getElementById('controls').style.display = 'flex';
  document.getElementById('menu-screen').classList.add('hidden');

  document.getElementById('p1-name').textContent = f1.config.name;
  document.getElementById('p1-portrait').textContent = f1.config.portrait || '🛡️';
  document.getElementById('p2-name').textContent = f2.config.name;
  document.getElementById('p2-portrait').textContent = f2.config.portrait || '👹';

  for (const k in demo.inputs) demo.inputs[k] = false;
  fighterToast('🥊 وضع تجريبي — جرّب الكومبو والحركات!');
}

function stopDemo() {
  if (!demo.active) return;
  demo.active = false;
  demo.fighters.forEach(f => f && f.dispose());
  demo.fighters = [];
  if (typeof setCameraOrbit === 'function') setCameraOrbit(true);
  document.getElementById('hud-top').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  document.getElementById('menu-screen').classList.remove('hidden');
}

function updateGame(dt) {
  if (!demo.active) return;
  if (demo.fighters[0]) demo.fighters[0].update(dt, demo.inputs);
  if (demo.fighters[1]) demo.fighters[1].update(dt, {});
}

// ربط أزرار التحكم
function setupDemoControls() {
  const bindings = [
    ['btn-jump', 'jump'], ['btn-punch', 'punch'],
    ['btn-kick', 'kick'], ['btn-block', 'block'],
    ['btn-special', 'special']
  ];

  bindings.forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (!el) return;

    const down = (e) => {
      e.preventDefault();
      demo.inputs[key] = true;
      el.classList.add('pressed');
      if (typeof playSound === 'function') {
        if (key === 'punch') playSound('punch');
        else if (key === 'kick') playSound('kick');
        else if (key === 'jump') playSound('jump');
        else if (key === 'block') playSound('block');
        else if (key === 'special') playSound('special');
      }
      if (typeof initAudio === 'function') initAudio();
    };
    const up = (e) => {
      e.preventDefault();
      demo.inputs[key] = false;
      el.classList.remove('pressed');
    };

    el.addEventListener('touchstart', down, { passive: false });
    el.addEventListener('touchend', up, { passive: false });
    el.addEventListener('touchcancel', up, { passive: false });
    el.addEventListener('mousedown', down);
    el.addEventListener('mouseup', up);
    el.addEventListener('mouseleave', up);
  });

  setupJoystick();
  setupCameraDrag();

  const keyMap = {
    'KeyA': 'left', 'ArrowLeft': 'left',
    'KeyD': 'right', 'ArrowRight': 'right',
    'KeyW': 'jump', 'ArrowUp': 'jump', 'Space': 'jump',
    'KeyF': 'punch', 'KeyG': 'kick',
    'KeyH': 'block', 'KeyR': 'special'
  };
  addEventListener('keydown', e => {
    if (keyMap[e.code]) {
      e.preventDefault();
      demo.inputs[keyMap[e.code]] = true;
    }
  });
  addEventListener('keyup', e => {
    if (keyMap[e.code]) {
      e.preventDefault();
      demo.inputs[keyMap[e.code]] = false;
    }
  });
}

// ============ Joystick ============
function setupJoystick() {
  const zone = document.getElementById('joystick-zone');
  const base = document.getElementById('joystick-base');
  const knob = document.getElementById('joystick-knob');
  if (!zone || !base || !knob) return;

  let active = false;
  let baseRect = null;
  let touchId = null;

  function getTouch(e) {
    if (e.touches) {
      for (let i = 0; i < e.touches.length; i++) {
        if (e.touches[i].identifier === touchId) return e.touches[i];
      }
      return null;
    }
    return e;
  }

  function start(e) {
    if (e.preventDefault) e.preventDefault();
    active = true;
    baseRect = base.getBoundingClientRect();
    touchId = e.touches ? e.touches[0].identifier : 'mouse';
    move(e);
  }

  function move(e) {
    if (!active) return;
    if (e.preventDefault) e.preventDefault();
    const touch = getTouch(e);
    if (!touch) return;

    const centerX = baseRect.left + baseRect.width / 2;
    const centerY = baseRect.top + baseRect.height / 2;
    let dx = touch.clientX - centerX;
    let dy = touch.clientY - centerY;

    const maxDist = baseRect.width / 2 - 12;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > maxDist) {
      dx = (dx / dist) * maxDist;
      dy = (dy / dist) * maxDist;
    }

    knob.style.transform = `translate(${dx}px, ${dy}px)`;

    const normX = dx / maxDist;
    const normY = dy / maxDist;
    const deadzone = 0.03;

    if (typeof demo !== 'undefined' && demo && demo.inputs) {
      demo.inputs.left  = normX < -deadzone;
      demo.inputs.right = normX >  deadzone;
      demo.inputs.up    = normY < -deadzone;
      demo.inputs.down  = normY >  deadzone;
    }
  }

  function end(e) {
    if (!active) return;
    if (e.preventDefault) e.preventDefault();
    active = false;
    knob.style.transform = 'translate(0, 0)';
    if (typeof demo !== 'undefined' && demo && demo.inputs) {
      demo.inputs.left = false;
      demo.inputs.right = false;
      demo.inputs.up = false;
      demo.inputs.down = false;
    }
  }

  zone.addEventListener('touchstart', start, { passive: false });
  zone.addEventListener('touchmove', move, { passive: false });
  zone.addEventListener('touchend', end, { passive: false });
  zone.addEventListener('touchcancel', end, { passive: false });
  zone.addEventListener('mousedown', start);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
}

// ============ Camera Drag ============
function setupCameraDrag() {
  const overlay = document.getElementById('camera-drag-area');
  if (!overlay) return;

  let active = false;
  let startX = 0;
  let startAngle = 0;
  let touchId = null;

  function getTouch(e) {
    if (e.touches) {
      for (let i = 0; i < e.touches.length; i++) {
        if (e.touches[i].identifier === touchId) return e.touches[i];
      }
      return null;
    }
    return e;
  }

  function start(e) {
    if (e.preventDefault) e.preventDefault();
    active = true;
    const touch = e.touches ? e.touches[0] : e;
    touchId = e.touches ? e.touches[0].identifier : 'mouse';
    startX = touch.clientX;
    if (typeof battleCameraDragAngle !== 'undefined') {
      startAngle = battleCameraDragAngle;
    }
  }

  function move(e) {
    if (!active) return;
    if (e.preventDefault) e.preventDefault();
    const touch = getTouch(e);
    if (!touch) return;
    const dx = touch.clientX - startX;
    if (typeof battleCameraDragAngle !== 'undefined') {
      battleCameraDragAngle = Math.max(-0.5, Math.min(0.5, startAngle + dx * 0.005));
    }
  }

  function end(e) {
    active = false;
  }

  overlay.addEventListener('touchstart', start, { passive: false });
  overlay.addEventListener('touchmove', move, { passive: false });
  overlay.addEventListener('touchend', end, { passive: false });
  overlay.addEventListener('touchcancel', end, { passive: false });
  overlay.addEventListener('mousedown', start);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
}

// ============ التهيئة ============
document.addEventListener('DOMContentLoaded', () => {
  setupDemoControls();

  setTimeout(() => {
    const btn = document.getElementById('btn-campaign');
    if (btn) {
      btn.onclick = () => {
        if (demo.active) return;
        if (typeof startCampaignBattle === 'function') {
          startCampaignBattle(1);
        } else {
          startDemo();
        }
      };
    }
  }, 0);

  console.log('✓ XFight 3D — المقاتلون المدرعون ونظام القتال جاهز');
});
