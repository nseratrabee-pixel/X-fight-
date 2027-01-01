/* =========================================================
   Aws Fight 3D - الحلبة ثلاثية الأبعاد - scene.js
   ========================================================= */

// مراجع Three.js عامة (تستخدمها المراحل القادمة مباشرة)
let scene, camera, renderer, clock;
let cameraOrbitEnabled = true; // تفعيل دوران الكاميرا (للقائمة والمعاينة)
let cameraAngle = 0;
let arenaShake = 0;
let arenaTime = 0;
let battleCameraDragAngle = 0;
const neonLights = [];
const arenaNeonBars = [];   // مراجع الأعمدة للتبديل بين الثيمات
const arenaRings = [];      // مراجع الحلقات
const arenaGridLines = [];  // مراجع خطوط الشبكة الأرضية
const crowdMembers = [];    // مراجع الجمهور المتفاعل
let arenaSpotMain = null;
let arenaSpotL = null;
let arenaSpotR = null;
let currentArenaTheme = 'classic';

// ثوابت الكاميرا (مقرّبة لإبراز تفاصيل المقاتلين)
const CAM_BASE_Y = 2.25;
const CAM_BASE_Z = 5.4;
const CAM_ORBIT_RADIUS = 7.8;

// ---------- التهيئة ----------
function initScene() {
  const container = document.getElementById('game-container');
  if (!container) {
    console.error('✗ #game-container غير موجود');
    return;
  }

  // المشهد
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050810);
  scene.fog = new THREE.FogExp2(0x050810, 0.022);

  // الكاميرا
  camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(0, CAM_BASE_Y, CAM_BASE_Z);
  camera.lookAt(0, 1.5, 0);

  // المصيّر
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  container.appendChild(renderer.domElement);

  clock = new THREE.Clock();

  // بناء الحلبة
  buildArena();

  // استجابة لتغيير حجم الشاشة
  addEventListener('resize', onResize);

  // حلقة الرسم
  requestAnimationFrame(renderLoop);

  console.log('✓ الحلبة ثلاثية الأبعاد جاهزة');
}

function onResize() {
  if (!camera || !renderer) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}

