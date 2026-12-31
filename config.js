/* ================================================
   XFight 3D — إعدادات البيانات (المحدثة)
   ================================================ */

// ============ المقاتلون ============
const FIGHTERS_DATA = {
  // الشخصيات القديمة (مقفلة حسب الطلب)
  aws: {
    name: 'أوس (قديم)',
    bodyColor: 0x1a2030,
    accentColor: 0x00ff88,
    style: 'cyber',
    price: 999999,
    lockedLegacy: true,
    portrait: '🔒',
    speed: 5.8,
    damageMultiplier: 1.0
  },
  zill: {
    name: 'الظل (قديم)',
    bodyColor: 0x0d0508,
    accentColor: 0xff2244,
    style: 'ninja',
    price: 999999,
    lockedLegacy: true,
    portrait: '🔒',
    speed: 5.8,
    damageMultiplier: 1.0
  },
  rock: {
    name: 'الصخر (قديم)',
    bodyColor: 0x3a2a1a,
    accentColor: 0xff8800,
    style: 'rock',
    price: 999999,
    lockedLegacy: true,
    portrait: '🔒',
    speed: 5.8,
    damageMultiplier: 1.0
  },

  // الشخصيات الاحترافية الجديدة (مفتوحة ومتساوية في القوة)
  aws_legend: {
    name: 'أوس المدرع',
    bodyColor: 0x0a2818,
    accentColor: 0x00ff88,
    style: 'aws_legend',
    price: 0,
    portrait: '🛡️',
    speed: 5.8,
    damageMultiplier: 1.0
  },
  zill_dark: {
    name: 'زعيم الظلام',
    bodyColor: 0x14080c,
    accentColor: 0xff2244,
    style: 'dark_lord',
    price: 0,
    portrait: '👹',
    speed: 5.8,
    damageMultiplier: 1.0
  },
  gold: {
    name: 'الفارس الذهبي',
    bodyColor: 0x2e2208,
    accentColor: 0xffdd00,
    style: 'gold',
    price: 0,
    portrait: '👑',
    speed: 5.8,
    damageMultiplier: 1.0
  }
};

// ============ المراحل المائة (تغيير الحلبة كل 5 مراحل + تدرج AI) ============
function generateStages() {
  const stages = [];
  const themes = ['classic', 'neon', 'crimson', 'gold', 'cyber', 'inferno'];

  for (let i = 1; i <= 100; i++) {
    const isBoss = (i % 5 === 0);
    const isFinalBoss = (i === 100);

    // إطالة القتال: صحة عالية تزداد تدريجياً
    const baseHp = Math.round(220 + i * 14 + Math.max(0, i - 30) * 6);
    const damage = +(0.85 + i * 0.022).toFixed(2);
    const speed = +Math.min(5.2 + i * 0.045, 8.5).toFixed(2);
    // تقليل وقت تأخير الـ AI كل مرحلة ليزداد ذكاؤه وسرعة هجومه
    const aiDelay = +Math.max(0.18, 0.75 - i * 0.008).toFixed(2);
    const reward = Math.round(80 + i * 6 + (isBoss ? 300 : 0));

    let bossStyle = 'zill_dark';
    if (isFinalBoss) bossStyle = 'aws_legend';
    else if (i % 15 === 0) bossStyle = 'gold';
    else if (i % 10 === 0) bossStyle = 'zill_dark';
    else if (i % 5 === 0) bossStyle = 'aws_legend';

    // تغيير ثيم ولون الحلبة كل 5 مراحل تلقائياً
    const themeIndex = Math.floor((i - 1) / 5) % themes.length;
    const arenaTheme = themes[themeIndex];

    stages.push({
      level: i,
      name: isFinalBoss ? 'الزعيم الأسطوري النهائي' : (isBoss ? `زعيم الحلبة ${i}` : `المرحلة ${i}`),
      hp: isFinalBoss ? 1800 : (isBoss ? Math.round(baseHp * 1.6) : baseHp),
      damage: isBoss ? +(damage * 1.25).toFixed(2) : damage,
      speed: isBoss ? +Math.min(speed * 1.12, 9.0).toFixed(2) : speed,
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
  ARENA_MIN_X: -6.5,
  ARENA_MAX_X: 6.5,
  
  // مدة أطول للجولة لتناسب القتال الطويل
  ROUND_TIME: 99,
  
  // الفيزياء
  GRAVITY: 26,
  JUMP_VELOCITY: 12.5,
  
  // الطاقة
  MAX_ENERGY: 100,
  ENERGY_REGEN: 3,
  ENERGY_ON_HIT: 12,
  ENERGY_ON_BLOCK: 5,
  ENERGY_ON_TAKE_HIT: 6,
  
  // الأضرار المتوازنة لإطالة المواجهة
  PUNCH_DAMAGE: 10,
  KICK_DAMAGE: 15,
  SPECIAL_DAMAGE: 28,
  BLOCK_REDUCTION: 0.25,
  
  // الترقيات
  UPGRADE_COST: 500,
  UPGRADE_MAX: 15,
  UPGRADE_HP_PER_LEVEL: 45,
  UPGRADE_DAMAGE_PER_LEVEL: 0.15,
  
  // الحفظ
  STORAGE_KEY: 'aws_fight_3d'
};

// ============ نظام القلوب ============
const HEARTS = {
  MAX: 7,
  REGEN_MS: 30 * 60 * 1000,
  COST_GOLD: 500
};

// ============ الحالة الافتراضية للاعب ============
const DEFAULT_SAVE = {
  gold: 500,
  owned: ['aws_legend', 'zill_dark', 'gold'],
  currentFighter: 'aws_legend',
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

console.log('✓ config.js تم تحميله:', Object.keys(FIGHTERS_DATA).length, 'مقاتل،', STAGES.length, 'مراحل');
