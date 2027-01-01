/* ================================================
   XFight 3D — نظام المقاتلين الواقعيين (.glb) والمدرعين
   ================================================ */

const GLB_MODEL_PATHS = {
  aws_legend: 'models/aws_legend.glb'
};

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
      console.warn('GLB load failed:', url, err);
      if (onError) onError(err);
    }
  );
}

function createNameSprite(text, colorHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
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

function buildFighterMesh(config) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const parts = {};

  const primary = config.primaryColor || 0x1a2634;
  const secondary = config.secondaryColor || 0x0f172a;
  const accent = config.accentColor || 0x00ff88;

  const armorMat = new THREE.MeshStandardMaterial({ color: primary, metalness: 0.78, roughness: 0.24 });
  const darkMat = new THREE.MeshStandardMaterial({ color: secondary, metalness: 0.6, roughness: 0.4 });
  const accentMetalMat = new THREE.MeshStandardMaterial({
    color: accent, metalness: 0.85, roughness: 0.2, emissive: accent, emissiveIntensity: 0.25
  });
  const accentGlowMat = new THREE.MeshStandardMaterial({
    color: accent, emissive: accent, emissiveIntensity: 0.75, metalness: 0.7, roughness: 0.15
  });

  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 1.75;
  body.add(torsoGroup);
  parts.torso = torsoGroup;

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.06, 0.52), armorMat);
  chest.castShadow = true;
  torsoGroup.add(chest);

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.56, 16), accentGlowMat);
  core.rotation.x = Math.PI / 2;
  core.position.set(0, 0.15, 0.04);
  torsoGroup.add(core);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.78;
  torsoGroup.add(headGroup);
  parts.head = headGroup;

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.48), armorMat);
  head.castShadow = true;
  headGroup.add(head);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.14, 0.1),
    new THREE.MeshBasicMaterial({ color: accent })
  );
  visor.position.set(0, 0.04, 0.22);
  headGroup.add(visor);

  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.62, 0.42, 0);
    torsoGroup.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.55, 10), darkMat);
    upper.position.y = -0.25;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.52;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.52, 10), armorMat);
    fore.position.y = -0.24;
    fore.castShadow = true;
    elbow.add(fore);

    const fistAura = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.68, depthWrite: false })
    );
    fistAura.position.y = -0.5;
    fistAura.visible = false;
    elbow.add(fistAura);

    return { shoulder, elbow, fistAura };
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);
  parts.armL = armL.shoulder;
  parts.armR = armR.shoulder;
  parts.elbowL = armL.elbow;
  parts.elbowR = armR.elbow;
  parts.fistAuraL = armL.fistAura;
  parts.fistAuraR = armR.fistAura;
  function makeLeg(side) {
    const hipGroup = new THREE.Group();
    hipGroup.position.set(side * 0.26, 1.18, 0);
    body.add(hipGroup);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.6, 10), darkMat);
    thigh.position.y = -0.3;
    thigh.castShadow = true;
    hipGroup.add(thigh);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.y = -0.6;
    hipGroup.add(kneeGroup);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.58, 10), armorMat);
    shin.position.y = -0.28;
    shin.castShadow = true;
    kneeGroup.add(shin);

    const footAura = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 10, 10),
      new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.65, depthWrite: false })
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

  if (config.style === 'gold') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.16, 8), accentGlowMat);
    crown.position.y = 0.58;
    headGroup.add(crown);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.028, 8, 24),
      new THREE.MeshBasicMaterial({ color: accent })
    );
    halo.position.y = 0.78;
    halo.rotation.x = Math.PI / 2;
    headGroup.add(halo);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.05), accentMetalMat);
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
          color: 0x1a0010, metalness: 0.95, roughness: 0.2, emissive: 0x660011, emissiveIntensity: 0.5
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
        color: 0x660000, emissive: 0xaa0000, emissiveIntensity: 0.45,
        side: THREE.DoubleSide, roughness: 0.85, metalness: 0.15
      })
    );
    cape.position.set(0, -0.4, -0.34);
    cape.rotation.x = 0.12;
    cape.castShadow = true;
    torsoGroup.add(cape);
    parts.cape = cape;

    for (const side of [-1, 1]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6), accentMetalMat);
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

    for (const side of [-1, 1]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.45, 0.12), accentGlowMat);
      blade.position.set(side * 0.16, -0.3, -0.14);
      (side === -1 ? parts.elbowL : parts.elbowR).add(blade);
    }

    const auraOpacity = config.style === 'aws_legend' ? 0.25 : 0.14;
    const aura = new THREE.Mesh(
      new THREE.SphereGeometry(1.0, 16, 16),
      new THREE.MeshBasicMaterial({ color: config.accentColor, transparent: true, opacity: auraOpacity, depthWrite: false })
    );
    aura.position.y = 1.6;
    aura.scale.set(1, 1.5, 1);
    body.add(aura);
    parts.aura = aura;
    parts.auraBaseOpacity = auraOpacity;
  }

  const nameSprite = createNameSprite(
    config.name,
    '#' + accent.toString(16).padStart(6, '0')
  );
  nameSprite.position.y = 3.9;
  root.add(nameSprite);
  parts.nameSprite = nameSprite;

  root.scale.setScalar(0.85);
  return { root, body, parts };
}
class Fighter {
  constructor(config, startX, facing) {
    this.config = config || FIGHTERS_DATA.aws_legend;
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
    this.actions = {};

    const built = buildFighterMesh(this.config);
    this.root = built.root;
    this.body = built.body;
    this.parts = built.parts;

    this.root.position.set(startX || 0, 0, 0);
    this.root.rotation.y = this.facing * (Math.PI / 2);

    if (typeof scene !== 'undefined' && scene) {
      scene.add(this.root);
    }

    const glbUrl = GLB_MODEL_PATHS[this.config.id] || GLB_MODEL_PATHS[this.config.style];
    if (glbUrl) {
      this.attachGLBModel(glbUrl);
    }
  }

