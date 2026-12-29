/* ================================================
   Aws Fight 3D — المرحلة 3: المقاتلون المُجسّمون
   ================================================ */
// ============ إنشاء لافتة اسم فوق المقاتل ============
function createNameSprite(name, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // خلفية بيضاوية داكنة
  ctx.fillStyle = 'rgba(0,0,0,0.8)';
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

  // إطار ملون
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.stroke();

  // النص
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px Cairo, Arial, sans-serif';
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
// ============ بناء نموذج مقاتل ============
function createFighterModel(config) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const accent = config.accentColor;

  // ============ المواد ============
  const bodyMat = new THREE.MeshStandardMaterial({
    color: config.bodyColor,
    metalness: 0.85,
    roughness: 0.3
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x08080c,
    metalness: 0.7,
    roughness: 0.45
  });
  const accentMat = new THREE.MeshBasicMaterial({ color: accent });
  const accentGlowMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 1.2,
    metalness: 0.6,
    roughness: 0.25
  });
  const accentMetalMat = new THREE.MeshStandardMaterial({
    color: accent,
    metalness: 0.9,
    roughness: 0.2
  });

  const parts = {};

  // ============ الجذع (TORSO) ============
  // torsoGroup.y = 1.91 → القدمين على الأرض y=0
  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 1.91;
  body.add(torsoGroup);
  parts.torsoGroup = torsoGroup;

  // الجذع الرئيسي
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 1.1, 0.42),
    bodyMat
  );
  torso.castShadow = true;
  torso.receiveShadow = true;
  torsoGroup.add(torso);

  // لوح الصدر المتوهج
  const chest = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.4, 0.08),
    accentGlowMat
  );
  chest.position.set(0, 0.2, 0.24);
  torsoGroup.add(chest);

  // قلب الصدر (كرة صغيرة)
  const chestCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    accentMat
  );
  chestCore.position.set(0, 0.2, 0.3);
  torsoGroup.add(chestCore);

  // لوح الظهر
  const backPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.35, 0.06),
    accentMat
  );
  backPlate.position.set(0, 0.15, -0.24);
  torsoGroup.add(backPlate);

  // ============ الرأس ============
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.85;
  torsoGroup.add(headGroup);
  parts.headGroup = headGroup;

  // الرقبة
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.12, 0.15, 8),
    darkMat
  );
  headGroup.add(neck);

  // الرأس
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 16, 16),
    bodyMat
  );
  head.position.y = 0.28;
  head.castShadow = true;
  headGroup.add(head);

  // القناع / النظارة المتوهجة
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.09, 0.08),
    accentGlowMat
  );
  visor.position.set(0, 0.3, 0.23);
  headGroup.add(visor);

  // العينان (نقطتان متوهجتان)
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 6, 6),
      accentMat
    );
    eye.position.set(side * 0.11, 0.31, 0.26);
    headGroup.add(eye);
  }

  // ============ الذراعان ============
  function makeArm(side) {
    const shoulderGroup = new THREE.Group();
    shoulderGroup.position.set(side * 0.56, 0.55, 0);
    torsoGroup.add(shoulderGroup);

    // كتف مدرّع متوهج
    const pad = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      accentGlowMat
    );
    pad.scale.set(1, 0.85, 1);
    pad.castShadow = true;
    shoulderGroup.add(pad);

    // عضد
    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.11, 0.55, 8),
      bodyMat
    );
    upperArm.position.y = -0.3;
    upperArm.castShadow = true;
    shoulderGroup.add(upperArm);

    // مفصل الكوع
    const elbowGroup = new THREE.Group();
    elbowGroup.position.y = -0.58;
    shoulderGroup.add(elbowGroup);

    // الكوع
    const elbow = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      darkMat
    );
    elbowGroup.add(elbow);

    // الساعد
    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.09, 0.5, 8),
      bodyMat
    );
    forearm.position.y = -0.25;
    forearm.castShadow = true;
    elbowGroup.add(forearm);

    // واقي الساعد (Gauntlet)
    const gauntlet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.14, 0.14, 8),
      accentMat
    );
    gauntlet.position.y = -0.32;
    elbowGroup.add(gauntlet);

    // القبضة
    const fist = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 10, 10),
      bodyMat
    );
    fist.position.y = -0.58;
    fist.castShadow = true;
    elbowGroup.add(fist);

    // هالة طاقة حول القبضة (تظهر عند اللكمة/الضربة الخاصة)
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 12),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.5,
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

  // ============ الخصر ============
  const waist = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.3, 0.38),
    darkMat
  );
  waist.position.y = -0.55;
  waist.castShadow = true;
  torsoGroup.add(waist);

  // لوح خصر أمامي
  const waistPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.18, 0.06),
    accentMat
  );
  waistPlate.position.set(0, -0.55, 0.21);
  torsoGroup.add(waistPlate);

  // ============ الساقان ============
  function makeLeg(side) {
    const hipGroup = new THREE.Group();
    hipGroup.position.set(side * 0.24, -0.72, 0);
    torsoGroup.add(hipGroup);

    // فخذ
    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.15, 0.55, 8),
      bodyMat
    );
    thigh.position.y = -0.28;
    thigh.castShadow = true;
    hipGroup.add(thigh);

    // مفصل الركبة
    const kneeGroup = new THREE.Group();
    kneeGroup.position.y = -0.55;
    hipGroup.add(kneeGroup);

    // واقي الركبة
    const knee = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      accentMat
    );
    kneeGroup.add(knee);

    // الساق
    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.5, 8),
      bodyMat
    );
    shin.position.y = -0.28;
    shin.castShadow = true;
    kneeGroup.add(shin);

    // القدم
    const foot = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.14, 0.36),
      darkMat
    );
    foot.position.set(0, -0.57, 0.08);
    foot.castShadow = true;
    foot.receiveShadow = true;
    kneeGroup.add(foot);

    return { hipGroup, kneeGroup };
  }

  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  parts.hipL = legL.hipGroup;
  parts.hipR = legR.hipGroup;
  parts.kneeL = legL.kneeGroup;
  parts.kneeR = legR.kneeGroup;

  // ============ إضافات حسب النمط (STYLE EXTRAS) ============
  if (config.style === 'ninja') {
    // قبعة النينجا
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.75),
      darkMat
    );
    hood.position.y = 0.3;
    headGroup.add(hood);

    // قناع الوجه
    const mask = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.2, 0.06),
      darkMat
    );
    mask.position.set(0, 0.2, 0.24);
    headGroup.add(mask);

    // ألواح خصر جانبية (تنورة الساموراي)
    const skirtL = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.35, 0.14),
      darkMat
    );
    skirtL.position.set(-0.32, -0.85, 0);
    torsoGroup.add(skirtL);

    const skirtR = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.35, 0.14),
      darkMat
    );
    skirtR.position.set(0.32, -0.85, 0);
    torsoGroup.add(skirtR);

  } else if (config.style === 'rock') {
    // درع أثقل وأضخم
    torso.scale.set(1.15, 1.05, 1.2);

    // كتفان إضافيان كبيران
    for (const side of [-1, 1]) {
      const bigPad = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.18, 0.3),
        accentMetalMat
      );
      bigPad.position.set(side * 0.66, 0.55, 0);
      torsoGroup.add(bigPad);
    }

    // قبضات أكبر
    armL.elbowGroup.children.forEach(c => {
      if (Math.abs(c.position.y + 0.58) < 0.01) c.scale.setScalar(1.3);
    });
    armR.elbowGroup.children.forEach(c => {
      if (Math.abs(c.position.y + 0.58) < 0.01) c.scale.setScalar(1.3);
    });

  } else if (config.style === 'gold') {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.32, 0.16, 8),
      accentGlowMat
    );
    crown.position.y = 0.56;
    headGroup.add(crown);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.4, 0.025, 8, 24),
      new THREE.MeshBasicMaterial({ color: accent })
    );
    halo.position.y = 0.75;
    halo.rotation.x = Math.PI / 2;
    headGroup.add(halo);

    const ornament = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      accentGlowMat
    );
    ornament.position.set(0, 0.2, 0.28);
    torsoGroup.add(ornament);

  } else if (config.style === 'dark_lord') {
    // ============ زعيم الظلام: قرون + عيون حمراء + عباءة ============

    // قرون
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(
        new THREE.ConeGeometry(0.09, 0.42, 6),
        new THREE.MeshStandardMaterial({
          color: 0x1a0010,
          metalness: 0.95,
          roughness: 0.2,
          emissive: 0x440011,
          emissiveIntensity: 0.35
        })
      );
      horn.position.set(side * 0.16, 0.6, -0.05);
      horn.rotation.z = -side * 0.35;
      horn.rotation.x = -0.15;
      horn.castShadow = true;
      headGroup.add(horn);
    }

    // عيون حمراء متوهجة
    visor.material = new THREE.MeshBasicMaterial({ color: 0xff0022 });
    for (const side of [-1, 1]) {
      const eyeGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff0022 })
      );
      eyeGlow.position.set(side * 0.11, 0.31, 0.27);
      headGroup.add(eyeGlow);
    }

    // عباءة خلفية
    const cape = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 1.55),
      new THREE.MeshStandardMaterial({
        color: 0x660000,
        emissive: 0xaa0000,
        emissiveIntensity: 0.4,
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

    // أشواك كتف
    for (const side of [-1, 1]) {
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.1, 0.3, 6),
        new THREE.MeshStandardMaterial({
          color: 0x1a0010,
          metalness: 0.9,
          roughness: 0.3
        })
      );
      spike.position.set(side * 0.65, 0.78, 0);
      spike.rotation.z = -side * 0.3;
      torsoGroup.add(spike);
    }

  } else if (config.style === 'aws_legend') {
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.04, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0x00ff88 })
    );
    crown.position.y = 0.6;
    crown.rotation.x = Math.PI / 2;
    headGroup.add(crown);

    for (const side of [-1, 1]) {
      const sp = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 12, 12),
        new THREE.MeshBasicMaterial({
          color: 0x00ff88, transparent: true, opacity: 0.55, depthWrite: false
        })
      );
      sp.position.set(side * 0.6, 0.55, 0);
      torsoGroup.add(sp);
    }
  }

  // ============ درع أوس الأخضر/الذهبي (يطبّق على cyber و aws_legend) ============
  if (config.style === 'cyber' || config.style === 'aws_legend') {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffdd00,
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0xffaa00,
      emissiveIntensity: 0.35
    });
    // إطار ذهبي على الكتفين
    for (const side of [-1, 1]) {
      const trim = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.028, 6, 16),
        goldMat
      );
      trim.position.set(side * 0.56, 0.55, 0);
      trim.rotation.x = Math.PI / 2;
      torsoGroup.add(trim);
    }
    // حزام ذهبي
    const belt = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.035, 6, 20),
      goldMat
    );
    belt.position.y = -0.55;
    belt.rotation.x = Math.PI / 2;
    torsoGroup.add(belt);
    // شريط ذهبي على الصدر
    const chestGold = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.035, 0.06),
      goldMat
    );
    chestGold.position.set(0, 0.05, 0.25);
    torsoGroup.add(chestGold);
    // واقيات ركبة ذهبية
    for (const side of [-1, 1]) {
      const kneeGold = new THREE.Mesh(
        new THREE.TorusGeometry(0.13, 0.022, 6, 14),
        goldMat
      );
      kneeGold.position.set(side * 0.24, -1.27, 0);
      kneeGold.rotation.x = Math.PI / 2;
      torsoGroup.add(kneeGold);
    }
  }

  // ============ تقوية توهج زعيم الظلام ============
  if (config.style === 'dark_lord') {
    // نواة حمراء متوهجة في الصدر
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xff0022 })
    );
    core.position.set(0, 0.2, 0.28);
    torsoGroup.add(core);
    // خطوط حمراء متوهجة على الأطراف
    const seamMat = new THREE.MeshBasicMaterial({ color: 0xff0022 });
    const seamCoords = [
      [ 0,  0.5,  0.24, 0.35, 0.035, 0.04],
      [ 0, -0.35, 0.24, 0.35, 0.035, 0.04],
    ];
    seamCoords.forEach(([x, y, z, w, h, d]) => {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), seamMat);
      seam.position.set(x, y, z);
      torsoGroup.add(seam);
    });
    // زيادة توهج الخوذة والقناع
    if (visor && visor.material && visor.material.emissiveIntensity !== undefined) {
      visor.material.emissiveIntensity = 2.0;
    }
  }
 

  // ============ هالة الطاقة (لأوس العادي والأسطوري) ============
  if (config.style === 'cyber' || config.style === 'aws_legend') {
    const auraOpacity = config.style === 'aws_legend' ? 0.3 : 0.14;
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
  nameSprite.position.y = 3.85;
  root.add(nameSprite);
  parts.nameSprite = nameSprite;

  // تصغير النموذج ليُلائم الكاميرا
  root.scale.setScalar(0.85);

  return { root, body, parts };
}

