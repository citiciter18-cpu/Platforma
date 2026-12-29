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
    },
    {
      id: 'astra_63',
      name: 'Астра 6.3',
      cls: 'S++',
      tag: 'ASTRA 6.3 • S++',
      desc: 'Флагманский гипер-GT в дизайне Astra 6.3: скульптурный кузов, панорамное стекло, LED-монобар и квадро-выхлоп!',
      defaultColor: '#5EA8FF',
      accentColor: '#00F5FF',
      costCoins: 15000000,
      costAisiki: 600,
      maxSpeed: 408,
      accel: 92,
      handling: 3.45,
      driftBonus: 3.10,
      earnMul: 4.50,
      shape: 'astra',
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
    { id: 'obsidian', name: 'Карбон', hex: '#1E293B', cost: 22000 },
    { id: 'astra_pearl', name: 'Перламутр Астра', hex: '#9FD8FF', cost: 30000 }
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

  /* ====================================================================
   * ASTRA 6.3 SCULPTED CAR STYLING KIT v3
   * Car bodies are LOFTED through superellipse cross-sections (like a
   * real surfacing workflow): smooth continuous fenders, shoulder and
   * deck, with gradient candy paint, painted stripes, two-tone carbon
   * lower band and wheel-arch shading baked into vertex colors.
   * Wheels are LATHE-turned (tire profile with grooves, rim lip,
   * swept turbine spokes, drilled brake disc and caliper).
   * Dimensions stay compatible with driving physics.
   * ==================================================================== */
  const CARBON_COL = '#11151D';
  const CHROME_COL = '#D9E4F0';
  const GLASS_COL = '#0A1730';
  const _rgbCache2 = Object.create(null);

  function rgbOf(hex) {
    const Engine3D = window.Engine3D;
    if (Engine3D && Engine3D.hexToRgb) return Engine3D.hexToRgb(hex);
    if (Array.isArray(hex)) return hex;
    const key = String(hex);
    if (_rgbCache2[key]) return _rgbCache2[key];
    const h = key.replace('#', '');
    const num = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16) || 0;
    const out = [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
    _rgbCache2[key] = out;
    return out;
  }
  function paintMix(a, b, t) {
    const k = Math.min(1, Math.max(0, t));
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  }
  function smooth01(t) {
    const k = Math.min(1, Math.max(0, t));
    return k * k * (3 - 2 * k);
  }
  function S(z, hw, yBot, yTop, p) {
    return { z, hw, yBot, yTop, p: p || 3.2 };
  }

  /* Emit one smooth vertex-colored triangle into a MeshBuilder */
  function emitVertTri(mb, a, b, c) {
    mb.pushVertex(a.p[0], a.p[1], a.p[2], a.n[0], a.n[1], a.n[2], a.rgb, a.em, a.neon);
    mb.pushVertex(b.p[0], b.p[1], b.p[2], b.n[0], b.n[1], b.n[2], b.rgb, b.em, b.neon);
    mb.pushVertex(c.p[0], c.p[1], c.p[2], c.n[0], c.n[1], c.n[2], c.rgb, c.em, c.neon);
    mb.tris.push({
      p0: a.p, p1: b.p, p2: c.p,
      n: [(a.n[0] + b.n[0] + c.n[0]) / 3, (a.n[1] + b.n[1] + c.n[1]) / 3, (a.n[2] + b.n[2] + c.n[2]) / 3],
      rgb: [(a.rgb[0] + b.rgb[0] + c.rgb[0]) / 3, (a.rgb[1] + b.rgb[1] + c.rgb[1]) / 3, (a.rgb[2] + b.rgb[2] + c.rgb[2]) / 3],
      emissive: (a.em + b.em + c.em) / 3, neon: (a.neon + b.neon + c.neon) / 3
    });
  }

  /* Loft a smooth surface through cross-sections (front z+ to rear z-) */
  function addLoft(mb, sections, ringN, paintFn) {
    const n = ringN || 24;
    const rings = sections.map((sec, i) => {
      const cy = (sec.yTop + sec.yBot) * 0.5;
      const halfH = (sec.yTop - sec.yBot) * 0.5;
      const ring = [];
      for (let j = 0; j < n; j++) {
        const th = (j / n) * Math.PI * 2;
        const c = Math.cos(th), sn = Math.sin(th);
        const ex = 2 / sec.p;
        const px = sec.hw * Math.sign(c) * Math.pow(Math.abs(c), ex);
        const py = cy + halfH * Math.sign(sn) * Math.pow(Math.abs(sn), ex);
        ring.push([px, py, sec.z]);
      }
      return ring;
    });
    const grid = rings.map((ring, i) => {
      const sec = sections[i];
      const cy = (sec.yTop + sec.yBot) * 0.5;
      const tSec = sections.length > 1 ? i / (sections.length - 1) : 0;
      return ring.map((p, j) => {
        const prevJ = ring[(j - 1 + n) % n], nextJ = ring[(j + 1) % n];
        const iPrev = rings[Math.max(0, i - 1)][j], iNext = rings[Math.min(rings.length - 1, i + 1)][j];
        const tA = [nextJ[0] - prevJ[0], nextJ[1] - prevJ[1], nextJ[2] - prevJ[2]];
        const tL = [iNext[0] - iPrev[0], iNext[1] - iPrev[1], iNext[2] - iPrev[2]];
        let nx = tL[1] * tA[2] - tL[2] * tA[1];
        let ny = tL[2] * tA[0] - tL[0] * tA[2];
        let nz = tL[0] * tA[1] - tL[1] * tA[0];
        const ll = Math.hypot(nx, ny, nz) || 1;
        nx /= ll; ny /= ll; nz /= ll;
        if (nx * p[0] + ny * (p[1] - cy) < 0) { nx = -nx; ny = -ny; nz = -nz; }
        const span = Math.max(0.001, sec.yTop - sec.yBot);
        const topness = (p[1] - sec.yBot) / span;
        const paint = paintFn({ x: p[0], y: p[1], z: p[2], sec: Object.assign({}, sec, { cy, t: tSec }), topness, th: (j / n) * Math.PI * 2 });
        return { p, n: [nx, ny, nz], rgb: paint.rgb, em: paint.em || 0, neon: paint.neon || 0 };
      });
    });
    for (let i = 0; i < grid.length - 1; i++) {
      for (let j = 0; j < n; j++) {
        const a = grid[i][j], b = grid[i][(j + 1) % n], c = grid[i + 1][(j + 1) % n], d = grid[i + 1][j];
        emitVertTri(mb, a, b, c);
        emitVertTri(mb, a, c, d);
      }
    }
    /* End caps (fans) */
    const capAt = (i, dirZ) => {
      const sec = sections[i];
      const cy = (sec.yTop + sec.yBot) * 0.5;
      const paint = paintFn({ x: 0, y: cy, z: sec.z, sec: Object.assign({}, sec, { cy, t: i / Math.max(1, sections.length - 1) }), topness: 0.5, th: 0 });
      const center = { p: [0, cy, sec.z], n: [0, 0, dirZ], rgb: paint.rgb, em: paint.em || 0, neon: paint.neon || 0 };
      const ring = grid[i];
      for (let j = 0; j < n; j++) {
        const a = ring[j], b = ring[(j + 1) % n];
        if (dirZ > 0) emitVertTri(mb, center, b, a);
        else emitVertTri(mb, center, a, b);
      }
    };
    capAt(0, 1);
    capAt(sections.length - 1, -1);
  }

  /* Surface helpers over a section list (descending z) */
  function loftSectionAt(sections, z) {
    if (!sections || sections.length === 0) return null;
    if (z >= sections[0].z) return sections[0];
    if (z <= sections[sections.length - 1].z) return sections[sections.length - 1];
    for (let i = 0; i < sections.length - 1; i++) {
      const a = sections[i], b = sections[i + 1];
      if (z <= a.z && z >= b.z) {
        const t = (a.z - z) / Math.max(0.0001, a.z - b.z);
        return {
          z, hw: a.hw + (b.hw - a.hw) * t,
          yBot: a.yBot + (b.yBot - a.yBot) * t,
          yTop: a.yTop + (b.yTop - a.yTop) * t,
          p: a.p + (b.p - a.p) * t
        };
      }
    }
    return sections[0];
  }
  function loftSurfX(sections, z, y) {
    const s = loftSectionAt(sections, z);
    if (!s) return 1;
    const cy = (s.yTop + s.yBot) * 0.5;
    const halfH = Math.max(0.01, (s.yTop - s.yBot) * 0.5);
    const q = Math.max(0.02, 1 - Math.pow(Math.abs((y - cy) / halfH), s.p));
    return s.hw * Math.pow(q, 1 / s.p);
  }
  function loftSurfY(sections, z, x) {
    const s = loftSectionAt(sections, z);
    if (!s) return 1;
    const cy = (s.yTop + s.yBot) * 0.5;
    const halfH = Math.max(0.01, (s.yTop - s.yBot) * 0.5);
    const q = Math.max(0.0, 1 - Math.pow(Math.abs(x / Math.max(0.01, s.hw)), s.p));
    return cy + halfH * Math.pow(q, 1 / s.p);
  }

  /* Lathe (revolve a profile around the X axis) for tires, rims, discs */
  function addLatheX(mb, cx, cy, cz, profile, segs, paintFn) {
    const n = segs || 36;
    const grid = profile.map((pr, i) => {
      const [px, pr2] = pr;
      const row = [];
      for (let j = 0; j < n; j++) {
        const th = (j / n) * Math.PI * 2;
        const p = [cx + px, cy + pr2 * Math.cos(th), cz + pr2 * Math.sin(th)];
        row.push({ p, th, x: px, r: pr2 });
      }
      return row;
    });
    const out = grid.map((row, i) => row.map((v, j) => {
      const prevJ = row[(j - 1 + n) % n].p, nextJ = row[(j + 1) % n].p;
      const iPrev = grid[Math.max(0, i - 1)][j].p, iNext = grid[Math.min(grid.length - 1, i + 1)][j].p;
      const tT = [nextJ[0] - prevJ[0], nextJ[1] - prevJ[1], nextJ[2] - prevJ[2]];
      const tP = [iNext[0] - iPrev[0], iNext[1] - iPrev[1], iNext[2] - iPrev[2]];
      let nx = tT[1] * tP[2] - tT[2] * tP[1];
      let ny = tT[2] * tP[0] - tT[0] * tP[2];
      let nz = tT[0] * tP[1] - tT[1] * tP[0];
      const ll = Math.hypot(nx, ny, nz) || 1;
      nx /= ll; ny /= ll; nz /= ll;
      const paint = paintFn({ x: v.x, r: v.r, th: v.th });
      return { p: v.p, n: [nx, ny, nz], rgb: paint.rgb, em: paint.em || 0, neon: paint.neon || 0 };
    }));
    for (let i = 0; i < out.length - 1; i++) {
      for (let j = 0; j < n; j++) {
        const a = out[i][j], b = out[i][(j + 1) % n], c = out[i + 1][(j + 1) % n], d = out[i + 1][j];
        emitVertTri(mb, a, b, c);
        emitVertTri(mb, a, c, d);
      }
    }
  }

  /* Oriented box (rotations about X, then Y, then Z) for wings, canards, panels */
  function addRotBox(mb, cx, cy, cz, sx, sy, sz, ax, ay, az, col, em, neon) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const ca = Math.cos(ax || 0), sa = Math.sin(ax || 0);
    const cb = Math.cos(ay || 0), sb = Math.sin(ay || 0);
    const cc = Math.cos(az || 0), sc = Math.sin(az || 0);
    const corners = [];
    const locals = [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz], [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]];
    for (const [lx, ly, lz] of locals) {
      const y1 = ly * ca - lz * sa, z1 = ly * sa + lz * ca, x1 = lx;
      const x2 = x1 * cb + z1 * sb, z2 = -x1 * sb + z1 * cb, y2 = y1;
      const x3 = x2 * cc - y2 * sc, y3 = x2 * sc + y2 * cc, z3 = z2;
      corners.push([cx + x3, cy + y3, cz + z3]);
    }
    const faces = [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [3, 7, 6, 2], [0, 1, 5, 4]];
    for (const f of faces) mb.addQuad(corners[f[0]], corners[f[1]], corners[f[2]], corners[f[3]], col, em, neon);
  }

  /* Sculpted fender brow over a dark wheel-arch well */
  function addSculptFenders(mb, hw, frontZ, rearZ, wheelY, col, sc) {
    const k = sc || 1;
    for (const wz of [frontZ, rearZ]) {
      for (const sx of [-1, 1]) {
        mb.addSphere(sx * (hw - 0.06), wheelY + 0.18, wz, 0.28 * k, 0.40 * k, 0.62 * k, 7, 10, '#0B0F16', 0, 0);
        mb.addSphere(sx * (hw - 0.03), wheelY + 0.42 * k, wz, 0.27 * k, 0.29 * k, 0.64 * k, 8, 11, col, 0.07, 0);
      }
    }
  }

  /* Wing mirrors on short stalks with reflective glass */
  function addMirrorKit(mb, startX, y, z, col, big) {
    const s = big ? 1.45 : 1;
    for (const sx of [-1, 1]) {
      mb.addCapsule(sx * startX, y, z, sx * (startX + 0.30 * s), y + 0.13 * s, z + 0.04, 0.035 * s, 0.035 * s, 6, CARBON_COL, 0.05, 0);
      mb.addSphere(sx * (startX + 0.37 * s), y + 0.16 * s, z + 0.05, 0.17 * s, 0.10 * s, 0.09 * s, 6, 9, col, 0.06, 0);
      mb.addSphere(sx * (startX + 0.37 * s), y + 0.16 * s, z - 0.03, 0.12 * s, 0.07 * s, 0.045 * s, 5, 8, '#AEE6FF', 0.35, 0);
    }
  }

  /* LED headlights on the hood leading edge, DRL chevrons, rear light bar */
  function addLightKit(mb, hw, fz, rz, fy, ry, accent, fullBar, neonFlag, sections) {
    const sy = (z, x, fb) => sections ? loftSurfY(sections, z, x) : fb;
    for (const sx of [-1, 1]) {
      const hy = sy(fz, sx * hw * 0.68, fy) + 0.015;
      mb.addSphere(sx * hw * 0.68, hy, fz, 0.29, 0.095, 0.15, 6, 9, '#FFF6D8', 0.95, 0);
      mb.addCapsule(0, sy(fz + 0.16, 0, fy) + 0.035, fz + 0.16, sx * hw * 0.84, sy(fz - 0.24, sx * hw * 0.84, fy) + 0.035, fz - 0.24, 0.036, 0.036, 6, fullBar ? '#9BEAFF' : '#EAF6FF', 0.9, neonFlag);
      const ty = sy(rz, sx * hw * 0.68, ry) - 0.015;
      mb.addSphere(sx * hw * 0.68, ty, rz, 0.31, 0.095, 0.12, 6, 9, '#FF2A55', 0.95, 0);
      mb.addCapsule(sx * hw * 0.68, ty + 0.03, rz - 0.08, 0, sy(rz, 0, ry) + 0.02, rz - 0.04, 0.034, 0.034, 6, '#FF3355', 0.9, neonFlag);
    }
    if (fullBar) {
      mb.addCapsule(-hw * 0.42, sy(fz + 0.17, -hw * 0.42, fy) + 0.035, fz + 0.17, hw * 0.42, sy(fz + 0.17, hw * 0.42, fy) + 0.035, fz + 0.17, 0.040, 0.040, 6, '#9BEAFF', 0.95, neonFlag);
    }
    mb.addSphere(0, fy - 0.30, fz + 0.36, hw * 0.52, 0.13, 0.13, 7, 11, CARBON_COL, 0.02, 0);
  }

  /* Carbon front splitter with canard fins */
  function addSplitterKit(mb, hw, fz, y, trim, neonFlag) {
    mb.addBox(0, y, fz - 0.55, hw * 1.86, 0.09, 0.62, CARBON_COL, 0.03, 0);
    for (const sx of [-1, 1]) {
      addRotBox(mb, sx * hw * 0.95, y + 0.14, fz - 0.26, 0.05, 0.16, 0.36, 0, sx * 0.4, 0, trim, 0.3, neonFlag);
    }
    mb.addBox(0, y + 0.10, fz - 0.58, 0.05, 0.14, 0.30, CARBON_COL, 0.02, 0);
  }

  /* Rear diffuser strakes + chrome exhaust tips (dual / quad / centre / single) */
  function addRearAeroKit(mb, hw, rz, y, mode, neonFlag) {
    mb.addBox(0, y - 0.20, rz + 0.16, hw * 1.30, 0.20, 0.40, CARBON_COL, 0.02, 0);
    for (let i = -2; i <= 2; i++) {
      mb.addBox(i * hw * 0.26, y - 0.18, rz + 0.08, 0.045, 0.17, 0.40, '#1C2432', 0.05, 0);
    }
    const xs = mode === 'quad' ? [-0.62, -0.40, 0.40, 0.62]
      : mode === 'center' ? [-0.16, 0, 0.16]
      : mode === 'single' ? [0]
      : [-0.52, 0.52];
    for (const f of xs) {
      const x = f * hw;
      mb.addCapsule(x, y - 0.02, rz + 0.02, x, y - 0.02, rz - 0.32, 0.078, 0.062, 8, CHROME_COL, 0.10, 0);
      mb.addCapsule(x, y - 0.02, rz - 0.26, x, y - 0.02, rz - 0.34, 0.050, 0.045, 8, '#05070A', 0, 0);
    }
  }

  /* Tilted aero rear wing with endplates, optional second flap + LED edge */
  function addRearWingKit(mb, width, y, z, col, trim, neonFlag, big) {
    for (const sx of [-1, 1]) {
      mb.addBox(sx * width * 0.30, y + 0.13, z + 0.04, 0.07, 0.34, 0.18, CARBON_COL, 0.02, 0);
      mb.addBox(sx * width * 0.5, y + 0.30, z, 0.05, 0.24, 0.52, col, 0.06, 0);
    }
    addRotBox(mb, 0, y + 0.30, z, width, 0.07, 0.42, -0.15, 0, 0, CARBON_COL, 0.04, 0);
    if (big) {
      addRotBox(mb, 0, y + 0.44, z - 0.18, width * 0.96, 0.045, 0.27, -0.34, 0, 0, trim, 0.22, neonFlag);
    }
    mb.addBox(0, y + 0.26, z - 0.22, width * 0.96, 0.035, 0.045, trim, 0.55, neonFlag);
  }

  function addSharkFin(mb, y, z, col) {
    mb.addOctahedron(0, y, z, 0.05, 0.18, 0.26, col, 0.06, 0);
  }

  /* Body paint: candy gradient, carbon lower band, painted stripes,
     side accent band and wheel-arch shading — all in vertex colors. */
  function makeBodyPaint(o) {
    const base = o.base, light = o.light || paintMix(base, [1, 1, 1], 0.22);
    const carbon = o.carbon || rgbOf('#11151D');
    return (ctx) => {
      let rgb = base.slice();
      rgb = paintMix(rgb, light, Math.max(0, ctx.topness - 0.55) * 0.55);
      let em = o.emBase || 0.05;
      let neon = 0;
      const lowerY = o.lowerY !== undefined ? o.lowerY : 0.48;
      const tLow = smooth01((lowerY - ctx.y) / 0.22);
      if (tLow > 0) rgb = paintMix(rgb, carbon, tLow * 0.92);
      if (o.bumperCarbon && ctx.z > 1.95 && ctx.y < 0.55) {
        rgb = paintMix(rgb, carbon, smooth01((ctx.z - 1.95) / 0.3) * 0.7);
      }
      if (o.stripe) {
        let m = 0;
        if (o.stripeMode === 'twin') {
          const d = Math.abs(Math.abs(ctx.x) - 0.20);
          m = smooth01((0.085 - d) / 0.04);
        } else {
          m = smooth01(((o.stripeW || 0.17) - Math.abs(ctx.x)) / 0.035);
        }
        m *= smooth01((ctx.topness - 0.70) / 0.20);
        if (m > 0.01) {
          rgb = paintMix(rgb, o.stripe, m);
          em += m * (o.stripeEm || 0.1);
          if (m > 0.5) neon = o.stripeNeon || 0;
        }
      }
      if (o.sideBand) {
        const d = Math.abs(ctx.y - o.sideBandY);
        const m = smooth01((0.10 - d) / 0.05) * smooth01((Math.abs(ctx.x) - ctx.sec.hw * 0.5) / 0.12);
        if (m > 0.01) rgb = paintMix(rgb, o.sideBand, m * 0.92);
      }
      if (o.archShade) {
        let shade = 0;
        for (const wz of [1.42, -1.42]) {
          const d = Math.hypot(ctx.y - 0.41, ctx.z - wz);
          const m = smooth01(((0.41 + 0.36) - d) / 0.30) * smooth01((Math.abs(ctx.x) - 0.50) / 0.25);
          shade = Math.max(shade, m);
        }
        if (shade > 0) rgb = [rgb[0] * (1 - 0.40 * shade), rgb[1] * (1 - 0.40 * shade), rgb[2] * (1 - 0.40 * shade)];
      }
      return { rgb, em, neon };
    };
  }

  /* Glass canopy paint: deep-to-sky gradient + painted roof panel + stripe */
  function makeCanopyPaint(o) {
    return (ctx) => {
      const top = smooth01((ctx.topness - 0.30) / 0.60);
      let rgb = paintMix(o.glassDark, o.glassLight, top * 0.9);
      rgb = paintMix(rgb, o.glassLight, smooth01((ctx.z - 0.1) / 1.4) * 0.22 * (1 - top));
      let neon = 0;
      if (o.roof) {
        const win = smooth01((ctx.sec.t - 0.16) / 0.16) * (1 - smooth01((ctx.sec.t - 0.74) / 0.18));
        const m = smooth01((top - 0.42) / 0.30) * win;
        if (m > 0.01) rgb = paintMix(rgb, o.roof, m);
      }
      if (o.stripe) {
        let m = 0;
        if (o.stripeMode === 'twin') {
          const d = Math.abs(Math.abs(ctx.x) - 0.20);
          m = smooth01((0.085 - d) / 0.04);
        } else {
          m = smooth01(((o.stripeW || 0.17) - Math.abs(ctx.x)) / 0.035);
        }
        m *= smooth01((top - 0.45) / 0.3);
        if (m > 0.01) {
          rgb = paintMix(rgb, o.stripe, m);
          if (m > 0.5) neon = o.stripeNeon || 0;
        }
      }
      return { rgb, em: 0.07, neon };
    };
  }

  /* Road-car body sections (front -> rear), parameterized by heights/width */
  function roadSections(o) {
    const W = o.w || 1;
    const yb = o.yBot !== undefined ? o.yBot : 0.24;
    return [
      S(2.46, 0.34 * W, yb + 0.12, o.noseTop, 2.1),
      S(2.34, 0.76 * W, yb + 0.02, o.noseTop + 0.05, 2.5),
      S(2.02, 0.96 * W, yb, o.hoodTop - 0.10, 2.9),
      S(1.58, 1.02 * W, yb, o.hoodTop - 0.03, 3.2),
      S(1.42, 1.05 * W, yb, o.hoodTop, 3.3),
      S(0.95, 1.04 * W, yb, o.beltTop - 0.05, 3.4),
      S(0.20, 1.03 * W, yb, o.beltTop, 3.4),
      S(-0.70, 1.04 * W, yb, o.beltTop + 0.01, 3.4),
      S(-1.42, 1.07 * W, yb, o.tailTop + 0.02, 3.3),
      S(-1.95, 1.03 * W, yb, o.tailTop, 3.0),
      S(-2.26, 0.95 * W, yb + 0.02, o.tailTop - 0.07, 2.6),
      S(-2.42, 0.55 * W, yb + 0.10, o.tailTop - 0.18, 2.1)
    ];
  }

  /* Glasshouse canopy sections (windshield -> roof -> rear glass) */
  function canopySections(o) {
    return [
      S(o.z0, 0.30, o.yBot, o.yBot + 0.16, 2.4),
      S(o.z0 - 0.38, 0.64 * o.w, o.yBot, o.yMid - 0.16, 2.6),
      S(o.z1, o.w, o.yBot, o.yTop, 2.9),
      S(o.z2, o.w * 0.98, o.yBot, o.yTop - 0.01, 2.9),
      S(o.z3, o.w * 0.84, o.yBot, o.yBot + (o.yTop - o.yBot) * 0.58, 2.6),
      S(o.z4, 0.44 * o.w, o.yBot, o.yBot + 0.18, 2.3)
    ];
  }

  /* Build sculpted Astra 6.3 v3 3D Car Rig for all body shapes */
  function buildCarRig(renderer, carDef, paintHex) {
    const col = paintHex || carDef.defaultColor || '#38BDF8';
    const trim = carDef.accentColor || '#E2E8F0';
    const glass = GLASS_COL;
    const carbon = CARBON_COL;
    const chrome = CHROME_COL;
    const body = new MeshBuilder();
    const s = carDef.shape || 'coupe';
    const isOffroad = s === 'pickup' || s === 'suv' || s === 'buggy';
    const neonFlag = carDef.neonTier === 2 ? 2 : (carDef.neonTier ? 1 : 0);
    const baseRgb = rgbOf(col);
    const trimRgb = rgbOf(trim);
    const carbonRgb = rgbOf(carbon);
    const glassDark = rgbOf('#071224');
    const glassLight = rgbOf('#3D7FB8');

    if (carDef.neonTier > 0) {
      const underCol = carDef.neonTier === 2 ? '#FF3B8D' : col;
      body.addSphere(0, 0.17, 0, 0.98, 0.10, 2.05, 7, 12, underCol, 0.85, neonFlag);
      for (const sx of [-1, 1]) {
        body.addCapsule(sx * 0.99, 0.20, 1.90, sx * 0.99, 0.20, -1.90, 0.045, 0.045, 6, underCol, 0.95, neonFlag);
        body.addCapsule(sx * 0.86, 0.20, 2.02, -sx * 0.86, 0.20, 2.02, 0.045, 0.045, 6, underCol, 0.95, neonFlag);
      }
    }

    /* Shared kit dimensions (defaults overridden per shape) */
    let HW = 1.06, FZ = 2.02, RZ = -2.30, FY = 0.80, RY = 0.84;
    let MIRX = 0.78, MIRY = 1.04, MIRZ = 0.80;
    let doLights = true, doFenders = true, doMirrors = true, doSplitter = true, doSide = true, doRearAero = true, doPanelLines = true;
    let doors = '2';
    let exhaustMode = 'dual', archScale = 0.85;
    let SECS = null;
    const paintOpts = { base: baseRgb, carbon: carbonRgb, emBase: 0.05, archShade: true, bumperCarbon: true, lowerY: 0.48 };

    if (s === 'astra') {
      /* ============ ASTRA 6.3 — flagship sculpted GT coupe ============ */
      HW = 1.09; FZ = 2.02; RZ = -2.30; FY = 0.78; RY = 0.86;
      MIRX = 0.80; MIRY = 1.06; MIRZ = 0.72; exhaustMode = 'quad';
      SECS = roadSections({ w: 1.03, noseTop: 0.58, hoodTop: 0.86, beltTop: 0.96, tailTop: 0.94 });
      addLoft(body, SECS, 28, makeBodyPaint(Object.assign({}, paintOpts, { stripe: trimRgb, stripeW: 0.17, stripeEm: 0.5, stripeNeon: neonFlag })));
      const can = canopySections({ z0: 1.18, z1: 0.45, z2: -0.55, z3: -1.25, z4: -1.72, w: 0.82, yBot: 0.80, yMid: 1.18, yTop: 1.42 });
      addLoft(body, can, 24, makeCanopyPaint({ glassDark, glassLight, roof: carbonRgb, stripe: trimRgb, stripeW: 0.17, stripeNeon: neonFlag }));
      for (let i = 0; i < 3; i++) {
        body.addBox(0, 0.97 - i * 0.03, -1.30 - i * 0.28, 0.94, 0.045, 0.13, carbon, 0.03, 0);
      }
      body.addOctahedron(0, 0.84, -2.44, 0.11, 0.11, 0.06, trim, 0.8, neonFlag);
      addRearWingKit(body, 2.00, 1.06, -2.24, col, trim, neonFlag, true);
      addSharkFin(body, 1.40, -1.05, col);
    } else if (s === 'f1') {
      /* Open-wheel formula car: smooth pods, halo, twin-element wings */
      doLights = false; doFenders = false; doMirrors = false; doSplitter = false; doSide = false; doRearAero = false; doPanelLines = false;
      body.addSphere(0, 0.20, -0.10, 0.82, 0.10, 2.35, 7, 12, carbon, 0.02, 0);
      body.addCapsule(0, 0.42, 0.90, 0, 0.34, 2.75, 0.17, 0.07, 8, col, 0.07, 0);
      addRotBox(body, 0, 0.16, 2.72, 2.50, 0.05, 0.55, 0.12, 0, 0, carbon, 0.03, 0);
      addRotBox(body, 0, 0.26, 2.52, 2.30, 0.04, 0.32, 0.30, 0, 0, trim, 0.18, 0);
      for (const sx of [-1, 1]) {
        body.addBox(sx * 1.24, 0.30, 2.68, 0.05, 0.30, 0.62, col, 0.07, 0);
        addRotBox(body, sx * 1.05, 0.38, 2.45, 0.34, 0.04, 0.22, 0, sx * -0.5, 0, trim, 0.18, 0);
        body.addSphere(sx * 0.60, 0.48, -0.35, 0.36, 0.30, 1.15, 8, 12, col, 0.07, 0);
      }
      body.addSphere(0, 0.72, -1.05, 0.34, 0.30, 1.25, 8, 12, col, 0.07, 0);
      body.addSphere(0, 1.02, -0.55, 0.26, 0.24, 0.55, 8, 12, col, 0.07, 0);
      body.addSphere(0, 1.04, 0.02, 0.16, 0.13, 0.10, 7, 10, carbon, 0.02, 0);
      body.addSphere(0, 0.78, -0.05, 0.34, 0.16, 0.62, 7, 10, carbon, 0.02, 0);
      body.addTorus(0, 1.00, -0.05, 0.34, 0.045, 14, 6, trim, 0.15, 0);
      body.addCapsule(0, 1.00, 0.28, 0, 0.82, 0.45, 0.040, 0.040, 6, trim, 0.15, 0);
      for (const sx of [-1, 1]) {
        body.addCapsule(sx * 0.30, 1.00, -0.35, sx * 0.34, 0.84, -0.55, 0.040, 0.040, 6, trim, 0.15, 0);
        body.addCapsule(sx * 0.30, 1.02, 0.12, sx * 0.48, 1.08, 0.18, 0.025, 0.025, 5, carbon, 0.05, 0);
        body.addSphere(sx * 0.52, 1.09, 0.19, 0.09, 0.06, 0.05, 5, 7, col, 0.07, 0);
      }
      body.addSphere(0, 0.98, -0.18, 0.23, 0.23, 0.24, 8, 12, trim, 0.15, 0);
      addRotBox(body, 0, 1.00, 0.02, 0.30, 0.10, 0.06, -0.3, 0, 0, glass, 0.3, 0);
      addRotBox(body, 0, 0.60, 1.40, 0.18, 0.03, 1.60, 0.08, 0, 0, trim, 0.3, 0);
      addRotBox(body, 0, 0.88, -0.60, 0.20, 0.03, 1.40, -0.05, 0, 0, trim, 0.3, 0);
      addRotBox(body, 0, 1.02, -1.60, 0.20, 0.03, 0.90, -0.12, 0, 0, trim, 0.3, 0);
      body.addCapsule(0, 0.95, -1.85, 0, 1.18, -2.15, 0.06, 0.06, 7, carbon, 0.03, 0);
      addRotBox(body, 0, 1.22, -2.28, 1.15, 0.05, 0.40, -0.18, 0, 0, carbon, 0.04, 0);
      addRotBox(body, 0, 1.32, -2.42, 1.10, 0.04, 0.30, -0.38, 0, 0, trim, 0.2, 0);
      for (const sx of [-1, 1]) {
        body.addBox(sx * 0.58, 1.26, -2.32, 0.05, 0.34, 0.55, col, 0.07, 0);
      }
      addRotBox(body, 0, 0.78, -2.35, 0.95, 0.04, 0.26, -0.2, 0, 0, carbon, 0.03, 0);
      body.addBox(0, 1.02, -2.52, 0.16, 0.10, 0.05, '#FF2A55', 0.95, 0);
      addRotBox(body, 0, 0.34, -2.30, 1.15, 0.30, 0.55, 0.25, 0, 0, carbon, 0.02, 0);
      for (let i = -1.5; i <= 1.5; i++) {
        body.addBox(i * 0.28, 0.36, -2.48, 0.045, 0.30, 0.34, '#1C2432', 0.04, 0);
      }
    } else if (s === 'lemans') {
      /* LMP prototype: lofted body, teardrop canopy, dorsal fin, swan-neck wing */
      doLights = false; doFenders = false; doMirrors = false; doSplitter = false; doSide = false; doRearAero = false; doPanelLines = false;
      HW = 1.14;
      SECS = roadSections({ w: 1.09, noseTop: 0.52, hoodTop: 0.74, beltTop: 0.80, tailTop: 0.78 });
      addLoft(body, SECS, 28, makeBodyPaint(Object.assign({}, paintOpts, { lowerY: 0.42 })));
      for (const sx of [-1, 1]) {
        body.addSphere(sx * 0.74, 0.62, 1.35, 0.38, 0.28, 1.15, 8, 12, col, 0.07, 0);
        body.addSphere(sx * 0.80, 0.64, -1.45, 0.40, 0.30, 0.95, 8, 12, col, 0.07, 0);
        body.addSphere(sx * 1.06, 0.56, -0.90, 0.14, 0.22, 0.60, 7, 10, carbon, 0.02, 0);
        body.addSphere(sx * 0.74, 0.80, 1.85, 0.11, 0.10, 0.11, 6, 9, '#FFF6D8', 0.95, 0);
        body.addSphere(sx * 0.97, 0.74, 1.55, 0.09, 0.08, 0.09, 6, 8, '#FFF6D8', 0.95, 0);
        body.addCapsule(sx * 0.54, 0.90, 0.55, sx * 0.68, 0.96, 0.62, 0.025, 0.025, 5, carbon, 0.05, 0);
        body.addSphere(sx * 0.71, 0.97, 0.63, 0.08, 0.055, 0.05, 5, 7, col, 0.07, 0);
      }
      const canL = canopySections({ z0: 1.30, z1: 0.55, z2: -0.60, z3: -1.30, z4: -1.85, w: 0.58, yBot: 0.62, yMid: 1.02, yTop: 1.22 });
      addLoft(body, canL, 24, makeCanopyPaint({ glassDark, glassLight, roof: trimRgb }));
      addRotBox(body, 0, 1.02, -1.15, 0.07, 0.55, 1.50, 0.06, 0, 0, col, 0.07, 0);
      body.addCapsule(0, 1.28, -0.45, 0, 1.22, -1.85, 0.035, 0.035, 6, trim, 0.3, neonFlag);
      body.addBox(0, 0.20, 2.35, 2.30, 0.08, 0.55, carbon, 0.03, 0);
      for (const sx of [-1, 1]) {
        addRotBox(body, sx * 0.95, 0.36, 2.10, 0.40, 0.04, 0.25, 0, sx * -0.6, 0, trim, 0.25, neonFlag);
      }
      body.addCapsule(0, 0.85, -2.00, 0, 1.18, -2.28, 0.055, 0.055, 7, carbon, 0.03, 0);
      addRotBox(body, 0, 1.24, -2.36, 2.25, 0.06, 0.42, -0.16, 0, 0, carbon, 0.04, 0);
      addRotBox(body, 0, 1.34, -2.50, 2.15, 0.045, 0.26, -0.34, 0, 0, trim, 0.22, neonFlag);
      for (const sx of [-1, 1]) {
        body.addBox(sx * 1.12, 1.28, -2.38, 0.06, 0.32, 0.55, col, 0.07, 0);
      }
      addRotBox(body, 0, 0.36, -2.38, 1.50, 0.26, 0.50, 0.22, 0, 0, carbon, 0.02, 0);
      body.addCapsule(0, 0.78, -2.20, 0, 0.84, -2.55, 0.07, 0.058, 8, chrome, 0.1, 0);
    } else if (s === 'buggy') {
      /* Tubular Baja buggy: lofted tub, sculpted nose, full roll cage */
      doLights = false; doSplitter = false; doMirrors = false; doRearAero = false; doPanelLines = false; archScale = 0.7;
      SECS = roadSections({ w: 0.96, noseTop: 0.66, hoodTop: 0.78, beltTop: 0.84, tailTop: 0.86, yBot: 0.30 });
      addLoft(body, SECS, 24, makeBodyPaint(Object.assign({}, paintOpts, { lowerY: 0.44, bumperCarbon: false })));
      body.addSphere(0, 0.84, -0.35, 0.80, 0.24, 1.25, 8, 12, carbon, 0.02, 0);
      for (const sx of [-1, 1]) {
        body.addSphere(sx * 0.62, 0.66, 1.35, 0.34, 0.22, 0.62, 7, 10, col, 0.06, 0);
        body.addSphere(sx * 0.38, 0.72, -0.45, 0.27, 0.16, 0.36, 7, 10, '#232B3A', 0.04, 0);
        addRotBox(body, sx * 0.38, 1.02, -0.82, 0.48, 0.55, 0.15, -0.22, 0, 0, '#232B3A', 0.04, 0);
        body.addBox(sx * 0.38, 1.04, -0.72, 0.16, 0.5, 0.04, trim, 0.25, 0);
        body.addCapsule(sx * 0.62, 0.68, 0.85, sx * 0.55, 1.52, 0.25, 0.085, 0.085, 7, trim, 0.18, 0);
        body.addCapsule(sx * 0.55, 1.52, 0.25, sx * 0.60, 1.48, -1.15, 0.085, 0.085, 7, trim, 0.18, 0);
        body.addCapsule(sx * 0.60, 1.48, -1.15, sx * 0.72, 0.78, -1.75, 0.085, 0.085, 7, trim, 0.18, 0);
        body.addCapsule(sx * 0.55, 1.60, 0.28, sx * 0.55, 1.56, -1.12, 0.07, 0.07, 6, col, 0.06, 0);
      }
      body.addCapsule(-0.55, 1.52, 0.25, 0.55, 1.52, 0.25, 0.075, 0.075, 6, trim, 0.18, 0);
      body.addCapsule(-0.60, 1.48, -1.15, 0.60, 1.48, -1.15, 0.075, 0.075, 6, trim, 0.18, 0);
      body.addBox(0, 1.58, -0.45, 1.15, 0.06, 1.50, col, 0.06, 0);
      body.addBox(0, 0.84, 0.62, 1.10, 0.18, 0.28, carbon, 0.02, 0);
      body.addBox(0, 1.62, 0.28, 1.00, 0.15, 0.14, '#FFF3C4', 0.95, 0);
      for (const sx of [-1, 1]) {
        body.addSphere(sx * 0.55, 0.78, 2.28, 0.13, 0.13, 0.10, 6, 9, '#FFF6D8', 0.95, 0);
        body.addCapsule(sx * 0.55, 0.95, -1.90, sx * 0.55, 1.35, -2.00, 0.06, 0.055, 7, chrome, 0.1, 0);
      }
      body.addBox(0, 0.92, -1.85, 0.95, 0.40, 0.70, chrome, 0.12, 0);
      for (let i = 0; i < 3; i++) {
        body.addBox(0, 0.82 + i * 0.12, -2.22, 0.80, 0.05, 0.04, carbon, 0.02, 0);
      }
      addRearWingKit(body, 1.50, 0.92, -2.05, col, trim, neonFlag, false);
      body.addCapsule(0, 0.82, -2.30, 0, 0.82, -2.52, 0.40, 0.40, 12, '#0B0E13', 0, 0);
      body.addCapsule(0, 0.82, -2.50, 0, 0.82, -2.58, 0.22, 0.22, 10, chrome, 0.12, 0);
    } else if (s === 'pickup') {
      /* Lifted 4x4 pickup: lofted body, sculpted cab, open bed, roll bar */
      HW = 1.12; FZ = 2.18; RZ = -2.32; FY = 1.02; RY = 1.04;
      MIRX = 0.94; MIRY = 1.50; MIRZ = 1.05; archScale = 1.1; exhaustMode = 'dual';
      SECS = roadSections({ w: 1.06, noseTop: 0.98, hoodTop: 1.12, beltTop: 1.14, tailTop: 1.10, yBot: 0.28 });
      addLoft(body, SECS, 26, makeBodyPaint(Object.assign({}, paintOpts, { lowerY: 0.52 })));
      const canP = canopySections({ z0: 1.55, z1: 0.95, z2: 0.05, z3: -0.55, z4: -0.95, w: 0.96, yBot: 1.00, yMid: 1.55, yTop: 1.92 });
      addLoft(body, canP, 24, makeCanopyPaint({ glassDark, glassLight, roof: baseRgb }));
      for (const sx of [-1, 1]) {
        body.addBox(sx * 1.02, 1.32, -1.55, 0.18, 0.55, 1.65, col, 0.06, 0);
        body.addCapsule(sx * 1.02, 1.62, -2.35, sx * 1.02, 1.62, -0.75, 0.06, 0.06, 6, trim, 0.15, 0);
        body.addBox(sx * 0.92, 1.02, -2.34, 0.14, 0.50, 0.12, '#FF2A55', 0.9, 0);
        body.addCapsule(sx * 0.82, 1.05, -0.95, sx * 0.82, 1.95, -0.95, 0.06, 0.06, 7, carbon, 0.05, 0);
        body.addCapsule(sx * 0.55, 0.45, 2.55, sx * 0.55, 1.00, 2.55, 0.05, 0.05, 7, chrome, 0.12, 0);
        body.addBox(sx * 1.14, 0.38, 0.10, 0.22, 0.10, 1.90, carbon, 0.02, 0);
      }
      body.addBox(0, 1.32, -0.78, 2.05, 0.55, 0.16, col, 0.06, 0);
      body.addBox(0, 1.30, -2.32, 2.10, 0.60, 0.14, col, 0.06, 0);
      body.addBox(0, 1.08, -1.55, 1.86, 0.10, 1.60, carbon, 0.02, 0);
      body.addCapsule(-0.82, 1.95, -0.95, 0.82, 1.95, -0.95, 0.06, 0.06, 7, carbon, 0.05, 0);
      body.addBox(0, 2.00, -0.95, 1.30, 0.14, 0.16, carbon, 0.04, 0);
      for (const lx of [-0.48, -0.16, 0.16, 0.48]) {
        body.addSphere(lx, 2.00, -0.85, 0.09, 0.09, 0.07, 6, 8, '#FFF6D8', 0.95, 0);
      }
      body.addCapsule(-0.55, 1.00, 2.55, 0.55, 1.00, 2.55, 0.05, 0.05, 7, chrome, 0.12, 0);
      body.addCapsule(-0.55, 0.72, 2.55, 0.55, 0.72, 2.55, 0.045, 0.045, 7, chrome, 0.12, 0);
      for (const lx of [-0.5, 0, 0.5]) {
        body.addSphere(lx, 1.98, 1.35, 0.055, 0.055, 0.055, 5, 7, '#FFB020', 0.8, 0);
      }
    } else if (s === 'suv') {
      /* Armoured 4x4 SUV: tall lofted body, roof rails, snorkel, spare */
      HW = 1.13; FZ = 2.16; RZ = -2.32; FY = 1.06; RY = 1.12;
      MIRX = 0.94; MIRY = 1.54; MIRZ = 0.95; archScale = 1.15;
      SECS = roadSections({ w: 1.07, noseTop: 1.00, hoodTop: 1.16, beltTop: 1.26, tailTop: 1.22, yBot: 0.28 });
      addLoft(body, SECS, 26, makeBodyPaint(Object.assign({}, paintOpts, { lowerY: 0.55 })));
      const canS = canopySections({ z0: 1.45, z1: 0.75, z2: -0.90, z3: -1.75, z4: -2.20, w: 0.97, yBot: 1.08, yMid: 1.55, yTop: 1.88 });
      addLoft(body, canS, 24, makeCanopyPaint({ glassDark, glassLight, roof: baseRgb }));
      for (const sx of [-1, 1]) {
        body.addCapsule(sx * 0.68, 1.92, -1.60, sx * 0.68, 1.92, 0.65, 0.045, 0.045, 6, trim, 0.15, 0);
        body.addBox(sx * 1.15, 0.40, -0.10, 0.22, 0.10, 1.90, carbon, 0.02, 0);
        body.addBox(sx * 0.95, 0.95, -2.38, 0.14, 0.50, 0.08, '#FF2A55', 0.9, 0);
        body.addSphere(sx * 0.62, 0.68, 2.48, 0.09, 0.09, 0.07, 6, 8, '#FFF6D8', 0.9, 0);
        body.addCapsule(sx * 0.55, 0.45, 2.55, sx * 0.55, 1.00, 2.55, 0.05, 0.05, 7, chrome, 0.12, 0);
      }
      for (const cz of [0.45, -0.50, -1.40]) {
        body.addBox(0, 1.92, cz, 1.40, 0.05, 0.08, trim, 0.15, 0);
      }
      body.addCapsule(-0.55, 1.00, 2.55, 0.55, 1.00, 2.55, 0.05, 0.05, 7, chrome, 0.12, 0);
      body.addCapsule(1.00, 1.05, 0.95, 1.00, 1.78, 0.95, 0.075, 0.075, 7, carbon, 0.03, 0);
      body.addBox(1.00, 1.85, 0.88, 0.16, 0.14, 0.30, carbon, 0.03, 0);
      body.addCapsule(0, 1.04, -2.38, 0, 1.04, -2.62, 0.44, 0.44, 14, '#0B0E13', 0, 0);
      body.addCapsule(0, 1.04, -2.58, 0, 1.04, -2.66, 0.25, 0.25, 12, trim, 0.15, 0);
      body.addSphere(0, 1.04, -2.67, 0.09, 0.09, 0.05, 6, 8, col, 0.2, 0);
    } else if (s === 'roadster') {
      /* Open-top spyder: low lofted body, sculpted cockpit, dash + wheel */
      HW = 1.08; FZ = 2.10; RZ = -2.30; FY = 0.76; RY = 0.82;
      MIRX = 0.84; MIRY = 1.00; MIRZ = 0.88; doPanelLines = false;
      exhaustMode = carDef.id === 'spyder_v10' ? 'center' : 'dual';
      SECS = roadSections({ w: 1.02, noseTop: 0.60, hoodTop: 0.80, beltTop: 0.88, tailTop: 0.86 });
      const rPaint = Object.assign({}, paintOpts, {});
      if (carDef.id === 'spyder_v10') {
        rPaint.stripe = trimRgb; rPaint.stripeMode = 'twin'; rPaint.stripeW = 0.20; rPaint.stripeEm = 0.4; rPaint.stripeNeon = neonFlag;
      }
      addLoft(body, SECS, 28, makeBodyPaint(rPaint));
      body.addSphere(0, 0.86, -0.35, 0.80, 0.24, 1.25, 8, 12, carbon, 0.02, 0);
      for (const sx of [-1, 1]) {
        body.addSphere(sx * 0.38, 0.90, -0.55, 0.26, 0.14, 0.34, 7, 10, '#232B3A', 0.04, 0);
        addRotBox(body, sx * 0.38, 1.10, -0.88, 0.48, 0.52, 0.14, -0.25, 0, 0, '#232B3A', 0.04, 0);
        body.addSphere(sx * 0.38, 1.32, -0.98, 0.17, 0.14, 0.12, 6, 9, trim, 0.2, 0);
      }
      body.addBox(0, 0.94, 0.55, 1.30, 0.16, 0.30, carbon, 0.02, 0);
      addRotBox(body, 0, 1.02, 0.42, 0.34, 0.16, 0.04, -0.3, 0, 0, '#22D3EE', 0.6, 0);
      {
        const cx = -0.38, cy = 1.04, cz = 0.36;
        let prev = null;
        for (let i = 0; i <= 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const pt = [cx + Math.cos(a) * 0.17, cy + Math.sin(a) * 0.17, cz];
          if (prev) body.addCapsule(prev[0], prev[1], prev[2], pt[0], pt[1], pt[2], 0.028, 0.028, 5, '#10151F', 0.03, 0);
          prev = pt;
        }
        body.addCapsule(cx, cy, cz, cx, 0.96, 0.58, 0.03, 0.03, 5, '#10151F', 0.03, 0);
        body.addCapsule(cx - 0.17, cy, cz, cx + 0.17, cy, cz, 0.022, 0.022, 5, '#10151F', 0.03, 0);
      }
      addRotBox(body, 0, 1.06, 0.88, 1.58, 0.54, 0.05, -0.48, 0, 0, glass, 0.18, 0);
      addRotBox(body, 0, 1.30, 0.76, 1.60, 0.05, 0.08, -0.48, 0, 0, trim, 0.25, 0);
      if (carDef.id === 'spyder_v10') {
        for (const sx of [-1, 1]) {
          body.addSphere(sx * 0.38, 0.96, -1.25, 0.20, 0.17, 0.55, 7, 10, col, 0.06, 0);
        }
      } else {
        for (const sx of [-1, 1]) {
          body.addCapsule(sx * 0.48, 0.90, -1.15, sx * 0.48, 1.26, -1.38, 0.07, 0.07, 7, trim, 0.25, 0);
        }
        body.addCapsule(-0.48, 1.26, -1.38, 0.48, 1.26, -1.38, 0.06, 0.06, 6, trim, 0.25, 0);
      }
      addRotBox(body, 0, 0.90, -2.28, 1.75, 0.06, 0.34, 0.30, 0, 0, col, 0.06, 0);
    } else if (s === 'muscle') {
      /* Brutal muscle car: boxy loft, hood scoop + blower, side pipes */
      HW = 1.13; FZ = 2.20; RZ = -2.32; FY = 0.94; RY = 0.92;
      MIRX = 0.90; MIRY = 1.10; MIRZ = 0.80; doLights = false; archScale = 1.05;
      SECS = roadSections({ w: 1.08, noseTop: 0.86, hoodTop: 0.98, beltTop: 1.00, tailTop: 0.98 });
      SECS.forEach(sec => { sec.p = Math.min(4.2, sec.p + 0.7); });
      addLoft(body, SECS, 28, makeBodyPaint(Object.assign({}, paintOpts, { stripe: trimRgb, stripeMode: 'twin', stripeEm: 0.3 })));
      body.addSphere(0, 1.02, 1.30, 0.44, 0.20, 0.72, 8, 12, col, 0.06, 0);
      body.addBox(0, 1.08, 1.94, 0.56, 0.16, 0.18, carbon, 0.02, 0);
      addRotBox(body, 0, 1.20, 1.28, 0.34, 0.12, 0.44, 0.15, 0, 0, chrome, 0.15, 0);
      for (const sx of [-1, 1]) {
        body.addCapsule(sx * 1.18, 0.42, 0.95, sx * 1.18, 0.42, -1.45, 0.065, 0.065, 8, chrome, 0.08, 0);
        body.addCapsule(sx * 1.18, 0.56, 0.80, sx * 1.18, 0.56, -1.30, 0.045, 0.045, 7, chrome, 0.08, 0);
      }
      const canM = canopySections({ z0: 1.02, z1: 0.35, z2: -0.65, z3: -1.15, z4: -1.50, w: 0.86, yBot: 0.84, yMid: 1.20, yTop: 1.44 });
      addLoft(body, canM, 24, makeCanopyPaint({ glassDark, glassLight, roof: baseRgb, stripe: trimRgb, stripeMode: 'twin' }));
      body.addBox(0, 0.82, 2.40, 1.55, 0.30, 0.10, carbon, 0.02, 0);
      for (const lx of [-0.88, -0.55, 0.55, 0.88]) {
        body.addSphere(lx, 0.84, 2.44, 0.11, 0.11, 0.09, 6, 9, '#FFF6D8', 0.95, 0);
      }
      body.addBox(0, 0.88, -2.38, 1.85, 0.34, 0.10, carbon, 0.02, 0);
      body.addBox(0, 0.92, -2.44, 1.72, 0.14, 0.08, '#FF2A55', 0.95, 0);
      addSharkFin(body, 1.42, -1.05, col);
    } else if (s === 'rally') {
      /* Widebody rally car: light pod, roof vent, mud flaps, big wing */
      HW = 1.11; FZ = 2.08; RZ = -2.32; FY = 0.88; RY = 0.92;
      MIRX = 0.86; MIRY = 1.10; MIRZ = 0.82; exhaustMode = 'single'; archScale = 1.25;
      SECS = roadSections({ w: 1.05, noseTop: 0.74, hoodTop: 0.92, beltTop: 0.98, tailTop: 0.96 });
      SECS[4].hw += 0.07; SECS[8].hw += 0.07;
      addLoft(body, SECS, 28, makeBodyPaint(Object.assign({}, paintOpts, { sideBand: trimRgb, sideBandY: 0.62 })));
      const canR = canopySections({ z0: 1.12, z1: 0.40, z2: -0.70, z3: -1.30, z4: -1.72, w: 0.83, yBot: 0.82, yMid: 1.20, yTop: 1.44 });
      addLoft(body, canR, 24, makeCanopyPaint({ glassDark, glassLight, roof: baseRgb }));
      addRotBox(body, 0, 1.02, 1.98, 1.15, 0.18, 0.16, 0.2, 0, 0, carbon, 0.03, 0);
      for (const lx of [-0.42, -0.14, 0.14, 0.42]) {
        body.addSphere(lx, 1.04, 2.06, 0.10, 0.10, 0.08, 6, 9, '#FFF6D8', 0.95, 0);
      }
      addRotBox(body, 0, 1.46, 0.55, 0.44, 0.12, 0.50, 0.1, 0, 0, trim, 0.2, 0);
      body.addBox(0, 1.44, 0.82, 0.36, 0.10, 0.08, carbon, 0.02, 0);
      for (const sx of [-1, 1]) {
        body.addBox(sx * 0.40, 0.98, 1.55, 0.30, 0.04, 0.60, carbon, 0.02, 0);
        body.addBox(sx * 1.04, 0.30, 0.94, 0.30, 0.34, 0.06, carbon, 0.02, 0);
        body.addBox(sx * 1.04, 0.30, -1.92, 0.30, 0.34, 0.06, carbon, 0.02, 0);
      }
      addRearWingKit(body, 2.05, 1.14, -2.26, col, trim, neonFlag, true);
      addSharkFin(body, 1.40, -1.10, col);
    } else if (s === 'sedan') {
      /* Sports sedan: long glasshouse with chrome waistline trim */
      HW = 1.06; FZ = 2.06; RZ = -2.32; FY = 0.84; RY = 0.90;
      MIRX = 0.82; MIRY = 1.06; MIRZ = 0.82; doors = '4';
      SECS = roadSections({ w: 1.0, noseTop: 0.70, hoodTop: 0.88, beltTop: 0.98, tailTop: 0.96 });
      addLoft(body, SECS, 28, makeBodyPaint(Object.assign({}, paintOpts, {})));
      const canS2 = canopySections({ z0: 1.22, z1: 0.55, z2: -0.75, z3: -1.35, z4: -1.80, w: 0.82, yBot: 0.82, yMid: 1.20, yTop: 1.44 });
      addLoft(body, canS2, 24, makeCanopyPaint({ glassDark, glassLight, roof: baseRgb }));
      for (const sx of [-1, 1]) {
        let prev = null;
        for (const zz of [0.95, 0.35, -0.25, -0.85, -1.30]) {
          const pt = [sx * (loftSurfX(canS2, zz, 1.10) + 0.012), 1.10, zz];
          if (prev) body.addCapsule(prev[0], prev[1], prev[2], pt[0], pt[1], pt[2], 0.026, 0.026, 6, trim, 0.3, neonFlag);
          prev = pt;
        }
      }
      addRotBox(body, 0, 0.98, -2.22, 1.80, 0.06, 0.30, 0.3, 0, 0, col, 0.06, 0);
      addSharkFin(body, 1.42, -1.05, col);
    } else if (s === 'hatch') {
      /* Hot hatchback: tall lofted tail, long canopy, roof spoiler */
      HW = 1.04; FZ = 2.04; RZ = -2.30; FY = 0.86; RY = 0.96;
      MIRX = 0.80; MIRY = 1.08; MIRZ = 0.84;
      SECS = roadSections({ w: 0.99, noseTop: 0.72, hoodTop: 0.92, beltTop: 1.00, tailTop: 1.06 });
      addLoft(body, SECS, 28, makeBodyPaint(Object.assign({}, paintOpts, {})));
      const canH = canopySections({ z0: 1.20, z1: 0.50, z2: -0.90, z3: -1.65, z4: -2.05, w: 0.83, yBot: 0.84, yMid: 1.24, yTop: 1.48 });
      addLoft(body, canH, 24, makeCanopyPaint({ glassDark, glassLight, roof: baseRgb }));
      addRotBox(body, 0, 1.48, -2.08, 1.55, 0.06, 0.38, -0.38, 0, 0, col, 0.06, 0);
      for (const sx of [-1, 1]) {
        body.addBox(sx * 0.40, 0.98, 1.45, 0.30, 0.04, 0.55, carbon, 0.02, 0);
      }
    } else if (s === 'hyper' || s === 'super') {
      /* Low wide supercar / hypercar: painted channel, side intakes, slats */
      HW = 1.15; FZ = 2.14; RZ = -2.32; FY = 0.72; RY = 0.82;
      MIRX = 0.82; MIRY = 1.00; MIRZ = 0.66;
      exhaustMode = s === 'hyper' ? 'center' : 'dual';
      SECS = roadSections({ w: 1.10, noseTop: 0.54, hoodTop: 0.74, beltTop: 0.86, tailTop: 0.84, yBot: 0.22 });
      const sPaint = Object.assign({}, paintOpts, { lowerY: 0.42 });
      if (s === 'super') {
        sPaint.stripe = carbonRgb; sPaint.stripeW = 0.20; sPaint.stripeEm = 0.02;
      } else {
        sPaint.stripe = trimRgb; sPaint.stripeW = 0.16; sPaint.stripeEm = 0.5; sPaint.stripeNeon = neonFlag;
      }
      addLoft(body, SECS, 30, makeBodyPaint(sPaint));
      for (const sx of [-1, 1]) {
        body.addSphere(sx * 1.10, 0.58, -1.05, 0.16, 0.26, 0.62, 7, 10, carbon, 0.02, 0);
      }
      const canSup = canopySections({ z0: 1.25, z1: 0.55, z2: -0.55, z3: -1.25, z4: -1.70, w: 0.75, yBot: 0.68, yMid: 1.00, yTop: 1.22 });
      const canOpts = { glassDark, glassLight, roof: carbonRgb };
      if (s === 'hyper') { canOpts.stripe = trimRgb; canOpts.stripeW = 0.16; canOpts.stripeNeon = neonFlag; }
      addLoft(body, canSup, 26, makeCanopyPaint(canOpts));
      body.addSphere(0, 0.98, -0.85, 0.60, 0.20, 0.95, 8, 12, col, 0.08, 0);
      for (let i = 0; i < 4; i++) {
        body.addBox(0, 1.06 - i * 0.045, -1.35 - i * 0.25, 0.72, 0.04, 0.14, carbon, 0.03, 0);
      }
      if (s === 'hyper') {
        addRearWingKit(body, 2.15, 1.00, -2.28, col, trim, neonFlag, true);
        body.addOctahedron(0, 1.16, -1.50, 0.05, 0.22, 0.50, trim, 0.4, neonFlag);
        body.addOctahedron(0, 1.24, -0.90, 0.14, 0.32, 0.58, '#FDE047', 0.85, 2);
      } else {
        addRotBox(body, 0, 0.88, -2.30, 1.85, 0.06, 0.36, 0.32, 0, 0, col, 0.08, 0);
      }
    } else {
      /* coupe (default) */
      HW = 1.07; FZ = 2.08; RZ = -2.30; FY = 0.82; RY = 0.88;
      MIRX = 0.84; MIRY = 1.06; MIRZ = 0.76;
      SECS = roadSections({ w: 1.01, noseTop: 0.66, hoodTop: 0.86, beltTop: 0.96, tailTop: 0.92 });
      const cPaint = Object.assign({}, paintOpts, {});
      if (carDef.neonTier > 0) {
        cPaint.stripe = trimRgb; cPaint.stripeW = 0.15; cPaint.stripeEm = 0.35; cPaint.stripeNeon = neonFlag;
      }
      addLoft(body, SECS, 28, makeBodyPaint(cPaint));
      const canC = canopySections({ z0: 1.15, z1: 0.45, z2: -0.60, z3: -1.35, z4: -1.80, w: 0.80, yBot: 0.80, yMid: 1.18, yTop: 1.40 });
      const canCOpts = { glassDark, glassLight, roof: baseRgb };
      if (carDef.neonTier > 0) { canCOpts.stripe = trimRgb; canCOpts.stripeW = 0.15; canCOpts.stripeNeon = neonFlag; }
      addLoft(body, canC, 24, makeCanopyPaint(canCOpts));
      for (const sx of [-1, 1]) {
        body.addBox(sx * 0.40, 0.94, 1.50, 0.30, 0.04, 0.60, carbon, 0.02, 0);
      }
      addRotBox(body, 0, 0.94, -2.22, 1.70, 0.07, 0.34, 0.35, 0, 0, col, 0.06, 0);
      addSharkFin(body, 1.36, -1.00, col);
    }

    /* Shared Astra-style detail kit following the lofted surface */
    if (s !== 'f1' && s !== 'lemans') {
      const wheelBaseY = isOffroad ? 0.50 : 0.41;
      if (doFenders) addSculptFenders(body, HW, 1.42, -1.42, wheelBaseY, col, archScale);
      if (doSplitter) addSplitterKit(body, HW, FZ + 0.30, 0.24, trim, neonFlag);
      if (doSide && SECS) {
        for (const sx of [-1, 1]) {
          let prev = null, prevLow = null;
          for (const zz of [1.20, 0.70, 0.15, -0.45, -0.95, -1.35]) {
            const pt = [sx * (loftSurfX(SECS, zz, 0.80) + 0.02), 0.80, zz];
            if (prev) body.addCapsule(prev[0], prev[1], prev[2], pt[0], pt[1], pt[2], 0.030, 0.030, 6, trim, 0.35, neonFlag);
            prev = pt;
            if (s !== 'buggy') {
              const lp = [sx * (loftSurfX(SECS, zz, 0.48) + 0.03), 0.48, zz];
              if (prevLow) body.addCapsule(prevLow[0], prevLow[1], prevLow[2], lp[0], lp[1], lp[2], 0.065, 0.065, 7, carbon, 0.02, 0);
              prevLow = lp;
            }
          }
        }
      }
      if (doMirrors) {
        const startX = SECS ? Math.min(HW - 0.05, Math.max(0.58, loftSurfX(SECS, MIRZ, MIRY - 0.14))) : MIRX;
        addMirrorKit(body, startX, MIRY, MIRZ, col, isOffroad);
      }
      if (doLights) addLightKit(body, HW, FZ, RZ, FY, RY, trim, s === 'astra' || s === 'hyper', neonFlag, SECS);
      if (doRearAero) addRearAeroKit(body, HW, RZ - 0.06, 0.55, exhaustMode, neonFlag);
      /* Number plates */
      body.addBox(0, 0.62, RZ - 0.10, 0.46, 0.15, 0.04, '#F8FAFC', 0.25, 0);
      if (s !== 'buggy' && s !== 'pickup' && s !== 'suv') {
        addRotBox(body, 0, 0.44, FZ + 0.34, 0.40, 0.12, 0.04, 0.25, 0, 0, '#F8FAFC', 0.2, 0);
      }
      /* Door shut-lines, handles, hood shut-lines and fuel cap on the surface */
      if (doPanelLines && SECS) {
        const lineZs = doors === '4' ? [0.62, -0.88] : [-0.55];
        for (const sx of [-1, 1]) {
          for (const lz of lineZs) {
            let prev = null;
            for (const yy of [0.96, 0.80, 0.62]) {
              const pt = [sx * (loftSurfX(SECS, lz, yy) + 0.012), yy, lz];
              if (prev) body.addCapsule(prev[0], prev[1], prev[2], pt[0], pt[1], pt[2], 0.016, 0.016, 5, '#0B0F16', 0.02, 0);
              prev = pt;
            }
            const hz2 = lz + 0.35;
            body.addBox(sx * (loftSurfX(SECS, hz2, 0.88) + 0.015), 0.88, hz2, 0.035, 0.045, 0.26, carbon, 0.05, 0);
          }
          let prevH = null;
          for (const zz of [1.85, 1.45, 1.05]) {
            const xx = sx * HW * 0.62;
            const pt = [xx, loftSurfY(SECS, zz, xx) + 0.012, zz];
            if (prevH) body.addCapsule(prevH[0], prevH[1], prevH[2], pt[0], pt[1], pt[2], 0.015, 0.015, 5, '#0B0F16', 0.02, 0);
            prevH = pt;
          }
        }
        const fxCap = -loftSurfX(SECS, -1.72, 0.86);
        body.addSphere(fxCap, 0.86, -1.72, 0.035, 0.075, 0.075, 6, 8, chrome, 0.25, 0);
      }
    }

    /* Lathe-turned turbine wheel: grooved tire, rim lip, swept spokes,
       drilled brake disc, caliper and painted center cap. */
    const buildWheel = () => {
      const wb = new MeshBuilder();
      const R = s === 'f1' ? 0.43 : (isOffroad ? 0.50 : 0.41);
      const w = s === 'f1' ? 0.36 : (isOffroad ? 0.42 : 0.34);
      const tireDark = rgbOf('#0B0E13');
      const tireLight = rgbOf('#1D2531');
      const tireProfile = [
        [-0.50 * w, 0.62 * R], [-0.52 * w, 0.73 * R], [-0.50 * w, 0.87 * R], [-0.42 * w, 0.97 * R],
        [-0.26 * w, 1.00 * R], [-0.16 * w, 0.982 * R], [0, 1.005 * R], [0.16 * w, 0.982 * R],
        [0.26 * w, 1.00 * R], [0.42 * w, 0.97 * R], [0.50 * w, 0.87 * R], [0.52 * w, 0.73 * R], [0.50 * w, 0.62 * R]
      ];
      addLatheX(wb, 0, 0, 0, tireProfile, 40, (v) => {
        const sector = Math.floor((v.th / (Math.PI * 2)) * 24 + (v.x > 0 ? 0.5 : 0));
        const tread = v.r > 0.94 * R ? (sector % 2 === 0 ? tireDark : tireLight) : tireDark;
        return { rgb: tread, em: 0, neon: 0 };
      });
      /* rim barrel */
      addLatheX(wb, 0, 0, 0, [[-0.54 * w, 0.60 * R], [-0.56 * w, 0.66 * R], [0.56 * w, 0.66 * R], [0.54 * w, 0.60 * R]], 24, () => ({ rgb: rgbOf('#2A3442'), em: 0.03, neon: 0 }));
      /* polished rim lips on both faces */
      for (const side of [-1, 1]) {
        const fx = side * w * 0.56;
        addLatheX(wb, 0, 0, 0, [[fx - 0.045 * w, 0.57 * R], [fx + 0.035 * w, 0.65 * R], [fx + 0.045 * w, 0.73 * R], [fx - 0.02 * w, 0.79 * R]], 28, () => ({ rgb: rgbOf('#D7E3F0'), em: 0.16, neon: 0 }));
      }
      /* brake disc with drilled holes */
      wb.addCapsule(-w * 0.28, 0, 0, w * 0.28, 0, 0, R * 0.44, R * 0.44, 16, '#DDE7F2', 0.12, 0);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          wb.addSphere(side * w * 0.29, Math.cos(a) * R * 0.36, Math.sin(a) * R * 0.36, 0.020, 0.032, 0.032, 4, 6, '#334155', 0.05, 0);
        }
      }
      /* red brake caliper */
      addRotBox(wb, 0, Math.cos(-0.7) * R * 0.42, Math.sin(-0.7) * R * 0.42, w * 0.62, R * 0.20, R * 0.26, -0.7, 0, 0, '#FF3B30', 0.35, 0);
      /* swept turbine spokes on both faces */
      for (const side of [-1, 1]) {
        const fx = side * w * 0.57;
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2 + 0.3;
          const p0 = [fx, Math.cos(a) * R * 0.13, Math.sin(a) * R * 0.13];
          const p1 = [fx, Math.cos(a + 0.48) * R * 0.40, Math.sin(a + 0.48) * R * 0.40];
          const p2 = [fx, Math.cos(a + 0.78) * R * 0.62, Math.sin(a + 0.78) * R * 0.62];
          wb.addCapsule(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], R * 0.16, R * 0.13, 7, '#E2EAF4', 0.18, 0);
          wb.addCapsule(p1[0], p1[1], p1[2], p2[0], p2[1], p2[2], R * 0.13, R * 0.10, 7, '#E2EAF4', 0.18, 0);
          wb.addSphere(p2[0], p2[1], p2[2], R * 0.10, R * 0.10, R * 0.10, 5, 7, trim, 0.25, 0);
        }
      }
      /* hub + center caps */
      wb.addCapsule(-w * 0.60, 0, 0, w * 0.60, 0, 0, R * 0.17, R * 0.17, 12, col, 0.3, 0);
      for (const side of [-1, 1]) {
        wb.addSphere(side * w * 0.64, 0, 0, 0.045, R * 0.10, R * 0.10, 6, 8, trim, 0.45, 0);
      }
      return wb.build(renderer);
    };

    const wheelOffsetX = s === 'f1' ? 1.14 : (isOffroad ? 1.12 : 1.04);
    const wheelFrontZ = s === 'f1' ? 1.56 : 1.42;
    const wheelRearZ = s === 'f1' ? -1.46 : -1.42;

    const sharedWheel = buildWheel();
    return {
      body: body.build(renderer),
      wheelFL: sharedWheel,
      wheelFR: sharedWheel,
      wheelRL: sharedWheel,
      wheelRR: sharedWheel,
      wheelOffsetX,
      wheelFrontZ,
      wheelRearZ,
      wheelY: s === 'f1' ? 0.43 : (isOffroad ? 0.50 : 0.41)
    };
  }

  /* Lightweight 3D Traffic Cars — lofted Astra-style bodies with lathe wheels */
  function buildTrafficMeshes(renderer) {
    const glassDarkT = rgbOf('#071224');
    const glassLightT = rgbOf('#3D7FB8');
    const carbonT = rgbOf('#11151D');
    const makeTrafficWheel = (mb, wx, wz, colHex) => {
      const tireProfile = [
        [-0.15, 0.22], [-0.16, 0.26], [-0.15, 0.31], [-0.12, 0.35], [-0.06, 0.36],
        [0, 0.362], [0.06, 0.36], [0.12, 0.35], [0.15, 0.31], [0.16, 0.26], [0.15, 0.22]
      ];
      addLatheX(mb, wx, 0.36, wz, tireProfile, 20, () => ({ rgb: rgbOf('#0B0E13'), em: 0, neon: 0 }));
      mb.addCapsule(wx - 0.17, 0.36, wz, wx + 0.17, 0.36, wz, 0.20, 0.20, 12, '#CBD5E1', 0.12, 0);
      mb.addCapsule(wx - 0.18, 0.36, wz, wx + 0.18, 0.36, wz, 0.09, 0.09, 8, colHex, 0.2, 0);
    };
    const makeTraffic = (col, roofSignCol, isVan) => {
      const mb = new MeshBuilder();
      const baseRgb = rgbOf(col);
      if (isVan) {
        const secs = [
          S(2.28, 0.55, 0.42, 1.05, 2.6), S(2.10, 0.92, 0.28, 1.30, 3.2),
          S(1.55, 1.00, 0.26, 1.55, 3.8), S(0.60, 1.01, 0.26, 1.62, 4.0),
          S(-0.80, 1.01, 0.26, 1.62, 4.0), S(-1.90, 0.99, 0.26, 1.60, 3.8),
          S(-2.25, 0.88, 0.30, 1.45, 3.0), S(-2.36, 0.55, 0.45, 1.10, 2.4)
        ];
        addLoft(mb, secs, 22, makeBodyPaint({ base: baseRgb, carbon: carbonT, emBase: 0.04, lowerY: 0.50 }));
        const canV = [
          S(2.05, 0.55, 0.95, 1.30, 2.6), S(1.75, 0.88, 0.95, 1.58, 3.2),
          S(1.15, 0.94, 0.95, 1.66, 3.4), S(0.55, 0.90, 0.95, 1.52, 3.2)
        ];
        addLoft(mb, canV, 20, makeCanopyPaint({ glassDark: glassDarkT, glassLight: glassLightT, roof: baseRgb }));
        for (const sx of [-1, 1]) {
          mb.addBox(sx * 1.01, 0.95, -0.60, 0.05, 0.18, 2.60, '#38BDF8', 0.25, 0);
          mb.addSphere(sx * 0.97, 1.32, 1.80, 0.13, 0.09, 0.07, 6, 8, col, 0.05, 0);
          mb.addBox(sx * 0.45, 1.02, -2.32, 0.06, 0.95, 0.06, carbonT, 0.02, 0);
          mb.addBox(sx * 0.66, 0.70, -2.34, 0.30, 0.16, 0.08, '#FF2A55', 0.9, 0);
          mb.addSphere(sx * 0.66, 0.72, 2.30, 0.26, 0.10, 0.10, 6, 9, '#FFF6D8', 0.95, 0);
        }
        for (const lx of [-0.5, 0, 0.5]) {
          mb.addSphere(lx, 1.68, 1.85, 0.055, 0.055, 0.055, 5, 7, '#FFB020', 0.8, 0);
        }
      } else {
        const secs = [
          S(2.05, 0.34, 0.34, 0.60, 2.2), S(1.95, 0.78, 0.26, 0.70, 2.6),
          S(1.65, 0.96, 0.25, 0.80, 3.0), S(1.10, 1.00, 0.25, 0.90, 3.3),
          S(0.20, 0.99, 0.25, 0.94, 3.4), S(-0.80, 1.00, 0.25, 0.95, 3.4),
          S(-1.45, 0.98, 0.25, 0.92, 3.1), S(-1.90, 0.90, 0.27, 0.86, 2.6),
          S(-2.05, 0.52, 0.36, 0.74, 2.2)
        ];
        addLoft(mb, secs, 24, makeBodyPaint({ base: baseRgb, carbon: carbonT, emBase: 0.04, lowerY: 0.48, archShade: false }));
        const canT = canopySections({ z0: 1.02, z1: 0.45, z2: -0.55, z3: -1.10, z4: -1.50, w: 0.79, yBot: 0.78, yMid: 1.12, yTop: 1.36 });
        addLoft(mb, canT, 20, makeCanopyPaint({ glassDark: glassDarkT, glassLight: glassLightT, roof: baseRgb }));
        for (const sx of [-1, 1]) {
          mb.addSphere(sx * 0.66, 0.72, 1.98, 0.26, 0.09, 0.12, 6, 9, '#FFF6D8', 0.95, 0);
          mb.addSphere(sx * 0.66, 0.82, -1.98, 0.28, 0.09, 0.10, 6, 9, '#FF2A55', 0.95, 0);
          mb.addSphere(sx * 0.94, 1.10, 0.72, 0.12, 0.08, 0.07, 6, 8, col, 0.05, 0);
          mb.addCapsule(sx * 0.98, 0.80, 0.95, sx * 0.98, 0.80, -0.95, 0.028, 0.028, 6, '#E2E8F0', 0.25, 0);
          mb.addSphere(sx * 0.94, 0.72, 1.32, 0.25, 0.27, 0.58, 7, 10, col, 0.06, 0);
          mb.addSphere(sx * 0.94, 0.72, -1.32, 0.25, 0.27, 0.58, 7, 10, col, 0.06, 0);
        }
        mb.addSphere(0, 0.50, 2.02, 0.58, 0.13, 0.12, 7, 10, carbonT, 0.02, 0);
        if (roofSignCol) {
          mb.addBox(0, 1.40, 0.05, 0.70, 0.08, 0.36, carbonT, 0.03, 0);
          mb.addBox(0, 1.54, 0.05, 0.62, 0.22, 0.32, roofSignCol, 0.85, 0);
          for (const sx of [-1, 1]) {
            for (let i = 0; i < 4; i++) {
              mb.addBox(sx * 0.99, 0.62, 0.70 - i * 0.47, 0.04, 0.12, 0.23, i % 2 === 0 ? '#0F172A' : '#F8FAFC', 0.05, 0);
            }
          }
        }
      }
      [[-0.96, 1.32], [0.96, 1.32], [-0.96, -1.32], [0.96, -1.32]].forEach(([wx, wz]) => makeTrafficWheel(mb, wx, wz, col));
      return mb.build(renderer);
    };
    return [
      makeTraffic('#FACC15', '#FEF9C3', false),
      makeTraffic('#38BDF8', null, false),
      makeTraffic('#E2E8F0', '#38BDF8', true),
      makeTraffic('#F97316', null, false),
      makeTraffic('#22C55E', null, false)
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
    if (renderer && renderer.setAtmosphere) renderer.setAtmosphere({
      skyTop: '#2A5FB8', skyMid: '#6FB7FF', skyBot: '#FFD9A8', fogColor: '#F7CFA0',
      sunDir: [0.7, 0.5, 0.35], sunColor: '#FFDFAC', sunI: 1.22,
      fogNear: 140, fogFar: 520, fogMax: 0.68, cloudColor: '#FFF1DC', cloudAmt: 0.45,
      stars: 0.03, exposure: 1.02, saturation: 1.15, detail: 0.55
    });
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
