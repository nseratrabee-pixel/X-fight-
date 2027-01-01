/* ================================================
   XFight 3D — نظام المقاتلين الواقعيين (.glb) والتصادم الفيزيائي
   ================================================ */

const DEFAULT_REALISTIC_GLB = 'models/aws_legend.glb';
const _glbCache = {};

function loadGLBModel(url, onLoaded, onError) {
  if (_glbCache[url] && _glbCache[url].loaded) {
    onLoaded(_glbCache[url]);
    return;
  }
  if (typeof THREE === 'undefined' || typeof THREE.GLTFLoader === 'undefined') {
    if (onError) onError('GLTFLoader not found');
    return;
  }
  const loader = new THREE.GLTFLoader();
  loader.load(
    url,
    (gltf) => {
      _glbCache[url] = { loaded: true, scene: gltf.scene, animations: gltf.animations || [] };
      onLoaded(_glbCache[url]);
    },
    undefined,
    (err) => {
      if (url !== DEFAULT_REALISTIC_GLB) {
        loadGLBModel(DEFAULT_REALISTIC_GLB, onLoaded, onError);
      } else if (onError) {
        onError(err);
      }
    }
  );
}

function createNameSprite(text, colorHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(76, 26, 360, 72, 22);
  else ctx.rect(76, 26, 360, 72);
  ctx.fill();

  ctx.strokeStyle = colorHex || '#00ffaa';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.font = 'bold 42px Cairo, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text || 'مقاتل', 256, 63);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.6, 1);
  return sprite;
}
function buildFallbackMesh(config) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const parts = {};

  const primary = config.primaryColor || 0x1a2634;
  const accent = config.accentColor || 0x00ff88;

  const armorMat = new THREE.MeshStandardMaterial({ color: primary, metalness: 0.78, roughness: 0.25 });
  const accentMat = new THREE.MeshBasicMaterial({ color: accent });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.05, 0.5), armorMat);
  torso.position.y = 1.75;
  torso.castShadow = true;
  body.add(torso);
  parts.torso = torso;

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 0.46), armorMat);
  head.position.y = 2.52;
  head.castShadow = true;
  body.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.1), accentMat);
  visor.position.set(0, 2.55, 0.22);
  body.add(visor);

  const nameSprite = createNameSprite(
    config.name,
    '#' + accent.toString(16).padStart(6, '0')
  );
  nameSprite.position.y = 3.75;
  root.add(nameSprite);
  parts.nameSprite = nameSprite;

  return { root, body, parts };
}

// ============ التصادم الفيزيائي ومنع تداخل الأجسام ============
function resolveFighterCollision(f0, f1) {
  if (!f0 || !f1 || f0.ko || f1.ko) return;

  const minDistX = (typeof GAME_CONST !== 'undefined' && GAME_CONST.FIGHTER_RADIUS)
    ? GAME_CONST.FIGHTER_RADIUS * 1.9
    : 1.4;
  const minDistZ = 0.85;

  const dx = f1.root.position.x - f0.root.position.x;
  const dz = f1.root.position.z - f0.root.position.z;
  const dy = Math.abs((f1.y || 0) - (f0.y || 0));

  // السماح بالمرور فقط إذا قفز أحد المقاتلين فوق الآخر بعلو كافٍ
  if (dy > 1.35) return;

  if (Math.abs(dx) < minDistX && Math.abs(dz) < minDistZ) {
    const overlapX = minDistX - Math.abs(dx);
    const pushDir = dx >= 0 ? 1 : -1;
    const halfPush = overlapX * 0.52;

    f0.root.position.x -= pushDir * halfPush;
    f1.root.position.x += pushDir * halfPush;

    const minX = (typeof GAME_CONST !== 'undefined' && GAME_CONST.ARENA_MIN_X) ? GAME_CONST.ARENA_MIN_X : -5.2;
    const maxX = (typeof GAME_CONST !== 'undefined' && GAME_CONST.ARENA_MAX_X) ? GAME_CONST.ARENA_MAX_X : 5.2;
    f0.root.position.x = Math.max(minX, Math.min(maxX, f0.root.position.x));
    f1.root.position.x = Math.max(minX, Math.min(maxX, f1.root.position.x));
  }
}
class Fighter {
  constructor(config, startX, facing) {
    this.config = config || (typeof FIGHTERS_DATA !== 'undefined' ? FIGHTERS_DATA.aws_legend : {});
    this.facing = facing || 1;
    this.y = 0;
    this.vy = 0;
    this.vx = 0;
    this.vz = 0;
    this.onGround = true;

    this.maxHp = this.config.hp || 150;
    this.hp = this.maxHp;
    this.energy = 0;
    this.speed = this.config.speed || 5.8;
    this.damageMult = this.config.damageMultiplier || 1.0;

    this.state = 'idle';
    this.stateTime = 0;
    this.attackCd = 0;
    this.hitDone = false;
    this.blocking = false;
    this.ko = false;
    this.hitFlash = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.punchSide = 1;
    this.kickType = 0;
    this.isGLB = false;
    this.mixer = null;
    this.bones = {};
    this.boneBaseRot = {};

    const built = buildFallbackMesh(this.config);
    this.root = built.root;
    this.body = built.body;
    this.parts = built.parts;

    this.root.position.set(startX || 0, 0, 0);
    this.root.rotation.y = this.facing * (Math.PI / 2);

    if (typeof scene !== 'undefined' && scene) {
      scene.add(this.root);
    }

    // تحميل المجسم الواقعي الموحد (خاص بالشخصية إن وجد أو الأساسي مع تلوين الدرع)
    const customGlb = this.config.glbPath || (this.config.id ? `models/${this.config.id}.glb` : DEFAULT_REALISTIC_GLB);
    this.attachRealisticModel(customGlb);
  }

