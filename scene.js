/* ================================================
   Aws Fight 3D — المرحلة 2: الحلبة ثلاثية الأبعاد
   ================================================ */

// مراجع Three.js عامة (تستخدمها المراحل القادمة مباشرة)
let scene, camera, renderer, clock;
let cameraOrbitEnabled = true;   // تفعيل دوران الكاميرا (للقائمة والمعاينة)
let cameraAngle = 0;
let arenaShake = 0;
let arenaTime = 0;
let battleCameraDragAngle = 0;
const neonLights = [];
const arenaNeonBars = [];       // مراجع الأعمدة (للتبديل بين الثيمات)
const arenaRings = [];          // مراجع الحلقات
let currentArenaTheme = 'classic';

// ثوابت الكاميرا
const CAM_BASE_Y = 2.5;
const CAM_BASE_Z = 6.5;
const CAM_ORBIT_RADIUS = 9.0;

// ============ التهيئة ============
function initScene() {
  const container = document.getElementById('game-container');
  if (!container) {
    console.error('❌ #game-container غير موجود');
    return;
  }

  // المشهد
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050810);
  scene.fog = new THREE.FogExp2(0x050810, 0.024);

  // الكاميرا
  camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 200);
  camera.position.set(0, CAM_BASE_Y, CAM_BASE_Z);
  camera.lookAt(0, 1.8, 0);

  // المُصيّر
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  container.appendChild(renderer.domElement);

  clock = new THREE.Clock();

  // بناء الحلبة
  buildArena();

  // استجابة لتغيير حجم الشاشة
  addEventListener('resize', onResize);

  // بدء حلقة الرسم
  requestAnimationFrame(renderLoop);

  console.log('✓ الحلبة ثلاثية الأبعاد جاهزة');
}

function onResize() {
  if (!camera || !renderer) return;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}

