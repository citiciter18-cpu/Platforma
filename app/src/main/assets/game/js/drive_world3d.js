/* Mega Drive 3D — 24 Sculpted 3D Cars, Lively City with AI Traffic, Outer Highway & Vast Plains */
window.DriveWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;

  const WORLD_RADIUS = 420;

  const CARS = [
    // CLASS D
    {
      id: 'street_hatch',
      name: 'Стрит Турбо',
      cls: 'D',
      tag: 'СТАРТ • D',
      desc: 'Лёгкий городской спорт-хэтчбек с мягким управлением и отзывчивым газом.',
      defaultColor: '#38BDF8',
      accentColor: '#E0F2FE',
      costCoins: 0,
      costAisiki: 0,
      maxSpeed: 150,
      accel: 32,
      handling: 2.55,
      driftBonus: 1.0,
      earnMul: 1.0,
      shape: 'hatch',
      neonTier: 0
    },
    {
      id: 'city_sedan',
      name: 'Сити Седан',
      cls: 'D',
      tag: 'ГОРОД • D',
      desc: 'Устойчивый седан для плотного трафика и уверенного круиза по проспектам.',
      defaultColor: '#60A5FA',
      accentColor: '#F8FAFC',
      costCoins: 3800,
      costAisiki: 0,
      maxSpeed: 162,
      accel: 34,
      handling: 2.50,
      driftBonus: 1.05,
      earnMul: 1.08,
      shape: 'sedan',
      neonTier: 0
    },
    {
      id: 'dune_buggy',
      name: 'Степной Багги',
      cls: 'D',
      tag: 'РАВНИНЫ • D',
      desc: 'Трубчатый каркас, открытые колёса и мягкая подвеска для грунтовки в равнинах.',
      defaultColor: '#FACC15',
      accentColor: '#1E293B',
      costCoins: 7500,
      costAisiki: 0,
      maxSpeed: 170,
      accel: 37,
      handling: 2.85,
      driftBonus: 1.15,
      earnMul: 1.15,
      shape: 'buggy',
      neonTier: 0
    },
    {
      id: 'retro_roadster',
      name: 'Ретро Родстер',
      cls: 'D',
      tag: 'КАБРИО • D',
      desc: 'Классический открытый родстер с хромированными дугами и лёгким кузовом.',
      defaultColor: '#FB7185',
      accentColor: '#FEF3C7',
      costCoins: 12500,
      costAisiki: 0,
      maxSpeed: 178,
      accel: 38,
      handling: 2.70,
      driftBonus: 1.25,
      earnMul: 1.22,
      shape: 'roadster',
      neonTier: 0
    },

    // CLASS C
    {
      id: 'neon_coupe',
      name: 'Неон Купе',
      cls: 'C',
      tag: 'ДРИФТ • C',
      desc: 'Задний привод, спортивный спойлер и хороший бонус монет за управляемый занос.',
      defaultColor: '#EC4899',
      accentColor: '#FBCFE8',
      costCoins: 22000,
      costAisiki: 0,
      maxSpeed: 190,
      accel: 41,
      handling: 2.75,
      driftBonus: 1.40,
      earnMul: 1.32,
      shape: 'coupe',
      neonTier: 1
    },
    {
      id: 'ranch_pickup',
      name: 'Ранчо Пикап 4x4',
      cls: 'C',
      tag: 'ПОЛНЫЙ ПРИВОД • C',
      desc: 'Высокий клиренс, прожекторы на дуге и прочная рама для трамплинов и полей.',
      defaultColor: '#B45309',
      accentColor: '#FDE68A',
      costCoins: 36000,
      costAisiki: 0,
      maxSpeed: 198,
      accel: 42,
      handling: 2.45,
      driftBonus: 1.30,
      earnMul: 1.42,
      shape: 'pickup',
      neonTier: 0
    },
    {
      id: 'drift_silvia',
      name: 'Дрифт S15',
      cls: 'C',
      tag: 'ЗАНОС • C',
      desc: 'Точная настройка угла выворота для длинных дуг по городским развязкам.',
      defaultColor: '#10B981',
      accentColor: '#A7F3D0',
      costCoins: 54000,
      costAisiki: 0,
      maxSpeed: 208,
      accel: 45,
      handling: 2.95,
      driftBonus: 1.65,
      earnMul: 1.52,
      shape: 'coupe',
      neonTier: 1
    },
    {
      id: 'rally_evo',
      name: 'Ралли Эво',
      cls: 'C',
      tag: 'РАЛЛИ • C',
      desc: 'Турбо-седан с люстрой на капоте и высоким антикрылом для просёлков.',
      defaultColor: '#EF4444',
      accentColor: '#FFFFFF',
      costCoins: 78000,
      costAisiki: 0,
      maxSpeed: 218,
      accel: 48,
      handling: 2.90,
      driftBonus: 1.55,
      earnMul: 1.64,
      shape: 'rally',
      neonTier: 0
    },

    // CLASS B
    {
      id: 'muscle_v8',
      name: 'Мускул V8',
      cls: 'B',
      tag: 'МОЩЬ • B',
      desc: 'Ревущий турбо-нагнетатель на капоте и брутальный крутящий момент V8.',
      defaultColor: '#F97316',
      accentColor: '#FED7AA',
      costCoins: 115000,
      costAisiki: 0,
      maxSpeed: 228,
      accel: 50,
      handling: 2.50,
      driftBonus: 1.60,
      earnMul: 1.75,
      shape: 'muscle',
      neonTier: 0
    },
    {
      id: 'titan_suv',
      name: 'Титан Внедорожник',
      cls: 'B',
      tag: 'ВНЕДОРОЖНИК • B',
      desc: 'Тяжёлый полноразмерный джип с силовым бампером, который не боится холмов.',
      defaultColor: '#1E293B',
      accentColor: '#38BDF8',
      costCoins: 165000,
      costAisiki: 0,
      maxSpeed: 236,
      accel: 51,
      handling: 2.48,
      driftBonus: 1.45,
      earnMul: 1.88,
      shape: 'suv',
      neonTier: 1
    },
    {
      id: 'rally_monster',
      name: 'Шторм Ралли WRC',
      cls: 'B',
      tag: 'СПЕЦУЧАСТОК • B',
      desc: 'Боевой ралли-кар с широкими арками, идеальный для кольца равнин.',
      defaultColor: '#2563EB',
      accentColor: '#FACC15',
      costCoins: 240000,
      costAisiki: 0,
      maxSpeed: 246,
      accel: 55,
      handling: 3.02,
      driftBonus: 1.75,
      earnMul: 2.02,
      shape: 'rally',
      neonTier: 1
    },
    {
      id: 'interceptor_gt',
      name: 'Перехватчик GT',
      cls: 'B',
      tag: 'ШОССЕ • B',
      desc: 'Заряженный спорт-седан с двойным выхлопом для обгона трафика на кольце.',
      defaultColor: '#6366F1',
      accentColor: '#E0E7FF',
      costCoins: 340000,
      costAisiki: 0,
      maxSpeed: 256,
      accel: 56,
      handling: 2.82,
      driftBonus: 1.70,
      earnMul: 2.15,
      shape: 'sedan',
      neonTier: 1
    },

    // CLASS A
    {
      id: 'baja_trophy',
      name: 'Баха Трофи Трак',
      cls: 'A',
      tag: 'БАХА • A',
      desc: 'Гоночный пикап для пустынь и равнин с огромным ходом подвески.',
      defaultColor: '#EA580C',
      accentColor: '#FEF08A',
      costCoins: 480000,
      costAisiki: 0,
      maxSpeed: 265,
      accel: 59,
      handling: 2.76,
      driftBonus: 1.80,
      earnMul: 2.30,
      shape: 'pickup',
      neonTier: 1
    },
    {
      id: 'cyber_gt',
      name: 'Кибер GT',
      cls: 'A',
      tag: 'СУПЕРКАР • A',
      desc: 'Футуристичный суперкар с неоновой подсветкой днища и острой аэродинамикой.',
      defaultColor: '#22D3EE',
      accentColor: '#A5F3FC',
      costCoins: 680000,
      costAisiki: 0,
      maxSpeed: 276,
      accel: 61,
      handling: 2.92,
      driftBonus: 1.90,
      earnMul: 2.45,
      shape: 'super',
      neonTier: 1
    },
    {
      id: 'spyder_v10',
      name: 'Спайдер V10',
      cls: 'A',
      tag: 'СПАЙДЕР • A',
      desc: 'Открытый среднемоторный суперкар со свистящим выхлопом V10.',
      defaultColor: '#F43F5E',
      accentColor: '#FECDD3',
      costCoins: 950000,
      costAisiki: 0,
      maxSpeed: 286,
      accel: 63,
      handling: 3.00,
      driftBonus: 1.95,
      earnMul: 2.60,
      shape: 'roadster',
      neonTier: 1
    },
    {
      id: 'phantom_v12',
      name: 'Фантом V12',
      cls: 'A',
      tag: 'ГТ • A',
      desc: 'Широкофюзеляжное купе класса GT с массивным карбоновым сплиттером.',
      defaultColor: '#8B5CF6',
      accentColor: '#DDD6FE',
      costCoins: 1350000,
      costAisiki: 0,
      maxSpeed: 296,
      accel: 65,
      handling: 2.98,
      driftBonus: 2.05,
      earnMul: 2.75,
      shape: 'super',
      neonTier: 1
    },

    // CLASS S
    {
      id: 'lemans_proto',
      name: 'Ле-Ман Прототип',
      cls: 'S',
      tag: 'LMP • S',
      desc: 'Спортпрототип с акульим плавником и огромной прижимной силой на шоссе.',
      defaultColor: '#0EA5E9',
      accentColor: '#FEF08A',
      costCoins: 1950000,
      costAisiki: 0,
      maxSpeed: 310,
      accel: 68,
      handling: 3.12,
      driftBonus: 2.10,
      earnMul: 2.95,
      shape: 'lemans',
      neonTier: 1
    },
    {
      id: 'apex_f1',
      name: 'Формула Apex',
      cls: 'S',
      tag: 'ТРЕК • S',
      desc: 'Гоночный болид с передним и задним антикрылом, клеится к асфальту в поворотах.',
      defaultColor: '#EF4444',
      accentColor: '#FEF08A',
      costCoins: 2750000,
      costAisiki: 0,
      maxSpeed: 322,
      accel: 71,
      handling: 3.20,
      driftBonus: 2.20,
      earnMul: 3.15,
      shape: 'f1',
      neonTier: 1
    },
    {
      id: 'valkyrie_rs',
      name: 'Валькирия RS',
      cls: 'S',
      tag: 'ТРЕК GT • S',
      desc: 'Экстремальный суперкар с двойным диффузором и молниеносным разгоном.',
      defaultColor: '#14B8A6',
      accentColor: '#99F6E4',
      costCoins: 3800000,
      costAisiki: 0,
      maxSpeed: 332,
      accel: 73,
      handling: 3.18,
      driftBonus: 2.30,
      earnMul: 3.35,
      shape: 'super',
      neonTier: 2
    },
    {
      id: 'solaris_gt1',
      name: 'Солярис GT1',
      cls: 'S',
      tag: 'ЗОЛОТО • S',
      desc: 'Элитный болид выносливости с золотыми аэродинамическими элементами.',
      defaultColor: '#F59E0B',
      accentColor: '#FEF9C3',
      costCoins: 5100000,
      costAisiki: 0,
      maxSpeed: 342,
      accel: 75,
      handling: 3.22,
      driftBonus: 2.40,
      earnMul: 3.55,
      shape: 'lemans',
      neonTier: 2
    },

    // CLASS S+
    {
      id: 'quantum_x',
      name: 'Квантум X',
      cls: 'S+',
      tag: 'ГИПЕР • S+',
      desc: 'Квантовый гиперкар с плазменной подсветкой и реактивным ускорением.',
      defaultColor: '#06B6D4',
      accentColor: '#F472B6',
      costCoins: 6800000,
      costAisiki: 210,
      maxSpeed: 355,
      accel: 78,
      handling: 3.26,
      driftBonus: 2.50,
      earnMul: 3.75,
      shape: 'hyper',
      neonTier: 2
    },
    {
      id: 'f1_titanium',
      name: 'Болид Титан GP',
      cls: 'S+',
      tag: 'ГРАН-ПРИ • S+',
      desc: 'Вершина инженерной мысли Формулы: карбоновый монокок и бешеное сцепление.',
      defaultColor: '#E2E8F0',
      accentColor: '#38BDF8',
      costCoins: 8400000,
      costAisiki: 270,
      maxSpeed: 366,
      accel: 81,
      handling: 3.36,
      driftBonus: 2.60,
      earnMul: 3.90,
      shape: 'f1',
      neonTier: 2
    },
    {
      id: 'eclipse_proto',
      name: 'Затмение Прото',
      cls: 'S+',
      tag: 'НОЧЬ • S+',
      desc: 'Ультра-редкий гиперкар цвета бездны с неоновыми стабилизаторами.',
      defaultColor: '#4C1D95',
      accentColor: '#00F5FF',
      costCoins: 10200000,
      costAisiki: 340,
      maxSpeed: 378,
      accel: 84,
      handling: 3.32,
      driftBonus: 2.75,
      earnMul: 4.05,
      shape: 'hyper',
      neonTier: 2
    },
    {
      id: 'hyper_dragon',
      name: 'Драгон Гипер',
      cls: 'S+',
      tag: 'ЛЕГЕНДА • S+',
      desc: 'Радужный гиперкар с драконьими гребнями, экстремальным нитро и максимальным доходом!',
      defaultColor: '#A855F7',
      accentColor: '#FDE047',
      costCoins: 12500000,
      costAisiki: 450,
      maxSpeed: 395,
      accel: 88,
      handling: 3.38,
      driftBonus: 2.95,
      earnMul: 4.25,
      shape: 'hyper',
      neonTier: 2
    }
  ];

  const PAINTS = [
    { id: 'sky', name: 'Небесный', hex: '#38BDF8', cost: 0 },
    { id: 'crimson', name: 'Алый', hex: '#EF4444', cost: 0 },
    { id: 'amber', name: 'Огненный', hex: '#F97316', cost: 0 },
    { id: 'mint', name: 'Неон Мята', hex: '#10B981', cost: 2500 },
    { id: 'pink', name: 'Маджента', hex: '#EC4899', cost: 4500 },
    { id: 'gold', name: 'Золото', hex: '#FACC15', cost: 9000 },
    { id: 'violet', name: 'Космос', hex: '#8B5CF6', cost: 14000 },
    { id: 'obsidian', name: 'Карбон', hex: '#1E293B', cost: 22000 }
  ];

  const MAPS = [
    {
      id: 'neon_city',
      name: 'Неон Мегаполис и Равнины 3D',
      short: 'Мегаполис + Равнины',
      desc: 'Огромная карта: оживлённый город с трафиком, внешнее шоссе и бескрайние зелёные равнины с мельницами.',
      skyHex: '#0F172A',
      groundHex: '#1E293B',
      plainsHex: '#166534',
      trailHex: '#92400E',
      roadHex: '#0F172A',
      lineHex: '#38BDF8',
      accentHex: '#E879F9',
      earnBonus: 1.0
    },
    {
      id: 'sunny_coast',
      name: 'Солнечный Серпантин и Степи',
      short: 'Побережье + Степи',
      desc: 'Курортный город у океана, пальмовые проспекты и солнечные степи с трамплинами (+15% к доходу).',
      skyHex: '#0EA5E9',
      groundHex: '#4ADE80',
      plainsHex: '#65A30D',
      trailHex: '#D97706',
      roadHex: '#334155',
      lineHex: '#FACC15',
      accentHex: '#22D3EE',
      earnBonus: 1.15
    },
    {
      id: 'emerald_plains',
      name: 'Великие Равнины и Ранчо',
      short: 'Великие Равнины',
      desc: 'Изумрудные поля, ветряные мельницы, длинные раллийные трассы и загородный автобан (+20% к доходу).',
      skyHex: '#38BDF8',
      groundHex: '#15803D',
      plainsHex: '#22C55E',
      trailHex: '#B45309',
      roadHex: '#1E293B',
      lineHex: '#FACC15',
      accentHex: '#4ADE80',
      earnBonus: 1.20
    }
  ];

  function getCarById(id) {
    return CARS.find(c => c.id === id) || CARS[0];
  }

  function getMapById(id) {
    return MAPS.find(m => m.id === id) || MAPS[0];
  }

  /* Helper: tapered / sloped aerodynamic hull segment */
  function addAeroHull(mb, wRear, wFront, yBot, yRearTop, yFrontTop, zRear, zFront, col, em, neon) {
    const xr = wRear * 0.5, xf = wFront * 0.5;
    mb.addQuad([-xr, yBot, zRear], [xr, yBot, zRear], [xf, yBot, zFront], [-xf, yBot, zFront], col, em, neon);
    mb.addQuad([-xf, yFrontTop, zFront], [xf, yFrontTop, zFront], [xr, yRearTop, zRear], [-xr, yRearTop, zRear], col, em, neon);
    mb.addQuad([-xf, yBot, zFront], [xf, yBot, zFront], [xf, yFrontTop, zFront], [-xf, yFrontTop, zFront], col, em, neon);
    mb.addQuad([xr, yBot, zRear], [-xr, yBot, zRear], [-xr, yRearTop, zRear], [xr, yRearTop, zRear], col, em, neon);
    mb.addQuad([xf, yBot, zFront], [xr, yBot, zRear], [xr, yRearTop, zRear], [xf, yFrontTop, zFront], col, em, neon);
    mb.addQuad([-xr, yBot, zRear], [-xf, yBot, zFront], [-xf, yFrontTop, zFront], [-xr, yRearTop, zRear], col, em, neon);
  }

  function addWheelArch(mb, wx, wz, radius, width, col) {
    const r = radius + 0.14;
    const h = 0.24;
    mb.addBox(wx, radius + 0.12, wz, width, h, r * 1.45, col, 0.04, 0);
    mb.addBox(wx, radius - 0.04, wz - r * 0.82, width * 0.96, 0.34, 0.22, col, 0.04, 0);
    mb.addBox(wx, radius - 0.04, wz + r * 0.82, width * 0.96, 0.34, 0.22, col, 0.04, 0);
  }

  /* Build high-detail articulated 3D Car Rig for all 13 body shapes */
  function buildCarRig(renderer, carDef, paintHex) {
    const col = paintHex || carDef.defaultColor || '#38BDF8';
    const trim = carDef.accentColor || '#E2E8F0';
    const glass = '#0B132B';
    const carbon = '#111827';
    const body = new MeshBuilder();
    const s = carDef.shape || 'coupe';
    const isOffroad = s === 'pickup' || s === 'suv' || s === 'buggy';

    if (carDef.neonTier > 0) {
      const underCol = carDef.neonTier === 2 ? '#FF3B8D' : col;
      const nFlag = carDef.neonTier === 2 ? 2 : 1;
      body.addBox(-0.92, 0.17, 0, 0.12, 0.06, 3.6, underCol, 0.95, nFlag);
      body.addBox(0.92, 0.17, 0, 0.12, 0.06, 3.6, underCol, 0.95, nFlag);
      body.addBox(0, 0.17, 2.05, 1.75, 0.06, 0.12, underCol, 0.95, nFlag);
      body.addBox(0, 0.17, -2.05, 1.75, 0.06, 0.12, underCol, 0.95, nFlag);
    }

    if (s === 'f1') {
      addAeroHull(body, 0.86, 0.56, 0.22, 0.72, 0.44, -0.4, 2.25, col, 0.08, 0);
      addAeroHull(body, 0.92, 0.86, 0.22, 0.78, 0.72, -1.95, -0.35, col, 0.08, 0);
      body.addBox(0, 0.19, 0.1, 1.65, 0.06, 3.4, carbon, 0, 0);
      addAeroHull(body, 0.54, 0.28, 0.26, 0.44, 0.31, 2.2, 2.9, col, 0.08, 0);
      body.addBox(0, 0.24, 2.75, 2.48, 0.08, 0.56, carbon, 0.04, 0);
      body.addBox(0, 0.31, 2.66, 2.42, 0.06, 0.34, trim, 0.2, 0);
      body.addBox(-1.25, 0.36, 2.72, 0.08, 0.28, 0.62, col, 0.08, 0);
      body.addBox(1.25, 0.36, 2.72, 0.08, 0.28, 0.62, col, 0.08, 0);
      addAeroHull(body, 0.66, 0.54, 0.24, 0.64, 0.68, -1.55, 0.55, col, 0.06, 0);
      body.addBox(-0.78, 0.46, -0.35, 0.52, 0.42, 1.85, col, 0.06, 0);
      body.addBox(0.78, 0.46, -0.35, 0.52, 0.42, 1.85, col, 0.06, 0);
      body.addBox(0, 0.74, -0.15, 0.68, 0.28, 1.15, carbon, 0, 0);
      body.addSphere(0, 0.94, -0.14, 0.24, 0.24, 0.25, 8, 12, trim, 0.14, 0);
      body.addBox(0, 0.96, 0.06, 0.34, 0.1, 0.16, '#38BDF8', 0.75, 0);
      body.addCapsule(-0.34, 0.86, -0.35, 0, 0.98, 0.45, 0.045, 0.045, 6, '#CBD5E1', 0.15, 0);
      body.addCapsule(0.34, 0.86, -0.35, 0, 0.98, 0.45, 0.045, 0.045, 6, '#CBD5E1', 0.15, 0);
      addAeroHull(body, 0.34, 0.44, 0.72, 1.18, 1.1, -1.65, -0.58, col, 0.06, 0);
      body.addBox(0, 1.0, -1.45, 0.06, 0.46, 0.85, trim, 0.15, 0);
      body.addBox(-0.88, 0.78, -2.18, 0.08, 0.74, 0.56, carbon, 0, 0);
      body.addBox(0.88, 0.78, -2.18, 0.08, 0.74, 0.56, carbon, 0, 0);
      body.addBox(0, 1.14, -2.22, 2.22, 0.1, 0.48, trim, 0.22, carDef.neonTier ? 1 : 0);
      body.addBox(0, 0.46, -2.28, 0.22, 0.16, 0.12, '#FF2A55', 0.95, 0);
    } else if (s === 'lemans') {
      // LMP Endurance Prototype with bubble cockpit, dorsal shark fin & tall rear wing
      addAeroHull(body, 2.26, 2.04, 0.22, 0.68, 0.38, 0.65, 2.52, col, 0.08, 0);
      body.addBox(0, 0.44, -0.78, 2.26, 0.44, 3.1, col, 0.08, 0);
      body.addBox(0, 0.22, 2.48, 2.22, 0.08, 0.44, carbon, 0.04, 0);
      // Center bubble canopy
      body.addSphere(0, 0.86, 0.15, 0.66, 0.42, 1.25, 8, 12, glass, 0.14, 0);
      body.addBox(0, 1.08, -0.85, 0.07, 0.46, 1.45, trim, 0.28, 0); // dorsal shark fin
      body.addBox(-0.88, 0.92, -2.12, 0.08, 0.68, 0.42, carbon, 0, 0);
      body.addBox(0.88, 0.92, -2.12, 0.08, 0.68, 0.42, carbon, 0, 0);
      body.addBox(0, 1.24, -2.16, 2.26, 0.1, 0.46, trim, 0.32, carDef.neonTier ? 1 : 0);
    } else if (s === 'buggy') {
      // Offroad Tubular Baja Buggy
      body.addBox(0, 0.44, 0.1, 1.56, 0.26, 3.35, carbon, 0.04, 0);
      addAeroHull(body, 1.48, 1.15, 0.44, 0.88, 0.56, 0.5, 2.0, col, 0.06, 0);
      body.addBox(0, 0.72, -0.9, 1.42, 0.42, 1.4, col, 0.06, 0);
      // Exposed Tubular Roll Cage
      body.addCapsule(-0.62, 0.72, 0.65, -0.52, 1.48, 0.05, 0.06, 0.06, 6, trim, 0.2, 0);
      body.addCapsule(0.62, 0.72, 0.65, 0.52, 1.48, 0.05, 0.06, 0.06, 6, trim, 0.2, 0);
      body.addCapsule(-0.52, 1.48, 0.05, -0.56, 1.38, -1.25, 0.06, 0.06, 6, trim, 0.2, 0);
      body.addCapsule(0.52, 1.48, 0.05, 0.56, 1.38, -1.25, 0.06, 0.06, 6, trim, 0.2, 0);
      body.addCapsule(-0.52, 1.48, 0.05, 0.52, 1.48, 0.05, 0.06, 0.06, 6, trim, 0.2, 0);
      // Roof light bar + rear engine cage
      body.addBox(0, 1.56, 0.05, 0.92, 0.14, 0.16, '#FEF08A', 0.9, 0);
      body.addBox(0, 0.82, -1.75, 0.88, 0.46, 0.65, '#CBD5E1', 0.12, 0);
    } else if (s === 'pickup') {
      // Lifted 4x4 Pickup Truck with cargo bed & roof light rack
      addAeroHull(body, 2.26, 2.16, 0.44, 1.12, 0.94, 0.85, 2.38, col, 0.06, 0);
      body.addBox(0, 0.84, 0.1, 2.24, 0.68, 1.65, col, 0.06, 0);
      // Tall Crew Cab
      addAeroHull(body, 2.02, 1.88, 1.14, 1.76, 1.18, 0.25, 1.0, glass, 0.08, 0);
      body.addBox(0, 1.46, -0.15, 2.04, 0.64, 1.15, col, 0.06, 0);
      body.addBox(0, 1.45, -0.15, 2.08, 0.42, 0.85, glass, 0.06, 0);
      // Open Rear Bed + Rollbar with Roof Floodlights
      body.addBox(-0.98, 0.96, -1.45, 0.26, 0.58, 1.65, col, 0.06, 0);
      body.addBox(0.98, 0.96, -1.45, 0.26, 0.58, 1.65, col, 0.06, 0);
      body.addBox(0, 0.96, -2.20, 2.18, 0.58, 0.22, col, 0.06, 0);
      body.addBox(0, 0.68, -1.45, 1.82, 0.16, 1.45, carbon, 0, 0);
      body.addCapsule(-0.82, 1.24, -0.78, -0.76, 1.92, -0.78, 0.07, 0.07, 6, carbon, 0.1, 0);
      body.addCapsule(0.82, 1.24, -0.78, 0.76, 1.92, -0.78, 0.07, 0.07, 6, carbon, 0.1, 0);
      body.addBox(0, 1.92, -0.78, 1.56, 0.14, 0.16, '#FEF08A', 0.92, 0);
      body.addBox(0, 0.66, 2.40, 1.65, 0.28, 0.22, carbon, 0, 0); // bullbar
    } else if (s === 'suv') {
      // Heavy Armored 4x4 SUV
      addAeroHull(body, 2.26, 2.16, 0.44, 1.12, 0.92, 0.88, 2.32, col, 0.06, 0);
      body.addBox(0, 0.82, -0.68, 2.28, 0.72, 3.15, col, 0.06, 0);
      addAeroHull(body, 2.02, 1.90, 1.16, 1.82, 1.18, 0.18, 0.98, glass, 0.08, 0);
      body.addBox(0, 1.50, -0.96, 2.04, 0.66, 2.18, col, 0.06, 0);
      body.addBox(0, 1.48, -0.92, 2.08, 0.42, 1.82, glass, 0.06, 0);
      // Roof rack + spare wheel on tailgate
      body.addBox(0, 1.88, -0.96, 1.64, 0.1, 1.75, trim, 0.15, 0);
      body.addCapsule(-0.18, 1.02, -2.30, 0.18, 1.02, -2.30, 0.42, 0.42, 10, carbon, 0, 0);
      body.addBox(0, 0.64, 2.34, 1.82, 0.28, 0.22, trim, 0.12, 0);
    } else if (s === 'roadster') {
      // Open-Top Spyder / Roadster
      addAeroHull(body, 2.16, 1.96, 0.26, 0.78, 0.48, 0.74, 2.32, col, 0.06, 0);
      body.addBox(0, 0.54, -0.68, 2.18, 0.50, 2.98, col, 0.06, 0);
      // Sloped windshield + open dark interior + twin roll hoops + helmet
      addAeroHull(body, 1.76, 1.62, 0.78, 1.12, 0.80, 0.32, 0.92, glass, 0.1, 0);
      body.addBox(0, 0.76, -0.32, 1.62, 0.14, 1.25, carbon, 0, 0);
      body.addCapsule(-0.42, 0.82, -0.95, -0.42, 1.18, -0.95, 0.14, 0.14, 8, trim, 0.25, 0);
      body.addCapsule(0.42, 0.82, -0.95, 0.42, 1.18, -0.95, 0.14, 0.14, 8, trim, 0.25, 0);
      body.addSphere(-0.42, 1.02, -0.35, 0.22, 0.22, 0.24, 7, 10, '#F8FAFC', 0.2, 0);
    } else if (s === 'rally') {
      // Widebody Rally Racer with Hood Light Pod & Double Deck Wing
      addAeroHull(body, 2.18, 1.98, 0.34, 0.86, 0.62, 0.82, 2.24, col, 0.06, 0);
      body.addBox(0, 0.60, -0.68, 2.18, 0.56, 2.95, col, 0.06, 0);
      addAeroHull(body, 1.76, 1.62, 0.86, 1.38, 0.88, 0.08, 0.96, glass, 0.08, 0);
      body.addBox(0, 1.14, -0.62, 1.76, 0.52, 1.48, col, 0.06, 0);
      body.addBox(0, 1.12, -0.62, 1.80, 0.36, 1.22, glass, 0.06, 0);
      // Roof air scoop + hood quad rally lamps + big rally wing
      body.addBox(0, 1.44, -0.22, 0.42, 0.14, 0.48, trim, 0.2, 0);
      body.addBox(0, 0.86, 1.42, 1.12, 0.22, 0.26, '#FEF08A', 0.92, 0);
      body.addBox(-0.68, 1.04, -2.02, 0.09, 0.48, 0.30, carbon, 0, 0);
      body.addBox(0.68, 1.04, -2.02, 0.09, 0.48, 0.30, carbon, 0, 0);
      body.addBox(0, 1.28, -2.06, 2.02, 0.10, 0.42, trim, 0.2, 0);
    } else if (s === 'sedan') {
      // Sleek Sports Sedan
      addAeroHull(body, 2.08, 1.92, 0.28, 0.82, 0.58, 0.78, 2.24, col, 0.06, 0);
      body.addBox(0, 0.56, -0.68, 2.10, 0.54, 2.96, col, 0.06, 0);
      addAeroHull(body, 1.72, 1.56, 0.82, 1.32, 0.84, 0.05, 0.94, glass, 0.08, 0);
      body.addBox(0, 1.08, -0.45, 1.74, 0.48, 1.15, col, 0.06, 0);
      addAeroHull(body, 1.74, 1.66, 0.82, 0.88, 1.30, -1.68, -0.82, glass, 0.08, 0);
      body.addBox(0, 1.08, -0.45, 1.78, 0.34, 0.92, glass, 0.06, 0);
      body.addBox(0, 0.92, -2.12, 1.92, 0.1, 0.24, trim, 0.2, 0);
    } else if (s === 'hatch') {
      addAeroHull(body, 2.02, 1.88, 0.3, 0.82, 0.62, 0.85, 2.15, col, 0.05, 0);
      body.addBox(0, 0.56, -0.62, 2.04, 0.52, 2.95, col, 0.05, 0);
      addAeroHull(body, 1.7, 1.58, 0.82, 1.34, 0.86, 0.1, 0.95, glass, 0.08, 0);
      body.addBox(0, 1.09, -0.82, 1.72, 0.52, 1.85, col, 0.05, 0);
      body.addBox(0, 1.08, -0.82, 1.76, 0.38, 1.45, glass, 0.06, 0);
      body.addBox(-1.04, 0.28, 0, 0.12, 0.14, 2.5, carbon, 0, 0);
      body.addBox(1.04, 0.28, 0, 0.12, 0.14, 2.5, carbon, 0, 0);
      body.addBox(0, 1.38, -1.82, 1.76, 0.1, 0.38, trim, 0.18, 0);
    } else if (s === 'muscle') {
      addAeroHull(body, 2.22, 2.12, 0.3, 0.9, 0.72, 0.72, 2.38, col, 0.06, 0);
      body.addBox(0, 0.6, -0.78, 2.26, 0.6, 3.05, col, 0.06, 0);
      addAeroHull(body, 1.86, 1.72, 0.88, 1.3, 0.9, 0.12, 0.82, glass, 0.08, 0);
      body.addBox(0, 1.09, -0.45, 1.84, 0.42, 1.25, col, 0.06, 0);
      addAeroHull(body, 1.88, 1.84, 0.9, 0.94, 1.3, -1.88, -1.02, col, 0.06, 0);
      body.addBox(0, 1.08, -0.5, 1.88, 0.3, 1.0, glass, 0.06, 0);
      body.addBox(-0.28, 0.84, 1.52, 0.24, 0.04, 1.65, trim, 0.12, 0);
      body.addBox(0.28, 0.84, 1.52, 0.24, 0.04, 1.65, trim, 0.12, 0);
      body.addBox(0, 0.96, 1.28, 0.62, 0.34, 0.72, '#CBD5E1', 0.18, 0);
      body.addBox(0, 1.15, 1.46, 0.5, 0.16, 0.24, '#EF4444', 0.65, 0);
      body.addBox(0, 1.02, -2.2, 2.14, 0.22, 0.32, carbon, 0.05, 0);
    } else if (s === 'hyper' || s === 'super') {
      const nFlg = carDef.neonTier === 2 ? 2 : 0;
      addAeroHull(body, 2.28, 1.98, 0.24, 0.66, 0.38, 0.72, 2.48, col, 0.08, nFlg);
      body.addBox(0, 0.45, -0.78, 2.3, 0.44, 3.05, col, 0.08, nFlg);
      body.addBox(0, 0.22, 2.44, 2.24, 0.08, 0.42, carbon, 0.04, 0);
      body.addBox(-1.16, 0.32, -0.1, 0.14, 0.24, 2.6, carbon, 0.04, 0);
      body.addBox(1.16, 0.32, -0.1, 0.14, 0.24, 2.6, carbon, 0.04, 0);
      addAeroHull(body, 1.66, 1.38, 0.64, 1.1, 0.68, -0.05, 1.08, glass, 0.12, 0);
      body.addBox(0, 0.92, -0.35, 1.56, 0.38, 0.9, glass, 0.1, 0);
      addAeroHull(body, 1.56, 1.62, 0.66, 0.74, 1.1, -1.75, -0.75, col, 0.08, nFlg);
      body.addBox(0, 1.11, -0.28, 1.24, 0.08, 1.0, col, 0.08, 0);
      body.addBox(-0.62, 0.92, -2.02, 0.09, 0.56, 0.38, carbon, 0, 0);
      body.addBox(0.62, 0.92, -2.02, 0.09, 0.56, 0.38, carbon, 0, 0);
      body.addBox(0, 1.2, -2.14, 2.34, 0.09, 0.48, trim, 0.35, carDef.neonTier ? 1 : 0);
      if (s === 'hyper') {
        body.addOctahedron(0, 1.26, -0.9, 0.14, 0.32, 0.58, '#FDE047', 0.85, 2);
        body.addOctahedron(0, 1.14, -1.52, 0.12, 0.24, 0.42, '#FF3B8D', 0.85, 2);
      }
    } else {
      // coupe
      addAeroHull(body, 2.12, 1.94, 0.28, 0.78, 0.54, 0.75, 2.28, col, 0.06, 0);
      body.addBox(0, 0.54, -0.68, 2.14, 0.52, 2.95, col, 0.06, 0);
      addAeroHull(body, 1.72, 1.54, 0.78, 1.22, 0.8, 0.05, 0.95, glass, 0.08, 0);
      body.addBox(0, 1.02, -0.32, 1.7, 0.4, 0.95, col, 0.06, 0);
      addAeroHull(body, 1.76, 1.68, 0.8, 0.84, 1.2, -1.78, -0.78, glass, 0.08, 0);
      body.addBox(0, 0.25, 2.26, 2.04, 0.09, 0.34, carbon, 0, 0);
      body.addBox(-0.68, 0.92, -1.96, 0.09, 0.38, 0.26, carbon, 0, 0);
      body.addBox(0.68, 0.92, -1.96, 0.09, 0.38, 0.26, carbon, 0, 0);
      body.addBox(0, 1.12, -2.02, 2.08, 0.09, 0.38, trim, 0.25, carDef.neonTier ? 1 : 0);
    }

    if (s !== 'f1') {
      const wheelR = isOffroad ? 0.48 : 0.40;
      const archX = isOffroad ? 1.12 : 1.04;
      addWheelArch(body, -archX, 1.42, wheelR, 0.38, col);
      addWheelArch(body, archX, 1.42, wheelR, 0.38, col);
      addWheelArch(body, -archX, -1.42, wheelR, 0.38, col);
      addWheelArch(body, archX, -1.42, wheelR, 0.38, col);
      body.addBox(-1.05, isOffroad ? 1.08 : 0.86, 0.62, 0.28, 0.12, 0.18, carbon, 0.05, 0);
      body.addBox(1.05, isOffroad ? 1.08 : 0.86, 0.62, 0.28, 0.12, 0.18, carbon, 0.05, 0);
      body.addBox(0, isOffroad ? 0.66 : 0.52, 2.26, 1.65, 0.13, 0.16, '#E0F2FE', 0.95, 0);
      body.addBox(0, isOffroad ? 0.72 : 0.58, -2.26, 1.72, 0.12, 0.12, '#FF2A55', 0.95, 0);
    }

    const buildWheel = () => {
      const wb = new MeshBuilder();
      const r = s === 'f1' ? 0.43 : (isOffroad ? 0.50 : 0.41);
      const w = s === 'f1' ? 0.40 : (isOffroad ? 0.42 : 0.34);
      wb.addCapsule(-w * 0.5, 0, 0, w * 0.5, 0, 0, r, r, 14, '#0F172A', 0, 0);
      wb.addCapsule(-w * 0.53, 0, 0, w * 0.53, 0, 0, r * 0.62, r * 0.62, 10, '#CBD5E1', 0.14, 0);
      wb.addCapsule(-w * 0.35, 0, 0, w * 0.35, 0, 0, r * 0.44, r * 0.44, 8, '#334155', 0.05, 0);
      for (let k = 0; k < 3; k++) {
        const ang = (k * Math.PI) / 3;
        const dy = Math.cos(ang) * r * 0.54;
        const dz = Math.sin(ang) * r * 0.54;
        wb.addCapsule(0, -dy, -dz, 0, dy, dz, 0.045, 0.045, 6, trim, 0.2, 0);
      }
      wb.addCapsule(-w * 0.56, 0, 0, w * 0.56, 0, 0, r * 0.18, r * 0.18, 8, col, 0.3, 0);
      return wb.build(renderer);
    };

    const wheelOffsetX = s === 'f1' ? 1.14 : (isOffroad ? 1.12 : 1.04);
    const wheelFrontZ = s === 'f1' ? 1.56 : 1.42;
    const wheelRearZ = s === 'f1' ? -1.46 : -1.42;

    return {
      body: body.build(renderer),
      wheelFL: buildWheel(),
      wheelFR: buildWheel(),
      wheelRL: buildWheel(),
      wheelRR: buildWheel(),
      wheelOffsetX,
      wheelFrontZ,
      wheelRearZ,
      wheelY: s === 'f1' ? 0.43 : (isOffroad ? 0.50 : 0.41)
    };
  }

  /* Lightweight 3D Traffic Car Meshes (Sedan, Yellow Taxi, Delivery Van) */
  function buildTrafficMeshes(renderer) {
    const makeTraffic = (col, roofSignCol, isVan) => {
      const mb = new MeshBuilder();
      if (isVan) {
        mb.addBox(0, 0.92, 0, 2.05, 1.38, 4.3, col, 0.05, 0);
        mb.addBox(0, 1.18, 1.85, 1.92, 0.62, 0.55, '#0F172A', 0.08, 0);
      } else {
        mb.addBox(0, 0.58, 0, 1.98, 0.55, 4.1, col, 0.06, 0);
        mb.addBox(0, 1.08, -0.15, 1.72, 0.52, 2.05, '#0F172A', 0.08, 0);
        mb.addBox(0, 1.34, -0.15, 1.66, 0.12, 1.85, col, 0.06, 0);
        if (roofSignCol) {
          mb.addBox(0, 1.52, 0.1, 0.65, 0.24, 0.34, roofSignCol, 0.85, 0);
        }
      }
      // Headlights & Taillights
      mb.addBox(-0.68, 0.58, 2.08, 0.42, 0.18, 0.12, '#FEF08A', 0.95, 0);
      mb.addBox(0.68, 0.58, 2.08, 0.42, 0.18, 0.12, '#FEF08A', 0.95, 0);
      mb.addBox(-0.68, 0.60, -2.08, 0.44, 0.18, 0.12, '#EF4444', 0.95, 0);
      mb.addBox(0.68, 0.60, -2.08, 0.44, 0.18, 0.12, '#EF4444', 0.95, 0);
      // 4 wheels
      [[-0.96, 1.32], [0.96, 1.32], [-0.96, -1.32], [0.96, -1.32]].forEach(([wx, wz]) => {
        mb.addCapsule(wx - 0.15, 0.36, wz, wx + 0.15, 0.36, wz, 0.36, 0.36, 10, '#090D16', 0, 0);
      });
      return mb.build(renderer);
    };
    return [
      makeTraffic('#FACC15', '#FEF9C3', false), // City Taxi
      makeTraffic('#38BDF8', null, false),      // Blue Sedan
      makeTraffic('#E2E8F0', '#38BDF8', true),  // City Delivery Van
      makeTraffic('#F97316', null, false),      // Orange Coupe
      makeTraffic('#22C55E', null, false)       // Emerald Sedan
    ];
  }

  function buildWindmillBladeMesh(renderer) {
    const mb = new MeshBuilder();
    mb.addSphere(0, 0, 0, 0.75, 0.75, 0.9, 6, 8, '#F8FAFC', 0.15, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const ex = Math.cos(a) * 6.8;
      const ey = Math.sin(a) * 6.8;
      mb.addCapsule(0, 0, 0.2, ex, ey, 0.2, 0.42, 0.16, 6, '#F1F5F9', 0.1, 0);
      mb.addCapsule(ex * 0.25, ey * 0.25, 0.24, ex * 0.95, ey * 0.95, 0.24, 0.55, 0.32, 5, '#38BDF8', 0.25, 0);
    }
    return mb.build(renderer);
  }

  function buildRingMesh(renderer) {
    const mb = new MeshBuilder();
    mb.addTorus(0, 0, 0, 2.5, 0.34, 20, 9, '#FACC15', 0.9, 0);
    mb.addTorus(0, 0, 0, 1.9, 0.12, 16, 6, '#38BDF8', 0.85, 1);
    mb.addOctahedron(0, 0, 0, 0.72, 0.96, 0.72, '#FEF08A', 0.98, 0);
    return mb.build(renderer);
  }

  function buildBoostMesh(renderer) {
    const mb = new MeshBuilder();
    mb.addBox(0, 0.08, 0, 5.4, 0.12, 7.8, '#0284C7', 0.7, 1);
    mb.addBox(-2.5, 0.18, 0, 0.25, 0.24, 7.8, '#38BDF8', 0.9, 0);
    mb.addBox(2.5, 0.18, 0, 0.25, 0.24, 7.8, '#38BDF8', 0.9, 0);
    mb.addBox(0, 0.15, 1.6, 3.4, 0.12, 1.1, '#FEF08A', 0.95, 0);
    mb.addBox(0, 0.15, -0.4, 3.4, 0.12, 1.1, '#FEF08A', 0.95, 0);
    mb.addBox(0, 0.15, -2.4, 3.4, 0.12, 1.1, '#FEF08A', 0.95, 0);
    return mb.build(renderer);
  }

  function addRoadRing(mb, radius, halfW, roadHex, lineHex, accentHex, segs) {
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const rIn = radius - halfW;
      const rOut = radius + halfW;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      mb.addQuad([c0 * rIn, 0.08, s0 * rIn], [c0 * rOut, 0.08, s0 * rOut], [c1 * rOut, 0.08, s1 * rOut], [c1 * rIn, 0.08, s1 * rIn], roadHex, 0, 0);
      mb.addQuad([c0 * (rOut - 0.6), 0.13, s0 * (rOut - 0.6)], [c0 * rOut, 0.13, s0 * rOut], [c1 * rOut, 0.13, s1 * rOut], [c1 * (rOut - 0.6), 0.13, s1 * (rOut - 0.6)], lineHex, 0.6, 0);
      mb.addQuad([c0 * rIn, 0.13, s0 * rIn], [c0 * (rIn + 0.6), 0.13, s0 * (rIn + 0.6)], [c1 * (rIn + 0.6), 0.13, s1 * (rIn + 0.6)], [c1 * rIn, 0.13, s1 * rIn], accentHex, 0.5, 0);
      if (i % 2 === 0) {
        mb.addQuad([c0 * (radius - 0.38), 0.12, s0 * (radius - 0.38)], [c0 * (radius + 0.38), 0.12, s0 * (radius + 0.38)], [c1 * (radius + 0.38), 0.12, s1 * (radius + 0.38)], [c1 * (radius - 0.38), 0.12, s1 * (radius - 0.38)], '#FFFFFF', 0.4, 0);
      }
    }
  }

  function buildWorld(renderer, mapId) {
    const map = getMapById(mapId);
    const mb = new MeshBuilder();
    const colliders = [];
    const ramps = [];
    const boostPads = [];
    const coinRings = [];
    const windmills = [];
    const trafficRoutes = [];

    // 1. Vast Base Ground: Outer Plains Biome + Urban Core Pad
    if (map.id === 'sunny_coast') {
      mb.addCylinder(0, -1.1, 0, WORLD_RADIUS + 80, WORLD_RADIUS + 80, 1.8, 40, '#0284C7', 0.08, 0);
      mb.addCylinder(0, -0.45, 0, WORLD_RADIUS + 14, WORLD_RADIUS + 14, 0.9, 40, '#FDE68A', 0, 0);
      mb.addCylinder(0, -0.18, 0, WORLD_RADIUS, WORLD_RADIUS, 0.4, 40, map.plainsHex, 0, 0);
      mb.addCylinder(0, -0.06, 0, 165, 165, 0.25, 32, map.groundHex, 0, 0);
    } else {
      mb.addCylinder(0, -0.65, 0, WORLD_RADIUS + 48, WORLD_RADIUS + 48, 1.0, 40, '#064E3B', 0, 0);
      mb.addTorus(0, 0.08, 0, WORLD_RADIUS + 2, 0.85, 40, 6, map.lineHex, 0.65, 1);
      // Vast Green Plains terrain across entire map
      mb.addCylinder(0, -0.14, 0, WORLD_RADIUS, WORLD_RADIUS, 0.35, 40, map.plainsHex, 0, 0);
      // Urban Metropolis core district (r = 165)
      mb.addCylinder(0, -0.05, 0, 166, 166, 0.24, 32, map.groundHex, 0, 0);
      mb.addTorus(0, 0.1, 0, 166, 0.45, 32, 6, map.lineHex, 0.45, 0);
    }

    // 2. Multi-Ring City Roads & Outer Highway Loop (r=64, r=126, r=256)
    addRoadRing(mb, 64, 9.5, map.roadHex, map.lineHex, map.accentHex, 40);
    addRoadRing(mb, 126, 13.0, map.roadHex, map.lineHex, map.accentHex, 52);
    addRoadRing(mb, 256, 14.5, map.roadHex, '#FACC15', map.lineHex, 64);

    // Scenic Winding Dirt/Gravel Rally Trail across the Plains (r ~ 345)
    const trailSegs = 68;
    for (let i = 0; i < trailSegs; i++) {
      const a0 = (i / trailSegs) * Math.PI * 2;
      const a1 = ((i + 1) / trailSegs) * Math.PI * 2;
      const r0 = 345 + Math.sin(a0 * 4) * 26;
      const r1 = 345 + Math.sin(a1 * 4) * 26;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      mb.addQuad(
        [c0 * (r0 - 9), 0.05, s0 * (r0 - 9)],
        [c0 * (r0 + 9), 0.05, s0 * (r0 + 9)],
        [c1 * (r1 + 9), 0.05, s1 * (r1 + 9)],
        [c1 * (r1 - 9), 0.05, s1 * (r1 - 9)],
        map.trailHex, 0, 0
      );
      if (i % 5 === 0) {
        const am = (a0 + a1) * 0.5;
        const rm = (r0 + r1) * 0.5;
        coinRings.push({ id: coinRings.length, x: Math.cos(am) * rm, y: 2.3, z: Math.sin(am) * rm, cooldown: 0 });
      }
    }

    // Cross Boulevards extending out to Outer Highway (540 total length!)
    mb.addBox(0, 0.09, 0, 22, 0.05, 540, map.roadHex, 0, 0);
    mb.addBox(0, 0.09, 0, 540, 0.05, 22, map.roadHex, 0, 0);
    mb.addCylinder(0, 0.11, 0, 32, 32, 0.08, 28, map.roadHex, 0, 0);
    mb.addTorus(0, 0.15, 0, 22, 0.48, 28, 8, map.accentHex, 0.75, 0);

    // Checkered Start/Finish Arch at (0, 126)
    mb.addCapsule(-1, 0, 126 - 13, -1, 12, 126 - 13, 0.85, 0.7, 10, '#1E293B', 0, 0);
    mb.addCapsule(-1, 0, 126 + 13, -1, 12, 126 + 13, 0.85, 0.7, 10, '#1E293B', 0, 0);
    mb.addBox(-1, 11.4, 126, 1.5, 2.2, 27, '#0F172A', 0.1, 0);
    for (let ck = -5; ck <= 5; ck++) {
      mb.addBox(-1, 11.4, 126 + ck * 2.2, 1.62, 1.6, 1.1, ck % 2 === 0 ? '#FFFFFF' : '#FACC15', 0.85, 0);
    }

    // Central Monument / Lighthouse
    if (map.id === 'sunny_coast') {
      mb.addCylinder(0, 3.2, 0, 3.2, 4.6, 6.4, 16, '#FFFBEB', 0.05, 0);
      mb.addCylinder(0, 6.8, 0, 2.8, 3.2, 2.4, 16, '#EF4444', 0.15, 0);
      mb.addCylinder(0, 9.5, 0, 2.4, 2.8, 3.0, 16, '#FFFBEB', 0.05, 0);
      mb.addSphere(0, 11.8, 0, 2.1, 2.1, 2.1, 8, 12, '#FEF08A', 0.95, 0);
    } else {
      mb.addCylinder(0, 1.6, 0, 4.8, 5.8, 3.2, 16, '#1E293B', 0.12, 0);
      mb.addTorus(0, 3.5, 0, 4.2, 0.35, 18, 6, '#38BDF8', 0.85, 1);
      mb.addOctahedron(0, 6.8, 0, 2.6, 3.8, 2.6, map.lineHex, 0.9, 1);
    }
    colliders.push({ x: 0, z: 0, r: 6.0 });

    // Coin rings on city rings & outer highway
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      coinRings.push({ id: coinRings.length, x: Math.cos(a) * 126, y: 2.3, z: Math.sin(a) * 126, cooldown: 0 });
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.15;
      coinRings.push({ id: coinRings.length, x: Math.cos(a) * 256, y: 2.3, z: Math.sin(a) * 256, cooldown: 0 });
    }

    // 3. Stunt Ramps in City & Plains
    const rampConfigs = [
      { x: 0, z: 90, yaw: 0 },
      { x: 0, z: -90, yaw: Math.PI },
      { x: 90, z: 0, yaw: Math.PI * 0.5 },
      { x: -90, z: 0, yaw: -Math.PI * 0.5 },
      { x: 0, z: 195, yaw: 0 },
      { x: 0, z: -195, yaw: Math.PI },
      { x: 195, z: 0, yaw: Math.PI * 0.5 },
      { x: -195, z: 0, yaw: -Math.PI * 0.5 }
    ];
    rampConfigs.forEach(rc => {
      const cos = Math.cos(rc.yaw), sin = Math.sin(rc.yaw);
      const tx = (lx, lz) => rc.x + lx * cos + lz * sin;
      const tz = (lx, lz) => rc.z - lx * sin + lz * cos;
      const p0 = [tx(-4.4, -5.2), 0.12, tz(-4.4, -5.2)];
      const p1 = [tx(4.4, -5.2), 0.12, tz(4.4, -5.2)];
      const p2 = [tx(4.4, 5.2), 3.4, tz(4.4, 5.2)];
      const p3 = [tx(-4.4, 5.2), 3.4, tz(-4.4, 5.2)];
      mb.addQuad(p0, p1, p2, p3, '#EA580C', 0.35, 0);
      mb.addQuad([tx(-1.1, -4.8), 0.18, tz(-1.1, -4.8)], [tx(1.1, -4.8), 0.18, tz(1.1, -4.8)], [tx(1.1, 4.8), 3.45, tz(1.1, 4.8)], [tx(-1.1, 4.8), 3.45, tz(-1.1, 4.8)], '#FEF08A', 0.9, 0);
      mb.addQuad([tx(-4.4, 5.2), 0.1, tz(-4.4, 5.2)], [tx(4.4, 5.2), 0.1, tz(4.4, 5.2)], p2, p3, '#7C2D12', 0, 0);
      mb.addCapsule(p0[0], p0[1] + 0.15, p0[2], p3[0], p3[1] + 0.25, p3[2], 0.2, 0.2, 6, '#38BDF8', 0.85, 0);
      mb.addCapsule(p1[0], p1[1] + 0.15, p1[2], p2[0], p2[1] + 0.25, p2[2], 0.2, 0.2, 6, '#38BDF8', 0.85, 0);

      ramps.push({ id: ramps.length, x: rc.x, z: rc.z, radius: 5.6, yaw: rc.yaw, boostY: 15.0, cooldown: 0 });
      coinRings.push({ id: coinRings.length, x: rc.x + Math.sin(rc.yaw) * 10, y: 5.2, z: rc.z + Math.cos(rc.yaw) * 10, cooldown: 0 });
    });

    // 4. Boost Pads on City Ring & Outer Highway
    [
      [126, 0], [-126, 0], [0, 126], [0, -126],
      [256, 0], [-256, 0], [0, 256], [0, -256]
    ].forEach(([bx, bz]) => {
      boostPads.push({ x: bx, z: bz, radius: 5.6 });
    });

    // 5. Streetlamps & Highway Gantries (Livelier City Lighting!)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.18;
      const ax = Math.cos(a) * 126;
      const az = Math.sin(a) * 126;
      const tx = Math.cos(a), tz = Math.sin(a);
      const pxL = ax - tx * 12.2, pzL = az - tz * 12.2;
      const pxR = ax + tx * 12.2, pzR = az + tz * 12.2;
      mb.addCapsule(pxL, 0, pzL, pxL, 8.8, pzL, 0.45, 0.35, 7, '#334155', 0, 0);
      mb.addCapsule(pxR, 0, pzR, pxR, 8.8, pzR, 0.45, 0.35, 7, '#334155', 0, 0);
      if (i % 2 === 0) {
        mb.addCapsule(pxL, 8.8, pzL, pxR, 8.8, pzR, 0.42, 0.42, 7, map.accentHex, 0.85, 1);
      } else {
        mb.addSphere(pxL, 9.0, pzL, 0.65, 0.65, 0.65, 6, 8, '#FEF08A', 0.95, 0);
        mb.addSphere(pxR, 9.0, pzR, 0.65, 0.65, 0.65, 6, 8, '#FEF08A', 0.95, 0);
      }
    }

    // 6. Dense Lively City Skyscrapers / Villas / City Parks (r = 35..160)
    const towerSpots = [
      [-42, -42, 34, '#38BDF8'], [-42, -24, 22, '#A855F7'], [-24, -42, 28, '#22D3EE'],
      [42, -42, 38, '#EC4899'], [42, -24, 21, '#0EA5E9'], [24, -42, 30, '#FACC15'],
      [-42, 42, 32, '#10B981'], [-24, 42, 24, '#3B82F6'], [-42, 24, 20, '#E879F9'],
      [42, 42, 36, '#F97316'], [24, 42, 23, '#06B6D4'], [42, 24, 27, '#818CF8'],
      [-95, -45, 42, '#38BDF8'], [-95, 45, 36, '#EC4899'], [95, -45, 44, '#FACC15'], [95, 45, 38, '#22D3EE'],
      [-45, -95, 34, '#A855F7'], [45, -95, 40, '#10B981'], [-45, 95, 30, '#F97316'], [45, 95, 35, '#0EA5E9'],
      [-105, -105, 48, '#38BDF8'], [105, -105, 52, '#E879F9'], [-105, 105, 46, '#22D3EE'], [105, 105, 50, '#FACC15']
    ];
    towerSpots.forEach(([bx, bz, bh, bcol]) => {
      if (map.id === 'sunny_coast') {
        mb.addBox(bx, bh * 0.22, bz, 12.0, bh * 0.44, 12.0, '#FFFBEB', 0.06, 0);
        mb.addBox(bx, bh * 0.45, bz, 13.4, 1.5, 13.4, bcol, 0.3, 0);
        mb.addBox(bx, bh * 0.25, bz, 12.4, 1.8, 12.4, '#38BDF8', 0.55, 0);
        colliders.push({ x: bx, z: bz, r: 7.4 });
      } else {
        mb.addBox(bx, bh * 0.5, bz, 12.5, bh, 12.5, '#0B132B', 0.05, 0);
        for (let fl = 5; fl < bh - 2; fl += 5.5) {
          mb.addBox(bx, fl, bz, 12.85, 1.15, 12.85, bcol, 0.72, 0);
        }
        mb.addBox(bx, bh + 0.5, bz, 13.4, 1.1, 13.4, bcol, 0.9, 0);
        mb.addCapsule(bx, bh + 1.0, bz, bx, bh + 6.5, bz, 0.28, 0.08, 6, '#CBD5E1', 0.3, 0);
        mb.addSphere(bx, bh + 6.7, bz, 0.5, 0.5, 0.5, 6, 8, bcol, 0.95, 0);
        colliders.push({ x: bx, z: bz, r: 8.0 });
      }
    });

    // 7. VAST PLAINS BIOME FEATURES (Rolling Hills, Windmills, Ranch Barns, Trees & Rocks)
    // Gentle rolling green hill mounds in the outer plains
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + 0.2;
      const hr = 200 + (i % 3) * 85;
      const hx = Math.cos(a) * hr, hz = Math.sin(a) * hr;
      if (Math.abs(hx) < 28 || Math.abs(hz) < 28) continue;
      mb.addSphere(hx, -2.5, hz, 24, 7.5, 24, 6, 10, map.plainsHex, 0.02, 0);
    }

    // Animated Windmills scattered across the Plains
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.35;
      const wr = i % 2 === 0 ? 205 : 300;
      const wx = Math.cos(a) * wr;
      const wz = Math.sin(a) * wr;
      if (Math.abs(wx) < 24 || Math.abs(wz) < 24) continue;
      mb.addCylinder(wx, 8.5, wz, 1.2, 2.2, 17, 10, '#F1F5F9', 0.05, 0);
      mb.addBox(wx, 17.2, wz, 2.6, 2.0, 3.0, '#1E293B', 0.1, 0);
      windmills.push({ x: wx, y: 17.2, z: wz, yaw: a + Math.PI * 0.5, phase: i * 1.1 });
      colliders.push({ x: wx, z: wz, r: 2.8 });
    }

    // Country Ranch Barns & Silos in the Plains
    [[-195, -195], [195, -195], [-195, 195], [195, 195]].forEach(([rx, rz]) => {
      mb.addBox(rx, 3.8, rz, 14, 7.6, 10, '#B91C1C', 0.06, 0);
      mb.addCylinder(rx, 9.2, rz, 0.4, 8.5, 3.6, 4, '#78350F', 0.05, 0);
      mb.addBox(rx, 2.4, rz + 5.1, 4.2, 4.8, 0.4, '#FEF3C7', 0.15, 0);
      mb.addCylinder(rx + 10, 6.2, rz - 2, 3.2, 3.2, 12.4, 10, '#CBD5E1', 0.08, 0);
      colliders.push({ x: rx, z: rz, r: 8.5 });
      colliders.push({ x: rx + 10, z: rz - 2, r: 4.0 });
    });

    // Trees & Boulders across City Parks & Plains
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const tr = i < 18 ? 156 : (292 + (i % 3) * 34);
      const tx = Math.cos(a) * tr, tz = Math.sin(a) * tr;
      if (Math.abs(tx) < 22 || Math.abs(tz) < 22) continue;
      if (map.id === 'sunny_coast') {
        mb.addCapsule(tx, 0, tz, tx + 1.1, 10.8, tz, 0.65, 0.38, 8, '#92400E', 0, 0);
        for (let f = 0; f < 5; f++) {
          const fa = (f / 5) * Math.PI * 2 + i * 0.4;
          mb.addCapsule(tx + 1.1, 10.9, tz, tx + 1.1 + Math.cos(fa) * 4.4, 9.6, tz + Math.sin(fa) * 4.4, 0.42, 0.12, 6, '#16A34A', 0.08, 0);
        }
      } else {
        mb.addCapsule(tx, 0, tz, tx, 7.2, tz, 0.68, 0.36, 7, '#78350F', 0, 0);
        mb.addSphere(tx, 8.8, tz, 3.2, 2.8, 3.2, 7, 10, i % 2 === 0 ? '#16A34A' : '#22C55E', 0.05, 0);
      }
      colliders.push({ x: tx, z: tz, r: 2.3 });
    }

    // 8. Live AI Traffic Routes (16 Vehicles driving around City Rings & Outer Highway)
    for (let i = 0; i < 6; i++) {
      trafficRoutes.push({
        type: 'ring',
        radius: i % 2 === 0 ? 60 : 68,
        dir: i % 2 === 0 ? 1 : -1,
        angle: (i / 6) * Math.PI * 2,
        speed: 14 + (i % 3) * 3,
        meshIdx: i % 5
      });
    }
    for (let i = 0; i < 6; i++) {
      trafficRoutes.push({
        type: 'ring',
        radius: i % 2 === 0 ? 120 : 132,
        dir: i % 2 === 0 ? 1 : -1,
        angle: (i / 6) * Math.PI * 2 + 0.3,
        speed: 20 + (i % 3) * 4,
        meshIdx: (i + 1) % 5
      });
    }
    for (let i = 0; i < 4; i++) {
      trafficRoutes.push({
        type: 'ring',
        radius: i % 2 === 0 ? 250 : 262,
        dir: i % 2 === 0 ? 1 : -1,
        angle: (i / 4) * Math.PI * 2,
        speed: 28 + (i % 2) * 5,
        meshIdx: (i + 2) % 5
      });
    }

    return {
      map,
      staticMesh: mb.build(renderer),
      ringMesh: buildRingMesh(renderer),
      boostMesh: buildBoostMesh(renderer),
      trafficMeshes: buildTrafficMeshes(renderer),
      windmillBladeMesh: buildWindmillBladeMesh(renderer),
      colliders,
      ramps,
      boostPads,
      coinRings,
      windmills,
      trafficRoutes
    };
  }

  return {
    WORLD_RADIUS,
    CARS,
    PAINTS,
    MAPS,
    getCarById,
    getMapById,
    buildCarRig,
    buildWorld
  };
})();
