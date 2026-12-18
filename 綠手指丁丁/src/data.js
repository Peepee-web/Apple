(function () {
  window.GF = window.GF || {};

  const SEASONS = {
    spring: { id: 'spring', name: '春季', short: '春', color: '#E88DA4', bg: '#FFF0F3' },
    summer: { id: 'summer', name: '夏季', short: '夏', color: '#E8A83E', bg: '#FFF8E6' },
    autumn: { id: 'autumn', name: '秋季', short: '秋', color: '#D6714B', bg: '#FFF1EB' },
    winter: { id: 'winter', name: '冬季', short: '冬', color: '#6E98BF', bg: '#EEF5FB' },
  };

  const RARITIES = {
    common: { id: 'common', name: '一般', color: '#6F9352', bg: '#EFF6E8', dropRate: 0.5 },
    rare: { id: 'rare', name: '稀有', color: '#4B82B8', bg: '#EAF2FA', dropRate: 0.2 },
    ultra: { id: 'ultra', name: '極稀有', color: '#C46C9E', bg: '#F9ECF4', dropRate: 0.2 },
  };

  const GRADE_MULTIPLIERS = {
    Perfect: 1.4,
    Good: 1.1,
    Bad: 0.75,
  };

  // Mystery seed probabilities (High-rare strictly lower than Rare)
  const MYSTERY_SEED_COST = 95;
  const MYSTERY_ODDS = {
    rare: 0.82,
    ultra: 0.18,
  };

  const PLANTS = [
    // === 一般種子 (可在種子攤販直接購買, 10~25s) ===
    { id: 'c_sunflower', name: '向日葵', season: 'summer', rarity: 'common', growSec: 12, seedPrice: 12, baseValue: 35, shape: 'sun', primary: '#F3B63A', secondary: '#704926', leaf: '#6A944C', desc: '義大利街角最常見的陽光微笑。' },
    { id: 'c_daisy', name: '雛菊', season: 'spring', rarity: 'common', growSec: 10, seedPrice: 10, baseValue: 28, shape: 'daisy', primary: '#FFFDF6', secondary: '#F2BF44', leaf: '#749B55', desc: '清新潔白，放在窗邊特別可愛。' },
    { id: 'c_tulip', name: '鬱金香', season: 'spring', rarity: 'common', growSec: 15, seedPrice: 16, baseValue: 42, shape: 'tulip', primary: '#E86B68', secondary: '#F4A261', leaf: '#668E51', desc: '飽滿柔和的花杯，春日人氣款。' },
    { id: 'c_lavender', name: '薰衣草', season: 'summer', rarity: 'common', growSec: 18, seedPrice: 18, baseValue: 48, shape: 'spike', primary: '#9575C7', secondary: '#B79EE0', leaf: '#73917A', desc: '微風吹過就能聞到淡淡香氣。' },
    { id: 'c_marigold', name: '金盞花', season: 'autumn', rarity: 'common', growSec: 16, seedPrice: 15, baseValue: 44, shape: 'pom', primary: '#EE8A31', secondary: '#F6BE4F', leaf: '#668E4E', desc: '暖橘色的圓潤花球，充滿元氣。' },
    { id: 'c_rose', name: '玫瑰', season: 'spring', rarity: 'common', growSec: 22, seedPrice: 24, baseValue: 62, shape: 'rose', primary: '#DC5B74', secondary: '#F59CAE', leaf: '#5C854A', desc: '層層疊疊的花瓣，告白與賀禮首選。' },
    { id: 'c_hydrangea', name: '繡球花', season: 'summer', rarity: 'common', growSec: 24, seedPrice: 26, baseValue: 68, shape: 'cluster', primary: '#7BA7D9', secondary: '#A9C8EB', leaf: '#648F55', desc: '像雲朵一樣聚成一大團的夢幻花朵。' },
    { id: 'c_carnation', name: '康乃馨', season: 'winter', rarity: 'common', growSec: 20, seedPrice: 20, baseValue: 55, shape: 'ruffle', primary: '#EA849F', secondary: '#F7C1D0', leaf: '#6F9370', desc: '溫暖又耐放，冬日裡的小確幸。' },

    // === 春季 稀有 (6種, 30~50s, 僅神秘種子) ===
    { id: 'sr_peony', name: '牡丹', season: 'spring', rarity: 'rare', growSec: 32, seedPrice: 0, baseValue: 130, shape: 'rose', primary: '#E8739B', secondary: '#FAD1DF', leaf: '#5B8449', desc: '層次繁複的花王，雍容又溫柔。' },
    { id: 'sr_wisteria', name: '紫藤', season: 'spring', rarity: 'rare', growSec: 36, seedPrice: 0, baseValue: 145, shape: 'droop', primary: '#A182D8', secondary: '#D5C3F2', leaf: '#698D54', desc: '如紫色瀑布垂墜的浪漫串花。' },
    { id: 'sr_lily_valley', name: '鈴蘭', season: 'spring', rarity: 'rare', growSec: 34, seedPrice: 0, baseValue: 138, shape: 'bell', primary: '#FFFDF7', secondary: '#E4EAD7', leaf: '#6A9454', desc: '小巧的白色鈴鐺，象徵幸福歸來。' },
    { id: 'sr_forget_me_not', name: '勿忘我', season: 'spring', rarity: 'rare', growSec: 30, seedPrice: 0, baseValue: 122, shape: 'cluster', primary: '#6BA7E5', secondary: '#F7D25C', leaf: '#6E9358', desc: '湛藍小花點綴金色花心，溫柔動人。' },
    { id: 'sr_lupine', name: '羽扇豆', season: 'spring', rarity: 'rare', growSec: 38, seedPrice: 0, baseValue: 152, shape: 'spike', primary: '#7B6FD4', secondary: '#B6A8F0', leaf: '#5F8C56', desc: '高挺多彩的花穗，宛如彩色燭台。' },
    { id: 'sr_delphinium', name: '飛燕草', season: 'spring', rarity: 'rare', growSec: 40, seedPrice: 0, baseValue: 158, shape: 'star', primary: '#5693D9', secondary: '#BBD8FA', leaf: '#618C5C', desc: '如燕子展翅般的藍紫色優雅花朵。' },

    // === 春季 極稀有 (3種, 1~3hr, 僅神秘種子) ===
    { id: 'su_blue_poppy', name: '喜馬拉雅藍罌粟', season: 'spring', rarity: 'ultra', growSec: 3600, seedPrice: 0, baseValue: 520, shape: 'poppy', primary: '#4BA4E3', secondary: '#F4C94E', leaf: '#5F8B6C', desc: '傳說中只在雲端山谷綻放的天藍奇花。' },
    { id: 'su_meconopsis', name: '西藏綠絨蒿', season: 'spring', rarity: 'ultra', growSec: 5400, seedPrice: 0, baseValue: 640, shape: 'poppy', primary: '#6E66D4', secondary: '#F6DC73', leaf: '#66876C', desc: '被譽為高原女神的珍稀絨毛花朵。' },
    { id: 'su_spring_orchid', name: '珍稀野生蘭花', season: 'spring', rarity: 'ultra', growSec: 7200, seedPrice: 0, baseValue: 780, shape: 'orchid', primary: '#D875B4', secondary: '#FCE076', leaf: '#4D7E52', desc: '散發柔和果香的夢幻野生春蘭。' },

    // === 夏季 稀有 (6種) ===
    { id: 'ur_bird_paradise', name: '鶴望蘭', season: 'summer', rarity: 'rare', growSec: 42, seedPrice: 0, baseValue: 162, shape: 'exotic', primary: '#F08833', secondary: '#4576B8', leaf: '#4B8252', desc: '像振翅飛翔的熱帶鳥兒一樣搶眼。' },
    { id: 'ur_protea', name: '帝王花', season: 'summer', rarity: 'rare', growSec: 44, seedPrice: 0, baseValue: 168, shape: 'crown', primary: '#E16E88', secondary: '#F7E0C2', leaf: '#688868', desc: '雄偉的南半球名花，氣場十足。' },
    { id: 'ur_epiphyllum', name: '曇花', season: 'summer', rarity: 'rare', growSec: 46, seedPrice: 0, baseValue: 175, shape: 'star', primary: '#FFFDF5', secondary: '#F2DC88', leaf: '#5C8B58', desc: '只在靜謐夜晚悄然盛開的雪白奇蹟。' },
    { id: 'ur_datura', name: '曼陀羅花', season: 'summer', rarity: 'rare', growSec: 40, seedPrice: 0, baseValue: 155, shape: 'bell', primary: '#EBDFF5', secondary: '#B68CD9', leaf: '#5F8456', desc: '神秘優雅的喇叭狀花冠。' },
    { id: 'ur_summer_eryngo', name: '藍刺頭', season: 'summer', rarity: 'rare', growSec: 36, seedPrice: 0, baseValue: 142, shape: 'thistle', primary: '#5688C7', secondary: '#A5C7EC', leaf: '#6D8A7B', desc: '夏季陽光下閃著金屬藍光芒的球刺花。' },
    { id: 'ur_jacaranda', name: '藍花楹', season: 'summer', rarity: 'rare', growSec: 45, seedPrice: 0, baseValue: 170, shape: 'droop', primary: '#837BE0', secondary: '#C4C0F7', leaf: '#6C9456', desc: '宛如把夏天晴空染成夢幻紫藍色。' },

    // === 夏季 極稀有 (3種) ===
    { id: 'uu_black_bat', name: '黑蝙蝠花', season: 'summer', rarity: 'ultra', growSec: 5400, seedPrice: 0, baseValue: 660, shape: 'bat', primary: '#3E2D45', secondary: '#8E628E', leaf: '#4D734E', desc: '擁有長長鬚絲與暗紫羽翼的罕見奇花。' },
    { id: 'uu_monkey_orchid', name: '猴臉蘭', season: 'summer', rarity: 'ultra', growSec: 7200, seedPrice: 0, baseValue: 790, shape: 'orchid', primary: '#9C5C84', secondary: '#F2C9A0', leaf: '#4D7D50', desc: '花心就像一隻頑皮微笑的小猴子。' },
    { id: 'uu_rafflesia', name: '大王花', season: 'summer', rarity: 'ultra', growSec: 10800, seedPrice: 0, baseValue: 960, shape: 'crown', primary: '#C44D4D', secondary: '#F2D0B8', leaf: '#5C7348', desc: '植物界的傳說巨星，在店裡經過改良沒有怪味！' },

    // === 秋季 稀有 (6種) ===
    { id: 'ar_gentian', name: '龍膽花', season: 'autumn', rarity: 'rare', growSec: 36, seedPrice: 0, baseValue: 145, shape: 'bell', primary: '#496CC7', secondary: '#A9C2F5', leaf: '#5E8557', desc: '深邃如寶石般的秋季藍色鐘形花。' },
    { id: 'ar_dusty_miller', name: '銀葉菊', season: 'autumn', rarity: 'rare', growSec: 32, seedPrice: 0, baseValue: 128, shape: 'daisy', primary: '#E8ECEE', secondary: '#F2C44D', leaf: '#9EB1AE', desc: '裹著銀白色細絨的優雅葉片與花朵。' },
    { id: 'ar_autumn_eryngo', name: '藍刺頭', season: 'autumn', rarity: 'rare', growSec: 38, seedPrice: 0, baseValue: 150, shape: 'thistle', primary: '#4D71AD', secondary: '#9BB3DB', leaf: '#6E857D', desc: '秋日變涼後色彩更深沉的珍稀藍刺頭。' },
    { id: 'ar_purple_oxalis', name: '紫葉酢漿草', season: 'autumn', rarity: 'rare', growSec: 34, seedPrice: 0, baseValue: 135, shape: 'clover', primary: '#EFA9C6', secondary: '#FFF5F8', leaf: '#6E3F73', desc: '如紫蝴蝶停駐般的夢幻葉片。' },
    { id: 'ar_leontopodium', name: '薄雪草', season: 'autumn', rarity: 'rare', growSec: 42, seedPrice: 0, baseValue: 162, shape: 'star', primary: '#F5F3EE', secondary: '#E8D58E', leaf: '#8FA38B', desc: '覆蓋著柔白星芒，靜靜訴說高山物語。' },
    { id: 'ar_edelweiss', name: '高山火絨草', season: 'autumn', rarity: 'rare', growSec: 45, seedPrice: 0, baseValue: 172, shape: 'star', primary: '#FFFDF2', secondary: '#DEC97A', leaf: '#7D9681', desc: '阿爾卑斯傳說中的堅韌白星之花。' },

    // === 秋季 極稀有 (3種) ===
    { id: 'au_autumn_orchid', name: '稀有秋季蘭花', season: 'autumn', rarity: 'ultra', growSec: 4500, seedPrice: 0, baseValue: 590, shape: 'orchid', primary: '#D98643', secondary: '#FFE29E', leaf: '#5C7C4E', desc: '染上夕陽琥珀色澤的秋韻名蘭。' },
    { id: 'au_alpine_daisy', name: '稀有高山菊', season: 'autumn', rarity: 'ultra', growSec: 6300, seedPrice: 0, baseValue: 720, shape: 'pom', primary: '#E079A8', secondary: '#FDE078', leaf: '#708E7A', desc: '在薄霧高山上緩慢凝聚而成的粉金菊花。' },
    { id: 'au_rare_bulb', name: '珍稀野生球根', season: 'autumn', rarity: 'ultra', growSec: 9000, seedPrice: 0, baseValue: 860, shape: 'tulip', primary: '#A84E7D', secondary: '#F2C166', leaf: '#557B58', desc: '經歷數季休眠才肯綻放的神秘球根花。' },

    // === 冬季 稀有 (6種) ===
    { id: 'wr_pieris', name: '馬醉木', season: 'winter', rarity: 'rare', growSec: 40, seedPrice: 0, baseValue: 158, shape: 'droop', primary: '#F7EFE8', secondary: '#F2B8C2', leaf: '#5A7D4C', desc: '成串珍珠小燈籠點綴著新嫩紅芽。' },
    { id: 'wr_crinum', name: '文殊蘭', season: 'winter', rarity: 'rare', growSec: 42, seedPrice: 0, baseValue: 164, shape: 'star', primary: '#FFFDF7', secondary: '#E8A5B8', leaf: '#588255', desc: '修長優雅的白色花瓣如雪絲般綻放。' },
    { id: 'wr_kanzakura', name: '寒櫻', season: 'winter', rarity: 'rare', growSec: 44, seedPrice: 0, baseValue: 168, shape: 'sakura', primary: '#F59BB3', secondary: '#FFE4EC', leaf: '#7D6A5B', desc: '在冷風裡搶先報春的粉嫩櫻花。' },
    { id: 'wr_mountain_cherry', name: '山櫻花', season: 'winter', rarity: 'rare', growSec: 46, seedPrice: 0, baseValue: 174, shape: 'sakura', primary: '#E8688C', secondary: '#FFD1DF', leaf: '#6E5A4E', desc: '色澤濃郁溫柔，為冬日帶來熱鬧氣息。' },
    { id: 'wr_early_cherry', name: '早櫻', season: 'winter', rarity: 'rare', growSec: 48, seedPrice: 0, baseValue: 180, shape: 'sakura', primary: '#F8BDD0', secondary: '#FFF2F6', leaf: '#826E60', desc: '輕柔飄落的粉白早櫻，像冬末的夢。' },
    { id: 'wr_pink_trumpet', name: '粉紅風鈴木', season: 'winter', rarity: 'rare', growSec: 50, seedPrice: 0, baseValue: 188, shape: 'cluster', primary: '#F28CB3', secondary: '#FCE29D', leaf: '#6A8354', desc: '如棉花糖般蓬鬆盛開的粉色花球。' },

    // === 冬季 極稀有 (3種) ===
    { id: 'wu_winter_orchid', name: '稀有冬季蘭花', season: 'winter', rarity: 'ultra', growSec: 5400, seedPrice: 0, baseValue: 670, shape: 'orchid', primary: '#7BA9DF', secondary: '#FFF5D6', leaf: '#507268', desc: '散發清透霜光與甜香的冬日珍蘭。' },
    { id: 'wu_snow_lotus', name: '珍稀高山雪蓮', season: 'winter', rarity: 'ultra', growSec: 7200, seedPrice: 0, baseValue: 820, shape: 'lotus', primary: '#F4F8FC', secondary: '#BBD6EC', leaf: '#6D8A82', desc: '宛如冰晶雕琢的聖潔高山奇花。' },
    { id: 'wu_hellebore', name: '珍稀野生鐵筷子', season: 'winter', rarity: 'ultra', growSec: 10800, seedPrice: 0, baseValue: 940, shape: 'rose', primary: '#7A4870', secondary: '#EED6A4', leaf: '#4B6B56', desc: '又稱聖誕玫瑰，在白雪裡綻放深邃光彩。' },
  ];

  // === 永久解鎖花盆目錄 ===
  const POTS = [
    { id: 'pot_classic', name: '經典陶土盆', price: 0, multiplier: 1.0, style: 'classic', color: '#D47B56', rim: '#C26743', accent: '#E8A582', desc: '溫暖樸實的手工陶盆，百搭耐看。' },
    { id: 'pot_cream', name: '奶油條紋盆', price: 140, multiplier: 1.15, style: 'stripe', color: '#F6EBD4', rim: '#E5D3B0', accent: '#E38B6E', desc: '義大利咖啡館常見的可愛條紋釉盆。' },
    { id: 'pot_sage', name: '鼠尾草圓盆', price: 240, multiplier: 1.25, style: 'round', color: '#9BB08A', rim: '#829A70', accent: '#DCE6CF', desc: '圓潤飽滿的霧面綠釉，襯托粉嫩花色。' },
    { id: 'pot_cobalt', name: '托斯卡尼藍瓷', price: 380, multiplier: 1.38, style: 'mosaic', color: '#5D87B8', rim: '#456B9A', accent: '#F2DC88', desc: '手繪幾何花紋，散發地中海陽光氣息。' },
    { id: 'pot_cat', name: '打盹小貓盆', price: 560, multiplier: 1.5, style: 'cat', color: '#F4DEC6', rim: '#E3C39E', accent: '#C67B5A', desc: '附帶可愛貓耳朵的手作限定陶盆。' },
    { id: 'pot_gold', name: '晨曦金邊花器', price: 880, multiplier: 1.72, style: 'gold', color: '#F2E7D2', rim: '#D9AE57', accent: '#DFB65B', desc: '製陶師得意之作，為稀有花朵增添光華。' },
    { id: 'pot_royal', name: '星夜琉璃聖杯', price: 1350, multiplier: 2.0, style: 'royal', color: '#45507D', rim: '#E8C56B', accent: '#9AD4F5', desc: '融合夜空與金箔的藝術花盆，身價翻倍！' },
  ];

  // === 花店裝飾品商店 ===
  const DECORATIONS = [
    { id: 'dec_bunting', name: '暖色三角旗', price: 90, bonus: 0.03, desc: '懸掛在花店上方，氣氛立刻更歡樂！', icon: 'bunting' },
    { id: 'dec_lantern', name: '街角小吊燈', price: 160, bonus: 0.05, desc: '微黃光暈照亮櫃台上的每盆小花。', icon: 'lantern' },
    { id: 'dec_cat_cushion', name: '店貓軟墊', price: 250, bonus: 0.06, desc: '毛茸茸的小貓會偶爾跑來陪客人！', icon: 'cat' },
    { id: 'dec_herb_rack', name: '香草壁掛架', price: 340, bonus: 0.07, desc: '晾著迷迭香與乾花，整間店香噴噴。', icon: 'herbs' },
    { id: 'dec_music_box', name: '復古留聲機', price: 480, bonus: 0.08, desc: '讓義大利街角旋律更具質感。', icon: 'vinyl' },
    { id: 'dec_gold_sign', name: '手工金邊招牌', price: 680, bonus: 0.1, desc: '吸引更多出手大方的熟客上門！', icon: 'sign' },
  ];

  const PLANT_MAP = {};
  PLANTS.forEach((p) => (PLANT_MAP[p.id] = p));

  const POT_MAP = {};
  POTS.forEach((p) => (POT_MAP[p.id] = p));

  const DECORATION_MAP = {};
  DECORATIONS.forEach((d) => (DECORATION_MAP[d.id] = d));

  function getSpeedUpCost(remainingSec) {
    if (remainingSec <= 0) return 0;
    if (remainingSec <= 60) return Math.max(5, Math.ceil(remainingSec / 4));
    // Ultra-rare 1-3hr plants
    return Math.min(240, Math.max(20, Math.ceil(remainingSec / 45)));
  }

  function calculatePrice({ plantId, potId, soilGrade, trimGrade }) {
    const plant = PLANT_MAP[plantId];
    const pot = POT_MAP[potId];
    if (!plant || !pot) return 0;
    const soilMult = GRADE_MULTIPLIERS[soilGrade] || 1;
    const trimMult = GRADE_MULTIPLIERS[trimGrade] || 1;
    return Math.max(1, Math.round(plant.baseValue * pot.multiplier * soilMult * trimMult));
  }

  function getCurrentSeason() {
    const month = new Date().getMonth() + 1;
    if (month >= 3 && month <= 5) return 'spring';
    if (month >= 6 && month <= 8) return 'summer';
    if (month >= 9 && month <= 11) return 'autumn';
    return 'winter';
  }

  window.GF.Data = {
    SEASONS,
    RARITIES,
    GRADE_MULTIPLIERS,
    MYSTERY_SEED_COST,
    MYSTERY_ODDS,
    PLANTS,
    PLANT_MAP,
    POTS,
    POT_MAP,
    DECORATIONS,
    DECORATION_MAP,
    getSpeedUpCost,
    calculatePrice,
    getCurrentSeason,
  };
})();
