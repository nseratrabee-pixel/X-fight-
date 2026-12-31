  animatePose(dt) {
    const s = (this.state === 'hit') ? 'hurt' : this.state;
    const t = this.stateTime;
    const time = performance.now() * 0.001;
    const smooth = Math.min(1, dt * 18);

    // 1) تحريك المجسم الواقعي (.glb)
    if (this.isGLB && this.glbHolder) {
      const h = this.glbHolder;
      let gx = 0, gy = 0, gz = 0, rx = 0, ry = 0, rz = 0;
      let showFR = false, showFL = false, showFoot = false;

      if (s === 'idle') {
        gy = Math.sin(time * 4.5) * 0.04;
        rz = Math.sin(time * 2.5) * 0.02;
      } else if (s === 'walk') {
        gy = Math.abs(Math.sin(time * 12)) * 0.1;
        rz = Math.sin(time * 12) * 0.06;
        rx = 0.08;
      } else if (s === 'block') {
        rx = -0.14;
        gz = -0.15;
      } else if (s === 'jump') {
        rx = -0.16;
      } else if (s === 'punch') {
        const p = Math.sin(Math.min(1, t / 0.28) * Math.PI);
        gz = 0.5 * p;
        ry = this.punchSide * 0.45 * p;
        rx = 0.18 * p;
        if (this.punchSide > 0) showFR = true;
        else showFL = true;
      } else if (s === 'kick') {
        const p = Math.sin(Math.min(1, t / 0.38) * Math.PI);
        gy = 0.38 * p;
        gz = 0.55 * p;
        rx = -0.45 * p;
        ry = (this.kickType === 1 ? Math.PI * 2 * p : 0.4 * p);
        showFoot = true;
      } else if (s === 'hurt') {
        const p = Math.sin(Math.min(1, t / 0.22) * Math.PI);
        rx = -0.36 * p;
        gz = -0.35 * p;
      } else if (s === 'special') {
        const p = Math.min(1, t / 0.3);
        gy = 0.25 * p;
        rx = 0.2 * p;
        showFR = true; showFL = true; showFoot = true;
      } else if (s === 'ko') {
        const p = Math.min(1, t / 0.6);
        rx = -Math.PI * 0.5 * p;
        gy = 0.35 * p;
      }

      h.position.set(gx, gy, gz);
      h.rotation.set(rx, ry, rz);
      if (this.glbFistR) this.glbFistR.visible = showFR;
      if (this.glbFistL) this.glbFistL.visible = showFL;
      if (this.glbFootR) this.glbFootR.visible = showFoot;
      return;
    }

    // 2) تحريك المقاتلين المدرعين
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

// ============ وضع العرض التجريبي وأدوات التحكم ============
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

  console.log('✓ XFight 3D — المقاتلون الواقعيون (.glb) والمدرعون جاهزون');
});

