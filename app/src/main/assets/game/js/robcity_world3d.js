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
  const CHROME = '#D7DEE8', TRIM = '#151A21', GLASSD = '#0B1E30';
  function wheel(mb, wx, z, r, rimC, wide) {
    const wHalf = wide || 0.17;
    cap(mb, wx - wHalf, r, z, wx + wHalf, r, z, r, r, '#0C0F13', 0.04, 12);
    cap(mb, wx - wHalf - 0.02, r, z, wx + wHalf + 0.02, r, z, r * 0.55, r * 0.55, rimC || '#C7CEDA', 0.28, 10);
    const outX = wx + (wx >= 0 ? wHalf + 0.03 : -wHalf - 0.03);
    sph(mb, outX, r, z, 0.07, r * 0.3, r * 0.3, '#8E9BB0', 0.25, 7, 9);
    for (let a = 0; a < 4; a++) {
      const ang = a * Math.PI / 2 + 0.4;
      sph(mb, outX, r + Math.cos(ang) * r * 0.34, z + Math.sin(ang) * r * 0.34, 0.045, 0.045, 0.045, '#39424F', 0.15, 6, 8);
    }
  }
  function wheels4(mb, halfW, r, zF, zR, rimC, wide) {
    wheel(mb, -halfW, zF, r, rimC, wide); wheel(mb, halfW, zF, r, rimC, wide);
    wheel(mb, -halfW, zR, r, rimC, wide); wheel(mb, halfW, zR, r, rimC, wide);
  }
  // Скошенный капот ступеньками: от (backZ, topBack) вниз к (frontZ, topFront)
  function slopeTop(mb, cx, w, backZ, frontZ, yBack, yFront, c, e, thick) {
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps, t1 = (i + 1) / steps;
      const z0 = backZ + (frontZ - backZ) * t0, z1 = backZ + (frontZ - backZ) * t1;
      const y0 = yBack + (yFront - yBack) * t0, y1 = yBack + (yFront - yBack) * t1;
      box(mb, cx, (y0 + y1) / 2 - (thick || 0.1), (z0 + z1) / 2, w, (y0 - y1) + (thick || 0.2), Math.abs(z1 - z0) + 0.08, c, e);
    }
  }
  function archTrim(mb, wx, z, r) {
    box(mb, wx >= 0 ? wx + 0.06 : wx - 0.06, r + r * 0.55, z, 0.16, 0.3, r * 2.15, TRIM, 0.06);
  }
  function mirror(mb, sx, y, z) {
    cap(mb, sx * 0.88, y, z, sx * 1.06, y + 0.1, z, 0.035, 0.03, TRIM, 0.08, 6);
    box(mb, sx * 1.1, y + 0.14, z, 0.1, 0.18, 0.24, TRIM, 0.15);
    box(mb, sx * 1.16, y + 0.14, z, 0.03, 0.13, 0.19, '#A5F3FC', 0.5);
  }
  function exhaust(mb, x, y, z) {
    cap(mb, x, y, z, x, y, z + 0.42, 0.07, 0.08, CHROME, 0.35, 8);
    cap(mb, x, y, z + 0.36, x, y, z + 0.46, 0.055, 0.06, '#1F2937', 0.1, 8);
  }

  function buildCar(renderer, type, color) {
    const mb = new MeshBuilder();
    const C = color || '#0A84FF';
    const PE = 0.20; // насыщенность краски
    if (type === 'sport') {
      box(mb, 0, 0.5, 0.1, 2.05, 0.52, 4.85, C, PE);
      slopeTop(mb, 0, 1.95, -0.7, -2.4, 0.78, 0.52, C, PE, 0.16); // клиновидный нос
      box(mb, 0, 0.3, -2.42, 2.1, 0.16, 0.5, TRIM, 0.08); // сплиттер
      box(mb, -0.45, 0.72, -1.55, 0.5, 0.06, 0.8, TRIM, 0.1); // вентиляция капота
      box(mb, 0.45, 0.72, -1.55, 0.5, 0.06, 0.8, TRIM, 0.1);
      box(mb, 0, 0.95, 0.55, 1.65, 0.45, 2.0, GLASSD, 0.14); // кабина
      sph(mb, 0, 1.08, 0.95, 0.82, 0.3, 0.95, GLASSD, 0.14, 9, 11);
      box(mb, 0, 0.9, -0.62, 1.7, 0.3, 0.5, C, PE); // лобовая ступень
      box(mb, 0, 0.82, 0, 0.55, 0.06, 4.6, '#F8FAFC', 0.3); // центральная полоса
      box(mb, -0.8, 1.22, 2.32, 0.1, 0.5, 0.22, TRIM, 0.08);
      box(mb, 0.8, 1.22, 2.32, 0.1, 0.5, 0.22, TRIM, 0.08);
      box(mb, 0, 1.48, 2.42, 2.05, 0.1, 0.55, TRIM, 0.12); // антикрыло
      box(mb, -1.0, 1.48, 2.42, 0.06, 0.22, 0.6, C, PE);
      box(mb, 1.0, 1.48, 2.42, 0.06, 0.22, 0.6, C, PE);
      box(mb, 0, 0.42, 2.45, 1.9, 0.3, 0.18, TRIM, 0.08); // диффузор
      box(mb, -0.7, 0.55, -2.55, 0.55, 0.15, 0.08, '#A5F3FC', 1.35);
      box(mb, 0.7, 0.55, -2.55, 0.55, 0.15, 0.08, '#A5F3FC', 1.35);
      box(mb, 0, 0.68, 2.52, 1.8, 0.14, 0.06, '#FF2D2D', 1.25);
      for (const sx of [-1, 1]) {
        box(mb, sx * 1.02, 0.34, 0, 0.14, 0.22, 3.4, TRIM, 0.08); // пороги
        archTrim(mb, sx * 0.98, -1.55, 0.38); archTrim(mb, sx * 0.98, 1.55, 0.38);
        mirror(mb, sx, 1.05, -0.45);
        exhaust(mb, sx * 0.55, 0.38, 2.4);
      }
      wheels4(mb, 0.95, 0.38, -1.55, 1.55, '#FACC15', 0.19);
    } else if (type === 'suv') {
      box(mb, 0, 0.82, 0, 2.15, 0.98, 4.9, C, PE);
      slopeTop(mb, 0, 2.0, -1.3, -2.42, 1.32, 1.12, C, PE, 0.14);
      box(mb, 0, 1.52, 0.35, 1.95, 0.58, 4.05, GLASSD, 0.12); // остекление вкруговую
      for (const px of [-2.2, -0.75, 0.75, 2.1]) box(mb, 0, 1.52, px, 1.98, 0.6, 0.16, C, PE); // стойки
      box(mb, 0, 1.88, 0.35, 2.02, 0.14, 4.15, C, PE); // крыша
      for (const sx of [-1, 1]) {
        cap(mb, sx * 0.78, 2.0, -1.5, sx * 0.78, 2.0, 2.2, 0.05, 0.05, CHROME, 0.3, 7); // рейлинги
        box(mb, sx * 1.1, 0.62, 0, 0.22, 0.16, 3.6, TRIM, 0.08); // подножка
        archTrim(mb, sx * 1.02, -1.55, 0.47); archTrim(mb, sx * 1.02, 1.55, 0.47);
        mirror(mb, sx, 1.45, -1.35);
        box(mb, sx * 1.0, 1.62, -1.5, 0.12, 0.5, 0.14, TRIM, 0.1); // шноркель у стойки
      }
      box(mb, 0, 0.85, -2.52, 1.7, 0.42, 0.18, TRIM, 0.1); // решётка
      for (let i = 0; i < 3; i++) box(mb, 0, 0.74 + i * 0.13, -2.62, 1.55, 0.05, 0.04, CHROME, 0.3);
      box(mb, -0.78, 1.05, -2.5, 0.5, 0.24, 0.08, '#FEF9C3', 1.25);
      box(mb, 0.78, 1.05, -2.5, 0.5, 0.24, 0.08, '#FEF9C3', 1.25);
      box(mb, -0.82, 1.1, 2.48, 0.52, 0.22, 0.08, '#FF2D2D', 1.0);
      box(mb, 0.82, 1.1, 2.48, 0.52, 0.22, 0.08, '#FF2D2D', 1.0);
      // Запаска на задней двери
      cap(mb, 0, 1.45, 2.5, 0, 1.45, 2.85, 0.44, 0.44, '#0C0F13', 0.05, 12);
      cap(mb, 0, 1.45, 2.82, 0, 1.45, 2.92, 0.22, 0.22, '#C7CEDA', 0.28, 10);
      // Бампер-дуга спереди
      for (const sx of [-1, 1]) cap(mb, sx * 0.7, 0.45, -2.5, sx * 0.7, 1.05, -2.68, 0.06, 0.06, TRIM, 0.12, 7);
      cap(mb, -0.7, 1.05, -2.68, 0.7, 1.05, -2.68, 0.06, 0.06, TRIM, 0.12, 7);
      wheels4(mb, 1.0, 0.47, -1.55, 1.55, '#D7DEE8', 0.21);
    } else if (type === 'truck') {
      box(mb, 0, 0.72, -1.7, 2.12, 0.95, 2.1, C, PE); // передок/кабина низ
      slopeTop(mb, 0, 1.95, -1.9, -2.62, 1.22, 1.02, C, PE, 0.14);
      box(mb, 0, 1.5, -1.85, 1.92, 0.62, 1.75, GLASSD, 0.12); // кабина верх
      box(mb, 0, 1.86, -1.85, 1.98, 0.13, 1.85, C, PE);
      box(mb, 0, 0.62, -2.78, 2.05, 0.42, 0.16, TRIM, 0.1);
      for (let i = 0; i < 3; i++) box(mb, 0, 0.52 + i * 0.13, -2.88, 1.8, 0.05, 0.04, CHROME, 0.3);
      box(mb, -0.8, 0.95, -2.72, 0.5, 0.22, 0.08, '#FEF9C3', 1.2);
      box(mb, 0.8, 0.95, -2.72, 0.5, 0.22, 0.08, '#FEF9C3', 1.2);
      // Кузов пикапа
      box(mb, 0, 0.62, 1.05, 2.15, 0.55, 3.1, C, PE);
      for (const sx of [-1, 1]) {
        box(mb, sx * 1.02, 1.1, 1.05, 0.14, 0.85, 3.1, C, PE); // борта
        for (let i = 0; i < 3; i++) box(mb, sx * 1.1, 0.85 + i * 0.28, 1.05, 0.04, 0.07, 3.0, TRIM, 0.1); // рёбра
        box(mb, sx * 1.12, 0.55, 0, 0.2, 0.15, 3.4, TRIM, 0.08);
        archTrim(mb, sx * 1.0, -1.75, 0.43); archTrim(mb, sx * 1.0, 1.55, 0.43);
        box(mb, sx * 1.08, 0.35, -1.15, 0.1, 0.5, 0.3, TRIM, 0.06); // брызговики
        mirror(mb, sx, 1.5, -2.35);
      }
      box(mb, 0, 1.1, 2.62, 2.1, 0.85, 0.14, C, PE); // задний борт
      box(mb, 0, 0.95, 2.7, 2.0, 0.12, 0.06, '#FF2D2D', 1.0);
      // Длинная дуга в кузове
      for (const sx of [-1, 1]) cap(mb, sx * 0.95, 1.2, -0.25, sx * 0.95, 2.05, 0.35, 0.06, 0.06, TRIM, 0.12, 7);
      cap(mb, -0.95, 2.05, 0.35, 0.95, 2.05, 0.35, 0.06, 0.06, TRIM, 0.12, 7);
      cap(mb, 1.05, 0.8, -0.85, 1.05, 2.15, -0.85, 0.07, 0.07, CHROME, 0.35, 8); // выхлоп-столб
      exhaust(mb, -0.7, 0.4, 2.55);
      wheels4(mb, 0.99, 0.43, -1.75, 1.55, '#D7DEE8', 0.2);
    } else {
      // sedan / police
      const police = type === 'police';
      const bodyC = police ? '#101826' : C;
      box(mb, 0, 0.62, 0, 1.98, 0.64, 4.62, bodyC, PE);
      slopeTop(mb, 0, 1.85, -1.15, -2.3, 0.94, 0.8, bodyC, PE, 0.18);
      box(mb, 0, 1.1, 0.2, 1.74, 0.52, 2.25, GLASSD, 0.13);
      slopeTop(mb, 0, 1.7, -0.85, -1.5, 1.34, 1.02, GLASSD, 0.13, 0.08); // лобовое ступеньками
      box(mb, 0, 1.4, 0.25, 1.66, 0.12, 1.95, bodyC, PE); // крыша
      box(mb, 0, 0.98, 1.85, 1.85, 0.16, 0.85, bodyC, PE); // багажник
      if (police) {
        box(mb, 0, 0.66, 0.15, 2.02, 0.34, 2.1, '#F1F5F9', 0.22); // белые двери
        box(mb, 0, 0.92, -0.2, 2.0, 0.09, 3.6, '#2563EB', 0.3); // синяя полоса
        box(mb, 0, 1.52, 0.2, 1.7, 0.12, 0.5, TRIM, 0.12);
        box(mb, -0.42, 1.62, 0.2, 0.78, 0.2, 0.42, '#FF2222', 1.5); // маячки
        box(mb, 0.42, 1.62, 0.2, 0.78, 0.2, 0.42, '#2266FF', 1.5);
        for (const sx of [-1, 1]) cap(mb, sx * 0.85, 0.5, -2.35, sx * 0.85, 1.0, -2.55, 0.055, 0.055, TRIM, 0.15, 7);
        cap(mb, -0.85, 1.0, -2.55, 0.85, 1.0, -2.55, 0.055, 0.055, TRIM, 0.15, 7);
        for (const sx of [-1, 1]) sph(mb, sx * 0.92, 1.28, -0.95, 0.09, 0.09, 0.09, '#FDE68A', 0.7, 7, 9); // прожекторы
      }
      box(mb, 0, 0.66, -2.34, 1.5, 0.3, 0.12, TRIM, 0.1); // решётка
      box(mb, 0, 0.74, -2.4, 1.5, 0.06, 0.04, CHROME, 0.35);
      box(mb, -0.68, 0.72, -2.32, 0.52, 0.17, 0.08, '#FEF9C3', 1.35);
      box(mb, 0.68, 0.72, -2.32, 0.52, 0.17, 0.08, '#FEF9C3', 1.35);
      box(mb, 0, 0.86, -2.36, 1.4, 0.05, 0.04, '#A5F3FC', 0.9); // ДХО-полоса
      box(mb, 0, 0.72, 2.34, 1.85, 0.15, 0.06, '#FF2D2D', 1.2);
      box(mb, 0, 0.95, 2.34, 1.85, 0.08, 0.05, '#FF6B6B', 0.8);
      box(mb, 0, 0.48, 2.36, 0.55, 0.22, 0.05, '#F8FAFC', 0.25); // номер
      for (const sx of [-1, 1]) {
        box(mb, sx * 0.99, 0.36, 0, 0.1, 0.18, 3.6, TRIM, 0.08);
        archTrim(mb, sx * 0.94, -1.5, 0.37); archTrim(mb, sx * 0.94, 1.5, 0.37);
        // Ручки и стыки дверей
        for (const dz of [-0.95, 0.82]) box(mb, sx * 1.0, 0.92, dz, 0.04, 0.07, 0.32, TRIM, 0.15);
        for (const dz of [-0.35, 1.35]) box(mb, sx * 1.0, 0.72, dz, 0.03, 0.55, 0.05, TRIM, 0.12);
        mirror(mb, sx, 1.22, -0.85);
        exhaust(mb, sx * 0.62, 0.34, 2.28);
      }
      cap(mb, 0.5, 1.48, 1.1, 0.62, 1.85, 1.3, 0.02, 0.012, TRIM, 0.1, 5); // антенна
      wheels4(mb, 0.93, 0.37, -1.5, 1.5, police ? '#1F2937' : '#C7CEDA', 0.18);
    }
    return mb.build(renderer);
  }

  /* ==================== ГЕРОЙ / БОТЫ (лицо в -Z) ==================== */
  function buildHeroBody(renderer, pal) {
    const p = pal || {};
    const shirt = p.shirt || '#2563EB', pants = p.pants || '#1F2937', skin = p.skin || '#F2C49B', hair = p.hair || '#3B2F2F', acc = p.acc || '#FACC15';
    const mb = new MeshBuilder();
    // Таз, ремень с пряжкой
    box(mb, 0, 1.0, 0, 0.46, 0.24, 0.29, pants, 0.05);
    box(mb, 0, 1.14, 0, 0.48, 0.09, 0.31, '#14181F', 0.08);
    box(mb, 0, 1.14, -0.17, 0.13, 0.07, 0.03, acc, 0.4);
    // Торс: куртка двумя ступенями + светлая футболка + молния + воротник
    box(mb, 0, 1.34, 0, 0.5, 0.38, 0.31, shirt, 0.08);
    box(mb, 0, 1.6, 0, 0.54, 0.3, 0.33, shirt, 0.08);
    box(mb, 0, 1.42, -0.17, 0.24, 0.44, 0.03, '#E8EDF5', 0.1);
    box(mb, 0, 1.42, -0.19, 0.045, 0.44, 0.02, '#1F2937', 0.1);
    box(mb, 0, 1.76, 0.13, 0.34, 0.12, 0.1, shirt, 0.08);
    sph(mb, -0.3, 1.68, 0, 0.11, 0.1, 0.11, shirt, 0.08, 8, 10); // плечи
    sph(mb, 0.3, 1.68, 0, 0.11, 0.1, 0.11, shirt, 0.08, 8, 10);
    // Рюкзак на спине
    box(mb, 0, 1.42, 0.24, 0.4, 0.5, 0.16, '#2B3442', 0.06);
    box(mb, 0, 1.62, 0.33, 0.34, 0.12, 0.03, acc, 0.3);
    box(mb, 0, 1.28, 0.33, 0.2, 0.16, 0.03, '#111827', 0.06);
    // Шея и голова с лицом
    cyl(mb, 0, 1.8, 0, 0.075, 0.09, 0.14, skin, 0.05, 9);
    sph(mb, 0, 2.0, 0, 0.205, 0.235, 0.215, skin, 0.05, 10, 12);
    sph(mb, -0.2, 2.0, 0, 0.045, 0.06, 0.05, skin, 0.05, 6, 8); // уши
    sph(mb, 0.2, 2.0, 0, 0.045, 0.06, 0.05, skin, 0.05, 6, 8);
    sph(mb, 0, 2.1, 0.03, 0.22, 0.17, 0.23, hair, 0.06, 9, 11); // волосы-шапка
    box(mb, 0, 1.98, 0.16, 0.3, 0.26, 0.1, hair, 0.06); // волосы сзади
    box(mb, -0.085, 2.0, -0.2, 0.07, 0.09, 0.03, '#F8FAFC', 0.25); // глаза
    box(mb, 0.085, 2.0, -0.2, 0.07, 0.09, 0.03, '#F8FAFC', 0.25);
    box(mb, -0.085, 2.0, -0.22, 0.04, 0.055, 0.02, '#111827', 0.05);
    box(mb, 0.085, 2.0, -0.22, 0.04, 0.055, 0.02, '#111827', 0.05);
    box(mb, -0.085, 2.09, -0.21, 0.09, 0.025, 0.02, hair, 0.05); // брови
    box(mb, 0.085, 2.09, -0.21, 0.09, 0.025, 0.02, hair, 0.05);
    box(mb, 0, 1.93, -0.225, 0.055, 0.09, 0.04, '#E8B183', 0.05); // нос
    box(mb, 0, 1.85, -0.21, 0.1, 0.025, 0.02, '#9C5B40', 0.05); // рот
    return mb.build(renderer);
  }
  function buildHeroArm(renderer, pal, withGun) {
    const p = pal || {};
    const shirt = p.shirt || '#2563EB', skin = p.skin || '#F2C49B';
    const mb = new MeshBuilder();
    sph(mb, 0, 0.01, 0, 0.095, 0.095, 0.095, shirt, 0.07, 8, 10);
    cap(mb, 0, 0.02, 0, 0, -0.3, 0, 0.078, 0.068, shirt, 0.07, 8); // плечо (рукав)
    sph(mb, 0, -0.32, 0, 0.062, 0.062, 0.062, skin, 0.05, 7, 9); // локоть
    cap(mb, 0, -0.32, 0, 0, -0.52, -0.01, 0.058, 0.05, skin, 0.05, 8); // предплечье
    box(mb, 0, -0.48, 0, 0.13, 0.06, 0.13, shirt, 0.07); // манжета
    box(mb, 0, -0.58, -0.01, 0.105, 0.14, 0.11, skin, 0.05); // кисть
    if (withGun) {
      box(mb, 0, -0.6, -0.05, 0.07, 0.18, 0.09, '#111827', 0.1); // рукоять
      box(mb, 0, -0.55, -0.22, 0.085, 0.13, 0.42, '#1F2937', 0.12); // ствольная коробка
      cap(mb, 0, -0.52, -0.4, 0, -0.52, -0.56, 0.028, 0.028, '#9AA7B8', 0.3, 6); // ствол
      box(mb, 0, -0.46, -0.34, 0.03, 0.05, 0.03, '#111827', 0.1); // мушка
      box(mb, 0, -0.66, -0.18, 0.06, 0.12, 0.1, '#374151', 0.1); // магазин
      box(mb, 0.05, -0.55, -0.1, 0.02, 0.05, 0.08, '#FACC15', 0.5); // метка
    }
    return mb.build(renderer);
  }
  function buildHeroLeg(renderer, pal) {
    const p = pal || {};
    const pants = p.pants || '#1F2937';
    const mb = new MeshBuilder();
    cap(mb, 0, 0.03, 0, 0, -0.42, 0, 0.098, 0.08, pants, 0.06, 9); // бедро
    sph(mb, 0, -0.44, 0, 0.082, 0.082, 0.082, pants, 0.06, 8, 10); // колено
    cap(mb, 0, -0.44, 0, 0, -0.8, 0, 0.072, 0.058, pants, 0.06, 9); // голень
    box(mb, 0, -0.84, 0, 0.13, 0.07, 0.15, '#E8EDF5', 0.08); // носок
    box(mb, 0, -0.92, -0.05, 0.165, 0.1, 0.3, '#14181F', 0.08); // ботинок
    box(mb, 0, -0.945, -0.12, 0.16, 0.05, 0.18, '#2B3442', 0.08); // нос ботинка
    box(mb, 0, -0.975, -0.04, 0.17, 0.03, 0.32, p.acc || '#FACC15', 0.25); // подошва-акцент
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