// ---------- بناء الحلبة ----------
function buildArena() {
  // الأرضية الميتاليك اللامعة
  const floorGeo = new THREE.PlaneGeometry(30, 20, 1, 1);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0b101d,
    metalness: 0.85,
    roughness: 0.18
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.position.y = 0;
  scene.add(floor);

  // توهج أزرق خفيف فوق الأرضية
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0x0a1530,
    transparent: true,
    opacity: 0.35,
    depthWrite: false
  });
  const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(20, 14), glowMat);
  glowPlane.rotation.x = -Math.PI / 2;
  glowPlane.position.y = 0.01;
  scene.add(glowPlane);

  // خطوط الشبكة المضيئة
  const gridMat = new THREE.MeshBasicMaterial({
    color: 0x00ffaa,
    transparent: true,
    opacity: 0.16
  });
  for (let x = -6; x <= 6; x += 2) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.006, 12), gridMat);
    line.position.set(x, 0.015, 0);
    scene.add(line);
    arenaGridLines.push(line);
  }
  for (let z = -5; z <= 5; z += 2) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(12, 0.006, 0.025), gridMat);
    line.position.set(0, 0.015, z);
    scene.add(line);
    arenaGridLines.push(line);
  }

  // الحد الدائري المتوهج
  const ringGeo = new THREE.RingGeometry(6.0, 6.18, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x00ffaa,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  scene.add(ring);
  arenaRings.push({ mesh: ring, isPrimary: true });

  const ring2Geo = new THREE.RingGeometry(2.3, 2.38, 48);
  const ring2Mat = new THREE.MeshBasicMaterial({
    color: 0xff4422,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.42
  });
  const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
  ring2.rotation.x = -Math.PI / 2;
  ring2.position.y = 0.025;
  scene.add(ring2);
  arenaRings.push({ mesh: ring2, isPrimary: false });
  // أعمدة النيون العمودية (10 أعمدة)
  const totalBars = 10;
  const barRadius = 9.0;
  for (let i = 0; i < totalBars; i++) {
    const angle = (i / totalBars) * Math.PI * 2;
    const x = Math.cos(angle) * barRadius;
    const z = Math.sin(angle) * barRadius * 0.75;
    if (z > 3.5) continue;
    const isGreen = i % 2 === 0;
    const color = isGreen ? 0x00ffaa : 0xff4422;

    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 6.0, 0.18),
      new THREE.MeshBasicMaterial({ color })
    );
    bar.position.set(x, 3.0, z);
    scene.add(bar);

    const glowBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 6.4, 0.55),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.15, depthWrite: false })
    );
    glowBar.position.set(x, 3.0, z);
    scene.add(glowBar);

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 8, 6),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, depthWrite: false })
    );
    beam.position.set(x, 8.5, z);
    scene.add(beam);

    arenaNeonBars.push({ bar, glowBar, beam, isGreen });
  }

  const neonConfig = [
    { pos: [-8, 4, 0], color: 0x00ffaa },
    { pos: [ 8, 4, 0], color: 0x00ffaa },
    { pos: [0, 4, -8], color: 0xff4422 },
    { pos: [ 0, 4, 8], color: 0xff4422 }
  ];
   
  neonConfig.forEach(({ pos, color }) => {
    const light = new THREE.PointLight(color, 2.2, 16, 1.8);
    light.position.set(pos[0], pos[1], pos[2]);
    light.userData.baseIntensity = 2.2;
    light.userData.phase = Math.random() * Math.PI * 2;
    scene.add(light);
    neonLights.push(light);
  });

  // كشافات الحلبة الساطعة (علوية وجانبية)
  arenaSpotMain = new THREE.SpotLight(0xffffff, 2.6, 50, Math.PI / 4.2, 0.45, 1);
  arenaSpotMain.position.set(0, 14, 4);
  arenaSpotMain.target.position.set(0, 1, 0);
  arenaSpotMain.castShadow = true;
  arenaSpotMain.shadow.mapSize.width = 1024;
  arenaSpotMain.shadow.mapSize.height = 1024;
  arenaSpotMain.shadow.bias = -0.0005;
  scene.add(arenaSpotMain);
  scene.add(arenaSpotMain.target);

  arenaSpotL = new THREE.SpotLight(0x99ddff, 1.6, 35, Math.PI / 4.5, 0.65, 1);
  arenaSpotL.position.set(-7.5, 10, 5.5);
  arenaSpotL.target.position.set(0, 1.5, 0);
  scene.add(arenaSpotL);
  scene.add(arenaSpotL.target);

  arenaSpotR = new THREE.SpotLight(0xffddb0, 1.6, 35, Math.PI / 4.5, 0.65, 1);
  arenaSpotR.position.set(7.5, 10, 5.5);
  arenaSpotR.target.position.set(0, 1.5, 0);
  scene.add(arenaSpotR);
  scene.add(arenaSpotR.target);

  const frontFillLight = new THREE.DirectionalLight(0xeef6ff, 0.85);
  frontFillLight.position.set(0, 5, 10);
  scene.add(frontFillLight);

  scene.add(new THREE.AmbientLight(0x1e2c44, 1.25));
  scene.add(new THREE.HemisphereLight(0x3a5580, 0x0a0d16, 0.85));

    // الجمهور المتفاعل حول الحلبة (واضح ومضيء)
  const crowdShirtColors = [0x1e3a5f, 0x3b1e54, 0x1b4332, 0x5c2018, 0x2b2d42];
  const crowdHeadMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.5 });
  const stickColors = [0x00ffaa, 0xff4422, 0xffd700, 0x00d8ff];

  // إضاءة مخصصة لإبراز الجمهور في الخلفية
  const crowdLight = new THREE.PointLight(0x4488ff, 2.5, 25);
  crowdLight.position.set(0, 5, -8.5);
  scene.add(crowdLight);

  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2;
    if (Math.sin(angle) > 0.55) continue;

    const row = i % 2;
    const r = 8.4 + row * 1.15;
    const height = 1.25 + Math.random() * 0.3;

    const fanGroup = new THREE.Group();
    const shirtMat = new THREE.MeshStandardMaterial({
      color: crowdShirtColors[i % crowdShirtColors.length],
      emissive: crowdShirtColors[i % crowdShirtColors.length],
      emissiveIntensity: 0.25,
      roughness: 0.6
    });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, height, 8), shirtMat);
    torso.position.y = height / 2;
    fanGroup.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), crowdHeadMat);
    head.position.y = height + 0.18;
    fanGroup.add(head);

    const sColor = stickColors[i % stickColors.length];
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 0.75, 6),
      new THREE.MeshBasicMaterial({ color: sColor })
    );
    stick.position.set(0.28, height + 0.35, 0);
    stick.rotation.z = -0.35;
    fanGroup.add(stick);

    const baseX = Math.cos(angle) * r;
    const baseZ = Math.sin(angle) * r * 0.72;
    const baseY = 0.25 + row * 0.55;
    fanGroup.position.set(baseX, baseY, baseZ);
    fanGroup.lookAt(0, baseY + 1.2, 0);
    scene.add(fanGroup);

    crowdMembers.push({
      group: fanGroup,
      stick: stick,
      baseY: baseY,
      phase: Math.random() * Math.PI * 2,
      speed: 4.5 + Math.random() * 2.5
    });
  }


  // عوارض سقف خفيفة
  const ceilingMat = new THREE.MeshBasicMaterial({ color: 0x111522 });
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 10), ceilingMat);
    beam.position.set(Math.cos(angle) * 3, 15, Math.sin(angle) * 2);
    beam.lookAt(0, 15, 0);
    scene.add(beam);
  }
}
// ---------- ثيمات الحلبة الـ 6 ----------
const ARENA_THEMES = {
  classic: { primary: 0x00ffaa, secondary: 0xff4422 },
  neon:    { primary: 0x00eeff, secondary: 0xff00aa },
  crimson: { primary: 0xff2244, secondary: 0xffaa00 },
  gold:    { primary: 0xffd700, secondary: 0x00ff88 },
  cyber:   { primary: 0x9d4edd, secondary: 0x00f5d4 },
  inferno: { primary: 0xff5400, secondary: 0xffbd00 }
};

