/* ================================================
   Aws Fight 3D — إعدادات البيانات
   ================================================ */

// ============ المقاتلون الأربعة ============
const FIGHTERS_DATA = {
  aws: {
    name: 'أوس',
    bodyColor: 0x1a2030, // أزرق داكن معدني
    accentColor: 0x00ff88, // أخضر زمردي متوهج
    style: 'cyber',
    price: 0, // مجاني (المقاتل الافتراضي)
    portrait: '👤',
    speed: 5.5,
    damageMultiplier: 1.0
  },
  zill: {
    name: 'الظل',
    bodyColor: 0x0d0508, // أسود قاتم
    accentColor: 0xff2244, // أحمر قرمزي
    style: 'ninja',
    price: 3000,
    portrait: '🥷',
    speed: 6.2, // الأسرع
    damageMultiplier: 1.1
  },
  rock: {
    name: 'الصخر',
    bodyColor: 0x3a2a1a, // بني داكن
    accentColor: 0xff8800, // برتقالي ناري
    style: 'rock',
    price: 5000,
    portrait: '🗿',
    speed: 4.5, // الأبطأ لكن الأقوى
    damageMultiplier: 1.25
  },
    gold: {
    name: 'الأسطورة الذهبية',
    bodyColor: 0x3a2a10,
    accentColor: 0xffdd00,
    style: 'gold',
    price: 10000,
    portrait: '👑',
    speed: 6.0,
    damageMultiplier: 1.35
  },
    zill_dark: {
    name: 'زعيم الظلام',
    bodyColor: 0x050008,
    accentColor: 0xff0022,
    style: 'dark_lord',
    price: 25000,
    portrait: '👹',
    speed: 5.5,
    damageMultiplier: 1.3,
    special: true
  },
    aws_legend: {
    name: 'أوس الأسطوري',
    bodyColor: 0x0a2010,
    accentColor: 0x00ff88,
    style: 'aws_legend',
    price: 50000,
    portrait: '🌟',
    speed: 6.0,
    damageMultiplier: 1.4,
    special: true
  }
};

// ============ المراحل المائة (مولّدة برمجياً) ============
function generateStages() {
  const stages = [];
  const bossStages = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

  for (let i = 1; i <= 100; i++) {
    const isBoss = bossStages.includes(i);
    const isFinalBoss = i === 100;

    const hp = Math.round(80 + i * 5 + Math.max(0, i - 50) * 3);
    const damage = +(0.7 + i * 0.015).toFixed(2);
    const speed = +Math.min(4.0 + i * 0.05, 7.5).toFixed(2);
    const aiDelay = +Math.max(0.3, 1.0 - i * 0.007).toFixed(2);
    const reward = Math.round(50 + i * 4 + (isBoss ? 200 : 0));

    let bossStyle = null;
    if (isFinalBoss) bossStyle = 'aws_legend';
    else if (isBoss) {
      if (i % 20 === 0) bossStyle = 'zill_dark';
      else if (i % 10 === 5) bossStyle = 'rock';
      else bossStyle = 'gold';
    }

    let arenaTheme = 'classic';
    if (i >= 90) arenaTheme = 'gold';
    else if (i >= 50) arenaTheme = 'neon';

    stages.push({
      level: i,
      name: isFinalBoss ? 'البطل الأسطوري أوس' : (isBoss ? `الزعيم ${i}` : `المرحلة ${i}`),
      hp: isFinalBoss ? 800 : (isBoss ? Math.round(hp * 1.8) : hp),
      damage: isBoss ? +(damage * 1.3).toFixed(2) : damage,
      speed: isBoss ? +Math.min(speed * 1.15, 8.0).toFixed(2) : speed,
      aiDelay: isBoss ? +(aiDelay * 0.75).toFixed(2) : aiDelay,
      reward: isBoss ? Math.round(reward * 2.5) : reward,
      boss: isBoss,
      finalBoss: isFinalBoss,
      bossStyle: bossStyle,
      arenaTheme: arenaTheme
    });
  }
  return stages;
}

const STAGES = generateStages();
// ============ ثوابت اللعبة ============
const GAME_CONST = {
  // الحلبة
  ARENA_MIN_X: -6.5,
  ARENA_MAX_X: 6.5,
  
  // الوقت
  ROUND_TIME: 60, // مدة الجولة بالثواني
  
  // الفيزياء
  GRAVITY: 26,
  JUMP_VELOCITY: 12,
  
  // الطاقة
  MAX_ENERGY: 100,
  ENERGY_REGEN: 2, // لكل ثانية
  ENERGY_ON_HIT: 10,
  ENERGY_ON_BLOCK: 4,
  ENERGY_ON_TAKE_HIT: 5,
  
  // الأضرار الأساسية
  PUNCH_DAMAGE: 14,
  KICK_DAMAGE: 20,
  SPECIAL_DAMAGE: 35,
  BLOCK_REDUCTION: 0.25, // 25% فقط يمر عند الصد
  
  // الترقيات
  UPGRADE_COST: 500,
  UPGRADE_MAX: 10,
  UPGRADE_HP_PER_LEVEL: 25,
  UPGRADE_DAMAGE_PER_LEVEL: 0.15,
  
  // الحفظ
  STORAGE_KEY: 'aws_fight_3d'
};

// ============ نظام القلوب ============
const HEARTS = {
  MAX: 7,
  REGEN_MS: 30 * 60 * 1000,   // 30 دقيقة لكل قلب
  COST_GOLD: 500
};

// ============ الحالة الافتراضية للاعب ============
const DEFAULT_SAVE = {
  gold: 0,
  owned: ['aws'],
  currentFighter: 'aws',
  upgradeAtk: 1,
  upgradeHp: 1,
  maxStage: 1,
  hearts: 7,
  heartsLastRegen: null,
    playerName: '',
  playerPhone: '',
  playerId: '',
  playerAge: '',
  registered: false,
  bossUnlocked: false,
  onlineMatchCount: 0
};

// سجّل في الكونسول للتأكد من التحميل
console.log('✓ config.js تم تحميله:', Object.keys(FIGHTERS_DATA).length, 'مقاتل،', STAGES.length, 'مراحل');