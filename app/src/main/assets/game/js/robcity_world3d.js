/* Rob City 3D — мир GTA-стиля: город с дорогами и зданиями, банк, магазины,
   гараж, участки поселений; модели машин, героя, домов, башен и сейфов. */
window.RobCityWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;

  function box(mb, x, y, z, sx, sy, sz, c, e) { mb.addBox(x, y, z, sx, sy, sz, c, e === undefined ? 0.05 : e, 0); }
  function sph(mb, x, y, z, rx, ry, rz, c, e, l1, l2) { mb.addSphere(x, y, z, rx, ry, rz, l1 || 9, l2 || 11, c, e === undefined ? 0.05 : e, 0); }
  function cap(mb, x1, y1, z1, x2, y2, z2, r1, r2, c, e, seg) { mb.addCapsule(x1, y1, z1, x2, y2, z2, r1, r2, seg || 8, c, e === undefined ? 0.05 : e, 0); }
  function cyl(mb, x, y, z, rt, rb, h, c, e, seg) { mb.addCylinder(x, y, z, rt, rb, h, seg || 12, c, e === undefined ? 0.05 : e, 0); }
  function octa(mb, x, y, z, rx, ry, rz, c, e) { mb.addOctahedron(x, y, z, rx, ry, rz, c, e === undefined ? 0.08 : e, 0); }

  const CAR_TYPES = {
    sedan:  { name: 'Седан',    max: 27, accel: 17, turn: 1.9, cost: 0 },
    sport:  { name: 'Спорткар', max: 40, accel: 25, turn: 2.25, cost: 600 },
    suv:    { name: 'Внедорожник', max: 31, accel: 19, turn: 1.6, cost: 900 },
    truck:  { name: 'Пикап',    max: 25, accel: 15, turn: 1.45, cost: 1400 },
    police: { name: 'Полиция',  max: 35, accel: 23, turn: 2.0, cost: 0 }
  };

  /* ==================== РАСКЛАДКА ГОРОДА (детерминированно) ==================== */
  const ROADS = [-60, -30, 0, 30, 60];
  const ROAD_W = 11;
  const PLOTS = [
    { x: 76, z: 76 }, { x: 76, z: -76 }, { x: -76, z: 76 },
    { x: -76, z: -76 }, { x: 76, z: -15 }, { x: -76, z: 15 }
  ];
  const BANK = { x: 15, z: -45, w: 17, d: 14, h: 13, pointX: 15, pointZ: -55 };
  const SHOPS = [
    { x: -15, z: -15, w: 12, d: 11, h: 7, pointX: -15, pointZ: -23, name: 'Магазин «Север»', reward: 260 },
    { x: 45, z: 15, w: 12, d: 11, h: 7, pointX: 45, pointZ: 8, name: 'Магазин «Юг»', reward: 260 }
  ];
  const GARAGE = { x: -45, z: 45, w: 16, d: 13, h: 7, pointX: -45, pointZ: 37 };
  const BLOCK_CENTERS = [-75, -45, -15, 15, 45, 75];

  let _layout = null;
  function getLayout() {
    if (_layout) return _layout;
    let seed = 987654321;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const buildings = [];
    const nearPlot = (x, z) => PLOTS.some(p => Math.abs(p.x - x) < 14 && Math.abs(p.z - z) < 14);
    for (const bx of BLOCK_CENTERS) for (const bz of BLOCK_CENTERS) {
      if (nearPlot(bx, bz)) continue;
      const isBank = Math.abs(bx - BANK.x) < 6 && Math.abs(bz - BANK.z) < 6;
      const isShop = SHOPS.some(s => Math.abs(s.x - bx) < 6 && Math.abs(s.z - bz) < 6);
      const isGarage = Math.abs(bx - GARAGE.x) < 6 && Math.abs(bz - GARAGE.z) < 6;
      if (isBank || isShop || isGarage) continue;
      if (rnd() < 0.16) continue; // пустой сквер
      const distC = Math.hypot(bx, bz);
      const h = 6 + rnd() * 8 + Math.max(0, 14 - distC * 0.12);
      buildings.push({
        x: bx + (rnd() - 0.5) * 3, z: bz + (rnd() - 0.5) * 3,
        w: 10 + rnd() * 5, d: 10 + rnd() * 5, h,
        color: ['#334155', '#475569', '#3B4A63', '#5B4A3A', '#2F3E55', '#54423C'][(rnd() * 6) | 0],
        roof: rnd() > 0.5
      });
    }
    _layout = {
      buildings, bank: BANK, shops: SHOPS, garage: GARAGE, plots: PLOTS.map(p => ({ x: p.x, z: p.z })),
      roadsX: ROADS, roadsZ: ROADS, roadW: ROAD_W, bounds: 88
    };
    return _layout;
  }

  /* ==================== ГОРОД ==================== */
  function tree(mb, x, z, s) {
    cyl(mb, x, 0.7 * s, z, 0.09 * s, 0.14 * s, 1.4 * s, '#6B4423', 0.03, 7);
    sph(mb, x, 1.9 * s, z, 0.85 * s, 0.95 * s, 0.85 * s, '#2F7D32', 0.05, 8, 10);
    sph(mb, x + 0.45 * s, 1.45 * s, z + 0.2 * s, 0.55 * s, 0.6 * s, 0.55 * s, '#388E3C', 0.05, 7, 9);
  }

  function buildCity(renderer) {
    const L = getLayout();
    const mb = new MeshBuilder();
    const ROAD = '#232830', SIDE = '#3D4756', GROUND = '#26313E';
    // Основание мира
    box(mb, 0, -0.15, 0, 216, 0.3, 216, GROUND, 0.01);
    // Тротуарные плиты кварталов
    for (const bx of BLOCK_CENTERS) for (const bz of BLOCK_CENTERS) {
      box(mb, bx, 0.02, bz, 19, 0.12, 19, SIDE, 0.02);
    }
    // Дороги
    for (const rx of ROADS) box(mb, rx, 0.06, 0, ROAD_W, 0.1, 196, ROAD, 0.02);
    for (const rz of ROADS) box(mb, 0, 0.06, rz, 196, 0.1, ROAD_W, ROAD, 0.02);
    // Разметка
    for (const rx of ROADS) for (let z = -92; z <= 92; z += 7) box(mb, rx, 0.13, z, 0.35, 0.04, 3.2, '#F8FAFC', 0.35);
    for (const rz of ROADS) for (let x = -92; x <= 92; x += 7) box(mb, x, 0.13, rz, 3.2, 0.04, 0.35, '#F8FAFC', 0.35);
    // Здания
    for (const b of L.buildings) {
      box(mb, b.x, b.h / 2, b.z, b.w, b.h, b.d, b.color, 0.03);
      box(mb, b.x, b.h + 0.18, b.z, b.w + 0.5, 0.36, b.d + 0.5, '#1F2937', 0.03);
      if (b.roof) octa(mb, b.x, b.h + 0.85, b.z, b.w * 0.4, 0.75, b.d * 0.4, '#111827', 0.03);
      const rows = Math.max(2, Math.floor(b.h / 2.1));
      let s2 = Math.abs(Math.round(b.x * 17 + b.z * 11)) + 5;
      const rnd = () => { s2 = (s2 * 1103515245 + 12345) & 0x7fffffff; return s2 / 0x7fffffff; };
      for (let r = 0; r < rows; r++) for (let c = 0; c < 3; c++) {
        const lit = rnd() > 0.5;
        const xo = -b.w / 2 + 1.6 + c * (b.w - 3.2) / 2;
        box(mb, b.x + xo, 1.4 + r * 2.0, b.z - b.d / 2 - 0.04, 0.9, 1.05, 0.06, lit ? '#FDE68A' : '#111827', lit ? 0.5 : 0.03);
      }
    }
    // Банк — золотой, с колоннами и знаком $
    {
      const B = L.bank;
      box(mb, B.x, B.h / 2, B.z, B.w, B.h, B.d, '#D6C28F', 0.05);
      box(mb, B.x, B.h + 0.3, B.z, B.w + 1.2, 0.6, B.d + 1.2, '#B45309', 0.10);
      octa(mb, B.x, B.h + 1.25, B.z, B.w * 0.3, 0.8, B.d * 0.3, '#F59E0B', 0.45);
      for (let i = 0; i < 5; i++) {
        const cx = B.x - 6 + i * 3;
        cyl(mb, cx, B.h * 0.32, B.z - B.d / 2 - 1.1, 0.38, 0.44, B.h * 0.64, '#F5ECD7', 0.06, 9);
      }
      box(mb, B.x, B.h * 0.68, B.z - B.d / 2 - 1.1, B.w + 0.6, 0.7, 2.4, '#F5ECD7', 0.05);
      box(mb, B.x, 0.35, B.z - B.d / 2 - 2.2, B.w * 0.8, 0.7, 2.2, '#A8A29E', 0.03);
      octa(mb, B.x, B.h - 1.1, B.z - B.d / 2 - 0.25, 0.85, 1.05, 0.18, '#16A34A', 0.9);
      box(mb, B.x, 1.6, B.z - B.d / 2 - 0.1, 2.2, 3.0, 0.18, '#78350F', 0.05);
    }
    // Магазины с навесами
    L.shops.forEach((S, si) => {
      box(mb, S.x, S.h / 2, S.z, S.w, S.h, S.d, si ? '#7C5C3E' : '#3E6B7C', 0.04);
      box(mb, S.x, S.h + 0.2, S.z, S.w + 0.6, 0.4, S.d + 0.6, '#1F2937', 0.03);
      // Полосатый навес на -Z стороне
      for (let i = 0; i < 6; i++) {
        box(mb, S.x - S.w / 2 + 1 + i * (S.w - 2) / 5, S.h - 1.6, S.z - S.d / 2 - 1.15, (S.w - 2) / 5 + 0.15, 0.14, 2.3, i % 2 ? '#F8FAFC' : (si ? '#DC2626' : '#2563EB'), 0.15);
      }
      octa(mb, S.x, S.h - 0.55, S.z - S.d / 2 - 0.3, 1.1, 0.55, 0.16, si ? '#FACC15' : '#38BDF8', 0.85);
      box(mb, S.x, 1.3, S.z - S.d / 2 - 0.08, 2.6, 2.4, 0.16, '#0F172A', 0.05);
    });
    // Гараж: широкий проём и вывеска
    {
      const G = L.garage;
      box(mb, G.x, G.h / 2, G.z, G.w, G.h, G.d, '#475569', 0.04);
      box(mb, G.x, G.h + 0.2, G.z, G.w + 0.6, 0.4, G.d + 0.6, '#111827', 0.03);
      box(mb, G.x, 1.8, G.z - G.d / 2 - 0.1, G.w * 0.62, 3.4, 0.2, '#0B0F16', 0.02);
      for (let i = 0; i < 4; i++) box(mb, G.x - G.w * 0.24 + i * (G.w * 0.16), 2.6, G.z - G.d / 2 - 0.22, 0.18, 3.2, 0.1, '#94A3B8', 0.10);
      octa(mb, G.x, G.h - 0.7, G.z - G.d / 2 - 0.3, 1.5, 0.6, 0.16, '#F97316', 0.9);
    }
    // Фонари на перекрёстках
    for (const rx of ROADS) for (const rz of ROADS) {
      for (const [dx, dz] of [[-7, -7], [7, 7]]) {
        const lx = rx + dx, lz = rz + dz;
        cyl(mb, lx, 1.9, lz, 0.07, 0.1, 3.8, '#374151', 0.08, 7);
        sph(mb, lx, 3.95, lz, 0.17, 0.22, 0.17, '#FDE68A', 1.15, 7, 9);
      }
    }
    // Деревья вдоль тротуаров (детерминированно)
    let seed = 424242;
    const trnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    for (let i = 0; i < 54; i++) {
      const x = (trnd() - 0.5) * 180, z = (trnd() - 0.5) * 180;
      const onRoad = ROADS.some(r => Math.abs(Math.abs(x - r)) < 7 || Math.abs(Math.abs(z - r)) < 7);
      if (onRoad) continue;
      if (PLOTS.some(p => Math.abs(p.x - x) < 12 && Math.abs(p.z - z) < 12)) continue;
      if (L.buildings.some(b => Math.abs(b.x - x) < b.w / 2 + 2 && Math.abs(b.z - z) < b.d / 2 + 2)) continue;
      tree(mb, x, z, 0.85 + trnd() * 0.5);
    }
    // Участки поселений: подложки
    for (const p of PLOTS) {
      box(mb, p.x, 0.06, p.z, 21, 0.14, 21, '#574A33', 0.02);
      box(mb, p.x, 0.14, p.z, 18, 0.06, 18, '#6B5B3E', 0.02);
    }
    // Периметр
    const wallC = '#4B5563';
    box(mb, 0, 0.7, -98, 200, 1.4, 1.2, wallC, 0.03);
    box(mb, 0, 0.7, 98, 200, 1.4, 1.2, wallC, 0.03);
    box(mb, -98, 0.7, 0, 1.2, 1.4, 200, wallC, 0.03);
    box(mb, 98, 0.7, 0, 1.2, 1.4, 200, wallC, 0.03);
    return mb.build(renderer);
  }

  /* ==================== МАШИНЫ (морда в -Z) ==================== */
  function wheelSet(mb, w, r, z1, z2) {
    for (const sx of [-1, 1]) for (const zz of [z1, z2]) {
      // Барабан вдоль оси X (капсула) + светлая ступица чуть шире
      cap(mb, sx * w - 0.17, r, zz, sx * w + 0.17, r, zz, r * 0.95, r * 0.95, '#101318', 0.05, 10);
      cap(mb, sx * w - 0.19, r, zz, sx * w + 0.19, r, zz, r * 0.48, r * 0.48, '#C7CEDA', 0.15, 8);
    }
  }
  function buildCar(renderer, type, color) {
    const mb = new MeshBuilder();
    const C = color || '#3B82F6';
    const DARK = '#14181F', GLASS = '#0E2233', TIRE = '#101318';
    if (type === 'sport') {
      box(mb, 0, 0.52, 0, 2.0, 0.55, 4.7, C, 0.12);
      box(mb, 0, 0.34, -2.32, 1.95, 0.3, 0.3, DARK, 0.08);
      box(mb, 0, 0.92, 0.35, 1.7, 0.42, 2.1, GLASS, 0.10);
      box(mb, 0, 0.78, -1.35, 1.8, 0.22, 1.1, C, 0.12); // капот
      box(mb, 0, 1.02, 2.28, 2.0, 0.12, 0.4, DARK, 0.08); // спойлер
      box(mb, -0.75, 0.9, 2.15, 0.12, 0.35, 0.2, DARK, 0.06);
      box(mb, 0.75, 0.9, 2.15, 0.12, 0.35, 0.2, DARK, 0.06);
      box(mb, -0.62, 0.58, -2.38, 0.5, 0.16, 0.1, '#FDE68A', 1.1);
      box(mb, 0.62, 0.58, -2.38, 0.5, 0.16, 0.1, '#FDE68A', 1.1);
      box(mb, -0.62, 0.62, 2.38, 0.55, 0.14, 0.1, '#EF4444', 0.9);
      box(mb, 0.62, 0.62, 2.38, 0.55, 0.14, 0.1, '#EF4444', 0.9);
      wheelSet(mb, 0.98, 0.36, -1.55, 1.55);
    } else if (type === 'suv') {
      box(mb, 0, 0.72, 0, 2.15, 0.95, 4.8, C, 0.10);
      box(mb, 0, 1.42, 0.15, 1.95, 0.55, 4.1, GLASS, 0.08);
      box(mb, 0, 1.78, 0.15, 2.0, 0.14, 4.2, C, 0.10);
      box(mb, 0, 0.62, -2.42, 2.0, 0.5, 0.15, DARK, 0.08);
      box(mb, -0.7, 1.0, -2.42, 0.55, 0.22, 0.1, '#FDE68A', 1.0);
      box(mb, 0.7, 1.0, -2.42, 0.55, 0.22, 0.1, '#FDE68A', 1.0);
      box(mb, -0.7, 1.05, 2.42, 0.6, 0.2, 0.1, '#EF4444', 0.9);
      box(mb, 0.7, 1.05, 2.42, 0.6, 0.2, 0.1, '#EF4444', 0.9);
      wheelSet(mb, 1.05, 0.46, -1.6, 1.6);
    } else if (type === 'truck') {
      box(mb, 0, 0.85, -1.55, 2.1, 1.1, 1.9, C, 0.10); // кабина
      box(mb, 0, 1.55, -1.8, 1.9, 0.5, 1.2, GLASS, 0.08);
      box(mb, 0, 0.55, 1.0, 2.15, 0.5, 2.9, C, 0.10); // база кузова
      box(mb, -1.0, 1.05, 1.0, 0.14, 0.75, 2.9, '#6B7280', 0.08);
      box(mb, 1.0, 1.05, 1.0, 0.14, 0.75, 2.9, '#6B7280', 0.08);
      box(mb, 0, 1.05, 2.42, 2.1, 0.75, 0.14, '#6B7280', 0.08);
      box(mb, -0.72, 0.8, -2.52, 0.5, 0.2, 0.1, '#FDE68A', 1.0);
      box(mb, 0.72, 0.8, -2.52, 0.5, 0.2, 0.1, '#FDE68A', 1.0);
      wheelSet(mb, 1.02, 0.42, -1.7, 1.55);
    } else {
      // sedan / police
      const police = type === 'police';
      const bodyC = police ? '#E8EDF5' : C;
      box(mb, 0, 0.62, 0, 1.95, 0.62, 4.5, bodyC, 0.10);
      box(mb, 0, 1.08, 0.15, 1.75, 0.5, 2.3, GLASS, 0.10);
      box(mb, 0, 0.95, -1.45, 1.85, 0.28, 1.2, bodyC, 0.10);
      if (police) {
        box(mb, 0, 0.68, 0.1, 2.0, 0.3, 2.2, '#1F2937', 0.08);
        box(mb, -0.45, 1.42, 0.1, 0.8, 0.18, 0.4, '#EF4444', 1.3);
        box(mb, 0.45, 1.42, 0.1, 0.8, 0.18, 0.4, '#3B82F6', 1.3);
        box(mb, 0, 1.38, 0.1, 1.8, 0.1, 0.45, '#111827', 0.08);
      }
      box(mb, -0.65, 0.68, -2.28, 0.52, 0.18, 0.1, '#FDE68A', 1.1);
      box(mb, 0.65, 0.68, -2.28, 0.52, 0.18, 0.1, '#FDE68A', 1.1);
      box(mb, -0.65, 0.7, 2.28, 0.58, 0.16, 0.1, '#EF4444', 0.9);
      box(mb, 0.65, 0.7, 2.28, 0.58, 0.16, 0.1, '#EF4444', 0.9);
      wheelSet(mb, 0.95, 0.37, -1.5, 1.5);
    }
    return mb.build(renderer);
  }

  /* ==================== ГЕРОЙ / БОТЫ (лицо в -Z) ==================== */
  function buildHeroBody(renderer, pal) {
    const p = pal || {};
    const shirt = p.shirt || '#2563EB', pants = p.pants || '#1F2937', skin = p.skin || '#F2C49B', hair = p.hair || '#3B2F2F', acc = p.acc || '#FACC15';
    const mb = new MeshBuilder();
    box(mb, 0, 1.02, 0, 0.44, 0.22, 0.28, pants, 0.05); // таз
    box(mb, 0, 1.38, 0, 0.52, 0.56, 0.32, shirt, 0.06); // торс
    box(mb, 0, 1.62, -0.17, 0.4, 0.12, 0.03, acc, 0.35); // полоса на груди
    box(mb, 0, 1.86, 0, 0.34, 0.38, 0.32, skin, 0.05); // голова
    box(mb, 0, 2.08, 0.02, 0.37, 0.12, 0.35, hair, 0.05); // волосы сверху
    box(mb, -0.08, 1.88, -0.17, 0.06, 0.08, 0.02, '#111827', 0.05);
    box(mb, 0.08, 1.88, -0.17, 0.06, 0.08, 0.02, '#111827', 0.05);
    return mb.build(renderer);
  }
  function buildHeroArm(renderer, pal, withGun) {
    const p = pal || {};
    const shirt = p.shirt || '#2563EB', skin = p.skin || '#F2C49B';
    const mb = new MeshBuilder();
    cap(mb, 0, 0.02, 0, 0, -0.34, 0, 0.075, 0.065, shirt, 0.05, 8);
    sph(mb, 0, -0.38, 0, 0.06, 0.06, 0.06, skin, 0.05, 7, 9);
    if (withGun) {
      box(mb, 0, -0.42, -0.16, 0.09, 0.14, 0.42, '#111827', 0.08);
      box(mb, 0, -0.36, -0.34, 0.05, 0.05, 0.12, '#374151', 0.08);
    }
    return mb.build(renderer);
  }
  function buildHeroLeg(renderer, pal) {
    const p = pal || {};
    const pants = p.pants || '#1F2937';
    const mb = new MeshBuilder();
    cap(mb, 0, 0.02, 0, 0, -0.44, 0, 0.09, 0.075, pants, 0.05, 8);
    box(mb, 0, -0.52, -0.02, 0.14, 0.5, 0.16, pants, 0.05);
    box(mb, 0, -0.86, -0.07, 0.16, 0.09, 0.3, '#111827', 0.06);
    return mb.build(renderer);
  }
  function buildHero(renderer, pal) {
    return {
      body: buildHeroBody(renderer, pal),
      armL: buildHeroArm(renderer, pal, false),
      armR: buildHeroArm(renderer, pal, true),
      legL: buildHeroLeg(renderer, pal),
      legR: buildHeroLeg(renderer, pal)
    };
  }

  /* ==================== ПОСЕЛЕНИЕ ==================== */
  function buildHouse(renderer, level) {
    const mb = new MeshBuilder();
    if (level <= 0) return mb.build(renderer);
    if (level === 1) {
      box(mb, 0, 1.25, 0, 4.4, 2.5, 4.2, '#8B5E34', 0.04);
      octa(mb, 0, 3.1, 0, 2.9, 1.15, 2.8, '#7C2D12', 0.04);
      box(mb, 0, 1.0, -2.15, 1.0, 2.0, 0.12, '#4A2E17', 0.04);
      box(mb, -1.3, 1.6, -2.15, 0.7, 0.7, 0.08, '#FDE68A', 0.55);
      box(mb, 1.3, 1.6, -2.15, 0.7, 0.7, 0.08, '#FDE68A', 0.55);
    } else if (level === 2) {
      box(mb, 0, 1.8, 0, 6.2, 3.6, 5.8, '#CBD5E1', 0.04);
      octa(mb, 0, 4.5, 0, 4.0, 1.7, 3.8, '#475569', 0.04);
      box(mb, 0, 1.5, -2.95, 1.3, 2.6, 0.14, '#5B3A1E', 0.04);
      box(mb, 2.2, 3.2, 0, 0.7, 1.4, 0.7, '#94A3B8', 0.04);
      for (const wx of [-2.0, 2.0]) for (const wy of [1.6, 2.7]) box(mb, wx, wy, -2.95, 0.85, 0.85, 0.08, '#FDE68A', 0.6);
      box(mb, 0, 0.9, -3.6, 3.2, 0.25, 1.6, '#A8A29E', 0.03);
    } else {
      box(mb, 0, 2.4, 0, 8.0, 4.8, 7.2, '#E2E8F0', 0.05);
      box(mb, 0, 5.6, 0, 5.6, 1.8, 5.0, '#DDE6F2', 0.05);
      octa(mb, 0, 7.3, 0, 3.8, 1.6, 3.4, '#B45309', 0.12);
      cyl(mb, 4.4, 3.4, -2.2, 1.15, 1.3, 6.8, '#CBD5E1', 0.05, 10);
      octa(mb, 4.4, 7.2, -2.2, 1.7, 1.25, 1.7, '#B45309', 0.12);
      box(mb, 0, 1.8, -3.65, 1.7, 3.2, 0.16, '#78350F', 0.05);
      for (const wx of [-2.7, 2.7]) for (const wy of [1.8, 3.4, 5.5]) box(mb, wx, wy, -3.65, 1.0, 1.05, 0.08, '#FACC15', 0.75);
      box(mb, 0, 1.1, -4.6, 5.4, 0.3, 2.0, '#A8A29E', 0.03);
      box(mb, 0, 4.4, -3.0, 6.4, 0.18, 1.2, '#94A3B8', 0.06);
    }
    return mb.build(renderer);
  }

  function buildTurret(renderer) {
    const mb = new MeshBuilder();
    cyl(mb, 0, 0.35, 0, 0.75, 0.95, 0.7, '#475569', 0.06, 10);
    cyl(mb, 0, 1.0, 0, 0.32, 0.4, 0.8, '#64748B', 0.08, 9);
    box(mb, 0, 1.55, 0, 0.85, 0.55, 1.05, '#334155', 0.08);
    cap(mb, 0, 1.55, -0.45, 0, 1.55, -1.55, 0.09, 0.07, '#111827', 0.08, 7);
    sph(mb, 0, 1.95, 0, 0.14, 0.14, 0.14, '#EF4444', 1.2, 7, 9);
    return mb.build(renderer);
  }

  function buildVault(renderer) {
    const mb = new MeshBuilder();
    box(mb, 0, 1.0, 0, 2.0, 2.0, 1.3, '#374151', 0.08);
    sph(mb, 0, 1.05, -0.62, 0.72, 0.78, 0.18, '#4B5563', 0.10, 10, 12);
    octa(mb, 0, 1.05, -0.82, 0.22, 0.22, 0.08, '#FACC15', 0.7);
    for (const [bx, by] of [[-0.8, 1.8], [0.8, 1.8], [-0.8, 0.3], [0.8, 0.3]]) {
      sph(mb, bx, by, -0.66, 0.09, 0.09, 0.06, '#9CA3AF', 0.15, 6, 8);
    }
    box(mb, 0, 2.08, 0, 2.15, 0.16, 1.45, '#F59E0B', 0.25);
    return mb.build(renderer);
  }

  function buildWallSeg(renderer) {
    const mb = new MeshBuilder();
    box(mb, 0, 0.7, 0, 4.0, 1.4, 0.35, '#6B7280', 0.04);
    box(mb, 0, 1.45, 0, 4.1, 0.16, 0.45, '#F59E0B', 0.25);
    return mb.build(renderer);
  }

  function buildMarker(renderer, color) {
    const ringMb = new MeshBuilder();
    cyl(ringMb, 0, 0.08, 0, 1.7, 1.7, 0.1, color, 0.9, 18);
    const gemMb = new MeshBuilder();
    octa(gemMb, 0, 0, 0, 0.5, 0.85, 0.5, color, 1.0);
    octa(gemMb, 0, 0.55, 0, 0.22, 0.3, 0.22, '#FFFFFF', 0.9);
    return { ring: ringMb.build(renderer), gem: gemMb.build(renderer) };
  }

  function buildMoneyBag(renderer) {
    const mb = new MeshBuilder();
    sph(mb, 0, 0.55, 0, 0.55, 0.62, 0.55, '#A16207', 0.08, 9, 11);
    cyl(mb, 0, 1.22, 0, 0.16, 0.26, 0.3, '#854D0E', 0.06, 8);
    octa(mb, 0, 0.6, -0.52, 0.2, 0.26, 0.06, '#4ADE80', 0.9);
    return mb.build(renderer);
  }

  function buildUnitBox(renderer, color) {
    const mb = new MeshBuilder();
    box(mb, 0, 0, 0, 1, 1, 1, color, 0.75);
    return mb.build(renderer);
  }

  function buildBulletMesh(renderer, color) {
    const mb = new MeshBuilder();
    box(mb, 0, 0, 0, 0.09, 0.09, 0.85, color, 1.25);
    return mb.build(renderer);
  }

  return {
    getLayout, buildCity, buildCar, buildHero, buildHouse, buildTurret, buildVault,
    buildWallSeg, buildMarker, buildMoneyBag, buildUnitBox, buildBulletMesh, CAR_TYPES
  };
})();