  attachRealisticModel(url) {
    loadGLBModel(url, (data) => {
      if (!this.root || this._disposed) return;

      // استنساخ آمن يدعم SkinnedMesh والعظام لكل مقاتل بشكل مستقل
      const model = (THREE.SkeletonUtils && THREE.SkeletonUtils.clone)
        ? THREE.SkeletonUtils.clone(data.scene)
        : data.scene.clone(true);

      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scaleFactor = 3.35 / maxDim;
      model.scale.setScalar(scaleFactor);

      const scaledBox = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);

      model.position.x = -center.x;
      model.position.z = -center.z;
      model.position.y = -scaledBox.min.y;

      const accentColor = new THREE.Color(this.config.accentColor || 0x00ff88);
      const primaryColor = new THREE.Color(this.config.primaryColor || 0x1a2634);
      const isCustomTint = (this.config.id && this.config.id !== 'aws_legend') || this.config.customTint;

      this.bones = {};
      this.boneBaseRot = {};

      model.traverse((child) => {
        // التقاط العظام (Bones) حسب أسمائها الشائعة في Mixamo / Blender / Rigify
        if (child.isBone) {
          const n = child.name.toLowerCase();
          this.boneBaseRot[child.uuid] = child.rotation.clone();

          if (!this.bones.spine && (n.includes('spine1') || n.includes('spine2') || n.includes('spine') || n.includes('chest'))) {
            this.bones.spine = child;
          } else if (!this.bones.head && n.includes('head') && !n.includes('top') && !n.includes('end')) {
            this.bones.head = child;
          } else if (!this.bones.armR && (n.includes('rightarm') || n.includes('upperarm_r') || n.includes('arm_r') || n.includes('r_upperarm') || (n.includes('arm') && n.includes('r') && !n.includes('fore')))) {
            this.bones.armR = child;
          } else if (!this.bones.foreArmR && (n.includes('rightforearm') || n.includes('lowerarm_r') || n.includes('forearm_r') || n.includes('r_forearm') || (n.includes('forearm') && n.includes('r')))) {
            this.bones.foreArmR = child;
          } else if (!this.bones.handR && (n.includes('righthand') || n.includes('hand_r') || n.includes('r_hand') || (n.includes('hand') && n.includes('r')))) {
            this.bones.handR = child;
          } else if (!this.bones.armL && (n.includes('leftarm') || n.includes('upperarm_l') || n.includes('arm_l') || n.includes('l_upperarm') || (n.includes('arm') && n.includes('l') && !n.includes('fore')))) {
            this.bones.armL = child;
          } else if (!this.bones.foreArmL && (n.includes('leftforearm') || n.includes('lowerarm_l') || n.includes('forearm_l') || n.includes('l_forearm') || (n.includes('forearm') && n.includes('l')))) {
            this.bones.foreArmL = child;
          } else if (!this.bones.thighR && (n.includes('rightupleg') || n.includes('thigh_r') || n.includes('upleg_r') || n.includes('r_thigh') || (n.includes('upleg') && n.includes('r')))) {
            this.bones.thighR = child;
          } else if (!this.bones.shinR && (n.includes('rightleg') || n.includes('calf_r') || n.includes('shin_r') || n.includes('r_calf') || (n.includes('leg') && n.includes('r') && !n.includes('up')))) {
            this.bones.shinR = child;
          } else if (!this.bones.thighL && (n.includes('leftupleg') || n.includes('thigh_l') || n.includes('upleg_l') || n.includes('l_thigh') || (n.includes('upleg') && n.includes('l')))) {
            this.bones.thighL = child;
          } else if (!this.bones.shinL && (n.includes('leftleg') || n.includes('calf_l') || n.includes('shin_l') || n.includes('l_calf') || (n.includes('leg') && n.includes('l') && !n.includes('up')))) {
            this.bones.shinL = child;
          }
        }

        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.frustumCulled = false;
          if (child.material) {
            child.material = child.material.clone();
            if (isCustomTint) {
              child.material.color.lerp(primaryColor, 0.45);
              child.material.emissive = accentColor.clone();
              child.material.emissiveIntensity = 0.28;
            } else {
              child.material.emissive = accentColor.clone();
              child.material.emissiveIntensity = 0.12;
            }
            child.material.metalness = Math.max(0.45, child.material.metalness || 0.5);
            child.material.roughness = Math.min(0.45, child.material.roughness || 0.35);
            child.material.needsUpdate = true;
          }
        }
      });

      this.body.visible = false;

      const glbHolder = new THREE.Group();
      glbHolder.add(model);

      // هالات الطاقة الذهبية حول القبضة والقدم + شعاع الركلة
      const fistAuraR = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffd440, transparent: true, opacity: 0.82, depthWrite: false })
      );
      fistAuraR.position.set(0.25, 1.85, 0.9);
      fistAuraR.visible = false;
      glbHolder.add(fistAuraR);

      const fistAuraL = fistAuraR.clone();
      fistAuraL.position.set(-0.25, 1.85, 0.9);
      glbHolder.add(fistAuraL);

      const footAuraR = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffc020, transparent: true, opacity: 0.88, depthWrite: false })
      );
      footAuraR.position.set(0.15, 1.45, 1.15);
      footAuraR.visible = false;
      glbHolder.add(footAuraR);

      const kickBeam = new THREE.Mesh(
        new THREE.ConeGeometry(0.36, 1.5, 12),
        new THREE.MeshBasicMaterial({ color: 0xffdd55, transparent: true, opacity: 0.55, depthWrite: false })
      );
      kickBeam.rotation.x = Math.PI / 2;
      kickBeam.position.set(0.15, 1.45, 1.35);
      kickBeam.visible = false;
      glbHolder.add(kickBeam);

      // حلقة سفلية مضيئة بلون المقاتل
      const baseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.55, 0.72, 24),
        new THREE.MeshBasicMaterial({ color: accentColor, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
      );
      baseRing.rotation.x = -Math.PI / 2;
      baseRing.position.y = 0.03;
      glbHolder.add(baseRing);

      this.root.add(glbHolder);
      this.glbHolder = glbHolder;
      this.glbFistR = fistAuraR;
      this.glbFistL = fistAuraL;
      this.glbFootR = footAuraR;
      this.glbKickBeam = kickBeam;
      this.isGLB = true;

      if (data.animations && data.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(model);
        const firstClip = data.animations[0];
        if (firstClip) this.mixer.clipAction(firstClip).play();
      }
    });
  }

    

  triggerHurt() {
    if (this.ko) return;
    this.state = 'hurt';
    this.stateTime = 0;
  }
  update(dt, inputs) {
    inputs = inputs || {};
    this.stateTime += dt;
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);

    if (this.mixer) this.mixer.update(dt);

    const isHurtState = (this.state === 'hurt' || this.state === 'hit');

    if (this.ko || this.state === 'ko') {
      this.y = Math.max(0, this.y + this.vy * dt);
      if (this.y > 0) this.vy -= 28 * dt;
      this.root.position.y = this.y;
      this.animatePose(dt);
      return;
    }

    this.blocking = !!(inputs.block && this.onGround && this.state !== 'punch' && this.state !== 'kick' && this.state !== 'special' && !isHurtState);

    let moveX = 0;
    let moveZ = 0;
    if (!this.blocking && !isHurtState) {
      if (inputs.left) moveX -= 1;
      if (inputs.right) moveX += 1;
      if (inputs.up) moveZ -= 1;
      if (inputs.down) moveZ += 1;
    }

    const moveSpeed = (this.state === 'punch' || this.state === 'kick') ? this.speed * 0.35 : this.speed;
    this.root.position.x += moveX * moveSpeed * dt;
    this.root.position.z += moveZ * (moveSpeed * 0.75) * dt;

    const minX = (typeof GAME_CONST !== 'undefined' && GAME_CONST.ARENA_MIN_X) ? GAME_CONST.ARENA_MIN_X : -5.2;
    const maxX = (typeof GAME_CONST !== 'undefined' && GAME_CONST.ARENA_MAX_X) ? GAME_CONST.ARENA_MAX_X : 5.2;
    const minZ = (typeof GAME_CONST !== 'undefined' && GAME_CONST.ARENA_MIN_Z) ? GAME_CONST.ARENA_MIN_Z : -2.2;
    const maxZ = (typeof GAME_CONST !== 'undefined' && GAME_CONST.ARENA_MAX_Z) ? GAME_CONST.ARENA_MAX_Z : 2.2;

    this.root.position.x = Math.max(minX, Math.min(maxX, this.root.position.x));
    this.root.position.z = Math.max(minZ, Math.min(maxZ, this.root.position.z));

    if (inputs.jump && this.onGround && !this.blocking && !isHurtState) {
      this.vy = 11.8;
      this.onGround = false;
      if (typeof playSound === 'function') playSound('jump');
    }

    if (!this.onGround) {
      this.y += this.vy * dt;
      this.vy -= 28 * dt;
      if (this.y <= 0) {
        this.y = 0;
        this.vy = 0;
        this.onGround = true;
      }
    }
    this.root.position.y = this.y;

    if (this.attackCd <= 0 && !this.blocking && !isHurtState) {
      if (inputs.special) {
        this.state = 'special';
        this.stateTime = 0;
        this.attackCd = 0.55;
        this.hitDone = false;
      } else if (inputs.punch) {
        this.state = 'punch';
        this.stateTime = 0;
        this.attackCd = 0.34;
        this.hitDone = false;
        this.punchSide *= -1;
      } else if (inputs.kick) {
        this.state = 'kick';
        this.stateTime = 0;
        this.attackCd = 0.45;
        this.hitDone = false;
        this.kickType = (this.kickType + 1) % 2;
      }
    }

    if (this.state === 'punch' && this.stateTime >= 0.28) {
      this.state = 'idle';
      this.stateTime = 0;
    } else if (this.state === 'kick' && this.stateTime >= 0.38) {
      this.state = 'idle';
      this.stateTime = 0;
    } else if (this.state === 'special' && this.stateTime >= 0.48) {
      this.state = 'idle';
      this.stateTime = 0;
    } else if (isHurtState && this.stateTime >= 0.24) {
      this.state = 'idle';
      this.stateTime = 0;
    }

    if (this.state !== 'punch' && this.state !== 'kick' && this.state !== 'special' && this.state !== 'hurt' && this.state !== 'hit') {
      if (this.blocking) this.state = 'block';
      else if (!this.onGround) this.state = 'jump';
      else if (Math.abs(moveX) > 0.01 || Math.abs(moveZ) > 0.01) this.state = 'walk';
      else this.state = 'idle';
    }

    this.animatePose(dt);
  }
    animatePose(dt) {
    const s = (this.state === 'hit') ? 'hurt' : this.state;
    const t = this.stateTime;
    const time = performance.now() * 0.001;
    const smooth = Math.min(1, dt * 16);

    // دالة مساعدة لتدوير كل عظمة بسلاسة نسبية لوضعيتها الأصلية
    const poseBone = (bone, rx, ry, rz) => {
      if (!bone || !this.boneBaseRot[bone.uuid]) return;
      const base = this.boneBaseRot[bone.uuid];
      bone.rotation.x += ((base.x + rx) - bone.rotation.x) * smooth;
      bone.rotation.y += ((base.y + ry) - bone.rotation.y) * smooth;
      bone.rotation.z += ((base.z + rz) - bone.rotation.z) * smooth;
    };

    if (this.isGLB && this.glbHolder) {
      const h = this.glbHolder;
      let gx = 0, gy = 0, gz = 0, rx = 0, ry = 0, rz = 0;
      let showFR = false, showFL = false, showFoot = false;

      // الزوايا المستهدفة للعظام
      let spX = 0, spY = 0, spZ = 0;
      let armRX = 0, armRY = 0, armRZ = 0, foreRX = 0, handRX = 0;
      let armLX = 0, armLY = 0, armLZ = 0, foreLX = 0;
      let thRX = 0, shRX = 0, thLX = 0, shLX = 0;

      if (s === 'idle') {
        const breath = Math.sin(time * 3.5);
        gy = breath * 0.025;
        spX = breath * 0.05;
        // وضعية استعداد قتالية لليدين والسيف
        armRX = -0.35 + breath * 0.04;
        foreRX = -0.65;
        armLX = -0.45 - breath * 0.04;
        foreLX = -0.75;
      } else if (s === 'walk') {
        const step = Math.sin(time * 10);
        gy = Math.abs(step) * 0.05;
        rz = step * 0.03;
        rx = 0.06;
        spY = -step * 0.12;
        // حركة الساقين والذراعين بالتبادل أثناء المشي
        thRX = step * 0.65;
        shRX = Math.max(0, -step) * 0.55;
        thLX = -step * 0.65;
        shLX = Math.max(0, step) * 0.55;
        armRX = -0.3 - step * 0.35;
        foreRX = -0.55;
        armLX = -0.35 + step * 0.35;
        foreLX = -0.65;
      } else if (s === 'block') {
        rx = -0.06;
        ry = -0.25;
        gz = -0.1;
        // رفع الذراعين والسيف أمام الصدر للصد
        spX = 0.08;
        armRX = -1.05; armRY = -0.35; foreRX = -1.15;
        armLX = -1.1;  armLY = 0.4;   foreLX = -1.2;
      } else if (s === 'jump') {
        rx = -0.12;
        thRX = -0.55; shRX = 0.75;
        thLX = -0.35; shLX = 0.55;
        armRX = -0.8; armLX = -0.8;
      } else if (s === 'punch') {
        const p = Math.sin(Math.min(1, t / 0.28) * Math.PI);
        gz = 0.32 * p;
        ry = this.punchSide * 0.35 * p;
        spY = this.punchSide * 0.45 * p;
        if (this.punchSide > 0) {
          // ضربة باليد اليمنى / السيف للأمام بقوة
          armRX = -1.45 * p;
          foreRX = -0.15 * p;
          handRX = 0.45 * p;
          armLX = -0.3; foreLX = -0.8;
          showFR = true;
        } else {
          // لكمة باليد اليسرى
          armLX = -1.45 * p;
          foreLX = -0.15 * p;
          armRX = -0.35; foreRX = -0.7;
          showFL = true;
        }
      } else if (s === 'kick') {
        const p = Math.sin(Math.min(1, t / 0.38) * Math.PI);
        gy = 0.35 * p;
        gz = 0.38 * p;
        rx = -0.32 * p;
        ry = 0.3 * p;
        // رفع الفخذ والساق اليمنى للركل العالي
        spX = -0.28 * p;
        spY = 0.35 * p;
        thRX = -1.55 * p;
        shRX = 0.25 * p;
        thLX = 0.25 * p;
        armRX = -0.6; armLX = -0.7;
        showFoot = true;
      } else if (s === 'hurt') {
        const p = Math.sin(Math.min(1, t / 0.22) * Math.PI);
        rx = -0.22 * p;
        gz = -0.25 * p;
        spX = -0.35 * p;
        armRX = 0.3 * p;
        armLX = 0.3 * p;
      } else if (s === 'special') {
        const p = Math.min(1, t / 0.3);
        gy = 0.2 * p;
        spX = -0.2 * p;
        // ضربة السيف/الطاقة الخاصة بكلتا اليدين
        armRX = -1.65 * p; foreRX = -0.1; handRX = 0.5 * p;
        armLX = -1.55 * p; foreLX = -0.1;
        thRX = -0.4 * p; thLX = 0.3 * p;
        showFR = true; showFL = true; showFoot = true;
      } else if (s === 'ko') {
        const p = Math.min(1, t / 0.6);
        rx = -Math.PI * 0.5 * p;
        gy = 0.3 * p;
        thRX = 0.2 * p; thLX = -0.15 * p;
        armRX = 0.5 * p; armLX = -0.5 * p;
      }

      // تطبيق الحركة على العظام المكتشفة
      poseBone(this.bones.spine, spX, spY, spZ);
      poseBone(this.bones.armR, armRX, armRY, armRZ);
      poseBone(this.bones.foreArmR, foreRX, 0, 0);
      poseBone(this.bones.handR, handRX, 0, 0);
      poseBone(this.bones.armL, armLX, armLY, armLZ);
      poseBone(this.bones.foreArmL, foreLX, 0, 0);
      poseBone(this.bones.thighR, thRX, 0, 0);
      poseBone(this.bones.shinR, shRX, 0, 0);
      poseBone(this.bones.thighL, thLX, 0, 0);
      poseBone(this.bones.shinL, shLX, 0, 0);

      h.position.lerp(new THREE.Vector3(gx, gy, gz), smooth);
      h.rotation.x += (rx - h.rotation.x) * smooth;
      h.rotation.y += (ry - h.rotation.y) * smooth;
      h.rotation.z += (rz - h.rotation.z) * smooth;

      if (this.glbFistR) this.glbFistR.visible = showFR;
      if (this.glbFistL) this.glbFistL.visible = showFL;
      if (this.glbFootR) this.glbFootR.visible = showFoot;
      if (this.glbKickBeam) this.glbKickBeam.visible = showFoot;
      return;
    }

    if (this.body) {
      if (s === 'ko') {
        const p = Math.min(1, t / 0.6);
        this.body.rotation.x = -Math.PI * 0.5 * p;
        this.body.position.y = 0.35 * p;
      } else {
        this.body.position.y = Math.sin(time * 4) * 0.03;
      }
    }
  }


  dispose() {
    this._disposed = true;
    if (typeof scene !== 'undefined' && scene && this.root) {
      scene.remove(this.root);
    }
    if (this.root) {
      this.root.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach(m => m.dispose());
          else o.material.dispose();
        }
      });
    }
  }
}
const demo = {
  active: false,
  fighters: [],
  inputs: {
    left: false, right: false, up: false, down: false,
    jump: false, punch: false, kick: false, block: false, special: false
  }
};

