/* Albion 3D MMORPG Data — T1–T8 Gear, .0–.4 Enchanting, Destiny Board Branches, Food, Dungeons, Cities, PvE & PvP Zones */
window.MMORPGData = (function () {
  const MAX_BRANCH_LEVEL = 100;

  /* ==================== ALBION TIERS T1–T8 & ENCHANTMENTS .0–.4 ==================== */
  const TIERS_8 = [
    { tier: 1, code: 'T1', title: 'Новичок',      color: '#94A3B8', bg: '#334155', baseIp: 200,  reqBranchLv: 1,  priceMul: 1.0 },
    { tier: 2, code: 'T2', title: 'Странник',     color: '#D97706', bg: '#451A03', baseIp: 350,  reqBranchLv: 2,  priceMul: 2.2 },
    { tier: 3, code: 'T3', title: 'Адепт',        color: '#4ADE80', bg: '#14532D', baseIp: 520,  reqBranchLv: 4,  priceMul: 4.8 },
    { tier: 4, code: 'T4', title: 'Знаток',       color: '#38BDF8', bg: '#0C4A6E', baseIp: 700,  reqBranchLv: 8,  priceMul: 10.5 },
    { tier: 5, code: 'T5', title: 'Эксперт',      color: '#EF4444', bg: '#7F1D1D', baseIp: 860,  reqBranchLv: 15, priceMul: 24.0 },
    { tier: 6, code: 'T6', title: 'Мастер',       color: '#F97316', bg: '#7C2D12', baseIp: 1020, reqBranchLv: 26, priceMul: 55.0 },
    { tier: 7, code: 'T7', title: 'Грандмастер',  color: '#FACC15', bg: '#713F12', baseIp: 1180, reqBranchLv: 42, priceMul: 130.0 },
    { tier: 8, code: 'T8', title: 'Старейшина',   color: '#E879F9', bg: '#4A044E', baseIp: 1350, reqBranchLv: 65, priceMul: 300.0 }
  ];

  const ENCHANTS = [
    { lv: 0, tag: '.0', name: 'Обычное',        color: '#94A3B8', ipBonus: 0,   matKey: null,     matName: '—',               matCost: 0,  silverCost: 0 },
    { lv: 1, tag: '.1', name: 'Необычное',      color: '#4ADE80', ipBonus: 100, matKey: 'runes',  matName: 'Руны',            matCost: 12, silverCost: 450 },
    { lv: 2, tag: '.2', name: 'Редкое',         color: '#38BDF8', ipBonus: 200, matKey: 'souls',  matName: 'Души',            matCost: 12, silverCost: 1600 },
    { lv: 3, tag: '.3', name: 'Исключительное', color: '#C084FC', ipBonus: 300, matKey: 'relics', matName: 'Реликвии',        matCost: 12, silverCost: 5200 },
    { lv: 4, tag: '.4', name: 'Призматическое', color: '#FDE047', ipBonus: 400, matKey: 'shards', matName: 'Авалон. осколки', matCost: 10, silverCost: 16000 }
  ];

  function getTierDef(tier) {
    return TIERS_8[Math.max(0, Math.min(TIERS_8.length - 1, (tier || 1) - 1))];
  }

  function getEnchantDef(ench) {
    return ENCHANTS[Math.max(0, Math.min(ENCHANTS.length - 1, ench || 0))];
  }

  /* ==================== 23 WEAPON TYPES (DESTINY BOARD BRANCHES) ==================== */
  const WEAPONS_23 = [
    { id: 'sword',       name: 'Меч',            category: 'Клинки',    atkMul: 1.00, critBonus: 6,  range: 4.3, speed: 1.08, color: '#93C5FD', accent: '#FACC15', modelKind: 'sword',      qName: 'Удар героя',      wName: 'Стальной вихрь',   eName: 'Клинок правосудия', desc: 'Классический рыцарский меч с набором героических зарядов.' },
    { id: 'greatsword',  name: 'Клеймор',        category: 'Клинки',    atkMul: 1.32, critBonus: 8,  range: 5.3, speed: 0.78, color: '#CBD5E1', accent: '#EF4444', modelKind: 'greatsword', qName: 'Рассечение',      wName: 'Парирование',      eName: 'Сокрушающий прыжок',desc: 'Мощный двуручный клинок для прорыва строя врагов.' },
    { id: 'dagger',      name: 'Кинжал',         category: 'Кинжалы',   atkMul: 0.86, critBonus: 20, range: 3.5, speed: 1.48, color: '#A855F7', accent: '#E879F9', modelKind: 'dagger',     qName: 'Кровавый выпад',  wName: 'Теневой шаг',      eName: 'Казнь ассасина',    desc: 'Молниеносные атаки и высокий шанс критического урона.' },
    { id: 'axe',         name: 'Боевой топор',   category: 'Топоры',    atkMul: 1.16, critBonus: 8,  range: 4.2, speed: 0.94, color: '#F97316', accent: '#FDE047', modelKind: 'axe',        qName: 'Рваная рана',     wName: 'Кровожадность',    eName: 'Бросок секиры',     desc: 'Накладывает кровотечение и пробивает броню.' },
    { id: 'battleaxe',   name: 'Большая секира', category: 'Топоры',    atkMul: 1.38, critBonus: 10, range: 5.1, speed: 0.74, color: '#DC2626', accent: '#FBBF24', modelKind: 'battleaxe',  qName: 'Рубящий взмах',   wName: 'Ярость берсерка',  eName: 'Ураган стали',      desc: 'Двусторонняя секира для зачистки данжей и толп мобов.' },
    { id: 'hammer',      name: 'Боевой молот',   category: 'Молоты',    atkMul: 1.42, critBonus: 6,  range: 4.6, speed: 0.72, color: '#64748B', accent: '#38BDF8', modelKind: 'hammer',     qName: 'Тяжёлый удар',    wName: 'Оглушение',        eName: 'Сотрясение земли',  desc: 'Оглушает врагов ударной волной по площади.' },
    { id: 'spear',       name: 'Копьё',          category: 'Копья',     atkMul: 1.10, critBonus: 11, range: 5.8, speed: 1.02, color: '#38BDF8', accent: '#E0F2FE', modelKind: 'spear',      qName: 'Выпад копьём',    wName: 'Лес пик',          eName: 'Сквозной рывок',    desc: 'Длинное древковое оружие, бьющее с безопасной дистанции.' },
    { id: 'halberd',     name: 'Алебарда',       category: 'Копья',     atkMul: 1.25, critBonus: 9,  range: 6.0, speed: 0.86, color: '#FBBF24', accent: '#94A3B8', modelKind: 'halberd',    qName: 'Круговой замах',  wName: 'Отражение',        eName: 'Вихрь стража',      desc: 'Оружие королевских стражей — широкий радиус поражения.' },
    { id: 'bow',         name: 'Длинный лук',    category: 'Луки',      atkMul: 1.04, critBonus: 15, range: 9.6, speed: 1.12, color: '#4ADE80', accent: '#FEF08A', modelKind: 'bow',        qName: 'Быстрый выстрел', wName: 'Дождь стрел',      eName: 'Выстрел снайпера',  desc: 'Дальнобойное оружие охотников Зелёных и Чёрных зон.' },
    { id: 'crossbow',    name: 'Арбалет',        category: 'Арбалеты',  atkMul: 1.20, critBonus: 17, range: 9.0, speed: 0.88, color: '#B45309', accent: '#38BDF8', modelKind: 'crossbow',   qName: 'Пробивной болт',  wName: 'Залп арбалета',    eName: 'Разрывной заряд',   desc: 'Тяжёлые болты с огромным разовым уроном.' },
    { id: 'fire_staff',  name: 'Посох огня',     category: 'Огонь',     atkMul: 1.24, critBonus: 12, range: 8.8, speed: 0.96, color: '#F97316', accent: '#FDE047', modelKind: 'staff',      qName: 'Огненная стрела', wName: 'Огненная стена',   eName: 'Метеор Кальдеры',   desc: 'Высшая магия огня — сжигает группы монстров.' },
    { id: 'ice_wand',    name: 'Морозный посох', category: 'Лёд',       atkMul: 1.10, critBonus: 14, range: 8.4, speed: 1.14, color: '#22D3EE', accent: '#E0F2FE', modelKind: 'wand',       qName: 'Ледяной осколок', wName: 'Кольцо мороза',    eName: 'Буран Стерлинга',   desc: 'Сковывает цели холодом и бьёт по области.' },
    { id: 'grimoire',    name: 'Мистический том',category: 'Мистика',   atkMul: 1.26, critBonus: 15, range: 8.8, speed: 0.96, color: '#C084FC', accent: '#F472B6', modelKind: 'book',       qName: 'Тайный импульс',  wName: 'Магический купол', eName: 'Астральный шторм',  desc: 'Древний фолиант магов, усиливающий урон по площади.' },
    { id: 'katana',      name: 'Парная катана',  category: 'Клинки',    atkMul: 1.08, critBonus: 18, range: 4.5, speed: 1.30, color: '#F472B6', accent: '#FFFFFF', modelKind: 'katana',     qName: 'Быстрый разрез',  wName: 'Танец лезвий',     eName: 'Молниеносный рывок',desc: 'Изящный изогнутый клинок для стремительных дуэлей.' },
    { id: 'scythe',      name: 'Проклятая коса', category: 'Проклятия', atkMul: 1.30, critBonus: 14, range: 5.5, speed: 0.85, color: '#7E22CE', accent: '#22D3EE', modelKind: 'scythe',     qName: 'Жатва душ',       wName: 'Луч Бездны',       eName: 'Тёмный вихрь',      desc: 'Тёмное оружие жнецов для фарма ПвП-зон и данжей.' },
    { id: 'twin_blades', name: 'Парные кинжалы', category: 'Кинжалы',   atkMul: 0.98, critBonus: 20, range: 3.9, speed: 1.40, color: '#2DD4BF', accent: '#FACC15', modelKind: 'twin',       qName: 'Двойной порез',   wName: 'Вихрь клинков',    eName: 'Смертельный танец', desc: 'Ураганная скорость атаки двумя лезвиями.' },
    { id: 'mace',        name: 'Булава стража',  category: 'Булавы',    atkMul: 1.18, critBonus: 7,  range: 4.1, speed: 0.95, color: '#F59E0B', accent: '#FEF3C7', modelKind: 'mace',       qName: 'Мощный толчок',   wName: 'Бастион веры',     eName: 'Гнев паладина',     desc: 'Тяжёлая булава танков, повышающая живучесть.' },
    { id: 'rapier',      name: 'Шпага дуэлянта', category: 'Клинки',    atkMul: 1.00, critBonus: 21, range: 4.7, speed: 1.34, color: '#E2E8F0', accent: '#38BDF8', modelKind: 'rapier',     qName: 'Точный укол',     wName: 'Ответный выпад',   eName: 'Шквал уколов',      desc: 'Сверхвысокий критический урон в ПвП-схватках.' },
    { id: 'chakram',     name: 'Солнечный диск', category: 'Охота',     atkMul: 1.06, critBonus: 16, range: 7.8, speed: 1.22, color: '#FACC15', accent: '#FB7185', modelKind: 'chakram',    qName: 'Бросок диска',    wName: 'Орбита лезвий',    eName: 'Сияние зари',       desc: 'Возвращающийся боевой диск Авалона.' },
    { id: 'trident',     name: 'Трезубец глубин',category: 'Копья',     atkMul: 1.22, critBonus: 13, range: 5.7, speed: 0.96, color: '#0EA5E9', accent: '#FDE047', modelKind: 'trident',    qName: 'Удар волны',      wName: 'Водоворот',        eName: 'Шторм Посейдона',   desc: 'Реликвийное копьё, заряженное энергией моря.' },
    { id: 'flail',       name: 'Тяжёлый цеп',    category: 'Булавы',    atkMul: 1.28, critBonus: 9,  range: 4.8, speed: 0.84, color: '#94A3B8', accent: '#F97316', modelKind: 'flail',      qName: 'Размах цепи',     wName: 'Круговой удар',    eName: 'Пролом щитов',      desc: 'Пробивает любую броню врагов на средней дистанции.' },
    { id: 'claws',       name: 'Боевые когти',   category: 'Перчатки',  atkMul: 0.96, critBonus: 22, range: 3.6, speed: 1.48, color: '#EF4444', accent: '#FEF08A', modelKind: 'claws',      qName: 'Серия когтей',    wName: 'Рёв зверя',        eName: 'Потрошение',        desc: 'Дикое оружие охотников для быстрой охоты и ПвП.' },
    { id: 'runeblade',   name: 'Авалонский меч', category: 'Клинки',    atkMul: 1.36, critBonus: 17, range: 5.2, speed: 1.06, color: '#00F5FF', accent: '#E879F9', modelKind: 'runeblade',  qName: 'Сияющий удар',    wName: 'Волна Авалона',    eName: 'Кара небес',        desc: 'Авалонский артефакт с огромной силой и радиусом.' }
  ];

  /* ==================== 8 TIERS OF ALBION FOOD ==================== */
  const FOODS_8 = [
    { id: 'f_carrot_soup',     tier: 1, name: 'Морковный суп',         duration: 180, hpFlat: 75,  atkPct: 0,    atkFlat: 0,   defFlat: 0,   cdRed: 0,    lifesteal: 0,    fameBonus: 0,    priceSilver: 60,   color: '#94A3B8', desc: 'Ускоряет регенерацию здоровья вне боя и даёт +75 HP.' },
    { id: 'f_bean_salad',      tier: 2, name: 'Салат странника',       duration: 240, hpFlat: 130, atkPct: 0.05, atkFlat: 12,  defFlat: 8,   cdRed: 0,    lifesteal: 0,    fameBonus: 0.05, priceSilver: 160,  color: '#D97706', desc: '+130 HP, +5% АТК и +5% к получаемой Славе.' },
    { id: 'f_roast_chicken',   tier: 3, name: 'Жаркое адепта',         duration: 240, hpFlat: 180, atkPct: 0.08, atkFlat: 24,  defFlat: 14,  cdRed: 0,    lifesteal: 0.04, fameBonus: 0.08, priceSilver: 380,  color: '#4ADE80', desc: 'Вампиризм 4% от ударов, +8% АТК и +180 HP.' },
    { id: 'f_beef_stew',       tier: 4, name: 'Говядина Знатока',      duration: 300, hpFlat: 250, atkPct: 0.14, atkFlat: 45,  defFlat: 22,  cdRed: 0,    lifesteal: 0.04, fameBonus: 0.10, priceSilver: 850,  color: '#38BDF8', desc: 'Легендарное блюдо Альбиона: +14% урона и +45 АТК!' },
    { id: 'f_pork_omelette',   tier: 5, name: 'Омлет Эксперта',        duration: 300, hpFlat: 340, atkPct: 0.12, atkFlat: 65,  defFlat: 35,  cdRed: 0.22, lifesteal: 0.05, fameBonus: 0.12, priceSilver: 1900, color: '#EF4444', desc: '-22% перезарядки умений (Q/W/E) и +12% урона.' },
    { id: 'f_eel_stew',        tier: 6, name: 'Рагу Мастера',          duration: 360, hpFlat: 460, atkPct: 0.20, atkFlat: 95,  defFlat: 50,  cdRed: 0.22, lifesteal: 0.07, fameBonus: 0.15, priceSilver: 4200, color: '#F97316', desc: '+20% АТК, -22% КД умений и 7% вампиризм.' },
    { id: 'f_pork_pie',        tier: 7, name: 'Пирог Грандмастера',    duration: 360, hpFlat: 720, atkPct: 0.22, atkFlat: 130, defFlat: 95,  cdRed: 0.24, lifesteal: 0.08, fameBonus: 0.22, priceSilver: 9500, color: '#FACC15', desc: '+720 HP, +95 Защиты и +22% Славы и Серебра!' },
    { id: 'f_avalonian_feast', tier: 8, name: 'Авалонский пир',        duration: 480, hpFlat: 1100,atkPct: 0.28, atkFlat: 185, defFlat: 140, cdRed: 0.28, lifesteal: 0.10, fameBonus: 0.30, priceSilver: 22000,color: '#E879F9', desc: 'Пир Старейшины: +28% урона, +1100 HP, +30% Славы!' }
  ];

  /* ==================== 15 ALBION-STYLE DETAILED MOUNTS (T3–T8) ==================== */
  const MOUNTS_15 = [
    { id: 'm_horse',          tier: 3, name: 'Верховой скакун',       speedMul: 1.48, reqReaver: 1,  costGold: 0,        costAisiki: 0,   bodyType: 'horse',      color: '#B45309', accent: '#FDE68A', glow: 0, desc: 'Верный верховой конь королевских дорог Альбиона.' },
    { id: 'm_ox',             tier: 3, name: 'Бык-тяжеловоз',         speedMul: 1.38, reqReaver: 2,  costGold: 650,      costAisiki: 8,   bodyType: 'ox',         color: '#78350F', accent: '#D97706', glow: 0, desc: 'Мощный грузовой бык с сумками и крепкой броней.' },
    { id: 'm_wolf',           tier: 4, name: 'Лютоволк Знатока',      speedMul: 1.66, reqReaver: 4,  costGold: 2200,     costAisiki: 14,  bodyType: 'wolf',       color: '#64748B', accent: '#38BDF8', glow: 0, desc: 'Быстрый хищный волк для набегов и охоты.' },
    { id: 'm_stag',           tier: 4, name: 'Гигантский олень',      speedMul: 1.74, reqReaver: 6,  costGold: 4200,     costAisiki: 20,  bodyType: 'stag',       color: '#10B981', accent: '#A7F3D0', glow: 1, desc: 'Грациозный лесной олень с ветвистыми рогами.' },
    { id: 'm_boar',           tier: 5, name: 'Лютовепрь Эксперта',    speedMul: 1.84, reqReaver: 10, costGold: 9500,     costAisiki: 28,  bodyType: 'boar',       color: '#57534E', accent: '#F59E0B', glow: 0, desc: 'Бронированный кабан для прорыва в красных зонах.' },
    { id: 'm_swiftclaw',      tier: 5, name: 'Стремительный коготь',  speedMul: 1.96, reqReaver: 14, costGold: 18500,    costAisiki: 36,  bodyType: 'tiger',      color: '#0EA5E9', accent: '#FEF08A', glow: 1, desc: 'Культовый боевой хищник для быстрых ПвП-погонь!' },
    { id: 'm_salamander',     tier: 6, name: 'Болотная саламандра',   speedMul: 2.08, reqReaver: 20, costGold: 38000,    costAisiki: 46,  bodyType: 'salamander', color: '#65A30D', accent: '#22D3EE', glow: 1, desc: 'Скользит по болотам и не боится засад.' },
    { id: 'm_ram',            tier: 6, name: 'Морозный баран Форта',  speedMul: 2.18, reqReaver: 24, costGold: 68000,    costAisiki: 56,  bodyType: 'ram',        color: '#E2E8F0', accent: '#38BDF8', glow: 1, desc: 'Горный баран Форта Стерлинг с тяжёлыми рогами.' },
    { id: 'm_bear',           tier: 6, name: 'Лютомедведь Мастера',   speedMul: 2.26, reqReaver: 28, costGold: 115000,   costAisiki: 68,  bodyType: 'bear',       color: '#78350F', accent: '#FACC15', glow: 1, desc: 'Огромный латный медведь для опасных рейдов.' },
    { id: 'm_lizard',         tier: 7, name: 'Чумной василиск',       speedMul: 2.40, reqReaver: 36, costGold: 220000,   costAisiki: 82,  bodyType: 'lizard',     color: '#DC2626', accent: '#FACC15', glow: 1, desc: 'Огнечешуйчатый ящер Багровой Кальдеры.' },
    { id: 'm_direhorse',      tier: 7, name: 'Призрачный конь',       speedMul: 2.55, reqReaver: 42, costGold: 420000,   costAisiki: 98,  bodyType: 'phantom',    color: '#4C1D95', accent: '#00F5FF', glow: 2, desc: 'Призрачный скакун Бездны с астральной сбруей.' },
    { id: 'm_gryphon',        tier: 7, name: 'Королевский грифон',    speedMul: 2.70, reqReaver: 48, costGold: 750000,   costAisiki: 118, bodyType: 'gryphon',    color: '#FBBF24', accent: '#E0F2FE', glow: 1, desc: 'Крылатый страж Мартлока с позолоченной броней.' },
    { id: 'm_mammoth',        tier: 8, name: 'Командный мамонт',      speedMul: 2.86, reqReaver: 58, costGold: 1500000,  costAisiki: 150, bodyType: 'mammoth',    color: '#92400E', accent: '#FACC15', glow: 2, desc: 'Колоссальный боевой мамонт с башней и знамёнами!' },
    { id: 'm_abyss_dragon',   tier: 8, name: 'Дракон Старейшины',     speedMul: 3.08, reqReaver: 65, costGold: 3200000,  costAisiki: 190, bodyType: 'dragon',     color: '#7E22CE', accent: '#F43F5E', glow: 2, desc: 'Древний крылатый повелитель Чёрных земель.' },
    { id: 'm_astral_phoenix', tier: 8, name: 'Авалонский Феникс',     speedMul: 3.35, reqReaver: 80, costGold: 6800000,  costAisiki: 240, bodyType: 'phoenix',    color: '#22D3EE', accent: '#FDE047', glow: 2, desc: 'Легендарный огненно-звёздный феникс Авалона!' }
  ];

  /* ==================== 10 ALBION ZONES: CITIES, PVE SAFE ZONES (MOBS ONLY), PVP RED/BLACK ZONES ==================== */
  const ZONES_MMO = [
    // CITIES (0 mobs, safe hubs with Market, Forge, Stables, Dungeon Obelisk)
    { id: 1,  name: 'Бриджуотер (Город)',           townName: 'Бриджуотер',      zoneType: 'city',      tier: 1, cx: 0,    cz: 0,    r: 52, col: '#3B82F6', accent: '#38BDF8', mobKind: 'slime',       bossKind: 'king_slime',  mobName: 'Стражник',             bossName: 'Комендант',         lootMul: 1.0 },
    { id: 2,  name: 'Мартлок (Горный Город)',       townName: 'Мартлок',         zoneType: 'city',      tier: 4, cx: -115, cz: -55,  r: 48, col: '#2563EB', accent: '#93C5FD', mobKind: 'wolf',        bossKind: 'treant',      mobName: 'Стражник',             bossName: 'Мастер Кузни',      lootMul: 1.0 },
    { id: 3,  name: 'Форт Стерлинг (Город)',        townName: 'Форт Стерлинг',   zoneType: 'city',      tier: 6, cx: 115,  cz: -55,  r: 48, col: '#0EA5E9', accent: '#E0F2FE', mobKind: 'golem',       bossKind: 'colossus',    mobName: 'Стражник',             bossName: 'Лорд Форта',        lootMul: 1.0 },

    // PVE ZONES (MOBS ONLY — No PvP, Safe Farming & Solo Dungeons)
    { id: 4,  name: 'Изумрудные Луга (ПвЕ)',        townName: 'ПвЕ Луга T1–T3',  zoneType: 'pve',       tier: 3, cx: 0,    cz: 92,   r: 68, col: '#22C55E', accent: '#86EFAC', mobKind: 'slime',       bossKind: 'king_slime',  mobName: 'Слизень лугов',        bossName: 'Король Слизней',    lootMul: 1.15 },
    { id: 5,  name: 'Тёмнолесье Тетфорда (ПвЕ)',    townName: 'ПвЕ Лес T4',      zoneType: 'pve',       tier: 4, cx: -145, cz: 72,   r: 72, col: '#16A34A', accent: '#A7F3D0', mobKind: 'wolf',        bossKind: 'treant',      mobName: 'Дикий лютоволк',       bossName: 'Древний Энт',       lootMul: 1.40 },
    { id: 6,  name: 'Золотые Руины (ПвЕ)',          townName: 'ПвЕ Руины T5',    zoneType: 'pve',       tier: 5, cx: 145,  cz: 72,   r: 72, col: '#84CC16', accent: '#FDE047', mobKind: 'skeleton',    bossKind: 'lich',        mobName: 'Воин-скелет',          bossName: 'Лич Руин',          lootMul: 1.65 },
    { id: 7,  name: 'Ледяное Плато (ПвЕ)',          townName: 'ПвЕ Плато T6',    zoneType: 'pve',       tier: 6, cx: 0,    cz: -148, r: 74, col: '#06B6D4', accent: '#BAE6FD', mobKind: 'golem',       bossKind: 'colossus',    mobName: 'Морозный голем',       bossName: 'Ледяной Колосс',    lootMul: 1.95 },

    // PVP ZONES (RED & BLACK ZONES — Mobs + Outlaw PvP Raiders + High Loot/Runes)
    { id: 8,  name: 'Багровая Кальдера (ПвП)',      townName: 'Красная ПвП T6',  zoneType: 'pvp_red',   tier: 6, cx: -125, cz: -175, r: 72, col: '#DC2626', accent: '#FACC15', mobKind: 'demon',       bossKind: 'ifrit',       mobName: 'Огненный бес',         bossName: 'Ифрит Кальдеры',    lootMul: 2.35 },
    { id: 9,  name: 'Проклятые Земли (Чёрная ПвП)', townName: 'Чёрная ПвП T7',   zoneType: 'pvp_black', tier: 7, cx: 125,  cz: -175, r: 74, col: '#581C87', accent: '#FB7185', mobKind: 'skeleton',    bossKind: 'archon',      mobName: 'Тёмный рыцарь',        bossName: 'Архонт Бездны',     lootMul: 2.85 },
    { id: 10, name: 'Авалонский Предел (Чёрная ПвП)',townName: 'Чёрная ПвП T8',  zoneType: 'pvp_black', tier: 8, cx: 0,    cz: 192,  r: 78, col: '#1E1B4B', accent: '#E879F9', mobKind: 'dragon_boss', bossKind: 'dragon_boss', mobName: 'Авалонский страж',     bossName: 'Дракон Старейшины', lootMul: 3.40 }
  ];

  /* ==================== 6 ALBION DUNGEONS (T3–T8) ==================== */
  const DUNGEONS_6 = [
    { id: 'dg_t3', tier: 3, name: 'Логово Слизней и Волков', kind: 'solo',  reqReaver: 1,  recIp: 420,  waves: 2, mobKind: 'wolf',        bossKind: 'king_slime',  bossName: 'Альфа-Король Слизней', fameReward: 420,  silverReward: 580,  runes: 6,  souls: 0, relics: 0, shards: 0, color: '#4ADE80', desc: 'Зелёный соло-данж Адепта. Быстрая Слава, серебро и первые Руны.' },
    { id: 'dg_t4', tier: 4, name: 'Склеп Нежити Знатока',    kind: 'solo',  reqReaver: 4,  recIp: 660,  waves: 2, mobKind: 'skeleton',    bossKind: 'lich',        bossName: 'Некромант Склепа',     fameReward: 950,  silverReward: 1450, runes: 12, souls: 3, relics: 0, shards: 0, color: '#38BDF8', desc: 'Подземелье Знатока. Шанс выбить броню и оружие T4!' },
    { id: 'dg_t5', tier: 5, name: 'Топи Древней Гидры',      kind: 'solo',  reqReaver: 8,  recIp: 840,  waves: 3, mobKind: 'slime',       bossKind: 'hydra',       bossName: 'Ядовитая Гидра',       fameReward: 2100, silverReward: 3400, runes: 16, souls: 8, relics: 2, shards: 0, color: '#EF4444', desc: 'Глубокий данж Эксперта с тремя комнатами и Душами.' },
    { id: 'dg_t6', tier: 6, name: 'Вулканическая Кузня',     kind: 'elite', reqReaver: 15, recIp: 1020, waves: 3, mobKind: 'demon',       bossKind: 'ifrit',       bossName: 'Кузнец Ифрит',         fameReward: 4800, silverReward: 8200, runes: 20, souls: 14,relics: 6, shards: 1, color: '#F97316', desc: 'Элитный огненный данж Мастера с гарантированным дропом T6.' },
    { id: 'dg_t7', tier: 7, name: 'Бастион Архонта',         kind: 'elite', reqReaver: 26, recIp: 1200, waves: 3, mobKind: 'golem',       bossKind: 'archon',      bossName: 'Падший Архонт',        fameReward: 10500,silverReward: 19500,runes: 25, souls: 20,relics: 12,shards: 3, color: '#FACC15', desc: 'Тяжёлое подземелье Грандмастера с Реликвиями для чар .3!' },
    { id: 'dg_t8', tier: 8, name: 'Авалонское Святилище',    kind: 'raid',  reqReaver: 42, recIp: 1380, waves: 3, mobKind: 'dragon_boss', bossKind: 'dragon_boss', bossName: 'Вечный Дракон Авалона',fameReward: 24000,silverReward: 48000,runes: 35, souls: 28,relics: 20,shards: 8, color: '#E879F9', desc: 'Высший рейд-данж T8! Даёт Авалонские осколки .4 и топовый лут.' }
  ];

  /* ==================== BUILD T1–T8 ALBION GEAR CATALOG ==================== */
  const ARMOR_SLOTS = [
    { slot: 'helmet', title: 'Шлем',  hpW: 0.9,  atkW: 0.16, defW: 0.85, branch: 'armor' },
    { slot: 'armor',  title: 'Броня', hpW: 1.65, atkW: 0.12, defW: 1.45, branch: 'armor' },
    { slot: 'boots',  title: 'Сапоги',hpW: 0.72, atkW: 0.24, defW: 0.65, branch: 'armor' },
    { slot: 'shield', title: 'Щит',   hpW: 1.05, atkW: 0.14, defW: 1.50, branch: 'armor' },
    { slot: 'relic',  title: 'Плащ',  hpW: 0.65, atkW: 0.45, defW: 0.45, branch: 'armor' },
    { slot: 'ring',   title: 'Кольцо',hpW: 0.35, atkW: 0.85, defW: 0.30, branch: 'armor' },
    { slot: 'amulet', title: 'Амулет',hpW: 0.55, atkW: 0.72, defW: 0.40, branch: 'armor' }
  ];

  const ARMOR_TIER_NAMES = [
    'Новичка', 'Странника', 'Адепта', 'Знатока',
    'Эксперта', 'Мастера', 'Грандмастера', 'Старейшины'
  ];

  function buildAlbionCatalog() {
    const items = [];

    // 1. Starter Sword (`mm_item_001` preserved!) + Starter Basic Armor (`mm_t1_armor`)
    items.push({
      id: 'mm_item_001',
      name: 'Меч новичка [T1]',
      slot: 'weapon',
      weaponTypeId: 'sword',
      branchId: 'sword',
      tier: 1,
      baseIp: 200,
      atkBonus: 26,
      hpBonus: 15,
      defBonus: 4,
      critBonus: 6,
      priceGold: 120,
      color: TIERS_8[0].color,
      desc: 'Базовый тренировочный меч новичка Альбиона (Т1).'
    });

    items.push({
      id: 'mm_t1_armor',
      name: 'Базовая броня новичка [T1]',
      slot: 'armor',
      branchId: 'armor',
      tier: 1,
      baseIp: 200,
      atkBonus: 4,
      hpBonus: 65,
      defBonus: 14,
      critBonus: 0,
      priceGold: 110,
      color: TIERS_8[0].color,
      desc: 'Простая стартовая туника и кожаный нагрудник новичка (Т1).'
    });

    // 2. All 23 Weapons across Tiers T2..T8 (plus T1 starter sword already added, and T1 basic variants for Dagger/Bow/Fire Staff)
    for (let t = 1; t <= 8; t++) {
      const tDef = getTierDef(t);
      const tName = ARMOR_TIER_NAMES[t - 1];
      for (let w = 0; w < WEAPONS_23.length; w++) {
        const wDef = WEAPONS_23[w];
        if (t === 1 && wDef.id === 'sword') continue; // already mm_item_001
        if (t === 1 && wDef.id !== 'dagger' && wDef.id !== 'bow' && wDef.id !== 'fire_staff') continue;
        const scale = Math.pow(1.48, t - 1);
        const atkB = Math.round(25 * scale * wDef.atkMul);
        const hpB = Math.round(14 * scale);
        const defB = Math.round(4 * scale);
        items.push({
          id: `alb_w_t${t}_${wDef.id}`,
          name: `${wDef.name} ${tName} [T${t}]`,
          slot: 'weapon',
          weaponTypeId: wDef.id,
          branchId: wDef.id,
          tier: t,
          baseIp: tDef.baseIp,
          atkBonus: atkB,
          hpBonus: hpB,
          defBonus: defB,
          critBonus: wDef.critBonus + t,
          priceGold: Math.round(140 * tDef.priceMul * (0.9 + wDef.atkMul * 0.15)),
          color: tDef.color,
          desc: `${wDef.desc} Тир ${t} (${tName}). Требует ветвь «${wDef.name}» Ур. ${tDef.reqBranchLv}.`
        });
      }
    }

    // 3. T1..T8 Armor, Helmets, Boots, Shields, Capes, Rings, Amulets
    for (let t = 1; t <= 8; t++) {
      const tDef = getTierDef(t);
      const tName = ARMOR_TIER_NAMES[t - 1];
      const scale = Math.pow(1.46, t - 1);
      for (let s = 0; s < ARMOR_SLOTS.length; s++) {
        const sl = ARMOR_SLOTS[s];
        if (t === 1 && sl.slot === 'armor') continue; // already mm_t1_armor
        if (t === 1 && (sl.slot === 'shield' || sl.slot === 'ring' || sl.slot === 'amulet' || sl.slot === 'relic')) continue;
        const atkB = Math.round(18 * scale * sl.atkW);
        const hpB = Math.round(44 * scale * sl.hpW);
        const defB = Math.round(11 * scale * sl.defW);
        items.push({
          id: `alb_${sl.slot}_t${t}`,
          name: `${sl.title} ${tName} [T${t}]`,
          slot: sl.slot,
          branchId: sl.branch,
          tier: t,
          baseIp: tDef.baseIp,
          atkBonus: atkB,
          hpBonus: hpB,
          defBonus: defB,
          critBonus: (sl.slot === 'ring' || sl.slot === 'amulet') ? 1 + t : 0,
          priceGold: Math.round(110 * tDef.priceMul * (0.7 + sl.hpW * 0.25)),
          color: tDef.color,
          desc: `Снаряжение Тира ${t} («${sl.title}»). Можно зачаровать рунами и душами.`
        });
      }
    }

    return items;
  }

  const ITEMS_580 = buildAlbionCatalog();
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

  function getFoodDef(id) {
    return FOODS_8.find(f => f.id === id) || null;
  }

  function getDungeonDef(id) {
    return DUNGEONS_6.find(d => d.id === id) || DUNGEONS_6[0];
  }

  function branchXpForLevel(lv) {
    const l = Math.max(1, Math.min(MAX_BRANCH_LEVEL, Math.floor(lv || 1)));
    return Math.round(80 + l * 65 + Math.pow(l, 1.55) * 14);
  }

  function getUnlockedTierForBranch(branchLv) {
    const lv = Math.max(1, Math.floor(branchLv || 1));
    let best = 1;
    for (let i = 0; i < TIERS_8.length; i++) {
      if (lv >= TIERS_8[i].reqBranchLv) best = TIERS_8[i].tier;
    }
    return best;
  }

  function getBranchState(mm, branchId) {
    if (!mm.branches || typeof mm.branches !== 'object') mm.branches = {};
    const b = mm.branches[branchId];
    if (!b || typeof b !== 'object') {
      return { lv: 1, fame: 0 };
    }
    return {
      lv: Math.max(1, Math.min(MAX_BRANCH_LEVEL, Math.floor(b.lv || 1))),
      fame: Math.max(0, Math.floor(b.fame || 0))
    };
  }

  function getItemPower(item, enchant, branchLv) {
    if (!item) return 0;
    const enchDef = getEnchantDef(enchant);
    const specBonus = Math.round(Math.max(0, (branchLv || 1) - 1) * 2.5);
    return (item.baseIp || 200) + enchDef.ipBonus + specBonus;
  }

  function canEquipItem(mm, item) {
    if (!item) return { ok: false, reason: 'Предмет не найден' };
    const tDef = getTierDef(item.tier || 1);
    const bId = item.branchId || (item.slot === 'weapon' ? item.weaponTypeId : 'armor');
    const bSt = getBranchState(mm, bId);
    if (bSt.lv < tDef.reqBranchLv) {
      const bName = item.slot === 'weapon' ? getWeaponType(bId).name : 'Броня и Щиты';
      return {
        ok: false,
        reason: `Нужна ветвь «${bName}» Ур.${tDef.reqBranchLv} (сейчас ${bSt.lv})`
      };
    }
    return { ok: true, reason: '' };
  }

  function createDefaultMmorpgState() {
    const startSwordUid = 'bag_start_sword';
    const startArmorUid = 'bag_start_armor';
    return {
      gold: 300, // Silver (Серебро)
      zoneId: 1, // Бриджуотер (Город)
      equippedWeaponTypeId: 'sword',
      equippedSlots: {
        weapon: startSwordUid,
        helmet: null,
        armor: startArmorUid,
        boots: null,
        shield: null,
        ring: null,
        amulet: null,
        relic: null
      },
      bag: [
        { uid: startSwordUid, itemId: 'mm_item_001', enchant: 0 },
        { uid: startArmorUid, itemId: 'mm_t1_armor', enchant: 0 }
      ],
      ownedItemIds: ['mm_item_001', 'mm_t1_armor'],
      branches: {
        sword: { lv: 1, fame: 0 },
        armor: { lv: 1, fame: 0 },
        reaver: { lv: 1, fame: 0 }
      },
      mats: {
        runes: 5,
        souls: 0,
        relics: 0,
        shards: 0
      },
      foodBag: {
        f_carrot_soup: 3
      },
      activeFoodId: null,
      activeFoodTimer: 0,
      ownedMounts: ['m_horse'],
      equippedMountId: 'm_horse',
      mountActive: false,
      potions: 5,
      manaPotions: 3,
      kills: 0,
      bossKills: 0,
      dungeonClears: 0,
      pvpKills: 0
    };
  }

  return {
    MAX_BRANCH_LEVEL,
    TIERS_8,
    ENCHANTS,
    WEAPONS_23,
    FOODS_8,
    MOUNTS_15,
    ZONES_MMO,
    DUNGEONS_6,
    ITEMS_580,
    getTierDef,
    getEnchantDef,
    getItemById,
    getWeaponType,
    getMountDef,
    getZoneDef,
    getFoodDef,
    getDungeonDef,
    branchXpForLevel,
    getUnlockedTierForBranch,
    getBranchState,
    getItemPower,
    canEquipItem,
    createDefaultMmorpgState
  };
})();
