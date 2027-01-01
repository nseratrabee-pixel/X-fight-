/* =========================================================
   Aws Fight 3D - المرحلة 6: اللعب الجماعي أونلاين - multiplayer.js
   ========================================================= */

// ---------- حالة اللعبة الجماعية ----------
const mp = {
  peer: null,
  conn: null,
  call: null,
  roomId: null,
  isHost: false,
  connected: false,
  remotePlayerName: null,
  audioStream: null,
  remoteAudio: null,
  micMuted: false,
  speakerMuted: false,
  remoteInputs: { left: false, right: false, up: false, down: false, jump: false, punch: false, kick: false, block: false, special: false },
  lastState: null,
  syncTimer: 0,
  inputTimer: 0,
  remoteFighterKey: null,
  remoteHelloReceived: false,
  myHelloSent: false,
  battleEndReceived: false,
  battleStarted: false,
  helloTimeout: null
};

// ---------- إرسال رسالة ----------
function sendMessage(msg) {
  if (mp.conn && mp.conn.open) {
    try {
      mp.conn.send(msg);
    } catch (e) {
      console.warn('Send failed:', e);
    }
  }
}

// ---------- طلب إذن المايك (مبكرًا) ----------
async function requestMicPermission() {
  if (mp.audioStream) return;
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.warn('getUserMedia not supported');
      return;
    }
    mp.audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    console.log('✓ تم الحصول على المايك');
  } catch (err) {
    console.warn('تم رفض المايك:', err.message);
    if (typeof fighterToast === 'function') {
      fighterToast('الدردشة الصوتية معطلة (تم رفض المايك)');
    }
  }
}

// ---------- إرفاق صوت الطرف الآخر ----------
function attachRemoteAudio(stream) {
  if (!stream) return;
  if (mp.remoteAudio) {
    try { mp.remoteAudio.pause(); } catch (e) {}
    mp.remoteAudio.srcObject = null;
  }

  const audio = new Audio();
  audio.srcObject = stream;
  audio.autoplay = true;
  audio.muted = mp.speakerMuted;
  audio.play().catch(err => console.warn('Remote audio play failed:', err));
  mp.remoteAudio = audio;
  console.log('✓ تم ربط صوت الطرف الآخر');
}

// ---------- بدء مكالمة صوتية (المضيف يتصل) ----------
function startVoiceChatHost(conn) {
  if (!mp.audioStream) return;
  try {
    const call = mp.peer.call(conn.peer, mp.audioStream);
    call.on('stream', (remoteStream) => attachRemoteAudio(remoteStream));
    call.on('error', (err) => console.warn('Voice call error:', err));
    mp.call = call;
  } catch (e) {
    console.warn('Voice call failed:', e);
  }
}

// ---------- استقبال مكالمة صوتية (الضيف يرد) ----------
function handleIncomingCall(call) {
  try {
    if (mp.audioStream) {
      call.answer(mp.audioStream);
    } else {
      call.answer();
    }
    call.on('stream', (remoteStream) => attachRemoteAudio(remoteStream));
    call.on('error', (err) => console.warn('Voice answer error:', err));
    mp.call = call;
  } catch (e) {
    console.warn('Call answer failed:', e);
  }
}

// ---------- إعداد مستمعي الاتصال ----------
function setupConnectionHandlers(conn) {
  conn.on('data', (data) => handleMessage(data));

  conn.on('close', () => {
    mp.connected = false;

    const createScreen = document.getElementById('create-room-screen');
    if (createScreen && !createScreen.classList.contains('hidden')) {
      document.getElementById('create-status').textContent = '✗ انقطع الاتصال';
      document.getElementById('create-status').style.color = '#f43';
      return;
    }

    const joinScreen = document.getElementById('join-room-screen');
    if (joinScreen && !joinScreen.classList.contains('hidden')) {
      document.getElementById('join-status').textContent = '✗ انقطع الاتصال';
      document.getElementById('join-status').style.color = '#f43';
      return;
    }

    if (game.running && game.mode === 'online' && !game.battleEnded) {
      if (typeof fighterToast === 'function') {
        fighterToast('انقطع اتصال صديقك 🔌');
      }
      game.running = false;
      game.battleEnded = true;
      showDisconnectResult();
    }
  });

  conn.on('error', (err) => console.error('Conn error:', err));
}