  attachGLBModel(url) {
    loadGLBModel(url, (data) => {
      if (!this.root || this._disposed) return;

      const model = data.scene.clone(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scaleFactor = 3.4 / maxDim;
      model.scale.setScalar(scaleFactor);

      const scaledBox = new THREE.Box3().setFromObject(model);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);

      model.position.x = -center.x;
      model.position.z = -center.z;
      model.position.y = -scaledBox.min.y;

      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) child.material.needsUpdate = true;
        }
      });

      this.body.visible = false;

      const glbHolder = new THREE.Group();
      glbHolder.add(model);

      const fistAuraR = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffdd44, transparent: true, opacity: 0.78, depthWrite: false })
      );
      fistAuraR.position.set(0.25, 1.9, 0.9);
      fistAuraR.visible = false;
      glbHolder.add(fistAuraR);

      const fistAuraL = fistAuraR.clone();
      fistAuraL.position.set(-0.25, 1.9, 0.9);
      glbHolder.add(fistAuraL);

      const footAuraR = new THREE.Mesh(
        new THREE.SphereGeometry(0.38, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffcc00, transparent: true, opacity: 0.82, depthWrite: false })
      );
      footAuraR.position.set(0.2, 1.3, 1.05);
      footAuraR.visible = false;
      glbHolder.add(footAuraR);

      this.root.add(glbHolder);
      this.glbHolder = glbHolder;
      this.glbFistR = fistAuraR;
      this.glbFistL = fistAuraL;
      this.glbFootR = footAuraR;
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

        this.root.position.x = Math.max(-5.2, Math.min(5.2, this.root.position.x));
    this.root.position.z = Math.max(-2.2, Math.min(2.2, this.root.position.z));
     
    if (inputs.jump && this.onGround && !this.blocking && !isHurtState) {
      this.vy = 11.5;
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
        this.attackCd = 0.44;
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
    const smooth = Math.min(1, dt * 18);

        if (this.isGLB && this.glbHolder) {
      const h = this.glbHolder;
      let gx = 0, gy = 0, gz = 0, rx = 0, ry = 0, rz = 0;
      let showFR = false, showFL = false, showFoot = false;

      if (s === 'idle') {
        gy = Math.sin(time * 3.5) * 0.025;
        ry = -0.18;
      } else if (s === 'walk') {
        gy = Math.abs(Math.sin(time * 9)) * 0.05;
        rz = Math.sin(time * 9) * 0.03;
        rx = 0.05;
        ry = -0.12;
      } else if (s === 'block') {
        rx = -0.08;
        ry = -0.35;
        gz = -0.1;
      } else if (s === 'jump') {
        rx = -0.1;
      } else if (s === 'punch') {
        const p = Math.sin(Math.min(1, t / 0.28) * Math.PI);
        gz = 0.35 * p;
        ry = this.punchSide * 0.32 * p;
        rx = 0.08 * p;
        if (this.punchSide > 0) showFR = true;
        else showFL = true;
      } else if (s === 'kick') {
        const p = Math.sin(Math.min(1, t / 0.38) * Math.PI);
        gy = 0.22 * p;
        gz = 0.42 * p;
        rx = -0.22 * p;
        ry = 0.35 * p;
        showFoot = true;
      } else if (s === 'hurt') {
        const p = Math.sin(Math.min(1, t / 0.22) * Math.PI);
        rx = -0.18 * p;
        gz = -0.22 * p;
      } else if (s === 'special') {
        const p = Math.min(1, t / 0.3);
        gy = 0.15 * p;
        rx = 0.1 * p;
        showFR = true; showFL = true; showFoot = true;
      } else if (s === 'ko') {
        const p = Math.min(1, t / 0.6);
        rx = -Math.PI * 0.5 * p;
        gy = 0.3 * p;
      }

      h.position.lerp(new THREE.Vector3(gx, gy, gz), smooth);
      h.rotation.x += (rx - h.rotation.x) * smooth;
      h.rotation.y += (ry - h.rotation.y) * smooth;
      h.rotation.z += (rz - h.rotation.z) * smooth;

      if (this.glbFistR) this.glbFistR.visible = showFR;
      if (this.glbFistL) this.glbFistL.visible = showFL;
      if (this.glbFootR) this.glbFootR.visible = showFoot;
      return;
    }

    const P = this.parts;
    if (!P || !P.torso) return;

    let armRx = -0.5, armLx = -0.5, armRz = 0.12, armLz = -0.12;
    let elbowRx = -0.85, elbowLx = -0.85;
    let hipRx = 0, hipLx = 0, kneeRx = 0, kneeLx = 0;
    let bodyRotX = 0, bodyRotY = 0, bodyRotZ = 0, bodyY = 0;
    let showAuraR = false, showAuraL = false, showFootR = false, showFootL = false;

    if (s === 'idle') {
      bodyY = Math.sin(time * 4) * 0.03;
      armRx = -0.5 + Math.sin(time * 4) * 0.05;
      armLx = -0.5 - Math.sin(time * 4) * 0.05;
    } else if (s === 'walk') {
      const w = Math.sin(time * 11);
      hipRx = -w * 0.55;
      hipLx = w * 0.55;
      kneeRx = Math.max(0, w * 0.5);
      kneeLx = Math.max(0, -w * 0.5);
      armRx = w * 0.45 - 0.35;
      armLx = -w * 0.45 - 0.35;
      bodyY = Math.abs(Math.cos(time * 11)) * 0.05;
    } else if (s === 'punch') {
      const p = Math.sin(Math.min(1, t / 0.28) * Math.PI);
      if (this.punchSide > 0) {
        armRx = -Math.PI * 0.52 * p;
        elbowRx = -0.1 * p;
        bodyRotY = -0.4 * p;
        showAuraR = true;
      } else {
        armLx = -Math.PI * 0.52 * p;
        elbowLx = -0.1 * p;
        bodyRotY = 0.4 * p;
        showAuraL = true;
      }
    } else if (s === 'kick') {
      const p = Math.sin(Math.min(1, t / 0.38) * Math.PI);
      hipRx = -Math.PI * 0.58 * p;
      kneeRx = 0.15 * p;
      bodyRotX = -0.28 * p;
      if (this.kickType === 1) bodyRotY = Math.PI * 2 * p;
      showFootR = true;
    } else if (s === 'block') {
      armRx = -Math.PI * 0.45;
      armLx = -Math.PI * 0.45;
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

    if (s === 'ko') this.body.position.y = bodyY;
    else this.body.position.y += (bodyY - this.body.position.y) * smooth;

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
  const f1 = new Fighter(FIGHTERS_DATA.aws_legend || Object.values(FIGHTERS_DATA)[0], -2.2, 1);
  const f2 = new Fighter(FIGHTERS_DATA.zill_dark || Object.values(FIGHTERS_DATA)[1], 2.2, -1);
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
  setTimeout(() => {
    const btn = document.getElementById('btn-campaign');
    if (btn) {
      btn.onclick = () => {
        if (demo.active) return;
        if (typeof startCampaignBattle === 'function') startCampaignBattle(1);
        else startDemo();
      };
    }
  }, 0);
  console.log('✓ XFight 3D — المقاتلون الواقعيون (.glb) والمدرعون جاهزون');
});
