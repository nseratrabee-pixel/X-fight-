/* ================================================
   Aws Fight 3D — المرحلة 4: الأصوات
   ================================================ */

let audioCtx = null;

function initAudio() {
  if (audioCtx) return;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  } catch(e) {
    console.warn('AudioContext غير مدعوم');
  }
}

function playTone(freq, dur, vol, type, endFreq) {
  if (!audioCtx) return;
  try {
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t + dur);
    }
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch(e) {}
}

function playNoise(dur, vol, filterFreq) {
  if (!audioCtx) return;
  try {
    const sr = audioCtx.sampleRate;
    const buf = audioCtx.createBuffer(1, Math.floor(sr * dur), sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / data.length * 4);
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = audioCtx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(audioCtx.destination);
    src.start();
  } catch(e) {}
}

function playSound(type) {
  if (!audioCtx) initAudio();
  if (!audioCtx) return;
  try {
    switch (type) {
      case 'punch':
        playNoise(0.08, 0.25, 300);
        playTone(180, 0.08, 0.15, 'square', 80);
        break;
      case 'kick':
        playNoise(0.12, 0.35, 200);
        playTone(120, 0.12, 0.2, 'square', 60);
        break;
      case 'hit':
        playTone(90, 0.18, 0.4, 'sine', 45);
        playNoise(0.1, 0.35, 600);
        break;
      case 'block':
        playTone(700, 0.08, 0.25, 'triangle');
        playTone(1100, 0.12, 0.2, 'triangle');
        playNoise(0.05, 0.15, 2000);
        break;
      case 'jump':
        playTone(380, 0.12, 0.18, 'sine', 750);
        break;
      case 'special':
        playTone(100, 0.5, 0.5, 'sawtooth', 900);
        playNoise(0.4, 0.45, 1200);
        break;
      case 'ko':
        playTone(220, 0.6, 0.45, 'sawtooth', 55);
        playNoise(0.3, 0.3, 400);
        break;
      case 'win':
        playTone(523, 0.15, 0.28, 'triangle');
        setTimeout(() => playTone(659, 0.15, 0.28, 'triangle'), 100);
        setTimeout(() => playTone(784, 0.3, 0.28, 'triangle'), 200);
        break;
      case 'lose':
        playTone(400, 0.25, 0.25, 'triangle', 200);
        setTimeout(() => playTone(300, 0.4, 0.25, 'triangle', 150), 250);
        break;
      case 'coin':
        playTone(880, 0.08, 0.2, 'triangle');
        setTimeout(() => playTone(1320, 0.15, 0.2, 'triangle'), 70);
        break;
      case 'click':
        playTone(600, 0.04, 0.12, 'sine');
        break;
    }
  } catch(e) {}
}

// إنشاء AudioContext عند أول لمسة (مطلوب من المتصفحات)
(function attachAudioInit() {
  const initOnce = () => {
    initAudio();
    document.removeEventListener('touchstart', initOnce);
    document.removeEventListener('mousedown', initOnce);
  };
  document.addEventListener('touchstart', initOnce, { passive: true });
  document.addEventListener('mousedown', initOnce);
})();

console.log('✓ audio.js تم تحميله'); // ================================================
// المرحلة 7ب: موسيقى الخلفية + المعركة
// ================================================
let menuMusicInterval = null;
let battleMusicInterval = null;
let musicEnabled = true;

function startMenuMusic() {
  if (!audioCtx || !musicEnabled) return;
  stopMenuMusic();
  stopBattleMusic();

  // 🎼 أكوردات هادئة احترافية (C major → Am → Dm → G)
  const chords = [
    [261.63, 329.63, 392.00],  // C
    [220.00, 261.63, 329.63],  // Am
    [293.66, 349.23, 440.00],  // Dm
    [196.00, 246.94, 293.66],  // G
  ];
  let idx = 0;

  const playChord = () => {
    if (!musicEnabled || !audioCtx) return;
    try {
      const chord = chords[idx % chords.length];
      chord.forEach((note, i) => {
        setTimeout(() => {
          // صوت مرتفع وواضح + طبقة هارموني
          playTone(note, 2.6, 0.17, 'sine');
          playTone(note, 2.6, 0.09, 'triangle');
        }, i * 130);
      });
      idx++;
    } catch(e) {}
  };

  playChord();
  menuMusicInterval = setInterval(playChord, 3100);
}
function stopMenuMusic() {
  if (menuMusicInterval) {
    clearInterval(menuMusicInterval);
    menuMusicInterval = null;
  }
}

function startBattleMusic() {
  if (!audioCtx || !musicEnabled) return;
  stopMenuMusic();
  stopBattleMusic();

  let step = 0;
  // 🎸 باص قتالي ثقيل (D minor)
  const bass = [73.42, 73.42, 82.41, 73.42, 98.00, 82.41, 73.42, 65.41];
  // 🎹 لحن قيادي حماسي
  const lead = [293.66, 349.23, 440.00, 349.23, 329.63, 392.00, 493.88, 440.00];

  battleMusicInterval = setInterval(() => {
    if (!musicEnabled || !audioCtx) return;
    try {
      // 🥁 كيك درم كل نبضة
      if (step % 2 === 0) {
        playTone(70, 0.09, 0.32, 'sine', 25);
        playNoise(0.045, 0.36, 200);
      }
      // 🎸 باص كل 4 نبضات
      if (step % 4 === 0) {
        playTone(bass[(step / 4) % bass.length], 0.28, 0.24, 'sawtooth');
      }
      // 🥁 هاي هات
      if (step % 4 === 2) {
        playNoise(0.03, 0.22, 6000);
      }
      // 🎹 لحن كل 8 نبضات
      if (step % 8 === 4) {
        playTone(lead[Math.floor(step / 8) % lead.length], 0.42, 0.16, 'square');
      }
      step++;
    } catch(e) {}
  }, 148);
}

function stopBattleMusic() {
  if (battleMusicInterval) {
    clearInterval(battleMusicInterval);
    battleMusicInterval = null;
  }
}

function stopAllMusic() {
  stopMenuMusic();
  stopBattleMusic();
}

function toggleMusic() {
  musicEnabled = !musicEnabled;
  if (!musicEnabled) {
    stopAllMusic();
  } else {
    if (typeof game !== 'undefined' && game && game.running) startBattleMusic();
    else startMenuMusic();
  }
  return musicEnabled;
}

// ================================================
// المعلّق الصوتي العربي (Web Speech API)
// ================================================
let announcerEnabled = true;
let arVoice = null;

function initArabicVoice() {
  if (!('speechSynthesis' in window)) return;
  try {
    const voices = speechSynthesis.getVoices();
    if (voices.length === 0) return;
    arVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('ar')) || null;
  } catch(e) {}
}

if ('speechSynthesis' in window) {
  speechSynthesis.onvoiceschanged = initArabicVoice;
  setTimeout(initArabicVoice, 300);
  setTimeout(initArabicVoice, 1000);
}

function announce(text, opts) {
  if (!announcerEnabled || !('speechSynthesis' in window)) return;
  opts = opts || {};
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = opts.lang || 'ar-SA';
    u.rate = opts.rate || 1.15;
    u.pitch = opts.pitch || 1.05;
    u.volume = opts.volume || 1.0;
    if (arVoice) u.voice = arVoice;
    speechSynthesis.speak(u);
  } catch(e) { console.warn('announce error:', e); }
}

function setAnnouncerEnabled(v) {
  announcerEnabled = !!v;
  if (!announcerEnabled && 'speechSynthesis' in window) {
    try { speechSynthesis.cancel(); } catch(e) {}
  }
}