// ============ فئة المقاتل ============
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

    this.speed = config.speed || 5.5;
        this.vx = 0;
    this.vz = 0;
    this.vy = 0;
    this.y = 0;
    this.onGround = true;

    this.attackCd = 0;
    this.blocking = false;
    this.hitDone = false;
    this.ko = false;

    // للاستخدام في المرحلة 4
    this.energy = 0;
    this.hp = 100;
    this.maxHp = 100;
  }

  update(dt, inputs) {
    this.stateTime += dt;
    this.elapsedTime += dt;
    this.attackCd = Math.max(0, this.attackCd - dt);

    if (this.ko) {
      this.animate(dt);
      return;
    }

    // ============ الصد ============
    if (inputs.block && this.onGround &&
        (this.state === 'idle' || this.state === 'walk' || this.state === 'block')) {
      this.blocking = true;
      this.state = 'block';
    } else {
      this.blocking = false;
      if (this.state === 'block') this.state = 'idle';
    }

    // ============ الحركة (360° سريعة) ============
    if (!this.blocking &&
        (this.state === 'idle' || this.state === 'walk' || this.state === 'jump')) {
      let mx = 0, mz = 0;
      if (inputs.left)  mx -= 1;
      if (inputs.right) mx += 1;
      if (inputs.up)    mz -= 1;   // ابتعاد عن الكاميرا
      if (inputs.down)  mz += 1;   // اقتراب

      if ((mx !== 0 || mz !== 0) && this.onGround) {
        // تطبيع القطرية للحفاظ على سرعة موحدة
        const len = Math.sqrt(mx * mx + mz * mz);
        this.vx = (mx / len) * this.speed *0.55;
        this.vz = (mz / len) * this.speed * 0.55;
        if (this.state !== 'jump') this.state = 'walk';
      } else if (this.onGround) {
        this.vx *= Math.pow(0.0001, dt);
        this.vz *= Math.pow(0.0001, dt);
        if (this.state === 'walk') this.state = 'idle';
      }

      if (inputs.jump && this.onGround && this.state !== 'jump') {
        this.vy = 12;
        this.onGround = false;
        this.state = 'jump';
        this.stateTime = 0;
      }
    }

    // تطبيق الحركة في X و Z
    this.root.position.x += this.vx * dt;
    this.root.position.z += (this.vz || 0) * dt;
// قفل النظر على الخصم دائماً (Lock-On)
    const target = (typeof game !== 'undefined' && game.fighters) ? game.fighters.find(f => f !== this) : null;
    if (target) {
      const dx = target.root.position.x - this.root.position.x;
      const dz = target.root.position.z - this.root.position.z;
      this.facing = dx >= 0 ? 1 : -1;
      this.root.rotation.y = Math.atan2(dx, dz);
    }
    // 🎯 حدود الحلبة الدائرية (نصف قطر 5.5)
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

    // ============ الهجمات (أنيميشن فقط في المرحلة 3) ============
    const canAttack = this.onGround && this.attackCd <= 0 &&
                      (this.state === 'idle' || this.state === 'walk');

    if (inputs.punch && canAttack) {
      this.state = 'punch';
      this.stateTime = 0;
      this.attackCd = 0.5;
      this.hitDone = false;
    } else if (inputs.kick && canAttack) {
      this.state = 'kick';
      this.stateTime = 0;
      this.attackCd = 0.65;
      this.hitDone = false;
    } else if (inputs.special && canAttack) {
      this.state = 'special';
      this.stateTime = 0;
      this.attackCd = 1.2;
      this.hitDone = false;
    }

    // ============ الخروج من الحالات ============
    if (this.state === 'punch' && this.stateTime > 0.32) this.state = 'idle';
    else if (this.state === 'kick' && this.stateTime > 0.42) this.state = 'idle';
    else if (this.state === 'special' && this.stateTime > 0.75) this.state = 'idle';

    this.animate(dt);
  }

  animate(dt) {
    const P = this.parts;
    const s = this.state;
    const t = this.stateTime;
    const time = this.elapsedTime;
    const smooth = Math.min(1, dt * 25);

    // قيم افتراضية
    let armRx = -0.15, armRz = 0.15, armLx = -0.15, armLz = -0.15;
    let elbowRx = -0.3, elbowLx = -0.3;
    let hipRx = 0, hipLx = 0;
    let kneeRx = 0.1, kneeLx = 0.1;
    let bodyRotX = 0, bodyY = 0;
    let showAuraR = false, showAuraL = false;

    if (s === 'idle') {
      // تنفّس خفيف + تمايل ذراعين
      bodyY = Math.sin(time * 2.5) * 0.02;
      armRx += Math.sin(time * 2.5) * 0.05;
      armLx += Math.sin(time * 2.5) * 0.05;

    } else if (s === 'walk') {
      const w = Math.sin(time * 12) * 0.6;
      hipRx = w;
      hipLx = -w;
      kneeRx = Math.max(0, -w * 0.6) + 0.1;
      kneeLx = Math.max(0, w * 0.6) + 0.1;
      armRx = -w * 0.5 - 0.15;
      armLx = w * 0.5 - 0.15;

    } else if (s === 'punch') {
      const p = t < 0.13 ? t / 0.13 : Math.max(0, 1 - (t - 0.13) / 0.2);
      armRx = -Math.PI * 0.55 * p - 0.15;
      elbowRx = -0.3 - p * 0.5;
      armLx = -0.5 * p;
      bodyRotX = -0.1 * p;
      showAuraR = p > 0.5;

    } else if (s === 'kick') {
      const p = t < 0.18 ? t / 0.18 : Math.max(0, 1 - (t - 0.18) / 0.24);
      hipRx = -Math.PI * 0.55 * p;
      kneeRx = Math.max(0.1, 0.1 - p * 0.3);
      armLx = -Math.PI * 0.35 * p;
      armRx = -0.5 * p - 0.15;
      bodyRotX = 0.15 * p;

    } else if (s === 'block') {
      armRx = -Math.PI * 0.6;
      armLx = -Math.PI * 0.6;
      armRz = 0.4;
      armLz = -0.4;
      elbowRx = -Math.PI * 0.4;
      elbowLx = -Math.PI * 0.4;

    } else if (s === 'jump') {
      hipRx = -0.6;
      hipLx = -0.4;
      kneeRx = 0.6;
      kneeLx = 0.5;
      armRx = -Math.PI * 0.55;
      armLx = -Math.PI * 0.55;

    } else if (s === 'special') {
      const p = Math.min(1, t / 0.3);
      armRx = -Math.PI * 0.65 * p;
      armLx = -Math.PI * 0.65 * p;
      armRz = -0.3 * p;
      armLz = 0.3 * p;
      bodyRotX = -0.15 * p;
      showAuraR = true;
      showAuraL = true;

    } else if (s === 'ko') {
      const p = Math.min(1, t / 0.6);
      bodyRotX = -Math.PI * 0.5 * p;
      bodyY = 0.4 * p;
      armRx = 0.3 * p;
      armLx = -0.3 * p;
    }

    // تطبيق مع تنعيم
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

    if (s === 'ko') {
      this.body.position.y = bodyY;
    } else {
      this.body.position.y += (bodyY - this.body.position.y) * smooth;
    }
    // هالات القبضات
    P.fistAuraR.visible = showAuraR;
    P.fistAuraL.visible = showAuraL;
    if (showAuraR) {
      const sc = 1 + Math.sin(time * 20) * 0.15;
      P.fistAuraR.scale.setScalar(sc);
    }
    if (showAuraL) {
      const sc = 1 + Math.sin(time * 20) * 0.15;
      P.fistAuraL.scale.setScalar(sc);
    }

    // هالة الطاقة (نبض)
    if (P.aura && P.auraBaseOpacity !== undefined) {
      P.aura.material.opacity = P.auraBaseOpacity * (0.7 + 0.3 * Math.sin(time * 3));
      const auraScale = 1 + 0.05 * Math.sin(time * 2.5);
      P.aura.scale.set(auraScale, 1.5 * auraScale, auraScale);
    }

    // عباءة زعيم الظلام (تتأرجح)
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

// ============ وضع تجريبي (مؤقت — سيُستبدل في المرحلة 4) ============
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

  // إنشاء المقاتلين
  const f1 = new Fighter(FIGHTERS_DATA.aws, -2.5, 1);
  const f2 = new Fighter(FIGHTERS_DATA.zill, 2.5, -1);
  demo.fighters = [f1, f2];

  // تحويل الكاميرا لوضع القتال
  if (typeof setCameraOrbit === 'function') setCameraOrbit(false);

  // إظهار HUD والتحكم
  document.getElementById('hud-top').style.display = 'flex';
  document.getElementById('controls').style.display = 'flex';

  // إخفاء القائمة
  document.getElementById('menu-screen').classList.add('hidden');

  // تحديث أسماء المقاتلين
  document.getElementById('p1-name').textContent = f1.config.name;
  document.getElementById('p1-portrait').textContent = f1.config.portrait || '👤';
  document.getElementById('p2-name').textContent = f2.config.name;
  document.getElementById('p2-portrait').textContent = f2.config.portrait || '🥷';

  // تصفير المدخلات
  for (const k in demo.inputs) demo.inputs[k] = false;

  fighterToast('🥊 وضع تجريبي — جرّب الأزرار!');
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

// استدعاء من حلقة الرسم في scene.js
function updateGame(dt) {
  if (!demo.active) return;
  if (demo.fighters[0]) demo.fighters[0].update(dt, demo.inputs);
  if (demo.fighters[1]) demo.fighters[1].update(dt, {});
}

// ربط أزرار التحكم
function setupDemoControls() {
  // ============ أزرار الحركة (بدون Joystick — يستبدل اليسار/اليمين) ============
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
      // 🔊 صوت فوري ومميز لكل زر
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

  // ============ Virtual Joystick ============
  setupJoystick();

  // ============ Camera Drag ============
  setupCameraDrag();

  // ============ Keyboard ============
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

// ============ Joystick ===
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
    move(e);   // استدعاء فوري — بدون انتظار touchmove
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
      demo.inputs.up    = normY < -deadzone;  // دفع لأعلى = ابتعاد عن الكاميرا (-Z)
      demo.inputs.down  = normY >  deadzone;  // دفع لأسفل = اقتراب من الكاميرا (+Z)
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

  // ربط زر "طور المراحل" (بعد أن ينتهي السكربت الداخلي في index.html)
  setTimeout(() => {
    const btn = document.getElementById('btn-campaign');
    if (btn) {
      btn.onclick = () => {
        if (demo.active) return;
        // المرحلة 4 ستُعرّف startCampaignBattle
        if (typeof startCampaignBattle === 'function') {
          startCampaignBattle(1);
        } else {
          startDemo();
        }
      };
    }
  }, 0);

  console.log('✓ المرحلة 3 جاهزة — المقاتلون في الحلبة');
});