// ============ بناء الحلبة ============
function buildArena() {

  // ============ الأرضية الخرسانية اللامعة ============
  const floorGeo = new THREE.PlaneGeometry(30, 20, 1, 1);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x060810,
    metalness: 0.85,     // انعكاسية عالية
    roughness: 0.18      // لامعة (wet-look)
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.position.y = 0;
  scene.add(floor);

  // توهج أزرق خفيف فوق الأرضية (يعطي إحساس المبلل)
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

  // ============ خطوط الشبكة الخفيفة ============
  const gridMat = new THREE.MeshBasicMaterial({
    color: 0x00ffaa,
    transparent: true,
    opacity: 0.12
  });
  for (let x = -6; x <= 6; x += 2) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.005, 12), gridMat);
    line.position.set(x, 0.015, 0);
    scene.add(line);
  }
  for (let z = -5; z <= 5; z += 2) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(12, 0.005, 0.02), gridMat);
    line.position.set(0, 0.015, z);
    scene.add(line);
  }

      // ============ الحد الدائري المتوهج ============
  const ringGeo = new THREE.RingGeometry(6.0, 6.15, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x00ffaa,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.5
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  scene.add(ring);
arenaRings.push({ mesh: ring, isPrimary: true });
  // حلقة داخلية ثانية برتقالية
  const ring2Geo = new THREE.RingGeometry(2.3, 2.38, 48);
  const ring2Mat = new THREE.MeshBasicMaterial({
    color: 0xff4422,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.35
  });
  const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
  ring2.rotation.x = -Math.PI / 2;
  ring2.position.y = 0.025;
  scene.add(ring2);
arenaRings.push({ mesh: ring2, isPrimary: false });
  // ============ أعمدة النيون العمودية (8 أعمدة) ============
  const totalBars = 10;
  const barRadius = 9.0;
  for (let i = 0; i < totalBars; i++) {
    const angle = (i / totalBars) * Math.PI * 2;
    const x = Math.cos(angle) * barRadius;
    const z = Math.sin(angle) * barRadius * 0.75;
    if (z > 2.5) continue;
    const isGreen = i % 2 === 0;
    const color = isGreen ? 0x00ffaa : 0xff4422;

    // العمود الأساسي (متوهج)
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 6.0, 0.18),
      new THREE.MeshBasicMaterial({ color })
    );
    bar.position.set(x, 3.0, z);
    scene.add(bar);

    // هالة شفافة حول العمود (إحساس التوهج)
    const glowBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 6.4, 0.55),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.13,
        depthWrite: false
      })
    );
    glowBar.position.set(x, 3.0, z);
    scene.add(glowBar);

    // شعاع ضوء علوي يمتد للأعلى
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 9, 6),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.18,
        depthWrite: false
      })
    );
    beam.position.set(x, 8.5, z);
    scene.add(beam);

    arenaNeonBars.push({ bar: bar, glow: glowBar, beam: beam, isGreen: isGreen });
  }

  // ============ أضواء النيون (نقاط إضاءة) ============
  const neonConfig = [
    { pos: [-8, 4, 0],  color: 0x00ffaa },
    { pos: [ 8, 4, 0],  color: 0x00ffaa },
    { pos: [ 0, 4, -8], color: 0xff4422 },
    { pos: [ 0, 4,  8], color: 0xff4422 }
  ];
  neonConfig.forEach(({ pos, color }) => {
    const light = new THREE.PointLight(color, 1.6, 14, 2);
    light.position.set(pos[0], pos[1], pos[2]);
    light.userData.baseIntensity = 1.6;
    light.userData.phase = Math.random() * Math.PI * 2;
    scene.add(light);
    neonLights.push(light);
  });

  // ============ كشافات الملعب العلوية ============
  // ضوء رئيسي مركزي (مع ظلال)
  const spotMain = new THREE.SpotLight(0xffffff, 1.4, 45, Math.PI / 4.5, 0.5, 1);
  spotMain.position.set(0, 15, 3);
  spotMain.target.position.set(0, 0, 0);
  spotMain.castShadow = true;
  spotMain.shadow.mapSize.width = 1024;
  spotMain.shadow.mapSize.height = 1024;
  spotMain.shadow.bias = -0.0005;
  scene.add(spotMain);
  scene.add(spotMain.target);

  // ضوءان جانبيان خفيفان
  const spotL = new THREE.SpotLight(0x88ccff, 0.7, 30, Math.PI / 5, 0.7, 1);
  spotL.position.set(-8, 12, 4);
  spotL.target.position.set(0, 0, 0);
  scene.add(spotL);
  scene.add(spotL.target);

  const spotR = new THREE.SpotLight(0xffcc88, 0.7, 30, Math.PI / 5, 0.7, 1);
  spotR.position.set(8, 12, 4);
  spotR.target.position.set(0, 0, 0);
  scene.add(spotR);
  scene.add(spotR.target);

  // ============ الإضاءة الأساسية ============
  scene.add(new THREE.AmbientLight(0x0a1424, 0.9));
  scene.add(new THREE.HemisphereLight(0x223344, 0x050508, 0.55));

  // ============ الجمهور (صور ظلية) ============
  const crowdMat = new THREE.MeshBasicMaterial({ color: 0x020208 });
  for (let i = 0; i < 70; i++) {
    const angle = (i / 70) * Math.PI * 2 + Math.random() * 0.15;
    const r = 12 + Math.random() * 4;
    const height = 0.85 + Math.random() * 0.7;
    const silhouette = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, height, 6),
      crowdMat
    );
    silhouette.position.set(
      Math.cos(angle) * r,
      height / 2,
      Math.sin(angle) * r * 0.65
    );
    scene.add(silhouette);
  }

  // ============ عوارض سقف خفيفة (للعمق) ============
  const ceilingMat = new THREE.MeshBasicMaterial({ color: 0x111122 });
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.2, 10),
      ceilingMat
    );
    beam.position.set(Math.cos(angle) * 3, 15, Math.sin(angle) * 2);
    beam.lookAt(0, 15, 0);
    scene.add(beam);
  }
}

// ============ ثيمات الحلبة ============
const ARENA_THEMES = {
  classic: { primary: 0x00ffaa, secondary: 0xff4422 },
  neon:    { primary: 0x00ddff, secondary: 0xff00aa },
  gold:    { primary: 0xffdd00, secondary: 0x00ff88 }
};