// ---------- معالج الرسائل ----------
function handleMessage(data) {
  if (!data || !data.type) return;

  if (data.type === 'hello') {
    mp.remoteFighterKey = data.fighterKey;
    mp.remotePlayerName = data.playerName || '';
    mp.remoteHelloReceived = true;
    if (mp.helloTimeout) {
      clearTimeout(mp.helloTimeout);
      mp.helloTimeout = null;
    }

    if (mp.isHost && mp.myHelloSent) {
      const startTime = Date.now() + 700;
      sendMessage({
        type: 'start',
        hostFighterKey: getCurrentFighter(),
        hostPlayerName: (typeof getPlayerName === 'function' && getPlayerName()) || '',
        startTime
      });
      setTimeout(() => {
        if (typeof fighterToast === 'function') {
          fighterToast('🔥 المعركة بدأت...');
        }
        startOnlineBattle();
      }, 700);
    }
  }

  else if (data.type === 'start') {
    if (mp.isHost) return;
    mp.remoteFighterKey = data.hostFighterKey;
    if (data.hostPlayerName) mp.remotePlayerName = data.hostPlayerName;
    const delay = Math.max(0, (data.startTime || Date.now()) - Date.now());
    setTimeout(() => {
      if (typeof fighterToast === 'function') {
        fighterToast('🔥 المعركة بدأت...');
      }
      startOnlineBattle();
    }, delay);
  }

  else if (data.type === 'input') {
    mp.remoteInputs = data.inputs || mp.remoteInputs;
  }

  else if (data.type === 'state') {
    mp.lastState = data;
  }

  else if (data.type === 'battle_end') {
    if (!game.battleEnded && !mp.battleEndReceived) {
      mp.battleEndReceived = true;
      handleOnlineBattleEnd(data.reason || 'ko', true);
    }
  }

  else if (data.type === 'rematch') {
    if (typeof fighterToast === 'function') {
      fighterToast('🔄 جولة جديدة!');
    }
    mp.battleStarted = false;
    mp.battleEndReceived = false;
    startOnlineBattle();
  }

  else if (data.type === 'disconnect') {
    if (game.running && game.mode === 'online' && !game.battleEnded) {
      if (typeof fighterToast === 'function') {
        fighterToast('غادر صديقك المعركة 🔌');
      }
      game.running = false;
      game.battleEnded = true;
      showDisconnectResult();
    }
  }
}

