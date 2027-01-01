/* ================================================
   XFight 3D — إعدادات البيانات (20 خصم + نظام الفتح والتدرج)
   ================================================ */

// ============ المقاتلون القابلون للاختيار والفتح (للأونلاين والمتجر) ============
const FIGHTERS_DATA = {
  // الشخصيات القديمة (مقفلة)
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

  // 1) الشخصيتان الأساسيتان المفتوحتان مجاناً في الرئيسية والأونلاين
  aws_legend: {
    name: 'أوس المدرع',
    primaryColor: 0x0c3820,
    secondaryColor: 0x061a10,
    bodyColor: 0x0a2818,
    accentColor: 0x00ff88,
    style: 'aws_legend',
    price: 0,
    adsRequired: 0,
    starterFree: true,
    portrait: '🛡️',
    speed: 5.8,
    damageMultiplier: 1.0
  },
  zill_dark: {
    name: 'زعيم الظلام',
    primaryColor: 0x1e080e,
    secondaryColor: 0x0d0306,
    bodyColor: 0x14080c,
    accentColor: 0xff2244,
    style: 'dark_lord',
    price: 0,
    adsRequired: 0,
    starterFree: true,
    portrait: '👹',
    speed: 5.8,
    damageMultiplier: 1.0
  },

  // 2) شخصيات المتجر (تُفتح بالذهب أو بمشاهدة الإعلانات)
  gold: {
    name: 'الفارس الذهبي',
    primaryColor: 0x423008,
    secondaryColor: 0x1f1603,
    bodyColor: 0x2e2208,
    accentColor: 0xffdd00,
    style: 'gold',
    price: 1200,
    adsRequired: 3,
    portrait: '👑',
    speed: 6.0,
    damageMultiplier: 1.08
  },
  cyber_viper: {
    name: 'أفعى السايبر',
    primaryColor: 0x082a3a,
    secondaryColor: 0x04141d,
    bodyColor: 0x082a3a,
    accentColor: 0x00e5ff,
    style: 'aws_legend',
    price: 1800,
    adsRequired: 4,
    portrait: '⚡',
    speed: 6.2,
    damageMultiplier: 1.12
  },
  crimson_samurai: {
    name: 'الساموراي القرمزي',
    primaryColor: 0x3b0812,
    secondaryColor: 0x1a0308,
    bodyColor: 0x3b0812,
    accentColor: 0xff4400,
    style: 'dark_lord',
    price: 2500,
    adsRequired: 5,
    portrait: '⚔️',
    speed: 6.1,
    damageMultiplier: 1.18
  },
  storm_titan: {
    name: 'عملاق العاصفة',
    primaryColor: 0x241042,
    secondaryColor: 0x100621,
    bodyColor: 0x241042,
    accentColor: 0xb84dff,
    style: 'gold',
    price: 3200,
    adsRequired: 6,
    portrait: '🔮',
    speed: 6.0,
    damageMultiplier: 1.24
  },
  shadow_phantom: {
    name: 'شبح الظل الأسطوري',
    primaryColor: 0x111822,
    secondaryColor: 0x05080c,
    bodyColor: 0x111822,
    accentColor: 0x00ffaa,
    style: 'dark_lord',
    price: 4500,
    adsRequired: 8,
    portrait: '🐉',
    speed: 6.4,
    damageMultiplier: 1.3
  }
};

// ============ 10 تطورات تلقائية لشخصية اللاعب كل 10 مراحل في طور المراحل ============
const PLAYER_STAGE_EVOLUTIONS = [
  { minStage: 1,  id: 'aws_legend',      title: 'المقاتل الأخضر',      primaryColor: 0x0c3820, accentColor: 0x00ff88, style: 'aws_legend' },
  { minStage: 11, id: 'zill_dark',       title: 'محارب الظل',          primaryColor: 0x220a10, accentColor: 0xff2244, style: 'dark_lord' },
  { minStage: 21, id: 'cyber_viper',     title: 'درع السايبر الأزرق',   primaryColor: 0x082a3a, accentColor: 0x00e5ff, style: 'aws_legend' },
  { minStage: 31, id: 'gold',            title: 'الفارس الذهبي',       primaryColor: 0x423008, accentColor: 0xffdd00, style: 'gold' },
  { minStage: 41, id: 'crimson_samurai', title: 'الساموراي القرمزي',   primaryColor: 0x3b0812, accentColor: 0xff4400, style: 'dark_lord' },
  { minStage: 51, id: 'storm_titan',     title: 'محارب العاصفة',       primaryColor: 0x241042, accentColor: 0xb84dff, style: 'gold' },
  { minStage: 61, id: 'emerald_knight',  title: 'فارس الزمرد',         primaryColor: 0x063b2c, accentColor: 0x10ffb0, style: 'gold' },
  { minStage: 71, id: 'inferno_blade',   title: 'نصل الجحيم',          primaryColor: 0x451205, accentColor: 0xff6600, style: 'dark_lord' },
  { minStage: 81, id: 'cosmic_guard',    title: 'حارس المجرة',         primaryColor: 0x0d1b4a, accentColor: 0x38bdf8, style: 'aws_legend' },
  { minStage: 91, id: 'shadow_phantom',  title: 'الأسطورة المطلقة',    primaryColor: 0x18181b, accentColor: 0xfacc15, style: 'gold' }
];

