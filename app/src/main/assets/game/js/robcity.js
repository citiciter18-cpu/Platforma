/* Rob City 3D — GTA-стиль: открытый город, машины нескольких типов, ограбления
   банка и магазинов с розыском и полицией, своё поселение (дома, турели, сейф),
   рейды ботов и онлайн-поселений других игроков портала. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const Mat4 = (root.Engine3D && root.Engine3D.Mat4) || { create: () => ({}), identity: () => {}, fromTRS: () => {}, multiply: () => {} };
  const World = root.RobCityWorld3D;
  const $ = id => (root.document ? root.document.getElementById(id) : null);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist2 = (ax, az, bx, bz) => { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; };
  function wrapAngle(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
  function fwd(yaw) { return { x: -Math.sin(yaw), z: -Math.cos(yaw) }; }
  function yawTo(dx, dz) { return Math.atan2(-dx, -dz); }
  function angleLerp(a, b, t) { return a + wrapAngle(b - a) * clamp(t, 0, 1); }
  function sfx(name) { try { if (root.GameAudio && typeof root.GameAudio[name] === 'function') root.GameAudio[name](); } catch (e) {} }

  const LAYOUT = World ? World.getLayout() : null;
  const BOUNDS = LAYOUT ? LAYOUT.bounds : 88;
  const PLOTS = LAYOUT ? LAYOUT.plots : [{ x: 76, z: 76 }];
  const CAR_TYPES = (World && World.CAR_TYPES) || {};
  const CAR_COLORS = ['#FF3B30', '#0A84FF', '#30D158', '#FF9F0A', '#BF5AF2', '#FF375F', '#FFD60A', '#00C7BE', '#FF6B00', '#FF2E88'];
  const HOUSE_COST = [200, 500, 1100];
  const TURRET_COST = [350, 700];
  const WALL_COST = 400;

  /* ==================== СОХРАНЕНИЕ ==================== */
  let save = { cash: 150, ownedCars: ['sedan'], curCar: 'sedan', house: 0, turrets: 0, walls: 0, vault: 0, stats: { robberies: 0, raids: 0, busted: 0, defended: 0 } };
  function loadSave() {
    try {
      const raw = JSON.parse((root.localStorage && root.localStorage.getItem('robcity_save_v1')) || 'null');
      if (raw && typeof raw === 'object') {
        save = Object.assign(save, raw);
        save.stats = Object.assign({ robberies: 0, raids: 0, busted: 0, defended: 0 }, raw.stats || {});
        if (!Array.isArray(save.ownedCars) || !save.ownedCars.length) save.ownedCars = ['sedan'];
      }
    } catch (e) {}
  }
  function persist() { try { if (root.localStorage) root.localStorage.setItem('robcity_save_v1', JSON.stringify(save)); } catch (e) {} }

  /* ==================== СОСТОЯНИЕ ==================== */
  let hostApi = null, renderer = null, active = false, built = null;
  let paused = false, panelOpen = false, dead = false;
  let visT = 0, animT = 0;
  const keys = {};
  let camYaw = 0, camPitch = 0.42;
  let player = null;
  let cars = [], bullets = [], guards = [], remotes = [], remoteById = {}, lootedVaults = {};
  let wanted = 0, bustMeter = 0, decayT = 0, incomeT = 0, raiderT = 45, remoteT = 0, hudT = 0;
  let robProgress = 0, robTarget = null, tipsT = 0, tipIdx = 0;
  let fireCd = 0;
  const joy = { id: null, dx: 0, dy: 0 };
  const camDrag = { id: null, sx: 0, sy: 0, lx: 0, ly: 0, t: 0, moved: 0 };
  const EL = {};
  const SVG_PAUSE = '<svg class="rc-ic" viewBox="0 0 24 24"><use href="#rc-ic-pause"/></svg>';
  const SVG_PLAY = '<svg class="rc-ic" viewBox="0 0 24 24"><use href="#rc-ic-play"/></svg>';
  const SVG_CAR = '<svg class="rc-ic big" viewBox="0 0 24 24"><use href="#rc-ic-car"/></svg>';
  const SVG_PERSON = '<svg class="rc-ic big" viewBox="0 0 24 24"><use href="#rc-ic-person"/></svg>';
  const matI = Mat4.create(); if (Mat4.identity) Mat4.identity(matI);
  const matChild = Mat4.create(), matBody = Mat4.create(), matPart = Mat4.create();
  let colliders = [];
  const lattice = [];
  if (LAYOUT) for (const x of LAYOUT.roadsX) for (const z of LAYOUT.roadsZ) lattice.push({ x, z });

  function toast(text, kind) { if (hostApi && hostApi.showToast) hostApi.showToast(text, kind || 'gold'); }
  function myId() { try { return hostApi && hostApi.getState ? (hostApi.getState().playerId || '') : ''; } catch (e) { return ''; } }

  function ensureBuilt() {
    if (!renderer || !World || built) return !!built;
    const carCache = {};
    const getCarMesh = (type, color) => {
      const k = type + '|' + color;
      if (!carCache[k]) carCache[k] = World.buildCar(renderer, type, color);
      return carCache[k];
    };
    built = {
      city: World.buildCity(renderer),
      getCarMesh,
      heroPlayer: World.buildHero(renderer, { shirt: '#2563EB', pants: '#1F2937', acc: '#FACC15', hair: '#2A1A12' }),
      heroRival: World.buildHero(renderer, { shirt: '#DC2626', pants: '#111827', acc: '#F87171', hair: '#0F0F0F' }),
      heroOwn: World.buildHero(renderer, { shirt: '#16A34A', pants: '#14532D', acc: '#4ADE80', hair: '#3B2F2F' }),
      heroRaider: World.buildHero(renderer, { shirt: '#7C3AED', pants: '#2E1065', acc: '#C4B5FD', hair: '#C7CEDA' }),
      heroRemote: World.buildHero(renderer, { shirt: '#F97316', pants: '#374151', acc: '#FDBA74', hair: '#5A3A1A' }),
      house1: World.buildHouse(renderer, 1),
      house2: World.buildHouse(renderer, 2),
      house3: World.buildHouse(renderer, 3),
      turret: World.buildTurret(renderer),
      vault: World.buildVault(renderer),
      wallSeg: World.buildWallSeg(renderer),
      moneyBag: World.buildMoneyBag(renderer),
      hpRed: World.buildUnitBox(renderer, '#EF4444'),
      hpGreen: World.buildUnitBox(renderer, '#22C55E'),
      bulletP: World.buildBulletMesh(renderer, '#FDE047'),
      bulletE: World.buildBulletMesh(renderer, '#F87171'),
      markGreen: World.buildMarker(renderer, '#22C55E'),
      markOrange: World.buildMarker(renderer, '#F97316'),
      markBlue: World.buildMarker(renderer, '#38BDF8'),
      markRed: World.buildMarker(renderer, '#EF4444')
    };
    rebuildColliders();
    return true;
  }
  function rebuildColliders() {
    colliders = [];
    if (!LAYOUT) return;
    const add = (x, z, w, d) => colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
    for (const b of LAYOUT.buildings) add(b.x, b.z, b.w, b.d);
    add(LAYOUT.bank.x, LAYOUT.bank.z, LAYOUT.bank.w, LAYOUT.bank.d);
    for (const s of LAYOUT.shops) add(s.x, s.z, s.w, s.d);
    add(LAYOUT.garage.x, LAYOUT.garage.z, LAYOUT.garage.w, LAYOUT.garage.d);
    const p0 = PLOTS[0];
    if (save.house > 0) add(p0.x - 3, p0.z - 3, save.house === 1 ? 4.6 : save.house === 2 ? 6.4 : 8.2, save.house === 1 ? 4.4 : 6.0);
    for (const id of Object.keys(remoteById)) {
      const r = remoteById[id];
      if (r.settle.house > 0) add(PLOTS[r.plotIdx].x - 3, PLOTS[r.plotIdx].z - 3, r.settle.house === 1 ? 4.6 : r.settle.house === 2 ? 6.4 : 8.2, 5.4);
    }
  }
  function applyAtmosphere() {
    if (!renderer || !renderer.setAtmosphere) return;
    renderer.setAtmosphere({
      skyTop: '#4A90D9', skyGround: '#CFE8FF', fogColor: '#B9D6F2',
      sunColor: '#FFF3D6', sunI: 1.08, exposure: 1.12, saturation: 1.24,
      fogNear: 45, fogFar: 175, sunDir: [0.4, 0.8, 0.35]
    });
  }

  /* ==================== СУЩНОСТИ ==================== */
  function makeCar(type, x, z, yaw, driver, color) {
    const c = {
      type, x, z, yaw, speed: 0, hp: 70, driver: driver || 'none',
      color: color || CAR_COLORS[(Math.random() * CAR_COLORS.length) | 0],
      tx: x, tz: z, stride: 0, disabled: false, wasTraffic: driver === 'traffic'
    };
    cars.push(c);
    return c;
  }
  function pickLatticeNear(x, z, minD, maxD) {
    let best = null, bestScore = 1e9;
    for (const p of lattice) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < minD || d > maxD) continue;
      const s = Math.abs(d - (minD + maxD) / 2) + Math.random() * 10;
      if (s < bestScore) { bestScore = s; best = p; }
    }
    return best || { x: 0, z: 0 };
  }
  function spawnWorld() {
    cars = []; bullets = []; guards = [];
    // Припаркованные машины по улицам
    const parkTypes = ['sedan', 'sedan', 'sport', 'suv', 'truck', 'sedan', 'suv', 'sport', 'sedan', 'truck'];
    for (let i = 0; i < parkTypes.length; i++) {
      const alongRoadX = Math.random() > 0.5;
      const road = LAYOUT.roadsX[(Math.random() * LAYOUT.roadsX.length) | 0];
      const along = rand(-78, 78), side = (Math.random() > 0.5 ? 1 : -1) * 4.0;
      if (alongRoadX) makeCar(parkTypes[i], road + side, along, Math.random() > 0.5 ? 0 : Math.PI, 'none');
      else makeCar(parkTypes[i], along, road + side, Math.random() > 0.5 ? Math.PI / 2 : -Math.PI / 2, 'none');
    }
    // Трафик
    for (let i = 0; i < 5; i++) {
      const p = lattice[(Math.random() * lattice.length) | 0];
      const c = makeCar(['sedan', 'suv', 'sedan', 'sport', 'truck'][i], p.x + rand(-3, 3), p.z + rand(-3, 3), rand(0, 6.28), 'traffic');
      const t = pickLatticeNear(c.x, c.z, 25, 90); c.tx = t.x; c.tz = t.z;
    }
    ensureGarageCar();
    // Свои охранники
    if (save.house >= 1) {
      spawnGuard('own', 0, PLOTS[0].x + 3, PLOTS[0].z + 2);
      spawnGuard('own', 0, PLOTS[0].x - 5, PLOTS[0].z + 4);
    }
  }
  function ensureGarageCar() {
    let found = cars.find(c => c.owned);
    const gp = { x: LAYOUT.garage.pointX + 7, z: LAYOUT.garage.pointZ - 2 };
    if (!found) {
      found = makeCar(save.curCar || 'sedan', gp.x, gp.z, Math.PI, 'none', '#FFFFFF');
      found.owned = true;
    } else {
      found.type = save.curCar || 'sedan';
      if (player && player.car !== found && found.driver === 'none') { found.x = gp.x; found.z = gp.z; found.yaw = Math.PI; found.speed = 0; }
    }
    return found;
  }
  function spawnGuard(kind, plotIdx, x, z) {
    const g = { kind, plotIdx, x, z, yaw: rand(0, 6.28), hp: 100, stride: rand(0, 6), tx: x, tz: z, fireCd: rand(0.4, 1.2), retargetT: rand(1, 3), remoteId: null, speedK: 0, crouchK: 0, phase: rand(0, 6.28) };
    guards.push(g);
    return g;
  }
  function spawnPolice() {
    const t = pickLatticeNear(player.x, player.z, 34, 55);
    const c = makeCar('police', t.x, t.z, yawTo(player.x - t.x, player.z - t.z), 'police', '#E8EDF5');
    c.tx = player.x; c.tz = player.z;
    return c;
  }

  /* ==================== ВВОД: ДВИЖЕНИЕ ==================== */
  function inputAxes() {
    let mx = 0, mz = 0;
    if (keys.KeyW || keys.ArrowUp) mz += 1;
    if (keys.KeyS || keys.ArrowDown) mz -= 1;
    if (keys.KeyA || keys.ArrowLeft) mx -= 1;
    if (keys.KeyD || keys.ArrowRight) mx += 1;
    if (joy.id !== null) { mx += joy.dx; mz += -joy.dy; }
    const len = Math.hypot(mx, mz);
    if (len > 1) { mx /= len; mz /= len; }
    return { x: mx, z: mz };
  }
  function firingNow() { return fireHeld || !!keys.KeyJ || (camDrag.id !== null && camDrag.moved < 14 && visT - camDrag.t > 0.15); }
  let fireHeld = false;

  function pushOutColliders(e, r) {
    for (const c of colliders) {
      if (e.x > c.minX - r && e.x < c.maxX + r && e.z > c.minZ - r && e.z < c.maxZ + r) {
        const dxl = e.x - (c.minX - r), dxr = (c.maxX + r) - e.x;
        const dzl = e.z - (c.minZ - r), dzr = (c.maxZ + r) - e.z;
        const m = Math.min(dxl, dxr, dzl, dzr);
        if (m === dxl) e.x = c.minX - r; else if (m === dxr) e.x = c.maxX + r;
        else if (m === dzl) e.z = c.minZ - r; else e.z = c.maxZ + r;
      }
    }
  }
  function clampWorld(e) { e.x = clamp(e.x, -BOUNDS, BOUNDS); e.z = clamp(e.z, -BOUNDS, BOUNDS); }

  function stepPlayerFoot(dt) {
    const ax = inputAxes();
    const F = fwd(camYaw);
    const R = { x: Math.cos(camYaw), z: -Math.sin(camYaw) };
    let mvx = F.x * ax.z + R.x * ax.x;
    let mvz = F.z * ax.z + R.z * ax.x;
    if (!player.grounded) {
      player.pvy = (player.pvy || 0) - 27 * dt;
      player.py = (player.py || 0) + player.pvy * dt;
      if (player.py <= 0) { player.py = 0; player.pvy = 0; player.grounded = true; player.landDip = 0.5; }
    }
    player.landDip = Math.max(0, (player.landDip || 0) - dt * 2.4);
    player.airK = lerp(player.airK || 0, player.grounded ? 0 : 1, Math.min(1, dt * 10));
    const crouchTarget = ((player.crouchT || keys.ControlLeft || keys.ControlRight) && player.grounded) ? 1 : 0;
    player.crouchK = lerp(player.crouchK || 0, crouchTarget, Math.min(1, dt * 9));
    const sprint = (keys.ShiftLeft || keys.ShiftRight) && player.crouchK < 0.3;
    const sp = (sprint ? 10.5 : 7) * (1 - 0.55 * player.crouchK);
    const moving = Math.hypot(mvx, mvz) > 0.05;
    if (moving) {
      const L = Math.hypot(mvx, mvz) || 1;
      player.x += (mvx / L) * sp * dt * Math.min(1, Math.hypot(ax.x, ax.z));
      player.z += (mvz / L) * sp * dt * Math.min(1, Math.hypot(ax.x, ax.z));
      player.stride += dt * sp * 1.5;
      if (!firingNow()) player.yaw = yawTo(mvx, mvz);
    }
    if (firingNow()) player.yaw = camYaw;
    const targetSpeedK = moving ? (sprint ? 1 : 0.55) * (1 - 0.35 * player.crouchK) : 0;
    player.speedK = lerp(player.speedK || 0, targetSpeedK, Math.min(1, dt * 8));
    player.aimK = lerp(player.aimK || 0, firingNow() ? 1 : 0, Math.min(1, dt * 10));
    pushOutColliders(player, 0.55);
    clampWorld(player);
    // Толкание от машин
    for (const c of cars) {
      const d2 = dist2(player.x, player.z, c.x, c.z);
      if (d2 < 6.5 && d2 > 0.0001) {
        const d = Math.sqrt(d2);
        player.x += ((player.x - c.x) / d) * (2.55 - d) * 0.6;
        player.z += ((player.z - c.z) / d) * (2.55 - d) * 0.6;
      }
    }
  }

  function stepCarPhysics(car, throttle, steer, handbrake, dt, isPlayer) {
    const T = CAR_TYPES[car.type] || CAR_TYPES.sedan;
    if (car.disabled) throttle = 0;
    car.speed += throttle * T.accel * dt;
    car.speed -= car.speed * (handbrake ? 1.4 : 0.55) * dt;
    if (!throttle) car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), 4 * dt);
    const maxF = T.max, maxR = -T.max * 0.35;
    car.speed = clamp(car.speed, maxR, maxF);
    const grip = clamp(Math.abs(car.speed) / 9, 0, 1);
    const turnRate = T.turn * (handbrake ? 1.7 : 1.0) * grip * (car.speed < 0 ? -1 : 1);
    car.yaw = wrapAngle(car.yaw + steer * turnRate * dt);
    const F = fwd(car.yaw);
    car.x += F.x * car.speed * dt;
    car.z += F.z * car.speed * dt;
    car.stride += dt * car.speed * 0.8;
    const beforeX = car.x, beforeZ = car.z;
    pushOutColliders(car, 2.1);
    if (Math.abs(car.x - beforeX) > 0.01 || Math.abs(car.z - beforeZ) > 0.01) {
      if (Math.abs(car.speed) > 10) car.hp -= 8;
      car.speed *= 0.45;
    }
    clampWorld(car);
    if (isPlayer) { player.x = car.x; player.z = car.z; }
  }

  function steerToward(car, tx, tz, dt, speedMul) {
    const T = CAR_TYPES[car.type] || CAR_TYPES.sedan;
    const dx = tx - car.x, dz = tz - car.z;
    const d = Math.hypot(dx, dz);
    const desired = yawTo(dx, dz);
    const diff = wrapAngle(desired - car.yaw);
    const steer = clamp(diff * 1.6, -1, 1);
    const targetSpeed = T.max * (speedMul || 0.55) * (Math.abs(diff) > 1.2 ? 0.4 : 1);
    const throttle = clamp((targetSpeed - car.speed) / 8, -1, 1);
    stepCarPhysics(car, throttle, -steer, false, dt, false);
    return d;
  }

  /* ==================== СТРЕЛЬБА ==================== */
  function spawnBullet(from, x, y, z, yaw, speed, dmg) {
    const F = fwd(yaw);
    bullets.push({ from, x, y, z, vx: F.x * speed, vz: F.z * speed, life: 1.1, dmg });
  }
  function playerShoot() {
    if (player.mode === 'car' && player.car) {
      const c = player.car, F = fwd(c.yaw);
      spawnBullet('player', c.x + F.x * 2.6, 1.05, c.z + F.z * 2.6, c.yaw, 62, 13);
    } else {
      const F = fwd(player.yaw);
      spawnBullet('player', player.x + F.x * 0.8, 1.45, player.z + F.z * 0.8, player.yaw, 62, 34);
    }
  }
  function damagePlayer(dmg) {
    if (dead) return;
    player.hp -= dmg;
    if (player.hp <= 0) {
      dead = true;
      player.hp = 0;
      sfx('playExplosion');
      if (EL.wasted) EL.wasted.classList.remove('hidden');
      if (EL.wastedInfo) EL.wastedInfo.textContent = 'Ты потерял 15% наличных. Проснёшься дома, в своём поселении.';
    }
  }
  function stepBullets(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
      let kill = b.life <= 0;
      if (!kill) {
        // Стены зданий
        for (const c of colliders) {
          if (b.x > c.minX && b.x < c.maxX && b.z > c.minZ && b.z < c.maxZ && b.y < 9) { kill = true; break; }
        }
      }
      if (!kill && b.from === 'player') {
        // Охранники и рейдер
        for (const g of guards) {
          if (dist2(b.x, b.z, g.x, g.z) < 1.1) {
            g.hp -= b.dmg; kill = true;
            if (g.hp <= 0) onGuardKilled(g);
            break;
          }
        }
        // Сейфы онлайн-поселений
        if (!kill) for (const id of Object.keys(remoteById)) {
          const r = remoteById[id];
          const v = vaultPosOf(r.plotIdx);
          if (dist2(b.x, b.z, v.x, v.z) < 3.2) {
            damageRemoteVault(id, b.dmg); kill = true; break;
          }
        }
        // Машины
        if (!kill) for (const c of cars) {
          if (player.car === c) continue;
          if (dist2(b.x, b.z, c.x, c.z) < 5.2) {
            c.hp -= b.dmg; kill = true;
            if (c.hp <= 0 && !c.disabled) {
              c.disabled = true; c.speed = 0;
              if (c.driver === 'police') { c.driver = 'none'; toast('Полицейская машина выведена из строя!'); }
              sfx('playExplosion');
            }
            break;
          }
        }
      } else if (!kill && (b.from === 'guard' || b.from === 'turret' || b.from === 'raider')) {
        const px = player.x, pz = player.z;
        const rr = player.mode === 'car' ? 5.2 : 1.15;
        if (dist2(b.x, b.z, px, pz) < rr) {
          damagePlayer(b.from === 'turret' ? 5 : 9);
          kill = true;
        }
        if (!kill && b.from === 'raider') {
          for (const g of guards) {
            if (g.kind !== 'own') continue;
            if (dist2(b.x, b.z, g.x, g.z) < 1.1) { g.hp -= b.dmg; kill = true; if (g.hp <= 0) onGuardKilled(g); break; }
          }
        }
      }
      if (kill) bullets.splice(i, 1);
    }
  }
  function onGuardKilled(g) {
    g.dead = true;
    if (g.kind === 'raider') {
      save.cash += 120; save.stats.defended++;
      toast('Рейдер нейтрализован! +$120', 'cyan');
      sfx('playCoin'); persist();
    }
    setTimeout(() => { const idx = guards.indexOf(g); if (idx >= 0) guards.splice(idx, 1); }, 50);
  }

  /* ==================== ПОСЕЛЕНИЯ / РЕЙДЫ ==================== */
  function vaultPosOf(plotIdx) { const p = PLOTS[plotIdx]; return { x: p.x + 5.5, z: p.z + 4.5 }; }
  function housePosOf(plotIdx) { const p = PLOTS[plotIdx]; return { x: p.x - 3.5, z: p.z - 3.5 }; }
  function turretPosOf(plotIdx, i) {
    const p = PLOTS[plotIdx];
    return i === 0 ? { x: p.x - 7.5, z: p.z + 6.5 } : { x: p.x + 7, z: p.z - 7 };
  }
  function hashPlot(id) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return (h % (PLOTS.length - 1)) + 1;
  }
  function decodeSettle(hat) {
    const m = /^rc:(\d+)\.(\d+)\.(\d+)$/.exec(String(hat || ''));
    if (!m) return { house: 0, turrets: 0, vault: 0 };
    return { house: clamp(parseInt(m[1], 10) || 0, 0, 3), turrets: clamp(parseInt(m[2], 10) || 0, 0, 2), vault: clamp(parseInt(m[3], 10) || 0, 0, 99999) };
  }
  function refreshRemotes() {
    const Online = root.SupabaseOnline;
    if (!Online || !Online.getRemotePlayers) { remotes = []; return; }
    let list = [];
    try {
      list = Online.getRemotePlayers(myId()).filter(p =>
        (String(p.pet_id || '').startsWith('rc_car:') || String(p.pet_id || '') === 'rc_foot') &&
        (Number(p.ps99_zone) || 0) === 50);
    } catch (e) { list = []; }
    const nextById = {};
    for (const p of list) {
      const prev = remoteById[p.player_id];
      const carType = String(p.pet_id).startsWith('rc_car:') ? String(p.pet_id).slice(7) : null;
      nextById[p.player_id] = {
        id: p.player_id, nickname: p.nickname || 'Игрок',
        x: Number(p.x) || 0, z: Number(p.z) || 0, yaw: Number(p.yaw) || 0,
        sx: prev ? prev.sx : (Number(p.x) || 0), sz: prev ? prev.sz : (Number(p.z) || 0),
        carType, color: p.hero_outfit || '#F97316',
        settle: decodeSettle(p.hero_hat),
        plotIdx: hashPlot(String(p.player_id))
      };
    }
    remoteById = nextById;
    remotes = Object.values(nextById);
    rebuildColliders();
    // Стражи у чужих поселений рядом с игроком
    for (const r of remotes) {
      if (r.settle.house <= 0) continue;
      const plot = PLOTS[r.plotIdx];
      const dP = Math.hypot(player.x - plot.x, player.z - plot.z);
      const have = guards.filter(g => g.kind === 'rival' && g.remoteId === r.id && !g.dead).length;
      if (dP < 65 && have < r.settle.house) {
        const g = spawnGuard('rival', r.plotIdx, plot.x + rand(-6, 6), plot.z + rand(-6, 6));
        g.remoteId = r.id;
      }
    }
    for (let i = guards.length - 1; i >= 0; i--) {
      const g = guards[i];
      if (g.kind === 'rival' && g.remoteId && !remoteById[g.remoteId]) guards.splice(i, 1);
    }
  }
  function vaultHpMax(r) { return 60 + r.settle.house * 70; }
  function damageRemoteVault(id, dmg) {
    const r = remoteById[id];
    if (!r) return;
    const st = lootedVaults[id] || (lootedVaults[id] = { hp: vaultHpMax(r), until: 0 });
    if (Date.now() < st.until) return;
    st.hp -= dmg;
    if (st.hp > 0) return;
    const loot = Math.min(r.settle.vault, 120 + r.settle.house * 180);
    st.until = Date.now() + 90000;
    st.hp = vaultHpMax(r);
    if (loot <= 0) { toast('Сейф игрока ' + r.nickname + ' пуст.'); return; }
    save.cash += loot;
    save.stats.raids++;
    persist();
    sfx('playCoin');
    toast('Рейд успешен! Лутано у ' + r.nickname + ': $' + loot, 'gold');
    attemptPatchVictim(id, r.settle.house, r.settle.turrets, Math.max(0, r.settle.vault - loot));
    // Стражи разбегаются
    for (const g of guards) if (g.kind === 'rival' && g.remoteId === id) g.hp = -999, onGuardKilled(g);
  }
  function attemptPatchVictim(pid, house, turrets, vault) {
    try {
      const Online = root.SupabaseOnline;
      const cfg = Online && Online.getBrowserConfig ? Online.getBrowserConfig() : null;
      if (!cfg || !cfg.url || !cfg.key || typeof fetch !== 'function') return;
      fetch(cfg.url + '/rest/v1/online_players?player_id=eq.' + encodeURIComponent(pid), {
        method: 'PATCH',
        headers: { apikey: cfg.key, Authorization: 'Bearer ' + cfg.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ hero_hat: 'rc:' + house + '.' + turrets + '.' + vault })
      }).catch(() => {});
    } catch (e) {}
  }

  /* ==================== ИИ ==================== */
  function stepTrafficCar(c, dt) {
    if (c.disabled) return;
    const d = steerToward(c, c.tx, c.tz, dt, 0.42);
    if (d < 5) {
      const t = pickLatticeNear(c.x, c.z, 25, 95);
      c.tx = t.x; c.tz = t.z;
    }
  }
  function stepPolice(dt) {
    const polices = cars.filter(c => c.driver === 'police' && !c.disabled);
    const want = wanted; // 0..5
    const need = want === 0 ? 0 : Math.min(4, want);
    if (polices.length < need) spawnPolice();
    let anyNear = false;
    for (const c of polices) {
      const d = Math.hypot(player.x - c.x, player.z - c.z);
      if (d < 26) anyNear = true;
      const mul = 0.8 + want * 0.035;
      steerToward(c, player.x, player.z, dt, mul);
      if (d < 3.4 && wanted > 0 && !dead) {
        bustMeter += dt * (Math.abs(player.mode === 'car' ? player.car.speed : 0) < 3 ? 1.6 : 0.8);
      }
    }
    if (wanted > 0) {
      if (!anyNear && polices.length === 0) decayT += dt;
      else if (!anyNear) decayT += dt * 0.5;
      if (decayT > 6) { wanted = Math.max(0, wanted - 1); decayT = 0; if (wanted === 0) toast('Розыск снят! Полиция отстала.', 'cyan'); }
    }
    if (bustMeter >= 1.2) doBusted();
  }
  function doBusted() {
    bustMeter = 0;
    const fine = Math.floor(save.cash * 0.2);
    save.cash -= fine;
    save.stats.busted++;
    wanted = 0; decayT = 0;
    for (let i = cars.length - 1; i >= 0; i--) if (cars[i].driver === 'police') cars.splice(i, 1);
    persist();
    sfx('playExplosion');
    toast('Поймали! Штраф $' + fine + '. Розыск снят.', 'violet');
  }
  function stepGuards(dt) {
    for (const g of guards) {
      if (g.dead) continue;
      g.fireCd -= dt; g.retargetT -= dt;
      g.speedK = lerp(g.speedK || 0, 0, Math.min(1, dt * 3));
      let enemy = null, enemyKind = null;
      if (g.kind === 'rival') {
        if (dist2(g.x, g.z, player.x, player.z) < 400) { enemy = player; enemyKind = 'player'; }
      } else if (g.kind === 'own') {
        let best = null, bd = 900;
        for (const o of guards) if (o.kind === 'raider' && !o.dead) { const d = dist2(g.x, g.z, o.x, o.z); if (d < bd) { bd = d; best = o; } }
        if (best) { enemy = best; enemyKind = 'raider'; }
      }
      if (enemy) {
        const tyaw = yawTo(enemy.x - g.x, enemy.z - g.z);
        g.yaw = angleLerp(g.yaw, tyaw, dt * 8);
        if (g.fireCd <= 0) {
          g.fireCd = rand(0.9, 1.4);
          const spread = rand(-0.09, 0.09);
          spawnBullet(enemyKind === 'player' ? 'guard' : 'guard', g.x, 1.45, g.z, g.yaw + spread, 55, 9);
        }
        continue;
      }
      // Патруль
      if (g.retargetT <= 0) {
        g.retargetT = rand(2, 5);
        const home = g.kind === 'raider' ? vaultPosOf(0) : PLOTS[g.plotIdx];
        g.tx = home.x + rand(-7, 7); g.tz = home.z + rand(-7, 7);
      }
      const dx = g.tx - g.x, dz = g.tz - g.z, d = Math.hypot(dx, dz);
      if (d > 0.6) {
        g.x += (dx / d) * 2.3 * dt; g.z += (dz / d) * 2.3 * dt;
        g.yaw = yawTo(dx, dz); g.stride += dt * 4;
        g.speedK = lerp(g.speedK || 0, 0.45, Math.min(1, dt * 6));
      }
    }
  }
  function stepTurrets(dt) {
    // Свои турели — по рейдерам у своего участка
    for (let i = 0; i < save.turrets; i++) {
      const tp = turretPosOf(0, i);
      let best = null, bd = 32 * 32;
      for (const g of guards) if (g.kind === 'raider' && !g.dead) { const d = dist2(tp.x, tp.z, g.x, g.z); if (d < bd) { bd = d; best = g; } }
      if (best) {
        best.fireCdTurret = (best.fireCdTurret || 0);
        const key = 'ownTurretCd' + i;
        turretState[key] = (turretState[key] || 0) - dt;
        if (turretState[key] <= 0) {
          turretState[key] = 0.34;
          spawnBullet('turret', tp.x, 1.6, tp.z, yawTo(best.x - tp.x, best.z - tp.z) + rand(-0.05, 0.05), 70, 10);
        }
        turretYaw[0] = angleLerp(turretYaw[0] || 0, yawTo(best.x - tp.x, best.z - tp.z), dt * 10);
      }
    }
    // Турели чужих поселений — по игроку
    for (const id of Object.keys(remoteById)) {
      const r = remoteById[id];
      for (let i = 0; i < r.settle.turrets; i++) {
        const tp = turretPosOf(r.plotIdx, i);
        const key = id + ':' + i;
        turretState[key] = (turretState[key] || 0) - dt;
        if (dist2(tp.x, tp.z, player.x, player.z) < 28 * 28) {
          turretYaw[key] = angleLerp(turretYaw[key] || 0, yawTo(player.x - tp.x, player.z - tp.z), dt * 10);
          if (turretState[key] <= 0) {
            turretState[key] = 0.85;
            spawnBullet('turret', tp.x, 1.6, tp.z, turretYaw[key] + rand(-0.07, 0.07), 60, 6);
          }
        }
      }
    }
  }
  const turretState = {}, turretYaw = {};
  function stepRaiderEvent(dt) {
    raiderT -= dt;
    if (raiderT > 0) return;
    raiderT = rand(55, 85);
    if (save.house < 1 || save.vault < 80 || dead) return;
    const p0 = PLOTS[0];
    const sp = pickLatticeNear(p0.x, p0.z, 38, 55);
    const g = spawnGuard('raider', 0, sp.x, sp.z);
    g.tx = vaultPosOf(0).x; g.tz = vaultPosOf(0).z;
    g.channelT = 0;
    toast('Рейдер атакует твоё поселение!', 'violet');
    sfx('playExplosion');
  }
  function stepRaider(g, dt) {
    const v = vaultPosOf(0);
    const d = Math.hypot(g.x - v.x, g.z - v.z);
    if (d > 2.2) {
      g.x += ((v.x - g.x) / d) * 4.2 * dt;
      g.z += ((v.z - g.z) / d) * 4.2 * dt;
      g.yaw = yawTo(v.x - g.x, v.z - g.z);
      g.stride += dt * 7;
      g.speedK = lerp(g.speedK || 0, 0.85, Math.min(1, dt * 6));
      g.crouchK = lerp(g.crouchK || 0, 0, Math.min(1, dt * 5));
      // Турели/стражи бьют по рейдеру; рейдер отстреливается по своим стражам
      g.fireCd -= dt;
      let target = null, bd = 20 * 20;
      for (const o of guards) if (o.kind === 'own' && !o.dead) { const dd = dist2(g.x, g.z, o.x, o.z); if (dd < bd) { bd = dd; target = o; } }
      if (target && g.fireCd <= 0) {
        g.fireCd = rand(1.0, 1.5);
        spawnBullet('raider', g.x, 1.45, g.z, yawTo(target.x - g.x, target.z - g.z), 55, 9);
      }
    } else {
      g.crouchK = lerp(g.crouchK || 0, 1, Math.min(1, dt * 5));
      g.channelT = (g.channelT || 0) + dt;
      if (g.channelT >= 2.5) {
        const stolen = Math.min(save.vault, 60 + Math.floor(save.vault * 0.25));
        save.vault -= stolen;
        persist();
        toast('Рейдер унёс из сейфа $' + stolen + '!', 'violet');
        g.dead = true;
        const idx = guards.indexOf(g); if (idx >= 0) guards.splice(idx, 1);
      }
    }
  }

  /* ==================== ОГРАБЛЕНИЯ / ЭКОНОМИКА ==================== */
  const robSpots = [];
  function initRobSpots() {
    robSpots.length = 0;
    if (!LAYOUT) return;
    robSpots.push({ name: 'Банк', x: LAYOUT.bank.pointX, z: LAYOUT.bank.pointZ, reward: 650, time: 5, cd: 0 });
    for (const s of LAYOUT.shops) robSpots.push({ name: s.name, x: s.pointX, z: s.pointZ, reward: s.reward, time: 3.5, cd: 0 });
  }
  function stepRobbery(dt) {
    for (const s of robSpots) if (s.cd > 0) s.cd -= dt;
    robTarget = null;
    if (player.mode !== 'foot' || dead) { robProgress = 0; return; }
    for (const s of robSpots) {
      if (s.cd > 0) continue;
      if (dist2(player.x, player.z, s.x, s.z) < 10.2) {
        robTarget = s;
        robProgress += dt;
        if (robProgress >= s.time) {
          s.cd = 45;
          robProgress = 0;
          save.cash += s.reward;
          save.stats.robberies++;
          wanted = Math.min(5, wanted + 2);
          decayT = 0;
          persist();
          sfx('playCoin');
          toast('' + s.name + ' ограблен! +$' + s.reward + ' • Розыск: ' + wanted + '/5', 'gold');
        }
        break;
      }
    }
    if (!robTarget) robProgress = 0;
  }
  function stepIncome(dt) {
    incomeT += dt;
    if (incomeT >= 20) {
      incomeT = 0;
      if (save.house > 0) {
        const gain = save.house * 20 + save.turrets * 10;
        save.vault += gain;
        persist();
      }
    }
    // Депозит сейфа у своего хранилища
    if (save.vault > 0 && player.mode === 'foot' && !dead) {
      const v = vaultPosOf(0);
      if (dist2(player.x, player.z, v.x, v.z) < 30) {
        save.cash += save.vault;
        toast('Из сейфа: +$' + save.vault, 'cyan');
        save.vault = 0;
        sfx('playCoin');
        persist();
      }
    }
  }

  /* ==================== ДЕЙСТВИЯ / ПАНЕЛЬ ==================== */
  function doJump() {
    if (!active || paused || panelOpen || dead || !player) return;
    if (player.mode !== 'foot' || !player.grounded) return;
    player.grounded = false;
    player.pvy = 9.8;
    player.crouchT = false;
  }
  function interact() {
    if (!active || paused || panelOpen || dead) return;
    if (player.mode === 'foot') {
      let best = null, bd = 20;
      for (const c of cars) {
        if (c.driver === 'police' || c.disabled) continue;
        const d = dist2(player.x, player.z, c.x, c.z);
        // не садиться в чужую только что занятую игроком машину — все свободные можно
        if (d < bd) { bd = d; best = c; }
      }
      if (best) {
        if (best.driver === 'traffic') { best.wasTraffic = true; toast('Машина занята! +1 звезда'); wanted = Math.min(5, wanted + 1); }
        best.driver = 'player';
        player.mode = 'car';
        player.car = best;
        sfx('playClick');
        return;
      }
      toast('Рядом нет свободной машины', 'violet');
    } else {
      const c = player.car;
      if (!c) return;
      const R = { x: Math.cos(c.yaw), z: -Math.sin(c.yaw) };
      player.mode = 'foot';
      player.car = null;
      player.x = c.x + R.x * 2.6;
      player.z = c.z + R.z * 2.6;
      pushOutColliders(player, 0.55);
      c.speed = 0;
      c.driver = c.wasTraffic ? 'traffic' : 'none';
      if (c.driver === 'traffic') { const t = pickLatticeNear(c.x, c.z, 25, 90); c.tx = t.x; c.tz = t.z; }
      sfx('playClick');
    }
  }
  function buyHouse() {
    if (save.house >= 3) { toast('Поселение уже максимального уровня'); return; }
    const cost = HOUSE_COST[save.house];
    if (save.cash < cost) { toast('Не хватает: нужно $' + cost); return; }
    save.cash -= cost; save.house++;
    persist(); sfx('playCoin');
    toast('Уровень поселения повышен до ' + save.house + '!', 'gold');
    rebuildColliders(); updatePanel();
  }
  function buyTurret() {
    if (save.turrets >= 2) { toast('Турели уже стоят (макс. 2)'); return; }
    const cost = TURRET_COST[save.turrets];
    if (save.cash < cost) { toast('Не хватает: нужно $' + cost); return; }
    save.cash -= cost; save.turrets++;
    persist(); sfx('playCoin');
    toast('Турель установлена! Она защищает твой сейф.', 'cyan');
    updatePanel();
  }
  function buyWall() {
    if (save.walls) { toast('Стены уже построены'); return; }
    if (save.cash < WALL_COST) { toast('Не хватает: нужно $' + WALL_COST); return; }
    save.cash -= WALL_COST; save.walls = 1;
    persist(); sfx('playCoin');
    toast('Забор вокруг поселения построен!', 'cyan');
    updatePanel();
  }
  function garageButtons() {
    const box = EL.garageList;
    if (!box) return;
    box.innerHTML = '';
    for (const type of ['sedan', 'sport', 'suv', 'truck']) {
      const T = CAR_TYPES[type];
      const owned = save.ownedCars.includes(type);
      const current = save.curCar === type;
      const b = root.document.createElement('button');
      b.className = 'rc-shop-btn' + (current ? ' active' : '');
      b.textContent = T.name + (current ? ' • выбрана' : owned ? ' • выбрать' : ' • купить $' + T.cost);
      b.addEventListener('click', () => {
        if (!owned) {
          if (save.cash < T.cost) { toast('Не хватает: нужно $' + T.cost); return; }
          save.cash -= T.cost; save.ownedCars.push(type);
          toast('Куплена машина: ' + T.name + '!', 'gold');
        }
        save.curCar = type;
        ensureGarageCar();
        persist(); sfx('playCoin');
        updatePanel(); garageButtons();
      });
      box.appendChild(b);
    }
  }
  function updatePanel() {
    if (EL.houseInfo) EL.houseInfo.textContent = save.house >= 3 ? 'Макс. уровень' : 'След. уровень: $' + HOUSE_COST[save.house];
    if (EL.turretInfo) EL.turretInfo.textContent = save.turrets >= 2 ? 'Стоят 2/2' : 'След. турель: $' + TURRET_COST[save.turrets];
    if (EL.wallInfo) EL.wallInfo.textContent = save.walls ? 'Построены' : 'Стены: $' + WALL_COST;
    if (EL.panelCash) EL.panelCash.textContent = '$' + save.cash;
  }
  function setPanel(open) {
    panelOpen = open;
    if (EL.panel) EL.panel.classList.toggle('hidden', !open);
    if (open) { updatePanel(); garageButtons(); }
  }
  function setPaused(p) {
    paused = p;
    if (EL.pauseOverlay) EL.pauseOverlay.classList.toggle('hidden', !p);
    if (EL.pauseBtn) EL.pauseBtn.innerHTML = p ? SVG_PLAY : SVG_PAUSE;
  }

  /* ==================== ГЛАВНЫЙ ШАГ ==================== */
  function step(dt) {
    animT += dt;
    fireCd -= dt;
    // Игрок
    if (!dead) {
      if (player.mode === 'foot') {
        stepPlayerFoot(dt);
      } else if (player.car) {
        const ax = inputAxes();
        const throttle = ax.z;
        const steer = -ax.x; // D → вправо
        const hb = keys.Space;
        stepCarPhysics(player.car, throttle, steer, hb, dt, true);
        if (Math.abs(player.car.speed) > 2.5 && Math.abs(throttle) > 0.1) {
          camYaw = angleLerp(camYaw, player.car.yaw, dt * 3.2);
        }
        player.yaw = player.car.yaw;
      }
      if (firingNow() && fireCd <= 0) {
        fireCd = player.mode === 'car' ? 0.16 : 0.14;
        playerShoot();
      }
    }
    // Транспорт ИИ
    for (const c of cars) {
      if (c.driver === 'traffic') stepTrafficCar(c, dt);
      else if (c.driver === 'none' && c.speed !== 0) stepCarPhysics(c, 0, 0, false, dt, false);
    }
    // Столкновения машин между собой (мягко)
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j];
      const d2 = dist2(a.x, a.z, b.x, b.z);
      if (d2 < 9 && d2 > 0.0001) {
        const d = Math.sqrt(d2), push = (3 - d) * 0.5;
        const dx = (b.x - a.x) / d, dz = (b.z - a.z) / d;
        a.x -= dx * push; a.z -= dz * push;
        b.x += dx * push; b.z += dz * push;
        if (Math.abs(a.speed) > 12 || Math.abs(b.speed) > 12) { a.hp -= 4; b.hp -= 4; a.speed *= 0.7; b.speed *= 0.7; }
      }
    }
    stepPolice(dt);
    stepGuards(dt);
    for (const g of guards) if (g.kind === 'raider' && !g.dead) stepRaider(g, dt);
    stepTurrets(dt);
    stepRaiderEvent(dt);
    stepBullets(dt);
    stepRobbery(dt);
    stepIncome(dt);
    // Сглаживание удалённых игроков
    for (const r of remotes) {
      const ox = r.sx, oz = r.sz;
      r.sx = lerp(r.sx, r.x, Math.min(1, dt * 6));
      r.sz = lerp(r.sz, r.z, Math.min(1, dt * 6));
      const movedR = Math.hypot(r.sx - ox, r.sz - oz);
      r.stride = (r.stride || 0) + movedR * 1.5;
      r.speedK = clamp(movedR / Math.max(dt, 0.001) / 8, 0, 1);
    }
    remoteT -= dt;
    if (remoteT <= 0) { remoteT = 0.9; refreshRemotes(); }
    // Перезапуск своих охранников
    if (save.house >= 1 && guards.filter(g => g.kind === 'own' && !g.dead).length < 2) {
      ownGuardRespawnT -= dt;
      if (ownGuardRespawnT <= 0) {
        ownGuardRespawnT = 4;
        spawnGuard('own', 0, PLOTS[0].x + rand(-5, 5), PLOTS[0].z + rand(-2, 6));
      }
    }
    if (player.hp < 100 && !dead) player.hp = Math.min(100, player.hp + dt * 1.2);
    tipsT -= dt;
    if (tipsT <= 0) { tipsT = 11; tipIdx++; }
    hudT -= dt;
    if (hudT <= 0) { hudT = 0.15; updateHud(); }
  }
  let ownGuardRespawnT = 0;

  /* ==================== РЕНДЕР ==================== */
  function drawHeroRig(rig, x, z, yaw, anim) {
    const a = anim || {};
    const stride = a.stride || 0;
    const speedK = clamp(a.speedK || 0, 0, 1);
    const aimK = clamp(a.aimK || 0, 0, 1);
    const crouchK = clamp(a.crouchK || 0, 0, 1);
    const airK = clamp(a.airK || 0, 0, 1);
    const yOff = a.yOff || 0;
    const phase = a.phase || 0;
    const sw = Math.sin(stride);
    const bob = Math.abs(Math.sin(stride)) * 0.075 * speedK + Math.sin(visT * 1.7 + phase) * 0.014 * (1 - speedK) * (1 - crouchK);
    const bodyY = bob - 0.44 * crouchK + yOff;
    const pitch = -0.20 * speedK * (1 - crouchK * 0.5) - 0.34 * crouchK - 0.05 * aimK;
    const roll = sw * 0.045 * speedK * (1 - crouchK);
    Mat4.fromTRS(matBody, x, bodyY, z, pitch, yaw, roll, 1, 1, 1);
    const part = (mesh, ox, oy, oz, rx, ry, rz) => {
      Mat4.fromTRS(matChild, ox, oy, oz, rx, ry, rz, 1, 1, 1);
      Mat4.multiply(matPart, matBody, matChild);
      renderer.drawMesh(mesh, matPart);
    };
    const legAmp = 0.95 * speedK;
    let legL = lerp(sw * legAmp, 0.95, crouchK);
    let legR = lerp(-sw * legAmp, 0.5, crouchK);
    if (speedK > 0.05) { const waddle = sw * 0.28 * crouchK; legL += waddle; legR -= waddle; }
    legL = lerp(legL, 0.6, airK);
    legR = lerp(legR, -0.45, airK);
    let armL = lerp(-sw * 0.8 * speedK, 0.55, crouchK);
    armL = lerp(armL, 0.95, aimK);
    let armR = lerp(sw * 0.8 * speedK, 0.5, crouchK);
    armR = lerp(armR, 1.35, aimK);
    armL = lerp(armL, 0.25, airK);
    armR = lerp(armR, -0.2, airK);
    part(rig.legL, -0.13, 1.0, 0, legL, 0, 0);
    part(rig.legR, 0.13, 1.0, 0, legR, 0, 0);
    part(rig.armL, -0.33, 1.66, 0, armL, 0, 0.5 * aimK - 0.55 * airK);
    part(rig.armR, 0.33, 1.66, 0, armR, 0, -0.12 * aimK + 0.4 * airK);
    renderer.drawMesh(rig.body, matBody);
  }
  function drawHpBar(x, z, y, frac) {
    const w = 1.25;
    Mat4.fromTRS(matChild, x, y, z, 0, camYaw + Math.PI, 0, w, 0.14, 0.1);
    renderer.drawMesh(built.hpRed, matChild);
    Mat4.fromTRS(matChild, x - (-Math.sin(camYaw + Math.PI)) * 0, y, z, 0, camYaw + Math.PI, 0, 1, 1, 1);
    // Зелёная полоса поверх, обрезанная масштабом
    const fw = Math.max(0.001, w * clamp(frac, 0, 1));
    Mat4.fromTRS(matChild, x, y, z, 0, camYaw + Math.PI, 0, fw, 0.14, 0.12);
    renderer.drawMesh(built.hpGreen, matChild);
  }
  function drawMarker(mark, x, z, bobPhase) {
    Mat4.fromTRS(matChild, x, 0, z, 0, 0, 0, 1, 1, 1);
    renderer.drawMesh(mark.ring, matChild);
    const by = 3.1 + Math.sin(animT * 2.2 + bobPhase) * 0.35;
    Mat4.fromTRS(matChild, x, by, z, 0, animT * 1.6 + bobPhase, 0, 1, 1, 1);
    renderer.drawMesh(mark.gem, matChild);
  }
  function drawSettlement(plotIdx, house, turrets, walls, vaultAlive) {
    const hp = housePosOf(plotIdx), p = PLOTS[plotIdx];
    if (house >= 1) {
      Mat4.fromTRS(matChild, hp.x, 0, hp.z, 0, 0, 0, 1, 1, 1);
      renderer.drawMesh(house === 1 ? built.house1 : house === 2 ? built.house2 : built.house3, matChild);
    }
    if (walls && house >= 1) {
      const offs = [[-9, 0, 0], [9, 0, 0], [0, -9, Math.PI / 2], [0, 9, Math.PI / 2]];
      for (const [ox, oz, ry] of offs) {
        Mat4.fromTRS(matChild, p.x + ox, 0, p.z + oz, 0, ry, 0, 1, 1, 1);
        renderer.drawMesh(built.wallSeg, matChild);
      }
    }
    // Турели повёрнуты условным yaw из turretYaw
    for (let i = 0; i < turrets; i++) {
      const tp = turretPosOf(plotIdx, i);
      const yaw = plotIdx === 0 ? (turretYaw[0] || 0) : 0.6 + i * 1.8;
      Mat4.fromTRS(matChild, tp.x, 0, tp.z, 0, yaw, 0, 1, 1, 1);
      renderer.drawMesh(built.turret, matChild);
    }
    const v = vaultPosOf(plotIdx);
    if (vaultAlive) {
      Mat4.fromTRS(matChild, v.x, 0, v.z, 0, Math.PI, 0, 1, 1, 1);
      renderer.drawMesh(built.vault, matChild);
    }
  }
  function render() {
    if (!built || !renderer) return;
    const px = player.x, pz = player.z;
    const F = fwd(camYaw);
    const dist = player.mode === 'car' ? 11 : 8.5;
    const pyOff = player.py || 0;
    const eye = [px - F.x * dist * Math.cos(camPitch), 1.6 + dist * Math.sin(camPitch) + pyOff * 0.55, pz - F.z * dist * Math.cos(camPitch)];
    const target = [px + F.x * 5, 1.35 + pyOff * 0.45, pz + F.z * 5];
    renderer.beginFrame(eye, target, visT);
    renderer.drawMesh(built.city, matI);
    // Своё поселение
    drawSettlement(0, save.house, save.turrets, save.walls, true);
    Mat4.fromTRS(matChild, vaultPosOf(0).x, 0, vaultPosOf(0).z, 0, Math.PI, 0, 1, 1, 1);
    // (сейф уже нарисован в drawSettlement)
    // Чужие поселения
    for (const r of remotes) {
      const plot = PLOTS[r.plotIdx];
      if (Math.hypot(px - plot.x, pz - plot.z) > 130) continue;
      const st = lootedVaults[r.id];
      const vaultAlive = !(st && Date.now() < st.until);
      drawSettlement(r.plotIdx, r.settle.house, r.settle.turrets, false, vaultAlive && r.settle.house > 0);
      if (r.settle.house > 0 && vaultAlive) drawMarker(built.markRed, vaultPosOf(r.plotIdx).x, vaultPosOf(r.plotIdx).z, r.plotIdx);
    }
    // Маркеры целей
    if (LAYOUT) {
      drawMarker(built.markOrange, LAYOUT.garage.pointX, LAYOUT.garage.pointZ, 1);
      drawMarker(built.markBlue, PLOTS[0].x, PLOTS[0].z, 2);
      for (const s of robSpots) {
        if (s.cd > 0) continue;
        drawMarker(built.markGreen, s.x, s.z, s.x);
        Mat4.fromTRS(matChild, s.x, 0, s.z - 1.6, 0, animT * 2, 0, 1, 1, 1);
        renderer.drawMesh(built.moneyBag, matChild);
      }
    }
    // Машины
    for (const c of cars) {
      Mat4.fromTRS(matChild, c.x, 0, c.z, 0, c.yaw, c.disabled ? 0.06 : 0, 1, 1, 1);
      renderer.drawMesh(built.getCarMesh(c.type, c.color), matChild);
    }
    // Удалённые игроки
    for (const r of remotes) {
      if (r.carType && CAR_TYPES[r.carType]) {
        Mat4.fromTRS(matChild, r.sx, 0, r.sz, 0, r.yaw, 0, 1, 1, 1);
        renderer.drawMesh(built.getCarMesh(r.carType, r.carType === 'police' ? r.color : r.color), matChild);
      } else {
        drawHeroRig(built.heroRemote, r.sx, r.sz, r.yaw, { stride: r.stride || 0, speedK: r.speedK || 0, phase: r.id.length });
      }
    }
    // Герои: стражники и рейдер
    for (const g of guards) {
      if (g.dead) continue;
      const rig = g.kind === 'own' ? built.heroOwn : g.kind === 'raider' ? built.heroRaider : built.heroRival;
      const aiming = (g.kind === 'rival' && dist2(g.x, g.z, player.x, player.z) < 400) ||
        (g.kind === 'raider' && guards.some(o => o.kind === 'own' && !o.dead && dist2(g.x, g.z, o.x, o.z) < 400)) ||
        (g.kind === 'own' && guards.some(o => o.kind === 'raider' && !o.dead && dist2(g.x, g.z, o.x, o.z) < 900));
      drawHeroRig(rig, g.x, g.z, g.yaw, { stride: g.stride, speedK: g.speedK || 0, aimK: aiming ? 1 : 0, crouchK: g.crouchK || 0, phase: g.phase || 0 });
      if (g.hp < 100) drawHpBar(g.x, g.z, 2.35, g.hp / 100);
    }
    // Игрок
    if (player.mode === 'foot' && !dead) {
      drawHeroRig(built.heroPlayer, player.x, player.z, player.yaw, { stride: player.stride, speedK: player.speedK || 0, aimK: player.aimK || 0, crouchK: Math.max(player.crouchK || 0, player.landDip || 0), airK: player.airK || 0, yOff: player.py || 0, phase: 0 });
    }
    // Пули
    for (const b of bullets) {
      const yaw = Math.atan2(-b.vx, -b.vz);
      Mat4.fromTRS(matChild, b.x, b.y, b.z, 0, yaw, 0, 1, 1, 1);
      renderer.drawMesh(b.from === 'player' || b.from === 'turret' ? built.bulletP : built.bulletE, matChild);
    }
    renderer.endFrame();
  }

  /* ==================== HUD ==================== */
  const TIPS = [
    'Ограбь банк (зелёный маркер) — но будет розыск!',
    'Нажми F рядом с машиной, чтобы сесть за руль',
    'Кнопка «База» — строй дом, турели и гараж',
    'Доход поселения падает в сейф — забери у него',
    'Сейфы чужих поселений видны по красным маркерам — рейди их!',
    'Уходи от полиции: розыск гаснет, если тебя не видят',
    '[C] — присесть: идёшь медленнее, но ниже и скрытнее'
  ];
  let hudCache = {};
  function setText(el, key, val) { if (el && hudCache[key] !== val) { hudCache[key] = val; el.textContent = val; } }
  function updateHud() {
    if (!player) return;
    setText(EL.cash, 'cash', '$' + save.cash);
    if (hudCache.wanted !== wanted && EL.wanted) {
      hudCache.wanted = wanted;
      let sh = '';
      for (let i = 0; i < 5; i++) sh += '<svg class="rc-star' + (i < wanted ? ' on' : '') + '" viewBox="0 0 24 24"><use href="#rc-ic-star"/></svg>';
      EL.wanted.innerHTML = sh;
      EL.wanted.classList.toggle('hot', wanted > 0);
    }
    setText(EL.settle, 'settle', 'Уровень ' + save.house + ' • Сейф $' + save.vault);
    const hpw = Math.round(clamp(player.hp, 0, 100)) + '%';
    if (hudCache.hpw !== hpw && EL.hpFill) { hudCache.hpw = hpw; EL.hpFill.style.width = hpw; }
    try {
      const Online = root.SupabaseOnline;
      const cnt = Online && Online.getStatus ? (Online.getStatus().onlineCount || 0) + 1 : 1;
      setText(EL.online, 'online', '' + cnt);
    } catch (e) {}
    setText(EL.tip, 'tip', TIPS[tipIdx % TIPS.length]);
    // Подсказка-контекст и прогресс
    let prompt = '';
    if (robTarget) {
      prompt = robTarget.name + ' • ограбление…';
    } else if (bustMeter > 0.02) {
      prompt = 'ПОЛИЦИЯ РЯДОМ — уезжай!';
    } else if (player.mode === 'foot') {
      let nearCar = false;
      for (const c of cars) if (c.driver !== 'police' && !c.disabled && dist2(player.x, player.z, c.x, c.z) < 20) { nearCar = true; break; }
      if ((player.crouchK || 0) > 0.5) prompt = 'Присед включён [C] — встать';
      else if (nearCar) prompt = '[F] Сесть в машину • [C] Присесть';
      else if (Math.hypot(player.x - LAYOUT.garage.pointX, player.z - LAYOUT.garage.pointZ) < 8) prompt = 'Гараж: [B] База — машины и постройки';
    } else {
      prompt = '[F] Выйти из машины • Пробел — ручник';
    }
    setText(EL.prompt, 'prompt', prompt);
    const prog = robTarget ? clamp(robProgress / robTarget.time, 0, 1) : bustMeter > 0.02 ? bustMeter / 1.2 : 0;
    if (EL.progWrap) EL.progWrap.classList.toggle('hidden', prog <= 0);
    if (EL.progFill) EL.progFill.style.width = Math.round(prog * 100) + '%';
    const em = player.mode === 'car' ? 'person' : 'car';
    if (EL.enterBtn && hudCache.em !== em) { hudCache.em = em; EL.enterBtn.innerHTML = em === 'car' ? SVG_CAR : SVG_PERSON; }
    if (EL.crouchBtn) EL.crouchBtn.classList.toggle('active', (player.crouchK || 0) > 0.5);
  }

  /* ==================== ВВОД: СОБЫТИЯ ==================== */
  function setupDom() {
    EL.screen = $('rcScreen'); EL.cash = $('rcCash'); EL.wanted = $('rcWanted');
    EL.hpFill = $('rcHpFill'); EL.settle = $('rcSettle'); EL.online = $('rcOnline');
    EL.prompt = $('rcPrompt'); EL.tip = $('rcTip');
    EL.progWrap = $('rcProgressWrap'); EL.progFill = $('rcProgressFill');
    EL.panel = $('rcPanel'); EL.pauseOverlay = $('rcPauseOverlay'); EL.wasted = $('rcWasted'); EL.wastedInfo = $('rcWastedInfo');
    EL.houseInfo = $('rcHouseInfo'); EL.turretInfo = $('rcTurretInfo'); EL.wallInfo = $('rcWallInfo'); EL.panelCash = $('rcPanelCash');
    EL.garageList = $('rcGarageList');
    EL.pauseBtn = $('btnRcPause'); EL.enterBtn = $('btnRcEnter'); EL.crouchBtn = $('btnRcCrouch');
    EL.joyBase = $('rcJoyBase'); EL.joyKnob = $('rcJoyKnob');
    const bind = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
    bind('btnRcBack', () => { sfx('playClick'); if (hostApi) hostApi.returnToHub(); });
    bind('btnRcPause', () => { sfx('playClick'); setPaused(!paused); });
    bind('btnRcResume', () => { sfx('playClick'); setPaused(false); });
    bind('btnRcQuit2', () => { sfx('playClick'); if (hostApi) hostApi.returnToHub(); });
    bind('btnRcBuildOpen', () => { sfx('playClick'); setPanel(true); });
    bind('btnRcPanelClose', () => { sfx('playClick'); setPanel(false); });
    bind('btnRcHouse', () => buyHouse());
    bind('btnRcTurret', () => buyTurret());
    bind('btnRcWall', () => buyWall());
    bind('btnRcRespawn', () => {
      const fine = Math.floor(save.cash * 0.15);
      save.cash -= fine; persist();
      dead = false;
      player.hp = 100;
      player.mode = 'foot'; player.car = null;
      player.x = PLOTS[0].x; player.z = PLOTS[0].z + 6;
      wanted = 0; bustMeter = 0;
      for (let i = cars.length - 1; i >= 0; i--) if (cars[i].driver === 'police') cars.splice(i, 1);
      if (EL.wasted) EL.wasted.classList.add('hidden');
      toast('Ты очнулся дома. Штраф $' + fine, 'cyan');
    });
    bind('btnRcEnter', () => interact());
    bind('btnRcCrouch', () => { if (player && player.mode === 'foot') player.crouchT = !player.crouchT; });
    const jb2 = $('btnRcJump');
    if (jb2) jb2.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); doJump(); });
    const layer = $('rcTouchLayer');
    if (layer) {
      layer.addEventListener('pointerdown', e => {
        if (!active || paused || panelOpen || dead) return;
        const w = root.innerWidth || 9999;
        if (e.clientX < w * 0.38 && joy.id === null) {
          joy.id = e.pointerId;
          if (EL.joyBase) { EL.joyBase.style.left = (e.clientX - 55) + 'px'; EL.joyBase.style.top = (e.clientY - 55) + 'px'; EL.joyBase.classList.remove('hidden'); }
          if (EL.joyKnob) { EL.joyKnob.style.left = (e.clientX - 26) + 'px'; EL.joyKnob.style.top = (e.clientY - 26) + 'px'; EL.joyKnob.classList.remove('hidden'); }
        } else if (camDrag.id === null) {
          camDrag.id = e.pointerId; camDrag.sx = e.clientX; camDrag.sy = e.clientY;
          camDrag.lx = e.clientX; camDrag.ly = e.clientY; camDrag.t = visT; camDrag.moved = 0;
        }
      });
      layer.addEventListener('pointermove', e => {
        if (e.pointerId === joy.id) {
          const cx = parseFloat((EL.joyBase && EL.joyBase.style.left) || '0') + 55;
          const cy = parseFloat((EL.joyBase && EL.joyBase.style.top) || '0') + 55;
          let dx = e.clientX - cx, dy = e.clientY - cy;
          const len = Math.hypot(dx, dy);
          if (len > 48) { dx = (dx / len) * 48; dy = (dy / len) * 48; }
          joy.dx = dx / 48; joy.dy = dy / 48;
          if (EL.joyKnob) { EL.joyKnob.style.left = (cx + dx - 26) + 'px'; EL.joyKnob.style.top = (cy + dy - 26) + 'px'; }
        } else if (e.pointerId === camDrag.id) {
          const dx = e.clientX - camDrag.lx, dy = e.clientY - camDrag.ly;
          camDrag.lx = e.clientX; camDrag.ly = e.clientY;
          camDrag.moved += Math.abs(dx) + Math.abs(dy);
          camYaw -= dx * 0.005;
          camPitch = clamp(camPitch + dy * 0.0035, 0.12, 1.05);
        }
      });
      const up = e => {
        if (e.pointerId === joy.id) {
          joy.id = null; joy.dx = 0; joy.dy = 0;
          if (EL.joyBase) EL.joyBase.classList.add('hidden');
          if (EL.joyKnob) EL.joyKnob.classList.add('hidden');
        }
        if (e.pointerId === camDrag.id) {
          if (active && !paused && !panelOpen && !dead && visT - camDrag.t < 0.35 && camDrag.moved < 12) {
            fireCd = 0;
            if (player && player.mode === 'foot') player.yaw = camYaw;
            playerShoot();
            fireCd = 0.16;
          }
          camDrag.id = null;
        }
      };
      layer.addEventListener('pointerup', up);
      layer.addEventListener('pointercancel', up);
    }
  }
  function bindKeys() {
    if (!root.addEventListener || bindKeys.done) return;
    bindKeys.done = true;
    root.addEventListener('keydown', e => {
      if (!active) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      keys[e.code] = true;
      if (e.repeat) return;
      if (e.code === 'KeyF') interact();
      else if (e.code === 'KeyC') { if (player && player.mode === 'foot') player.crouchT = !player.crouchT; }
      else if (e.code === 'Space') doJump();
      else if (e.code === 'KeyB') { sfx('playClick'); setPanel(!panelOpen); }
      else if (e.code === 'KeyP') setPaused(!paused);
      else if (e.code === 'Escape') {
        if (panelOpen) setPanel(false);
        else if (paused) setPaused(false);
        else if (!dead) setPaused(true);
        else if (hostApi) hostApi.returnToHub();
      }
    });
    root.addEventListener('keyup', e => { keys[e.code] = false; });
    try {
      root.document && root.document.addEventListener &&
        root.document.addEventListener('visibilitychange', () => {
          if (active && !paused && !dead && root.document.hidden) setPaused(true);
        });
    } catch (e) {}
  }

  /* ==================== HOST API ==================== */
  function init(api) {
    hostApi = api;
    if (api && api.getRenderer && !renderer) { try { renderer = api.getRenderer(); } catch (e) {} }
    loadSave();
    initRobSpots();
    setupDom();
    bindKeys();
  }
  function start() {
    active = true;
    if (!renderer && hostApi && hostApi.getRenderer) { try { renderer = hostApi.getRenderer(); } catch (e) {} }
    if (EL.screen) EL.screen.classList.remove('hidden');
    ensureBuilt();
    applyAtmosphere();
    player = { x: 3, z: 20, yaw: 0, hp: 100, mode: 'foot', car: null, stride: 0, crouchT: false, crouchK: 0, speedK: 0, aimK: 0, py: 0, pvy: 0, grounded: true, airK: 0, landDip: 0 };
    camYaw = 0; camPitch = 0.42;
    wanted = 0; bustMeter = 0; decayT = 0; incomeT = 19; raiderT = 45; remoteT = 0;
    robProgress = 0; robTarget = null; fireCd = 0; fireHeld = false;
    ownGuardRespawnT = 0;
    dead = false; paused = false; panelOpen = false;
    if (EL.wasted) EL.wasted.classList.add('hidden');
    if (EL.pauseOverlay) EL.pauseOverlay.classList.add('hidden');
    if (EL.panel) EL.panel.classList.add('hidden');
    if (EL.pauseBtn) EL.pauseBtn.innerHTML = SVG_PAUSE;
    for (const k of Object.keys(keys)) keys[k] = false;
    spawnWorld();
    refreshRemotes();
    hudCache = {};
    updateHud();
    toast('Rob City: ограбь банк, построй поселение и рейди других игроков!', 'gold');
  }
  function stop() {
    active = false;
    if (EL.screen) EL.screen.classList.add('hidden');
    if (panelOpen) setPanel(false);
    if (!paused) setPaused(true);
  }
  function updateAndRender(dt, timeSec) {
    if (!active || !player) return;
    dt = clamp(dt || 0.016, 0, 0.05);
    visT += dt;
    if (!paused && !panelOpen) step(dt);
    else { animT += dt; }
    render();
  }
  function handleBack() {
    if (!active) return false;
    if (panelOpen) { setPanel(false); return true; }
    if (!paused && !dead) { setPaused(true); return true; }
    if (paused) { setPaused(false); return true; }
    return false;
  }
  function getOnlineSyncPayload() {
    if (!player) return { x: 0, y: 0, z: 20, yaw: 0, petId: 'rc_foot', petNeon: 0, heroOutfit: '#2563EB', heroHat: 'rc:0.0.0', ps99Zone: 50 };
    const inCar = player.mode === 'car' && player.car;
    return {
      x: player.x, y: inCar ? 0.5 : 0, z: player.z,
      yaw: inCar ? player.car.yaw : player.yaw,
      petId: inCar ? 'rc_car:' + player.car.type : 'rc_foot',
      petNeon: 0,
      heroOutfit: inCar ? (player.car.color || '#3B82F6') : '#2563EB',
      heroHat: 'rc:' + save.house + '.' + save.turrets + '.' + Math.min(99999, save.vault),
      ps99Zone: 50
    };
  }
  const api = { init, start, stop, updateAndRender, handleBack, getOnlineSyncPayload };
  root.RobCityGame = api;
  return api;
})();
