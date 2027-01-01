/* Рыбалка 3D — первое лицо: 100 удочек, 3000 видов рыб (процедурный каталог),
   наживки, снасти, лодки, вываживание с натяжением лески, магазин и коллекция. */
window.FishingGame = (function () {
  const { Mat4, MeshBuilder } = window.Engine3D;
  const World = window.FishingWorld3D;
  const Audio = window.GameAudio;
  const $ = id => document.getElementById(id);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pickR = arr => arr[Math.floor(Math.random() * arr.length)];
  const TAU = Math.PI * 2;
  const fmt$ = n => '$ ' + Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  function sfx(name) { try { if (Audio && typeof Audio[name] === 'function') Audio[name](); } catch (e) {} }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hslHex(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const f = t => {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const c = v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0');
    return '#' + c(f(h + 1 / 3)) + c(f(h)) + c(f(h - 1 / 3));
  }

  /* ==================== КАТАЛОГИ ==================== */
  const ROD_MATS = ['Бамбуковая', 'Стеклопластиковая', 'Композитная', 'Карбоновая', 'Титановая', 'Нанокарбоновая', 'Кевларовая', 'Алмазная', 'Мифриловая', 'Звёздная'];
  const ROD_CORES = ['Удача', 'Волна', 'Тайфун', 'Гроза', 'Легенда', 'Призрак', 'Король', 'Молот', 'Стрела', 'Бездна'];
  const ROD_COLS = ['#A16207', '#475569', '#2563EB', '#0F172A', '#94A3B8', '#7C3AED', '#065F46', '#38BDF8', '#F472B6', '#FACC15'];
  const RODS = [];
  for (let i = 1; i <= 100; i++) {
    const matIdx = Math.min(9, Math.floor((i - 1) / 10));
    RODS.push({
      id: i,
      name: `${ROD_MATS[matIdx]} «${ROD_CORES[(i - 1) % 10]}» #${i}`,
      powerKg: Math.round(3 + i * 1.7),
      cast: Math.round(9 + i * 0.5),
      color: ROD_COLS[matIdx],
      price: Math.round(40 * Math.pow(1.135, i - 1))
    });
  }

  const BAITS = [
    { id: 'bread', name: 'Хлебный мякиш', price: 5, luck: 0, waitMul: 1.0, desc: 'Дешёво и просто' },
    { id: 'worm', name: 'Червь', price: 10, luck: 0.1, waitMul: 0.85, desc: 'Классика рыбалки' },
    { id: 'corn', name: 'Кукуруза', price: 15, luck: 0.15, waitMul: 0.9, desc: 'Любит карп' },
    { id: 'cheese', name: 'Сыр', price: 30, luck: 0.25, waitMul: 0.95, desc: 'Ароматный и липкий' },
    { id: 'meat', name: 'Кусок мяса', price: 50, luck: 0.4, waitMul: 1.1, desc: 'Для хищников' },
    { id: 'lure', name: 'Блесна', price: 80, luck: 0.5, waitMul: 0.8, desc: 'Сверкает и зовёт' },
    { id: 'live', name: 'Живец', price: 120, luck: 0.7, waitMul: 1.05, desc: 'Живой = крупный' },
    { id: 'crab', name: 'Краб', price: 220, luck: 1.0, waitMul: 1.2, desc: 'Деликатес для монстров' }
  ];
  const BOATS = [
    { name: 'Плот', price: 0, speed: 2.2, deepBonus: 0 },
    { name: 'Лодка «Волна»', price: 800, speed: 3.2, deepBonus: 0.2 },
    { name: 'Лодка «Бриз»', price: 3500, speed: 4.2, deepBonus: 0.4 },
    { name: 'Катер «Скат»', price: 15000, speed: 5.4, deepBonus: 0.7 },
    { name: 'Яхта «Мечта»', price: 60000, speed: 6.5, deepBonus: 1.0 }
  ];

  /* ---------- 3000 видов рыб: процедурный каталог ---------- */
  const FISH_PREFIX = ['Речная', 'Морская', 'Горная', 'Озёрная', 'Тропическая', 'Глубоководная', 'Карликовая', 'Королевская', 'Северная', 'Южная', 'Полосатая', 'Пятнистая', 'Золотая', 'Серебряная', 'Изумрудная', 'Рубиновая', 'Лунная', 'Солнечная', 'Вулканическая', 'Полярная', 'Экваториальная', 'Древняя', 'Светящаяся', 'Радужная'];
  const FISH_CORES = ['форель', 'щука', 'окунь', 'карп', 'сом', 'лещ', 'карась', 'судак', 'хариус', 'стерлядь', 'талимень', 'сиг', 'ряпушка', 'пескарь', 'голавль', 'жерех', 'налим', 'угорь', 'плотва', 'краснопёрка', 'линь', 'густера', 'подлещик', 'берш', 'чехонь'];
  const FISH_SUFFIX = ['', ' Великая', ' Малая', ' Обыкновенная', ' Редкая'];
  let SPECIES = null;
  const pools = { 0: { deep: [], shore: [] }, 1: { deep: [], shore: [] }, 2: { deep: [], shore: [] }, 3: { deep: [], shore: [] } };
  function generateSpecies() {
    if (SPECIES) return;
    SPECIES = new Array(3000);
    for (let i = 0; i < 3000; i++) {
      const rng = mulberry32(((i + 1) * 2654435761) >>> 0);
      const cr = rng();
      let cls, wMin, wMax;
      if (cr < 0.60) { cls = 0; wMin = 0.05; wMax = 1.8; }
      else if (cr < 0.88) { cls = 1; wMin = 1.4; wMax = 14; }
      else if (cr < 0.985) { cls = 2; wMin = 11; wMax = 95; }
      else { cls = 3; wMin = 90; wMax = 750; }
      const p = Math.floor(i / 125) % 24, c = Math.floor(i / 5) % 25, s = i % 5;
      const name = FISH_PREFIX[p] + ' ' + FISH_CORES[c] + FISH_SUFFIX[s];
      const hue = Math.floor(rng() * 360);
      const pattern = Math.floor(rng() * 4);
      const zr = rng();
      const zone = cls >= 2 ? (zr < 0.55 ? 'deep' : zr < 0.82 ? 'any' : 'shore') : (zr < 0.3 ? 'deep' : zr < 0.55 ? 'shore' : 'any');
      const rarity = clamp(1 + cls + (rng() < 0.16 ? 1 : 0) + (s === 4 ? 1 : 0), 1, 5);
      const sp = {
        idx: i, name, cls, wMin, wMax, hue, pattern, zone, rarity,
        priceKg: Math.round(6 * Math.pow(1.55, rarity) + cls * 9 + rng() * 8),
        lenK: 16 + rng() * 14
      };
      SPECIES[i] = sp;
      if (zone === 'deep' || zone === 'any') pools[cls].deep.push(sp);
      if (zone === 'shore' || zone === 'any') pools[cls].shore.push(sp);
    }
  }

  /* ==================== СОХРАНЕНИЕ ==================== */
  let save = null;
  function defaultSave() {
    return {
      coins: 600, rod: 1, rods: [1], baitId: 'worm',
      baits: { bread: 10, worm: 25, corn: 0, cheese: 0, meat: 0, lure: 0, live: 0, crab: 0 },
      lineLvl: 0, hookLvl: 0, boatsOwned: 1, boatTier: 0,
      caught: 0, discovered: [], speciesBest: {}, biggest: 0, biggestName: ''
    };
  }
  function loadSave() {
    save = defaultSave();
    try {
      const raw = JSON.parse(localStorage.getItem('fishing_save_v1') || 'null');
      if (raw && typeof raw === 'object') save = Object.assign(defaultSave(), raw);
    } catch (e) {}
    if (!Array.isArray(save.discovered)) save.discovered = [];
    if (!save.speciesBest || typeof save.speciesBest !== 'object') save.speciesBest = {};
    // --- санитизация: битый/устаревший сейв не должен ломать игру ---
    if (!Number.isFinite(save.coins) || save.coins < 0) save.coins = 600;
    save.rod = clamp(Math.floor(save.rod) || 1, 1, 100);
    if (!Array.isArray(save.rods) || !save.rods.length) save.rods = [1];
    if (!save.rods.includes(1)) save.rods.unshift(1);
    if (!save.rods.includes(save.rod)) save.rod = save.rods[0];
    if (!BAITS.some(b => b.id === save.baitId)) save.baitId = 'worm';
    if (!save.baits || typeof save.baits !== 'object') save.baits = {};
    BAITS.forEach(b => { const v = Math.floor(save.baits[b.id]); save.baits[b.id] = Number.isFinite(v) && v > 0 ? v : 0; });
    save.lineLvl = clamp(Math.floor(save.lineLvl) || 0, 0, 10);
    save.hookLvl = clamp(Math.floor(save.hookLvl) || 0, 0, 10);
    save.boatsOwned = clamp(Math.floor(save.boatsOwned) || 1, 1, BOATS.length);
    save.boatTier = clamp(Math.floor(save.boatTier) || 0, 0, save.boatsOwned - 1);
    save.caught = Math.max(0, Math.floor(save.caught) || 0);
    save.biggest = Number.isFinite(save.biggest) && save.biggest > 0 ? save.biggest : 0;
    save.discovered = save.discovered.filter((v, i, a) => Number.isInteger(v) && v >= 0 && v < 3000 && a.indexOf(v) === i);
    Object.keys(save.speciesBest).forEach(k => { if (!Number.isFinite(save.speciesBest[k])) delete save.speciesBest[k]; });
  }
  function persist() { try { localStorage.setItem('fishing_save_v1', JSON.stringify(save)); } catch (e) {} }

  /* ==================== СОСТОЯНИЕ ==================== */
  let hostApi = null, renderer = null, lake = null, active = false;
  const GROUND = { WATER_Y: 0.32, LAND_Y: 0.12, DOCK_Y: 0.62, WATER_R: 100, DEEP_R: 45 };
  const player = { x: 0, z: 66, yaw: Math.PI, pitch: 0.02, vx: 0, vz: 0, phase: 0, walkBlend: 0 };
  const boat = { x: 3.4, z: 58, yaw: Math.PI, vx: 0, vz: 0 }; // у причала: в радиусе посадки с настила
  let inBoat = false;
  let mode = 'idle'; // idle | charging | casting | waiting | fight | caught
  let castPower = 0, castT = 0, castDur = 0.85;
  const bobber = { x: 0, z: 0, y: 0, fromX: 0, fromY: 0, fromZ: 0, toX: 0, toZ: 0, dist: 0 };
  let waitT = 0, biteIn = 0, biteWindow = 0, baitUsed = null;
  let fight = null, catchT = 0, shakeT = 0;
  const ripples = [], particles = [];
  const keys = {};
  const touch = { cast: false };
  const joy = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 };
  const drag = { id: null, lx: 0, ly: 0, mouse: false, downT: 0, moved: 0 };
  let castHeld = false, castHoldStart = 0, prevCastHeld = false;
  let dayT = 0.62, atmoTimer = 0, darkNow = 0;
  let hudTimer = 0, timeNow = 0;
  let shopTab = 'rods';
  const rodMeshCache = {}, fishMeshCache = {}, dynMeshes = {};
  let tipWorld = [0, 1, 0];

  const matRoot = Mat4.create(), matChild = Mat4.create(), matPart = Mat4.create(), matPart2 = Mat4.create();
  const matI = Mat4.create(); Mat4.identity(matI);

  /* ==================== АТМОСФЕРА ==================== */
  const DAY_KEYS = [
    { t: 0.00, skyTop: '#0A0F2E', skyGround: '#1B2547', fog: '#10162B', sun: '#8FB4FF', sunI: 0.22, exp: 0.95, sat: 1.0, fogNear: 45, fogFar: 480 },
    { t: 0.22, skyTop: '#5E7FC9', skyGround: '#FFB37A', fog: '#C99B7A', sun: '#FFC38A', sunI: 0.85, exp: 1.0, sat: 1.08, fogNear: 60, fogFar: 560 },
    { t: 0.45, skyTop: '#2E7FE8', skyGround: '#BFE3F2', fog: '#BCD9EA', sun: '#FFF3D6', sunI: 1.3, exp: 1.02, sat: 1.14, fogNear: 100, fogFar: 760 },
    { t: 0.64, skyTop: '#3E5FA8', skyGround: '#FF9E64', fog: '#E8A06A', sun: '#FFB066', sunI: 1.28, exp: 1.04, sat: 1.26, fogNear: 70, fogFar: 640 },
    { t: 0.80, skyTop: '#2B2A5E', skyGround: '#FF7E5F', fog: '#7A5A78', sun: '#FF8A5C', sunI: 0.55, exp: 1.0, sat: 1.12, fogNear: 55, fogFar: 520 },
    { t: 1.00, skyTop: '#0A0F2E', skyGround: '#1B2547', fog: '#10162B', sun: '#8FB4FF', sunI: 0.22, exp: 0.95, sat: 1.0, fogNear: 45, fogFar: 480 }
  ];
  function hexRgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mixHex(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`; }
  function applyAtmosphere() {
    if (!renderer || !renderer.setAtmosphere) return;
    let i = 0;
    while (i < DAY_KEYS.length - 2 && dayT > DAY_KEYS[i + 1].t) i++;
    const A = DAY_KEYS[i], B = DAY_KEYS[i + 1];
    const f = clamp((dayT - A.t) / Math.max(0.0001, B.t - A.t), 0, 1);
    const ang = (dayT - 0.25) * TAU;
    const sunINow = lerp(A.sunI, B.sunI, f);
    darkNow = clamp(1.12 - sunINow, 0, 1);
    renderer.setAtmosphere({
      skyTop: mixHex(A.skyTop, B.skyTop, f), skyGround: mixHex(A.skyGround, B.skyGround, f),
      fogColor: mixHex(A.fog, B.fog, f), sunColor: mixHex(A.sun, B.sun, f),
      sunI: sunINow, fogNear: lerp(A.fogNear, B.fogNear, f), fogFar: lerp(A.fogFar, B.fogFar, f),
      exposure: lerp(A.exp, B.exp, f), saturation: lerp(A.sat, B.sat, f),
      sunDir: [Math.cos(ang) * 0.85, Math.max(0.06, Math.sin(ang)), 0.35]
    });
  }

  /* ==================== МЕШИ: удочка, рыба, поплавок ==================== */
  function buildRodMeshes(rod) {
    if (rodMeshCache[rod.id]) return rodMeshCache[rod.id];
    const grip = new MeshBuilder();
    grip.addCapsule(0, -0.02, 0.30, 0, 0.0, -0.22, 0.030, 0.036, 8, '#3B2412', 0.04, 0);
    grip.addCapsule(0, -0.075, -0.10, 0, -0.075, 0.12, 0.058, 0.058, 8, '#C9A227', 0.25, 0); // катушка
    grip.addCapsule(0.075, -0.075, -0.02, 0.11, -0.075, -0.02, 0.016, 0.016, 6, '#111827', 0.05, 0);
    grip.addSphere(0.12, -0.075, -0.02, 0.028, 0.028, 0.028, 6, 8, '#1F2937', 0.05, 0);
    const mid = new MeshBuilder();
    mid.addCapsule(0, 0, 0, 0, 0.16, 1.45, 0.020, 0.014, 7, rod.color, 0.12, rod.id > 80 ? 1 : 0);
    mid.addSphere(0, 0.05, 0.45, 0.026, 0.026, 0.026, 5, 7, '#CBD5E1', 0.35, 0);
    mid.addSphere(0, 0.11, 1.0, 0.022, 0.022, 0.022, 5, 7, '#CBD5E1', 0.35, 0);
    const tip = new MeshBuilder();
    tip.addCapsule(0, 0, 0, 0, 0.09, 1.55, 0.013, 0.005, 6, rod.color, 0.18, rod.id > 80 ? 1 : 0);
    tip.addSphere(0, 0.045, 0.7, 0.018, 0.018, 0.018, 5, 7, '#E2E8F0', 0.4, 0);
    tip.addSphere(0, 0.09, 1.53, 0.016, 0.016, 0.016, 5, 7, '#F8FAFC', 0.5, 0);
    const m = { grip: grip.build(renderer), mid: mid.build(renderer), tip: tip.build(renderer) };
    rodMeshCache[rod.id] = m;
    return m;
  }
  function buildDynMeshes() {
    if (dynMeshes.bobber) return;
    const bob = new MeshBuilder();
    bob.addSphere(0, 0.02, 0, 0.085, 0.085, 0.085, 7, 9, '#EF4444', 0.25, 0);
    bob.addSphere(0, -0.025, 0, 0.088, 0.07, 0.088, 7, 9, '#F8FAFC', 0.2, 0);
    bob.addCylinder(0, 0.15, 0, 0.012, 0.016, 0.22, 5, '#FFD34D', 0.5, 0);
    dynMeshes.bobber = bob.build(renderer);
    const seg = new MeshBuilder();
    seg.addCapsule(0, 0, -0.5, 0, 0, 0.5, 0.013, 0.013, 5, '#E2E8F0', 0.25, 0);
    dynMeshes.lineSeg = seg.build(renderer);
    const rip = new MeshBuilder();
    rip.addCylinder(0, 0, 0, 1.0, 1.0, 0.03, 18, '#CFFAFE', 0.4, 0);
    dynMeshes.ripple = rip.build(renderer);
    const dd = new MeshBuilder();
    dd.addCylinder(0, 0, 0, 1.0, 1.0, 0.03, 36, '#155E86', 0.12, 0);
    dynMeshes.deepDisc = dd.build(renderer);
  }
  function fishMeshFor(sp, weight) {
    // Геометрия единичного размера, масштаб по весу — при отрисовке.
    // (Раньше меш кэшировался с весом первой поимки: все рыбы вида были одного размера.)
    const key = sp.idx;
    if (fishMeshCache[key]) return fishMeshCache[key];
    const s = 1;
    void weight;
    const bodyCol = hslHex(sp.hue, 55, 44);
    const bellyCol = hslHex(sp.hue, 45, 68);
    const accCol = hslHex(sp.hue + 55, 72, 58);
    const mb = new MeshBuilder();
    mb.addSphere(0, 0, 0, 0.17 * s, 0.145 * s, 0.52 * s, 8, 12, bodyCol, 0.06, 0);
    mb.addSphere(0, -0.045 * s, 0.03 * s, 0.155 * s, 0.12 * s, 0.48 * s, 7, 10, bellyCol, 0.04, 0);
    mb.addOctahedron(0, 0, -0.60 * s, 0.035 * s, 0.30 * s, 0.30 * s, accCol, 0.08, 0); // хвост
    mb.addOctahedron(0, 0.17 * s, -0.08 * s, 0.03 * s, 0.16 * s, 0.34 * s, accCol, 0.08, 0); // спинной плавник
    mb.addOctahedron(-0.20 * s, -0.06 * s, 0.22 * s, 0.16 * s, 0.03 * s, 0.10 * s, accCol, 0.08, 0);
    mb.addOctahedron(0.20 * s, -0.06 * s, 0.22 * s, 0.16 * s, 0.03 * s, 0.10 * s, accCol, 0.08, 0);
    mb.addSphere(-0.095 * s, 0.05 * s, 0.36 * s, 0.035 * s, 0.035 * s, 0.035 * s, 5, 7, '#0B0F16', 0.3, 0);
    mb.addSphere(0.095 * s, 0.05 * s, 0.36 * s, 0.035 * s, 0.035 * s, 0.035 * s, 5, 7, '#0B0F16', 0.3, 0);
    if (sp.pattern === 1) { // полосы
      for (const zz of [-0.22, 0.02, 0.26]) {
        mb.addSphere(0, 0, zz * s, 0.178 * s, 0.152 * s, 0.075 * s, 7, 10, accCol, 0.1, 0);
      }
    } else if (sp.pattern === 2) { // пятна
      const spots = [[-0.15, 0.08, 0.18], [0.16, 0.05, -0.05], [-0.14, 0.02, -0.28], [0.15, 0.09, 0.3], [0, 0.13, -0.15], [-0.1, 0.11, 0.02]];
      for (const [sx, sy, sz] of spots) mb.addSphere(sx * s, sy * s, sz * s, 0.045 * s, 0.04 * s, 0.045 * s, 5, 7, accCol, 0.12, 0);
    } else if (sp.pattern === 3) { // светящаяся боковая линия
      mb.addSphere(-0.165 * s, 0.01 * s, 0, 0.02 * s, 0.035 * s, 0.42 * s, 5, 8, '#A5F3FC', 0.9, 1);
      mb.addSphere(0.165 * s, 0.01 * s, 0, 0.02 * s, 0.035 * s, 0.42 * s, 5, 8, '#A5F3FC', 0.9, 1);
    }
    if (sp.cls === 3) { // усы мега-рыбы
      mb.addCapsule(-0.10 * s, -0.03 * s, 0.44 * s, -0.22 * s, -0.06 * s, 0.62 * s, 0.018 * s, 0.010 * s, 5, accCol, 0.08, 0);
      mb.addCapsule(0.10 * s, -0.03 * s, 0.44 * s, 0.22 * s, -0.06 * s, 0.62 * s, 0.018 * s, 0.010 * s, 5, accCol, 0.08, 0);
    }
    const mesh = mb.build(renderer);
    fishMeshCache[key] = mesh;
    return mesh;
  }

  /* ==================== ГЕОМЕТРИЯ / ДВИЖЕНИЕ ==================== */
  function groundYAt(x, z) {
    if (Math.abs(x) < 2.7 && z > 55 && z < 106) return GROUND.DOCK_Y;
    return GROUND.LAND_Y;
  }
  function walkable(x, z) {
    if (Math.abs(x) < 2.7 && z > 55 && z < 106) return true;
    return Math.hypot(x, z) >= 99.5;
  }
  function collideCircle(o, r) {
    const cols = lake.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (o.x < c.minX - r || o.x > c.maxX + r || o.z < c.minZ - r || o.z > c.maxZ + r) continue;
      const nx = clamp(o.x, c.minX, c.maxX), nz = clamp(o.z, c.minZ, c.maxZ);
      let dx = o.x - nx, dz = o.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r && d2 > 1e-6) { const d = Math.sqrt(d2), push = r - d; o.x += dx / d * push; o.z += dz / d * push; }
    }
  }
  function eyePos() {
    if (inBoat) {
      const bob = Math.sin(timeNow * 1.4) * 0.05;
      return [boat.x, GROUND.WATER_Y + 1.05 + bob, boat.z];
    }
    const bob = Math.abs(Math.sin(player.phase)) * 0.05 * player.walkBlend;
    return [player.x, groundYAt(player.x, player.z) + 1.62 + bob, player.z];
  }
  function fwd3() {
    const cp = Math.cos(player.pitch);
    return [Math.sin(player.yaw) * cp, Math.sin(player.pitch), Math.cos(player.yaw) * cp];
  }
  function right3() { return [-Math.cos(player.yaw), 0, Math.sin(player.yaw)]; }
  function up3() {
    const f = fwd3(), r = right3();
    return [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  }

  /* ==================== РЫБАЛКА: ЛОГИКА ==================== */
  function curRod() { return RODS[clamp(save.rod, 1, 100) - 1]; }
  function curBait() { return BAITS.find(b => b.id === save.baitId) || BAITS[1]; }
  function baitCount() { return save.baits[save.baitId] || 0; }
  function depthAt(x, z) { return Math.hypot(x, z) < GROUND.DEEP_R; }
  function lineBonusKg() { return save.lineLvl * 4; }
  function spawnParticles(x, y, z, hex, count, speed, up) {
    const clean = String(hex || '#FFFFFF').replace('#', '');
    const num = parseInt(clean, 16) || 0xFFFFFF;
    const r = ((num >> 16) & 255) / 255, g = ((num >> 8) & 255) / 255, b = (num & 255) / 255;
    for (let i = 0; i < count; i++) {
      if (particles.length > 240) particles.shift();
      particles.push({
        x: x + (Math.random() - 0.5) * 0.4, y: y + Math.random() * 0.2, z: z + (Math.random() - 0.5) * 0.4,
        vx: (Math.random() - 0.5) * speed, vy: (1 + Math.random() * 2) * (up || 1), vz: (Math.random() - 0.5) * speed,
        r, g, b, size: 14 + Math.random() * 14, life: 0.4 + Math.random() * 0.4
      });
    }
  }
  function splash(x, z, big) {
    spawnParticles(x, GROUND.WATER_Y + 0.15, z, '#BAE6FD', big ? 26 : 12, big ? 3.4 : 2, big ? 1.6 : 1);
    ripples.push({ x, z, t: 0, max: big ? 1.4 : 0.9 });
  }
  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vy -= 6.5 * dt;
      if (p.y < GROUND.WATER_Y + 0.03) { p.y = GROUND.WATER_Y + 0.03; p.vy *= -0.25; }
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].t += dt;
      if (ripples[i].t > ripples[i].max) ripples.splice(i, 1);
    }
  }
  function toast(text) { if (hostApi && hostApi.showToast) hostApi.showToast(text, 'gold'); }
  function addCoins(n) { save.coins += n; persist(); updateHudTick(true); }

  function startCharge() {
    if (mode !== 'idle') return;
    if (baitCount() <= 0) { toast('Нет наживки! Купи в магазине 🎣'); sfx('playClick'); return; }
    mode = 'charging';
    castPower = 0;
  }
  function releaseCast() {
    if (mode !== 'charging') return;
    mode = 'casting';
    castT = 0;
    const rod = curRod();
    const eye = eyePos();
    const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
    const dist = 6 + castPower * (rod.cast - 6);
    let tx = (inBoat ? boat.x : player.x) + fx * dist;
    let tz = (inBoat ? boat.z : player.z) + fz * dist;
    const rr = Math.hypot(tx, tz);
    if (rr > 97) { tx *= 97 / rr; tz *= 97 / rr; }
    bobber.fromX = eye[0] + fx * 1.2; bobber.fromY = eye[1] + 0.3; bobber.fromZ = eye[2] + fz * 1.2;
    bobber.toX = tx; bobber.toZ = tz;
    bobber.dist = Math.hypot(tx - (inBoat ? boat.x : player.x), tz - (inBoat ? boat.z : player.z));
    // Наживка спишется позже — только если поплавок ляжет в воду (промах на берег её не тратит)
  }
  function scheduleBite() {
    const bait = baitUsed || curBait();
    waitT = 0;
    biteIn = rand(2.2, 6.5) * bait.waitMul * (1 - save.hookLvl * 0.035);
    biteWindow = 0;
  }
  function pickSpecies() {
    const rod = curRod();
    const bait = baitUsed || curBait();
    const deep = depthAt(bobber.x, bobber.z);
    const w = [46, 34, 16, 4];
    if (deep) { w[0] *= 0.55; w[2] *= 1.7; w[3] *= 2.4; }
    w[2] *= (1 + bait.luck * 0.9); w[3] *= (1 + bait.luck * 1.6);
    w[3] *= (0.35 + rod.id / 100 * 0.9 + (BOATS[save.boatTier] ? BOATS[save.boatTier].deepBonus : 0));
    w[1] *= (1 + bait.luck * 0.3);
    let tot = w[0] + w[1] + w[2] + w[3], roll = Math.random() * tot, cls = 0;
    for (let i = 0; i < 4; i++) { roll -= w[i]; if (roll <= 0) { cls = i; break; } }
    const pool = pools[cls][deep ? 'deep' : 'shore'];
    const sp = pool[Math.floor(Math.random() * pool.length)] || SPECIES[Math.floor(Math.random() * 3000)];
    const weight = sp.wMin + (sp.wMax - sp.wMin) * Math.pow(Math.random(), 1.35);
    return { sp, weight };
  }
  function strike() {
    if (mode !== 'waiting') return;
    if (biteWindow > 0) {
      const { sp, weight } = pickSpecies();
      startFight(sp, weight);
    } else {
      // ранняя подсечка — спугнули
      splash(bobber.x, bobber.z, false);
      mode = 'idle';
      toast('Рано! Поплавок ещё не ушёл под воду 🐟');
      sfx('playClick');
    }
  }
  function startFight(sp, weight) {
    mode = 'fight';
    const rod = curRod();
    const capacity = rod.powerKg + lineBonusKg();
    fight = {
      sp, weight,
      dist: bobber.dist,
      tension: 0.25,
      phase: 'surge', phaseT: rand(1.4, 2.6),
      angle: Math.atan2(bobber.x - (inBoat ? boat.x : player.x), bobber.z - (inBoat ? boat.z : player.z)),
      fishPower: clamp(weight / Math.max(1, capacity), 0.15, 4),
      thrash: 0
    };
    splash(bobber.x, bobber.z, true);
    sfx('playRing');
    showBanner('КЛЮНУЛО!', sp.name + ' — тяни аккуратно, следи за леской!', 2000);
  }
  function endFight(win, reason) {
    const wasMega = fight && fight.sp.cls === 3;
    if (win) {
      mode = 'caught';
      catchT = 0;
      splash(bobber.x, bobber.z, true);
    } else {
      mode = 'idle';
      toast(reason);
      sfx('playEggShake');
    }
    if (!win) fight = null;
    void wasMega;
  }
  function finishCatch() {
    const f = fight;
    if (!f) { mode = 'idle'; return; }
    const sp = f.sp, weight = f.weight;
    const price = Math.max(5, Math.round(weight * sp.priceKg * (1 + sp.rarity * 0.15)));
    const isNew = !save.discovered.includes(sp.idx);
    if (isNew) save.discovered.push(sp.idx);
    const prevBest = save.speciesBest[sp.idx] || 0;
    if (weight > prevBest) save.speciesBest[sp.idx] = Math.round(weight * 100) / 100;
    save.caught++;
    if (weight > save.biggest) { save.biggest = Math.round(weight * 100) / 100; save.biggestName = sp.name; }
    addCoins(price);
    persist();
    sfx(sp.cls === 3 ? 'playHatch' : 'playCoin');
    const card = $('fishCatchCard');
    if (card) {
      const nm = $('fishCatchName'); if (nm) nm.textContent = sp.name;
      const meta = $('fishCatchMeta');
      if (meta) meta.textContent = `${weight.toFixed(2)} кг • ${(Math.cbrt(weight) * sp.lenK).toFixed(0)} см • ${'★'.repeat(sp.rarity)}${'☆'.repeat(5 - sp.rarity)}`;
      const pr = $('fishCatchPrice'); if (pr) pr.textContent = '+' + fmt$(price);
      const nw = $('fishCatchNew'); if (nw) nw.classList.toggle('hidden', !isNew);
      card.classList.remove('hidden');
      card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
    }
    toast(isNew ? `Новый вид в коллекции: ${sp.name}! (${save.discovered.length}/3000)` : `Поймано: ${sp.name} — ${weight.toFixed(2)} кг`);
    fight.caughtPrice = price;
    mode = 'caught';
    setTimeout(() => {
      const c = $('fishCatchCard');
      if (c) c.classList.add('hidden');
      if (mode === 'caught') { mode = 'idle'; fight = null; }
    }, 3200);
  }

  /* ==================== ВВОД ==================== */
  function bindHold(el, set) {
    if (!el) return;
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} set(true); el.classList.add('pressed'); });
    const up = () => { set(false); el.classList.remove('pressed'); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
  }
  function tryBoatAction() {
    if (mode === 'fight' || mode === 'charging' || mode === 'casting' || mode === 'waiting') { toast('Сначала закончи рыбалку!'); return; }
    if (!inBoat) {
      if (Math.hypot(player.x - boat.x, player.z - boat.z) < 3.4) {
        inBoat = true;
        mode = 'idle';
        toast('Ты в лодке! WASD — грести, F — вернуться на причал 🚣');
        sfx('playMount');
      }
    } else {
      const nearDock = Math.abs(boat.x) < 3.6 && boat.z > 50;
      if (nearDock) {
        inBoat = false;
        player.x = clamp(boat.x * 0.3, -1.5, 1.5); player.z = 62;
        player.yaw = Math.PI;
        mode = 'idle';
        toast('Ты на причале 🎣');
        sfx('playClick');
      } else {
        toast('Подплыви ближе к причалу (деревянный настил с юга)');
      }
    }
  }
  function setupInputs() {
    bindHold($('btnFishCast'), v => { touch.cast = v; });
    const actBtn = $('btnFishAction');
    if (actBtn) actBtn.addEventListener('pointerdown', e => { e.preventDefault(); if (active) tryBoatAction(); });
    const baitBtn = $('btnFishBait');
    if (baitBtn) baitBtn.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (!active || mode === 'fight') return;
      const owned = BAITS.filter(b => (save.baits[b.id] || 0) > 0);
      if (!owned.length) { toast('Нет наживки — загляни в магазин!'); return; }
      let ix = owned.findIndex(b => b.id === save.baitId);
      ix = (ix + 1) % owned.length;
      save.baitId = owned[ix].id;
      persist(); updateHudTick(true);
      sfx('playClick');
    });
    const shopBtn = $('btnFishShop');
    if (shopBtn) shopBtn.addEventListener('click', () => { sfx('playClick'); openShop(); });
    const collBtn = $('btnFishColl');
    if (collBtn) collBtn.addEventListener('click', () => { sfx('playClick'); openCollection(); });
    const backBtn = $('btnFishBack');
    if (backBtn) backBtn.addEventListener('click', () => { sfx('playClick'); if (hostApi) hostApi.returnToHub(); });

    // Джойстик движения (плавающая база)
    const zone = $('fishJoyZone'), base = $('fishJoyBase'), knob = $('fishJoyKnob');
    if (zone && base && knob) {
      const setKnob = () => { knob.style.transform = `translate(calc(-50% + ${joy.dx * 44}px), calc(-50% + ${joy.dy * 44}px))`; };
      zone.addEventListener('pointerdown', e => {
        if (!active || joy.id !== null) return;
        joy.id = e.pointerId; joy.x0 = e.clientX; joy.y0 = e.clientY; joy.dx = 0; joy.dy = 0;
        base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px';
        base.classList.add('show'); setKnob();
        try { zone.setPointerCapture(e.pointerId); } catch (_) {}
      });
      zone.addEventListener('pointermove', e => {
        if (e.pointerId !== joy.id) return;
        let dx = (e.clientX - joy.x0) / 52, dy = (e.clientY - joy.y0) / 52;
        const l = Math.hypot(dx, dy);
        if (l > 1) { dx /= l; dy /= l; }
        joy.dx = dx; joy.dy = dy; setKnob();
      });
      const endJoy = e => {
        if (e.pointerId !== joy.id) return;
        joy.id = null; joy.dx = 0; joy.dy = 0;
        base.classList.remove('show'); setKnob();
      };
      zone.addEventListener('pointerup', endJoy);
      zone.addEventListener('pointercancel', endJoy);
    }

    // Камера: перетаскивание; зажатая ЛКМ — зарядка/подмотка
    const layer = $('fishTouchLayer');
    if (layer) {
      layer.addEventListener('pointerdown', e => {
        if (!active) return;
        drag.id = e.pointerId; drag.lx = e.clientX; drag.ly = e.clientY;
        drag.mouse = e.pointerType === 'mouse' && e.button === 0;
        drag.downT = timeNow; drag.moved = 0;
        if (drag.mouse) castHeld = true;
      });
      window.addEventListener('pointermove', e => {
        if (!active || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
        drag.lx = e.clientX; drag.ly = e.clientY;
        drag.moved += Math.abs(dx) + Math.abs(dy);
        player.yaw -= dx * 0.0042;
        player.pitch = clamp(player.pitch - dy * 0.0038, -0.5, 1.15);
      });
      const endDrag = e => {
        if (e.pointerId !== drag.id) return;
        drag.id = null;
        if (drag.mouse) castHeld = false;
      };
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);
    }

    // Модалки магазина/коллекции: делегирование кликов
    document.addEventListener('click', e => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t.id === 'btnFishShopClose') { closeModal('fishShopModal'); return; }
      if (t.id === 'btnFishCollClose') { closeModal('fishCollModal'); return; }
      const tab = t.closest && t.closest('[data-fishtab]');
      if (tab) { shopTab = tab.dataset.fishtab; renderShop(); return; }
      const buy = t.closest && t.closest('[data-buy]');
      if (buy) { handleShopBuy(buy.dataset.buy, buy.dataset.arg); }
    });

    window.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (!active) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'Space') { castHeld = true; if (Audio && Audio.unlock) Audio.unlock(); }
      if ((e.code === 'KeyF' || e.code === 'KeyE') && !e.repeat) tryBoatAction();
      if (e.code === 'KeyB' && !e.repeat) openShop();
      if (e.code === 'KeyC' && !e.repeat) openCollection();
      if (e.code === 'Digit1' && !e.repeat) cycleBait();
    });
    window.addEventListener('keyup', e => {
      keys[e.code] = false;
      if (e.code === 'Space') castHeld = false;
    });
  }
  function cycleBait() {
    const owned = BAITS.filter(b => (save.baits[b.id] || 0) > 0);
    if (!owned.length) { toast('Нет наживки!'); return; }
    let ix = owned.findIndex(b => b.id === save.baitId);
    save.baitId = owned[(ix + 1) % owned.length].id;
    persist(); updateHudTick(true);
  }
  function closeModal(id) {
    const m = $(id);
    if (m) m.classList.add('hidden');
    sfx('playClick');
  }
  function openShop() {
    if (mode === 'fight') { toast('Сначала закончи вываживание! 🎣'); return; }
    const m = $('fishShopModal');
    if (!m) return;
    m.classList.remove('hidden');
    renderShop();
  }
  function openCollection() {
    if (mode === 'fight') { toast('Сначала закончи вываживание! 🎣'); return; }
    const m = $('fishCollModal');
    if (!m) return;
    m.classList.remove('hidden');
    renderCollection();
  }
  function handleShopBuy(kind, arg) {
    if (kind === 'rod') {
      const id = parseInt(arg, 10);
      const rod = RODS[id - 1];
      if (!rod) return;
      if (save.rods.includes(id)) {
        save.rod = id;
        toast('Надета: ' + rod.name);
      } else {
        if (save.coins < rod.price) { toast(`Не хватает монет! Нужно ${fmt$(rod.price)}`); return; }
        save.coins -= rod.price;
        save.rods.push(id);
        save.rod = id;
        rodMeshCache[id] = rodMeshCache[id]; // меш построится при следующем показе
        toast('Куплена удочка: ' + rod.name + ' 🎣');
        sfx('playRing');
      }
      persist(); renderShop(); updateHudTick(true);
    } else if (kind === 'bait1' || kind === 'bait10') {
      const bait = BAITS.find(b => b.id === arg);
      if (!bait) return;
      const n = kind === 'bait10' ? 10 : 1;
      const cost = bait.price * n;
      if (save.coins < cost) { toast(`Не хватает монет! Нужно ${fmt$(cost)}`); return; }
      save.coins -= cost;
      save.baits[bait.id] = (save.baits[bait.id] || 0) + n;
      if (baitCount() <= 0 || save.baitId === bait.id) save.baitId = bait.id;
      persist(); renderShop(); updateHudTick(true);
      sfx('playCoin');
    } else if (kind === 'line') {
      const cost = Math.round(200 * Math.pow(1.6, save.lineLvl));
      if (save.lineLvl >= 10) return;
      if (save.coins < cost) { toast(`Не хватает монет! Нужно ${fmt$(cost)}`); return; }
      save.coins -= cost; save.lineLvl++;
      persist(); renderShop(); updateHudTick(true);
      toast('Леска усилена до уровня ' + save.lineLvl + ' 💪');
      sfx('playRing');
    } else if (kind === 'hook') {
      const cost = Math.round(150 * Math.pow(1.6, save.hookLvl));
      if (save.hookLvl >= 10) return;
      if (save.coins < cost) { toast(`Не хватает монет! Нужно ${fmt$(cost)}`); return; }
      save.coins -= cost; save.hookLvl++;
      persist(); renderShop(); updateHudTick(true);
      toast('Крючки улучшены до уровня ' + save.hookLvl + ' 🪝');
      sfx('playRing');
    } else if (kind === 'boat') {
      const tier = parseInt(arg, 10);
      const b = BOATS[tier];
      if (!b || tier !== save.boatsOwned) return;
      if (save.coins < b.price) { toast(`Не хватает монет! Нужно ${fmt$(b.price)}`); return; }
      save.coins -= b.price;
      save.boatsOwned++;
      save.boatTier = tier;
      persist(); renderShop(); updateHudTick(true);
      toast('Новая лодка: ' + b.name + ' 🚤');
      sfx('playRing');
    } else if (kind === 'boatselect') {
      const tier = parseInt(arg, 10);
      if (tier < save.boatsOwned) { save.boatTier = tier; persist(); renderShop(); updateHudTick(true); toast('Выбрана лодка: ' + BOATS[tier].name); }
    }
  }
  function renderShop() {
    const list = $('fishShopList');
    const tabsEl = $('fishShopTabs');
    const coinsEl = $('fishShopCoins');
    if (!list) return;
    if (coinsEl) coinsEl.textContent = fmt$(save.coins);
    if (tabsEl) {
      tabsEl.innerHTML = [
        ['rods', 'Удочки'], ['baits', 'Наживки'], ['tackle', 'Снасти'], ['boats', 'Лодки']
      ].map(([id, label]) => `<button class="fish-shop-tab ${shopTab === id ? 'active' : ''}" data-fishtab="${id}">${label}</button>`).join('');
    }
    if (shopTab === 'rods') {
      list.innerHTML = RODS.map(r => {
        const owned = save.rods.includes(r.id);
        const equipped = save.rod === r.id;
        return `<div class="fish-shop-row ${equipped ? 'equipped' : ''}">
          <span class="fish-rod-chip" style="background:${r.color}"></span>
          <div class="fish-shop-info"><strong>${r.name}</strong><small>Мощность: до ${r.powerKg} кг • Дальность: ${r.cast} м</small></div>
          ${equipped ? '<span class="fish-owned-tag">Надето</span>' : owned
            ? `<button class="fish-buy-btn" data-buy="rod" data-arg="${r.id}">Надеть</button>`
            : `<button class="fish-buy-btn" data-buy="rod" data-arg="${r.id}" ${save.coins < r.price ? 'disabled' : ''}>${fmt$(r.price)}</button>`}
        </div>`;
      }).join('');
    } else if (shopTab === 'baits') {
      list.innerHTML = BAITS.map(b => {
        const cnt = save.baits[b.id] || 0;
        const activeB = save.baitId === b.id;
        return `<div class="fish-shop-row ${activeB ? 'equipped' : ''}">
          <div class="fish-shop-info"><strong>${b.name} ${activeB ? '• на крючке' : ''}</strong><small>${b.desc} • шанс крупной рыбы +${Math.round(b.luck * 100)}%</small></div>
          <span class="fish-bait-count">×${cnt}</span>
          <button class="fish-buy-btn small" data-buy="bait1" data-arg="${b.id}">+1 • ${fmt$(b.price)}</button>
          <button class="fish-buy-btn small" data-buy="bait10" data-arg="${b.id}" ${save.coins < b.price * 10 ? 'disabled' : ''}>+10 • ${fmt$(b.price * 10)}</button>
        </div>`;
      }).join('');
    } else if (shopTab === 'tackle') {
      const lineCost = save.lineLvl >= 10 ? 0 : Math.round(200 * Math.pow(1.6, save.lineLvl));
      const hookCost = save.hookLvl >= 10 ? 0 : Math.round(150 * Math.pow(1.6, save.hookLvl));
      list.innerHTML = `
        <div class="fish-shop-row">
          <div class="fish-shop-info"><strong>Леска • уровень ${save.lineLvl}/10</strong><small>Прочность +22% за уровень — рыба реже рвёт леску</small></div>
          ${save.lineLvl >= 10 ? '<span class="fish-owned-tag">МАКС</span>' : `<button class="fish-buy-btn" data-buy="line" ${save.coins < lineCost ? 'disabled' : ''}>${fmt$(lineCost)}</button>`}
        </div>
        <div class="fish-shop-row">
          <div class="fish-shop-info"><strong>Крючки • уровень ${save.hookLvl}/10</strong><small>Окно подсечки +0.05 сек и поклёвка быстрее за уровень</small></div>
          ${save.hookLvl >= 10 ? '<span class="fish-owned-tag">МАКС</span>' : `<button class="fish-buy-btn" data-buy="hook" ${save.coins < hookCost ? 'disabled' : ''}>${fmt$(hookCost)}</button>`}
        </div>
        <div class="fish-shop-hint">Снасти помогают тянуть крупных рыб: для мега-монстров понадобятся удочка 80+ уровня и усиленная леска.</div>`;
    } else {
      list.innerHTML = BOATS.map((b, i) => {
        const owned = i < save.boatsOwned;
        const selected = save.boatTier === i;
        const next = i === save.boatsOwned;
        return `<div class="fish-shop-row ${selected ? 'equipped' : ''}">
          <div class="fish-shop-info"><strong>${b.name} ${selected ? '• выбрана' : ''}</strong><small>Скорость: ${b.speed} м/с • глубокая вода: +${Math.round(b.deepBonus * 100)}% к крупной рыбе</small></div>
          ${selected ? '<span class="fish-owned-tag">На воде</span>'
            : owned ? `<button class="fish-buy-btn" data-buy="boatselect" data-arg="${i}">Выбрать</button>`
            : next ? `<button class="fish-buy-btn" data-buy="boat" data-arg="${i}" ${save.coins < b.price ? 'disabled' : ''}>${fmt$(b.price)}</button>`
            : '<span class="fish-owned-tag dim">Сначала предыдущая</span>'}
        </div>`;
      }).join('');
    }
  }
  function renderCollection() {
    const list = $('fishCollList');
    const stats = $('fishCollStats');
    if (!list) return;
    if (stats) stats.textContent = `Поймано всего: ${save.caught} • Видов открыто: ${save.discovered.length}/3000 • Рекорд: ${save.biggest > 0 ? save.biggest.toFixed(2) + ' кг — ' + save.biggestName : '—'}`;
    const idxs = Object.keys(save.speciesBest).map(Number).sort((a, b) => a - b);
    if (!idxs.length) {
      list.innerHTML = '<div class="fish-shop-hint">Пока пусто — забрось удочку с причала и поймай первую рыбу!</div>';
      return;
    }
    list.innerHTML = idxs.map(i => {
      const sp = SPECIES[i];
      if (!sp) return '';
      const best = save.speciesBest[i];
      return `<div class="fish-coll-row">
        <span class="fish-coll-dot" style="background:${hslHex(sp.hue, 60, 50)}"></span>
        <div class="fish-shop-info"><strong>${sp.name}</strong><small>${'★'.repeat(sp.rarity)}${'☆'.repeat(5 - sp.rarity)} • ${['Мелкая', 'Средняя', 'Крупная', 'МЕГА'][sp.cls]}</small></div>
        <b>${best.toFixed(2)} кг</b>
      </div>`;
    }).join('');
  }

  /* ==================== HUD ==================== */
  let bannerTimer = null;
  function showBanner(title, sub, dur) {
    const b = $('fishBanner');
    if (!b) return;
    const t = $('fishBannerTitle'); if (t) t.textContent = title;
    const s = $('fishBannerSub'); if (s) s.textContent = sub || '';
    b.classList.remove('hidden');
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { b.classList.add('hidden'); b.classList.remove('show'); }, dur || 2200);
  }
  function updateHudTick(force) {
    const coinsEl = $('fishCoins'); if (coinsEl) coinsEl.textContent = fmt$(save.coins);
    const rodEl = $('fishRodBadge'); if (rodEl) rodEl.textContent = curRod().name;
    const collEl = $('fishCollCount'); if (collEl) collEl.textContent = `${save.discovered.length}/3000`;
    const baitBtn = $('btnFishBait');
    if (baitBtn) {
      const lbl = $('fishBaitLabel');
      if (lbl) lbl.textContent = `${curBait().name} ×${baitCount()}`;
    }
    const prompt = $('fishPrompt');
    if (prompt) {
      let txt = '';
      if (!inBoat && mode === 'idle' && Math.hypot(player.x - boat.x, player.z - boat.z) < 3.4) txt = 'F — сесть в лодку 🚣';
      else if (inBoat && mode === 'idle') txt = (Math.abs(boat.x) < 3.6 && boat.z > 50) ? 'F — выйти на причал' : 'Плыви к причалу (юг) и нажми F';
      else if (mode === 'waiting') txt = biteWindow > 0 ? 'ПОДСЕКАЙ! Нажми ЗАБРОСИТЬ / Пробел!' : 'Жди поклёвки… поплавок шевельнётся';
      else if (mode === 'fight' && fight) txt = fight.phase === 'surge' ? 'Рыба рвётся! Отпусти кнопку, дай ей уйти' : 'Тяни! Держи кнопку ЗАБРОСИТЬ';
      prompt.textContent = txt;
      prompt.classList.toggle('hidden', !txt);
    }
    const castBtn = $('btnFishCast');
    if (castBtn) {
      const lbl = $('fishCastLabel');
      if (lbl) {
        lbl.textContent = mode === 'fight' ? 'ТЯНИ' : mode === 'waiting' ? (biteWindow > 0 ? 'ПОДСЕКАЙ!' : 'Ждём…') : mode === 'caught' ? '…' : 'ЗАБРОСИТЬ';
      }
      castBtn.classList.toggle('bite-flash', mode === 'waiting' && biteWindow > 0);
    }
    const powerWrap = $('fishPowerWrap');
    if (powerWrap) {
      powerWrap.classList.toggle('hidden', mode !== 'charging');
      if (mode === 'charging') { const f = $('fishPowerFill'); if (f) f.style.width = (castPower * 100) + '%'; }
    }
    const tenWrap = $('fishTensionWrap');
    if (tenWrap) {
      tenWrap.classList.toggle('hidden', mode !== 'fight');
      if (mode === 'fight' && fight) {
        const f = $('fishTensionFill');
        if (f) {
          f.style.width = (clamp(fight.tension, 0, 1) * 100) + '%';
          f.style.background = fight.tension > 0.75 ? '#EF4444' : fight.tension > 0.45 ? '#F59E0B' : '#22C55E';
        }
        const info = $('fishFightInfo');
        if (info) info.textContent = `${fight.dist.toFixed(1)} м • ${fight.sp.name}`;
      }
    }
    void force;
  }

  /* ==================== ОБНОВЛЕНИЕ ==================== */
  function update(dt) {
    dayT = (dayT + dt / 420) % 1;
    atmoTimer -= dt;

    // --- Ввод заброса/подмотки ---
    const held = castHeld || touch.cast || !!keys.Space;
    const heldEdge = held && !prevCastHeld;
    const releasedEdge = !held && prevCastHeld;
    prevCastHeld = held;

    // --- Движение ---
    let mf = 0, mr = 0;
    if (keys.KeyW || keys.ArrowUp) mf += 1;
    if (keys.KeyS || keys.ArrowDown) mf -= 1;
    if (keys.KeyA || keys.ArrowLeft) mr -= 1;
    if (keys.KeyD || keys.ArrowRight) mr += 1;
    mf += -joy.dy; mr += joy.dx;
    const ml = Math.hypot(mf, mr);
    if (ml > 1) { mf /= ml; mr /= ml; }
    const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
    const rx = -fz, rz = fx;
    const canMove = mode === 'idle' || mode === 'charging' || mode === 'waiting';
    if (inBoat) {
      const b = BOATS[save.boatTier];
      const spd = b ? b.speed : 2.2;
      const tvx = (fx * mf + rx * mr) * spd * (canMove ? 1 : 0.4);
      const tvz = (fz * mf + rz * mr) * spd * (canMove ? 1 : 0.4);
      boat.vx += (tvx - boat.vx) * Math.min(1, dt * 2.2);
      boat.vz += (tvz - boat.vz) * Math.min(1, dt * 2.2);
      boat.x += boat.vx * dt; boat.z += boat.vz * dt;
      const rr = Math.hypot(boat.x, boat.z);
      if (rr > 93) { boat.x *= 93 / rr; boat.z *= 93 / rr; }
      const bsp = Math.hypot(boat.vx, boat.vz);
      if (bsp > 0.4) boat.yaw = Math.atan2(boat.vx, boat.vz);
      player.x = boat.x; player.z = boat.z;
      player.phase += bsp * dt * 1.2;
      player.walkBlend = lerp(player.walkBlend, clamp(bsp / 3, 0, 1), Math.min(1, dt * 6));
    } else if (canMove) {
      const spd = 4.4;
      const tvx = (fx * mf + rx * mr) * spd;
      const tvz = (fz * mf + rz * mr) * spd;
      player.vx += (tvx - player.vx) * Math.min(1, dt * 9);
      player.vz += (tvz - player.vz) * Math.min(1, dt * 9);
      const nx = player.x + player.vx * dt;
      if (walkable(nx, player.z)) player.x = nx;
      const nz = player.z + player.vz * dt;
      if (walkable(player.x, nz)) player.z = nz;
      const t = { x: player.x, z: player.z };
      collideCircle(t, 0.42);
      player.x = t.x; player.z = t.z;
      const rr = Math.hypot(player.x, player.z);
      if (rr > 178) { player.x *= 178 / rr; player.z *= 178 / rr; }
      const psp = Math.hypot(player.vx, player.vz);
      if (psp > 0.5 && ml > 0.1) player.phase += psp * dt * 1.7;
      player.walkBlend = lerp(player.walkBlend, clamp(psp / 4, 0, 1), Math.min(1, dt * 8));
    }

    // --- Рыбалка по состояниям ---
    if (mode === 'idle') {
      if (heldEdge) startCharge();
    } else if (mode === 'charging') {
      castPower = 0.5 + 0.5 * Math.sin(timeNow * 3.4 - Math.PI / 2); // 0..1 туда-сюда
      if (releasedEdge) releaseCast();
    } else if (mode === 'casting') {
      castT += dt;
      const k = clamp(castT / castDur, 0, 1);
      bobber.x = lerp(bobber.fromX, bobber.toX, k);
      bobber.z = lerp(bobber.fromZ, bobber.toZ, k);
      bobber.y = lerp(bobber.fromY, GROUND.WATER_Y, k) + Math.sin(k * Math.PI) * (1.5 + bobber.dist * 0.05);
      if (k >= 1) {
        bobber.y = GROUND.WATER_Y;
        const onWater = Math.hypot(bobber.x, bobber.z) < WATER_R_SAFE();
        if (onWater) {
          baitUsed = curBait();
          save.baits[save.baitId] = Math.max(0, baitCount() - 1);
          persist(); updateHudTick(true);
          splash(bobber.x, bobber.z, false);
          mode = 'waiting';
          scheduleBite();
        } else {
          spawnParticles(bobber.x, GROUND.LAND_Y + 0.15, bobber.z, '#A16207', 8, 1.6, 1);
          mode = 'idle';
          toast('Забросил на берег! Целься в воду 🎯');
        }
      }
    } else if (mode === 'waiting') {
      waitT += dt;
      bobber.y = GROUND.WATER_Y + Math.sin(timeNow * 2.2) * 0.04;
      if (biteWindow > 0) {
        biteWindow -= dt;
        bobber.y -= 0.16; // поплавок уходит под воду
        if (Math.random() < dt * 8) spawnParticles(bobber.x, GROUND.WATER_Y + 0.1, bobber.z, '#BAE6FD', 2, 1.4, 1);
        if (biteWindow <= 0) {
          toast('Рыба сорвалась с крючка…');
          mode = 'idle';
          splash(bobber.x, bobber.z, false);
        }
      } else if (waitT >= biteIn) {
        biteWindow = Math.max(0.5, 1.25 - (baitUsed ? baitUsed.luck : 0) * 0.25 + save.hookLvl * 0.06);
        splash(bobber.x, bobber.z, true);
        sfx('playRing');
      }
      if (heldEdge && biteWindow > 0) strike();
      else if (heldEdge && biteWindow <= 0 && waitT > 0.35) strike();
    } else if (mode === 'fight' && fight) {
      const f = fight;
      const rod = curRod();
      const capacity = rod.powerKg + lineBonusKg();
      const ratio = clamp(f.weight / Math.max(1, capacity), 0.1, 4);
      f.phaseT -= dt;
      if (f.phaseT <= 0) {
        f.phase = f.phase === 'surge' ? 'calm' : 'surge';
        f.phaseT = f.phase === 'surge' ? rand(1.2, 2.2) : rand(1.8, 3.2) * clamp(1.6 - ratio * 0.25, 0.5, 1.4);
        if (ratio > 1.6) f.phaseT *= 0.7;
      }
      const surge = f.phase === 'surge';
      const lineK = 1 / (1 + save.lineLvl * 0.22);
      if (held) {
        f.tension += dt * (surge ? 0.5 : 0.10) * (0.45 + ratio * 0.55) * lineK;
        f.dist -= dt * (surge ? 0.7 : 3.2) * clamp(1.6 - ratio * 0.3, 0.35, 1.5);
      } else {
        f.tension += dt * (surge ? 0.10 : -0.30) * lineK;
        f.dist += dt * (surge ? 1.6 : -0.4) * clamp(ratio, 0.3, 2.2);
      }
      // Рыба уходит вбок — следи камерой за поплавком
      const px = inBoat ? boat.x : player.x, pz = inBoat ? boat.z : player.z;
      // Натяжение растёт, если взгляд/удочка не направлены на рыбу
      let ad = Math.abs((((f.angle - player.yaw) % TAU) + TAU * 1.5) % TAU - Math.PI);
      f.tension += dt * Math.max(0, ad - 0.6) * 0.35 * lineK;
      f.angle += Math.sin(timeNow * 0.5 + f.weight) * dt * 0.06 * (surge ? 2 : 1);
      f.dist = clamp(f.dist, 0.8, (bobber.dist || 30) * 1.35);
      f.tension = clamp(f.tension, 0, 1.2);
      f.thrash = surge ? 1 : 0.35;
      bobber.x = px + Math.sin(f.angle) * f.dist;
      bobber.z = pz + Math.cos(f.angle) * f.dist;
      const brr = Math.hypot(bobber.x, bobber.z);
      if (brr > 97) { bobber.x *= 97 / brr; bobber.z *= 97 / brr; }
      bobber.y = GROUND.WATER_Y + Math.sin(timeNow * 3) * 0.05;
      if (surge && Math.random() < dt * 10) splash(bobber.x, bobber.z, false);
      if (f.tension >= 1) {
        const hint = ratio > 1.4 ? 'Нужна мощнее удочка и леска!' : 'Леска лопнула! Отпускай кнопку во время рывков';
        endFight(false, '💥 ' + hint);
      } else if (f.dist <= 1.25) {
        finishCatch();
      }
    } else if (mode === 'caught') {
      catchT += dt;
      if (catchT > 0.9 && fight && !fight.finished) { fight.finished = true; }
    }
    updateParticles(dt);

    hudTimer -= dt;
    if (hudTimer <= 0) { hudTimer = 0.12; updateHudTick(false); }
  }
  function WATER_R_SAFE() { return GROUND.WATER_R - 2; }

  /* ==================== РЕНДЕР ==================== */
  function rodTransform(timeSec) {
    const eye = eyePos();
    const f = fwd3(), r = right3(), u = up3();
    let bend = 0.1;
    if (mode === 'fight' && fight) bend = 0.35 + fight.tension * 0.85 + (fight.phase === 'surge' ? 0.3 : 0);
    else if (mode === 'charging') bend = -0.25 - castPower * 0.4;
    else if (mode === 'casting') {
      const k = clamp(castT / castDur, 0, 1);
      bend = lerp(-0.75, 0.55, Math.min(1, k * 1.6));
    } else if (mode === 'waiting') bend = 0.18;
    else if (mode === 'caught') bend = 0.55;
    const sway = Math.sin(timeSec * 1.7) * 0.012 + player.walkBlend * Math.sin(player.phase) * 0.02;
    const ox = eye[0] + r[0] * 0.34 + u[0] * (-0.30 + sway) + f[0] * 0.42;
    const oy = eye[1] + r[1] * 0.34 + u[1] * (-0.30 + sway) + f[1] * 0.42;
    const oz = eye[2] + r[2] * 0.34 + u[2] * (-0.30 + sway) + f[2] * 0.42;
    Mat4.fromTRS(matRoot, ox, oy, oz, -player.pitch + bend * 0.4, player.yaw, sway * 1.5, 1, 1, 1);
    // конец удилища (примерно) для лески
    const bl = bend;
    tipWorld = [
      ox + f[0] * (0.42 + 2.9 * Math.cos(bl)) + r[0] * 0.34,
      oy + f[1] * (0.42 + 2.9 * Math.cos(bl)) + Math.sin(-bl) * 2.2 + u[1] * 0.2,
      oz + f[2] * (0.42 + 2.9 * Math.cos(bl)) + r[2] * 0.34
    ];
    return bend;
  }
  function drawRod(timeSec) {
    const rod = buildRodMeshes(curRod());
    const bend = rodTransform(timeSec);
    renderer.drawMesh(rod.grip, matRoot);
    Mat4.fromTRS(matChild, 0, 0.01, 0.18, bend * 0.45, 0, 0, 1, 1, 1);
    Mat4.multiply(matPart, matRoot, matChild);
    renderer.drawMesh(rod.mid, matPart);
    Mat4.fromTRS(matChild, 0, 0.16, 1.45, bend * 0.55, 0, 0, 1, 1, 1);
    Mat4.multiply(matPart2, matPart, matChild);
    renderer.drawMesh(rod.tip, matPart2);
  }
  function drawLineTo(bobX, bobY, bobZ, sag) {
    const p0 = tipWorld;
    const p2 = [bobX, bobY + 0.14, bobZ];
    const p1 = [
      (p0[0] + p2[0]) / 2,
      (p0[1] + p2[1]) / 2 - sag,
      (p0[2] + p2[2]) / 2
    ];
    const N = 12;
    let prev = null;
    for (let i = 0; i <= N; i++) {
      const t = i / N, it = 1 - t;
      const pt = [
        it * it * p0[0] + 2 * it * t * p1[0] + t * t * p2[0],
        it * it * p0[1] + 2 * it * t * p1[1] + t * t * p2[1],
        it * it * p0[2] + 2 * it * t * p1[2] + t * t * p2[2]
      ];
      if (prev) {
        const dx = pt[0] - prev[0], dy = pt[1] - prev[1], dz = pt[2] - prev[2];
        const len = Math.hypot(dx, dy, dz) || 0.001;
        const yaw = Math.atan2(dx, dz);
        const pitch = Math.atan2(-dy, Math.hypot(dx, dz));
        Mat4.fromTRS(matTemp, (prev[0] + pt[0]) / 2, (prev[1] + pt[1]) / 2, (prev[2] + pt[2]) / 2, pitch, yaw, 0, 1, 1, len);
        renderer.drawMesh(dynMeshes.lineSeg, matTemp);
      }
      prev = pt;
    }
  }
  const matTemp = Mat4.create();
  function renderScene(timeSec) {
    if (atmoTimer <= 0) { applyAtmosphere(); atmoTimer = 0.25; }
    const eye = eyePos();
    const f = fwd3();
    const eyeArr = [eye[0], eye[1], eye[2]];
    const tgt = [eye[0] + f[0] * 10, eye[1] + f[1] * 10, eye[2] + f[2] * 10];
    renderer.beginFrame(eyeArr, tgt, timeSec);

    renderer.drawMesh(lake.staticMesh, matI);
    // Вода с лёгким покачиванием
    Mat4.fromTRS(matTemp, 0, GROUND.WATER_Y + Math.sin(timeSec * 0.8) * 0.015, 0, 0, 0, 0, 1, 1, 1);
    renderer.drawMesh(lake.waterMesh, matTemp);
    // Лодка
    const boatBobY = GROUND.WATER_Y - 0.28 + Math.sin(timeSec * 1.4) * 0.04;
    Mat4.fromTRS(matTemp, boat.x, boatBobY, boat.z, Math.sin(timeSec * 1.1) * 0.03, boat.yaw, Math.sin(timeSec * 0.9 + 1) * 0.035, 1, 1, 1);
    renderer.drawMesh(lake.boatMesh, matTemp);
    if (inBoat) {
      // компас-глубина: кольцо глубокой зоны
      Mat4.fromTRS(matTemp, 0, GROUND.WATER_Y + 0.06, 0, 0, 0, 0, GROUND.DEEP_R, 1, GROUND.DEEP_R);
      renderer.drawMesh(dynMeshes.deepDisc, matTemp);
    }

    // Поплавок и рябь
    if (mode === 'casting' || mode === 'waiting' || mode === 'fight') {
      Mat4.fromTRS(matTemp, bobber.x, bobber.y, bobber.z, 0, timeSec * 0.7, 0, 1, 1, 1);
      renderer.drawMesh(dynMeshes.bobber, matTemp);
    }
    for (const rp of ripples) {
      const k = rp.t / rp.max;
      const sc = 0.4 + k * 2.6 * rp.max;
      Mat4.fromTRS(matTemp, rp.x, GROUND.WATER_Y + 0.045, rp.z, 0, 0, 0, sc, 1, sc);
      renderer.drawMesh(dynMeshes.ripple, matTemp);
    }

    // Удочка от первого лица
    drawRod(timeSec);

    // Леска
    if (mode === 'casting' || mode === 'waiting') {
      drawLineTo(bobber.x, bobber.y, bobber.z, 0.35 + bobber.dist * 0.012);
    } else if (mode === 'fight' && fight) {
      const vib = Math.sin(timeSec * 38) * 0.03 * fight.tension;
      drawLineTo(bobber.x, bobber.y + vib, bobber.z, 0.06);
      // Рыба бьётся у поверхности
      const fpx = bobber.x, fpz = bobber.z;
      const mesh = fishMeshFor(fight.sp, fight.weight);
      const s = clamp(Math.cbrt(fight.weight) * 0.55, 0.35, 4.4);
      const thr = Math.sin(timeSec * 11) * 0.45 * fight.thrash;
      Mat4.fromTRS(matTemp, fpx, GROUND.WATER_Y - s * 0.16 + Math.abs(Math.sin(timeSec * 6)) * 0.1, fpz, thr, fight.angle, thr * 0.7, s, s, s);
      renderer.drawMesh(mesh, matTemp);
    }

    // Пойманная рыба: прыжок и показ крупным планом
    if (mode === 'caught' && fight) {
      const mesh = fishMeshFor(fight.sp, fight.weight);
      const s = clamp(Math.cbrt(fight.weight) * 0.55, 0.35, 4.4);
      const px = inBoat ? boat.x : player.x, pz = inBoat ? boat.z : player.z;
      const ey = eyeArr[1];
      let fx2, fy2, fz2, rx2, yaw2;
      if (catchT < 0.9) {
        const k = catchT / 0.9;
        fx2 = lerp(bobber.x, px + Math.sin(player.yaw) * 1.6, k);
        fz2 = lerp(bobber.z, pz + Math.cos(player.yaw) * 1.6, k);
        fy2 = lerp(GROUND.WATER_Y, ey - 0.25, k) + Math.sin(k * Math.PI) * (1.2 + s * 0.3);
        rx2 = lerp(-0.9, 0.15, k) + Math.sin(timeSec * 14) * 0.18;
        yaw2 = player.yaw + Math.PI;
      } else {
        const f3 = fwd3(), u3 = up3();
        fx2 = eyeArr[0] + f3[0] * 1.5 + u3[0] * -0.32;
        fy2 = eyeArr[1] + f3[1] * 1.5 + u3[1] * -0.32 + Math.sin(timeSec * 2) * 0.04;
        fz2 = eyeArr[2] + f3[2] * 1.5 + u3[2] * -0.32;
        rx2 = Math.sin(timeSec * 3) * 0.12;
        yaw2 = player.yaw + Math.PI + Math.sin(timeSec * 0.7) * 0.5;
      }
      const sc = clamp(1.5 / Math.max(0.4, s), 0.6, 2.2);
      Mat4.fromTRS(matTemp, fx2, fy2, fz2, rx2, yaw2, Math.sin(timeSec * 9) * 0.2, s * sc, s * sc, s * sc);
      renderer.drawMesh(mesh, matTemp);
    }

    renderer.drawParticles(particles);
    renderer.endFrame();
  }

  /* ==================== ЖИЗНЕННЫЙ ЦИКЛ ==================== */
  function init(api) {
    hostApi = api;
    renderer = api.getRenderer();
    loadSave();
    generateSpecies();
    setupInputs();
  }
  function start() {
    active = true;
    // Всегда начинаем на причале с видом на озеро (не остаёмся в лодке/воде с прошлой сессии)
    player.x = 0; player.z = 66; player.yaw = Math.PI; player.pitch = 0.02;
    player.vx = 0; player.vz = 0; player.phase = 0; player.walkBlend = 0;
    boat.x = 3.4; boat.z = 58; boat.yaw = Math.PI; boat.vx = 0; boat.vz = 0;
    inBoat = false; mode = 'idle'; fight = null; castPower = 0;
    const scr = $('fishingScreen');
    if (scr) scr.classList.remove('hidden');
    if (!lake) {
      lake = World.buildLake(renderer);
      buildDynMeshes();
    }
    applyAtmosphere();
    updateHudTick(true);
    if (!start._welcomed) {
      start._welcomed = true;
      setTimeout(() => { if (active) toast('Добро пожаловать на озеро! Зажми ПРОБЕЛ и отпусти — заброс 🎣'); }, 500);
      setTimeout(() => { if (active) showBanner('РЫБАЛКА 3D', 'У тебя 100 удочек, 3000 видов рыб, лодки и огромное озеро. Держи натяжение лески в зелёной зоне!', 3800); }, 2100);
    }
  }
  function stop() {
    active = false;
    const scr = $('fishingScreen');
    if (scr) scr.classList.add('hidden');
    const sm = $('fishShopModal'); if (sm) sm.classList.add('hidden');
    const cm = $('fishCollModal'); if (cm) cm.classList.add('hidden');
    const cc = $('fishCatchCard'); if (cc) cc.classList.add('hidden');
    mode = 'idle'; fight = null; castPower = 0;
    touch.cast = false; castHeld = false;
    joy.id = null; joy.dx = 0; joy.dy = 0;
    drag.id = null;
    for (const k in keys) keys[k] = false;
    if (bannerTimer) clearTimeout(bannerTimer);
  }
  function updateAndRender(dt, timeSec) {
    if (!active || !lake) return;
    timeNow = timeSec;
    update(dt);
    renderScene(timeSec);
  }
  function handleBack() {
    const sm = $('fishShopModal');
    if (sm && !sm.classList.contains('hidden')) { sm.classList.add('hidden'); return true; }
    const cm = $('fishCollModal');
    if (cm && !cm.classList.contains('hidden')) { cm.classList.add('hidden'); return true; }
    return false;
  }

  return { init, start, stop, updateAndRender, handleBack };
})();