// ============ 20 شخصية متنوعة للخصوم (AI) تتجدد كل 10 مراحل ============
const AI_ROSTER_20 = [
  { name: 'حارس البوابة',     primaryColor: 0x1f2937, secondaryColor: 0x111827, accentColor: 0x38bdf8, style: 'aws_legend', portrait: '🛡️' },
  { name: 'مخلب الليل',       primaryColor: 0x271018, secondaryColor: 0x12060a, accentColor: 0xf43f5e, style: 'dark_lord',  portrait: '🗡️' },
  { name: 'صقر الصحراء',      primaryColor: 0x3b280c, secondaryColor: 0x1c1204, accentColor: 0xfbbf24, style: 'gold',       portrait: '🦅' },
  { name: 'قاتل النيون',      primaryColor: 0x06302b, secondaryColor: 0x021714, accentColor: 0x00ffaa, style: 'aws_legend', portrait: '⚡' },
  { name: 'الدرع القرمزي',    primaryColor: 0x3d0a0a, secondaryColor: 0x1a0303, accentColor: 0xff3333, style: 'dark_lord',  portrait: '👹' },
  { name: 'برق السايبر',      primaryColor: 0x0c2442, secondaryColor: 0x05101f, accentColor: 0x60a5fa, style: 'aws_legend', portrait: '💠' },
  { name: 'قائد الفرسان',     primaryColor: 0x3d3108, secondaryColor: 0x1c1603, accentColor: 0xfde047, style: 'gold',       portrait: '👑' },
  { name: 'شبح الساموراي',    primaryColor: 0x1c1917, secondaryColor: 0x0c0a09, accentColor: 0xef4444, style: 'dark_lord',  portrait: '🥷' },
  { name: 'وحش البلازما',     primaryColor: 0x2a0f45, secondaryColor: 0x130621, accentColor: 0xc084fc, style: 'aws_legend', portrait: '🔮' },
  { name: 'زعيم الظلام',      primaryColor: 0x14080c, secondaryColor: 0x080204, accentColor: 0xff2244, style: 'dark_lord',  portrait: '💀' },
  { name: 'حامي المعبد',      primaryColor: 0x093622, secondaryColor: 0x041a10, accentColor: 0x34d399, style: 'gold',       portrait: '🐉' },
  { name: 'سيد اللهب',        primaryColor: 0x451406, secondaryColor: 0x210802, accentColor: 0xf97316, style: 'dark_lord',  portrait: '🔥' },
  { name: 'صياد العاصفة',     primaryColor: 0x082f49, secondaryColor: 0x031521, accentColor: 0x22d3ee, style: 'aws_legend', portrait: '🌪️' },
  { name: 'الإمبراطور الذهبي', primaryColor: 0x4a3505, secondaryColor: 0x241902, accentColor: 0xffdd00, style: 'gold',       portrait: '🏆' },
  { name: 'نصل الأفعى',       primaryColor: 0x123812, secondaryColor: 0x071a07, accentColor: 0x4ade80, style: 'dark_lord',  portrait: '🐍' },
  { name: 'فارس الكوبالت',    primaryColor: 0x172554, secondaryColor: 0x090f24, accentColor: 0x818cf8, style: 'aws_legend', portrait: '⚔️' },
  { name: 'مدمر الدروع',      primaryColor: 0x3f121d, secondaryColor: 0x1c060c, accentColor: 0xfb7185, style: 'dark_lord',  portrait: '🪓' },
  { name: 'حارس الشمس',       primaryColor: 0x422006, secondaryColor: 0x1f0e02, accentColor: 0xfacc15, style: 'gold',       portrait: '☀️' },
  { name: 'شبح المجرة',       primaryColor: 0x1e1b4b, secondaryColor: 0x0c0a24, accentColor: 0xa78bfa, style: 'aws_legend', portrait: '🌌' },
  { name: 'الأسطورة الخالدة', primaryColor: 0x090d16, secondaryColor: 0x020408, accentColor: 0x00ff88, style: 'dark_lord',  portrait: '👑' }
];
// ---------- المراحل الـ 100 (تغيير الحلبة كل 5 مراحل + تجديد الخصوم كل 10 مراحل) ----------
function generateStages() {
  const stages = [];
  const themes = ['classic', 'neon', 'crimson', 'gold', 'cyber', 'inferno'];

  for (let i = 1; i <= 100; i++) {
    const isBoss = (i % 5 === 0);
    const isFinalBoss = (i === 100);

    // تخفيف المراحل الـ 15 الأولى تدريجياً قبل تصاعد التحدي
    const isEarly = (i <= 15);
    const baseHp = isEarly
      ? Math.round(135 + i * 9)
      : Math.round(210 + i * 14 + Math.max(0, i - 30) * 6);

    const damage = isEarly
      ? +(0.62 + i * 0.018).toFixed(2)
      : +(0.82 + i * 0.022).toFixed(2);

    const speed = isEarly
      ? +Math.min(4.1 + i * 0.045, 5.2).toFixed(2)
      : +Math.min(4.8 + i * 0.035, 7.5).toFixed(2);

    const aiDelay = isEarly
      ? +Math.max(0.42, 0.95 - i * 0.03).toFixed(2)
      : +Math.max(0.18, 0.68 - i * 0.007).toFixed(2);

    const reward = Math.round(90 + i * 7 + (isBoss ? 320 : 0));

    // اختيار خصم مختلف من الـ 20 شخصية: يتجدد كل 10 مراحل بتوليفة شخصية مميزة
    const tier10 = Math.floor((i - 1) / 10); // 0 إلى 9
    const aiIndex = isBoss ? ((tier10 * 2 + 1) % AI_ROSTER_20.length) : ((tier10 * 2) % AI_ROSTER_20.length);
    const aiProfile = AI_ROSTER_20[aiIndex];

    // تغيير ثيم ولون الحلبة كل 5 مراحل تلقائياً
    const themeIndex = Math.floor((i - 1) / 5) % themes.length;
    const arenaTheme = themes[themeIndex];

    stages.push({
      level: i,
      name: isFinalBoss ? `الزعيم الأسطوري: ${aiProfile.name}` : (isBoss ? `زعيم الحلبة ${i}: ${aiProfile.name}` : `المرحلة ${i} - ${aiProfile.name}`),
      hp: isFinalBoss ? 1800 : (isBoss ? Math.round(baseHp * (isEarly ? 1.35 : 1.55)) : baseHp),
      damage: isBoss ? +(damage * (isEarly ? 1.15 : 1.25)).toFixed(2) : damage,
      speed: isBoss ? +Math.min(speed * 1.08, 8.0).toFixed(2) : speed,
      aiDelay: isBoss ? +(aiDelay * (isEarly ? 0.85 : 0.75)).toFixed(2) : aiDelay,
      reward: isBoss ? Math.round(reward * 2.5) : reward,
      boss: isBoss,
      finalBoss: isFinalBoss,
      aiProfile: aiProfile,
      arenaTheme: arenaTheme
    });
  }

  return stages;
}