// ---------- أخطاء PeerJS ----------
function handlePeerError(err) {
  console.error('Peer error:', err);
  let msg = 'خطأ في الاتصال';

  if (err.type === 'unavailable-id') {
    msg = 'الغرفة مستخدمة، حاول مرة أخرى';
  } else if (err.type === 'peer-unavailable') {
    msg = 'الغرفة غير موجودة';
  } else if (err.type === 'network' || err.type === 'server-error') {
    msg = 'فشل الاتصال بالسيرفر';
  } else if (err.type === 'browser-incompatible') {
    msg = 'متصفحك غير مدعوم';
  }

  const createScreen = document.getElementById('create-room-screen');
  const joinScreen = document.getElementById('join-room-screen');

  if (createScreen && !createScreen.classList.contains('hidden')) {
    document.getElementById('create-status').textContent = '✗ ' + msg;
    document.getElementById('create-status').style.color = '#f43';
  }
  if (joinScreen && !joinScreen.classList.contains('hidden')) {
    document.getElementById('join-status').textContent = '✗ ' + msg;
    document.getElementById('join-status').style.color = '#f43';
  }
}
// ---------- إنشاء غرفة ----------
function createRoom() {
  cleanupOnline(true);

  mp.roomId = String(Math.floor(1000 + Math.random() * 9000));
  mp.isHost = true;
  mp.myHelloSent = false;
  mp.remoteHelloReceived = false;

  document.getElementById('room-id-display').textContent = mp.roomId;
  document.getElementById('create-status').textContent = '⏳ جاري الاتصال بالسيرفر...';
  document.getElementById('create-status').style.color = '#ff0';

  requestMicPermission();

  const peerId = 'awsfight3d-' + mp.roomId;
  try {
    mp.peer = new Peer(peerId, { debug: 1 });
  } catch (e) {
    document.getElementById('create-status').textContent = '✗ فشل إنشاء الاتصال';
    document.getElementById('create-status').style.color = '#f43';
    return;
  }

  mp.peer.on('open', (id) => {
    document.getElementById('create-status').textContent = '✓ الغرفة جاهزة! انتظر صديقك...';
    document.getElementById('create-status').style.color = '#0f8';
    console.log('✓ Peer open:', id);
  });

  mp.peer.on('connection', (conn) => {
    console.log('✓ Guest connected');
    mp.conn = conn;
    mp.connected = true;

    document.getElementById('create-status').textContent = '⏳ صديقك انضم! جاري التحضير...';
    document.getElementById('create-status').style.color = '#ff0';

    setupConnectionHandlers(conn);

    sendMessage({
      type: 'hello',
      fighterKey: getCurrentFighter(),
      playerName: (typeof getPlayerName === 'function' && getPlayerName()) || ''
    });
    mp.myHelloSent = true;

    mp.helloTimeout = setTimeout(() => {
      if (!mp.remoteHelloReceived) {
        document.getElementById('create-status').textContent = '✗ لم يصل رد من الصديق (جرب إعادة المحاولة)';
        document.getElementById('create-status').style.color = '#f43';
      }
    }, 8000);

    setTimeout(() => startVoiceChatHost(conn), 200);
  });

  mp.peer.on('error', handlePeerError);
}

// ---------- الانضمام لغرفة ----------
function joinRoom() {
  const input = document.getElementById('join-input');
  const code = input.value.trim();

  if (!/^\d{4}$/.test(code)) {
    document.getElementById('join-status').textContent = '✗ أدخل كود من 4 أرقام';
    document.getElementById('join-status').style.color = '#f43';
    return;
  }

  cleanupOnline(true);

  mp.roomId = code;
  mp.isHost = false;
  mp.myHelloSent = false;
  mp.remoteHelloReceived = false;

  document.getElementById('join-status').textContent = '⏳ جاري الاتصال...';
  document.getElementById('join-status').style.color = '#ff0';

  requestMicPermission();

  try {
    mp.peer = new Peer(null, { debug: 1 });
  } catch (e) {
    document.getElementById('join-status').textContent = '✗ فشل إنشاء الاتصال';
    document.getElementById('join-status').style.color = '#f43';
    return;
  }

  mp.peer.on('open', () => {
    const targetId = 'awsfight3d-' + code;
    try {
      mp.conn = mp.peer.connect(targetId, { reliable: true });
    } catch (e) {
      document.getElementById('join-status').textContent = '✗ فشل الاتصال بالغرفة';
      document.getElementById('join-status').style.color = '#f43';
      return;
    }

    mp.conn.on('open', () => {
      console.log('✓ Connected to host');
      mp.connected = true;
      document.getElementById('join-status').textContent = '✓ متصل! جاري التحضير...';
      document.getElementById('join-status').style.color = '#0f8';

      setupConnectionHandlers(mp.conn);

      sendMessage({
        type: 'hello',
        fighterKey: getCurrentFighter(),
        playerName: (typeof getPlayerName === 'function' && getPlayerName()) || ''
      });
      mp.myHelloSent = true;
    });

    mp.conn.on('error', (err) => {
      console.error('Conn error:', err);
      document.getElementById('join-status').textContent = '✗ فشل الاتصال بالغرفة';
      document.getElementById('join-status').style.color = '#f43';
    });
  });

  mp.peer.on('error', handlePeerError);
  mp.peer.on('call', (call) => handleIncomingCall(call));
}

