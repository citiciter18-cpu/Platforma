/* Pet Simulator 99 3D MEGA UPDATE — 50 Locations Map, 50 Unique Eggs, 532 Unique Pets (500 Egg Pets + 20 HUGE + 8 TITANIC + 4 MEGA TITANIC) & SVG Visualizers */
window.PS99Data = (function () {

  // 10 Colorful Biomes (5 Locations each = 50 Locations total, inspired directly by the 50 Locations Map!)
  const BIOMES = [
    {
      id: 0, key: 'meadow', name: 'Изумрудный Луг', mapCol: '#22C55E', mapAccent: '#86EFAC',
      zones: ['Стартовый Луг', 'Солнечная Поляна', 'Дубовая Роща', 'Цветущий Холм', 'Лесная Опушка'],
      eggPatterns: ['spotted', 'striped', 'spotted', 'swirl', 'crown'],
      prefixes: ['Луговой', 'Лесной', 'Солнечный', 'Цветочный', 'Изумрудный'],
      palettes: [['#4ADE80', '#16A34A', '#FDE047'], ['#86EFAC', '#22C55E', '#FFFFFF'], ['#FACC15', '#65A30D', '#FEF08A'], ['#34D399', '#059669', '#F472B6'], ['#A3E635', '#15803D', '#FDE047']]
    },
    {
      id: 1, key: 'desert', name: 'Солнечная Пустыня', mapCol: '#F59E0B', mapAccent: '#FDE68A',
      zones: ['Песчаные Дюны', 'Кактусовый Каньон', 'Оазис Миражей', 'Забытая Пирамида', 'Храм Фараона'],
      eggPatterns: ['striped', 'cracked', 'spotted', 'golden', 'crown'],
      prefixes: ['Песчаный', 'Кактусовый', 'Оазисный', 'Фараон', 'Золотой'],
      palettes: [['#FDE047', '#D97706', '#FEF9C3'], ['#FBBF24', '#B45309', '#4ADE80'], ['#F59E0B', '#92400E', '#38BDF8'], ['#FACC15', '#78350F', '#FDE047'], ['#FEF08A', '#D97706', '#FFFFFF']]
    },
    {
      id: 2, key: 'candy', name: 'Конфетный Рай', mapCol: '#F472B6', mapAccent: '#FBCFE8',
      zones: ['Клубничный Торт', 'Леденцовый Лес', 'Карамельная Река', 'Зефирные Облака', 'Сахарный Дворец'],
      eggPatterns: ['swirl', 'spotted', 'striped', 'swirl', 'crown'],
      prefixes: ['Сладкий', 'Леденцовый', 'Карамельный', 'Зефирный', 'Сахарный'],
      palettes: [['#F472B6', '#EC4899', '#FFF1F2'], ['#FB7185', '#BE185D', '#FDE047'], ['#F9A8D4', '#DB2777', '#67E8F9'], ['#FBCFE8', '#F43F5E', '#FEF08A'], ['#FF4FD8', '#A21CAF', '#FFFFFF']]
    },
    {
      id: 3, key: 'jungle', name: 'Тропический Остров', mapCol: '#10B981', mapAccent: '#6EE7B7',
      zones: ['Пальмовый Пляж', 'Бамбуковый Лес', 'Водопад Джунглей', 'Изумрудные Руины', 'Храм Тики'],
      eggPatterns: ['striped', 'spotted', 'swirl', 'cracked', 'dragon'],
      prefixes: ['Пальмовый', 'Тропический', 'Джунглевый', 'Бамбуковый', 'Тики'],
      palettes: [['#34D399', '#047857', '#FACC15'], ['#2DD4BF', '#0F766E', '#FDE047'], ['#10B981', '#065F46', '#38BDF8'], ['#4ADE80', '#166534', '#FB923C'], ['#22C55E', '#14532D', '#F472B6']]
    },
    {
      id: 4, key: 'glacier', name: 'Ледяная Тундра', mapCol: '#38BDF8', mapAccent: '#BAE6FD',
      zones: ['Снежный Перевал', 'Ледяные Пещеры', 'Замёрзшее Озеро', 'Северное Сияние', 'Цитадель Льда'],
      eggPatterns: ['crystal', 'spotted', 'crystal', 'swirl', 'crown'],
      prefixes: ['Снежный', 'Ледяной', 'Морозный', 'Аврора', 'Кристальный'],
      palettes: [['#BAE6FD', '#0284C7', '#FFFFFF'], ['#7DD3FC', '#0369A1', '#E0F2FE'], ['#38BDF8', '#1D4ED8', '#67E8F9'], ['#67E8F9', '#0E7490', '#E879F9'], ['#E0F2FE', '#0284C7', '#00F5FF']]
    },
    {
      id: 5, key: 'volcano', name: 'Огненный Вулкан', mapCol: '#EF4444', mapAccent: '#FDBA74',
      zones: ['Пепельная Долина', 'Лавовые Источники', 'Обсидиановый Мост', 'Кратер Огня', 'Трон Магмы'],
      eggPatterns: ['cracked', 'cracked', 'striped', 'dragon', 'crown'],
      prefixes: ['Огненный', 'Лавовый', 'Магмовый', 'Обсидиановый', 'Инферно'],
      palettes: [['#FB923C', '#9A3412', '#FDE047'], ['#F97316', '#7F1D1D', '#FEF08A'], ['#EF4444', '#450A0A', '#FB923C'], ['#DC2626', '#1C1917', '#FACC15'], ['#FF4500', '#7F1D1D', '#FFFFFF']]
    },
    {
      id: 6, key: 'reef', name: 'Глубокий Риф', mapCol: '#0EA5E9', mapAccent: '#67E8F9',
      zones: ['Коралловая Бухта', 'Жемчужный Риф', 'Затонувший Корабль', 'Дворец Атлантиды', 'Бездна Океана'],
      eggPatterns: ['swirl', 'spotted', 'crystal', 'striped', 'crown'],
      prefixes: ['Коралловый', 'Жемчужный', 'Океанский', 'Атлант', 'Глубоководный'],
      palettes: [['#22D3EE', '#0E7490', '#F472B6'], ['#06B6D4', '#155E75', '#FEF08A'], ['#0EA5E9', '#1E3A8A', '#67E8F9'], ['#38BDF8', '#0C4A6E', '#FACC15'], ['#0284C7', '#0F172A', '#00F5FF']]
    },
    {
      id: 7, key: 'cyber', name: 'Кибер-Мегаполис', mapCol: '#6366F1', mapAccent: '#00F5FF',
      zones: ['Неон-Проспект', 'Кибер-Башня', 'Квантовый Центр', 'Голо-Стадион', 'Ядро Матрицы'],
      eggPatterns: ['circuit', 'circuit', 'crystal', 'circuit', 'crown'],
      prefixes: ['Кибер', 'Неоновый', 'Квантовый', 'Меха', 'Матричный'],
      palettes: [['#38BDF8', '#1E1B4B', '#00F5FF'], ['#818CF8', '#312E81', '#E879F9'], ['#00F5FF', '#0F172A', '#4ADE80'], ['#6366F1', '#1E1B4B', '#FDE047'], ['#22D3EE', '#020617', '#FF3B8D']]
    },
    {
      id: 8, key: 'galaxy', name: 'Аметистовая Галактика', mapCol: '#A855F7', mapAccent: '#E879F9',
      zones: ['Сумеречный Лес', 'Аметистовый Замок', 'Пояс Астероидов', 'Туманность Звёзд', 'Цитадель Космоса'],
      eggPatterns: ['nebula', 'crystal', 'nebula', 'dragon', 'nebula'],
      prefixes: ['Аметистовый', 'Звёздный', 'Астральный', 'Космический', 'Галактический'],
      palettes: [['#A855F7', '#3B0764', '#E879F9'], ['#C084FC', '#4C1D95', '#38BDF8'], ['#9333EA', '#1E1B4B', '#FDE047'], ['#D946EF', '#581C87', '#00F5FF'], ['#7C3AED', '#090720', '#FFFFFF']]
    },
    {
      id: 9, key: 'heaven', name: 'Небесные Врата', mapCol: '#FACC15', mapAccent: '#FEF9C3',
      zones: ['Облачная Лестница', 'Зал Ангелов', 'Солнечный Бастион', 'Алтарь Радуги', 'Золотые Врата Титанов'],
      eggPatterns: ['golden', 'crown', 'golden', 'dragon', 'golden'],
      prefixes: ['Небесный', 'Ангельский', 'Солнечный', 'Божественный', 'Титановый'],
      palettes: [['#FEF08A', '#D97706', '#FFFFFF'], ['#FDE047', '#B45309', '#38BDF8'], ['#FACC15', '#92400E', '#E879F9'], ['#FBBF24', '#78350F', '#00F5FF'], ['#FFFFFF', '#F59E0B', '#FDE047']]
    }
  ];

  // 10 Species Templates per Egg (50 Eggs x 10 Pets = 500 Unique Egg Pets!)
  const SPECIES_POOL = [
    { body: 'cat', ru: 'Кот', rarity: 'Обычный', chance: 22.0, powMul: 1.0 },
    { body: 'dog', ru: 'Пёс', rarity: 'Обычный', chance: 19.0, powMul: 1.15 },
    { body: 'bunny', ru: 'Кролик', rarity: 'Обычный', chance: 16.0, powMul: 1.32 },
    { body: 'panda', ru: 'Панда', rarity: 'Редкий', chance: 13.0, powMul: 1.55 },
    { body: 'fox', ru: 'Лис', rarity: 'Редкий', chance: 10.0, powMul: 1.85 },
    { body: 'axolotl', ru: 'Аксолотль', rarity: 'Эпический', chance: 7.5, powMul: 2.3 },
    { body: 'shark', ru: 'Акула', rarity: 'Эпический', chance: 5.5, powMul: 2.9 },
    { body: 'unicorn', ru: 'Единорог', rarity: 'Легендарный', chance: 3.8, powMul: 3.8 },
    { body: 'dragon', ru: 'Дракон', rarity: 'Мифический', chance: 2.2, powMul: 5.4 },
    { body: 'starfish', ru: 'Хранитель', rarity: 'Секретный', chance: 1.0, powMul: 8.2 }
  ];

  // Extra visual variety for species across zones
  const ALT_BODIES = ['cat', 'dog', 'bunny', 'fox', 'panda', 'mushroom', 'stag', 'jellyfish', 'crab', 'axolotl', 'narwhal', 'shark', 'spider', 'golem', 'starfish', 'dragon', 'bird', 'butterfly', 'unicorn'];
  const ALT_NAMES = ['Кот', 'Пёс', 'Зайка', 'Лис', 'Панда', 'Грибок', 'Олень', 'Медуза', 'Краб', 'Аксолотль', 'Нарвал', 'Акула', 'Паук', 'Голем', 'Звезда', 'Дракон', 'Феникс', 'Бабочка', 'Единорог'];

  const SUB_COLOR_SHIFTS = [
    ['#F59E0B', '#FEF3C7'], ['#38BDF8', '#E0F2FE'], ['#F472B6', '#FCE7F3'], ['#4ADE80', '#DCFCE7'],
    ['#A855F7', '#F3E8FF'], ['#FB7185', '#FFE4E6'], ['#22D3EE', '#CFFAFE'], ['#FACC15', '#FEF9C3'],
    ['#EF4444', '#FEE2E2'], ['#E879F9', '#00F5FF']
  ];

  /* ==================== 20 EXCLUSIVE HUGE PETS ==================== */
  const HUGE_PETS = [
    { id: 'huge_cat', name: 'HUGE Кот 99', body: 'cat', color: '#94A3B8', acc: '#F8FAFC', hugeMul: 1.5, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_gold_cat', name: 'HUGE Золотой Кот', body: 'cat', color: '#FACC15', acc: '#FEF08A', hugeMul: 1.55, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_dog', name: 'HUGE Весёлый Пёс', body: 'dog', color: '#FBBF24', acc: '#FEF3C7', hugeMul: 1.55, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_corge', name: 'HUGE Корги Король', body: 'dog', color: '#F59E0B', acc: '#FFFFFF', hugeMul: 1.6, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_bunny', name: 'HUGE Зефирный Зайка', body: 'bunny', color: '#FBCFE8', acc: '#F472B6', hugeMul: 1.6, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_kitsune', name: 'HUGE Кицунэ Сакуры', body: 'fox', color: '#FF4FD8', acc: '#FEF08A', hugeMul: 1.65, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_panda', name: 'HUGE Император Панда', body: 'panda', color: '#F8FAFC', acc: '#1E293B', hugeMul: 1.65, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_axolotl', name: 'HUGE Кристал-Аксолотль', body: 'axolotl', color: '#67E8F9', acc: '#2563EB', hugeMul: 1.7, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_shark', name: 'HUGE Неон Акула', body: 'shark', color: '#0284C7', acc: '#00F5FF', hugeMul: 1.7, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_narwhal', name: 'HUGE Ледяной Нарвал', body: 'narwhal', color: '#38BDF8', acc: '#FEF08A', hugeMul: 1.75, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_hellrock', name: 'HUGE Адский Камень', body: 'golem', color: '#DC2626', acc: '#FACC15', hugeMul: 1.8, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_phoenix', name: 'HUGE Огненный Феникс', body: 'bird', color: '#EA580C', acc: '#FEF08A', hugeMul: 1.8, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_cyber_cat', name: 'HUGE Кибер-Кот', body: 'cat', color: '#312E81', acc: '#00F5FF', hugeMul: 1.85, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_rainbow_cat', name: 'HUGE Радужный Кот', body: 'cat', color: '#FF3B8D', acc: '#00F5FF', hugeMul: 1.9, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_pegasus', name: 'HUGE Пегас Радуги', body: 'unicorn', color: '#E0F2FE', acc: '#E879F9', hugeMul: 1.9, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_stag', name: 'HUGE Изумрудный Олень', body: 'stag', color: '#10B981', acc: '#FEF08A', hugeMul: 1.95, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_spider', name: 'HUGE Галактик-Паук', body: 'spider', color: '#6D28D9', acc: '#00F5FF', hugeMul: 2.0, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_jelly', name: 'HUGE Космо-Медуза', body: 'jellyfish', color: '#A855F7', acc: '#67E8F9', hugeMul: 2.0, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_dragon', name: 'HUGE Дракон Бездны', body: 'dragon', color: '#4C1D95', acc: '#E879F9', hugeMul: 2.1, rarity: 'HUGE', tier: 'huge', isHuge: true },
    { id: 'huge_angel_dog', name: 'HUGE Ангельский Пёс', body: 'dog', color: '#FEF08A', acc: '#FFFFFF', hugeMul: 2.2, rarity: 'HUGE', tier: 'huge', isHuge: true }
  ];

  /* ==================== 8 EXCLUSIVE TITANIC PETS (RIDEABLE IN 3D!) ==================== */
  const TITANIC_PETS = [
    { id: 'tit_hubert', name: 'TITANIC Кот-Хранитель', body: 'cat', color: '#64748B', acc: '#38BDF8', hugeMul: 3.1, rarity: 'TITANIC', tier: 'titanic', isHuge: true, isTitanic: true },
    { id: 'tit_unicorn', name: 'TITANIC Крылатый Единорог', body: 'unicorn', color: '#FBCFE8', acc: '#FDE047', hugeMul: 3.3, rarity: 'TITANIC', tier: 'titanic', isHuge: true, isTitanic: true },
    { id: 'tit_kitsune', name: 'TITANIC Золотая Кицунэ', body: 'fox', color: '#F59E0B', acc: '#FEF08A', hugeMul: 3.5, rarity: 'TITANIC', tier: 'titanic', isHuge: true, isTitanic: true },
    { id: 'tit_shark', name: 'TITANIC Космо-Акула', body: 'shark', color: '#1E1B4B', acc: '#00F5FF', hugeMul: 3.6, rarity: 'TITANIC', tier: 'titanic', isHuge: true, isTitanic: true },
    { id: 'tit_frost_dragon', name: 'TITANIC Ледяной Дракон', body: 'dragon', color: '#38BDF8', acc: '#E0F2FE', hugeMul: 3.8, rarity: 'TITANIC', tier: 'titanic', isHuge: true, isTitanic: true },
    { id: 'tit_magma_phoenix', name: 'TITANIC Магма-Феникс', body: 'bird', color: '#EF4444', acc: '#FACC15', hugeMul: 4.0, rarity: 'TITANIC', tier: 'titanic', isHuge: true, isTitanic: true },
    { id: 'tit_astral_cat', name: 'TITANIC Астральный Кот', body: 'cat', color: '#7C3AED', acc: '#00F5FF', hugeMul: 4.2, rarity: 'TITANIC', tier: 'titanic', isHuge: true, isTitanic: true },
    { id: 'tit_rainbow_dragon', name: 'TITANIC Радужный Дракон', body: 'dragon', color: '#FF3B8D', acc: '#00F5FF', hugeMul: 4.5, rarity: 'TITANIC', tier: 'titanic', isHuge: true, isTitanic: true }
  ];

  /* ==================== 4 COLOSSAL MEGA TITANIC PETS (RIDEABLE + AOE SPLASH!) ==================== */
  const MEGA_TITANIC_PETS = [
    { id: 'mt_galaxy_dragon', name: 'MEGA TITANIC Дракон Галактики', body: 'dragon', color: '#6366F1', acc: '#38BDF8', hugeMul: 7.0, rarity: 'MEGA TITANIC', tier: 'mega_titanic', isHuge: true, isTitanic: true, isMegaTitanic: true },
    { id: 'mt_nebula_cat', name: 'MEGA TITANIC Космо-Кот 99', body: 'cat', color: '#312E81', acc: '#00F5FF', hugeMul: 7.5, rarity: 'MEGA TITANIC', tier: 'mega_titanic', isHuge: true, isTitanic: true, isMegaTitanic: true },
    { id: 'mt_angel_unicorn', name: 'MEGA TITANIC Ангел Единорог', body: 'unicorn', color: '#F8FAFC', acc: '#E879F9', hugeMul: 8.0, rarity: 'MEGA TITANIC', tier: 'mega_titanic', isHuge: true, isTitanic: true, isMegaTitanic: true },
    { id: 'mt_solar_kitsune', name: 'MEGA TITANIC Солнечная Лиса', body: 'fox', color: '#F59E0B', acc: '#FFFFFF', hugeMul: 9.0, rarity: 'MEGA TITANIC', tier: 'mega_titanic', isHuge: true, isTitanic: true, isMegaTitanic: true }
  ];

  /* ==================== GENERATE ALL 50 LOCATIONS, 50 UNIQUE EGGS & 500 EGG PETS ==================== */
  const ZONES = [];
  const ALL_PETS = [];
  const ALL_PETS_MAP = {};

  for (let zi = 0; zi < 50; zi++) {
    const zoneId = zi + 1;
    const biomeIdx = Math.floor(zi / 5);
    const localIdx = zi % 5;
    const biome = BIOMES[biomeIdx];
    const zoneName = biome.zones[localIdx];
    const prefix = biome.prefixes[localIdx];
    const eggColors = biome.palettes[localIdx];
    const eggPattern = biome.eggPatterns[localIdx];

    // Smooth, rewarding exponential progression across all 50 zones!
    const powScale = Math.pow(1.48, zi);
    const unlockCost = zi === 0 ? 0 : Math.round(900 * Math.pow(1.56, zi - 1));
    const eggCost = Math.round(120 * Math.pow(1.52, zi));
    const hpMin = Math.round(20 * Math.pow(1.46, zi));
    const hpMax = Math.round(90 * Math.pow(1.46, zi));
    const bossHp = Math.round(420 * Math.pow(1.47, zi));
    const coinMul = Math.max(1, Math.round(Math.pow(1.50, zi) * 10) / 10);
    const diamMul = Math.max(1, Math.round(Math.pow(1.22, zi) * 10) / 10);

    const eggPets = [];
    for (let pi = 0; pi < 10; pi++) {
      const sp = SPECIES_POOL[pi];
      // Rotate mid-tier species across zones so all 500 pets look & feel genuinely diverse!
      let body = sp.body;
      let spName = sp.ru;
      if (pi >= 3 && pi <= 7) {
        const altIdx = (zi * 3 + pi * 5) % ALT_BODIES.length;
        body = ALT_BODIES[altIdx];
        spName = ALT_NAMES[altIdx];
      }
      const mix = SUB_COLOR_SHIFTS[(zi + pi) % SUB_COLOR_SHIFTS.length];
      const petColor = pi % 2 === 0 ? eggColors[0] : mix[0];
      const petAcc = pi >= 8 ? eggColors[2] : mix[1];
      const petId = 'ps_z' + zoneId + '_p' + (pi + 1);
      const basePower = Math.max(4, Math.round(4 * powScale * sp.powMul));

      const petObj = {
        id: petId,
        zoneId,
        name: prefix + ' ' + spName,
        body,
        color: petColor,
        acc: petAcc,
        basePower,
        chance: sp.chance,
        rarity: sp.rarity,
        tier: 'normal'
      };
      eggPets.push(petObj);
      ALL_PETS.push(petObj);
      ALL_PETS_MAP[petId] = petObj;
    }

    // Featured Exclusive HUGE, TITANIC, and MEGA TITANIC obtainable from this egg!
    const hugePick = HUGE_PETS[zi % HUGE_PETS.length];
    const titanicPick = TITANIC_PETS[zi % TITANIC_PETS.length];
    const megaPick = MEGA_TITANIC_PETS[zi % MEGA_TITANIC_PETS.length];

    ZONES.push({
      id: zoneId,
      biomeIdx,
      biomeKey: biome.key,
      biomeName: biome.name,
      mapCol: biome.mapCol,
      mapAccent: biome.mapAccent,
      name: zoneName,
      unlockCost,
      hpMin,
      hpMax,
      bossHp,
      coinMul,
      diamMul,
      eggId: 'egg_' + zoneId,
      eggName: 'Яйцо #' + zoneId + ': ' + prefix,
      eggCost,
      eggColors,
      eggPattern,
      pets: eggPets,
      featuredHuge: hugePick,
      featuredTitanic: titanicPick,
      featuredMegaTitanic: megaPick
    });
  }

  // Register Exclusive HUGE (20) + TITANIC (8) + MEGA TITANIC (4) into master 532-pet catalog!
  [...HUGE_PETS, ...TITANIC_PETS, ...MEGA_TITANIC_PETS].forEach(p => {
    p.basePower = p.isMegaTitanic ? 5000 : p.isTitanic ? 1200 : 120;
    ALL_PETS.push(p);
    ALL_PETS_MAP[p.id] = p;
  });

  // Backward-compatibility aliases for older player saves!
  const LEGACY_MAP = {
    ps_cat: 'ps_z1_p1', ps_dog: 'ps_z1_p2', ps_bunny: 'ps_z1_p3', ps_fox: 'ps_z1_p5', ps_huge_cat: 'huge_cat',
    ps_shroom: 'ps_z11_p1', ps_panda: 'ps_z11_p4', ps_moth: 'ps_z12_p6', ps_stag: 'ps_z13_p8', ps_huge_kitsune: 'huge_kitsune',
    ps_jelly: 'ps_z21_p4', ps_crab: 'ps_z21_p5', ps_axolotl: 'ps_z22_p6', ps_narwhal: 'ps_z23_p8', ps_huge_shark: 'huge_shark',
    ps_spider: 'ps_z26_p5', ps_golem: 'ps_z27_p6', ps_phoenix: 'ps_z28_p8', ps_volc_dragon: 'ps_z29_p9', ps_huge_hellrock: 'huge_hellrock',
    ps_starfish: 'ps_z41_p6', ps_unicorn: 'ps_z42_p8', ps_nebula_dragon: 'ps_z44_p9', ps_astral_king: 'ps_z45_p10', ps_huge_titanic: 'tit_astral_cat'
  };
  Object.keys(LEGACY_MAP).forEach(oldId => {
    if (!ALL_PETS_MAP[oldId] && ALL_PETS_MAP[LEGACY_MAP[oldId]]) {
      ALL_PETS_MAP[oldId] = ALL_PETS_MAP[LEGACY_MAP[oldId]];
    }
  });

  /* ==================== UNIQUE SVG ART FOR ALL 50 EGGS & 532 PETS ==================== */
  function getEggSvg(zone) {
    const [c1, c2, c3] = zone.eggColors;
    const pat = zone.eggPattern;
    const gid = 'eg_' + zone.id;
    let decor = '';
    if (pat === 'spotted') {
      decor = `<circle cx="28" cy="36" r="6" fill="${c3}" opacity="0.88"/><circle cx="52" cy="48" r="7" fill="${c3}" opacity="0.88"/><circle cx="34" cy="58" r="5" fill="${c3}" opacity="0.85"/><circle cx="48" cy="28" r="4.5" fill="${c3}" opacity="0.85"/>`;
    } else if (pat === 'striped') {
      decor = `<path d="M18 36 Q40 28 62 36" stroke="${c3}" stroke-width="5" fill="none" opacity="0.9"/><path d="M16 50 Q40 42 64 50" stroke="${c3}" stroke-width="5" fill="none" opacity="0.9"/><path d="M22 63 Q40 57 58 63" stroke="${c3}" stroke-width="4" fill="none" opacity="0.85"/>`;
    } else if (pat === 'cracked') {
      decor = `<polyline points="22,34 34,42 29,52 44,58 55,46 61,54" fill="none" stroke="${c3}" stroke-width="3.5" stroke-linejoin="round"/><polyline points="38,20 44,32 54,36" fill="none" stroke="${c3}" stroke-width="3"/>`;
    } else if (pat === 'crystal') {
      decor = `<polygon points="40,18 52,38 40,56 28,38" fill="${c3}" opacity="0.55"/><polygon points="24,48 34,58 26,68 18,56" fill="#FFFFFF" opacity="0.45"/><polygon points="56,48 62,58 54,66 48,56" fill="#FFFFFF" opacity="0.45"/>`;
    } else if (pat === 'circuit') {
      decor = `<path d="M22 44 H35 V30 H48 M26 58 H44 V46 H58" stroke="${c3}" stroke-width="3" fill="none"/><circle cx="48" cy="30" r="3.5" fill="${c3}"/><circle cx="58" cy="46" r="3.5" fill="${c3}"/><circle cx="26" cy="58" r="3.5" fill="${c3}"/>`;
    } else if (pat === 'nebula') {
      decor = `<ellipse cx="40" cy="44" rx="22" ry="9" transform="rotate(-24 40 44)" fill="none" stroke="${c3}" stroke-width="3.2"/><circle cx="28" cy="30" r="3" fill="#FFFFFF"/><circle cx="54" cy="54" r="3.5" fill="#FEF08A"/><circle cx="46" cy="24" r="2.2" fill="#FFFFFF"/>`;
    } else if (pat === 'swirl') {
      decor = `<path d="M20 44 C26 26, 54 26, 60 44 C54 62, 26 62, 24 48 C26 36, 48 36, 48 46" fill="none" stroke="${c3}" stroke-width="4.2" stroke-linecap="round"/>`;
    } else if (pat === 'dragon') {
      decor = `<path d="M22 44 L31 32 L40 44 L49 32 L58 44" fill="none" stroke="${c3}" stroke-width="4" stroke-linejoin="round"/><path d="M20 56 L30 46 L40 56 L50 46 L60 56" fill="none" stroke="${c3}" stroke-width="3.5"/>`;
    } else {
      decor = `<polygon points="26,24 33,12 40,21 47,12 54,24" fill="#FACC15" stroke="#92400E" stroke-width="2"/><ellipse cx="40" cy="46" rx="18" ry="6" fill="none" stroke="${c3}" stroke-width="3.5"/>`;
    }
    return `<svg viewBox="0 0 80 86" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="${gid}" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>
        </radialGradient>
      </defs>
      <ellipse cx="40" cy="79" rx="22" ry="5" fill="rgba(0,0,0,0.35)"/>
      <path d="M40 10 C22 10 14 35 14 52 C14 68 25 76 40 76 C55 76 66 68 66 52 C66 35 58 10 40 10 Z" fill="url(#${gid})" stroke="#0F172A" stroke-width="3"/>
      ${decor}
      <ellipse cx="29" cy="27" rx="5" ry="9" transform="rotate(-18 29 27)" fill="#FFFFFF" opacity="0.34"/>
    </svg>`;
  }

  function getPetSvg(def, variant) {
    const v = variant || 0;
    const c1 = v === 3 ? '#7C3AED' : v === 2 ? '#FF3B8D' : v === 1 ? '#FACC15' : def.color;
    const c2 = v === 3 ? '#00F5FF' : v === 2 ? '#00F5FF' : v === 1 ? '#FEF08A' : def.acc;
    const stroke = v === 3 ? '#E879F9' : v === 2 ? '#00F5FF' : v === 1 ? '#B45309' : '#0F172A';
    const gid = 'pg_' + def.id + '_' + v;
    const ringCol = def.isMegaTitanic ? '#E879F9' : def.isTitanic ? '#00F5FF' : def.isHuge ? '#FDE047' : '';
    const tagTxt = def.isMegaTitanic ? 'MEGA' : def.isTitanic ? 'TITANIC' : def.isHuge ? 'HUGE' : '';
    const tagBg = def.isMegaTitanic ? '#9333EA' : def.isTitanic ? '#0284C7' : '#D97706';
    const wings = (def.isTitanic || def.isMegaTitanic || def.body === 'dragon' || def.body === 'bird')
      ? `<polygon points="16,38 2,20 6,48" fill="${c2}" stroke="${stroke}" stroke-width="2"/><polygon points="64,38 78,20 74,48" fill="${c2}" stroke="${stroke}" stroke-width="2"/>` : '';
    const crown = (def.isHuge || def.isTitanic || def.isMegaTitanic)
      ? `<polygon points="27,18 32,7 40,15 48,7 53,18" fill="#FACC15" stroke="#78350F" stroke-width="1.8"/>` : '';
    return `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      ${ringCol ? `<circle cx="40" cy="40" r="36" fill="none" stroke="${ringCol}" stroke-width="3" stroke-dasharray="6 4"/>` : ''}
      ${wings}
      <rect x="16" y="18" width="48" height="44" rx="14" fill="url(#${gid})" stroke="${stroke}" stroke-width="3"/>
      <polygon points="18,24 25,9 34,20" fill="${c1}" stroke="${stroke}" stroke-width="2.5"/>
      <polygon points="62,24 55,9 46,20" fill="${c1}" stroke="${stroke}" stroke-width="2.5"/>
      ${crown}
      <circle cx="30" cy="39" r="5" fill="#0F172A"/><circle cx="28.5" cy="37.5" r="1.8" fill="#FFFFFF"/>
      <circle cx="50" cy="39" r="5" fill="#0F172A"/><circle cx="48.5" cy="37.5" r="1.8" fill="#FFFFFF"/>
      <path d="M35 48 Q40 53 45 48" stroke="#0F172A" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      ${tagTxt ? `<rect x="14" y="62" width="52" height="14" rx="7" fill="${tagBg}"/><text x="40" y="72.5" text-anchor="middle" font-family="Russo One,sans-serif" font-size="8.5" fill="#FFF">${tagTxt}</text>` : ''}
    </svg>`;
  }

  /* ==================== GAMEPASSES & HOVERBOARDS (FOR AISIKI) ==================== */
  const GAMEPASSES = [
    { id: 'vip', name: 'VIP Статус', desc: 'x2 Монеты и Алмазы навсегда + Золотой бейдж VIP!', cost: 400, color: '#FACC15', accent: '#FEF08A', tag: 'ХИТ' },
    { id: 'slots15', name: '+15 Питомцев', desc: 'Навсегда +15 слотов отряда (можно до 99 питомцев!)', cost: 800, color: '#E879F9', accent: '#F5D0FE', tag: 'ТОП' },
    { id: 'superLuck', name: 'Супер Удача x3', desc: 'Навсегда x3 к шансу Мифических, Секретных и HUGE!', cost: 800, color: '#4ADE80', accent: '#FEF08A', tag: 'СКИДКА' },
    { id: 'hugeHunter', name: 'Охотник HUGE / TITANIC', desc: 'Навсегда x5 шанс на HUGE, TITANIC и MEGA TITANIC!', cost: 1200, color: '#A855F7', accent: '#00F5FF', tag: 'ЛЕГЕНДА' },
    { id: 'autoHatchPro', name: 'Мега-Инкубатор x15', desc: 'Авто-яйца в 2 раза быстрее + кнопка Открыть x15!', cost: 400, color: '#38BDF8', accent: '#E0F2FE', tag: 'УДОБНО' },
    { id: 'superMagnet', name: 'Супер Магнит', desc: 'Мгновенный сбор всего лута +50% алмазов навсегда!', cost: 350, color: '#06B6D4', accent: '#67E8F9', tag: 'ФАРМ' },
    { id: 'doubleDmg', name: 'Двойной Урон x2', desc: 'Весь отряд и тап наносят x2 урона навсегда!', cost: 600, color: '#EF4444', accent: '#FDE047', tag: 'СИЛА' },
    { id: 'megaSlots', name: 'Армия 99 Питомцев', desc: 'Открывает экипировку до 99 питомцев (как на скрине)!', cost: 1500, color: '#EC4899', accent: '#FDE047', tag: 'МЕГА' }
  ];

  const HOVERBOARDS = [
    { id: 'hb_classic', name: 'Классик Ховерборд', desc: '+65% к скорости полёта по всем 50 локациям', cost: 120, speedMul: 1.65, color: '#38BDF8', accent: '#00F5FF', neonMode: 1 },
    { id: 'hb_flame', name: 'Огненный Сёрф', desc: '+95% скорости + горящий лавовый шлейф', cost: 280, speedMul: 1.95, color: '#EF4444', accent: '#FACC15', neonMode: 1 },
    { id: 'hb_cyber', name: 'Неон Кибер-Борд', desc: '+125% скорости + неоновые турбины', cost: 450, speedMul: 2.25, color: '#6366F1', accent: '#E879F9', neonMode: 1 },
    { id: 'hb_vip', name: 'Золотой VIP Борд', desc: '+155% скорости + золотое свечение', cost: 650, speedMul: 2.55, color: '#FACC15', accent: '#FFFFFF', neonMode: 1 },
    { id: 'hb_rainbow', name: 'Радужный Борд', desc: '+185% скорости + переливающийся 3D корпус', cost: 900, speedMul: 2.85, color: '#FF3B8D', accent: '#00F5FF', neonMode: 2 },
    { id: 'hb_cosmic', name: 'Космо-Титан Борд', desc: '+230% скорости + двойные кольца энергии!', cost: 1400, speedMul: 3.30, color: '#7C3AED', accent: '#E879F9', neonMode: 2 }
  ];

  function getHoverboardSvg(hb) {
    const gid = 'hbg_' + hb.id;
    return `<svg viewBox="0 0 90 60" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${hb.color}"/><stop offset="100%" stop-color="${hb.accent}"/>
        </linearGradient>
      </defs>
      <ellipse cx="45" cy="48" rx="30" ry="6" fill="${hb.accent}" opacity="0.35"/>
      <path d="M10 30 C16 18, 74 18, 80 30 C74 42, 16 42, 10 30 Z" fill="url(#${gid})" stroke="#0F172A" stroke-width="3"/>
      <ellipse cx="45" cy="30" rx="20" ry="6" fill="#0F172A" opacity="0.35"/>
      <rect x="30" y="27" width="30" height="6" rx="3" fill="#FFFFFF" opacity="0.82"/>
      <circle cx="22" cy="30" r="4" fill="${hb.accent}"/><circle cx="68" cy="30" r="4" fill="${hb.accent}"/>
    </svg>`;
  }

  return {
    BIOMES,
    ZONES,
    ALL_PETS,
    ALL_PETS_MAP,
    HUGE_PETS,
    TITANIC_PETS,
    MEGA_TITANIC_PETS,
    GAMEPASSES,
    HOVERBOARDS,
    getEggSvg,
    getPetSvg,
    getHoverboardSvg
  };
})();