const STAGES = generateStages();

// ============ ثوابت اللعبة والفيزياء ============
const GAME_CONST = {
  ARENA_MIN_X: -5.2,
  ARENA_MAX_X: 5.2,
  ARENA_MIN_Z: -2.2,
  ARENA_MAX_Z: 2.2,

  // نصف قطر التصادم الفيزيائي لمنع تداخل الأجسام
  FIGHTER_RADIUS: 0.75,

  // مدة الجولة
  ROUND_TIME: 99,

  // الفيزياء
  GRAVITY: 26,
  JUMP_VELOCITY: 12.2,

  // الطاقة
  MAX_ENERGY: 100,
  ENERGY_REGEN: 3,
  ENERGY_ON_HIT: 12,
  ENERGY_ON_BLOCK: 5,
  ENERGY_ON_TAKE_HIT: 6,

  // الأضرار المتوازنة
  PUNCH_DAMAGE: 11,
  KICK_DAMAGE: 16,
  SPECIAL_DAMAGE: 30,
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

// ============ الحالة الافتراضية للاعب (شخصيتان مفتوحتان فقط في البداية) ============
const DEFAULT_SAVE = {
  gold: 500,
  owned: ['aws_legend', 'zill_dark'],
  adProgress: {},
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

console.log('✓ config.js تم تحميله:', Object.keys(FIGHTERS_DATA).length, 'مقاتل،', AI_ROSTER_20.length, 'خصم AI،', STAGES.length, 'مرحلة');