function startDemo() {
  stopDemo();
  demo.active = true;
  const f1 = new Fighter(FIGHTERS_DATA.aws_legend || Object.values(FIGHTERS_DATA)[0], -2.0, 1);
  const f2 = new Fighter(FIGHTERS_DATA.zill_dark || Object.values(FIGHTERS_DATA)[1], 2.0, -1);
  demo.fighters = [f1, f2];
}

function stopDemo() {
  demo.active = false;
  demo.fighters.forEach(f => f && f.dispose());
  demo.fighters = [];
}

function setupDemoControls() {
  const bindBtn = (id, key) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    const on = (e) => { if (e.preventDefault) e.preventDefault(); demo.inputs[key] = true; };
    const off = (e) => { if (e.preventDefault) e.preventDefault(); demo.inputs[key] = false; };
    btn.addEventListener('touchstart', on, { passive: false });
    btn.addEventListener('touchend', off, { passive: false });
    btn.addEventListener('touchcancel', off, { passive: false });
    btn.addEventListener('mousedown', on);
    btn.addEventListener('mouseup', off);
    btn.addEventListener('mouseleave', off);
  };

  bindBtn('btn-punch', 'punch');
  bindBtn('btn-kick', 'kick');
  bindBtn('btn-jump', 'jump');
  bindBtn('btn-block', 'block');
  bindBtn('btn-special', 'special');

  setupJoystick();
  setupCameraDrag();
}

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

    demo.inputs.left  = normX < -deadzone;
    demo.inputs.right = normX >  deadzone;
    demo.inputs.up    = normY < -deadzone;
    demo.inputs.down  = normY >  deadzone;
  }

  function end(e) {
    if (!active) return;
    if (e.preventDefault) e.preventDefault();
    active = false;
    knob.style.transform = 'translate(0, 0)';
    demo.inputs.left = false;
    demo.inputs.right = false;
    demo.inputs.up = false;
    demo.inputs.down = false;
  }

  zone.addEventListener('touchstart', start, { passive: false });
  zone.addEventListener('touchmove', move, { passive: false });
  zone.addEventListener('touchend', end, { passive: false });
  zone.addEventListener('touchcancel', end, { passive: false });
  zone.addEventListener('mousedown', start);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
}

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
    if (typeof battleCameraDragAngle !== 'undefined') startAngle = battleCameraDragAngle;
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

  function end() { active = false; }

  overlay.addEventListener('touchstart', start, { passive: false });
  overlay.addEventListener('touchmove', move, { passive: false });
  overlay.addEventListener('touchend', end, { passive: false });
  overlay.addEventListener('touchcancel', end, { passive: false });
  overlay.addEventListener('mousedown', start);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', end);
}

document.addEventListener('DOMContentLoaded', () => {
  setupDemoControls();
  console.log('✓ XFight 3D — نظام المقاتلين الواقعيين والتصادم الفيزيائي جاهز');
});