function applyArenaTheme(themeName) {
  if (!ARENA_THEMES[themeName]) themeName = 'classic';
  if (currentArenaTheme === themeName) return;
  currentArenaTheme = themeName;

  const t = ARENA_THEMES[themeName];

  arenaNeonBars.forEach(m => {
    const c = m.isGreen ? t.primary : t.secondary;
    m.bar.material.color.setHex(c);
    m.glowBar.material.color.setHex(c);
    m.beam.material.color.setHex(c);
  });

  arenaRings.forEach(r => {
    r.mesh.material.color.setHex(r.isPrimary ? t.primary : t.secondary);
  });

  arenaGridLines.forEach(line => {
    line.material.color.setHex(t.primary);
  });

  neonLights.forEach((l, i) => {
    l.color.setHex(i < 2 ? t.primary : t.secondary);
  });

  crowdMembers.forEach((fan, i) => {
    if (fan.stick) {
      fan.stick.material.color.setHex(i % 2 === 0 ? t.primary : t.secondary);
    }
  });
}

// ---------- تحريك عناصر المشهد والجمهور ----------
function animateArena(dt) {
  arenaTime += dt;

  neonLights.forEach(light => {
    const phase = light.userData.phase || 0;
    const pulse = 0.85 + 0.15 * Math.sin(arenaTime * 2 + phase);
    light.intensity = light.userData.baseIntensity * pulse;
  });

  const hypeBoost = (typeof game !== 'undefined' && game.running) ? (1.0 + arenaShake * 6) : 0.45;
  crowdMembers.forEach(fan => {
    const bounce = Math.abs(Math.sin(arenaTime * fan.speed * hypeBoost + fan.phase));
    fan.group.position.y = fan.baseY + bounce * (0.14 * Math.min(2.2, hypeBoost));
    if (fan.stick) {
      fan.stick.rotation.z = -0.35 + Math.sin(arenaTime * 9 + fan.phase) * 0.45;
    }
  });
}