// ---------- إعدادات عادلة للمقاتلين ----------
function getFairFighterConfig(fighterKey) {
  const defaultBase = FIGHTERS_DATA.aws_legend || FIGHTERS_DATA.aws || Object.values(FIGHTERS_DATA)[0];
  const base = FIGHTERS_DATA[fighterKey] || defaultBase;
  return {
    name: base.name,
    bodyColor: base.bodyColor,
    accentColor: base.accentColor,
    glowColor: base.glowColor || base.accentColor,
    style: base.style,
    price: base.price,
    portrait: base.portrait,
    speed: 5.5,
    damageMultiplier: 1.0
  };
}

// ---------- بدء المعركة الأونلاين ----------
function startOnlineBattle() {
  if (mp.battleStarted) return;
  mp.battleStarted = true;

  if (typeof clearBattle === 'function') clearBattle();

  game.mode = 'online';
  game.running = false;
  game.battleEnded = false;
  game.timer = 90;
  game.time = 0;
  game.enemyConfig = null;

  ['menu-screen', 'shop-screen', 'create-room-screen', 'join-room-screen',
   'welcome-screen', 'profile-screen', 'result-banner', 'continue-prompt',
   'no-hearts-modal'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.classList.add('hidden'); el.style.display = 'none'; }
  });
  setTimeout(() => {
    if (typeof hideAllScreensNow === 'function') hideAllScreensNow();
  }, 100);
  if (typeof setCameraOrbit === 'function') setCameraOrbit(false);

  let f0Key, f1Key;
  if (mp.isHost) {
    f0Key = getCurrentFighter();
    f1Key = mp.remoteFighterKey || 'zill_dark';
  } else {
    f0Key = mp.remoteFighterKey || 'aws_legend';
    f1Key = getCurrentFighter();
  }

  const f0Cfg = Object.assign({}, getFairFighterConfig(f0Key), { speed: 5.5 });
  const f1Cfg = Object.assign({}, getFairFighterConfig(f1Key), { speed: 5.5 });

  const myName = (typeof getPlayerName === 'function' && getPlayerName()) || '';
  const otherName = mp.remotePlayerName || '';

  if (mp.isHost) {
    if (myName) f0Cfg.name = myName;
    if (otherName) f1Cfg.name = otherName;
  } else {
    if (otherName) f0Cfg.name = otherName;
    if (myName) f1Cfg.name = myName;
  }

  const f0 = new Fighter(f0Cfg, -2.5, 1);
  const f1 = new Fighter(f1Cfg, 2.5, -1);

  const ONLINE_MAX_HP = 350;
  f0.maxHp = ONLINE_MAX_HP; f0.hp = ONLINE_MAX_HP; f0.energy = 0; f0.damageMult = 1.0;
  f1.maxHp = ONLINE_MAX_HP; f1.hp = ONLINE_MAX_HP; f1.energy = 0; f1.damageMult = 1.0;

  game.fighters = [f0, f1];

  document.getElementById('hud-top').style.display = 'flex';
  document.getElementById('controls').style.display = 'flex';
  document.getElementById('room-status').textContent = `أونلاين (${mp.roomId})`;
  document.getElementById('p1-name').textContent = f0Cfg.name;
  document.getElementById('p1-portrait').textContent = f0Cfg.portrait || '⚔️';
  document.getElementById('p2-name').textContent = f1Cfg.name;
  document.getElementById('p2-portrait').textContent = f1Cfg.portrait || '⚔️';
  document.getElementById('p1-hp').style.width = '100%';
  document.getElementById('p1-en').style.width = '0%';
  document.getElementById('p2-hp').style.width = '100%';
  document.getElementById('p2-en').style.width = '0%';
  document.getElementById('timer').textContent = '90';
  document.getElementById('timer').classList.remove('warn');

  if (typeof demo !== 'undefined' && demo.inputs) {
    for (const k in demo.inputs) demo.inputs[k] = false;
  }
  mp.remoteInputs = { left: false, right: false, up: false, down: false, jump: false, punch: false, kick: false, block: false, special: false };
  mp.lastState = null;
  mp.battleEndReceived = false;
  mp.syncTimer = 0;
  mp.inputTimer = 0;

  if (typeof battleCameraDragAngle !== 'undefined') battleCameraDragAngle = 0;
  const cda = document.getElementById('camera-drag-area');
  if (cda) cda.classList.add('active');

  if (typeof announce === 'function') {
    announce('استعد!', { rate: 1.15, pitch: 1.25 });
  }

  setTimeout(() => {
    if (typeof announce === 'function') {
      announce('ابدأ!', { rate: 1.2, pitch: 1.35 });
    }
    game.running = true;
    playSound('click');
    if (typeof startBattleMusic === 'function') startBattleMusic();
  }, 900);
}

