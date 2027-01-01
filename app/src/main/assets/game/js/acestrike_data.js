/* AceStrike 3D — 23 Weapons (7 Pistols), 7 Knives, 4 CS2 Grenades, Rich Skins, Cases, Maps & Vector Art */
window.AceStrikeData = (function () {
  const RARITIES = {
    common: { id: 'common', label: 'Обычный', color: '#38BDF8', glow: 'rgba(56,189,248,0.45)' },
    rare: { id: 'rare', label: 'Редкий', color: '#A855F7', glow: 'rgba(168,85,247,0.55)' },
    epic: { id: 'epic', label: 'Эпический', color: '#F59E0B', glow: 'rgba(245,158,11,0.58)' },
    legendary: { id: 'legendary', label: 'Легендарный', color: '#EF4444', glow: 'rgba(239,68,68,0.65)' },
    mythic: { id: 'mythic', label: 'Мифический', color: '#E879F9', glow: 'rgba(232,121,249,0.72)' }
  };

  /* ==================== 23 WEAPONS (7 PISTOLS + 16 PRIMARIES, ALL BUYABLE IN-MATCH) ==================== */
  const WEAPONS = [
    // --- 7 ПИСТОЛЕТОВ (SECONDARY) ---
    {
      id: 'glock', name: 'Glock-18', slot: 'secondary', category: 'pistols', type: 'pistol', sound: 'pistol',
      damage: 20, rpm: 440, accuracy: 78, range: 54, magSize: 20, reserve: 80,
      reloadTime: 1.25, spread: 0.02, adsSpread: 0.008, recoil: 0.014, adsFov: 46,
      matchCost: 0, costCoins: 0, costGems: 0, rarity: 'common', defaultSkin: 'default_classic',
      desc: 'Надёжный стартовый пистолет с ёмким магазином на 20 патронов.'
    },
    {
      id: 'usps', name: 'USP-S', slot: 'secondary', category: 'pistols', type: 'pistol', sound: 'silenced',
      damage: 26, rpm: 370, accuracy: 92, range: 64, magSize: 12, reserve: 48,
      reloadTime: 1.32, spread: 0.011, adsSpread: 0.003, recoil: 0.012, adsFov: 44,
      matchCost: 200, costCoins: 0, costGems: 0, rarity: 'common', defaultSkin: 'default_classic',
      desc: 'Бесшумный тактический пистолет спецназа с глушителем и высокой точностью в голову.'
    },
    {
      id: 'deagle', name: 'Deagle', slot: 'secondary', category: 'pistols', type: 'pistol', sound: 'pistol',
      damage: 58, rpm: 240, accuracy: 86, range: 70, magSize: 7, reserve: 35,
      reloadTime: 1.45, spread: 0.018, adsSpread: 0.004, recoil: 0.045, adsFov: 44,
      matchCost: 700, costCoins: 0, costGems: 0, rarity: 'rare', defaultSkin: 'default_classic',
      desc: 'Крупнокалиберный хром-пистолет, пробивающий броню с двух попаданий.'
    },
    {
      id: 'p250', name: 'P250', slot: 'secondary', category: 'pistols', type: 'pistol', sound: 'pistol',
      damage: 28, rpm: 400, accuracy: 82, range: 58, magSize: 13, reserve: 52,
      reloadTime: 1.28, spread: 0.016, adsSpread: 0.006, recoil: 0.018, adsFov: 45,
      matchCost: 300, costCoins: 0, costGems: 0, rarity: 'common', defaultSkin: 'default_classic',
      desc: 'Компактный пистолет с быстрой перезарядкой и отличной бронепробиваемостью.'
    },
    {
      id: 'fiveseven', name: 'Five-SeveN', slot: 'secondary', category: 'pistols', type: 'pistol', sound: 'pistol',
      damage: 31, rpm: 420, accuracy: 85, range: 62, magSize: 20, reserve: 80,
      reloadTime: 1.35, spread: 0.015, adsSpread: 0.005, recoil: 0.017, adsFov: 45,
      matchCost: 500, costCoins: 0, costGems: 0, rarity: 'rare', defaultSkin: 'default_classic',
      desc: 'Штурмовой пистолет на 20 патронов с повышенным уроном по бронежилетам.'
    },
    {
      id: 'tec9', name: 'Tec-9', slot: 'secondary', category: 'pistols', type: 'pistol', sound: 'pistol',
      damage: 24, rpm: 620, accuracy: 72, range: 52, magSize: 24, reserve: 96,
      reloadTime: 1.48, spread: 0.024, adsSpread: 0.011, recoil: 0.022, adsFov: 46,
      matchCost: 500, costCoins: 0, costGems: 0, rarity: 'rare', defaultSkin: 'default_classic',
      desc: 'Скорострельный автоматический пистолет с перфорированным кожухом ствола.'
    },
    {
      id: 'revolver', name: 'Revolver', slot: 'secondary', category: 'pistols', type: 'pistol', sound: 'sniper',
      damage: 82, rpm: 145, accuracy: 91, range: 78, magSize: 6, reserve: 24,
      reloadTime: 1.75, spread: 0.014, adsSpread: 0.002, recoil: 0.062, adsFov: 42,
      matchCost: 800, costCoins: 0, costGems: 0, rarity: 'epic', defaultSkin: 'default_classic',
      desc: 'Тяжёлый 6-зарядный револьвер R8 с сокрушительной убойной силой.'
    },

    // --- ВИНТОВКИ И СНАЙПЕРКИ (PRIMARY) ---
    {
      id: 'm4a1', name: 'M4A1', slot: 'primary', category: 'rifles', type: 'rifle', sound: 'rifle',
      damage: 28, rpm: 660, accuracy: 84, range: 82, magSize: 30, reserve: 90,
      reloadTime: 1.72, spread: 0.016, adsSpread: 0.005, recoil: 0.022, adsFov: 38,
      matchCost: 3100, costCoins: 0, costGems: 0, rarity: 'common', defaultSkin: 'default_classic',
      desc: 'Универсальная штурмовая винтовка спецназа с отличным контролем отдачи.'
    },
    {
      id: 'ak47', name: 'AK-47', slot: 'primary', category: 'rifles', type: 'rifle', sound: 'rifle',
      damage: 36, rpm: 575, accuracy: 76, range: 86, magSize: 30, reserve: 90,
      reloadTime: 1.88, spread: 0.021, adsSpread: 0.007, recoil: 0.032, adsFov: 38,
      matchCost: 2700, costCoins: 0, costGems: 0, rarity: 'rare', defaultSkin: 'default_classic',
      desc: 'Легендарный автомат с высоким уроном в голову и мощной пробивной силой.'
    },
    {
      id: 'm4a1s', name: 'M4A1-S', slot: 'primary', category: 'rifles', type: 'rifle', sound: 'silenced',
      damage: 31, rpm: 635, accuracy: 93, range: 88, magSize: 25, reserve: 75,
      reloadTime: 1.6, spread: 0.011, adsSpread: 0.003, recoil: 0.015, adsFov: 36,
      matchCost: 2900, costCoins: 0, costGems: 0, rarity: 'epic', defaultSkin: 'default_classic',
      desc: 'Бесшумный карабин с глушителем и лазерной кучностью на средней дистанции.'
    },
    {
      id: 'm4a4', name: 'M4A4', slot: 'primary', category: 'rifles', type: 'rifle', sound: 'rifle',
      damage: 30, rpm: 690, accuracy: 87, range: 84, magSize: 30, reserve: 90,
      reloadTime: 1.68, spread: 0.014, adsSpread: 0.004, recoil: 0.020, adsFov: 37,
      matchCost: 3100, costCoins: 0, costGems: 0, rarity: 'rare', defaultSkin: 'default_classic',
      desc: 'Скорострельная винтовка с тактической планкой и мгновенным откликом.'
    },
    {
      id: 'aug', name: 'AUG', slot: 'primary', category: 'rifles', type: 'rifle', sound: 'rifle',
      damage: 32, rpm: 640, accuracy: 91, range: 90, magSize: 30, reserve: 90,
      reloadTime: 1.85, spread: 0.015, adsSpread: 0.003, recoil: 0.019, adsFov: 30,
      matchCost: 3300, costCoins: 0, costGems: 0, rarity: 'rare', defaultSkin: 'default_classic',
      desc: 'Штурмовая булл-пап винтовка со встроенным тактическим оптическим прицелом.'
    },
    {
      id: 'famas', name: 'FAMAS', slot: 'primary', category: 'rifles', type: 'rifle', sound: 'rifle',
      damage: 25, rpm: 790, accuracy: 80, range: 74, magSize: 25, reserve: 75,
      reloadTime: 1.65, spread: 0.018, adsSpread: 0.006, recoil: 0.019, adsFov: 39,
      matchCost: 2050, costCoins: 0, costGems: 0, rarity: 'common', defaultSkin: 'default_classic',
      desc: 'Компактная винтовка булл-пап с ураганным темпом стрельбы.'
    },
    {
      id: 'sg553', name: 'SG-553', slot: 'primary', category: 'rifles', type: 'rifle', sound: 'rifle',
      damage: 35, rpm: 610, accuracy: 89, range: 91, magSize: 30, reserve: 90,
      reloadTime: 1.82, spread: 0.016, adsSpread: 0.003, recoil: 0.024, adsFov: 29,
      matchCost: 3300, costCoins: 0, costGems: 0, rarity: 'epic', defaultSkin: 'default_classic',
      desc: 'Штурмовая винтовка с оптикой и 100% пробитием тактической брони.'
    },
    {
      id: 'scar20', name: 'SCAR-20', slot: 'primary', category: 'snipers', type: 'sniper', sound: 'sniper',
      damage: 66, rpm: 230, accuracy: 95, range: 97, magSize: 20, reserve: 60,
      reloadTime: 2.15, spread: 0.025, adsSpread: 0.002, recoil: 0.042, adsFov: 22,
      matchCost: 5000, costCoins: 0, costGems: 0, rarity: 'epic', defaultSkin: 'default_classic',
      desc: 'Полуавтоматическая марксманская винтовка — быстрая серия точных выстрелов.'
    },
    {
      id: 'awp', name: 'AWP', slot: 'primary', category: 'snipers', type: 'sniper', sound: 'sniper',
      damage: 112, rpm: 56, accuracy: 99, range: 100, magSize: 10, reserve: 30,
      reloadTime: 2.35, spread: 0.035, adsSpread: 0.001, recoil: 0.08, adsFov: 18,
      matchCost: 4750, costCoins: 0, costGems: 0, rarity: 'legendary', defaultSkin: 'default_classic',
      desc: 'Королева снайперских винтовок — один выстрел решает исход дуэли.'
    },

    // --- ПП, ПУЛЕМЁТ, ДРОБОВИК И ГРАНАТОМЁТЫ (PRIMARY) ---
    {
      id: 'ump45', name: 'UMP-45', slot: 'primary', category: 'smg', type: 'smg', sound: 'rifle',
      damage: 24, rpm: 680, accuracy: 78, range: 60, magSize: 25, reserve: 100,
      reloadTime: 1.55, spread: 0.020, adsSpread: 0.008, recoil: 0.016, adsFov: 42,
      matchCost: 1200, costCoins: 0, costGems: 0, rarity: 'common', defaultSkin: 'default_classic',
      desc: 'Компактный пистолет-пулемёт крупного калибра .45 для быстрых прорывов.'
    },
    {
      id: 'mp5', name: 'MP5', slot: 'primary', category: 'smg', type: 'smg', sound: 'silenced',
      damage: 22, rpm: 760, accuracy: 82, range: 62, magSize: 30, reserve: 120,
      reloadTime: 1.52, spread: 0.017, adsSpread: 0.007, recoil: 0.014, adsFov: 41,
      matchCost: 1500, costCoins: 0, costGems: 0, rarity: 'common', defaultSkin: 'default_classic',
      desc: 'Классический ПП спецподразделений с мягкой отдачей и высокой мобильностью.'
    },
    {
      id: 'p90', name: 'P90', slot: 'primary', category: 'smg', type: 'smg', sound: 'rifle',
      damage: 21, rpm: 890, accuracy: 74, range: 58, magSize: 50, reserve: 150,
      reloadTime: 1.85, spread: 0.023, adsSpread: 0.01, recoil: 0.015, adsFov: 42,
      matchCost: 2350, costCoins: 0, costGems: 0, rarity: 'rare', defaultSkin: 'default_classic',
      desc: 'Футуристичный ПП с магазином на 50 патронов — король штурма вблизи.'
    },
    {
      id: 'm249', name: 'M249', slot: 'primary', category: 'heavy', type: 'lmg', sound: 'rifle',
      damage: 27, rpm: 750, accuracy: 70, range: 78, magSize: 100, reserve: 200,
      reloadTime: 2.75, spread: 0.028, adsSpread: 0.012, recoil: 0.025, adsFov: 40,
      matchCost: 5200, costCoins: 0, costGems: 0, rarity: 'epic', defaultSkin: 'default_classic',
      desc: 'Тяжёлый ручной пулемёт с коробом на 100 патронов для шквального подавления.'
    },
    {
      id: 'xm1014', name: 'XM1014', slot: 'primary', category: 'heavy', type: 'shotgun', sound: 'shotgun',
      damage: 18, pellets: 7, rpm: 190, accuracy: 62, range: 44, magSize: 7, reserve: 35,
      reloadTime: 1.95, spread: 0.068, adsSpread: 0.048, recoil: 0.055, adsFov: 46,
      matchCost: 2000, costCoins: 0, costGems: 0, rarity: 'rare', defaultSkin: 'default_classic',
      desc: 'Тактический полуавтоматический дробовик — 7 картечин сносят врага в упор.'
    },
    {
      id: 'rpg7', name: 'RPG-7', slot: 'primary', category: 'heavy', type: 'launcher', projectile: 'rocket', sound: 'launcher',
      damage: 135, splashRadius: 7.5, rpm: 36, accuracy: 88, range: 95, magSize: 1, reserve: 6,
      reloadTime: 2.45, spread: 0.01, adsSpread: 0.004, recoil: 0.095, adsFov: 40,
      matchCost: 5600, costCoins: 0, costGems: 0, rarity: 'legendary', defaultSkin: 'default_classic',
      desc: 'Реактивный гранатомёт — запускает 3D-ракету с мощнейшим взрывом по площади!'
    },
    {
      id: 'glauncher', name: 'Grenade Launcher', slot: 'primary', category: 'heavy', type: 'launcher', projectile: 'gl', sound: 'launcher',
      damage: 112, splashRadius: 6.4, rpm: 82, accuracy: 82, range: 80, magSize: 6, reserve: 18,
      reloadTime: 2.35, spread: 0.016, adsSpread: 0.008, recoil: 0.065, adsFov: 42,
      matchCost: 5200, costCoins: 0, costGems: 0, rarity: 'legendary', defaultSkin: 'default_classic',
      desc: '6-зарядный револьверный гранатомёт — накрывает укрытия серией гранат!'
    }
  ];

  /* ==================== AUTHENTIC CLASSIC FACTORY PALETTE PER WEAPON ==================== */
  const WEAPON_CLASSIC_PALETTES = {
    glock:     { body: '#272B33', trim: '#171A21', accent: '#6B7280' },
    usps:      { body: '#232830', trim: '#14171D', accent: '#64748B' },
    deagle:    { body: '#64748B', trim: '#272B33', accent: '#CBD5E1' },
    p250:      { body: '#2B303A', trim: '#1B1F27', accent: '#6B7280' },
    fiveseven: { body: '#2A2F38', trim: '#191D24', accent: '#64748B' },
    tec9:      { body: '#374151', trim: '#1F2937', accent: '#9CA3AF' },
    revolver:  { body: '#71717A', trim: '#3B281B', accent: '#D4D4D8' },
    m4a1:      { body: '#252A32', trim: '#181C22', accent: '#64748B' },
    ak47:      { body: '#26282B', trim: '#7C431D', accent: '#9A6338' },
    m4a1s:     { body: '#21262E', trim: '#151920', accent: '#64748B' },
    m4a4:      { body: '#2A303A', trim: '#1C2028', accent: '#71717A' },
    aug:       { body: '#3E4C3A', trim: '#232B21', accent: '#6B7B65' },
    famas:     { body: '#262B32', trim: '#181C21', accent: '#64748B' },
    sg553:     { body: '#2B313B', trim: '#1D2229', accent: '#64748B' },
    scar20:    { body: '#8C7A5B', trim: '#4F4432', accent: '#B8A582' },
    awp:       { body: '#374838', trim: '#1E251F', accent: '#6B7F6C' },
    ump45:     { body: '#282C34', trim: '#181B20', accent: '#64748B' },
    mp5:       { body: '#252A33', trim: '#151920', accent: '#6B7280' },
    p90:       { body: '#2C313A', trim: '#1B1F26', accent: '#64748B' },
    m249:      { body: '#2B3038', trim: '#3D4C34', accent: '#71717A' },
    xm1014:    { body: '#282D35', trim: '#1A1E24', accent: '#64748B' },
    rpg7:      { body: '#3F444B', trim: '#854A24', accent: '#6B7280' },
    glauncher: { body: '#282C34', trim: '#1A1D23', accent: '#64748B' }
  };

  /* ==================== CLASSIC + 14 CASE-ONLY WEAPON SKINS ==================== */
  const WEAPON_SKINS = [
    { id: 'default_classic', name: 'Классика (Завод)', rarity: 'common', isClassic: true, body: '#2B303A', trim: '#4B5563', accent: '#94A3B8', neon: false, rainbow: false, costCoins: 0, costGems: 0 },
    { id: 'tactical_dark', name: 'Тактик Графит', rarity: 'common', body: '#1E293B', trim: '#475569', accent: '#94A3B8', neon: false, rainbow: false, costCoins: 0, costGems: 0 },
    { id: 'classic_wood', name: 'Классика Орех', rarity: 'common', body: '#27272A', trim: '#9A4E24', accent: '#D97706', neon: false, rainbow: false, costCoins: 900, costGems: 0 },
    { id: 'olive_specops', name: 'Олива Спецназ', rarity: 'common', body: '#364935', trim: '#1F2A1E', accent: '#8A9A5B', neon: false, rainbow: false, costCoins: 1100, costGems: 0 },
    { id: 'desert_tan', name: 'Пустынный Песок', rarity: 'common', body: '#9C825C', trim: '#5B4932', accent: '#EAB308', neon: false, rainbow: false, costCoins: 1200, costGems: 0 },
    { id: 'chrome_steel', name: 'Хром Тактик', rarity: 'common', body: '#475569', trim: '#CBD5E1', accent: '#F8FAFC', neon: false, rainbow: false, costCoins: 1300, costGems: 0 },
    { id: 'cobalt_strike', name: 'Кобальт Удар', rarity: 'rare', body: '#232B36', trim: '#33465C', accent: '#5D7F9E', neon: false, rainbow: false, costCoins: 1700, costGems: 0 },
    { id: 'cyber_blue', name: 'Неон Шторм', rarity: 'rare', body: '#26313E', trim: '#33465C', accent: '#5D7F9E', neon: false, rainbow: false, costCoins: 1900, costGems: 0 },
    { id: 'blaze_orange', name: 'Азимов Пламя', rarity: 'rare', body: '#18181B', trim: '#EA580C', accent: '#FB923C', neon: false, rainbow: false, costCoins: 2300, costGems: 0 },
    { id: 'arctic_frost', name: 'Арктика Лёд', rarity: 'rare', body: '#D8DEDD', trim: '#3D5A6B', accent: '#7FA8B8', neon: false, rainbow: false, costCoins: 2600, costGems: 0 },
    { id: 'crimson_fury', name: 'Алая Ярость', rarity: 'epic', body: '#241B18', trim: '#6E2A24', accent: '#B8523A', neon: false, rainbow: false, costCoins: 2900, costGems: 22 },
    { id: 'night_smoke', name: 'Ночной Дым', rarity: 'epic', body: '#17181A', trim: '#0F1013', accent: '#4A4F57', neon: false, rainbow: false, costCoins: 3400, costGems: 28 },
    { id: 'gold_dragon', name: 'Золотой Охотник', rarity: 'legendary', body: '#6E5636', trim: '#8A6D3B', accent: '#C9A45C', neon: false, rainbow: false, costCoins: 4800, costGems: 38 },
    { id: 'emerald_venom', name: 'Яд Гадюки', rarity: 'epic', body: '#2E3325', trim: '#1E2318', accent: '#6B7250', neon: false, rainbow: false, costCoins: 3500, costGems: 30 },
    { id: 'hyper_plasma', name: 'Гипер Плазма', rarity: 'mythic', body: '#232A33', trim: '#33465C', accent: '#8A93A0', neon: false, rainbow: false, costCoins: 0, costGems: 85 },
    { id: 'urban_camo', name: 'Городской Камуфляж', rarity: 'epic', body: '#5A5E63', trim: '#23262A', accent: '#8A8F96', neon: false, rainbow: false, costCoins: 3200, costGems: 24 },
    { id: 'forest_hunter', name: 'Лесной Охотник', rarity: 'rare', body: '#4A5238', trim: '#2E3325', accent: '#8A7A52', neon: false, rainbow: false, costCoins: 1800, costGems: 0 },
    { id: 'vintage_brass', name: 'Старая Латунь', rarity: 'legendary', body: '#8A6D3B', trim: '#5C4A28', accent: '#C9A45C', neon: false, rainbow: false, costCoins: 6500, costGems: 52 },
    { id: 'awp_dragon_lore', name: 'Dragon Lore', rarity: 'mythic', body: '#A67C2E', trim: '#5C4A28', accent: '#E8C86A', neon: false, rainbow: false, costCoins: 0, costGems: 150 }
  ];

  /* ==================== 7 KINDS OF KNIVES (MATCHING SCREENSHOTS 1 & 2) ==================== */
  const KNIVES = [
    {
      id: 'knf_kitchen', name: 'Кухонный', animType: 'kitchen',
      animLabel: 'Анимация: обычные удары', damage: 64, range: 3.3, speed: 0.42,
      rarity: 'common', defaultFinish: 'steel_classic', costCoins: 0, costGems: 0,
      desc: 'Классический стальной клинок с резкими диагональными ударами.'
    },
    {
      id: 'knf_flip', name: 'Флип', animType: 'flip',
      animLabel: 'Анимация: флип и вращение', damage: 72, range: 3.4, speed: 0.40,
      rarity: 'rare', defaultFinish: 'violet_crystal', costCoins: 2900, costGems: 24,
      desc: 'Складной тактический нож с эффектным выкидным флипом и вращением.'
    },
    {
      id: 'knf_kukri', name: 'Кукри', animType: 'kukri',
      animLabel: 'Анимация: рубящие удары', damage: 82, range: 3.6, speed: 0.48,
      rarity: 'epic', defaultFinish: 'gold_tiger', costCoins: 3600, costGems: 32,
      desc: 'Массивный изогнутый клинок для мощных рубящих ударов сверху.'
    },
    {
      id: 'knf_kunai', name: 'Кунай', animType: 'kunai',
      animLabel: 'Анимация: бросок и вращение', damage: 76, range: 3.5, speed: 0.38,
      rarity: 'epic', defaultFinish: 'azure_pulse', costCoins: 4200, costGems: 38,
      desc: 'Стремительный кинжал ниндзя с кольцом для мгновенных вращений и выпадов. Осмотр на F: два подброса с сальто и ловлей (5,5 сек).'
    },
    {
      id: 'knf_karambit', name: 'Керамбит', animType: 'karambit',
      animLabel: 'Анимация: хват и вращение', damage: 80, range: 3.45, speed: 0.39,
      rarity: 'legendary', defaultFinish: 'crimson_fade', costCoins: 4900, costGems: 48,
      desc: 'Изогнутый коготь с кольцом под указательный палец и фирменным вращением. Осмотр на F: три оборота вокруг пальца (6 сек).'
    },
    {
      id: 'knf_butterfly', name: 'Бабочка', animType: 'butterfly',
      animLabel: 'Анимация: вращение и трюки', damage: 84, range: 3.5, speed: 0.37,
      rarity: 'legendary', defaultFinish: 'ice_crystal', costCoins: 5600, costGems: 55,
      desc: 'Балисонг с двумя рукоятями — непрерывные трюки и кристальное лезвие. Осмотр на F: веер, подбросы и ножницы (6,5 сек).'
    },
    {
      id: 'knf_mantis', name: 'Мантис', animType: 'mantis',
      animLabel: 'Анимация: быстрые движения', damage: 88, range: 3.6, speed: 0.34,
      rarity: 'mythic', defaultFinish: 'neon_plasma', costCoins: 0, costGems: 80,
      desc: 'Футуристический раздвоенный кибер-балисонг с молниеносными выпадами.'
    },
    {
      id: 'knf_m9', name: 'M9 Байонет', animType: 'm9',
      animLabel: 'Анимация: штыковой хват', damage: 80, range: 3.45, speed: 0.41,
      rarity: 'mythic', defaultFinish: 'blue_gem', costCoins: 0, costGems: 120,
      desc: 'Штык-нож M9 с пилой на обухе, гардой с крюком и глубоким синим клинком Blue Gem. В Мастерской — осмотр от первого лица (5 сек).'
    }
  ];

  /* ==================== 10 KNIFE SKINS / FINISHES ==================== */
  const KNIFE_FINISHES = [
    { id: 'steel_classic', name: 'Тактическая Сталь', rarity: 'common', blade: '#94A3B8', blade2: '#E2E8F0', handle: '#1E293B', edge: '#F8FAFC', neon: false, rainbow: false, costCoins: 0, costGems: 0 },
    { id: 'ice_crystal', name: 'Ледяной Кристалл', rarity: 'epic', blade: '#7FA8B8', blade2: '#C7D2D8', handle: '#232E3A', edge: '#E8EEF0', neon: false, rainbow: false, costCoins: 2400, costGems: 20 },
    { id: 'violet_crystal', name: 'Кибер Фиолет', rarity: 'epic', blade: '#5B4F73', blade2: '#3A3348', handle: '#23202C', edge: '#9A8FB5', neon: false, rainbow: false, costCoins: 2600, costGems: 22 },
    { id: 'crimson_fade', name: 'Багровый Градиент', rarity: 'legendary', blade: '#7A2E22', blade2: '#B8523A', handle: '#17181A', edge: '#D9A08A', neon: false, rainbow: false, costCoins: 3400, costGems: 30 },
    { id: 'gold_tiger', name: 'Золотой Тигр', rarity: 'epic', blade: '#8A6D3B', blade2: '#C9A45C', handle: '#2B2118', edge: '#E8CF8A', neon: false, rainbow: false, costCoins: 3200, costGems: 28 },
    { id: 'azure_pulse', name: 'Лазурный Импульс', rarity: 'rare', blade: '#35586B', blade2: '#5D7F9E', handle: '#17181A', edge: '#D8DEDD', neon: false, rainbow: false, costCoins: 2100, costGems: 18 },
    { id: 'neon_plasma', name: 'Неон Плазма', rarity: 'legendary', blade: '#3A3348', blade2: '#5D7F9E', handle: '#141519', edge: '#C7CCD1', neon: false, rainbow: false, costCoins: 3900, costGems: 36 },
    { id: 'emerald_jade', name: 'Изумрудный Нефрит', rarity: 'epic', blade: '#6B7250', blade2: '#4A5238', handle: '#1E2318', edge: '#A8B86B', neon: false, rainbow: false, costCoins: 2900, costGems: 25 },
    { id: 'blood_ruby', name: 'Кровавый Рубин', rarity: 'legendary', blade: '#6E2A24', blade2: '#4A1E18', handle: '#17181A', edge: '#B8523A', neon: false, rainbow: false, costCoins: 4200, costGems: 40 },
    { id: 'hyper_prism', name: 'Гипер Призма', rarity: 'mythic', blade: '#312E81', blade2: '#22D3EE', handle: '#090D16', edge: '#00F5FF', neon: false, rainbow: false, costCoins: 0, costGems: 75 },
    { id: 'damascus_old', name: 'Дамасская Сталь', rarity: 'legendary', blade: '#9AA3AD', blade2: '#5D6670', handle: '#2B2118', edge: '#C7CCD1', neon: false, rainbow: false, costCoins: 7200, costGems: 58 },
    { id: 'midnight_obsidian', name: 'Полночный Обсидиан', rarity: 'epic', blade: '#23252B', blade2: '#141519', handle: '#0B0C0E', edge: '#4A4F57', neon: false, rainbow: false, costCoins: 3400, costGems: 26 },
    { id: 'blue_gem', name: 'Синий Гем', rarity: 'mythic', blade: '#1E40AF', blade2: '#3B82F6', handle: '#14181F', edge: '#BFDBFE', neon: false, rainbow: false, costCoins: 0, costGems: 90 }
  ];

  /* ==================== 4 CS2-STYLE TACTICAL GRENADES ==================== */
  const GRENADES = [
    {
      id: 'he', name: 'Хаешка (HE)', short: 'HE',
      rarity: 'common', costRefill: 400, defaultStock: 2,
      damage: 120, radius: 7.6, fuse: 1.65,
      silhouette: 'Округлый тёмно-зелёный/серый корпус с яркой жёлтой полосой по центру и массивным запалом сверху.',
      grip: 'Плотный обхват всей ладонью снизу, большой палец прижимает рычаг, кольцо чеки к центру экрана.'
    },
    {
      id: 'flash', name: 'Флешка (Flash)', short: 'Флеш',
      rarity: 'common', costRefill: 350, defaultStock: 2,
      damage: 0, radius: 13.5, fuse: 1.35, blindSec: 4.2,
      silhouette: 'Компактный металлический цилиндр с синей полосой и круглыми отверстиями в корпусе.',
      grip: 'Узкий цилиндрический хват пальцами по центру, верхняя часть с кольцом и длинным рычагом открыта.'
    },
    {
      id: 'smoke', name: 'Дымовая (Smoke)', short: 'Дым',
      rarity: 'rare', costRefill: 400, defaultStock: 2,
      damage: 0, radius: 5.8, fuse: 1.45, durationSec: 10.5,
      silhouette: 'Высокий металлический цилиндр серого цвета с белой/серебристой маркировкой и плоской крышкой.',
      grip: 'Держится вертикально за середину корпуса, большой палец поверх указательного, кольцо чеки на игрока.'
    },
    {
      id: 'molotov', name: 'Молик (Molotov)', short: 'Молик',
      rarity: 'epic', costRefill: 500, defaultStock: 2,
      damage: 24, radius: 5.2, fuse: 2.2, durationSec: 8.0,
      silhouette: 'Зелёная стеклянная бутылка с потёртой этикеткой, жидкостью внутри и тряпичным фитилём в горлышке.',
      grip: 'Правая рука держит бутылку под наклоном; левая рука держит открытую зажигалку с пламенем у фитиля!'
    }
  ];

  /* ==================== 8 GRENADE SKINS ==================== */
  const GRENADE_SKINS = [
    {
      id: 'grd_cs2', name: 'Стандарт CS2', rarity: 'common',
      heBody: '#3B4A38', heBand: '#FACC15',
      flBody: '#94A3B8', flBand: '#2563EB',
      smBody: '#64748B', smBand: '#F1F5F9',
      molGlass: '#2F6E49', molLiquid: '#F59E0B', molFlame: '#FB923C', molLabel: '#D6C4A1',
      accent: '#94A3B8', neon: false, rainbow: false, costCoins: 0, costGems: 0
    },
    {
      id: 'grd_cyber', name: 'Кибер Импульс', rarity: 'rare',
      heBody: '#232B36', heBand: '#5D7F9E',
      flBody: '#33465C', flBand: '#7FA8B8',
      smBody: '#2E3238', smBand: '#A8B8BC',
      molGlass: '#33465C', molLiquid: '#5D7F9E', molFlame: '#B8523A', molLabel: '#232E3A',
      accent: '#5D7F9E', neon: false, rainbow: false, costCoins: 1600, costGems: 0
    },
    {
      id: 'grd_crimson', name: 'Алый Дракон', rarity: 'epic',
      heBody: '#241B18', heBand: '#B8523A',
      flBody: '#2E3238', flBand: '#8C3A2B',
      smBody: '#4A1E18', smBand: '#D9A08A',
      molGlass: '#6E2A24', molLiquid: '#A86B3B', molFlame: '#B8523A', molLabel: '#292524',
      accent: '#B8523A', neon: false, rainbow: false, costCoins: 2400, costGems: 18
    },
    {
      id: 'grd_toxic', name: 'Неон Токсик', rarity: 'epic',
      heBody: '#2E3325', heBand: '#6B7250',
      flBody: '#1E2318', flBand: '#8A9A5B',
      smBody: '#4A5238', smBand: '#A8B86B',
      molGlass: '#2E3325', molLiquid: '#6B7250', molFlame: '#B8523A', molLabel: '#D6C4A1',
      accent: '#6B7250', neon: false, rainbow: false, costCoins: 2600, costGems: 20
    },
    {
      id: 'grd_gold', name: 'Золотой Слиток', rarity: 'legendary',
      heBody: '#78350F', heBand: '#FEF08A',
      flBody: '#B45309', flBand: '#FDE047',
      smBody: '#92400E', smBand: '#FEF9C3',
      molGlass: '#92400E', molLiquid: '#FDE047', molFlame: '#FACC15', molLabel: '#451A03',
      accent: '#FACC15', neon: false, rainbow: false, costCoins: 3800, costGems: 32
    },
    {
      id: 'grd_frost', name: 'Ледяной Шторм', rarity: 'rare',
      heBody: '#CBD5E1', heBand: '#0EA5E9',
      flBody: '#E2E8F0', flBand: '#38BDF8',
      smBody: '#F1F5F9', smBand: '#0284C7',
      molGlass: '#7DD3FC', molLiquid: '#E0F2FE', molFlame: '#38BDF8', molLabel: '#1E3A8A',
      accent: '#7DD3FC', neon: false, rainbow: false, costCoins: 2100, costGems: 16
    },
    {
      id: 'grd_galaxy', name: 'Галактика Неон', rarity: 'legendary',
      heBody: '#23202C', heBand: '#5B4F73',
      flBody: '#141319', flBand: '#3A3348',
      smBody: '#2E3238', smBand: '#9A8FB5',
      molGlass: '#23202C', molLiquid: '#5B4F73', molFlame: '#B8523A', molLabel: '#141319',
      accent: '#5B4F73', neon: false, rainbow: false, costCoins: 4100, costGems: 38
    },
    {
      id: 'grd_prism', name: 'Гипер Призма', rarity: 'mythic',
      heBody: '#1E1B4B', heBand: '#00F5FF',
      flBody: '#312E81', flBand: '#E879F9',
      smBody: '#1E1B4B', smBand: '#38BDF8',
      molGlass: '#312E81', molLiquid: '#22D3EE', molFlame: '#F472B6', molLabel: '#0F172A',
      accent: '#00F5FF', neon: false, rainbow: false, costCoins: 0, costGems: 65
    },
    {
      id: 'grd_olive', name: 'Оливковый Стандарт', rarity: 'common',
      heBody: '#4A5238', heBand: '#8A7A52',
      flBody: '#5D6670', flBand: '#33465C',
      smBody: '#6B7250', smBand: '#D8DEDD',
      molGlass: '#4A5238', molLiquid: '#A86B3B', molFlame: '#B8523A', molLabel: '#D6C4A1',
      accent: '#8A7A52', neon: false, rainbow: false, costCoins: 1400, costGems: 0
    },
    {
      id: 'grd_brass', name: 'Латунный Корпус', rarity: 'legendary',
      heBody: '#8A6D3B', heBand: '#C9A45C',
      flBody: '#9AA3AD', flBand: '#5C4A28',
      smBody: '#5C4A28', smBand: '#D9C08A',
      molGlass: '#6E5636', molLiquid: '#A86B3B', molFlame: '#B8523A', molLabel: '#C9A45C',
      accent: '#C9A45C', neon: false, rainbow: false, costCoins: 5600, costGems: 45
    }
  ];

  const CHARACTER_SKINS = [
    {
      id: 'specops_blue', name: 'Спецназ Синий', rarity: 'common',
      suit: '#182235', armor: '#0F172A', accent: '#2563EB', visor: '#38BDF8', headType: 'helmet', neonVisor: false,
      costCoins: 0, costGems: 0
    },
    {
      id: 'desert_trooper', name: 'Пустынный Боец', rarity: 'common',
      suit: '#A68A64', armor: '#7F5539', accent: '#DDB892', visor: '#F59E0B', headType: 'helmet', neonVisor: false,
      costCoins: 1800, costGems: 0
    },
    {
      id: 'arctic_trooper', name: 'Арктик Штурм', rarity: 'rare',
      suit: '#E2E8F0', armor: '#CBD5E1', accent: '#2563EB', visor: '#0EA5E9', headType: 'helmet', neonVisor: false,
      costCoins: 2800, costGems: 0
    },
    {
      id: 'crimson_shadow', name: 'Алый Призрак', rarity: 'rare',
      suit: '#18181B', armor: '#27272A', accent: '#DC2626', visor: '#EF4444', headType: 'helmet', neonVisor: false,
      costCoins: 3200, costGems: 25
    },
    {
      id: 'stealth_hood', name: 'Ночной Ассасин', rarity: 'epic',
      suit: '#111827', armor: '#1F2937', accent: '#FACC15', visor: '#38BDF8', headType: 'hood', neonVisor: false,
      costCoins: 4200, costGems: 35
    },
    {
      id: 'royal_king', name: 'Король Арены', rarity: 'epic',
      suit: '#991B1B', armor: '#F8FAFC', accent: '#FACC15', visor: '#FDE047', headType: 'crown', neonVisor: false,
      costCoins: 5500, costGems: 50
    },
    {
      id: 'pumpkin_reaper', name: 'Тыква Жнец', rarity: 'legendary',
      suit: '#14532D', armor: '#EA580C', accent: '#F97316', visor: '#FEF08A', headType: 'pumpkin', neonVisor: false,
      costCoins: 6800, costGems: 65
    },
    {
      id: 'neon_cyber', name: 'Кибер Неон', rarity: 'mythic',
      suit: '#1E1038', armor: '#4C1D95', accent: '#D946EF', visor: '#22D3EE', headType: 'cyber', neonVisor: false,
      costCoins: 0, costGems: 95
    }
  ];

  const GLOVE_SKINS = [
    { id: 'glv_tactical', name: 'Тактик Чёрные', rarity: 'common', sleeve: '#1E293B', main: '#111827', trim: '#475569', accent: '#94A3B8', neon: false, rainbow: false, costCoins: 0, costGems: 0 },
    { id: 'glv_neon_blue', name: 'Синий Спецназ', rarity: 'rare', sleeve: '#232E3A', main: '#33465C', trim: '#17181A', accent: '#5D7F9E', neon: false, rainbow: false, costCoins: 1400, costGems: 0 },
    { id: 'glv_desert_ops', name: 'Песчаный Шторм', rarity: 'common', sleeve: '#6E5B40', main: '#4A3A28', trim: '#8A7A52', accent: '#C9A45C', neon: false, rainbow: false, costCoins: 1200, costGems: 0 },
    { id: 'glv_arctic_frost', name: 'Арктик Белый', rarity: 'rare', sleeve: '#A8B8BC', main: '#D8DEDD', trim: '#3D5A6B', accent: '#7FA8B8', neon: false, rainbow: false, costCoins: 2100, costGems: 0 },
    { id: 'glv_crimson', name: 'Алый Карбон', rarity: 'epic', sleeve: '#4A1E18', main: '#2E1410', trim: '#17181A', accent: '#B8523A', neon: false, rainbow: false, costCoins: 2800, costGems: 20 },
    { id: 'glv_violet', name: 'Кибер Фиолет', rarity: 'epic', sleeve: '#23202C', main: '#3A3348', trim: '#141319', accent: '#9A8FB5', neon: false, rainbow: false, costCoins: 3100, costGems: 25 },
    { id: 'glv_emerald', name: 'Изумруд Яд', rarity: 'epic', sleeve: '#1E2318', main: '#2E3325', trim: '#4A5238', accent: '#6B7250', neon: false, rainbow: false, costCoins: 3200, costGems: 26 },
    { id: 'glv_blaze_tiger', name: 'Пламя Тигра', rarity: 'epic', sleeve: '#3E2412', main: '#6E3B1E', trim: '#241C12', accent: '#A86B3B', neon: false, rainbow: false, costCoins: 3500, costGems: 28 },
    { id: 'glv_gold', name: 'Золотой Титан', rarity: 'legendary', sleeve: '#5C4A28', main: '#3E3320', trim: '#8A6D3B', accent: '#C9A45C', neon: false, rainbow: false, costCoins: 4600, costGems: 40 },
    { id: 'glv_hyper_prism', name: 'Гипер Призма', rarity: 'mythic', sleeve: '#1E1B4B', main: '#0F172A', trim: '#7E22CE', accent: '#00F5FF', neon: false, rainbow: false, costCoins: 0, costGems: 70 },
    { id: 'glv_forest', name: 'Лесной Профиль', rarity: 'rare', sleeve: '#2E3325', main: '#4A5238', trim: '#1E2318', accent: '#8A7A52', neon: false, rainbow: false, costCoins: 1900, costGems: 0 },
    { id: 'glv_old_leather', name: 'Старая Кожа', rarity: 'epic', sleeve: '#3E3320', main: '#5C4A36', trim: '#241C12', accent: '#8A6D4A', neon: false, rainbow: false, costCoins: 3100, costGems: 23 }
  ];

  const CASES = [
    {
      id: 'common_case', name: 'Обычный Кейс', subtitle: 'Скины оружия, гранат, перчаток и бойцов',
      costCoins: 3500, costGems: 0, accent: '#38BDF8', body: '#1D4ED8', lid: '#2563EB', rarity: 'common',
      pool: [
        { type: 'skin', weaponId: 'm4a1', skinId: 'tactical_dark', weight: 14, rarity: 'common' },
        { type: 'skin', weaponId: 'ak47', skinId: 'classic_wood', weight: 14, rarity: 'common' },
        { type: 'skin', weaponId: 'aug', skinId: 'olive_specops', weight: 14, rarity: 'common' },
        { type: 'skin', weaponId: 'scar20', skinId: 'desert_tan', weight: 13, rarity: 'common' },
        { type: 'skin', weaponId: 'deagle', skinId: 'chrome_steel', weight: 13, rarity: 'common' },
        { type: 'skin', weaponId: 'm4a4', skinId: 'cobalt_strike', weight: 11, rarity: 'rare' },
        { type: 'skin', weaponId: 'usps', skinId: 'cyber_blue', weight: 11, rarity: 'rare' },
        { type: 'glove', gloveId: 'glv_desert_ops', weight: 11, rarity: 'common' },
        { type: 'glove', gloveId: 'glv_neon_blue', weight: 10, rarity: 'rare' },
        { type: 'glove', gloveId: 'glv_arctic_frost', weight: 9, rarity: 'rare' },
        { type: 'grenadeSkin', grenadeSkinId: 'grd_cyber', weight: 9, rarity: 'rare' },
        { type: 'grenadeSkin', grenadeSkinId: 'grd_frost', weight: 8, rarity: 'rare' },
        { type: 'char', charId: 'desert_trooper', weight: 10, rarity: 'common' },
        { type: 'char', charId: 'arctic_trooper', weight: 8, rarity: 'rare' }
      ]
    },
    {
      id: 'rare_case', name: 'Редкий Кейс', subtitle: 'Эпик-скины оружия, гранат, перчаток и ножи',
      costCoins: 7500, costGems: 0, accent: '#D946EF', body: '#6D28D9', lid: '#7C3AED', rarity: 'rare',
      pool: [
        { type: 'skin', weaponId: 'p90', skinId: 'blaze_orange', weight: 14, rarity: 'rare' },
        { type: 'skin', weaponId: 'awp', skinId: 'arctic_frost', weight: 13, rarity: 'rare' },
        { type: 'skin', weaponId: 'sg553', skinId: 'crimson_fury', weight: 12, rarity: 'epic' },
        { type: 'skin', weaponId: 'ak47', skinId: 'night_smoke', weight: 12, rarity: 'epic' },
        { type: 'skin', weaponId: 'm4a1s', skinId: 'emerald_venom', weight: 11, rarity: 'epic' },
        { type: 'glove', gloveId: 'glv_crimson', weight: 10, rarity: 'epic' },
        { type: 'glove', gloveId: 'glv_violet', weight: 10, rarity: 'epic' },
        { type: 'glove', gloveId: 'glv_emerald', weight: 9, rarity: 'epic' },
        { type: 'glove', gloveId: 'glv_blaze_tiger', weight: 9, rarity: 'epic' },
        { type: 'grenadeSkin', grenadeSkinId: 'grd_crimson', weight: 9, rarity: 'epic' },
        { type: 'grenadeSkin', grenadeSkinId: 'grd_toxic', weight: 9, rarity: 'epic' },
        { type: 'char', charId: 'crimson_shadow', weight: 9, rarity: 'rare' },
        { type: 'char', charId: 'stealth_hood', weight: 8, rarity: 'epic' },
        { type: 'knife', knifeId: 'knf_flip', finishId: 'violet_crystal', weight: 6, rarity: 'epic' },
        { type: 'knife', knifeId: 'knf_kukri', finishId: 'gold_tiger', weight: 5, rarity: 'epic' }
      ]
    },
    {
      id: 'gear_case', name: 'Кейс Снаряжения', subtitle: 'Эксклюзивные перчатки, скины гранат и бойцы',
      costCoins: 9500, costGems: 0, accent: '#34D399', body: '#047857', lid: '#059669', rarity: 'epic',
      pool: [
        { type: 'glove', gloveId: 'glv_neon_blue', weight: 12, rarity: 'rare' },
        { type: 'glove', gloveId: 'glv_arctic_frost', weight: 11, rarity: 'rare' },
        { type: 'glove', gloveId: 'glv_crimson', weight: 10, rarity: 'epic' },
        { type: 'glove', gloveId: 'glv_violet', weight: 10, rarity: 'epic' },
        { type: 'glove', gloveId: 'glv_emerald', weight: 10, rarity: 'epic' },
        { type: 'glove', gloveId: 'glv_blaze_tiger', weight: 9, rarity: 'epic' },
        { type: 'glove', gloveId: 'glv_gold', weight: 7, rarity: 'legendary' },
        { type: 'glove', gloveId: 'glv_hyper_prism', weight: 4, rarity: 'mythic' },
        { type: 'grenadeSkin', grenadeSkinId: 'grd_crimson', weight: 9, rarity: 'epic' },
        { type: 'grenadeSkin', grenadeSkinId: 'grd_toxic', weight: 9, rarity: 'epic' },
        { type: 'grenadeSkin', grenadeSkinId: 'grd_gold', weight: 7, rarity: 'legendary' },
        { type: 'grenadeSkin', grenadeSkinId: 'grd_galaxy', weight: 6, rarity: 'legendary' },
        { type: 'grenadeSkin', grenadeSkinId: 'grd_prism', weight: 4, rarity: 'mythic' },
        { type: 'char', charId: 'royal_king', weight: 8, rarity: 'epic' },
        { type: 'char', charId: 'pumpkin_reaper', weight: 6, rarity: 'legendary' },
        { type: 'char', charId: 'neon_cyber', weight: 4, rarity: 'mythic' }
      ]
    },
    {
      id: 'knife_case', name: 'Кейс Ножей 7+', subtitle: 'Бабочка, Керамбит, Кунай, Мантис и все клинки!',
      costCoins: 14000, costGems: 0, accent: '#22D3EE', body: '#0E7490', lid: '#0284C7', rarity: 'epic',
      pool: [
        { type: 'knife', knifeId: 'knf_flip', finishId: 'violet_crystal', weight: 15, rarity: 'rare' },
        { type: 'knife', knifeId: 'knf_kunai', finishId: 'azure_pulse', weight: 14, rarity: 'rare' },
        { type: 'knife', knifeId: 'knf_kukri', finishId: 'gold_tiger', weight: 13, rarity: 'epic' },
        { type: 'knife', knifeId: 'knf_kukri', finishId: 'emerald_jade', weight: 12, rarity: 'epic' },
        { type: 'knife', knifeId: 'knf_butterfly', finishId: 'ice_crystal', weight: 11, rarity: 'legendary' },
        { type: 'knife', knifeId: 'knf_karambit', finishId: 'crimson_fade', weight: 11, rarity: 'legendary' },
        { type: 'knife', knifeId: 'knf_karambit', finishId: 'blood_ruby', weight: 9, rarity: 'legendary' },
        { type: 'knife', knifeId: 'knf_mantis', finishId: 'neon_plasma', weight: 8, rarity: 'legendary' },
        { type: 'knife', knifeId: 'knf_mantis', finishId: 'hyper_prism', weight: 5, rarity: 'mythic' },
        { type: 'knife', knifeId: 'knf_m9', finishId: 'blue_gem', weight: 6, rarity: 'mythic' },
        { type: 'glove', gloveId: 'glv_gold', weight: 7, rarity: 'legendary' }
      ]
    },
    {
      id: 'epic_case', name: 'Эпический Кейс', subtitle: 'RPG-7, AWP, Золото, Мантис и Гипер Призма',
      costCoins: 22000, costGems: 0, accent: '#FACC15', body: '#B45309', lid: '#D97706', rarity: 'legendary',
      pool: [
        { type: 'skin', weaponId: 'rpg7', skinId: 'gold_dragon', weight: 15, rarity: 'legendary' },
        { type: 'skin', weaponId: 'awp', skinId: 'gold_dragon', weight: 13, rarity: 'legendary' },
        { type: 'skin', weaponId: 'glauncher', skinId: 'crimson_fury', weight: 12, rarity: 'legendary' },
        { type: 'skin', weaponId: 'm4a4', skinId: 'hyper_plasma', weight: 10, rarity: 'mythic' },
        { type: 'skin', weaponId: 'awp', skinId: 'awp_dragon_lore', weight: 5, rarity: 'mythic' },
        { type: 'knife', knifeId: 'knf_butterfly', finishId: 'ice_crystal', weight: 11, rarity: 'legendary' },
        { type: 'knife', knifeId: 'knf_karambit', finishId: 'blood_ruby', weight: 10, rarity: 'legendary' },
        { type: 'knife', knifeId: 'knf_mantis', finishId: 'hyper_prism', weight: 8, rarity: 'mythic' },
        { type: 'glove', gloveId: 'glv_gold', weight: 9, rarity: 'legendary' },
        { type: 'glove', gloveId: 'glv_hyper_prism', weight: 8, rarity: 'mythic' },
        { type: 'grenadeSkin', grenadeSkinId: 'grd_gold', weight: 8, rarity: 'legendary' },
        { type: 'grenadeSkin', grenadeSkinId: 'grd_galaxy', weight: 7, rarity: 'legendary' },
        { type: 'grenadeSkin', grenadeSkinId: 'grd_prism', weight: 6, rarity: 'mythic' },
        { type: 'char', charId: 'pumpkin_reaper', weight: 7, rarity: 'legendary' },
        { type: 'char', charId: 'neon_cyber', weight: 6, rarity: 'mythic' }
      ]
    }
  ];

  const MAPS = [
    {
      id: 'dust_citadel',
      name: 'Пыльная Цитадель',
      subtitle: 'Пустынная крепость с арками и ящиками',
      skyColor: '#60A5FA',
      groundA: '#C9AD82',
      groundB: '#B89B6E',
      wallMain: '#D6C2A1',
      wallTrim: '#A98D68',
      crateColor: '#B98A4E',
      containerColor: '#1E40AF',
      accentColor: '#38BDF8',
      size: 46
    },
    {
      id: 'cargo_port',
      name: 'Грузовой Порт',
      subtitle: 'Контейнеры, краны и ближние коридоры',
      skyColor: '#38BDF8',
      groundA: '#64748B',
      groundB: '#475569',
      wallMain: '#334155',
      wallTrim: '#1E293B',
      crateColor: '#D97706',
      containerColor: '#0284C7',
      accentColor: '#F59E0B',
      size: 46
    },
    {
      id: 'cyber_arena',
      name: 'Кибер Арена',
      subtitle: 'Неоновый турнирный полигон 5v5',
      skyColor: '#1E1B4B',
      groundA: '#1E293B',
      groundB: '#0F172A',
      wallMain: '#1E2547',
      wallTrim: '#312E81',
      crateColor: '#2563EB',
      containerColor: '#7C3AED',
      accentColor: '#22D3EE',
      size: 46
    },
    {
      id: 'arctic_bunker',
      name: 'Зимний Бункер',
      subtitle: 'Заснеженная станция, льды и радар',
      skyColor: '#7DD3FC',
      groundA: '#E2E8F0',
      groundB: '#CBD5E1',
      wallMain: '#94A3B8',
      wallTrim: '#475569',
      crateColor: '#38BDF8',
      containerColor: '#1E3A8A',
      accentColor: '#0EA5E9',
      size: 48
    },
    {
      id: 'sky_office',
      name: 'Офис Высотка',
      subtitle: 'Крыша небоскрёба с вертолётной площадкой',
      skyColor: '#38BDF8',
      groundA: '#475569',
      groundB: '#334155',
      wallMain: '#CBD5E1',
      wallTrim: '#1E293B',
      crateColor: '#0EA5E9',
      containerColor: '#0F172A',
      accentColor: '#FACC15',
      size: 46
    },
    {
      id: 'jungle_temple',
      name: 'Храм Джунглей',
      subtitle: 'Древняя пирамида, колонны и золотые жаровни',
      skyColor: '#34D399',
      groundA: '#3F6212',
      groundB: '#365314',
      wallMain: '#78716C',
      wallTrim: '#57534E',
      crateColor: '#854D0E',
      containerColor: '#14532D',
      accentColor: '#FACC15',
      size: 48
    },
    {
      id: 'volcano_fort',
      name: 'Вулкан Форт',
      subtitle: 'Обсидиановая база над лавовыми каналами',
      skyColor: '#7F1D1D',
      groundA: '#27272A',
      groundB: '#18181B',
      wallMain: '#3F3F46',
      wallTrim: '#18181B',
      crateColor: '#991B1B',
      containerColor: '#450A0A',
      accentColor: '#F97316',
      size: 48
    }
  ];

  const ARMS_RACE_LADDER = [
    'mp5', 'ump45', 'p90', 'xm1014', 'famas', 'm4a1', 'ak47', 'aug',
    'sg553', 'm249', 'scar20', 'awp', 'deagle', 'revolver', 'usps', 'knife'
  ];

  const MODES = [
    { id: 'defuse', name: 'Закладка Бомбы 5v5', short: 'Бомба 5v5', targetWins: 5, buyTimeSec: 7, roundSec: 105, bombFuseSec: 35, durationSec: 105 },
    { id: 'arms_race', name: 'Гонка Вооружений', short: 'Гонка', ladderLen: ARMS_RACE_LADDER.length, targetKills: ARMS_RACE_LADDER.length, durationSec: 300 },
    { id: 'tdm', name: 'Командный Бой 5v5', short: '5v5 TDM', targetKills: 35, durationSec: 270 },
    { id: 'ffa', name: 'Каждый за себя', short: 'FFA', targetKills: 25, durationSec: 240 }
  ];

  const BOT_NAMES_BLUE = ['Ветерок', 'Сокол_77', 'КобраPro', 'Шторм99', 'Тактик_X', 'Альфа_One'];
  const BOT_NAMES_RED = ['Player_777', 'ProGamer', 'ShadowFox', 'Viper_KZ', 'Reaper99', 'Ghost_RU', 'SnipeKing'];

  function createDefaultState() {
    return {
      coins: 4500,
      gems: 90,
      xp: 0,
      level: 1,
      kills: 0,
      deaths: 0,
      wins: 0,
      vip: false,
      grenades: 8,
      grenadeStocks: { he: 4, flash: 4, smoke: 4, molotov: 4 },
      equippedGrenade: 'he',
      ownedGrenadeSkins: ['grd_cs2'],
      grenadeSkinMap: { he: 'grd_cs2', flash: 'grd_cs2', smoke: 'grd_cs2', molotov: 'grd_cs2' },
      ownedWeapons: WEAPONS.map(w => w.id),
      ownedWeaponSkins: ['default_classic'],
      equippedPrimary: 'm4a1',
      equippedSecondary: 'glock',
      weaponSkinMap: {},
      ownedChars: ['specops_blue'],
      equippedChar: 'specops_blue',
      ownedGloves: ['glv_tactical'],
      equippedGlove: 'glv_tactical',
      ownedKnives: ['knf_kitchen'],
      equippedKnife: 'knf_kitchen',
      ownedKnifeFinishes: ['steel_classic'],
      knifeFinishMap: {
        knf_kitchen: 'steel_classic'
      },
      selectedMap: 'dust_citadel',
      selectedMode: 'defuse',
      selectedTeam: 'ct',
      settings: {
        sensitivity: 1.0,
        autoFire: false,
        crosshairColor: '#E8E2CF',
        hudOpacity: 1
      },
      lastDailyBonusTs: 0
    };
  }

  function getWeaponById(id) { return WEAPONS.find(w => w.id === id) || WEAPONS[7]; }
  function getSkinById(id) { return WEAPON_SKINS.find(s => s.id === id) || WEAPON_SKINS[0]; }
  function getResolvedWeaponPalette(weaponId, skinId) {
    const sk = getSkinById(skinId || 'default_classic');
    if (sk.isClassic) {
      const cls = WEAPON_CLASSIC_PALETTES[weaponId] || { body: '#2B303A', trim: '#1B1F27', accent: '#6B7280' };
      return {
        id: 'default_classic',
        name: 'Классика (Завод)',
        rarity: 'common',
        isClassic: true,
        body: cls.body,
        trim: cls.trim,
        accent: cls.accent,
        neon: false,
        rainbow: false
      };
    }
    return sk;
  }
  function getCharById(id) { return CHARACTER_SKINS.find(c => c.id === id) || CHARACTER_SKINS[0]; }
  function getGloveById(id) { return GLOVE_SKINS.find(g => g.id === id) || GLOVE_SKINS[0]; }
  function getKnifeById(id) {
    if (id === 'knf_bayonet') return KNIVES[0];
    if (id === 'knf_cyber') return KNIVES[6];
    return KNIVES.find(k => k.id === id) || KNIVES[0];
  }
  function getKnifeFinishById(id) { return KNIFE_FINISHES.find(f => f.id === id) || KNIFE_FINISHES[0]; }
  function getGrenadeById(id) { return GRENADES.find(g => g.id === id) || GRENADES[0]; }
  function getGrenadeSkinById(id) { return GRENADE_SKINS.find(g => g.id === id) || GRENADE_SKINS[0]; }
  function getCaseById(id) { return CASES.find(c => c.id === id) || CASES[0]; }
  function isStarterCosmetic(kind, id) {
    if (kind === 'weaponSkin') return id === 'default_classic';
    if (kind === 'knife') return id === 'knf_kitchen';
    if (kind === 'knifeFinish') return id === 'steel_classic';
    if (kind === 'glove') return id === 'glv_tactical';
    if (kind === 'grenadeSkin') return id === 'grd_cs2';
    if (kind === 'char') return id === 'specops_blue';
    return true;
  }
  function findCaseForDrop(kind, id) {
    for (let i = 0; i < CASES.length; i++) {
      const c = CASES[i];
      const match = c.pool.some(d => {
        if (kind === 'weaponSkin') return d.type === 'skin' && d.skinId === id;
        if (kind === 'knife') return d.type === 'knife' && d.knifeId === id;
        if (kind === 'knifeFinish') return d.type === 'knife' && d.finishId === id;
        if (kind === 'glove') return d.type === 'glove' && d.gloveId === id;
        if (kind === 'grenadeSkin') return d.type === 'grenadeSkin' && d.grenadeSkinId === id;
        if (kind === 'char') return d.type === 'char' && d.charId === id;
        return false;
      });
      if (match) return c;
    }
    return CASES[CASES.length - 1];
  }
  function getMapById(id) { return MAPS.find(m => m.id === id) || MAPS[0]; }
  function getModeById(id) { return MODES.find(m => m.id === id) || MODES[0]; }

  let svgUid = 1;

  /* ==================== CRISP VECTOR ART FOR ALL 23 WEAPONS ==================== */
  function getWeaponSvg(weaponId, skinId) {
    const w = getWeaponById(weaponId);
    const sk = getResolvedWeaponPalette(w.id, skinId || w.defaultSkin);
    const uid = 'w' + (svgUid++);
    const body = sk.body;
    const trim = sk.trim;
    const acc = sk.accent;
    const glow = sk.neon ? `filter:drop-shadow(0 0 6px ${acc})` : '';
    const gradDef = `<defs>
      <linearGradient id="${uid}b" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${body}"/>
        <stop offset="55%" stop-color="${trim}"/>
        <stop offset="100%" stop-color="${body}"/>
      </linearGradient>
      <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="${acc}"/>
        <stop offset="50%" stop-color="${sk.rainbow ? '#E879F9' : '#FFFFFF'}" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="${sk.rainbow ? '#22D3EE' : acc}"/>
      </linearGradient>
    </defs>`;

    // --- 7 PISTOLS ---
    if (w.id === 'revolver') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <path d="M40 44 C38 56 44 65 56 66 L66 64 L64 44 L86 44 L94 38 L148 37 L148 24 L82 24 L64 27 L48 34 Z" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="74" y="25" width="24" height="16" rx="4" fill="#CBD5E1" stroke="${acc}" stroke-width="1.5"/>
        <line x1="74" y1="30" x2="98" y2="30" stroke="#334155" stroke-width="1.4"/>
        <line x1="74" y1="36" x2="98" y2="36" stroke="#334155" stroke-width="1.4"/>
        <rect x="98" y="26" width="46" height="5" rx="1.5" fill="url(#${uid}a)"/>
        <path d="M72 44 C72 52 84 52 86 44" stroke="${acc}" stroke-width="1.6" fill="none"/>
      </svg>`;
    }
    if (w.id === 'tec9') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <rect x="44" y="21" width="98" height="12" rx="4" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8"/>
        <circle cx="106" cy="27" r="2.2" fill="#090D16"/><circle cx="115" cy="27" r="2.2" fill="#090D16"/>
        <circle cx="124" cy="27" r="2.2" fill="#090D16"/><circle cx="133" cy="27" r="2.2" fill="#090D16"/>
        <path d="M52 33 L96 33 L94 42 L74 42 L68 62 L52 61 L56 42 Z" fill="${body}" stroke="${acc}" stroke-width="1.6"/>
        <rect x="82" y="34" width="11" height="34" rx="2" fill="${trim}" stroke="${acc}" stroke-width="1.5"/>
        <rect x="52" y="24" width="42" height="5" rx="1.5" fill="url(#${uid}a)"/>
      </svg>`;
    }
    if (w.id === 'usps') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <rect x="112" y="23" width="54" height="10" rx="3" fill="#1E293B" stroke="${acc}" stroke-width="1.5"/>
        <path d="M36 23 L114 23 L114 37 L74 38 L66 64 L48 63 L54 39 L36 37 Z" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M46 26 L108 26 L104 31 L44 31 Z" fill="url(#${uid}a)"/>
        <rect x="120" y="26" width="38" height="3.5" rx="1" fill="${acc}" opacity="0.7"/>
        <rect x="68" y="38" width="13" height="8" rx="2" fill="#090D16" stroke="${acc}" stroke-width="1.2"/>
      </svg>`;
    }
    if (w.type === 'pistol') {
      const wide = w.id === 'deagle' ? 142 : w.id === 'fiveseven' ? 132 : 126;
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <path d="M42 23 L${wide} 23 L${wide + 2} 38 L86 39 L80 46 L74 46 L66 65 L46 64 L52 40 L42 38 Z" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.9" stroke-linejoin="round"/>
        <rect x="50" y="26" width="${wide - 58}" height="8" rx="2" fill="${trim}"/>
        <path d="M56 28 L${wide - 14} 28 L${wide - 18} 32 L54 32 Z" fill="url(#${uid}a)"/>
        <rect x="72" y="39" width="14" height="8" rx="2" fill="#0B1226" stroke="${acc}" stroke-width="1.2"/>
      </svg>`;
    }

    // --- RPG-7 & GRENADE LAUNCHER ---
    if (w.id === 'rpg7') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <polygon points="14,32 30,36 30,44 14,48" fill="#475569" stroke="${acc}" stroke-width="1.4"/>
        <rect x="28" y="36" width="102" height="9" rx="3" fill="${body}" stroke="${acc}" stroke-width="1.5"/>
        <rect x="58" y="33" width="44" height="15" rx="4" fill="#9A4E24" stroke="${acc}" stroke-width="1.5"/>
        <path d="M128 33 L144 26 L168 38 L144 51 L128 45 Z" fill="#4D7C0F" stroke="#BEF264" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M138 35 L156 38 L138 42 Z" fill="url(#${uid}a)"/>
        <path d="M68 48 L63 63 L73 63 L76 48 Z M92 48 L96 62 L105 61 L100 48 Z" fill="${body}" stroke="${acc}" stroke-width="1.3"/>
      </svg>`;
    }
    if (w.id === 'glauncher') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <path d="M14 32 L46 32 L48 44 L18 52 L14 48 Z" fill="${body}" stroke="${acc}" stroke-width="1.6"/>
        <rect x="108" y="27" width="56" height="14" rx="3" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8"/>
        <rect x="64" y="23" width="46" height="32" rx="8" fill="${trim}" stroke="${acc}" stroke-width="2"/>
        <circle cx="87" cy="39" r="11" fill="#0F172A" stroke="${acc}" stroke-width="1.5"/>
        <circle cx="87" cy="33" r="3" fill="${acc}"/><circle cx="82" cy="42" r="3" fill="${acc}"/><circle cx="92" cy="42" r="3" fill="${acc}"/>
        <path d="M54 44 L48 63 L60 63 L64 46 Z M118 41 L124 58 L134 57 L128 41 Z" fill="${body}" stroke="${acc}" stroke-width="1.4"/>
      </svg>`;
    }

    // --- SHOTGUN XM1014 ---
    if (w.id === 'xm1014') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <rect x="98" y="27" width="70" height="6" rx="2" fill="#94A3B8"/>
        <rect x="96" y="34" width="60" height="5" rx="2" fill="#64748B"/>
        <path d="M12 46 L48 33 L106 33 L106 44 L66 44 L58 61 L46 60 L51 45 L16 56 Z" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="100" y="33" width="34" height="10" rx="3" fill="${trim}" stroke="${acc}" stroke-width="1.5"/>
        <path d="M56 35 L98 35 L94 40 L54 40 Z" fill="url(#${uid}a)"/>
      </svg>`;
    }

    // --- M249 LMG ---
    if (w.id === 'm249') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <rect x="122" y="27" width="46" height="7" rx="2" fill="#64748B"/>
        <path d="M12 31 L42 31 L46 25 L126 25 L128 41 L44 41 L12 48 Z" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="74" y="40" width="28" height="25" rx="3" fill="#3F6212" stroke="${acc}" stroke-width="1.6"/>
        <path d="M54 28 L120 28 L116 35 L52 35 Z" fill="url(#${uid}a)"/>
        <path d="M116 41 L124 62 L130 62 L123 41 Z M52 41 L46 58 L56 58 L61 41 Z" fill="#1E293B" stroke="${acc}" stroke-width="1.2"/>
      </svg>`;
    }

    // --- SNIPERS: AWP & SCAR-20 ---
    if (w.type === 'sniper') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <rect x="112" y="29" width="60" height="5" rx="2" fill="#94A3B8"/>
        <rect x="166" y="27" width="9" height="9" rx="1.5" fill="${trim}"/>
        <path d="M12 45 L44 33 L118 33 L122 42 L88 45 L82 58 L70 58 L73 45 L46 47 L22 57 L10 55 Z" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M54 35 L112 35 L108 41 L52 41 Z" fill="url(#${uid}a)"/>
        <rect x="52" y="17" width="46" height="8" rx="3" fill="#0F172A" stroke="${acc}" stroke-width="1.5"/>
        <rect x="64" y="25" width="5" height="8" fill="#475569"/>
        <rect x="82" y="25" width="5" height="8" fill="#475569"/>
        <path d="M90 44 L94 60 L105 58 L100 44 Z" fill="#0F172A" stroke="${acc}" stroke-width="1.3"/>
      </svg>`;
    }

    // --- AUG / FAMAS / P90 BULLPUP ---
    if (w.id === 'aug') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <rect x="120" y="30" width="48" height="5" rx="2" fill="#94A3B8"/>
        <path d="M22 33 L58 29 L124 29 L124 42 L94 45 L86 60 L76 59 L82 45 L48 47 L42 63 L31 61 L35 48 L20 49 Z" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="62" y="18" width="38" height="7" rx="3" fill="#0F172A" stroke="${acc}" stroke-width="1.4"/>
        <rect x="74" y="25" width="12" height="5" fill="${trim}"/>
        <path d="M56 33 L116 33 L112 39 L54 39 Z" fill="url(#${uid}a)"/>
      </svg>`;
    }
    if (w.id === 'famas') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <rect x="126" y="31" width="40" height="5" rx="2" fill="#94A3B8"/>
        <path d="M24 31 L128 31 L130 46 L106 46 L100 62 L88 60 L92 46 L52 46 L48 63 L36 62 L39 48 L22 48 Z" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M40 20 L114 20 L118 31 L108 31 L106 25 L48 25 L45 31 L36 31 Z" fill="${trim}" stroke="${acc}" stroke-width="1.4"/>
        <path d="M56 35 L118 35 L114 41 L54 41 Z" fill="url(#${uid}a)"/>
      </svg>`;
    }
    if (w.id === 'p90') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <rect x="134" y="34" width="22" height="6" rx="2" fill="#94A3B8"/>
        <path d="M28 32 C32 26 42 26 54 26 L136 28 L140 46 L112 52 L98 46 L72 48 L56 58 L30 56 Z" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="48" y="27" width="66" height="7" rx="3" fill="url(#${uid}a)"/>
        <rect x="108" y="19" width="22" height="8" rx="2" fill="${trim}" stroke="${acc}" stroke-width="1.4"/>
        <ellipse cx="78" cy="43" rx="10" ry="5" fill="#0B1226"/><ellipse cx="106" cy="43" rx="7" ry="4.5" fill="#0B1226"/>
      </svg>`;
    }

    // --- SMGs: MP5 & UMP-45 ---
    if (w.id === 'mp5' || w.id === 'ump45') {
      const curved = w.id === 'mp5';
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <rect x="122" y="29" width="32" height="6" rx="2" fill="#94A3B8"/>
        <path d="M22 30 L52 30 L56 26 L124 26 L126 41 L74 42 L68 59 L56 58 L61 42 L22 46 Z" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        ${curved
          ? `<path d="M90 41 C93 52 98 60 106 64 L115 60 C107 54 103 48 101 41 Z" fill="#0F172A" stroke="${acc}" stroke-width="1.4"/>`
          : `<rect x="92" y="41" width="11" height="24" rx="2" fill="#0F172A" stroke="${acc}" stroke-width="1.4"/>`}
        <path d="M58 30 L118 30 L114 36 L56 36 Z" fill="url(#${uid}a)"/>
      </svg>`;
    }

    // --- AK-47 ---
    if (w.id === 'ak47') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
        <rect x="120" y="28" width="48" height="5.5" rx="2" fill="#64748B"/>
        <rect x="122" y="23" width="24" height="4" rx="1.5" fill="${trim}"/>
        <path d="M14 48 L48 34 L50 28 L122 28 L124 40 L94 42 L68 42 L58 58 L46 56 L51 42 L18 55 Z" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M58 32 L116 32 L112 38 L56 38 Z" fill="url(#${uid}a)"/>
        <path d="M84 41 C87 52 94 60 104 65 L114 60 C105 55 100 48 98 40 Z" fill="${body}" stroke="${acc}" stroke-width="1.6"/>
      </svg>`;
    }

    // --- M4A1, M4A1-S, M4A4, SG-553 ---
    const isSilenced = w.id === 'm4a1s';
    const hasScope = w.id === 'sg553';
    return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${gradDef}
      <rect x="122" y="29" width="${isSilenced ? 50 : 38}" height="${isSilenced ? 8 : 5}" rx="2.5" fill="${isSilenced ? '#1E293B' : '#94A3B8'}" stroke="${isSilenced ? acc : 'none'}" stroke-width="1.2"/>
      <path d="M12 31 L42 31 L46 27 L124 27 L126 41 L100 42 L95 62 L83 61 L86 42 L68 42 L62 59 L51 57 L55 43 L42 43 L12 48 Z" fill="url(#${uid}b)" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="58" y="18" width="${hasScope ? 36 : 28}" height="8" rx="${hasScope ? 3 : 2}" fill="#0F172A" stroke="${acc}" stroke-width="1.4"/>
      <path d="M54 31 L118 31 L115 37 L52 37 Z" fill="url(#${uid}a)"/>
    </svg>`;
  }

  /* ==================== CRISP VECTOR ART FOR ALL 7 KNIVES ==================== */
  function getKnifeSvg(knifeId, finishId) {
    const k = getKnifeById(knifeId);
    const f = getKnifeFinishById(finishId || k.defaultFinish);
    const uid = 'k' + (svgUid++);
    const glow = f.neon ? `filter:drop-shadow(0 0 7px ${f.edge})` : '';
    const defs = `<defs>
      <linearGradient id="${uid}bl" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${f.blade}"/>
        <stop offset="55%" stop-color="${f.blade2}"/>
        <stop offset="100%" stop-color="${f.rainbow ? '#E879F9' : f.edge}"/>
      </linearGradient>
    </defs>`;

    if (k.id === 'knf_butterfly') {
      return `<svg viewBox="0 0 140 80" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${defs}
        <path d="M20 64 L56 42 L62 49 L27 72 Z" fill="${f.handle}" stroke="${f.edge}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M25 66 L54 48 L57 51 L30 69 Z" fill="#0B0F16" opacity="0.75"/>
        <path d="M31 72 L65 48 L71 55 L38 77 Z" fill="${f.handle}" stroke="${f.edge}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M36 73 L63 53 L66 56 L40 76 Z" fill="#0B0F16" opacity="0.75"/>
        <path d="M28 68 L58 48" stroke="${f.edge}" stroke-width="1.2" opacity="0.7"/>
        <path d="M34 74 L64 54" stroke="${f.edge}" stroke-width="1.2" opacity="0.7"/>
        <circle cx="58" cy="45" r="4" fill="${f.edge}"/><circle cx="58" cy="45" r="1.8" fill="#111827"/>
        <circle cx="68" cy="52" r="3.4" fill="${f.edge}"/><circle cx="68" cy="52" r="1.5" fill="#111827"/>
        <circle cx="36" cy="60" r="2" fill="#C7CCD1"/><circle cx="46" cy="53" r="2" fill="#C7CCD1"/>
        <circle cx="48" cy="66" r="2" fill="#C7CCD1"/><circle cx="58" cy="59" r="2" fill="#C7CCD1"/>
        <path d="M62 40 L97 18 C108 11 120 6 128 8 C121 20 112 30 100 37 L70 49 Z" fill="url(#${uid}bl)" stroke="${f.edge}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M72 38 L112 15" stroke="#111827" stroke-width="1.4" opacity="0.55"/>
        <path d="M74 36 L116 12" stroke="#FFFFFF" stroke-width="1.5" opacity="0.85"/>
        <path d="M64 42 l3 -3 M68 39 l3 -3 M72 36 l3 -3" stroke="${f.edge}" stroke-width="1.4"/>
        <path d="M24 70 L20 76" stroke="${f.edge}" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`;
    }
    if (k.id === 'knf_flip') {
      return `<svg viewBox="0 0 140 80" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${defs}
        <path d="M18 58 C30 48 44 43 60 40 L65 49 C48 53 34 60 22 68 Z" fill="${f.handle}" stroke="${f.edge}" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="56" cy="45" r="3" fill="${f.edge}"/>
        <path d="M60 40 C82 32 106 20 124 10 C114 30 92 44 65 49 Z" fill="url(#${uid}bl)" stroke="${f.edge}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M68 42 C88 34 106 24 119 15" stroke="#FFFFFF" stroke-width="1.5" opacity="0.8"/>
      </svg>`;
    }
    if (k.id === 'knf_karambit') {
      return `<svg viewBox="0 0 140 80" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${defs}
        <circle cx="104" cy="56" r="9" fill="none" stroke="${f.edge}" stroke-width="3.2"/>
        <path d="M97 49 C88 38 74 34 60 36 L58 46 C72 45 83 49 93 56 Z" fill="${f.handle}" stroke="${f.edge}" stroke-width="1.8"/>
        <path d="M60 36 C38 38 22 50 18 68 C32 58 45 50 58 46 Z" fill="url(#${uid}bl)" stroke="${f.edge}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M56 39 C38 42 26 52 22 64" stroke="#FFFFFF" stroke-width="1.6" opacity="0.85"/>
      </svg>`;
    }
    if (k.id === 'knf_kitchen') {
      return `<svg viewBox="0 0 140 80" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${defs}
        <path d="M22 62 L52 44 L59 53 L29 71 Z" fill="${f.handle}" stroke="${f.edge}" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="34" cy="60" r="1.8" fill="#CBD5E1"/><circle cx="44" cy="54" r="1.8" fill="#CBD5E1"/>
        <path d="M52 44 L118 10 C114 28 96 48 62 56 L59 53 Z" fill="url(#${uid}bl)" stroke="${f.edge}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M58 45 L112 16" stroke="#FFFFFF" stroke-width="1.6" opacity="0.8"/>
      </svg>`;
    }
    if (k.id === 'knf_kukri') {
      return `<svg viewBox="0 0 140 80" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${defs}
        <path d="M24 64 L54 47 L61 55 L32 72 Z" fill="${f.handle}" stroke="${f.edge}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M54 47 C72 34 94 24 122 14 C112 36 92 48 74 49 C68 50 65 53 61 55 Z" fill="url(#${uid}bl)" stroke="${f.edge}" stroke-width="2.1" stroke-linejoin="round"/>
        <path d="M62 45 C82 35 100 26 116 19" stroke="#FFFFFF" stroke-width="1.5" opacity="0.8"/>
      </svg>`;
    }
    if (k.id === 'knf_mantis') {
      return `<svg viewBox="0 0 140 80" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${defs}
        <path d="M20 66 L54 44 L58 50 L25 71 Z" fill="${f.handle}" stroke="${f.edge}" stroke-width="1.8"/>
        <path d="M30 72 L62 49 L66 55 L35 76 Z" fill="${f.handle}" stroke="${f.edge}" stroke-width="1.8"/>
        <circle cx="58" cy="47" r="3.2" fill="${f.edge}"/>
        <path d="M56 44 L118 8 L96 31 L62 47 Z" fill="url(#${uid}bl)" stroke="${f.edge}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M62 49 L124 18 L104 39 L66 53 Z" fill="url(#${uid}bl)" stroke="${f.edge}" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>`;
    }
    // knf_kunai
    return `<svg viewBox="0 0 140 80" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">${defs}
      <circle cx="22" cy="66" r="8" fill="none" stroke="${f.edge}" stroke-width="2.6"/>
      <circle cx="22" cy="66" r="5" fill="none" stroke="#111827" stroke-width="1.6"/>
      <path d="M28 60 L54 44 L61 50 L36 66 Z" fill="${f.handle}" stroke="${f.edge}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M33 61 L50 51 M38 64 L55 53 M31 57 L48 47 M42 56 L58 46" stroke="#8A93A0" stroke-width="1.6" opacity="0.85"/>
      <path d="M54 44 L62 50 L58 53 L50 47 Z" fill="${f.edge}"/>
      <path d="M60 43 L76 22 C92 15 112 10 124 9 L110 24 L96 40 L66 50 Z" fill="url(#${uid}bl)" stroke="${f.edge}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M64 45 L114 13" stroke="#FFFFFF" stroke-width="1.7" opacity="0.9"/>
      <path d="M66 47 L104 20" stroke="#111827" stroke-width="1.3" opacity="0.5"/>
      <path d="M69 42 L100 19" stroke="#111827" stroke-width="1.3" opacity="0.5"/>
      <path d="M84 30 l3 -3 l3 3 l-3 3 Z" fill="${f.edge}"/>
    </svg>`;
  }

  /* ==================== CRISP VECTOR ART FOR ALL 4 CS2 GRENADES ==================== */
  function getGrenadeSvg(grenadeId, gSkinId) {
    const g = getGrenadeById(grenadeId);
    const s = getGrenadeSkinById(gSkinId || 'grd_cs2');
    const glow = s.neon ? `filter:drop-shadow(0 0 7px ${s.accent})` : '';

    if (g.id === 'he') {
      // Rounded dark-green body + bright yellow center band + chunky fuse + pin ring
      return `<svg viewBox="0 0 96 104" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
        <rect x="40" y="14" width="16" height="14" rx="3" fill="#475569" stroke="${s.heBand}" stroke-width="1.6"/>
        <path d="M55 18 C67 22 72 36 69 58" stroke="#64748B" stroke-width="4.5" stroke-linecap="round" fill="none"/>
        <circle cx="30" cy="24" r="8" stroke="#E2E8F0" stroke-width="2.6" fill="none"/>
        <line x1="37" y1="22" x2="42" y2="22" stroke="#E2E8F0" stroke-width="2.2"/>
        <ellipse cx="48" cy="60" rx="23" ry="29" fill="${s.heBody}" stroke="${s.heBand}" stroke-width="2"/>
        <path d="M25.5 54 Q48 61 70.5 54 L70.5 64 Q48 71 25.5 64 Z" fill="${s.heBand}"/>
        <ellipse cx="40" cy="46" rx="5" ry="10" fill="rgba(255,255,255,0.16)"/>
      </svg>`;
    }
    if (g.id === 'flash') {
      // Compact metallic cylinder + blue band + circular vent holes + long lever + ring
      return `<svg viewBox="0 0 96 104" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
        <rect x="39" y="12" width="18" height="14" rx="3" fill="#334155" stroke="${s.flBand}" stroke-width="1.6"/>
        <path d="M56 17 L68 24 L68 64" stroke="#94A3B8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
        <circle cx="30" cy="21" r="7.5" stroke="#E2E8F0" stroke-width="2.5" fill="none"/>
        <rect x="31" y="27" width="34" height="62" rx="7" fill="${s.flBody}" stroke="${s.flBand}" stroke-width="2"/>
        <rect x="32" y="47" width="32" height="14" fill="${s.flBand}"/>
        <circle cx="39" cy="36" r="2.6" fill="#0F172A"/><circle cx="48" cy="36" r="2.6" fill="#0F172A"/><circle cx="57" cy="36" r="2.6" fill="#0F172A"/>
        <circle cx="39" cy="74" r="2.6" fill="#0F172A"/><circle cx="48" cy="74" r="2.6" fill="#0F172A"/><circle cx="57" cy="74" r="2.6" fill="#0F172A"/>
      </svg>`;
    }
    if (g.id === 'smoke') {
      // Tall grey metallic cylinder + white/silver markings + flat cap + pin facing player
      return `<svg viewBox="0 0 96 104" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
        <rect x="34" y="16" width="28" height="8" rx="2" fill="#475569" stroke="${s.smBand}" stroke-width="1.5"/>
        <rect x="43" y="10" width="10" height="8" rx="2" fill="#334155"/>
        <circle cx="48" cy="24" r="7" stroke="#F8FAFC" stroke-width="2.5" fill="none"/>
        <rect x="31" y="24" width="34" height="68" rx="5" fill="${s.smBody}" stroke="${s.smBand}" stroke-width="2"/>
        <rect x="32" y="34" width="32" height="6" fill="${s.smBand}" opacity="0.9"/>
        <rect x="32" y="72" width="32" height="5" fill="${s.smBand}" opacity="0.8"/>
        <rect x="38" y="48" width="20" height="4" rx="1.5" fill="${s.smBand}" opacity="0.7"/>
        <rect x="40" y="56" width="16" height="3.5" rx="1.5" fill="${s.smBand}" opacity="0.55"/>
      </svg>`;
    }
    // Molotov: green glass bottle + worn label + amber liquid + cloth wick + bright flame!
    return `<svg viewBox="0 0 96 104" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
      <path d="M48 4 C56 14 58 22 48 27 C38 22 40 14 48 4 Z" fill="${s.molFlame}"/>
      <path d="M48 11 C52 16 53 21 48 25 C43 21 44 16 48 11 Z" fill="#FEF08A"/>
      <path d="M44 25 L52 25 L50 38 L46 38 Z" fill="#E2E8F0"/>
      <path d="M42 32 L54 32 L55 46 L65 56 L65 89 C65 93 61 95 48 95 C35 95 31 93 31 89 L31 56 L41 46 Z" fill="${s.molGlass}" stroke="${s.molFlame}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M33 66 L63 66 L63 89 C63 91 58 93 48 93 C38 93 33 91 33 89 Z" fill="${s.molLiquid}" opacity="0.82"/>
      <rect x="34" y="59" width="28" height="16" rx="2" fill="${s.molLabel}" opacity="0.92"/>
      <line x1="38" y1="65" x2="58" y2="65" stroke="#451A03" stroke-width="2"/>
      <line x1="40" y1="70" x2="54" y2="70" stroke="#78350F" stroke-width="1.6"/>
      <path d="M37 57 L37 84" stroke="rgba(255,255,255,0.38)" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  }

  function getCharSvg(charId) {
    const c = getCharById(charId);
    const glow = c.neonVisor ? `filter:drop-shadow(0 0 6px ${c.visor})` : '';
    let headArt = '';
    if (c.headType === 'crown') {
      headArt = `
        <circle cx="48" cy="27" r="11" fill="#FDE1C3"/>
        <path d="M36 18 L39 8 L45 14 L48 6 L51 14 L57 8 L60 18 Z" fill="#FACC15" stroke="#FEF08A" stroke-width="1.4"/>
        <path d="M40 32 Q48 39 56 32 L54 38 L42 38 Z" fill="#B45309"/>
        <circle cx="44" cy="26" r="1.6" fill="#0F172A"/>
        <circle cx="52" cy="26" r="1.6" fill="#0F172A"/>`;
    } else if (c.headType === 'pumpkin') {
      headArt = `
        <ellipse cx="48" cy="26" rx="13" ry="11" fill="#F97316" stroke="#EA580C" stroke-width="1.6"/>
        <rect x="46" y="11" width="4" height="5" rx="1" fill="#15803D"/>
        <polygon points="41,24 45,21 46,26" fill="#FEF08A"/>
        <polygon points="55,24 51,21 50,26" fill="#FEF08A"/>
        <path d="M40 30 L44 33 L48 30 L52 33 L56 30" stroke="#FEF08A" stroke-width="2" stroke-linecap="round"/>`;
    } else if (c.headType === 'hood') {
      headArt = `
        <path d="M34 36 C34 18 40 12 48 12 C56 12 62 18 62 36 Z" fill="${c.suit}" stroke="${c.accent}" stroke-width="1.6"/>
        <ellipse cx="48" cy="26" rx="8" ry="6" fill="#090D16"/>
        <rect x="41" y="24" width="14" height="4" rx="2" fill="${c.visor}" style="${glow}"/>`;
    } else {
      headArt = `
        <rect x="36" y="13" width="24" height="22" rx="10" fill="${c.armor}" stroke="${c.accent}" stroke-width="1.6"/>
        <rect x="40" y="20" width="16" height="7" rx="3" fill="${c.visor}" style="${glow}"/>
        <rect x="43" y="29" width="10" height="4" rx="1.5" fill="#0F172A"/>`;
    }
    return `<svg viewBox="0 0 96 108" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="48" cy="99" rx="22" ry="5" fill="rgba(0,0,0,0.45)"/>
      <rect x="33" y="68" width="12" height="28" rx="4" fill="${c.suit}" stroke="${c.accent}" stroke-width="1.2"/>
      <rect x="51" y="68" width="12" height="28" rx="4" fill="${c.suit}" stroke="${c.accent}" stroke-width="1.2"/>
      <path d="M26 42 C26 37 33 35 48 35 C63 35 70 37 70 42 L67 72 L29 72 Z" fill="${c.suit}" stroke="${c.accent}" stroke-width="1.6"/>
      <rect x="34" y="41" width="28" height="24" rx="5" fill="${c.armor}" stroke="${c.accent}" stroke-width="1.4"/>
      <rect x="39" y="47" width="18" height="5" rx="2" fill="${c.accent}"/>
      <rect x="20" y="42" width="10" height="24" rx="4" fill="${c.armor}" stroke="${c.accent}" stroke-width="1.4"/>
      <rect x="66" y="42" width="10" height="24" rx="4" fill="${c.armor}" stroke="${c.accent}" stroke-width="1.4"/>
      ${headArt}
    </svg>`;
  }

  function getGloveSvg(gloveId) {
    const g = getGloveById(gloveId);
    const uid = 'glv' + (svgUid++);
    const glow = g.neon ? `filter:drop-shadow(0 0 7px ${g.accent})` : '';
    const sleeve = g.sleeve || g.main;
    return `<svg viewBox="0 0 120 90" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
      <defs>
        <linearGradient id="${uid}m" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${g.trim}"/>
          <stop offset="55%" stop-color="${g.main}"/>
          <stop offset="100%" stop-color="${sleeve}"/>
        </linearGradient>
      </defs>
      <!-- Left Armored Tactical Glove -->
      <path d="M16 54 L18 22 L25 22 L26 35 L29 14 L36 14 L37 33 L40 16 L47 18 L46 37 L51 28 L57 32 L51 54 L48 76 L20 76 L16 54 Z" fill="url(#${uid}m)" stroke="${g.accent}" stroke-width="2" stroke-linejoin="round"/>
      <rect x="20" y="38" width="27" height="9" rx="3" fill="${g.trim}" stroke="${g.accent}" stroke-width="1.4"/>
      <circle cx="25" cy="42.5" r="2.1" fill="${g.accent}"/>
      <circle cx="33.5" cy="42.5" r="2.1" fill="${g.accent}"/>
      <circle cx="42" cy="42.5" r="2.1" fill="${g.accent}"/>
      <rect x="20" y="61" width="28" height="6" rx="2" fill="${g.accent}"/>
      <rect x="20" y="70" width="28" height="4" rx="1.5" fill="${g.trim}"/>
      <!-- Right Armored Tactical Glove -->
      <path d="M104 54 L102 22 L95 22 L94 35 L91 14 L84 14 L83 33 L80 16 L73 18 L74 37 L69 28 L63 32 L69 54 L72 76 L100 76 L104 54 Z" fill="url(#${uid}m)" stroke="${g.accent}" stroke-width="2" stroke-linejoin="round"/>
      <rect x="73" y="38" width="27" height="9" rx="3" fill="${g.trim}" stroke="${g.accent}" stroke-width="1.4"/>
      <circle cx="78" cy="42.5" r="2.1" fill="${g.accent}"/>
      <circle cx="86.5" cy="42.5" r="2.1" fill="${g.accent}"/>
      <circle cx="95" cy="42.5" r="2.1" fill="${g.accent}"/>
      <rect x="72" y="61" width="28" height="6" rx="2" fill="${g.accent}"/>
      <rect x="72" y="70" width="28" height="4" rx="1.5" fill="${g.trim}"/>
    </svg>`;
  }

  function getCaseSvg(caseId) {
    const c = getCaseById(caseId);
    return `<svg viewBox="0 0 120 104" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 6px 16px ${c.accent}66)">
      <ellipse cx="60" cy="92" rx="44" ry="8" fill="rgba(0,0,0,0.45)"/>
      <polygon points="18,40 60,22 102,40 60,58" fill="${c.lid}" stroke="${c.accent}" stroke-width="2.4" stroke-linejoin="round"/>
      <polygon points="18,40 60,58 60,88 18,70" fill="${c.body}" stroke="${c.accent}" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="102,40 60,58 60,88 102,70" fill="#0F172A" stroke="${c.accent}" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="102,40 60,58 60,88 102,70" fill="${c.body}" opacity="0.65"/>
      <path d="M26 44 L54 56 M66 56 L94 44 M26 60 L54 72 M66 72 L94 60" stroke="${c.accent}" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>
      <rect x="52" y="51" width="16" height="16" rx="3" fill="#0F172A" stroke="#FEF08A" stroke-width="2"/>
      <circle cx="60" cy="59" r="3.5" fill="#FDE047"/>
      <path d="M45 31 L60 25 L75 31" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity="0.8"/>
    </svg>`;
  }

  function getMarketItemMeta(kind, itemId, extraId) {
    if (kind === 'weaponSkin') {
      const sk = getSkinById(itemId);
      const previewW = (extraId && WEAPONS.some(w => w.id === extraId)) ? extraId : 'ak47';
      return {
        title: sk.name,
        subtitle: 'Скин на все 23 оружия',
        kindLabel: 'Скин оружия',
        rarity: sk.rarity || 'common',
        art: getWeaponSvg(previewW, sk.id)
      };
    }
    if (kind === 'knife') {
      const k = getKnifeById(itemId);
      const fin = getKnifeFinishById(extraId || k.defaultFinish);
      return {
        title: `${k.name} | ${fin.name}`,
        subtitle: k.animLabel,
        kindLabel: 'Нож',
        rarity: k.rarity || 'rare',
        art: getKnifeSvg(k.id, fin.id)
      };
    }
    if (kind === 'knifeFinish') {
      const fin = getKnifeFinishById(itemId);
      return {
        title: fin.name,
        subtitle: 'Отделка для любого ножа',
        kindLabel: 'Скин ножа',
        rarity: fin.rarity || 'rare',
        art: getKnifeSvg('knf_karambit', fin.id)
      };
    }
    if (kind === 'glove') {
      const g = getGloveById(itemId);
      return {
        title: g.name,
        subtitle: 'Тактические перчатки 3D',
        kindLabel: 'Перчатки',
        rarity: g.rarity || 'common',
        art: getGloveSvg(g.id)
      };
    }
    if (kind === 'grenadeSkin') {
      const gs = getGrenadeSkinById(itemId);
      return {
        title: gs.name,
        subtitle: 'Скин для всех 4 гранат',
        kindLabel: 'Скин гранат',
        rarity: gs.rarity || 'rare',
        art: getGrenadeSvg('he', gs.id)
      };
    }
    const c = getCharById(itemId);
    return {
      title: c.name,
      subtitle: 'Скин бойца 3D',
      kindLabel: 'Боец',
      rarity: c.rarity || 'common',
      art: getCharSvg(c.id)
    };
  }

  return {
    RARITIES, WEAPONS, WEAPON_CLASSIC_PALETTES, WEAPON_SKINS, KNIVES, KNIFE_FINISHES,
    GRENADES, GRENADE_SKINS, CHARACTER_SKINS, GLOVE_SKINS, CASES, MAPS, MODES,
    ARMS_RACE_LADDER, BOT_NAMES_BLUE, BOT_NAMES_RED,
    createDefaultState,
    getWeaponById, getSkinById, getResolvedWeaponPalette, getCharById, getGloveById,
    getKnifeById, getKnifeFinishById, getGrenadeById, getGrenadeSkinById,
    getCaseById, isStarterCosmetic, findCaseForDrop, getMapById, getModeById,
    getMarketItemMeta,
    getWeaponSvg, getCharSvg, getGloveSvg, getKnifeSvg, getGrenadeSvg, getCaseSvg
  };
})();
