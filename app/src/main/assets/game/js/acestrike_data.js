/* AceStrike 3D — Weapons, Skins, Cases, Shop, Maps & Crisp Vector Art */
window.AceStrikeData = (function () {
  const RARITIES = {
    common: { id: 'common', label: 'Обычный', color: '#38BDF8', glow: 'rgba(56,189,248,0.45)' },
    rare: { id: 'rare', label: 'Редкий', color: '#A855F7', glow: 'rgba(168,85,247,0.55)' },
    epic: { id: 'epic', label: 'Эпический', color: '#F59E0B', glow: 'rgba(245,158,11,0.58)' },
    legendary: { id: 'legendary', label: 'Легендарный', color: '#EF4444', glow: 'rgba(239,68,68,0.65)' },
    mythic: { id: 'mythic', label: 'Мифический', color: '#E879F9', glow: 'rgba(232,121,249,0.72)' }
  };

  const WEAPONS = [
    {
      id: 'm4a1', name: 'M4A1', slot: 'primary', type: 'rifle', sound: 'rifle',
      damage: 28, rpm: 650, accuracy: 84, range: 82, magSize: 30, reserve: 90,
      reloadTime: 1.75, spread: 0.016, adsSpread: 0.005, recoil: 0.022, adsFov: 38,
      costCoins: 0, costGems: 0, rarity: 'common', defaultSkin: 'cyber_blue',
      desc: 'Универсальная штурмовая винтовка спецназа с высокой точностью.'
    },
    {
      id: 'ak47', name: 'AK-47', slot: 'primary', type: 'rifle', sound: 'rifle',
      damage: 36, rpm: 560, accuracy: 74, range: 86, magSize: 30, reserve: 90,
      reloadTime: 1.9, spread: 0.022, adsSpread: 0.007, recoil: 0.032, adsFov: 38,
      costCoins: 2400, costGems: 0, rarity: 'rare', defaultSkin: 'night_smoke',
      desc: 'Мощнейший автомат с высоким уроном в голову и узнаваемой отдачей.'
    },
    {
      id: 'awp', name: 'AWP', slot: 'primary', type: 'sniper', sound: 'sniper',
      damage: 108, rpm: 54, accuracy: 98, range: 100, magSize: 10, reserve: 30,
      reloadTime: 2.35, spread: 0.035, adsSpread: 0.001, recoil: 0.08, adsFov: 18,
      costCoins: 4800, costGems: 0, rarity: 'epic', defaultSkin: 'gold_dragon',
      desc: 'Легендарная снайперская винтовка — один точный выстрел решает исход.'
    },
    {
      id: 'famas', name: 'Famas', slot: 'primary', type: 'rifle', sound: 'rifle',
      damage: 25, rpm: 790, accuracy: 80, range: 74, magSize: 25, reserve: 75,
      reloadTime: 1.65, spread: 0.018, adsSpread: 0.006, recoil: 0.019, adsFov: 39,
      costCoins: 1800, costGems: 0, rarity: 'rare', defaultSkin: 'crimson_fury',
      desc: 'Компактная винтовка булл-пап с ураганной скорострельностью.'
    },
    {
      id: 'deagle', name: 'Deagle', slot: 'secondary', type: 'pistol', sound: 'pistol',
      damage: 56, rpm: 240, accuracy: 86, range: 68, magSize: 7, reserve: 35,
      reloadTime: 1.45, spread: 0.019, adsSpread: 0.005, recoil: 0.045, adsFov: 44,
      costCoins: 1400, costGems: 0, rarity: 'rare', defaultSkin: 'chrome_steel',
      desc: 'Крупнокалиберный пистолет, пробивающий броню с двух попаданий.'
    },
    {
      id: 'glock', name: 'Glock', slot: 'secondary', type: 'pistol', sound: 'pistol',
      damage: 19, rpm: 440, accuracy: 78, range: 54, magSize: 20, reserve: 80,
      reloadTime: 1.25, spread: 0.02, adsSpread: 0.008, recoil: 0.014, adsFov: 45,
      costCoins: 0, costGems: 0, rarity: 'common', defaultSkin: 'tactical_dark',
      desc: 'Надёжный стартовый пистолет с ёмким магазином на 20 патронов.'
    },
    {
      id: 'p90', name: 'P90', slot: 'primary', type: 'smg', sound: 'rifle',
      damage: 21, rpm: 880, accuracy: 72, range: 58, magSize: 50, reserve: 150,
      reloadTime: 1.85, spread: 0.024, adsSpread: 0.01, recoil: 0.015, adsFov: 42,
      costCoins: 2900, costGems: 0, rarity: 'rare', defaultSkin: 'cyber_blue',
      desc: 'Штурмовой ПП с магазином на 50 патронов — король ближнего боя.'
    },
    {
      id: 'm4a1s', name: 'M4A1-S', slot: 'primary', type: 'rifle', sound: 'silenced',
      damage: 31, rpm: 630, accuracy: 93, range: 88, magSize: 25, reserve: 75,
      reloadTime: 1.6, spread: 0.011, adsSpread: 0.003, recoil: 0.015, adsFov: 36,
      costCoins: 3600, costGems: 0, rarity: 'epic', defaultSkin: 'arctic_frost',
      desc: 'Бесшумный карабин с глушителем и лазерной кучностью стрельбы.'
    }
  ];

  const WEAPON_SKINS = [
    { id: 'tactical_dark', name: 'Тактик Графит', rarity: 'common', body: '#1E293B', trim: '#475569', accent: '#94A3B8', neon: false, rainbow: false, costCoins: 0, costGems: 0 },
    { id: 'cyber_blue', name: 'Неон Шторм', rarity: 'rare', body: '#0F172A', trim: '#1E3A8A', accent: '#38BDF8', neon: true, rainbow: false, costCoins: 1500, costGems: 0 },
    { id: 'night_smoke', name: 'Ночной Дым', rarity: 'epic', body: '#1A102E', trim: '#4C1D95', accent: '#D946EF', neon: true, rainbow: false, costCoins: 3200, costGems: 25 },
    { id: 'crimson_fury', name: 'Алая Ярость', rarity: 'rare', body: '#1C1917', trim: '#7F1D1D', accent: '#EF4444', neon: true, rainbow: false, costCoins: 2200, costGems: 0 },
    { id: 'gold_dragon', name: 'Золотой Охотник', rarity: 'epic', body: '#78350F', trim: '#D97706', accent: '#FACC15', neon: false, rainbow: false, costCoins: 4500, costGems: 35 },
    { id: 'chrome_steel', name: 'Хром Тактик', rarity: 'common', body: '#334155', trim: '#94A3B8', accent: '#F8FAFC', neon: false, rainbow: false, costCoins: 1200, costGems: 0 },
    { id: 'emerald_venom', name: 'Яд Гадюки', rarity: 'epic', body: '#062C22', trim: '#065F46', accent: '#10B981', neon: true, rainbow: false, costCoins: 3400, costGems: 28 },
    { id: 'arctic_frost', name: 'Ледяной Шторм', rarity: 'rare', body: '#CBD5E1', trim: '#64748B', accent: '#22D3EE', neon: true, rainbow: false, costCoins: 2600, costGems: 0 },
    { id: 'hyper_plasma', name: 'Гипер Плазма', rarity: 'mythic', body: '#1E1B4B', trim: '#7E22CE', accent: '#00F5FF', neon: true, rainbow: true, costCoins: 0, costGems: 85 }
  ];

  const CHARACTER_SKINS = [
    {
      id: 'specops_blue', name: 'Спецназ Синий', rarity: 'common',
      suit: '#182235', armor: '#0F172A', accent: '#2563EB', visor: '#38BDF8', headType: 'helmet', neonVisor: true,
      costCoins: 0, costGems: 0
    },
    {
      id: 'desert_trooper', name: 'Пустынный Боец', rarity: 'common',
      suit: '#A68A64', armor: '#7F5539', accent: '#DDB892', visor: '#F59E0B', headType: 'helmet', neonVisor: false,
      costCoins: 1800, costGems: 0
    },
    {
      id: 'arctic_trooper', name: 'Арктик Штурм', rarity: 'rare',
      suit: '#E2E8F0', armor: '#CBD5E1', accent: '#2563EB', visor: '#0EA5E9', headType: 'helmet', neonVisor: true,
      costCoins: 2800, costGems: 0
    },
    {
      id: 'crimson_shadow', name: 'Алый Призрак', rarity: 'rare',
      suit: '#18181B', armor: '#27272A', accent: '#DC2626', visor: '#EF4444', headType: 'helmet', neonVisor: true,
      costCoins: 3200, costGems: 25
    },
    {
      id: 'stealth_hood', name: 'Ночной Ассасин', rarity: 'epic',
      suit: '#111827', armor: '#1F2937', accent: '#FACC15', visor: '#38BDF8', headType: 'hood', neonVisor: true,
      costCoins: 4200, costGems: 35
    },
    {
      id: 'royal_king', name: 'Король Арены', rarity: 'epic',
      suit: '#991B1B', armor: '#F8FAFC', accent: '#FACC15', visor: '#FDE047', headType: 'crown', neonVisor: false,
      costCoins: 5500, costGems: 50
    },
    {
      id: 'pumpkin_reaper', name: 'Тыква Жнец', rarity: 'legendary',
      suit: '#14532D', armor: '#EA580C', accent: '#F97316', visor: '#FEF08A', headType: 'pumpkin', neonVisor: true,
      costCoins: 6800, costGems: 65
    },
    {
      id: 'neon_cyber', name: 'Кибер Неон', rarity: 'mythic',
      suit: '#1E1038', armor: '#4C1D95', accent: '#D946EF', visor: '#22D3EE', headType: 'cyber', neonVisor: true,
      costCoins: 0, costGems: 95
    }
  ];

  const GLOVE_SKINS = [
    { id: 'glv_tactical', name: 'Тактик Чёрные', rarity: 'common', main: '#1E293B', trim: '#475569', accent: '#94A3B8', neon: false, costCoins: 0, costGems: 0 },
    { id: 'glv_neon_blue', name: 'Неон Синие', rarity: 'rare', main: '#0F172A', trim: '#1D4ED8', accent: '#38BDF8', neon: true, costCoins: 1600, costGems: 0 },
    { id: 'glv_crimson', name: 'Алый Карбон', rarity: 'epic', main: '#18181B', trim: '#991B1B', accent: '#EF4444', neon: true, costCoins: 2800, costGems: 20 },
    { id: 'glv_gold', name: 'Золотой Титан', rarity: 'legendary', main: '#451A03', trim: '#D97706', accent: '#FDE047', neon: false, costCoins: 4500, costGems: 40 }
  ];

  const KNIFE_SKINS = [
    { id: 'knf_bayonet', name: 'Штык-Нож', rarity: 'common', blade: '#CBD5E1', handle: '#1E293B', edge: '#F8FAFC', neon: false, damage: 65, costCoins: 0, costGems: 0 },
    { id: 'knf_karambit', name: 'Керамбит Неон', rarity: 'epic', blade: '#0F172A', handle: '#1E3A8A', edge: '#38BDF8', neon: true, damage: 75, costCoins: 3500, costGems: 30 },
    { id: 'knf_butterfly', name: 'Бабочка Золото', rarity: 'legendary', blade: '#FACC15', handle: '#78350F', edge: '#FEF9C3', neon: false, damage: 80, costCoins: 5500, costGems: 55 },
    { id: 'knf_cyber', name: 'Кибер Клинок', rarity: 'mythic', blade: '#4C1D95', handle: '#0F172A', edge: '#E879F9', neon: true, damage: 85, costCoins: 0, costGems: 80 }
  ];

  const CASES = [
    {
      id: 'common_case', name: 'Обычный Кейс', subtitle: 'Скины оружия и бойцов',
      costCoins: 1000, costGems: 0, accent: '#38BDF8', body: '#1D4ED8', lid: '#2563EB', rarity: 'common',
      pool: [
        { type: 'skin', weaponId: 'm4a1', skinId: 'cyber_blue', weight: 28, rarity: 'rare' },
        { type: 'skin', weaponId: 'deagle', skinId: 'chrome_steel', weight: 26, rarity: 'common' },
        { type: 'skin', weaponId: 'famas', skinId: 'crimson_fury', weight: 20, rarity: 'rare' },
        { type: 'skin', weaponId: 'ak47', skinId: 'night_smoke', weight: 12, rarity: 'epic' },
        { type: 'char', charId: 'desert_trooper', weight: 10, rarity: 'common' },
        { type: 'coins', amount: 1600, label: '1 600 монет', weight: 4, rarity: 'epic' }
      ]
    },
    {
      id: 'rare_case', name: 'Редкий Кейс', subtitle: 'Повышенный шанс Эпика',
      costCoins: 2500, costGems: 0, accent: '#D946EF', body: '#6D28D9', lid: '#7C3AED', rarity: 'rare',
      pool: [
        { type: 'skin', weaponId: 'ak47', skinId: 'night_smoke', weight: 26, rarity: 'epic' },
        { type: 'skin', weaponId: 'm4a1s', skinId: 'arctic_frost', weight: 22, rarity: 'rare' },
        { type: 'skin', weaponId: 'p90', skinId: 'emerald_venom', weight: 18, rarity: 'epic' },
        { type: 'char', charId: 'crimson_shadow', weight: 14, rarity: 'rare' },
        { type: 'char', charId: 'stealth_hood', weight: 10, rarity: 'epic' },
        { type: 'knife', knifeId: 'knf_karambit', weight: 6, rarity: 'epic' },
        { type: 'skin', weaponId: 'awp', skinId: 'gold_dragon', weight: 4, rarity: 'legendary' }
      ]
    },
    {
      id: 'epic_case', name: 'Эпический Кейс', subtitle: 'Ножи, AWP и Кибер-Скины',
      costCoins: 5000, costGems: 0, accent: '#FACC15', body: '#B45309', lid: '#D97706', rarity: 'epic',
      pool: [
        { type: 'skin', weaponId: 'awp', skinId: 'gold_dragon', weight: 22, rarity: 'epic' },
        { type: 'skin', weaponId: 'ak47', skinId: 'night_smoke', weight: 18, rarity: 'epic' },
        { type: 'char', charId: 'royal_king', weight: 16, rarity: 'epic' },
        { type: 'char', charId: 'pumpkin_reaper', weight: 14, rarity: 'legendary' },
        { type: 'knife', knifeId: 'knf_butterfly', weight: 10, rarity: 'legendary' },
        { type: 'char', charId: 'neon_cyber', weight: 8, rarity: 'mythic' },
        { type: 'skin', weaponId: 'm4a1', skinId: 'hyper_plasma', weight: 7, rarity: 'mythic' },
        { type: 'knife', knifeId: 'knf_cyber', weight: 5, rarity: 'mythic' }
      ]
    }
  ];

  const MAPS = [
    {
      id: 'dust_citadel',
      name: 'Пыльная Цитадель',
      subtitle: 'Пустынная база с ящиками и арками',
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
      subtitle: 'Контейнеры, ангары и ближний бой',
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
    }
  ];

  const MODES = [
    { id: 'tdm', name: 'Командный Бой 5v5', short: '5v5 TDM', targetKills: 35, durationSec: 270 },
    { id: 'ffa', name: 'Каждый за себя', short: 'FFA', targetKills: 25, durationSec: 240 }
  ];

  const BOT_NAMES_BLUE = ['Ветерок', 'Сокол_77', 'КобраPro', 'Шторм99', 'Тактик_X', 'Альфа_One'];
  const BOT_NAMES_RED = ['Player_777', 'ProGamer', 'ShadowFox', 'Viper_KZ', 'Reaper99', 'Ghost_RU', 'SnipeKing'];

  function createDefaultState() {
    return {
      coins: 3500,
      gems: 80,
      xp: 0,
      level: 1,
      kills: 0,
      deaths: 0,
      wins: 0,
      vip: false,
      grenades: 4,
      medkits: 2,
      ownedWeapons: ['m4a1', 'glock'],
      ownedWeaponSkins: ['tactical_dark', 'cyber_blue'],
      equippedPrimary: 'm4a1',
      equippedSecondary: 'glock',
      weaponSkinMap: { m4a1: 'cyber_blue', glock: 'tactical_dark' },
      ownedChars: ['specops_blue'],
      equippedChar: 'specops_blue',
      ownedGloves: ['glv_tactical', 'glv_neon_blue'],
      equippedGlove: 'glv_neon_blue',
      ownedKnives: ['knf_bayonet'],
      equippedKnife: 'knf_bayonet',
      selectedMap: 'dust_citadel',
      selectedMode: 'tdm',
      settings: {
        sensitivity: 1.0,
        autoFire: false,
        crosshairColor: '#FFFFFF'
      },
      lastDailyBonusTs: 0
    };
  }

  function getWeaponById(id) { return WEAPONS.find(w => w.id === id) || WEAPONS[0]; }
  function getSkinById(id) { return WEAPON_SKINS.find(s => s.id === id) || WEAPON_SKINS[0]; }
  function getCharById(id) { return CHARACTER_SKINS.find(c => c.id === id) || CHARACTER_SKINS[0]; }
  function getGloveById(id) { return GLOVE_SKINS.find(g => g.id === id) || GLOVE_SKINS[0]; }
  function getKnifeById(id) { return KNIFE_SKINS.find(k => k.id === id) || KNIFE_SKINS[0]; }
  function getCaseById(id) { return CASES.find(c => c.id === id) || CASES[0]; }
  function getMapById(id) { return MAPS.find(m => m.id === id) || MAPS[0]; }
  function getModeById(id) { return MODES.find(m => m.id === id) || MODES[0]; }

  /* ==================== CRISP VECTOR ART GENERATORS ==================== */
  function getWeaponSvg(weaponId, skinId) {
    const w = getWeaponById(weaponId);
    const sk = getSkinById(skinId || w.defaultSkin);
    const body = sk.body;
    const trim = sk.trim;
    const acc = sk.accent;
    const glow = sk.neon ? `filter:drop-shadow(0 0 5px ${acc})` : '';

    if (w.id === 'awp') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
        <rect x="112" y="29" width="60" height="5" rx="2" fill="#94A3B8"/>
        <rect x="166" y="27" width="9" height="9" rx="1.5" fill="${trim}"/>
        <path d="M12 45 L44 33 L118 33 L122 42 L88 45 L82 58 L70 58 L73 45 L46 47 L22 57 L10 55 Z" fill="${body}" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M48 35 L112 35 L108 41 L50 42 Z" fill="${trim}"/>
        <path d="M58 37 L74 37 L68 41 L52 41 Z M82 37 L100 37 L96 41 L78 41 Z" fill="${acc}"/>
        <rect x="52" y="18" width="44" height="8" rx="3" fill="#0F172A" stroke="${acc}" stroke-width="1.5"/>
        <rect x="64" y="26" width="5" height="7" fill="#475569"/>
        <rect x="82" y="26" width="5" height="7" fill="#475569"/>
        <rect x="46" y="17" width="8" height="10" rx="2" fill="${trim}"/>
        <rect x="94" y="17" width="10" height="10" rx="2" fill="${trim}"/>
        <path d="M90 44 L94 60 L105 58 L100 44 Z" fill="#0F172A" stroke="${acc}" stroke-width="1.2"/>
      </svg>`;
    }
    if (w.id === 'ak47') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
        <rect x="120" y="28" width="48" height="5.5" rx="2" fill="#64748B"/>
        <rect x="122" y="23" width="24" height="4" rx="1.5" fill="${trim}"/>
        <path d="M14 48 L48 34 L50 28 L122 28 L124 40 L94 42 L68 42 L58 58 L46 56 L51 42 L18 55 Z" fill="${body}" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M54 31 L116 31 L114 38 L54 39 Z" fill="${trim}"/>
        <path d="M62 33 L82 33 L76 38 L58 38 Z M92 33 L112 33 L108 38 L88 38 Z" fill="${acc}"/>
        <path d="M84 41 C87 52 94 60 104 65 L114 60 C105 55 100 48 98 40 Z" fill="${body}" stroke="${acc}" stroke-width="1.6"/>
        <rect x="76" y="23" width="16" height="5" rx="1.5" fill="${acc}"/>
      </svg>`;
    }
    if (w.id === 'famas') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
        <rect x="126" y="31" width="40" height="5" rx="2" fill="#94A3B8"/>
        <path d="M24 31 L128 31 L130 46 L106 46 L100 62 L88 60 L92 46 L52 46 L48 63 L36 62 L39 48 L22 48 Z" fill="${body}" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M40 20 L114 20 L118 31 L108 31 L106 25 L48 25 L45 31 L36 31 Z" fill="${trim}" stroke="${acc}" stroke-width="1.4"/>
        <path d="M54 34 L120 34 L116 42 L54 42 Z" fill="${trim}"/>
        <path d="M64 36 L86 36 L80 41 L60 41 Z M96 36 L114 36 L110 41 L92 41 Z" fill="${acc}"/>
      </svg>`;
    }
    if (w.id === 'p90') {
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
        <rect x="134" y="34" width="22" height="6" rx="2" fill="#94A3B8"/>
        <path d="M28 32 C32 26 42 26 54 26 L136 28 L140 46 L112 52 L98 46 L72 48 L56 58 L30 56 Z" fill="${body}" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
        <rect x="48" y="27" width="66" height="7" rx="3" fill="${acc}" opacity="0.85"/>
        <rect x="108" y="19" width="22" height="8" rx="2" fill="${trim}" stroke="${acc}" stroke-width="1.4"/>
        <ellipse cx="78" cy="43" rx="10" ry="5" fill="#0B1226"/>
        <ellipse cx="106" cy="43" rx="7" ry="4.5" fill="#0B1226"/>
      </svg>`;
    }
    if (w.id === 'deagle' || w.id === 'glock') {
      const isDeagle = w.id === 'deagle';
      return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
        <path d="M44 24 L${isDeagle ? 136 : 124} 24 L${isDeagle ? 140 : 126} 38 L88 39 L84 46 L76 46 L68 65 L48 64 L54 40 L44 38 Z" fill="${body}" stroke="${acc}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="52" y="27" width="${isDeagle ? 78 : 66}" height="8" rx="2" fill="${trim}"/>
        <path d="M62 29 L${isDeagle ? 122 : 110} 29 L${isDeagle ? 118 : 106} 33 L58 33 Z" fill="${acc}"/>
        <rect x="74" y="39" width="14" height="8" rx="2" fill="#0B1226" stroke="${acc}" stroke-width="1.2"/>
      </svg>`;
    }
    // M4A1 & M4A1-S
    const isSilenced = w.id === 'm4a1s';
    return `<svg viewBox="0 0 180 76" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
      <rect x="122" y="29" width="${isSilenced ? 50 : 38}" height="${isSilenced ? 8 : 5}" rx="2.5" fill="${isSilenced ? '#334155' : '#94A3B8'}" stroke="${isSilenced ? acc : 'none'}" stroke-width="1.2"/>
      <path d="M12 31 L42 31 L46 27 L124 27 L126 41 L100 42 L95 62 L83 61 L86 42 L68 42 L62 59 L51 57 L55 43 L42 43 L12 48 Z" fill="${body}" stroke="${acc}" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="58" y="19" width="28" height="8" rx="2" fill="#0F172A" stroke="${acc}" stroke-width="1.4"/>
      <rect x="64" y="21" width="16" height="4" rx="1" fill="${acc}"/>
      <path d="M52 31 L120 31 L118 38 L52 38 Z" fill="${trim}"/>
      <path d="M60 32 L76 32 L71 37 L55 37 Z M84 32 L102 32 L97 37 L79 37 Z M106 32 L117 32 L114 37 L103 37 Z" fill="${acc}"/>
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
    const glow = g.neon ? `filter:drop-shadow(0 0 6px ${g.accent})` : '';
    return `<svg viewBox="0 0 96 80" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
      <path d="M16 42 L20 20 L27 20 L27 32 L31 16 L38 16 L38 34 L42 24 L47 26 L44 50 L40 62 L20 62 L16 42 Z" fill="${g.main}" stroke="${g.accent}" stroke-width="2" stroke-linejoin="round"/>
      <rect x="20" y="40" width="21" height="8" rx="2" fill="${g.trim}"/>
      <path d="M80 42 L76 20 L69 20 L69 32 L65 16 L58 16 L58 34 L54 24 L49 26 L52 50 L56 62 L76 62 L80 42 Z" fill="${g.main}" stroke="${g.accent}" stroke-width="2" stroke-linejoin="round"/>
      <rect x="55" y="40" width="21" height="8" rx="2" fill="${g.trim}"/>
    </svg>`;
  }

  function getKnifeSvg(knifeId) {
    const k = getKnifeById(knifeId);
    const glow = k.neon ? `filter:drop-shadow(0 0 6px ${k.edge})` : '';
    return `<svg viewBox="0 0 140 70" fill="none" xmlns="http://www.w3.org/2000/svg" style="${glow}">
      <path d="M18 46 L52 38 L58 46 L22 56 Z" fill="${k.handle}" stroke="${k.edge}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M52 38 C76 30 104 20 128 16 C114 34 90 46 58 46 Z" fill="${k.blade}" stroke="${k.edge}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="52" cy="43" r="3" fill="${k.edge}"/>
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

  return {
    RARITIES, WEAPONS, WEAPON_SKINS, CHARACTER_SKINS, GLOVE_SKINS, KNIFE_SKINS, CASES, MAPS, MODES,
    BOT_NAMES_BLUE, BOT_NAMES_RED,
    createDefaultState,
    getWeaponById, getSkinById, getCharById, getGloveById, getKnifeById, getCaseById, getMapById, getModeById,
    getWeaponSvg, getCharSvg, getGloveSvg, getKnifeSvg, getCaseSvg
  };
})();