// ---------- إطار المعركة الأونلاين ----------
function onOnlineFrame(dt, f0, f1) {
  if (!mp.connected || game.battleEnded) return;

  mp.inputTimer += dt;
  if (mp.inputTimer >= 0.033) {
    mp.inputTimer = 0;
    sendMessage({ type: 'input', inputs: demo.inputs });
  }

  if (mp.isHost) {
    mp.syncTimer += dt;
    if (mp.syncTimer >= 0.1) {
      mp.syncTimer = 0;
      sendMessage({
        type: 'state',
        f0: { x: f0.root.position.x, z: f0.root.position.z, hp: f0.hp, en: f0.energy, ko: f0.ko },
        f1: { x: f1.root.position.x, z: f1.root.position.z, hp: f1.hp, en: f1.energy, ko: f1.ko }
      });
    }
  }

  if (!mp.isHost && mp.lastState) {
    const s = mp.lastState;
    if (s.f0) {
      const dx0 = s.f0.x - f0.root.position.x;
      if (Math.abs(dx0) > 0.1) f0.root.position.x += dx0 * 0.4;
      if (typeof s.f0.z === 'number') f0.root.position.z += (s.f0.z - f0.root.position.z) * 0.4;
      f0.hp = s.f0.hp;
      f0.energy = s.f0.en;
      if (s.f0.ko && !f0.ko) {
        f0.ko = true;
        f0.state = 'ko';
        f0.stateTime = 0;
      }
    }
    if (s.f1) {
      const dx1 = s.f1.x - f1.root.position.x;
      if (Math.abs(dx1) > 0.1) f1.root.position.x += dx1 * 0.4;
      if (typeof s.f1.z === 'number') f1.root.position.z += (s.f1.z - f1.root.position.z) * 0.4;
      f1.hp = s.f1.hp;
      f1.energy = s.f1.en;
      if (s.f1.ko && !f1.ko) {
        f1.ko = true;
        f1.state = 'ko';
        f1.stateTime = 0;
      }
    }
    mp.lastState = null;
  }

  if ((f0.hp <= 0 || f1.hp <= 0 || f0.ko || f1.ko) && !game.battleEnded) {
    if (f0.hp <= 0) { f0.hp = 0; f0.ko = true; f0.state = 'ko'; }
    if (f1.hp <= 0) { f1.hp = 0; f1.ko = true; f1.state = 'ko'; }
    handleOnlineBattleEnd('ko');
  }
}
// ---------- نهاية المعركة الأونلاين ----------
function handleOnlineBattleEnd(reason, fromRemote = false) {
  if (game.battleEnded) return;
  game.battleEnded = true;
  game.running = false;
  mp.battleStarted = false;

  if (!fromRemote && mp.connected) {
    sendMessage({ type: 'battle_end', reason: reason || 'ko' });
  }

  if (typeof stopBattleMusic === 'function') stopBattleMusic();
  const cda = document.getElementById('camera-drag-area');
  if (cda) cda.classList.remove('active');

  const save = getSave();
  save.onlineMatchCount = (save.onlineMatchCount || 0) + 1;
  setSave(save);
  if (save.onlineMatchCount % 2 === 0 && typeof showInterstitialAd === 'function') {
    showInterstitialAd();
  }

  const f0 = game.fighters[0];
  const f1 = game.fighters[1];
  if (!f0 || !f1) return;

  let localWon;
  if (mp.isHost) {
    if (reason === 'timeout') localWon = f0.hp >= f1.hp;
    else localWon = f1.hp <= 0 && f0.hp > 0;
  } else {
    if (reason === 'timeout') localWon = f1.hp >= f0.hp;
    else localWon = f0.hp <= 0 && f1.hp > 0;
  }

  setTimeout(() => {
    playSound(localWon ? 'win' : 'lose');
    if (typeof announce === 'function') {
      announce(localWon ? 'لقد فزت!' : 'لقد خسرت!', { rate: 1.1, pitch: localWon ? 1.2 : 0.9 });
    }
    showOnlineResult(localWon);
  }, 700);
}