// ---------- التحكم بالكاميرا الذكية القريبة ----------
function updateCamera(dt) {
  if (!camera) return;

  if (cameraOrbitEnabled) {
    cameraAngle += dt * 0.15;
    camera.position.x = Math.sin(cameraAngle) * CAM_ORBIT_RADIUS;
    camera.position.z = Math.cos(cameraAngle) * CAM_ORBIT_RADIUS;
    camera.position.y = CAM_BASE_Y + 0.2;

    if (arenaShake > 0) {
      arenaShake = Math.max(0, arenaShake - dt * 1.8);
      camera.position.x += (Math.random() - 0.5) * arenaShake;
      camera.position.y += (Math.random() - 0.5) * arenaShake * 0.5;
    }
    camera.lookAt(0, 1.5, 0);
    return;
  }

  let midX = 0, midZ = 0, distX = 3.5;
  if (typeof game !== 'undefined' && game.fighters && game.fighters.length === 2) {
    const p0 = game.fighters[0].root.position;
    const p1 = game.fighters[1].root.position;
    midX = (p0.x + p1.x) / 2;
    midZ = (p0.z + p1.z) / 2;
    distX = Math.abs(p0.x - p1.x);
    midX = Math.max(-4, Math.min(4, midX));
    midZ = Math.max(-2.2, Math.min(2.2, midZ));
  }

  const dynamicZ = Math.max(4.4, Math.min(6.4, 4.1 + distX * 0.38));
  const centerX = midX * 0.85;
  const centerZ = midZ * 0.85;

  if (arenaSpotMain) {
    arenaSpotMain.target.position.set(centerX, 1.2, centerZ);
  }

  if (Math.abs(battleCameraDragAngle) > 0.001) {
    camera.position.x = centerX + Math.sin(battleCameraDragAngle) * dynamicZ;
    camera.position.z = centerZ + Math.cos(battleCameraDragAngle) * dynamicZ;
    camera.position.y = CAM_BASE_Y;
  } else {
    camera.position.x += (centerX - camera.position.x) * Math.min(1, dt * 5);
    camera.position.z += ((centerZ + dynamicZ) - camera.position.z) * Math.min(1, dt * 5);
    camera.position.y += (CAM_BASE_Y - camera.position.y) * Math.min(1, dt * 5);
  }

  if (arenaShake > 0) {
    arenaShake = Math.max(0, arenaShake - dt * 1.8);
    camera.position.x += (Math.random() - 0.5) * arenaShake;
    camera.position.y += (Math.random() - 0.5) * arenaShake * 0.5;
  }

  camera.lookAt(centerX, 1.45, centerZ);
}

// ---------- دوال عامة تستدعيها المراحل القادمة ----------
function triggerShake(amount) {
  arenaShake = Math.max(arenaShake, amount);
}

function setCameraOrbit(enabled) {
  cameraOrbitEnabled = !!enabled;
}

// ---------- حلقة الرسم الرئيسية ----------
function renderLoop() {
  requestAnimationFrame(renderLoop);

  const dt = Math.min(clock.getDelta(), 0.05);

  animateArena(dt);
  updateCamera(dt);

  if (typeof updateGame === 'function') {
    updateGame(dt);
  }

  renderer.render(scene, camera);
}

// ---------- بدء كل شيء عند جاهزية الصفحة ----------
document.addEventListener('DOMContentLoaded', () => {
  initScene();
});
