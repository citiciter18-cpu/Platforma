/* Вайс-Сити VI — GTA-style песочница: неоновый город, пешком и за рулём,
   угон машин, полиция со звёздами розыска, пешеходы, задания, Pay'n'Spray. */
window.Vice6Game = (function () {
  const { Mat4, MeshBuilder } = window.Engine3D;
  const World = window.Vice6World3D;
  const DriveWorld = window.DriveWorld3D;
  const Audio = window.GameAudio;
  const $ = id => document.getElementById(id);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pickR = arr => arr[Math.floor(Math.random() * arr.length)];
  const TAU = Math.PI * 2;
  function angDiff(a, b) { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
  function angLerp(a, b, rate, dt) { return a + clamp(angDiff(a, b), -rate * dt, rate * dt); }
  const fwdOf = yaw => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
  const rightOf = yaw => ({ x: -Math.cos(yaw), z: Math.sin(yaw) });
  const fmtMoney = n => '$ ' + Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  function sfx(name) { try { if (Audio && typeof Audio[name] === 'function') Audio[name](); } catch (e) {} }

  /* ---------------- Сохранение ---------------- */
  let save = { money: 250, jobs: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem('vice6_save_v1') || 'null');
    if (raw && typeof raw === 'object') save = Object.assign(save, raw);
  } catch (e) {}
  function persist() { try { localStorage.setItem('vice6_save_v1', JSON.stringify(save)); } catch (e) {} }

  /* ---------------- Состояние ---------------- */
  let hostApi = null, renderer = null, city = null;
  let active = false;
  let entitiesBuilt = false;
  const particles = [];
  const keys = {};
  const touch = { gas: false, brake: false, jump: false };
  const joy = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 };
  const drag = { id: null, lx: 0, ly: 0, t: -99 };

  const GROUND_Y = 0.09;
  const player = {
    x: 298, z: 24, y: GROUND_Y, vy: 0, yaw: -Math.PI / 2,
    vx: 0, vz: 0, phase: 0, walkBlend: 0, grounded: true, fallenT: 0, fallAmt: 0
  };
  let inCar = null;              // машина игрока или null
  const cars = [];
  const rigCache = {};
  const peds = [];
  const charCache = {};

  let camYaw = -Math.PI / 2, camPitch = 0.34, camShake = 0;
  let heat = 0, lastCrimeT = -99, busted = 0;
  const crimeCd = {};
  let lockT = 0, lockKind = '';
  let dayT = 0.60, atmoTimer = 0;
  let nitro = 60;
  let hudTimer = 0, radarCtx = null;
  let bannerTimer = null, promptCdToast = 0;
  let mission = { stage: 'wait', x: 0, z: 0, timer: 0, reward: 0 };
  let cashState = [];            // {x,z,active,timer}
  let crateState = [];           // {x,z,active,timer,yaw}
  let smokeTimer = 0;
  let prevJump = false;
  let timeNow = 0;
  let darkNow = 0;
  let camDistFactor = 1, camIdx = 0;
  const touchToggles = { sprint: false };
  let dynMeshes = null;
  const gulls = [], boats = [];
  let heli = null;

  /* ---------------- Матрицы ---------------- */
  const matRoot = Mat4.create(), matChild = Mat4.create(), matPart = Mat4.create(), matWorldI = Mat4.create();
  Mat4.identity(matWorldI);

  /* ---------------- Атмосфера: смена дня/ночи ---------------- */
  const DAY_KEYS = [
    { t: 0.00, skyTop: '#0A0F2E', skyGround: '#1B2547', fog: '#10162B', sun: '#8FB4FF', sunI: 0.22, exp: 0.95, sat: 1.0, fogNear: 40, fogFar: 430 },
    { t: 0.20, skyTop: '#5E7FC9', skyGround: '#FFB37A', fog: '#C99B7A', sun: '#FFC38A', sunI: 0.85, exp: 1.0, sat: 1.05, fogNear: 60, fogFar: 540 },
    { t: 0.40, skyTop: '#2E7FE8', skyGround: '#BFE3F2', fog: '#BCD9EA', sun: '#FFF3D6', sunI: 1.30, exp: 1.02, sat: 1.16, fogNear: 95, fogFar: 760 },
    { t: 0.62, skyTop: '#3E5FA8', skyGround: '#FF9E64', fog: '#E8A06A', sun: '#FFB066', sunI: 1.28, exp: 1.04, sat: 1.26, fogNear: 70, fogFar: 640 },
    { t: 0.78, skyTop: '#2B2A5E', skyGround: '#FF7E5F', fog: '#7A5A78', sun: '#FF8A5C', sunI: 0.55, exp: 1.0, sat: 1.10, fogNear: 50, fogFar: 480 },
    { t: 1.00, skyTop: '#0A0F2E', skyGround: '#1B2547', fog: '#10162B', sun: '#8FB4FF', sunI: 0.22, exp: 0.95, sat: 1.0, fogNear: 40, fogFar: 430 }
  ];
  function hexRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mixHex(a, b, t) {
    const A = hexRgb(a), B = hexRgb(b);
    const c = A.map((v, i) => Math.round(lerp(v, B[i], t)));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  }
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
      skyTop: mixHex(A.skyTop, B.skyTop, f),
      skyGround: mixHex(A.skyGround, B.skyGround, f),
      fogColor: mixHex(A.fog, B.fog, f),
      sunColor: mixHex(A.sun, B.sun, f),
      sunI: sunINow,
      fogNear: lerp(A.fogNear, B.fogNear, f),
      fogFar: lerp(A.fogFar, B.fogFar, f),
      exposure: lerp(A.exp, B.exp, f),
      saturation: lerp(A.sat, B.sat, f),
      sunDir: [Math.cos(ang) * 0.85, Math.max(0.05, Math.sin(ang)) , 0.35]
    });
  }

  /* ---------------- Персонажи ---------------- */
  function charMeshes(pal) {
    const key = pal.shirt + pal.pants + pal.skin + pal.hair;
    if (charCache[key]) return charCache[key];
    const torso = new MeshBuilder();
    torso.addBox(0, 0.82, 0, 0.54, 0.30, 0.32, pal.pants, 0.03, 0);          // таз
    torso.addBox(0, 0.97, 0, 0.58, 0.10, 0.34, '#1F2937', 0.03, 0);          // ремень
    torso.addBox(0, 1.28, 0, 0.62, 0.62, 0.34, pal.shirt, 0.04, 0);          // торс
    torso.addBox(0, 1.55, 0.10, 0.50, 0.26, 0.06, pal.shirt, 0.06, 0);       // грудь/ворот
    torso.addSphere(0, 1.78, 0, 0.21, 0.24, 0.22, 7, 9, pal.skin, 0.04, 0);  // голова
    torso.addBox(0, 1.97, -0.03, 0.45, 0.12, 0.45, pal.hair, 0.03, 0);       // волосы сверху
    torso.addBox(0, 1.82, -0.20, 0.43, 0.30, 0.08, pal.hair, 0.03, 0);       // волосы сзади
    torso.addBox(0, 1.80, 0.20, 0.40, 0.09, 0.07, '#0B0F16', 0.25, 0);       // очки
    const arm = new MeshBuilder(); // origin — плечо
    arm.addBox(0, -0.16, 0, 0.18, 0.34, 0.18, pal.shirt, 0.04, 0);
    arm.addBox(0, -0.48, 0, 0.15, 0.36, 0.15, pal.skin, 0.04, 0);
    arm.addSphere(0, -0.68, 0, 0.09, 0.10, 0.09, 5, 7, pal.skin, 0.04, 0);
    const leg = new MeshBuilder(); // origin — бедро
    leg.addBox(0, -0.36, 0, 0.21, 0.66, 0.21, pal.pants, 0.03, 0);
    leg.addBox(0, -0.80, 0.05, 0.22, 0.13, 0.36, '#1F2937', 0.03, 0);
    const meshes = { torso: torso.build(renderer), arm: arm.build(renderer), leg: leg.build(renderer) };
    charCache[key] = meshes;
    return meshes;
  }
  const PLAYER_PAL = { shirt: '#14B8A6', pants: '#1E3A5F', skin: '#E8B08A', hair: '#2B2118' };
  const PED_PALS = [
    { shirt: '#EF4444', pants: '#334155', skin: '#C68863', hair: '#111827' },
    { shirt: '#FACC15', pants: '#065F46', skin: '#F1C27D', hair: '#7C2D12' },
    { shirt: '#38BDF8', pants: '#7C2D12', skin: '#8D5524', hair: '#000000' },
    { shirt: '#EC4899', pants: '#F8FAFC', skin: '#FFDBAC', hair: '#B45309' },
    { shirt: '#22C55E', pants: '#1E293B', skin: '#E8B08A', hair: '#475569' },
    { shirt: '#F8FAFC', pants: '#DC2626', skin: '#C68863', hair: '#292524' },
    { shirt: '#8B5CF6', pants: '#312E81', skin: '#F1C27D', hair: '#111827' }
  ];
  function drawCharacter(x, y, z, yaw, phase, blend, meshes, fallAmt) {
    const swing = Math.sin(phase) * 0.85 * blend;
    const bob = Math.abs(Math.sin(phase)) * 0.07 * blend;
    Mat4.fromTRS(matRoot, x, y + bob + fallAmt * 0.22, z, fallAmt * 1.45, yaw, 0, 1, 1, 1);
    renderer.drawMesh(meshes.torso, matRoot);
    const limb = (mesh, ox, oy, rx) => {
      Mat4.fromTRS(matChild, ox, oy, 0, rx, 0, 0, 1, 1, 1);
      Mat4.multiply(matPart, matRoot, matChild);
      renderer.drawMesh(mesh, matPart);
    };
    limb(meshes.arm, -0.43, 1.52, swing);
    limb(meshes.arm, 0.43, 1.52, -swing);
    limb(meshes.leg, -0.17, 0.92, -swing);
    limb(meshes.leg, 0.17, 0.92, swing);
  }

  /* ---------------- Частицы ---------------- */
  function spawnSpark(x, y, z, hex, count, speedMul, upMul) {
    const clean = String(hex || '#FFFFFF').replace('#', '');
    const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16) || 0xFFFFFF;
    const r = ((num >> 16) & 255) / 255, g = ((num >> 8) & 255) / 255, b = (num & 255) / 255;
    const mul = speedMul || 1, up = upMul || 1;
    for (let i = 0; i < count; i++) {
      if (particles.length > 260) particles.shift();
      particles.push({
        x: x + (Math.random() - 0.5) * 0.9, y: y + Math.random() * 0.4, z: z + (Math.random() - 0.5) * 0.9,
        vx: (Math.random() - 0.5) * 5 * mul, vy: (1 + Math.random() * 3) * up * mul, vz: (Math.random() - 0.5) * 5 * mul,
        r, g, b, size: 12 + Math.random() * 15, life: 0.35 + Math.random() * 0.4
      });
    }
  }
  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vy -= 5.5 * dt;
      if (p.y < 0.1) { p.y = 0.1; p.vy *= -0.3; }
    }
  }

  /* ---------------- Коллизии ---------------- */
  function collideCircle(o, r) {
    let hit = 0;
    const cols = city.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (o.x < c.minX - r || o.x > c.maxX + r || o.z < c.minZ - r || o.z > c.maxZ + r) continue;
      const nx = clamp(o.x, c.minX, c.maxX), nz = clamp(o.z, c.minZ, c.maxZ);
      let dx = o.x - nx, dz = o.z - nz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2), push = r - d;
          o.x += (dx / d) * push; o.z += (dz / d) * push;
          if (push > hit) hit = push;
        } else {
          const l = o.x - c.minX, rr = c.maxX - o.x, t = o.z - c.minZ, bb = c.maxZ - o.z;
          const m = Math.min(l, rr, t, bb);
          if (m === l) o.x = c.minX - r; else if (m === rr) o.x = c.maxX + r;
          else if (m === t) o.z = c.minZ - r; else o.z = c.maxZ + r;
          if (m + r > hit) hit = m + r;
        }
      }
    }
    return hit;
  }
  function collideCar(car) {
    const f = fwdOf(car.yaw);
    let hit = 0;
    const samples = [[0, 1.55], [1.85, 1.02], [-1.85, 1.02]];
    for (const [off, r] of samples) {
      const tx = car.x + f.x * off, tz = car.z + f.z * off;
      const t = { x: tx, z: tz };
      const h = collideCircle(t, r);
      if (h > 0) {
        car.x += t.x - tx; car.z += t.z - tz;
        if (h > hit) hit = h;
      }
    }
    return hit;
  }
  function clampBounds(o) {
    const maxX = Math.abs(o.z - 140) < 7.5 ? 446 : 350;
    o.x = clamp(o.x, -346, maxX);
    o.z = clamp(o.z, -346, 346);
  }
  function pointInColliders(x, z, pad) {
    const cols = city.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) return true;
    }
    return false;
  }


  /* ---------------- Динамические меши: фары, чайки, вертолёт, лодки ---------------- */
  function buildDynamicMeshes() {
    if (dynMeshes) return;
    const beam = new MeshBuilder();
    beam.addCapsule(-0.55, 0.85, 2.1, -0.8, 0.30, 9.5, 0.34, 0.06, 6, '#FFE9B8', 0.55, 0);
    beam.addCapsule(0.55, 0.85, 2.1, 0.8, 0.30, 9.5, 0.34, 0.06, 6, '#FFE9B8', 0.55, 0);
    const headBeamMesh = beam.build(renderer);
    const pool = new MeshBuilder();
    pool.addCylinder(0, 0.07, 7.2, 2.9, 2.9, 0.05, 12, '#FFE9B8', 0.5, 0);
    const headPoolMesh = pool.build(renderer);
    const gullBody = new MeshBuilder();
    gullBody.addSphere(0, 0, 0, 0.17, 0.14, 0.44, 6, 8, '#F8FAFC', 0.06, 0);
    gullBody.addSphere(0, 0.09, 0.42, 0.13, 0.12, 0.13, 5, 7, '#FFFFFF', 0.06, 0);
    gullBody.addBox(0, 0.07, 0.60, 0.08, 0.06, 0.20, '#FFB020', 0.1, 0);
    gullBody.addBox(0, 0.02, -0.52, 0.30, 0.04, 0.26, '#CBD5E1', 0.05, 0);
    const wingR = new MeshBuilder();
    wingR.addBox(0.62, 0, -0.02, 1.18, 0.05, 0.38, '#F1F5F9', 0.06, 0);
    wingR.addBox(1.16, 0, -0.02, 0.20, 0.05, 0.30, '#94A3B8', 0.06, 0);
    const wingL = new MeshBuilder();
    wingL.addBox(-0.62, 0, -0.02, 1.18, 0.05, 0.38, '#F1F5F9', 0.06, 0);
    wingL.addBox(-1.16, 0, -0.02, 0.20, 0.05, 0.30, '#94A3B8', 0.06, 0);
    const heliBody = new MeshBuilder();
    heliBody.addSphere(0, 0, 0, 0.88, 0.82, 1.95, 8, 11, '#1F2937', 0.06, 0);
    heliBody.addSphere(0, 0.18, 1.15, 0.66, 0.52, 0.85, 7, 10, '#7DD3FC', 0.35, 0);
    heliBody.addBox(0, -0.72, 0.2, 1.5, 0.28, 3.0, '#111827', 0.04, 0);
    heliBody.addCapsule(0, 0.25, -1.7, 0, 0.55, -4.3, 0.24, 0.10, 6, '#1F2937', 0.05, 0);
    heliBody.addBox(0, 0.85, -4.35, 0.10, 0.95, 0.55, '#1F2937', 0.05, 0);
    heliBody.addBox(0, 0.30, -3.4, 1.9, 0.09, 0.5, '#1F2937', 0.05, 0);
    heliBody.addBox(0, 0.35, -0.6, 1.45, 0.22, 0.9, '#2563EB', 0.3, 0);
    heliBody.addCapsule(-0.75, -1.0, 0.9, -0.75, -1.0, -1.1, 0.06, 0.06, 5, '#111827', 0.04, 0);
    heliBody.addCapsule(0.75, -1.0, 0.9, 0.75, -1.0, -1.1, 0.06, 0.06, 5, '#111827', 0.04, 0);
    heliBody.addCapsule(-0.6, -0.75, 0.7, -0.75, -1.0, 0.7, 0.05, 0.05, 5, '#111827', 0.04, 0);
    heliBody.addCapsule(0.6, -0.75, 0.7, 0.75, -1.0, 0.7, 0.05, 0.05, 5, '#111827', 0.04, 0);
    const rotor = new MeshBuilder();
    rotor.addBox(0, 0, 0, 7.6, 0.06, 0.44, '#0F172A', 0.03, 0);
    rotor.addBox(0, 0, 0, 0.44, 0.06, 7.6, '#0F172A', 0.03, 0);
    rotor.addSphere(0, 0, 0, 0.22, 0.20, 0.22, 5, 7, '#334155', 0.05, 0);
    const tailRotor = new MeshBuilder();
    tailRotor.addBox(0, 0, 0, 0.06, 1.5, 0.20, '#0F172A', 0.03, 0);
    tailRotor.addBox(0, 0, 0, 0.06, 0.20, 1.5, '#0F172A', 0.03, 0);
    const spot = new MeshBuilder();
    spot.addCapsule(0, 0, 0, 0, -10, 0, 0.32, 2.7, 8, '#FFF3C4', 0.5, 0);
    const spotPool = new MeshBuilder();
    spotPool.addCylinder(0, 0, 0, 3.4, 3.4, 0.08, 14, '#FFF3C4', 0.55, 0);
    const boat = new MeshBuilder();
    boat.addBox(0, 0.4, 0, 2.8, 0.9, 7.6, '#E2E8F0', 0.05, 0);
    boat.addBox(0, 0.95, 1.6, 2.2, 0.5, 2.6, '#EF4444', 0.06, 0);
    boat.addBox(0, 1.15, -0.7, 2.0, 0.75, 2.4, '#F8FAFC', 0.05, 0);
    boat.addCylinder(-0.8, 3.0, -1.6, 0.07, 0.07, 4.4, 5, '#CBD5E1', 0.04, 0);
    boat.addBox(-0.8, 3.2, -1.6, 0.07, 3.4, 2.0, '#F8FAFC', 0.06, 0);
    dynMeshes = {
      headBeamMesh, headPoolMesh,
      gullBody: gullBody.build(renderer), wingR: wingR.build(renderer), wingL: wingL.build(renderer),
      heliBody: heliBody.build(renderer), rotor: rotor.build(renderer), tailRotor: tailRotor.build(renderer),
      spot: spot.build(renderer), spotPool: spotPool.build(renderer),
      boat: boat.build(renderer)
    };
  }

  /* ---------------- Машины ---------------- */
  function getRig(defId, color) {
    const key = defId + '|' + color;
    if (!rigCache[key]) {
      const keysArr = Object.keys(rigCache);
      if (keysArr.length > 26) delete rigCache[keysArr[0]];
      rigCache[key] = DriveWorld.buildCarRig(renderer, DriveWorld.getCarById(defId), color);
    }
    return rigCache[key];
  }
  function makeCar(defId, color, mode) {
    const def = DriveWorld.getCarById(defId);
    const car = {
      def, rig: getRig(defId, color), color, mode,
      x: 0, z: 0, yaw: 0, vx: 0, vz: 0, speed: 0, vf: 0,
      wheelSpin: 0, steerVis: 0, pitchVis: 0, rollVis: 0, prevVf: 0,
      dmg: 0, node: null, lanePt: null, cruise: 10.5, stuckT: 0, active: mode !== 'off'
    };
    cars.push(car);
    return car;
  }
  function lanePointFor(fromNode, toNode) {
    const xs = city.streetsX, zs = city.streetsZ;
    const ax = xs[fromNode.xi], az = zs[fromNode.zi], bx = xs[toNode.xi], bz = zs[toNode.zi];
    let dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz) || 1; dx /= len; dz /= len;
    const rx = -dz, rz = dx; // правостороннее движение
    return { x: bx + rx * 3.3, z: bz + rz * 3.3, node: toNode };
  }
  function pickNextNode(node, avoidDir) {
    const xs = city.streetsX, zs = city.streetsZ;
    const opts = [];
    if (node.xi > 0) opts.push({ xi: node.xi - 1, zi: node.zi, d: 'w' });
    if (node.xi < xs.length - 1) opts.push({ xi: node.xi + 1, zi: node.zi, d: 'e' });
    if (node.zi > 0) opts.push({ xi: node.xi, zi: node.zi - 1, d: 'n' });
    if (node.zi < zs.length - 1) opts.push({ xi: node.xi, zi: node.zi + 1, d: 's' });
    const rev = { w: 'e', e: 'w', n: 's', s: 'n' };
    const filtered = opts.filter(o => o.d !== rev[avoidDir]);
    return (filtered.length ? filtered : opts)[Math.floor(Math.random() * (filtered.length ? filtered.length : opts.length))];
  }
  function spawnTrafficCar() {
    const defs = ['street_hatch', 'city_sedan', 'neon_coupe', 'drift_silvia', 'ranch_pickup', 'muscle_v8', 'titan_suv', 'cyber_gt'];
    const paints = DriveWorld.PAINTS.map(p => p.hex);
    const car = makeCar(pickR(defs), pickR(paints), 'traffic');
    const xs = city.streetsX, zs = city.streetsZ;
    let node = { xi: Math.floor(rand(0, xs.length - 1)), zi: Math.floor(rand(0, zs.length - 1)) };
    car.node = pickNextNode(node, '');
    car.lanePt = lanePointFor(node, car.node);
    car.x = xs[node.xi] + rand(-2, 2); car.z = zs[node.zi] + rand(-2, 2);
    car.yaw = Math.atan2(car.lanePt.x - car.x, car.lanePt.z - car.z);
    car.cruise = rand(9, 12.5);
    return car;
  }
  function buildEntities() {
    if (entitiesBuilt) return;
    entitiesBuilt = true;
    for (let i = 0; i < 14; i++) spawnTrafficCar();
    // Первая машина — рядом со спавном на Ocean Drive
    const starter = makeCar('neon_coupe', '#EF4444', 'parked');
    starter.x = 294; starter.z = 4; starter.yaw = -Math.PI / 2;
    // Припаркованные вдоль улиц
    const parkDefs = ['street_hatch', 'city_sedan', 'drift_silvia', 'ranch_pickup', 'muscle_v8', 'titan_suv'];
    for (let i = 0; i < 9; i++) {
      const car = makeCar(pickR(parkDefs), pickR(DriveWorld.PAINTS.map(p => p.hex)), 'parked');
      const onX = Math.random() < 0.5;
      const s = pickR(city.streetsX);
      const along = rand(-300, 300);
      const side = Math.random() < 0.5 ? -5.3 : 5.3;
      if (onX) { car.x = s + side; car.z = along; car.yaw = (Math.random() < 0.5 ? 0 : Math.PI); }
      else { car.x = along; car.z = s + side; car.yaw = (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2); }
      if (pointInColliders(car.x, car.z, 2.4)) { car.x = clamp(car.x, -320, 320); car.z = clamp(car.z, -320, 320); }
    }
    // Полицейский резерв
    const polDefs = ['interceptor_gt', 'city_sedan'];
    const polCols = ['#111827', '#1F2937', '#0F172A', '#1E293B', '#111827'];
    for (let i = 0; i < 5; i++) {
      const p = makeCar(polDefs[i % 2], polCols[i], 'off');
      p.active = false; p.x = -320; p.z = -320;
    }
    buildDynamicMeshes();
    // Пешеходы (38: город, променад и пирс)
    for (let i = 0; i < 38; i++) {
      const ped = {
        x: rand(-280, 280), z: rand(-280, 280), yaw: rand(0, TAU),
        tx: 0, tz: 0, waitT: rand(0, 2), phase: rand(0, TAU), meshes: charMeshes(pickR(PED_PALS)),
        fallenT: 0, fallAmt: 0, fleeT: 0, vx: 0, vz: 0
      };
      if (i < 9) { ped.x = 297 + rand(-2, 2); ped.z = -300 + i * 68 + rand(-14, 14); }
      else if (i < 14) { ped.x = 352 + (i - 9) * rand(12, 22); ped.z = 140 + rand(-3.4, 3.4); }
      ped.tx = clamp(ped.x + rand(-40, 40), -346, 348); ped.tz = clamp(ped.z + rand(-40, 40), -346, 346);
      peds.push(ped);
    }
    // Чайки над пляжем, пирсом и центром
    if (!gulls.length) {
      const centers = [];
      for (let i = 0; i < 6; i++) centers.push({ x: 335, z: -260 + i * 105 });
      centers.push({ x: 435, z: 140 }, { x: 415, z: 120 }, { x: -30, z: -60 }, { x: 40, z: 90 }, { x: -380, z: 60 }, { x: 310, z: -140 }, { x: 350, z: 240 }, { x: -120, z: 180 });
      for (const c of centers) gulls.push({ cx: c.x, cz: c.z, r: rand(16, 42), h: rand(11, 26), speed: rand(4.5, 8.5) * (Math.random() < 0.5 ? -1 : 1), phase: rand(0, TAU), flap: rand(0, TAU) });
    }
    // Катера в открытом море
    if (!boats.length) {
      boats.push({ x: 435, z: -380, dir: 1, speed: 3.4, phase: 0 });
      boats.push({ x: 530, z: 320, dir: -1, speed: 2.7, phase: 2 });
      boats.push({ x: -435, z: 220, dir: 1, speed: 2.3, phase: 4 });
    }
    if (!heli) heli = { active: false, leaving: false, x: 0, y: 50, z: 0, yaw: 0, spotX: 0, spotZ: 0 };
    cashState = city.cashSpawns.map(p => ({ x: p.x, z: p.z, active: true, timer: 0 }));
    crateState = city.crates.map(p => ({ x: p.x, z: p.z, active: true, timer: 0, yaw: rand(0, TAU) }));
    newPickup(true);
  }

  /* ---------------- Розыск ---------------- */
  function starsNow() {
    if (heat <= 0.02) return 0;
    return clamp(Math.ceil(heat - 1e-4), 1, 5);
  }
  function addHeat(v, cdKey) {
    if (cdKey) {
      if (timeNow - (crimeCd[cdKey] || -99) < 4) return;
      crimeCd[cdKey] = timeNow;
    }
    const before = starsNow();
    heat = clamp(heat + v, 0, 5);
    lastCrimeT = timeNow;
    const after = starsNow();
    if (after > before) {
      showBanner('РОЗЫСК: ' + '★'.repeat(after), after >= 4 ? 'Полиция настроена очень серьёзно!' : 'Уходи от полиции или перекрасься в Pay\'n\'Spray', 2200);
      sfx('playBoost');
    }
    updateStarsHud();
  }
  function policeNear(dist) {
    const fx = inCar ? inCar.x : player.x, fz = inCar ? inCar.z : player.z;
    for (const c of cars) {
      if (c.mode !== 'police' || !c.active) continue;
      if (Math.hypot(c.x - fx, c.z - fz) < dist) return c;
    }
    return null;
  }
  function spawnPoliceCar(car) {
    const xs = city.streetsX, zs = city.streetsZ;
    const fx = inCar ? inCar.x : player.x, fz = inCar ? inCar.z : player.z;
    for (let tries = 0; tries < 24; tries++) {
      const nx = pickR(xs), nz = pickR(zs);
      const d = Math.hypot(nx - fx, nz - fz);
      if (d > 62 && d < 120) {
        car.x = nx; car.z = nz;
        car.yaw = Math.atan2(fx - nx, fz - nz);
        car.vx = car.vz = 0; car.speed = 0; car.vf = 0;
        car.mode = 'police'; car.active = true; car.stuckT = 0;
        return;
      }
    }
    car.x = clamp(fx + 80, -330, 330); car.z = clamp(fz + 40, -330, 330);
    car.yaw = Math.atan2(fx - car.x, fz - car.z);
    car.mode = 'police'; car.active = true; car.stuckT = 0;
  }
  function managePolice() {
    const want = starsNow();
    let activeCount = 0;
    for (const c of cars) if (c.mode === 'police' && c.active) activeCount++;
    if (activeCount < want) {
      for (const c of cars) {
        if (activeCount >= want) break;
        if (c.mode === 'off') { spawnPoliceCar(c); activeCount++; }
      }
    } else if (activeCount > want) {
      for (const c of cars) {
        if (activeCount <= want) break;
        if (c.mode === 'police' && c.active) { c.mode = 'off'; c.active = false; activeCount--; }
      }
    }
  }

  /* ---------------- Ввод ---------------- */
  function readInput() {
    let f = 0, r = 0;
    if (keys.KeyW || keys.ArrowUp) f += 1;
    if (keys.KeyS || keys.ArrowDown) f -= 1;
    if (keys.KeyA || keys.ArrowLeft) r -= 1;
    if (keys.KeyD || keys.ArrowRight) r += 1;
    f += -joy.dy; r += joy.dx;
    const len = Math.hypot(f, r);
    if (len > 1) { f /= len; r /= len; }
    const jumpHeld = !!(keys.Space || touch.jump);
    return {
      f, r,
      gas: !!(keys.KeyW || keys.ArrowUp || touch.gas || (inCar && joy.dy < -0.65)),
      brake: !!(keys.KeyS || keys.ArrowDown || touch.brake || (inCar && joy.dy > 0.65)),
      steerKb: ((keys.KeyA || keys.ArrowLeft) ? 1 : 0) - ((keys.KeyD || keys.ArrowRight) ? 1 : 0),
      jump: jumpHeld,
      jumpEdge: jumpHeld && !prevJump,
      sprint: !!(keys.ShiftLeft || keys.ShiftRight || touchToggles.sprint || Math.hypot(joy.dx, joy.dy) > 0.92),
      nitro: !!(keys.ShiftLeft || keys.ShiftRight)
    };
  }
  function bindHold(el, set) {
    if (!el) return;
    const down = e => {
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      set(true); el.classList.add('pressed');
      sfx('playClick');
    };
    const up = e => {
      set(false); el.classList.remove('pressed');
      try { if (e && e.pointerId !== undefined && el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch (_) {}
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
  }
  function setupInputs() {
    bindHold($('btnVice6Gas'), v => { touch.gas = v; });
    bindHold($('btnVice6Brake'), v => { touch.brake = v; });
    bindHold($('btnVice6Jump'), v => { touch.jump = v; });
    const actBtn = $('btnVice6Action');
    if (actBtn) actBtn.addEventListener('pointerdown', e => { e.preventDefault(); if (active) tryAction(); });
    const runBtn = $('btnVice6Run');
    if (runBtn) runBtn.addEventListener('pointerdown', e => {
      e.preventDefault();
      touchToggles.sprint = !touchToggles.sprint;
      runBtn.classList.toggle('on', touchToggles.sprint);
      sfx('playClick');
    });
    const camBtn = $('btnVice6Cam');
    if (camBtn) camBtn.addEventListener('pointerdown', e => {
      e.preventDefault();
      camIdx = (camIdx + 1) % 3;
      camDistFactor = [1, 1.35, 0.72][camIdx];
      sfx('playClick');
      toast(camIdx === 1 ? 'Камера: дальше 📷' : camIdx === 2 ? 'Камера: ближе 📷' : 'Камера: обычная 📷');
    });

    // Виртуальный джойстик (плавающая база)
    const zone = $('vice6JoyZone'), base = $('vice6JoyBase'), knob = $('vice6JoyKnob');
    if (zone && base && knob) {
      const setKnob = () => {
        knob.style.transform = `translate(calc(-50% + ${joy.dx * 52}px), calc(-50% + ${joy.dy * 52}px))`;
      };
      zone.addEventListener('pointerdown', e => {
        if (!active || joy.id !== null) return;
        joy.id = e.pointerId; joy.x0 = e.clientX; joy.y0 = e.clientY; joy.dx = 0; joy.dy = 0;
        base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px';
        base.classList.add('show'); setKnob();
        try { zone.setPointerCapture(e.pointerId); } catch (_) {}
      });
      zone.addEventListener('pointermove', e => {
        if (e.pointerId !== joy.id) return;
        let dx = (e.clientX - joy.x0) / 58, dy = (e.clientY - joy.y0) / 58;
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

    // Камера перетаскиванием
    const layer = $('vice6TouchLayer');
    if (layer) {
      layer.addEventListener('pointerdown', e => {
        if (!active) return;
        drag.id = e.pointerId; drag.lx = e.clientX; drag.ly = e.clientY; drag.t = timeNow;
      });
      layer.addEventListener('pointermove', e => {
        if (e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
        drag.lx = e.clientX; drag.ly = e.clientY; drag.t = timeNow;
        camYaw -= dx * 0.0052;
        camPitch = clamp(camPitch + dy * 0.0042, 0.07, 1.05);
      });
      const endDrag = e => { if (e.pointerId === drag.id) drag.id = null; };
      layer.addEventListener('pointerup', endDrag);
      layer.addEventListener('pointercancel', endDrag);
    }

    const backBtn = $('btnVice6Back');
    if (backBtn) backBtn.addEventListener('click', () => { sfx('playClick'); if (hostApi) hostApi.returnToHub(); });

    window.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (!active) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if ((e.code === 'KeyF' || e.code === 'KeyE') && !e.repeat) tryAction();
      if (e.code === 'Space') Audio && Audio.unlock && Audio.unlock();
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
  }

  /* ---------------- Действия игрока ---------------- */
  function nearestEnterableCar() {
    let best = null, bestD = 1e9;
    for (const c of cars) {
      if (c.mode === 'police' || c.mode === 'off' || c.dmg >= 1) continue;
      const d = Math.hypot(c.x - player.x, c.z - player.z);
      if (d < 3.8 && d < bestD) { bestD = d; best = c; }
    }
    return best;
  }
  function nearestPoliceCar() {
    let best = null, bestD = 1e9;
    for (const c of cars) {
      if (c.mode !== 'police') continue;
      const d = Math.hypot(c.x - player.x, c.z - player.z);
      if (d < 4 && d < bestD) { bestD = d; best = c; }
    }
    return best;
  }
  function tryAction() {
    if (lockT > 0) return;
    if (inCar) {
      // Выйти из машины слева
      const car = inCar;
      const R = rightOf(car.yaw);
      player.x = car.x - R.x * 2.1; player.z = car.z - R.z * 2.1;
      player.yaw = car.yaw;
      player.vx = car.vx * 0.3; player.vz = car.vz * 0.3;
      const t = { x: player.x, z: player.z };
      collideCircle(t, 0.45);
      player.x = clamp(t.x, -346, 348); player.z = clamp(t.z, -346, 346);
      car.mode = 'parked';
      inCar = null;
      sfx('playClick');
      toast('Ты вышел из машины');
      return;
    }
    if (nearestPoliceCar()) { toast('Полицейскую машину угнать нельзя! 🚔'); return; }
    const car = nearestEnterableCar();
    if (car) {
      const wasTraffic = car.mode === 'traffic';
      car.mode = 'player';
      inCar = car;
      nitro = Math.max(nitro, 40);
      if (wasTraffic) {
        addHeat(1.0, 'steal');
        showBanner('МАШИНА УГНАНА!', 'Розыск +★ — уходи от полиции', 1800);
      } else {
        toast('За рулём! W — газ, S — тормоз, ПРОБЕЛ — дрифт');
      }
      sfx('playMount');
    }
  }

  /* ---------------- Игрок пешком ---------------- */
  function updatePlayerFoot(dt, inp) {
    if (player.fallenT > 0) {
      player.fallenT -= dt;
      player.fallAmt = clamp(player.fallAmt + dt * 6, 0, 1);
      player.x += player.vx * dt; player.z += player.vz * dt;
      player.vx *= Math.max(0, 1 - dt * 4); player.vz *= Math.max(0, 1 - dt * 4);
      collideCircle(player, 0.45); clampBounds(player);
      player.y = Math.max(GROUND_Y, player.y + player.vy * dt);
      player.vy -= 15 * dt;
      if (player.y < GROUND_Y) { player.y = GROUND_Y; player.vy = 0; }
      return;
    }
    player.fallAmt = Math.max(0, player.fallAmt - dt * 7);
    const f = fwdOf(camYaw), R = rightOf(camYaw);
    let mx = f.x * inp.f + R.x * inp.r;
    let mz = f.z * inp.f + R.z * inp.r;
    const ml = Math.hypot(mx, mz);
    const maxSp = inp.sprint ? 9.4 : 5.4;
    let tvx = 0, tvz = 0;
    if (ml > 0.05) { tvx = (mx / ml) * maxSp * Math.min(1, ml); tvz = (mz / ml) * maxSp * Math.min(1, ml); }
    const accel = 9;
    player.vx += (tvx - player.vx) * Math.min(1, dt * accel);
    player.vz += (tvz - player.vz) * Math.min(1, dt * accel);
    player.x += player.vx * dt; player.z += player.vz * dt;
    const sp = Math.hypot(player.vx, player.vz);
    if (sp > 0.6) {
      const ty = Math.atan2(player.vx, player.vz);
      player.yaw = angLerp(player.yaw, ty, 11, dt);
      player.phase += sp * dt * 1.55;
    }
    player.walkBlend = lerp(player.walkBlend, clamp(sp / 5, 0, 1), Math.min(1, dt * 8));
    // Прыжок
    if (inp.jumpEdge && player.grounded) { player.vy = 5.6; player.grounded = false; }
    player.vy -= 15 * dt;
    player.y += player.vy * dt;
    if (player.y <= GROUND_Y) { player.y = GROUND_Y; player.vy = 0; player.grounded = true; }
    collideCircle(player, 0.45);
    clampBounds(player);
  }

  /* ---------------- Вождение игрока ---------------- */
  function updatePlayerCar(dt, inp) {
    const car = inCar;
    const def = car.def;
    const f = fwdOf(car.yaw), R = rightOf(car.yaw);
    let vf = car.vx * f.x + car.vz * f.z;
    let vl = car.vx * R.x + car.vz * R.z;
    car.prevVf = vf;
    const handbrake = inp.jump;
    const topSpeed = def.maxSpeed * 0.2778;
    const nitroOn = inp.nitro && inp.gas && nitro > 0;
    if (nitroOn) nitro = Math.max(0, nitro - dt * 34);
    else nitro = Math.min(100, nitro + dt * (car.drifting ? 7 : 1.6));
    const accel = def.accel * 0.30 * (car.dmg > 0.7 ? 0.55 : 1);
    if (inp.gas) vf += accel * (nitroOn ? 1.5 : 1) * dt;
    if (inp.brake) {
      if (vf > 0.6) vf -= accel * 2.3 * dt;
      else vf -= accel * 0.95 * dt;
    }
    if (!inp.gas && !inp.brake) vf *= Math.max(0, 1 - dt * 0.55);
    // На песке машина медленнее
    const onSand = car.x > 294;
    const top = topSpeed * (nitroOn ? 1.32 : 1) * (onSand ? 0.62 : 1);
    if (vf > top) vf += (top - vf) * Math.min(1, dt * 2.5);
    if (vf < -9) vf = -9;
    // Рулевое управление (влево = +)
    let steer = inp.steerKb - joy.dx;
    if (keys.KeyA || keys.ArrowLeft) steer = Math.max(steer, 1);
    if (keys.KeyD || keys.ArrowRight) steer = Math.min(steer, -1);
    steer = clamp(steer, -1, 1);
    car.steerVis = lerp(car.steerVis, steer, Math.min(1, dt * 10));
    const speedFactor = Math.min(1, Math.abs(vf) / 8);
    const revSign = vf >= -0.5 ? 1 : -1;
    const drifting = handbrake && Math.abs(vf) > 8 && Math.abs(steer) > 0.25;
    car.drifting = drifting;
    const turnRate = def.handling * 0.52 * (drifting ? 1.5 : 1) * speedFactor * revSign;
    car.yaw += car.steerVis * turnRate * dt;
    // Дрифт: гасим боковую скорость слабее при ручнике
    const grip = drifting ? 1.9 : 8.5;
    vl *= Math.exp(-grip * dt);
    const f2 = fwdOf(car.yaw), R2 = rightOf(car.yaw);
    car.vx = f2.x * vf + R2.x * vl;
    car.vz = f2.z * vf + R2.z * vl;
    car.x += car.vx * dt; car.z += car.vz * dt;
    car.vf = vf;
    car.wheelSpin += vf * dt / 0.37;
    // Визуальные крены
    const accelPulse = clamp((car.prevVf - vf) / Math.max(0.001, dt) * 0.004, -0.06, 0.06);
    car.pitchVis = lerp(car.pitchVis, accelPulse, Math.min(1, dt * 6));
    car.rollVis = lerp(car.rollVis, -car.steerVis * clamp(Math.abs(vf) / 32, 0, 1) * 0.055, Math.min(1, dt * 6));
    // Дрифт-бонус
    if (drifting && Math.abs(vf) > 12) {
      car.driftAccum = (car.driftAccum || 0) + dt * Math.abs(vf) * 0.55;
      if (car.driftAccum > 26) {
        const bonus = Math.floor(car.driftAccum);
        car.driftAccum = 0;
        addMoney(bonus, car.x, 1.6, car.z);
        if (Math.random() < 0.3) showBanner('ДРИФТ +' + fmtMoney(bonus), 'Стиль вождения оплачивается!', 1200);
      }
    } else {
      car.driftAccum = Math.max(0, (car.driftAccum || 0) - dt * 14);
    }
    // Столкновения со зданиями
    const hit = collideCar(car);
    if (hit > 0.03) {
      const impact = Math.abs(vf);
      if (impact > 4) {
        car.dmg = clamp(car.dmg + (impact - 3) * 0.012, 0, 1);
        spawnSpark(car.x, 1, car.z, '#FACC15', 10, 1.4);
        spawnSpark(car.x, 1, car.z, '#FF6B00', 6, 1.1);
        camShake = Math.max(camShake, clamp(impact * 0.02, 0.05, 0.4));
        if (impact > 11) addHeat(0.25, 'crash');
      }
      car.vx *= 0.35; car.vz *= 0.35;
      // отскок от стены по нормали не считаем — позиция уже исправлена
    }
    clampBounds(car);
    // Синхронизация укрытия игрока в машине
    player.x = car.x; player.z = car.z; player.yaw = car.yaw;
    player.vx = car.vx; player.vz = car.vz;
    // Дым повреждённой машины
    if (car.dmg > 0.45 && Math.random() < dt * 7) {
      const col = car.dmg > 0.8 ? '#FF6B00' : '#94A3B8';
      spawnSpark(car.x + f.x * 1.7, 1.1, car.z + f.z * 1.7, col, 2, 0.5, 1.6);
    }
    if (car.dmg >= 1) explodePlayerCar();
  }

  /* ---------------- ИИ: трафик и полиция ---------------- */
  function carObstacleAhead(car, dist) {
    const f = fwdOf(car.yaw), R = rightOf(car.yaw);
    const test = (ox, oz, halfW) => {
      const rx = ox - car.x, rz = oz - car.z;
      const ahead = rx * f.x + rz * f.z;
      const side = rx * R.x + rz * R.z;
      return ahead > 0 && ahead < dist && Math.abs(side) < halfW;
    };
    for (const o of cars) {
      if (o === car || o.mode === 'off' || !o.active) continue;
      if (test(o.x, o.z, o.mode === 'parked' ? 1.5 : 2.2)) return true;
    }
    if (!inCar && test(player.x, player.z, 1.4)) return true;
    for (const p of peds) {
      if (p.fallenT > 0) continue;
      if (test(p.x, p.z, 1.2)) return true;
    }
    return false;
  }
  function driveAI(car, tx, tz, cruise, turnRate, dt, reverseOK) {
    const dx = tx - car.x, dz = tz - car.z;
    const dist = Math.hypot(dx, dz);
    const desiredYaw = Math.atan2(dx, dz);
    const ad = Math.abs(angDiff(car.yaw, desiredYaw));
    let targetSpeed = cruise * (ad > 0.7 ? 0.5 : 1);
    if (carObstacleAhead(car, 8.5)) targetSpeed = Math.min(targetSpeed, Math.max(0, dist * 0.4 - 1));
    if (reverseOK && ad > 2.2 && dist < 9) targetSpeed = -5.5;
    car.yaw = angLerp(car.yaw, desiredYaw, turnRate, dt);
    const accelLim = targetSpeed > car.speed ? 6.5 : -16;
    car.speed += clamp(targetSpeed - car.speed, accelLim * dt, 6.5 * dt * (accelLim > 0 ? 1 : 0) + (targetSpeed > car.speed ? (targetSpeed - car.speed) : 0) * 0 + (targetSpeed > car.speed ? clamp(targetSpeed - car.speed, -16 * dt, 6.5 * dt) - (targetSpeed - car.speed) : 0));
    // (упрощённая сходимость скорости)
    car.speed += clamp(targetSpeed - car.speed, -16 * dt, 8 * dt) * 0.0;
    const f = fwdOf(car.yaw);
    const gripK = 5;
    car.vx += (f.x * car.speed - car.vx) * Math.min(1, dt * gripK);
    car.vz += (f.z * car.speed - car.vz) * Math.min(1, dt * gripK);
    car.x += car.vx * dt; car.z += car.vz * dt;
    car.vf = car.speed;
    car.wheelSpin += car.speed * dt / 0.37;
    car.steerVis = lerp(car.steerVis, clamp(angDiff(car.yaw, desiredYaw) * 1.4, -0.6, 0.6), Math.min(1, dt * 5));
    const hit = collideCar(car);
    if (hit > 0.05) { car.vx *= 0.4; car.vz *= 0.4; car.speed *= 0.4; }
    clampBounds(car);
    // Застревание
    if (Math.abs(car.speed) < 0.7 && targetSpeed > 2) car.stuckT += dt; else car.stuckT = 0;
    return dist;
  }
  function updateTrafficCar(car, dt) {
    if (!car.lanePt) return;
    const d = driveAI(car, car.lanePt.x, car.lanePt.z, car.cruise, 1.25, dt, false);
    if (d < 3.4 || car.stuckT > 2.6) {
      const cur = car.node;
      const avoid = car.lanePt && car.node ? '' : '';
      car.node = pickNextNode(cur, car.lastDir || '');
      car.lanePt = lanePointFor(cur, car.node);
      car.lastDir = car.node.xi > cur.xi ? 'e' : car.node.xi < cur.xi ? 'w' : car.node.zi > cur.zi ? 's' : 'n';
      car.stuckT = 0;
    }
  }
  function updatePoliceCar(car, dt) {
    const fx = inCar ? inCar.x : player.x, fz = inCar ? inCar.z : player.z;
    const px = fx + (inCar ? inCar.vx * 0.35 : player.vx * 0.4);
    const pz = fz + (inCar ? inCar.vz * 0.35 : player.vz * 0.4);
    const distP = Math.hypot(fx - car.x, fz - car.z);
    const stars = starsNow();
    let cap = car.def.maxSpeed * 0.2778 * (0.82 + stars * 0.055);
    if (distP > 70) cap *= 1.3; // резиновая лента
    if (distP < 5 && (!inCar || Math.abs(inCar.vf) < 3)) cap = Math.min(cap, 4);
    driveAI(car, px, pz, cap, 1.7, dt, true);
    if (car.stuckT > 3) spawnPoliceCar(car); // телепорт, если застряла
    if (car.dmg > 0.6 && Math.random() < dt * 5) spawnSpark(car.x, 1.1, car.z, '#94A3B8', 2, 0.5, 1.6);
  }
  function updateParkedCar(car, dt) {
    car.vx *= Math.max(0, 1 - dt * 3); car.vz *= Math.max(0, 1 - dt * 3);
    car.speed = 0;
    car.x += car.vx * dt; car.z += car.vz * dt;
    if (!inCar || inCar !== car) clampBounds(car);
  }
  function carCarCollisions(dt) {
    for (let i = 0; i < cars.length; i++) {
      const a = cars[i];
      if (a.mode === 'off' || !a.active) continue;
      for (let j = i + 1; j < cars.length; j++) {
        const b = cars[j];
        if (b.mode === 'off' || !b.active) continue;
        let dx = b.x - a.x, dz = b.z - a.z;
        let d = Math.hypot(dx, dz);
        if (d < 4.1 && d > 0.001) {
          dx /= d; dz /= d;
          const push = (4.1 - d) / 2;
          const aLocked = a.mode === 'parked' && a !== inCar, bLocked = b.mode === 'parked' && b !== inCar;
          if (!aLocked) { a.x -= dx * push * (bLocked ? 2 : 1); a.z -= dz * push * (bLocked ? 2 : 1); }
          if (!bLocked) { b.x += dx * push * (aLocked ? 2 : 1); b.z += dz * push * (aLocked ? 2 : 1); }
          const rvx = b.vx - a.vx, rvz = b.vz - a.vz;
          const rel = rvx * dx + rvz * dz;
          if (rel < 0) {
            const imp = -rel * 0.42;
            if (!aLocked) { a.vx -= dx * imp; a.vz -= dz * imp; }
            if (!bLocked) { b.vx += dx * imp; b.vz += dz * imp; }
            if (rel < -3) {
              spawnSpark((a.x + b.x) / 2, 0.9, (a.z + b.z) / 2, '#FACC15', 8, 1.3);
              const involvesPlayer = a === inCar || b === inCar;
              if (involvesPlayer) {
                const other = a === inCar ? b : a;
                inCar.dmg = clamp(inCar.dmg + (-rel - 2) * 0.014, 0, 1);
                camShake = Math.max(camShake, clamp(-rel * 0.02, 0.05, 0.35));
                if (other.mode === 'police') addHeat(0.6, 'hitpolice');
                else if (other.mode === 'traffic') addHeat(0.35, 'hittraffic');
                else if (other.mode === 'parked') addHeat(0.3, 'hitparked');
                if (inCar.dmg >= 1) explodePlayerCar();
              }
            }
          }
        }
      }
    }
  }

  /* ---------------- Пешеходы ---------------- */
  const sidewalkPts = [];
  function buildSidewalkPts() {
    if (sidewalkPts.length) return;
    for (const sx of city.streetsX) for (const sz of city.streetsZ) {
      sidewalkPts.push({ x: sx + 10, z: sz + 10 }, { x: sx - 10, z: sz + 10 }, { x: sx + 10, z: sz - 10 }, { x: sx - 10, z: sz - 10 });
    }
    for (let z = -320; z <= 320; z += 40) sidewalkPts.push({ x: 297, z });
    for (let x = 356; x <= 436; x += 20) sidewalkPts.push({ x, z: 140 + 3.6 }, { x, z: 140 - 3.6 });
  }
  function updatePed(ped, dt) {
    if (ped.fallenT > 0) {
      ped.fallenT -= dt;
      ped.fallAmt = clamp(ped.fallAmt + dt * 5, 0, 1);
      ped.x += ped.vx * dt; ped.z += ped.vz * dt;
      ped.vx *= Math.max(0, 1 - dt * 4); ped.vz *= Math.max(0, 1 - dt * 4);
      collideCircle(ped, 0.45); clampBounds(ped);
      return;
    }
    ped.fallAmt = Math.max(0, ped.fallAmt - dt * 6);
    // Паника от быстрой машины игрока
    let flee = false;
    if (inCar && Math.abs(inCar.vf) > 6) {
      const d = Math.hypot(ped.x - inCar.x, ped.z - inCar.z);
      if (d < 11) flee = true;
    }
    if (ped.waitT > 0 && !flee) { ped.waitT -= dt; ped.phase += dt * 1.2; return; }
    let tx = ped.tx, tz = ped.tz, sp = 1.5;
    if (flee) {
      const dx = ped.x - inCar.x, dz = ped.z - inCar.z;
      const l = Math.hypot(dx, dz) || 1;
      tx = ped.x + (dx / l) * 14; tz = ped.z + (dz / l) * 14;
      sp = 5.2;
    }
    const dx = tx - ped.x, dz = tz - ped.z;
    const d = Math.hypot(dx, dz);
    if (d < 1.2 && !flee) {
      buildSidewalkPts();
      const cand = sidewalkPts[Math.floor(Math.random() * sidewalkPts.length)];
      if (Math.hypot(cand.x - ped.x, cand.z - ped.z) < 130 && Math.hypot(cand.x - ped.x, cand.z - ped.z) > 8) { ped.tx = cand.x; ped.tz = cand.z; }
      else { ped.tx = clamp(ped.x + rand(-45, 45), -300, 310); ped.tz = clamp(ped.z + rand(-45, 45), -330, 330); }
      ped.waitT = rand(0, 2.4);
      return;
    }
    if (d > 0.01) {
      ped.x += (dx / d) * sp * dt; ped.z += (dz / d) * sp * dt;
      ped.yaw = angLerp(ped.yaw, Math.atan2(dx, dz), 8, dt);
      ped.phase += dt * (flee ? 11 : 6.2);
    }
    collideCircle(ped, 0.45);
    clampBounds(ped);
  }
  function pedCarHits() {
    for (const ped of peds) {
      if (ped.fallenT > 0) continue;
      // Игрок на машине
      if (inCar && Math.abs(inCar.vf) > 2.5) {
        const d = Math.hypot(ped.x - inCar.x, ped.z - inCar.z);
        if (d < 2.1) {
          const f = fwdOf(inCar.yaw);
          ped.vx = inCar.vx * 0.85 + f.x * 3; ped.vz = inCar.vz * 0.85 + f.z * 3;
          ped.fallenT = 2.4; ped.fallAmt = 0;
          spawnSpark(ped.x, 1.2, ped.z, '#FACC15', 8, 1);
          addHeat(0.7, 'hitped');
          showBanner('Ты сбил пешехода!', 'Полиция это не одобряет…', 1500);
          camShake = Math.max(camShake, 0.18);
        }
      }
      // Трафик / полиция сбивают пешеходов и игрока
      for (const c of cars) {
        if (c.mode !== 'traffic' && c.mode !== 'police') continue;
        const sp = Math.hypot(c.vx, c.vz);
        if (sp < 3) continue;
        if (Math.hypot(ped.x - c.x, ped.z - c.z) < 1.9) {
          const f = fwdOf(c.yaw);
          ped.vx = c.vx * 0.8 + f.x * 2.5; ped.vz = c.vz * 0.8 + f.z * 2.5;
          ped.fallenT = 2.2; ped.fallAmt = 0;
        }
        if (!inCar && player.fallenT <= 0 && Math.hypot(player.x - c.x, player.z - c.z) < 1.9) {
          const f = fwdOf(c.yaw);
          player.vx = c.vx * 0.9 + f.x * 4; player.vz = c.vz * 0.9 + f.z * 4;
          player.vy = 4.2; player.grounded = false;
          player.fallenT = 0.85; player.fallAmt = 0;
          camShake = Math.max(camShake, 0.3);
          spawnSpark(player.x, 1.1, player.z, '#FF3860', 10, 1.2);
          toast('Осторожно, тебя сбили! 😵');
        }
      }
    }
  }

  /* ---------------- Деньги / задания / подборы ---------------- */
  function addMoney(n, x, y, z) {
    save.money += n;
    persist();
    updateMoneyHud();
    if (x !== undefined) cashPopup((n >= 0 ? '+' : '') + fmtMoney(n).replace('$ ', '$'), x, y, z);
  }
  function cashPopup(text) {
    const el = $('vice6CashPopup');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }
  function farPoint(minDist) {
    const fx = inCar ? inCar.x : player.x, fz = inCar ? inCar.z : player.z;
    for (let i = 0; i < 16; i++) {
      const p = pickR(city.deliveryPoints);
      if (Math.hypot(p.x - fx, p.z - fz) > minDist) return p;
    }
    return pickR(city.deliveryPoints);
  }
  function newPickup(first) {
    const p = farPoint(110);
    mission = { stage: 'pickup', x: p.x, z: p.z, timer: 0, reward: 0 };
    updateMissionHud();
    if (!first) toast('Новая работа: забери золотой ящик 📦');
  }
  function updateMission(dt) {
    const fx = inCar ? inCar.x : player.x, fz = inCar ? inCar.z : player.z;
    if (mission.stage === 'wait') {
      mission.timer -= dt;
      if (mission.timer <= 0) newPickup(false);
      return;
    }
    const d = Math.hypot(mission.x - fx, mission.z - fz);
    const reachR = inCar ? 4.4 : 3.4;
    if (mission.stage === 'pickup' && d < reachR) {
      const p = farPoint(190);
      mission.stage = 'deliver'; mission.x = p.x; mission.z = p.z; mission.timer = 85;
      sfx('playRing');
      showBanner('Посылка у тебя!', 'Доставь её в золотую точку на карте вовремя 💨', 2400);
      updateMissionHud();
    } else if (mission.stage === 'deliver') {
      mission.timer -= dt;
      if (d < reachR) {
        const timeBonus = Math.max(0, Math.floor(mission.timer * 6));
        const reward = 320 + timeBonus + Math.floor(rand(0, 120));
        save.jobs++;
        addMoney(reward);
        cashPopup('+' + fmtMoney(reward));
        sfx('playQuestClaim');
        showBanner('Работа выполнена!', `+${fmtMoney(reward)} за доставку 📦`, 2400);
        mission = { stage: 'wait', x: 0, z: 0, timer: 2.2, reward: 0 };
        updateMissionHud();
      }
    }
  }
  function updatePickups(dt) {
    const fx = inCar ? inCar.x : player.x, fz = inCar ? inCar.z : player.z;
    const carReach = inCar ? 2.7 : 1.6;
    for (const c of cashState) {
      if (!c.active) {
        c.timer -= dt;
        if (c.timer <= 0) c.active = true;
        continue;
      }
      if (Math.hypot(c.x - fx, c.z - fz) < carReach) {
        c.active = false; c.timer = 40;
        const amt = Math.floor(rand(40, 170));
        addMoney(amt); cashPopup('+' + fmtMoney(amt)); sfx('playCoin');
      }
    }
    const crateReach = inCar ? 2.2 : 1.15;
    const carSpeed = inCar ? Math.abs(inCar.vf) : Math.hypot(player.vx, player.vz);
    for (const c of crateState) {
      if (!c.active) {
        c.timer -= dt;
        if (c.timer <= 0) c.active = true;
        continue;
      }
      if (Math.hypot(c.x - fx, c.z - fz) < crateReach && carSpeed > 1.2) {
        c.active = false; c.timer = rand(50, 90);
        spawnSpark(c.x, 0.7, c.z, '#B45309', 12, 1.2);
        const amt = Math.floor(rand(15, 85));
        addMoney(amt); cashPopup('+' + fmtMoney(amt));
        if (policeNear(22)) addHeat(0.18, 'crate');
      }
    }
    // Pay'n'Spray
    if (inCar) {
      for (const rz of city.repairZones) {
        if (Math.hypot(rz.x - inCar.x, rz.z - inCar.z) < 3.8 && (inCar.dmg > 0.04 || heat > 0.05)) {
          if (save.money >= 150) {
            save.money -= 150; persist(); updateMoneyHud();
            inCar.dmg = 0; heat = 0;
            updateStarsHud();
            spawnSpark(inCar.x, 1.2, inCar.z, '#22D3EE', 18, 1.4);
            showBanner("PAY'N'SPRAY", 'Машина перекрашена и почищена! Розыск снят 🎨', 2400);
            sfx('playQuestClaim');
          } else if (timeNow - promptCdToast > 4) {
            promptCdToast = timeNow;
            toast("Нужно $150 на перекраску в Pay'n'Spray 🔧");
          }
        }
      }
    }
  }

  /* ---------------- Арест / гибель ---------------- */
  function respawnPlayer(x, z, yaw) {
    if (inCar) { inCar.mode = 'parked'; inCar = null; }
    player.x = x; player.z = z; player.yaw = yaw;
    player.vx = player.vz = 0; player.vy = 0; player.y = GROUND_Y;
    player.fallenT = 0; player.fallAmt = 0;
    camYaw = yaw;
    busted = 0;
  }
  function showEndOverlay(title, sub) {
    const ov = $('vice6EndOverlay');
    if (!ov) return;
    $('vice6EndTitle').textContent = title;
    $('vice6EndSub').textContent = sub;
    ov.classList.remove('hidden');
    requestAnimationFrame(() => ov.classList.add('show'));
  }
  function hideEndOverlay() {
    const ov = $('vice6EndOverlay');
    if (ov) ov.classList.add('hidden');
  }
  function doBusted() {
    lockT = 2.6; lockKind = 'busted';
    const fine = Math.floor(save.money * 0.15);
    save.money -= fine; persist();
    heat = 0; updateStarsHud(); updateMoneyHud();
    showEndOverlay('АРЕСТОВАН', fine > 0 ? `Штраф ${fmtMoney(fine)} — ты вышел из участка` : 'Ты вышел из участка');
    sfx('playEggShake');
    setTimeout(() => {
      hideEndOverlay();
      respawnPlayer(city.policeSpawn.x, city.policeSpawn.z, Math.PI);
      for (const c of cars) if (c.mode === 'police') { c.mode = 'off'; c.active = false; }
    }, 2600);
  }
  function explodePlayerCar() {
    if (lockT > 0) return;
    const car = inCar;
    spawnSpark(car.x, 1.4, car.z, '#FF6B00', 42, 2.4, 2);
    spawnSpark(car.x, 1.4, car.z, '#FF3860', 26, 1.8, 2.4);
    spawnSpark(car.x, 1.4, car.z, '#FACC15', 22, 2.8, 1.6);
    spawnSpark(car.x, 1.6, car.z, '#64748B', 20, 1, 2.2);
    camShake = 0.7;
    lockT = 2.6; lockKind = 'wasted';
    const fine = Math.floor(save.money * 0.10);
    save.money -= fine; persist(); updateMoneyHud();
    heat = Math.max(0, heat - 1.5); updateStarsHud();
    showEndOverlay('WASTED', 'Машина взорвалась! ' + (fine > 0 ? `-${fmtMoney(fine)} на лечение` : ''));
    sfx('playGunshot');
    const wreck = car;
    setTimeout(() => {
      hideEndOverlay();
      respawnPlayer(city.hospitalSpawn.x, city.hospitalSpawn.z, city.hospitalSpawn.yaw);
      wreck.dmg = 1; wreck.mode = 'parked';
      // Оставшийся дым над остовом
      wreck.smokeT = 0;
      const smokeIt = setInterval(() => {
        if (!active) { clearInterval(smokeIt); return; }
        spawnSpark(wreck.x, 1.0, wreck.z, '#475569', 2, 0.45, 1.7);
        wreck.smokeT = (wreck.smokeT || 0) + 0.45;
        if (wreck.smokeT > 14) clearInterval(smokeIt);
      }, 450);
    }, 2600);
  }


  /* ---------------- Живой город: чайки, катера, вертолёт ---------------- */
  function updateAmbient(dt) {
    const fx = inCar ? inCar.x : player.x, fz = inCar ? inCar.z : player.z;
    for (const b of boats) {
      b.z += b.dir * b.speed * dt;
      if (b.z > 470) b.z = -470; else if (b.z < -470) b.z = 470;
    }
    const stars = starsNow();
    if (!heli.active && stars >= 4) {
      const a = rand(0, TAU);
      heli.x = fx + Math.cos(a) * 150; heli.z = fz + Math.sin(a) * 150;
      heli.y = 52; heli.active = true; heli.leaving = false;
      showBanner('ПОЛИЦЕЙСКИЙ ВЕРТОЛЁТ!', 'Он следит за тобой с воздуха — скройся в городе!', 2600);
      sfx('playBoost');
    }
    if (heli.active) {
      let tx, ty, tz, spd = 20;
      if (heli.leaving || stars < 4) {
        heli.leaving = true;
        tx = heli.x + (heli.x - fx) * 3; tz = heli.z + (heli.z - fz) * 3; ty = 70; spd = 26;
        if (Math.hypot(heli.x - fx, heli.z - fz) > 260) { heli.active = false; heli.leaving = false; }
      } else {
        const a = timeNow * 0.22;
        tx = fx + Math.cos(a) * 17; tz = fz + Math.sin(a) * 17;
        ty = 25 + Math.sin(timeNow * 0.8) * 2.5;
      }
      const dx = tx - heli.x, dy = ty - heli.y, dz = tz - heli.z;
      const d = Math.hypot(dx, dy, dz) || 1;
      const step = Math.min(d, spd * dt);
      heli.x += (dx / d) * step; heli.y += (dy / d) * step; heli.z += (dz / d) * step;
      if (!heli.leaving) heli.yaw = angLerp(heli.yaw, Math.atan2(fx - heli.x, fz - heli.z), 1.6, dt);
      heli.spotX = fx + (inCar ? inCar.vx * 0.25 : player.vx * 0.25);
      heli.spotZ = fz + (inCar ? inCar.vz * 0.25 : player.vz * 0.25);
    }
  }
  function drawAmbient(timeSec) {
    const fx = inCar ? inCar.x : player.x, fz = inCar ? inCar.z : player.z;
    for (const g of gulls) {
      const ang = g.phase + (timeSec * g.speed) / g.r;
      const gx = g.cx + Math.cos(ang) * g.r, gz = g.cz + Math.sin(ang) * g.r;
      if (Math.hypot(gx - fx, gz - fz) > 330) continue;
      const gy = GROUND_Y + g.h + Math.sin(timeSec * 0.9 + g.flap) * 1.4;
      const vx = -Math.sin(ang) * Math.sign(g.speed), vz = Math.cos(ang) * Math.sign(g.speed);
      const flap = Math.sin(timeSec * 9 + g.flap * 3) * 0.72;
      const bank = 0.38 * Math.sign(g.speed);
      const s = 1.25;
      Mat4.fromTRS(matRoot, gx, gy, gz, 0, Math.atan2(vx, vz), bank, s, s, s);
      renderer.drawMesh(dynMeshes.gullBody, matRoot);
      Mat4.fromTRS(matChild, 0.14, 0.09, 0, 0, 0, flap, 1, 1, 1);
      Mat4.multiply(matPart, matRoot, matChild);
      renderer.drawMesh(dynMeshes.wingR, matPart);
      Mat4.fromTRS(matChild, -0.14, 0.09, 0, 0, 0, -flap, 1, 1, 1);
      Mat4.multiply(matPart, matRoot, matChild);
      renderer.drawMesh(dynMeshes.wingL, matPart);
    }
    for (const b of boats) {
      if (Math.hypot(b.x - fx, b.z - fz) > 420) continue;
      const bobY = -0.25 + Math.sin(timeSec * 1.3 + b.phase) * 0.12;
      Mat4.fromTRS(matTemp, b.x, bobY, b.z, Math.sin(timeSec * 0.9 + b.phase) * 0.03, b.dir > 0 ? 0 : Math.PI, Math.sin(timeSec * 1.1 + b.phase) * 0.04, 1.15, 1.15, 1.15);
      renderer.drawMesh(dynMeshes.boat, matTemp);
    }
    if (heli && heli.active) {
      Mat4.fromTRS(matRoot, heli.x, heli.y, heli.z, 0.06, heli.yaw, 0.05, 1, 1, 1);
      renderer.drawMesh(dynMeshes.heliBody, matRoot);
      Mat4.fromTRS(matChild, 0, 1.72, 0.15, 0, timeSec * 27, 0, 1, 1, 1);
      Mat4.multiply(matPart, matRoot, matChild);
      renderer.drawMesh(dynMeshes.rotor, matPart);
      Mat4.fromTRS(matChild, 0.16, 0.85, -4.35, timeSec * 38, 0, 0, 1, 1, 1);
      Mat4.multiply(matPart, matRoot, matChild);
      renderer.drawMesh(dynMeshes.tailRotor, matPart);
      if (darkNow > 0.18) {
        const sx = heli.x, sy = heli.y - 1.0, sz = heli.z;
        const dx = heli.spotX - sx, dy = (GROUND_Y - sy), dz = heli.spotZ - sz;
        const len = Math.hypot(dx, dy, dz) || 1;
        const phi = Math.atan2(Math.hypot(dx, dz), -dy);
        Mat4.fromTRS(matTemp, sx, sy, sz, -phi, Math.atan2(dx, dz), 0, 1, len / 10, 1);
        renderer.drawMesh(dynMeshes.spot, matTemp);
        const ps = darkNow * clamp(1 + len * 0.012, 1, 1.6);
        Mat4.fromTRS(matTemp, heli.spotX, GROUND_Y + 0.10, heli.spotZ, 0, 0, 0, ps, 1, ps);
        renderer.drawMesh(dynMeshes.spotPool, matTemp);
      }
    }
  }

  /* ---------------- Камера ---------------- */
  function updateCamera(dt, inp) {
    const focusX = inCar ? inCar.x : player.x;
    const focusZ = inCar ? inCar.z : player.z;
    const focusY = inCar ? 1.15 : 1.35 + (player.y - GROUND_Y);
    // Автовыравнивание камеры
    if (timeNow - drag.t > 1.7) {
      let desired = null;
      if (inCar && Math.abs(inCar.vf) > 3) desired = inCar.yaw;
      else if (!inCar && Math.hypot(player.vx, player.vz) > 2) desired = Math.atan2(player.vx, player.vz);
      if (desired !== null) camYaw = angLerp(camYaw, desired, inCar ? 1.5 : 2.4, dt);
    }
    if (drag.id !== null) drag.t = timeNow;
    let dist = inCar ? 10.5 + Math.abs(inCar.vf) * 0.07 : 6.4;
    dist = clamp(dist * camDistFactor, 3, 19);
    const f = fwdOf(camYaw);
    const cp = Math.cos(camPitch), sp = Math.sin(camPitch);
    let eye = null;
    for (let i = 0; i < 10; i++) {
      eye = [
        focusX - f.x * dist * cp,
        focusY + sp * dist + 0.6,
        focusZ - f.z * dist * cp
      ];
      if (!pointInColliders(eye[0], eye[2], 0.3) || dist < 3) break;
      dist *= 0.78;
    }
    eye[1] = Math.max(0.7, eye[1]);
    let sx = 0, sy = 0;
    if (camShake > 0.003) {
      sx = (Math.random() - 0.5) * camShake;
      sy = (Math.random() - 0.5) * camShake;
      camShake *= Math.max(0, 1 - dt * 5);
    }
    const target = [focusX + f.x * 4.5 + sx, focusY + 0.35 + sy, focusZ + f.z * 4.5 + sx];
    return { eye, target };
  }

  /* ---------------- Рендер ---------------- */
  function drawCarRig(car, x, y, z, yaw, pitch, roll) {
    const rig = car.rig;
    Mat4.fromTRS(matRoot, x, y, z, pitch, yaw, roll, 1, 1, 1);
    renderer.drawMesh(rig.body, matRoot, car.def.neonTier || 0, car.color);
    const steerRad = (car.steerVis || 0) * 0.45;
    const wheels = [
      [rig.wheelFL, -rig.wheelOffsetX, rig.wheelFrontZ, steerRad],
      [rig.wheelFR, rig.wheelOffsetX, rig.wheelFrontZ, steerRad],
      [rig.wheelRL, -rig.wheelOffsetX, rig.wheelRearZ, 0],
      [rig.wheelRR, rig.wheelOffsetX, rig.wheelRearZ, 0]
    ];
    for (const [mesh, wx, wz, st] of wheels) {
      Mat4.fromTRS(matChild, wx, rig.wheelY, wz, car.wheelSpin, st, 0, 1, 1, 1);
      Mat4.multiply(matPart, matRoot, matChild);
      renderer.drawMesh(mesh, matPart);
    }
  }
  function renderScene(timeSec) {
    const focusX = inCar ? inCar.x : player.x, focusZ = inCar ? inCar.z : player.z;
    if (atmoTimer <= 0) { applyAtmosphere(); atmoTimer = 0.25; }
    const cam = updateCamera(1 / 60, null);
    renderer.beginFrame(cam.eye, cam.target, timeSec);

    renderer.drawMesh(city.staticMesh, matWorldI);

    for (const p of city.palms) {
      if (Math.hypot(p.x - focusX, p.z - focusZ) > 280) continue;
      Mat4.fromTRS(matTemp, p.x, GROUND_Y, p.z, 0, p.yaw, 0.06, p.s, p.s, p.s);
      renderer.drawMesh(city.palmMesh, matTemp);
    }
    for (const l of city.lamps) {
      if (Math.hypot(l.x - focusX, l.z - focusZ) > 220) continue;
      Mat4.fromTRS(matTemp, l.x, GROUND_Y, l.z, 0, l.yaw, 0, 1, 1, 1);
      renderer.drawMesh(city.lampMesh, matTemp);
    }
    for (const c of crateState) {
      if (!c.active) continue;
      if (Math.hypot(c.x - focusX, c.z - focusZ) > 200) continue;
      Mat4.fromTRS(matTemp, c.x, GROUND_Y, c.z, 0, c.yaw, 0, 1, 1, 1);
      renderer.drawMesh(city.crateMesh, matTemp);
    }
    let cashIdx = 0;
    for (const c of cashState) {
      cashIdx++;
      if (!c.active) continue;
      if (Math.hypot(c.x - focusX, c.z - focusZ) > 200) continue;
      const bob = Math.sin(timeSec * 2.4 + cashIdx) * 0.14;
      Mat4.fromTRS(matTemp, c.x, GROUND_Y + 0.55 + bob, c.z, 0, timeSec * 1.6 + cashIdx, 0, 1, 1, 1);
      renderer.drawMesh(city.cashMesh, matTemp);
    }
    // Маркер задания
    if (mission.stage === 'pickup' || mission.stage === 'deliver') {
      const pulse = 1 + Math.sin(timeSec * 3.2) * 0.07;
      Mat4.fromTRS(matTemp, mission.x, GROUND_Y, mission.z, 0, timeSec * 0.7, 0, pulse, 1, pulse);
      renderer.drawMesh(city.beamMesh, matTemp);
      if (mission.stage === 'pickup') {
        Mat4.fromTRS(matTemp, mission.x, GROUND_Y + 0.1, mission.z, 0, timeSec * 1.3, 0, 1, 1, 1);
        renderer.drawMesh(city.packageMesh, matTemp);
      }
    }

    // Машины
    for (const car of cars) {
      if (car.mode === 'off' || !car.active) continue;
      const d = Math.hypot(car.x - focusX, car.z - focusZ);
      if (d > 320) continue;
      const isPlayer = car === inCar;
      drawCarRig(car, car.x, GROUND_Y, car.z, car.yaw, car.pitchVis || 0, car.rollVis || 0);
      if (car.mode === 'police') {
        const phase = Math.floor(timeSec * 2.6) % 2;
        Mat4.fromTRS(matTemp, car.x, GROUND_Y + 1.46, car.z, 0, car.yaw, 0, 1, 1, 1);
        renderer.drawMesh(phase === 0 ? city.lightRedMesh : city.lightBlueMesh, matTemp);
        if (d < 160) renderer.drawMesh(phase === 0 ? city.lightBlueMesh : city.lightRedMesh, matTemp);
      }
      void isPlayer;
    }

    // Фары: лучи и световые пятна ночью
    if (dynMeshes && darkNow > 0.22) {
      for (const car of cars) {
        if (car.mode === 'off' || !car.active) continue;
        if (Math.hypot(car.x - focusX, car.z - focusZ) > 190) continue;
        Mat4.fromTRS(matTemp, car.x, GROUND_Y, car.z, 0, car.yaw, 0, 1, 1, 1);
        renderer.drawMesh(dynMeshes.headBeamMesh, matTemp);
        Mat4.fromTRS(matTemp, car.x, GROUND_Y, car.z, 0, car.yaw, 0, darkNow, 1, darkNow);
        renderer.drawMesh(dynMeshes.headPoolMesh, matTemp);
      }
    }

    // Загорающие на пляже
    if (city.bathers) {
      let bi = 0;
      for (const b of city.bathers) {
        bi++;
        if (Math.hypot(b.x - focusX, b.z - focusZ) > 160) continue;
        drawCharacter(b.x, GROUND_Y + 0.20, b.z, b.yaw, 0, 0, charMeshes(PED_PALS[bi % PED_PALS.length]), -1.05);
      }
    }

    // Пешеходы
    for (const ped of peds) {
      if (Math.hypot(ped.x - focusX, ped.z - focusZ) > 240) continue;
      const blend = ped.fallenT > 0 ? 0 : (ped.waitT > 0 ? 0.15 : 1);
      drawCharacter(ped.x, GROUND_Y, ped.z, ped.yaw, ped.phase, blend, ped.meshes, ped.fallAmt);
    }

    // Игрок
    if (!inCar) {
      const meshes = charMeshes(PLAYER_PAL);
      drawCharacter(player.x, player.y, player.z, player.yaw, player.phase, player.walkBlend, meshes, player.fallAmt);
      if (mission.stage === 'deliver') {
        const f = fwdOf(player.yaw);
        Mat4.fromTRS(matTemp, player.x + f.x * 0.48, player.y + 0.95, player.z + f.z * 0.48, 0, player.yaw, 0, 0.8, 0.8, 0.8);
        renderer.drawMesh(city.packageMesh, matTemp);
      }
    }

    if (dynMeshes) drawAmbient(timeSec);

    renderer.drawParticles(particles);

    // Ночное свечение: фонари, фары игрока, мигалки полиции
    if (darkNow > 0.22) {
      const glows = [];
      const pushGlowPt = (x, y, z, r, g, b, size) => { if (glows.length < 140) glows.push({ x, y, z, r, g, b, size, life: 1 }); };
      for (const l of city.lamps) {
        const ddx = l.x - focusX, ddz = l.z - focusZ;
        if (ddx * ddx + ddz * ddz > 130 * 130) continue;
        const bx = l.x + Math.cos(l.yaw) * 1.25, bz = l.z - Math.sin(l.yaw) * 1.25;
        pushGlowPt(bx, GROUND_Y + 4.62, bz, 1.0, 0.80, 0.52, 16 + darkNow * 26);
      }
      for (const car of cars) {
        if (car.mode === 'police' && car.active && Math.hypot(car.x - focusX, car.z - focusZ) < 70) {
          const phase = Math.floor(timeSec * 2.6) % 2;
          pushGlowPt(car.x, GROUND_Y + 1.7, car.z, phase ? 0.25 : 1.0, phase ? 0.35 : 0.15, phase ? 1.0 : 0.2, 26 + darkNow * 40);
        }
      }
      if (inCar) {
        const f = fwdOf(inCar.yaw), R = rightOf(inCar.yaw);
        for (const sgn of [-1, 1]) {
          pushGlowPt(inCar.x + f.x * 2.3 + R.x * 0.55 * sgn, GROUND_Y + 0.85, inCar.z + f.z * 2.3 + R.z * 0.55 * sgn, 1.0, 0.88, 0.62, 15 + darkNow * 20);
        }
      }
      if (glows.length) renderer.drawParticles(glows);
    }

    renderer.endFrame();
  }
  const matTemp = Mat4.create();

  /* ---------------- Миникарта ---------------- */
  function drawRadar(timeSec) {
    const cv = $('vice6Radar');
    if (!cv) return;
    if (!radarCtx) radarCtx = cv.getContext('2d');
    const ctx = radarCtx, S = cv.width, C = S / 2;
    const fx = inCar ? inCar.x : player.x, fz = inCar ? inCar.z : player.z;
    const f = fwdOf(camYaw);
    const range = 135, k = C / range;
    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath(); ctx.arc(C, C, C - 1, 0, TAU); ctx.clip();
    ctx.fillStyle = '#0A1424';
    ctx.fillRect(0, 0, S, S);
    const proj = (x, z) => {
      const rx = x - fx, rz = z - fz;
      return [C + (rx * f.z - rz * f.x) * k, C - (rx * f.x + rz * f.z) * k];
    };
    // Вода на востоке
    ctx.fillStyle = '#0E4A6E';
    ctx.beginPath();
    const w1 = proj(350, -400), w2 = proj(600, -400), w3 = proj(600, 400), w4 = proj(350, 400);
    ctx.moveTo(...w1); ctx.lineTo(...w2); ctx.lineTo(...w3); ctx.lineTo(...w4); ctx.closePath(); ctx.fill();
    // Песок
    ctx.fillStyle = '#8F8563';
    ctx.beginPath();
    const s1 = proj(294, -400), s2 = proj(350, -400), s3 = proj(350, 400), s4 = proj(294, 400);
    ctx.moveTo(...s1); ctx.lineTo(...s2); ctx.lineTo(...s3); ctx.lineTo(...s4); ctx.closePath(); ctx.fill();
    // Дороги
    ctx.strokeStyle = '#33506E';
    ctx.lineWidth = 13 * k + 1;
    ctx.lineCap = 'round';
    for (const sx of city.streetsX) {
      const a = proj(sx, -360), b = proj(sx, 360);
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
    }
    for (const sz of city.streetsZ) {
      const a = proj(-360, sz), b = proj(360, sz);
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
    }
    // Наличные
    ctx.fillStyle = '#4ADE80';
    for (const c of cashState) {
      if (!c.active) continue;
      const [px, py] = proj(c.x, c.z);
      if (Math.abs(px - C) > C || Math.abs(py - C) > C) continue;
      ctx.fillRect(px - 1.4, py - 1.4, 2.8, 2.8);
    }
    // Машины
    for (const car of cars) {
      if (car.mode === 'off' || !car.active) continue;
      const [px, py] = proj(car.x, car.z);
      if (Math.abs(px - C) > C || Math.abs(py - C) > C) continue;
      if (car.mode === 'police') {
        const phase = Math.floor(timeSec * 2.6) % 2;
        ctx.fillStyle = phase ? '#FF4455' : '#4477FF';
        ctx.beginPath(); ctx.arc(px, py, 3, 0, TAU); ctx.fill();
      } else {
        ctx.fillStyle = car === inCar ? '#FFFFFF' : '#CBD5E1';
        ctx.beginPath(); ctx.arc(px, py, 2, 0, TAU); ctx.fill();
      }
    }
    // Цель задания
    if (mission.stage === 'pickup' || mission.stage === 'deliver') {
      const [px, py] = proj(mission.x, mission.z);
      const pulse = 3 + Math.sin(timeSec * 5) * 1.2;
      ctx.strokeStyle = '#FFD34D'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(clamp(px, 8, S - 8), clamp(py, 8, S - 8), pulse + 2.4, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#FFD34D';
      ctx.beginPath(); ctx.arc(clamp(px, 8, S - 8), clamp(py, 8, S - 8), 2.4, 0, TAU); ctx.fill();
    }
    // Игрок (треугольник вверх)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(C, C - 6); ctx.lineTo(C - 4.6, C + 4.5); ctx.lineTo(C + 4.6, C + 4.5); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(148,197,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(C, C, C - 1.5, 0, TAU); ctx.stroke();
  }

  /* ---------------- HUD ---------------- */
  function toast(text) {
    if (hostApi && hostApi.showToast) hostApi.showToast(text, 'gold');
  }
  function updateMoneyHud() {
    const el = $('vice6Money');
    if (el) el.textContent = fmtMoney(save.money);
  }
  function updateStarsHud() {
    const el = $('vice6Stars');
    const st = starsNow();
    if (el) {
      el.textContent = '★★★★★'.slice(0, st) + '☆☆☆☆☆'.slice(0, 5 - st);
      el.classList.toggle('hot', st >= 4);
      el.classList.toggle('on', st > 0);
    }
  }
  function updateMissionHud() {
    const el = $('vice6Mission');
    if (!el) return;
    if (mission.stage === 'pickup') el.textContent = '📦 Забери золотой ящик';
    else if (mission.stage === 'deliver') el.textContent = '📦 Доставь посылку в точку на карте';
    else el.textContent = '🌴 Свободный город';
  }
  function showBanner(title, sub, dur) {
    const b = $('vice6Banner');
    if (!b) return;
    $('vice6BannerTitle').textContent = title;
    $('vice6BannerSub').textContent = sub || '';
    b.classList.remove('hidden');
    b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { b.classList.add('hidden'); b.classList.remove('show'); }, dur || 2200);
  }
  function updateHudTick() {
    updateMoneyHud();
    updateStarsHud();
    const clockEl = $('vice6Clock');
    if (clockEl) {
      const h = Math.floor(dayT * 24), m = Math.floor((dayT * 24 - h) * 60);
      clockEl.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    }
    const speedWrap = $('vice6SpeedWrap');
    if (speedWrap) {
      const show = !!inCar;
      speedWrap.classList.toggle('hidden', !show);
      if (show) {
        $('vice6SpeedVal').textContent = String(Math.round(Math.abs(inCar.vf) * 3.6));
        $('vice6NitroFill').style.width = clamp(nitro, 0, 100) + '%';
      }
    }
    const prompt = $('vice6Prompt');
    if (prompt) {
      let txt = '';
      if (!inCar && lockT <= 0) {
        if (nearestEnterableCar()) txt = 'F — сесть за руль 🚗';
        else if (nearestPoliceCar()) txt = 'Полиция рядом! 🚔';
      } else if (inCar && lockT <= 0) txt = 'F — выйти из машины';
      prompt.textContent = txt;
      prompt.classList.toggle('hidden', !txt);
    }
    const jumpBtn = $('btnVice6Jump');
    if (jumpBtn) jumpBtn.querySelector('span').textContent = inCar ? 'ДРИФТ' : 'ПРЫЖОК';
  }

  /* ---------------- Главный цикл ---------------- */
  function update(dt, timeSec) {
    timeNow = timeSec;
    dayT = (dayT + dt / 360) % 1;
    atmoTimer -= dt;
    const inp = readInput();

    if (lockT > 0) {
      lockT -= dt;
      // во время блокировки мир слегка живёт
      for (const c of cars) {
        if (c.mode === 'traffic') updateTrafficCar(c, dt);
        else if (c.mode === 'parked' && c !== inCar) updateParkedCar(c, dt);
      }
      updateParticles(dt);
      prevJump = inp.jump;
      return;
    }

    if (inCar) updatePlayerCar(dt, inp);
    else updatePlayerFoot(dt, inp);
    prevJump = inp.jump;

    for (const c of cars) {
      if (c.mode === 'traffic') updateTrafficCar(c, dt);
      else if (c.mode === 'police') updatePoliceCar(c, dt);
      else if (c.mode === 'parked') updateParkedCar(c, dt);
    }
    carCarCollisions(dt);
    for (const ped of peds) updatePed(ped, dt);
    pedCarHits();
    updateAmbient(dt);
    updateMission(dt);
    updatePickups(dt);
    updateParticles(dt);

    // Розыск: спад, когда полиция не рядом
    if (heat > 0 && timeNow - lastCrimeT > 9 && !policeNear(28)) {
      heat = Math.max(0, heat - dt * 0.06);
      if (heat < 0.02) heat = 0;
      updateStarsHud();
    }
    managePolice();

    // Арест
    const nearPol = policeNear(5.6);
    const pSpeed = inCar ? Math.abs(inCar.vf) : Math.hypot(player.vx, player.vz);
    if (heat > 0 && nearPol && pSpeed < 2.4) {
      busted += dt / 2.2;
      if (busted >= 1) { doBusted(); }
    } else {
      busted = Math.max(0, busted - dt * 0.45);
    }
    const bustedEl = $('vice6BustedBar');
    if (bustedEl) {
      bustedEl.classList.toggle('hidden', busted <= 0.02);
      const fill = $('vice6BustedFill');
      if (fill) fill.style.width = clamp(busted * 100, 0, 100) + '%';
    }

    hudTimer -= dt;
    if (hudTimer <= 0) { hudTimer = 0.12; updateHudTick(); }
  }

  function init(api) {
    hostApi = api;
    renderer = api.getRenderer();
    setupInputs();
  }
  function start() {
    active = true;
    const scr = $('vice6Screen');
    if (scr) scr.classList.remove('hidden');
    if (!city) {
      city = World.buildCity(renderer);
      buildSidewalkPts();
    }
    buildEntities();
    applyAtmosphere();
    updateMoneyHud(); updateStarsHud(); updateMissionHud(); updateHudTick();
    drawRadar(performance.now() / 1000);
    if (!start._welcomed) {
      start._welcomed = true;
      setTimeout(() => { if (active) toast('Добро пожаловать в Вайс-Сити! 🌴'); }, 500);
      setTimeout(() => { if (active) toast('WASD — движение • F — сесть в машину • Мышь — камера'); }, 2300);
      setTimeout(() => { if (active) showBanner('ВАЙС-СИТИ VI', 'Зарабатывай доставкой, уходи от полиции, перекрашивайся в Pay\'n\'Spray', 3600); }, 4100);
    }
  }
  function stop() {
    active = false;
    const scr = $('vice6Screen');
    if (scr) scr.classList.add('hidden');
    hideEndOverlay();
    touch.gas = touch.brake = touch.jump = false;
    joy.id = null; joy.dx = 0; joy.dy = 0;
    drag.id = null;
    for (const k in keys) keys[k] = false;
    if (bannerTimer) clearTimeout(bannerTimer);
  }
  function updateAndRender(dt, timeSec) {
    if (!active || !city) return;
    update(dt, timeSec);
    renderScene(timeSec);
    drawRadar(timeSec);
  }
  function handleBack() { return false; }

  return { init, start, stop, updateAndRender, handleBack };
})();