// ---------- عرض النتيجة الأونلاين ----------
function showOnlineResult(playerWon) {
  const banner = document.getElementById('result-banner');
  const title = document.getElementById('result-title');
  const sub = document.getElementById('result-sub');
  const nextBtn = document.getElementById('btn-result-next');
  const menuBtn = document.getElementById('btn-result-menu');
  const adDouble = document.getElementById('btn-ad-double');
  const adContinue = document.getElementById('btn-ad-continue');

  title.textContent = playerWon ? '🏆 انتصار!' : '💀 خسارة!';
  title.className = 'result-title ' + (playerWon ? 'win' : 'lose');
  sub.textContent = playerWon ? '🔥 لقد هزمت صديقك!' : '😤 صديقك هزمك هذه المرة';
  if (adDouble) adDouble.style.display = 'none';
  if (adContinue) adContinue.style.display = 'none';

  const backToMenu = () => {
    playSound('click');
    hideResult();
    cleanupOnline();
    uiShowMenu();
  };

  if (nextBtn) {
    nextBtn.style.display = 'inline-block';
    nextBtn.textContent = '🔄 جولة أخرى';
    nextBtn.onclick = () => {
      playSound('click');
      if (mp.connected) {
        sendMessage({ type: 'rematch' });
        mp.battleStarted = false;
        mp.battleEndReceived = false;
        startOnlineBattle();
      } else {
        backToMenu();
      }
    };
  }

  if (menuBtn) {
    menuBtn.style.display = 'inline-block';
    menuBtn.textContent = '🏠 القائمة الرئيسية';
    menuBtn.onclick = backToMenu;
  }

  banner.style.display = 'flex';
  banner.classList.remove('hidden');
}

// ---------- نتيجة الانقطاع ----------
function showDisconnectResult() {
  const banner = document.getElementById('result-banner');
  const title = document.getElementById('result-title');
  const sub = document.getElementById('result-sub');
  const nextBtn = document.getElementById('btn-result-next');
  const menuBtn = document.getElementById('btn-result-menu');
  const adDouble = document.getElementById('btn-ad-double');
  const adContinue = document.getElementById('btn-ad-continue');

  title.textContent = '🔌 انقطع الاتصال';
  title.className = 'result-title lose';
  sub.textContent = 'غادر صديقك المعركة';
  if (adDouble) adDouble.style.display = 'none';
  if (adContinue) adContinue.style.display = 'none';

  const backToMenu = () => {
    playSound('click');
    hideResult();
    cleanupOnline();
    uiShowMenu();
  };

  if (nextBtn) {
    nextBtn.textContent = '🏠 القائمة الرئيسية';
    nextBtn.onclick = backToMenu;
  }
  if (menuBtn) {
    menuBtn.onclick = backToMenu;
  }

  banner.style.display = 'flex';
  banner.classList.remove('hidden');
}

