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

    const built = buildFallbackMesh(this.config);
    this.root = built.root;
    this.body = built.body;
    this.parts = built.parts;

    this.root.position.set(startX || 0, 0, 0);
    this.root.rotation.y = this.facing * (Math.PI / 2);

    if (typeof scene !== 'undefined' && scene) {
      scene.add(this.root);
    }

    // تحميل المجسم الواقعي للجميع (خاص بالشخصية إن وجد أو الأساسي مع تلوين الدرع)
    const customGlb = this.config.glbPath || (this.config.id ? `models/${this.config.id}.glb` : DEFAULT_REALISTIC_GLB);
    this.attachRealisticModel(customGlb);
  }

  attachRealisticModel(url) {
    loadGLBModel(url, (data) => {
      if (!this.root || this._disposed) return;

      const model = data.scene.clone(true);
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

      model.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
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
        new THREE.MeshBasicMaterial({ color: 0xffdd44, transparent: true, opacity: 0.82, depthWrite: false })
      );
      fistAuraR.position.set(0.25, 1.85, 0.9);
      fistAuraR.visible = false;
      glbHolder.add(fistAuraR);

      const fistAuraL = fistAuraR.clone();
      fistAuraL.position.set(-0.25, 1.85, 0.9);
      glbHolder.add(fistAuraL);

      const footAuraR = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xffcc00, transparent: true, opacity: 0.88, depthWrite: false })
      );
      footAuraR.position.set(0.15, 1.45, 1.15);
      footAuraR.visible = false;
      glbHolder.add(footAuraR);

      // شعاع طاقة ذهبي ممتد أثناء الركلة الطائرة
      const kickBeam = new THREE.Mesh(
        new THREE.ConeGeometry(0.36, 1.5, 12),
        new THREE.MeshBasicMaterial({ color: 0xffdd55, transparent: true, opacity: 0.55, depthWrite: false })
      );
      kickBeam.rotation.x = Math.PI / 2;
      kickBeam.position.set(0.15, 1.45, 1.35);
      kickBeam.visible = false;
      glbHolder.add(kickBeam);

      // هالة سفلية خفيفة بلون المقاتل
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
    const smooth = Math.min(1, dt * 18);

    if (this.isGLB && this.glbHolder) {
      const h = this.glbHolder;
      let gx = 0, gy = 0, gz = 0, rx = 0, ry = 0, rz = 0;
      let showFR = false, showFL = false, showFoot = false;

      if (s === 'idle') {
        gy = Math.sin(time * 3.5) * 0.025;
        ry = -0.15;
      } else if (s === 'walk') {
        gy = Math.abs(Math.sin(time * 9)) * 0.05;
        rz = Math.sin(time * 9) * 0.03;
        rx = 0.06;
        ry = -0.1;
      } else if (s === 'block') {
        rx = -0.08;
        ry = -0.38;
        gz = -0.12;
      } else if (s === 'jump') {
        rx = -0.12;
      } else if (s === 'punch') {
        const p = Math.sin(Math.min(1, t / 0.28) * Math.PI);
        gz = 0.36 * p;
        ry = this.punchSide * 0.34 * p;
        rx = 0.08 * p;
        if (this.punchSide > 0) showFR = true;
        else showFL = true;
      } else if (s === 'kick') {
        // وضعية الركلة الطائرة (Flying Kick) مثل الصورة المستهدفة
        const p = Math.sin(Math.min(1, t / 0.38) * Math.PI);
        gy = 0.45 * p;
        gz = 0.48 * p;
        rx = -0.34 * p;
        ry = 0.28 * p;
        rz = -0.18 * p;
        showFoot = true;
      } else if (s === 'hurt') {
        const p = Math.sin(Math.min(1, t / 0.22) * Math.PI);
        rx = -0.2 * p;
        gz = -0.25 * p;
      } else if (s === 'special') {
        const p = Math.min(1, t / 0.3);
        gy = 0.18 * p;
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
