/* MMORPG 3D Data Catalog — 580 Unique Items, 23 Weapon Types, 15 Mounts, 10 Large Regions, Max Level 1000 */
window.MMORPGData = (function () {
  const MAX_LEVEL = 1000;

  const RARITIES = {
    common:    { id: 'common',    name: 'Обычный',      color: '#CBD5E1', mul: 1.0 },
    uncommon:  { id: 'uncommon',  name: 'Необычный',    color: '#4ADE80', mul: 1.22 },
    rare:      { id: 'rare',      name: 'Редкий',       color: '#38BDF8', mul: 1.55 },
    epic:      { id: 'epic',      name: 'Эпический',    color: '#C084FC', mul: 2.05 },
    legendary: { id: 'legendary', name: 'Легендарный',  color: '#FACC15', mul: 2.85 },
    mythic:    { id: 'mythic',    name: 'Мифический',   color: '#FB7185', mul: 4.10 },
    astral:    { id: 'astral',    name: 'Астральный',   color: '#22D3EE', mul: 6.20 }
  };

  /* ==================== 23 DISTINCT WEAPON TYPES ==================== */
  const WEAPONS_23 = [
    { id: 'sword',      name: 'Меч',            category: 'Клинок',   atkMul: 1.00, critBonus: 4,  range: 4.2, speed: 1.05, color: '#93C5FD', accent: '#FACC15', modelKind: 'sword',      desc: 'Универсальный рыцарский клинок с быстрыми ударами.' },
    { id: 'greatsword', name: 'Клеймор',        category: 'Двуруч',   atkMul: 1.32, critBonus: 6,  range: 5.2, speed: 0.78, color: '#CBD5E1', accent: '#EF4444', modelKind: 'greatsword', desc: 'Тяжёлый двуручный меч для сокрушительных атак.' },
    { id: 'dagger',     name: 'Кинжал',         category: 'Скрытный', atkMul: 0.84, critBonus: 18, range: 3.4, speed: 1.45, color: '#A855F7', accent: '#E879F9', modelKind: 'dagger',     desc: 'Молниеносные выпады и высокий шанс крита.' },
    { id: 'axe',        name: 'Топор',          category: 'Рубящее',  atkMul: 1.15, critBonus: 7,  range: 4.1, speed: 0.92, color: '#F97316', accent: '#FDE047', modelKind: 'axe',        desc: 'Пробивает броню врагов мощным рубящим ударом.' },
    { id: 'battleaxe',  name: 'Секира',         category: 'Двуруч',   atkMul: 1.38, critBonus: 9,  range: 5.0, speed: 0.74, color: '#DC2626', accent: '#FBBF24', modelKind: 'battleaxe',  desc: 'Двусторонняя секира берсерка для зачистки толпы.' },
    { id: 'hammer',     name: 'Молот',          category: 'Дробящее', atkMul: 1.42, critBonus: 5,  range: 4.6, speed: 0.72, color: '#64748B', accent: '#38BDF8', modelKind: 'hammer',     desc: 'Оглушающий боевой молот с колоссальным уроном.' },
    { id: 'spear',      name: 'Копьё',          category: 'Древковое',atkMul: 1.08, critBonus: 10, range: 5.8, speed: 1.02, color: '#38BDF8', accent: '#E0F2FE', modelKind: 'spear',      desc: 'Длинное копьё, поражающее монстров на дистанции.' },
    { id: 'halberd',    name: 'Алебарда',       category: 'Древковое',atkMul: 1.24, critBonus: 8,  range: 6.0, speed: 0.86, color: '#FBBF24', accent: '#94A3B8', modelKind: 'halberd',    desc: 'Оружие стражей цитадели — сочетает топор и пику.' },
    { id: 'bow',        name: 'Длинный лук',    category: 'Дальнее',  atkMul: 1.02, critBonus: 14, range: 9.5, speed: 1.10, color: '#4ADE80', accent: '#FEF08A', modelKind: 'bow',        desc: 'Стреляет точными стрелами на дальнюю дистанцию.' },
    { id: 'crossbow',   name: 'Арбалет',        category: 'Дальнее',  atkMul: 1.18, critBonus: 16, range: 9.0, speed: 0.88, color: '#B45309', accent: '#38BDF8', modelKind: 'crossbow',   desc: 'Тяжёлые болты с высокой бронебойностью.' },
    { id: 'fire_staff', name: 'Посох огня',     category: 'Магия',    atkMul: 1.22, critBonus: 11, range: 8.6, speed: 0.96, color: '#F97316', accent: '#FDE047', modelKind: 'staff',      desc: 'Вызывает огненные разряды по врагам впереди.' },
    { id: 'ice_wand',   name: 'Ледяной жезл',   category: 'Магия',    atkMul: 1.08, critBonus: 13, range: 8.2, speed: 1.14, color: '#22D3EE', accent: '#E0F2FE', modelKind: 'wand',       desc: 'Сковывает противников ледяными осколками.' },
    { id: 'grimoire',   name: 'Гримуар',        category: 'Магия',    atkMul: 1.26, critBonus: 15, range: 8.8, speed: 0.94, color: '#C084FC', accent: '#F472B6', modelKind: 'book',       desc: 'Древняя книга заклинаний астральной бури.' },
    { id: 'katana',     name: 'Катана',         category: 'Клинок',   atkMul: 1.06, critBonus: 17, range: 4.5, speed: 1.28, color: '#F472B6', accent: '#FFFFFF', modelKind: 'katana',     desc: 'Изогнутый клинок мастера с молниеносной серией.' },
    { id: 'scythe',     name: 'Коса душ',       category: 'Тьма',     atkMul: 1.30, critBonus: 14, range: 5.5, speed: 0.85, color: '#7E22CE', accent: '#22D3EE', modelKind: 'scythe',     desc: 'Жатвенная коса Бездны с широким взмахом.' },
    { id: 'twin_blades',name: 'Парные клинки', category: 'Скрытный', atkMul: 0.96, critBonus: 19, range: 3.9, speed: 1.38, color: '#2DD4BF', accent: '#FACC15', modelKind: 'twin',       desc: 'Два синхронных лезвия для ураганного комбо.' },
    { id: 'mace',       name: 'Булава',         category: 'Дробящее', atkMul: 1.16, critBonus: 6,  range: 4.0, speed: 0.95, color: '#F59E0B', accent: '#FEF3C7', modelKind: 'mace',       desc: 'Тяжёлая шипастая булава паладинов.' },
    { id: 'rapier',     name: 'Рапира',         category: 'Клинок',   atkMul: 0.98, critBonus: 20, range: 4.7, speed: 1.32, color: '#E2E8F0', accent: '#38BDF8', modelKind: 'rapier',     desc: 'Тонкое колющее оружие с максимальной точностью.' },
    { id: 'chakram',    name: 'Чакрам',         category: 'Метател.', atkMul: 1.05, critBonus: 15, range: 7.8, speed: 1.20, color: '#FACC15', accent: '#FB7185', modelKind: 'chakram',    desc: 'Возвращающийся солнечный диск с острым краем.' },
    { id: 'trident',    name: 'Трезубец',       category: 'Древковое',atkMul: 1.20, critBonus: 12, range: 5.7, speed: 0.96, color: '#0EA5E9', accent: '#FDE047', modelKind: 'trident',    desc: 'Оружие морских владык, заряженное молнией.' },
    { id: 'flail',      name: 'Боевой цеп',     category: 'Дробящее', atkMul: 1.28, critBonus: 8,  range: 4.8, speed: 0.84, color: '#94A3B8', accent: '#F97316', modelKind: 'flail',      desc: 'Шипастый шар на цепи для прорыва щитов.' },
    { id: 'claws',      name: 'Когти дракона',  category: 'Рукопаш.', atkMul: 0.94, critBonus: 22, range: 3.5, speed: 1.48, color: '#EF4444', accent: '#FEF08A', modelKind: 'claws',      desc: 'Сверхбыстрые когти с максимальным критом.' },
    { id: 'runeblade',  name: 'Рунический меч', category: 'Астрал',   atkMul: 1.35, critBonus: 16, range: 5.1, speed: 1.04, color: '#00F5FF', accent: '#E879F9', modelKind: 'runeblade',  desc: 'Легендарный клинок, светящийся древними рунами.' }
  ];

  /* ==================== 15 DISTINCT MOUNTS ==================== */
  const MOUNTS_15 = [
    { id: 'm_horse',          name: 'Боевой скакун',     speedMul: 1.42, reqLevel: 1,    costGold: 0,         costAisiki: 0,   bodyType: 'horse',   color: '#B45309', accent: '#FDE68A', glow: 0, desc: 'Верный стартовый конь рыцарей Цитадели.' },
    { id: 'm_wolf',           name: 'Северный волк',     speedMul: 1.56, reqLevel: 10,   costGold: 450,       costAisiki: 10,  bodyType: 'wolf',    color: '#64748B', accent: '#38BDF8', glow: 0, desc: 'Быстрый хищник из Изумрудного Леса.' },
    { id: 'm_boar',           name: 'Стальной вепрь',    speedMul: 1.66, reqLevel: 35,   costGold: 1800,      costAisiki: 18,  bodyType: 'boar',    color: '#57534E', accent: '#F59E0B', glow: 0, desc: 'Бронированный кабан для прорыва сквозь орды.' },
    { id: 'm_tiger',          name: 'Саблезубый тигр',   speedMul: 1.78, reqLevel: 70,   costGold: 5200,      costAisiki: 28,  bodyType: 'tiger',   color: '#F59E0B', accent: '#1E293B', glow: 0, desc: 'Стремительный полосатый зверь саванны и руин.' },
    { id: 'm_bear',           name: 'Бронемедведь',      speedMul: 1.88, reqLevel: 120,  costGold: 12000,     costAisiki: 36,  bodyType: 'bear',    color: '#78350F', accent: '#94A3B8', glow: 0, desc: 'Могучий полярный страж в латных пластинах.' },
    { id: 'm_stag',           name: 'Изумрудный олень',  speedMul: 2.00, reqLevel: 180,  costGold: 26000,     costAisiki: 48,  bodyType: 'stag',    color: '#10B981', accent: '#A7F3D0', glow: 1, desc: 'Благородный дух леса с сияющими рогами.' },
    { id: 'm_lizard',         name: 'Лавовый ящер',      speedMul: 2.12, reqLevel: 260,  costGold: 55000,     costAisiki: 60,  bodyType: 'lizard',  color: '#DC2626', accent: '#FACC15', glow: 1, desc: 'Огнеупорный варан из Вулканической Кальдеры.' },
    { id: 'm_spider',         name: 'Хроно-паук',        speedMul: 2.24, reqLevel: 350,  costGold: 110000,    costAisiki: 75,  bodyType: 'spider',  color: '#312E81', accent: '#22D3EE', glow: 1, desc: 'Механический 6-лапый вездеход древних магов.' },
    { id: 'm_unicorn',        name: 'Единорог зари',     speedMul: 2.38, reqLevel: 450,  costGold: 240000,    costAisiki: 90,  bodyType: 'unicorn', color: '#F8FAFC', accent: '#E879F9', glow: 1, desc: 'Сияющий мифический скакун со световым рогом.' },
    { id: 'm_gryphon',        name: 'Небесный грифон',   speedMul: 2.52, reqLevel: 560,  costGold: 480000,    costAisiki: 110, bodyType: 'gryphon', color: '#FBBF24', accent: '#E0F2FE', glow: 1, desc: 'Крылатый лев-орёл с парящим бегом.' },
    { id: 'm_lion',           name: 'Солнечный лев',     speedMul: 2.66, reqLevel: 660,  costGold: 850000,    costAisiki: 130, bodyType: 'lion',    color: '#FACC15', accent: '#FB7185', glow: 1, desc: 'Огненная грива освещает путь даже в Бездне.' },
    { id: 'm_wyvern',         name: 'Штормовая виверна', speedMul: 2.82, reqLevel: 760,  costGold: 1600000,   costAisiki: 155, bodyType: 'wyvern',  color: '#0EA5E9', accent: '#67E8F9', glow: 1, desc: 'Быстрый крылатый ящер грозовых вершин.' },
    { id: 'm_phantom',        name: 'Призрачный конь',   speedMul: 2.98, reqLevel: 850,  costGold: 3200000,   costAisiki: 185, bodyType: 'phantom', color: '#4C1D95', accent: '#00F5FF', glow: 2, desc: 'Призрачный скакун с переливающейся аурой.' },
    { id: 'm_abyss_dragon',   name: 'Дракон Бездны',     speedMul: 3.18, reqLevel: 930,  costGold: 6500000,   costAisiki: 220, bodyType: 'dragon',  color: '#7E22CE', accent: '#F43F5E', glow: 2, desc: 'Древний повелитель небес и глубинных разломов.' },
    { id: 'm_astral_phoenix', name: 'Звёздный Феникс',   speedMul: 3.45, reqLevel: 1000, costGold: 12000000,  costAisiki: 270, bodyType: 'phoenix', color: '#22D3EE', accent: '#FDE047', glow: 2, desc: 'Абсолютный маунт 1000-го уровня с крыльями из звёзд!' }
  ];

  /* ==================== 10 LARGE INTERCONNECTED ZONES (Lv 1..1000) ==================== */
  const ZONES_MMO = [
    { id: 1,  name: 'Центральный Город',     townName: 'Центральный Город', zoneType: 'town',   minLv: 1,   maxLv: 55,   cx: 0,    cz: 0,    r: 58,  col: '#4ADE80', accent: '#38BDF8', mobKind: 'slime',       bossKind: 'king_slime',  mobName: 'Луговой слизень',     bossName: 'Король Слизней' },
    { id: 2,  name: 'Западный Город (Лес)',  townName: 'Западный Город',    zoneType: 'town',   minLv: 50,  maxLv: 150,  cx: -95,  cz: -45,  r: 68,  col: '#16A34A', accent: '#86EFAC', mobKind: 'wolf',        bossKind: 'treant',      mobName: 'Лесной волк',         bossName: 'Древний Энт' },
    { id: 3,  name: 'Восточный Город (Руины)',townName: 'Восточный Город',  zoneType: 'town',   minLv: 145, maxLv: 255,  cx: 95,   cz: -45,  r: 68,  col: '#94A3B8', accent: '#FDE047', mobKind: 'skeleton',    bossKind: 'lich',        mobName: 'Костяной страж',      bossName: 'Лич Руин' },
    { id: 4,  name: 'Южный Город (Болото)',  townName: 'Южный Город',       zoneType: 'town',   minLv: 250, maxLv: 360,  cx: -145, cz: 75,   r: 72,  col: '#65A30D', accent: '#A855F7', mobKind: 'slime',       bossKind: 'hydra',       mobName: 'Топкий монстр',       bossName: 'Гидра Топей' },
    { id: 5,  name: 'Ледяные Пики',          townName: 'Форпост Льда',      zoneType: 'normal', minLv: 355, maxLv: 470,  cx: 145,  cz: 75,   r: 72,  col: '#38BDF8', accent: '#E0F2FE', mobKind: 'golem',       bossKind: 'colossus',    mobName: 'Ледяной голем',       bossName: 'Морозный Колосс' },
    { id: 6,  name: 'Северный Город (Кальдера)',townName: 'Северный Город', zoneType: 'town',   minLv: 465, maxLv: 590,  cx: 0,    cz: -145, r: 78,  col: '#EF4444', accent: '#FACC15', mobKind: 'demon',       bossKind: 'ifrit',       mobName: 'Огненный бес',        bossName: 'Ифрит Кальдеры' },
    { id: 7,  name: 'Кристальные Копи',      townName: 'Кристальные Копи',  zoneType: 'normal', minLv: 585, maxLv: 710,  cx: -125, cz: -165, r: 74,  col: '#06B6D4', accent: '#F472B6', mobKind: 'golem',       bossKind: 'colossus',    mobName: 'Кристальный страж',   bossName: 'Голем Алмазов' },
    { id: 8,  name: 'Небесный Бастион (ПвП)',townName: 'ПвП Зона',          zoneType: 'pvp',    minLv: 705, maxLv: 830,  cx: 125,  cz: -165, r: 74,  col: '#FBBF24', accent: '#EF4444', mobKind: 'skeleton',    bossKind: 'archon',      mobName: 'Небесный паладин',    bossName: 'Архонт Бури' },
    { id: 9,  name: 'Разлом Бездны',         townName: 'Разлом Бездны',     zoneType: 'normal', minLv: 825, maxLv: 935,  cx: -75,  cz: 175,  r: 76,  col: '#7E22CE', accent: '#FB7185', mobKind: 'demon',       bossKind: 'ifrit',       mobName: 'Рыцарь Бездны',       bossName: 'Владыка Тьмы' },
    { id: 10, name: 'Трон Астрала (Lv1000)', townName: 'Трон Астрала',      zoneType: 'pvp',    minLv: 930, maxLv: 1000, cx: 75,   cz: 175,  r: 80,  col: '#22D3EE', accent: '#E879F9', mobKind: 'dragon_boss', bossKind: 'dragon_boss', mobName: 'Астральный драконид', bossName: 'Император Звёзд' }
  ];

  /* ==================== GENERATE EXACTLY 580 UNIQUE ITEMS ==================== */
  const WEAPON_MATS = [
    { adj: 'Ученика',       rar: 'common',    lv: 1 },
    { adj: 'Железный',      rar: 'common',    lv: 20 },
    { adj: 'Стальной',      rar: 'uncommon',  lv: 60 },
    { adj: 'Мифриловый',    rar: 'uncommon',  lv: 120 },
    { adj: 'Изумрудный',    rar: 'rare',      lv: 200 },
    { adj: 'Сапфировый',    rar: 'rare',      lv: 300 },
    { adj: 'Багровый',      rar: 'epic',      lv: 420 },
    { adj: 'Драконий',      rar: 'epic',      lv: 540 },
    { adj: 'Вулканический', rar: 'legendary', lv: 660 },
    { adj: 'Штормовой',     rar: 'legendary', lv: 780 },
    { adj: 'Бездны',        rar: 'mythic',    lv: 900 },
    { adj: 'Астральный',    rar: 'astral',    lv: 985 }
  ]; // 23 * 12 = 276 unique weapons

  const ARMOR_SLOTS = [
    { slot: 'helmet', title: 'Шлем',   hpW: 0.9, atkW: 0.15, defW: 0.7 },
    { slot: 'armor',  title: 'Кираса', hpW: 1.5, atkW: 0.10, defW: 1.3 },
    { slot: 'boots',  title: 'Сапоги', hpW: 0.7, atkW: 0.25, defW: 0.5 },
    { slot: 'shield', title: 'Щит',    hpW: 1.0, atkW: 0.15, defW: 1.4 },
    { slot: 'ring',   title: 'Кольцо', hpW: 0.4, atkW: 0.85, defW: 0.3 },
    { slot: 'amulet', title: 'Амулет', hpW: 0.6, atkW: 0.75, defW: 0.4 }
  ];

  const ARMOR_THEMES = [
    'Новобранца', 'Путника', 'Следопыта', 'Ополченца', 'Стража', 'Дубравы', 'Луга', 'Гоблина',
    'Кварца', 'Бронзовый', 'Охотника', 'Скитальца', 'Сумрака', 'Руинный', 'Костяной', 'Серебряный',
    'Болотный', 'Топкий', 'Ядовитый', 'Тёмнолесья', 'Морозный', 'Северный', 'Ледниковый', 'Вьюги',
    'Базальтовый', 'Огненный', 'Кальдеры', 'Магмы', 'Лазурный', 'Кристальный', 'Алмазный', 'Искрящийся',
    'Золотой', 'Небесный', 'Грозовой', 'Архонта', 'Тьмы', 'Бездны', 'Кошмара', 'Пустоты',
    'Звёздный', 'Сияющий', 'Астральный', 'Вечности'
  ]; // 44 themes * 6 slots = 264 unique armor/accessory items

  const RELIC_PREFIXES = [
    'Эликсир силы', 'Эликсир жизни', 'Эликсир мудрости', 'Эликсир ярости',
    'Руна клинка', 'Руна щита', 'Руна удачи', 'Руна скорости',
    'Кристалл маны', 'Кристалл крита', 'Талисман охоты', 'Талисман дракона',
    'Сфера опыта', 'Сфера огня', 'Сфера льда', 'Сфера молнии',
    'Свиток героя', 'Свиток мастера', 'Свиток легенды', 'Свиток титана',
    'Зерно ветра', 'Осколок зари', 'Печать грома', 'Печать Бездны',
    'Знак феникса', 'Знак грифона', 'Сердце леса', 'Сердце вулкана',
    'Сердце льда', 'Сердце астрала', 'Капля звёзд', 'Пыльца вечности',
    'Тотем воина', 'Тотем мага', 'Тотем следопыта', 'Тотем стража',
    'Амулет рассвета', 'Корона мифов', 'Глаз бури', 'Искра Вселенной'
  ]; // 40 unique relics/consumables

  function build580Items() {
    const items = [];
    let seq = 1;

    // 1. 276 Weapons (23 types x 12 tiers)
    for (let t = 0; t < WEAPON_MATS.length; t++) {
      const mat = WEAPON_MATS[t];
      const rar = RARITIES[mat.rar];
      for (let w = 0; w < WEAPONS_23.length; w++) {
        const wDef = WEAPONS_23[w];
        const reqLv = Math.min(MAX_LEVEL, Math.max(1, mat.lv + Math.floor((w * 3) / 4)));
        const basePow = Math.round((14 + reqLv * 2.9 + Math.pow(reqLv, 1.18) * 0.45) * rar.mul * wDef.atkMul);
        const id = 'mm_item_' + String(seq).padStart(3, '0');
        seq++;
        items.push({
          id,
          name: `${wDef.name} ${mat.adj}`,
          slot: 'weapon',
          weaponTypeId: wDef.id,
          rarity: mat.rar,
          reqLevel: reqLv,
          power: basePow,
          atkBonus: basePow,
          hpBonus: Math.round(basePow * 0.35),
          defBonus: Math.round(basePow * 0.12),
          critBonus: wDef.critBonus + t,
          priceGold: Math.round(45 + reqLv * 22 * rar.mul),
          color: rar.color,
          desc: `${wDef.desc} Уровень ${reqLv}.`
        });
      }
    }

    // 2. 264 Armor & Accessories (44 themes x 6 slots)
    const rarKeys = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic', 'astral'];
    for (let th = 0; th < ARMOR_THEMES.length; th++) {
      const theme = ARMOR_THEMES[th];
      const rarIdx = Math.min(rarKeys.length - 1, Math.floor((th / ARMOR_THEMES.length) * rarKeys.length));
      const rarKey = rarKeys[rarIdx];
      const rar = RARITIES[rarKey];
      const baseLv = Math.min(MAX_LEVEL, Math.max(1, Math.round((th / (ARMOR_THEMES.length - 1)) * 985) + 1));

      for (let s = 0; s < ARMOR_SLOTS.length; s++) {
        const sl = ARMOR_SLOTS[s];
        const reqLv = Math.min(MAX_LEVEL, Math.max(1, baseLv + s * 2));
        const sc = (12 + reqLv * 2.4 + Math.pow(reqLv, 1.15) * 0.38) * rar.mul;
        const atkB = Math.round(sc * sl.atkW);
        const hpB = Math.round(sc * sl.hpW * 4.2);
        const defB = Math.round(sc * sl.defW * 0.75);
        const id = 'mm_item_' + String(seq).padStart(3, '0');
        seq++;
        items.push({
          id,
          name: `${sl.title} ${theme}`,
          slot: sl.slot,
          rarity: rarKey,
          reqLevel: reqLv,
          power: Math.round(atkB + hpB * 0.25 + defB),
          atkBonus: atkB,
          hpBonus: hpB,
          defBonus: defB,
          critBonus: sl.slot === 'ring' || sl.slot === 'amulet' ? 2 + rarIdx * 2 : 0,
          priceGold: Math.round(40 + reqLv * 19 * rar.mul),
          color: rar.color,
          desc: `Снаряжение («${sl.title}») комплекта ${theme} для уровня ${reqLv}+.`
        });
      }
    }

    // 3. 40 Relics & Consumables
    for (let r = 0; r < RELIC_PREFIXES.length; r++) {
      const reqLv = Math.min(MAX_LEVEL, 1 + r * 25);
      const rarIdx = Math.min(rarKeys.length - 1, Math.floor((r / RELIC_PREFIXES.length) * rarKeys.length));
      const rarKey = rarKeys[rarIdx];
      const rar = RARITIES[rarKey];
      const bonus = Math.round((15 + reqLv * 2.2) * rar.mul);
      const id = 'mm_item_' + String(seq).padStart(3, '0');
      seq++;
      items.push({
        id,
        name: `${RELIC_PREFIXES[r]} +${r + 1}`,
        slot: 'relic',
        rarity: rarKey,
        reqLevel: reqLv,
        power: bonus,
        atkBonus: Math.round(bonus * 0.55),
        hpBonus: Math.round(bonus * 1.8),
        defBonus: Math.round(bonus * 0.35),
        critBonus: (r % 5 === 0) ? 3 + rarIdx : 1,
        priceGold: Math.round(65 + reqLv * 18 * rar.mul),
        color: rar.color,
        desc: `Древняя реликвия ранга ${rar.name}, пассивно усиливающая героя в бою.`
      });
    }

    return items;
  }

  const ITEMS_580 = build580Items();
  const ITEM_BY_ID = new Map();
  ITEMS_580.forEach(it => ITEM_BY_ID.set(it.id, it));

  function getItemById(id) {
    return ITEM_BY_ID.get(id) || ITEMS_580[0];
  }

  function getWeaponType(id) {
    return WEAPONS_23.find(w => w.id === id) || WEAPONS_23[0];
  }

  function getMountDef(id) {
    return MOUNTS_15.find(m => m.id === id) || MOUNTS_15[0];
  }

  function getZoneDef(id) {
    return ZONES_MMO.find(z => z.id === id) || ZONES_MMO[0];
  }

  function xpForLevel(lv) {
    const l = Math.max(1, Math.min(MAX_LEVEL, Math.floor(lv || 1)));
    return Math.round(60 + l * 38 + Math.pow(l, 1.42) * 1.8);
  }

  function createDefaultMmorpgState() {
    return {
      level: 1,
      xp: 0,
      gold: 250,
      zoneId: 1,
      equippedWeaponTypeId: 'sword',
      equippedSlots: {
        weapon: 'mm_item_001',
        helmet: null,
        armor: null,
        boots: null,
        shield: null,
        ring: null,
        amulet: null,
        relic: null
      },
      ownedItemIds: ['mm_item_001'],
      ownedMounts: ['m_horse'],
      equippedMountId: 'm_horse',
      mountActive: false,
      potions: 5,
      kills: 0,
      bossKills: 0
    };
  }

  return {
    MAX_LEVEL,
    RARITIES,
    WEAPONS_23,
    MOUNTS_15,
    ZONES_MMO,
    ITEMS_580,
    getItemById,
    getWeaponType,
    getMountDef,
    getZoneDef,
    xpForLevel,
    createDefaultMmorpgState
  };
})();