// ---------- تنظيف الموارد ----------
function cleanupOnline(softOnly) {
  if (!softOnly && mp.conn && mp.conn.open) {
    try { mp.conn.send({ type: 'disconnect' }); } catch (e) {}
  }

  if (mp.helloTimeout) {
    clearTimeout(mp.helloTimeout);
    mp.helloTimeout = null;
  }

  if (mp.call) {
    try { mp.call.close(); } catch (e) {}
    mp.call = null;
  }

  if (mp.remoteAudio) {
    try { mp.remoteAudio.pause(); } catch (e) {}
    mp.remoteAudio.srcObject = null;
    mp.remoteAudio = null;
  }

  if (mp.audioStream) {
    try {
      mp.audioStream.getTracks().forEach(t => t.stop());
    } catch (e) {}
    mp.audioStream = null;
  }

  if (mp.conn) {
    try { mp.conn.close(); } catch (e) {}
    mp.conn = null;
  }

  if (mp.peer) {
    try { mp.peer.destroy(); } catch (e) {}
    mp.peer = null;
  }

  mp.connected = false;
  mp.isHost = false;
  mp.roomId = null;
  mp.remoteFighterKey = null;
  mp.remoteHelloReceived = false;
  mp.myHelloSent = false;
  mp.battleEndReceived = false;
  mp.battleStarted = false;
  mp.lastState = null;
  mp.syncTimer = 0;
  mp.inputTimer = 0;
  mp.remoteInputs = { left: false, right: false, up: false, down: false, jump: false, punch: false, kick: false, block: false, special: false };
}

// ---------- ربط أزرار الغرف + المايك + السماعة ----------
function setupMultiplayerUI() {
  const joinSubmit = document.getElementById('btn-join-submit');
  if (joinSubmit) {
    joinSubmit.onclick = () => {
      playSound('click');
      joinRoom();
    };
  }

  const micBtn = document.getElementById('mic-btn');
  if (micBtn) {
    micBtn.onclick = () => {
      mp.micMuted = !mp.micMuted;
      micBtn.classList.toggle('muted', mp.micMuted);
      micBtn.textContent = mp.micMuted ? '🔇' : '🎙️';
      if (mp.audioStream) {
        try {
          mp.audioStream.getAudioTracks().forEach(t => {
            t.enabled = !mp.micMuted;
          });
        } catch (e) {}
      }
      if (typeof fighterToast === 'function') {
        fighterToast(mp.micMuted ? 'تم كتم المايك 🔇' : 'المايك نشط 🎙️');
      }
      playSound('click');
    };
  }

  const speakerBtn = document.getElementById('speaker-btn');
  if (speakerBtn) {
    speakerBtn.onclick = () => {
      mp.speakerMuted = !mp.speakerMuted;
      speakerBtn.classList.toggle('muted', mp.speakerMuted);
      speakerBtn.textContent = mp.speakerMuted ? '🔕' : '🔊';
      if (mp.remoteAudio) {
        mp.remoteAudio.muted = mp.speakerMuted;
      }
      if (typeof fighterToast === 'function') {
        fighterToast(mp.speakerMuted ? 'تم كتم السماعة 🔕' : 'السماعة نشطة 🔊');
      }
      playSound('click');
    };
  }
}

// ---------- التهيئة ----------
setTimeout(() => {
  setupMultiplayerUI();
  console.log('✓ المرحلة 6 جاهزة - اللعب الجماعي متصل');
}, 700);

window.addEventListener('beforeunload', () => {
  if (mp.conn && mp.conn.open) {
    try { mp.conn.send({ type: 'disconnect' }); } catch (e) {}
  }
});