function applyArenaTheme(themeName) {
  if (!ARENA_THEMES[themeName]) themeName = 'classic';
  if (currentArenaTheme === themeName) return;
  currentArenaTheme = themeName;

  const t = ARENA_THEMES[themeName];

  arenaNeonBars.forEach(n => {
    const c = n.isGreen ? t.primary : t.secondary;
    n.bar.material.color.setHex(c);
    n.glow.material.color.setHex(c);
    n.beam.material.color.setHex(c);
  });

  arenaRings.forEach(r => {
    r.mesh.material.color.setHex(r.isPrimary ? t.primary : t.secondary);
  });

  neonLights.forEach((l, i) => {
    l.color.setHex(i < 2 ? t.primary : t.secondary);
  });
}

// ============ تحريك عناصر الحلبة ============
function animateArena(dt) {
  arenaTime += dt;

  // نبض أضواء النيون (تتنفس)
  neonLights.forEach(light => {
    const phase = light.userData.phase || 0;
    const pulse = 0.85 + 0.15 * Math.sin(arenaTime * 2 + phase);
    light.intensity = light.userData.baseIntensity * pulse;
  });
}

// ============ التحكم بالكاميرا ============
function updateCamera(dt) {
  if (!camera) return;

  if (cameraOrbitEnabled) {
    // قائمة: دوران حول الحلبة
    cameraAngle += dt * 0.15;
    camera.position.x = Math.sin(cameraAngle) * CAM_ORBIT_RADIUS;
    camera.position.z = Math.cos(cameraAngle) * CAM_ORBIT_RADIUS;
    camera.position.y = CAM_BASE_Y;

    if (arenaShake > 0) {
      arenaShake = Math.max(0, arenaShake - dt * 1.8);
      camera.position.x += (Math.random() - 0.5) * arenaShake;
      camera.position.y += (Math.random() - 0.5) * arenaShake * 0.5;
    }
    camera.lookAt(0, 1.5, 0);
    return;
  }

  // وضع القتال: تتبع متوسط المقاتلين في X و Z
  let midX = 0, midZ = 0;
  if (typeof game !== 'undefined' && game.fighters && game.fighters.length === 2) {
    midX = (game.fighters[0].root.position.x + game.fighters[1].root.position.x) / 2;
    midZ = (game.fighters[0].root.position.z + game.fighters[1].root.position.z) / 2;
    midX = Math.max(-4, Math.min(4, midX));
    midZ = Math.max(-5, Math.min(5, midZ));
  }

  const centerX = midX * 0.7;
  const centerZ = midZ * 0.9;

  if (Math.abs(battleCameraDragAngle) > 0.001) {
    // سحب الكاميرا: دوران حول المركز
    camera.position.x = centerX + Math.sin(battleCameraDragAngle) * CAM_BASE_Z;
    camera.position.z = centerZ + Math.cos(battleCameraDragAngle) * CAM_BASE_Z;
    camera.position.y = CAM_BASE_Y;
  } else {
    camera.position.x += (centerX - camera.position.x) * Math.min(1, dt * 3);
    camera.position.z += ((centerZ + CAM_BASE_Z) - camera.position.z) * Math.min(1, dt * 3);
    camera.position.y = CAM_BASE_Y;
  }

  if (arenaShake > 0) {
    arenaShake = Math.max(0, arenaShake - dt * 1.8);
    camera.position.x += (Math.random() - 0.5) * arenaShake;
    camera.position.y += (Math.random() - 0.5) * arenaShake * 0.5;
  }

  camera.lookAt(centerX, 1.5, centerZ);
}

// دوال عامة تستخدمها المراحل القادمة
function triggerShake(amount) {
  arenaShake = Math.max(arenaShake, amount);
}

function setCameraOrbit(enabled) {
  cameraOrbitEnabled = !!enabled;
}

// ============ حلقة الرسم الرئيسية ============
function renderLoop() {
  requestAnimationFrame(renderLoop);

  const dt = Math.min(clock.getDelta(), 0.05);

  animateArena(dt);
  updateCamera(dt);

  // إن وُجدت المرحلة 4+ (منطق اللعبة)، استدعها
  if (typeof updateGame === 'function') {
    updateGame(dt);
  }

  renderer.render(scene, camera);
}

// بدء كل شيء عند جاهزية الصفحة
document.addEventListener('DOMContentLoaded', () => {
  initScene();
});