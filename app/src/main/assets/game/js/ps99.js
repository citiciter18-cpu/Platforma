/* Pet Simulator 99 3D — Seamless 50-Location Connected World, Energy Barriers, Pre-Location 50-Egg Pedestal Plaza, Global Aisiki Shop (Gamepasses & 3D Hoverboards), 532 Pets, HUGE/TITANIC/MEGA TITANIC & 4-Tab Inventory */
window.PetSim99 = (function () {
  const { Mat4, hexToRgb } = window.Engine3D;
  const World3D = window.PS99World3D;
  const Data = window.PS99Data;
  const $ = id => document.getElementById(id);

  const BIOMES = Data.BIOMES;
  const ZONES = Data.ZONES;
  const ALL_PETS = Data.ALL_PETS;
  const ALL_PETS_MAP = Data.ALL_PETS_MAP;
  const GAMEPASSES = Data.GAMEPASSES || [];
  const HOVERBOARDS = Data.HOVERBOARDS || [];

  const INDEX_MILESTONES = [
    { count: 25, slots: 1, luck: 0.20, label: '+1 слот, +20% удачи' },
    { count: 75, slots: 1, luck: 0.30, label: '+1 слот, +30% удачи' },
    { count: 150, slots: 1, luck: 0.35, label: '+1 слот, +35% удачи' },
    { count: 300, slots: 1, luck: 0.45, label: '+1 слот, +45% удачи' },
    { count: 450, slots: 1, luck: 0.60, label: '+1 слот, +60% удачи' }
  ];

  function createDefaultPs99State() {
    const starterUid = 'ps_pet_start_1';
    return {
      coins: 0,
      diamonds: 40,
      zone: 1,
      maxZone: 1,
      selectedEggZone: 1,
      rebirths: 0,
      autoFarm: true,
      autoHatch: false,
      ridingTitanic: false,
      hoverboardActive: false,
      ownedHoverboards: [],
      equippedHoverboard: null,
      gamepasses: {
        vip: false,
        slots15: false,
        superLuck: false,
        hugeHunter: false,
        autoHatchPro: false,
        superMagnet: false,
        doubleDmg: false,
        megaSlots: false
      },
      boosts: { coins: 0, dmg: 0, luck: 0 },
      upgrades: { equipSlots: 0, tapPower: 0, petSpeed: 0, eggLuck: 0, magnet: 0 },
      pets: [{ uid: starterUid, petId: 'ps_z1_p1', variant: 0 }],
      equippedUids: [starterUid],
      discoveredIds: ['ps_z1_p1']
    };
  }

  let hostApi = null;
  let running = false;
  let activeSubModal = null;
  let petsTab = 'squad'; // 'squad' | 'index' | 'potions' | 'hoverboards'
  let indexFilter = 'all';
  let uiSyncTimer = 0;
  let autoHatchTimer = 1.0;
  let hatchAnimActive = false;
  let hatchAnimStage = 'idle'; // 'idle' | 'ready' | 'crack' | 'burst' | 'reveal'
  let hatchAnimTimers = [];
  let pendingRevealPayload = null;

  // Bounded 3D WebGL Caches
  const zoneMeshCache = new Map();
  const petRigCache = new Map();
  const hoverboardMeshCache = new Map();
  let eggPlazaMesh = null;
  let breakableMeshes = null;

  // Seamless 3D World Hero & Camera State (Spawns at z=+10.5 right between 50-Egg Plaza and Zone 1 Arch!)
  const hero = { x: 0, y: 0.25, z: 10.5, yaw: Math.PI, walkCycle: 0, speed: 0 };
  let camYaw = 0.0;
  let camPitch = 0.44;
  const joy = { active: false, id: null, dx: 0, dy: 0 };
  const touchDrag = { active: false, id: null, startX: 0, startY: 0, lastX: 0, lastY: 0, moved: 0 };
  const keys = {};

  let activeBreakableZoneId = 1;
  let nearPedestalZoneId = null;
  let nearBarrierShown = false;
  let lastEggPromptKey = '';
  let lastBarrierPromptKey = '';

  let breakables = [];
  let pendingRespawns = [];
  let squadActors = [];
  let lootOrbs = [];
  let floatTexts = [];
  let particles = [];
  let tapTargetId = null;
  let nextBreakableId = 1;
  let lastHatchedBatch = [];

  const matWorld = Mat4.create();
  const matTemp = Mat4.create();
  const matChild = Mat4.create();
  const matWL = Mat4.create();
  const matWR = Mat4.create();
  const matHA = Mat4.create();
  const matHB = Mat4.create();
  let cachedPs99OvCtx = null;

  function fmt(n) {
    const v = Math.floor(Number(n) || 0);
    if (v >= 1e27) return (v / 1e27).toFixed(2) + 'Oc';
    if (v >= 1e24) return (v / 1e24).toFixed(2) + 'Sp';
    if (v >= 1e21) return (v / 1e21).toFixed(2) + 'Sx';
    if (v >= 1e18) return (v / 1e18).toFixed(2) + 'Qi';
    if (v >= 1e15) return (v / 1e15).toFixed(2) + 'Qa';
    if (v >= 1e12) return (v / 1e12).toFixed(2) + 'T';
    if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
    return String(v);
  }

  function fmtSec(sec) {
    const s = Math.max(0, Math.ceil(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + (r < 10 ? '0' + r : r);
  }

  function ensurePsState(ps) {
    if (!ps.upgrades) ps.upgrades = { equipSlots: 0, tapPower: 0, petSpeed: 0, eggLuck: 0, magnet: 0 };
    if (typeof ps.upgrades.magnet !== 'number') ps.upgrades.magnet = 0;
    if (!ps.boosts) ps.boosts = { coins: 0, dmg: 0, luck: 0 };
    if (!ps.gamepasses || typeof ps.gamepasses !== 'object') {
      ps.gamepasses = createDefaultPs99State().gamepasses;
    } else {
      ps.gamepasses = Object.assign(createDefaultPs99State().gamepasses, ps.gamepasses);
    }
    if (!Array.isArray(ps.ownedHoverboards)) ps.ownedHoverboards = [];
    if (ps.equippedHoverboard && !ps.ownedHoverboards.includes(ps.equippedHoverboard)) {
      ps.equippedHoverboard = ps.ownedHoverboards[0] || null;
    }
    if (typeof ps.hoverboardActive !== 'boolean') ps.hoverboardActive = false;

    if (!Array.isArray(ps.pets) || ps.pets.length === 0) {
      const uid = 'ps_pet_start_1';
      ps.pets = [{ uid, petId: 'ps_z1_p1', variant: 0 }];
      ps.equippedUids = [uid];
    }
    if (!Array.isArray(ps.equippedUids) || ps.equippedUids.length === 0) {
      ps.equippedUids = [ps.pets[0].uid];
    }
    if (!Array.isArray(ps.discoveredIds)) ps.discoveredIds = [];
    const discSet = new Set(ps.discoveredIds);
    ps.pets.forEach(p => {
      const def = ALL_PETS_MAP[p.petId];
      if (def && !discSet.has(def.id)) {
        discSet.add(def.id);
        ps.discoveredIds.push(def.id);
      }
    });
    ps.zone = Math.max(1, Math.min(ZONES.length, ps.zone || 1));
    ps.maxZone = Math.max(ps.zone, Math.min(ZONES.length, ps.maxZone || 1));
    if (!ps.selectedEggZone || ps.selectedEggZone < 1 || ps.selectedEggZone > ZONES.length) {
      ps.selectedEggZone = ps.zone;
    }
    if (typeof ps.autoHatch !== 'boolean') ps.autoHatch = false;
    if (typeof ps.ridingTitanic !== 'boolean') ps.ridingTitanic = false;
    return ps;
  }

  function getPsState() {
    const st = hostApi.getState();
    if (!st.ps99) st.ps99 = createDefaultPs99State();
    return ensurePsState(st.ps99);
  }

  function getAisiki() {
    return hostApi && hostApi.getAisiki ? hostApi.getAisiki() : Math.floor((hostApi.getState().aisiki || 0));
  }

  function spendAisiki(cost) {
    if (hostApi && hostApi.spendAisiki) return hostApi.spendAisiki(cost);
    const st = hostApi.getState();
    if ((st.aisiki || 0) < cost) return false;
    st.aisiki -= cost;
    return true;
  }

  function getZone(id) { return ZONES.find(z => z.id === id) || ZONES[0]; }
  function getPetDef(petId) { return ALL_PETS_MAP[petId] || ZONES[0].pets[0]; }
  function getHoverboardDef(id) { return HOVERBOARDS.find(h => h.id === id) || null; }

  function getIndexBonuses(ps) {
    const count = (ps.discoveredIds || []).length;
    let slots = 0, luck = 0;
    INDEX_MILESTONES.forEach(m => {
      if (count >= m.count) { slots += m.slots; luck += m.luck; }
    });
    return { count, slots, luck };
  }

  function getMaxEquipSlots(ps) {
    const gp = ps.gamepasses || {};
    if (gp.megaSlots) return 99;
    const idxB = getIndexBonuses(ps);
    const passSlots = gp.slots15 ? 15 : 0;
    return Math.min(35, 4 + (ps.upgrades.equipSlots || 0) + (ps.rebirths || 0) + idxB.slots + passSlots);
  }

  function getBestNormalPower(ps) {
    let best = Math.max(12, Math.round(getZone(ps.maxZone || 1).hpMin * 0.25));
    (ps.pets || []).forEach(p => {
      const def = getPetDef(p.petId);
      if (!def.isHuge && !def.isTitanic && !def.isMegaTitanic) {
        if (def.basePower > best) best = def.basePower;
      }
    });
    return best;
  }

  function getPetPower(entry, ps) {
    const def = getPetDef(entry.petId);
    let base = def.basePower;
    if (def.isMegaTitanic || def.isTitanic || def.isHuge) {
      const bestN = getBestNormalPower(ps);
      base = Math.max(def.basePower, Math.round(bestN * (def.hugeMul || 1.5)));
    }
    const v = entry.variant || 0;
    const varMul = v === 3 ? 20 : v === 2 ? 8 : v === 1 ? 3 : 1;
    const rebirthMul = 1 + (ps.rebirths || 0);
    const dmgBoost = (ps.boosts && ps.boosts.dmg > 0) ? 2 : 1;
    const passDmg = (ps.gamepasses && ps.gamepasses.doubleDmg) ? 2 : 1;
    return Math.round(base * varMul * rebirthMul * dmgBoost * passDmg);
  }

  function getTotalSquadPower() {
    if (!hostApi) return 1;
    const ps = getPsState();
    const eqSet = new Set(ps.equippedUids || []);
    let sum = 0;
    (ps.pets || []).forEach(p => { if (eqSet.has(p.uid)) sum += getPetPower(p, ps); });
    return Math.max(1, sum);
  }

  function getTapDamage(ps) {
    const dmgBoost = (ps.boosts && ps.boosts.dmg > 0) ? 2 : 1;
    const passDmg = (ps.gamepasses && ps.gamepasses.doubleDmg) ? 2 : 1;
    return Math.max(3, Math.round((4 + (ps.upgrades.tapPower || 0) * 8 + getTotalSquadPower() * 0.35) * (1 + (ps.rebirths || 0)) * dmgBoost * passDmg));
  }

  function getLuckMultiplier(ps) {
    const idxB = getIndexBonuses(ps);
    const baseLuck = 1 + (ps.upgrades.eggLuck || 0) * 0.30 + (ps.rebirths || 0) * 0.45 + idxB.luck;
    const potionMul = (ps.boosts && ps.boosts.luck > 0) ? 3 : 1;
    const passMul = (ps.gamepasses && ps.gamepasses.superLuck) ? 3 : 1;
    return baseLuck * potionMul * passMul;
  }

  function isRideableTitanicDef(def) {
    return !!(def && (def.isTitanic || def.isMegaTitanic));
  }

  function findBestRideableTitanic(ps) {
    let best = null;
    let bestScore = -1;
    (ps.pets || []).forEach(entry => {
      const def = getPetDef(entry.petId);
      if (isRideableTitanicDef(def)) {
        const sc = (def.isMegaTitanic ? 1000 : 100) + (entry.variant || 0) * 10;
        if (sc > bestScore) { bestScore = sc; best = { entry, def }; }
      }
    });
    return best;
  }

  function findMountedTitanic(ps) {
    if (!ps || !ps.ridingTitanic) return null;
    if (ps.mountedTitanicUid) {
      const entry = (ps.pets || []).find(p => p.uid === ps.mountedTitanicUid);
      if (entry) {
        const def = getPetDef(entry.petId);
        if (isRideableTitanicDef(def)) return { entry, def };
      }
    }
    return findBestRideableTitanic(ps);
  }

  function variantLabel(v) {
    return v === 3 ? 'Тёмная Материя' : v === 2 ? 'Радужный' : v === 1 ? 'Золотой' : 'Обычный';
  }

  function variantShortPrefix(v) {
    return v === 3 ? 'Т.Мат. ' : v === 2 ? 'Радуж. ' : v === 1 ? 'Золот. ' : '';
  }

  function getZoneMesh(zone) {
    const renderer = hostApi.getRenderer();
    if (zoneMeshCache.has(zone.id)) return zoneMeshCache.get(zone.id);
    if (zoneMeshCache.size >= 14) {
      const oldestKey = zoneMeshCache.keys().next().value;
      zoneMeshCache.delete(oldestKey);
    }
    const mesh = World3D.buildZoneWorld(renderer, zone);
    zoneMeshCache.set(zone.id, mesh);
    return mesh;
  }

  function getHoverboardMesh(hb) {
    const renderer = hostApi.getRenderer();
    if (hoverboardMeshCache.has(hb.id)) return hoverboardMeshCache.get(hb.id);
    const mesh = World3D.buildHoverboardMesh(renderer, hb);
    hoverboardMeshCache.set(hb.id, mesh);
    return mesh;
  }

  function getPetRig(def, variant) {
    const renderer = hostApi.getRenderer();
    const key = def.id + '_' + (variant || 0);
    if (petRigCache.has(key)) return petRigCache.get(key);
    if (petRigCache.size >= 48) {
      const oldestKey = petRigCache.keys().next().value;
      petRigCache.delete(oldestKey);
    }
    const rig = World3D.buildPetRig(renderer, def, variant || 0);
    petRigCache.set(key, rig);
    return rig;
  }

  function spawnParticles3D(x, y, z, colorHex, count) {
    const rgb = hexToRgb(colorHex);
    for (let i = 0; i < count; i++) {
      if (particles.length > 260) particles.shift();
      particles.push({
        x: x + (Math.random() - 0.5) * 1.6,
        y: y + Math.random() * 1.1,
        z: z + (Math.random() - 0.5) * 1.6,
        vx: (Math.random() - 0.5) * 8.0,
        vy: 3.5 + Math.random() * 6.2,
        vz: (Math.random() - 0.5) * 8.0,
        r: rgb[0], g: rgb[1], b: rgb[2],
        size: 18 + Math.random() * 18,
        life: 0.55 + Math.random() * 0.45
      });
    }
  }

  /* ==================== SEAMLESS ZONE BREAKABLE SPAWNER ==================== */
  function spawnBreakable3D(zone, isBoss, forcedKind) {
    const cz = World3D.getZoneCenterZ(zone.id);
    let x = 0, z = cz;
    if (!isBoss) {
      for (let attempt = 0; attempt < 16; attempt++) {
        x = (Math.random() - 0.5) * 29;
        z = cz + (Math.random() - 0.5) * 26;
        if (Math.hypot(x, z - cz) < 5.8) continue;
        const tooClose = breakables.some(b => Math.hypot(b.x - x, b.z - z) < 3.4);
        if (!tooClose) break;
      }
    }
    const r = Math.random();
    const kind = forcedKind || (isBoss ? 'boss' : r < 0.32 ? 'coins' : r < 0.52 ? 'diamonds' : r < 0.72 ? 'barrel' : r < 0.87 ? 'safe' : 'chest');
    const baseHp = isBoss ? zone.bossHp : Math.round(zone.hpMin + Math.random() * (zone.hpMax - zone.hpMin));
    const hpMul = kind === 'safe' ? 1.85 : kind === 'chest' ? 1.65 : kind === 'barrel' ? 1.35 : 1.0;
    const maxHp = Math.max(10, Math.round(baseHp * hpMul));

    return {
      id: nextBreakableId++,
      zoneId: zone.id,
      kind,
      x, y: 0.25, z,
      rotY: isBoss ? 0 : (Math.random() - 0.5) * 1.4,
      hitRadius: kind === 'boss' ? 3.6 : kind === 'safe' || kind === 'chest' ? 1.9 : kind === 'barrel' ? 1.55 : 1.4,
      barY: kind === 'boss' ? 5.9 : kind === 'safe' ? 3.1 : kind === 'barrel' ? 2.8 : 2.5,
      hp: maxHp,
      maxHp,
      shake: 0,
      spawnAnim: 1.0,
      coinReward: Math.round((kind === 'boss' ? 145 : kind === 'chest' ? 52 : kind === 'safe' ? 42 : kind === 'barrel' ? 28 : 15) * zone.coinMul),
      diamReward: Math.round((kind === 'boss' ? 24 : kind === 'diamonds' ? 10 : kind === 'safe' ? 7 : kind === 'chest' ? 8 : 3) * zone.diamMul)
    };
  }

  function populateBreakablesForZone(zoneId) {
    const zone = getZone(zoneId);
    activeBreakableZoneId = zone.id;
    breakables = [];
    pendingRespawns = [];
    tapTargetId = null;
    breakables.push(spawnBreakable3D(zone, true, 'boss'));
    // Guaranteed rich mix: coins, diamonds, barrels, safes & chests
    const initialKinds = ['coins', 'coins', 'coins', 'diamonds', 'diamonds', 'barrel', 'barrel', 'barrel', 'safe', 'safe', 'chest', 'chest'];
    initialKinds.forEach(k => breakables.push(spawnBreakable3D(zone, false, k)));
  }

  function placeHeroInZone(zoneId) {
    const ps = getPsState();
    lootOrbs = [];
    floatTexts = [];
    particles = [];
    if (zoneId === 0) {
      hero.x = 0; hero.y = 0.25; hero.z = 13.5; hero.yaw = 0;
      populateBreakablesForZone(1);
    } else {
      const z = getZone(zoneId);
      ps.zone = z.id;
      hero.x = 0; hero.y = 0.25; hero.z = World3D.getZoneCenterZ(z.id) + 12.0; hero.yaw = Math.PI;
      populateBreakablesForZone(z.id);
    }
    rebuildSquadActors(true);
  }

  function rebuildSquadActors(resetPos) {
    const ps = getPsState();
    const eqSet = new Set(ps.equippedUids || []);
    const equipped = (ps.pets || [])
      .filter(p => eqSet.has(p.uid))
      .sort((a, b) => getPetPower(b, ps) - getPetPower(a, ps));

    // Render top 24 strongest 3D pets on screen for 60 FPS even when 99 pets are equipped (full 99-pet damage scales cleanly!)
    const visibleEquipped = equipped.slice(0, 24);
    const totalPow = getTotalSquadPower();
    let visPow = 0;
    visibleEquipped.forEach(p => { visPow += getPetPower(p, ps); });
    const dmgScale = visPow > 0 ? (totalPow / visPow) : 1;

    const prevByUid = {};
    if (!resetPos) squadActors.forEach(a => { prevByUid[a.uid] = a; });

    squadActors = visibleEquipped.map((entry, idx) => {
      const def = getPetDef(entry.petId);
      const old = prevByUid[entry.uid];
      const ang = (idx / Math.max(1, visibleEquipped.length)) * Math.PI * 2;
      return {
        uid: entry.uid,
        entry,
        def,
        dmgScale,
        x: old ? old.x : hero.x + Math.cos(ang) * 4.5,
        y: 0.25,
        z: old ? old.z : hero.z - 2.0 + Math.sin(ang) * 3.2,
        yaw: old ? old.yaw : Math.PI,
        targetId: old ? old.targetId : null,
        atkCd: Math.random() * 0.35,
        hopPhase: Math.random() * 6.28,
        lunge: 0
      };
    });
  }

  function damageBreakable(br, dmg, isTap, isSplash) {
    if (!br || br.hp <= 0) return;
    const ps = getPsState();
    const gp = ps.gamepasses || {};
    br.hp -= dmg;
    br.shake = 0.22;

    if (floatTexts.length < 28) {
      floatTexts.push({
        x: br.x + (Math.random() - 0.5) * 1.4,
        y: br.barY - 0.4,
        z: br.z + (Math.random() - 0.5) * 1.0,
        vy: 2.8,
        text: (isSplash ? 'AOE -' : '-') + fmt(dmg),
        color: isSplash ? '#E879F9' : isTap ? '#FDE047' : '#FFFFFF',
        life: 0.72
      });
    }

    if (isTap) {
      spawnParticles3D(br.x, 1.3, br.z, br.kind === 'diamonds' ? '#22D3EE' : '#FDE047', 6);
    }

    if (br.hp <= 0) {
      const rebirthMul = 1 + (ps.rebirths || 0);
      const magnetMul = 1 + (ps.upgrades.magnet || 0) * 0.14;
      const coinBoost = (ps.boosts && ps.boosts.coins > 0) ? 2 : 1;
      const vipMul = gp.vip ? 2 : 1;
      const superMagDiam = gp.superMagnet ? 1.5 : 1;

      ps.coins += Math.round(br.coinReward * rebirthMul * magnetMul * coinBoost * vipMul);
      ps.diamonds += Math.round(br.diamReward * rebirthMul * magnetMul * vipMul * superMagDiam);
      hostApi.addBonusCoins(Math.max(5, Math.min(45, br.kind === 'boss' ? 40 : 6)));
      window.GameAudio.playCoin();

      spawnParticles3D(br.x, 1.6, br.z, br.kind === 'boss' ? '#E879F9' : br.kind === 'diamonds' ? '#22D3EE' : '#FACC15', br.kind === 'boss' ? 28 : 14);

      const orbCount = br.kind === 'boss' ? 12 : 5;
      for (let i = 0; i < orbCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 4.0 + Math.random() * 4.5;
        lootOrbs.push({
          x: br.x, y: 1.4, z: br.z,
          vx: Math.cos(ang) * spd, vy: 5.5 + Math.random() * 3.5, vz: Math.sin(ang) * spd,
          isDiam: i % 3 === 0 || br.kind === 'diamonds',
          age: 0,
          rot: Math.random() * 6.28
        });
      }

      const idx = breakables.indexOf(br);
      if (idx >= 0) breakables.splice(idx, 1);
      if (tapTargetId === br.id) tapTargetId = null;

      // Exact Respawn Timers: Coins / Diamonds / Barrels / Safes = 5s, Chests & Boss Chests = 10s!
      const respawnDelay = (br.kind === 'chest' || br.kind === 'boss') ? 10.0 : 5.0;
      pendingRespawns.push({
        zoneId: br.zoneId || activeBreakableZoneId,
        kind: br.kind,
        isBoss: br.kind === 'boss',
        timer: respawnDelay
      });
      hostApi.scheduleSave();
      updateHud();
    }
  }

  /* ==================== EGG HATCHING (50 PHYSICAL PEDESTALS + EXCLUSIVE TITAN EGG) ==================== */
  function getExclusiveChances(zone, ps) {
    const luck = getLuckMultiplier(ps);
    const hunterMul = (ps.gamepasses && ps.gamepasses.hugeHunter) ? 5 : 1;
    const zoneBonus = 1 + (zone.id - 1) * 0.015;
    return {
      huge: Math.min(35.0, Number((1.4 * luck * zoneBonus * hunterMul).toFixed(2))),
      titanic: Math.min(15.0, Number((0.28 * luck * zoneBonus * hunterMul).toFixed(2))),
      megaTitanic: Math.min(6.0, Number((0.08 * luck * zoneBonus * hunterMul).toFixed(3)))
    };
  }

  function getPs99RarityStyle(def, variant) {
    if (def.isMegaTitanic) return { col: '#E879F9', glow: 'rgba(232, 121, 249, 0.78)', label: 'MEGA TITANIC' };
    if (def.isTitanic) return { col: '#00F5FF', glow: 'rgba(0, 245, 255, 0.75)', label: 'TITANIC' };
    if (def.isHuge) return { col: '#FACC15', glow: 'rgba(250, 204, 21, 0.72)', label: 'HUGE' };
    const r = def.rarity || 'Обычный';
    const vTxt = variant === 3 ? 'Тёмная Материя • ' : variant === 2 ? 'Радужный • ' : variant === 1 ? 'Золотой • ' : '';
    if (r === 'Секретный') return { col: '#4ADE80', glow: 'rgba(74, 222, 128, 0.68)', label: vTxt + r };
    if (r === 'Мифический') return { col: '#FB7185', glow: 'rgba(251, 113, 133, 0.68)', label: vTxt + r };
    if (r === 'Легендарный') return { col: '#FACC15', glow: 'rgba(250, 204, 21, 0.65)', label: vTxt + r };
    if (r === 'Эпический') return { col: '#C084FC', glow: 'rgba(192, 132, 252, 0.68)', label: vTxt + r };
    if (r === 'Редкий') return { col: '#38BDF8', glow: 'rgba(56, 189, 248, 0.65)', label: vTxt + r };
    return { col: '#E2E8F0', glow: 'rgba(148, 163, 184, 0.52)', label: vTxt + r };
  }

  function clearHatchAnimTimers() {
    for (let i = 0; i < hatchAnimTimers.length; i++) clearTimeout(hatchAnimTimers[i]);
    hatchAnimTimers = [];
  }

  function closePs99HatchOverlay() {
    clearHatchAnimTimers();
    hatchAnimActive = false;
    hatchAnimStage = 'idle';
    pendingRevealPayload = null;
    const ov = $('ps99HatchOverlay');
    if (ov) {
      ov.classList.add('hidden');
      ov.classList.remove('stage-ready', 'stage-crack', 'stage-burst', 'stage-reveal');
    }
    const ps = hostApi ? getPsState() : null;
    if (ps) updateProximityPrompts(ps);
  }

  function formatHatchCountTitle(count) {
    if (count === 1) return 'Открытие 1 яйца';
    if (count >= 2 && count <= 4) return 'Открытие ' + count + ' яиц';
    return 'Открытие ' + count + ' яиц';
  }

  function revealPs99HatchResults() {
    if (!hatchAnimActive || !pendingRevealPayload || hatchAnimStage === 'reveal') return;
    clearHatchAnimTimers();
    hatchAnimStage = 'reveal';

    const { hatched, count } = pendingRevealPayload;
    const ps = getPsState();
    const ov = $('ps99HatchOverlay');
    const animScene = $('ps99HatchAnimScene');
    const revScene = $('ps99HatchRevealScene');
    const grid = $('ps99HatchResultsGrid');
    const label = $('ps99HatchStageLabel');

    if (ov) {
      ov.classList.remove('stage-ready', 'stage-crack', 'stage-burst');
      ov.classList.add('stage-reveal');
    }
    if (animScene) animScene.classList.add('hidden');
    if (revScene) revScene.classList.remove('hidden');
    if (label) label.textContent = formatHatchCountTitle(count);

    if (grid) {
      grid.className = 'ps99-hatch-results-grid ' + (hatched.length === 1 ? 'layout-1' : hatched.length <= 3 ? 'layout-3' : 'layout-multi');
      grid.innerHTML = hatched.map((h, idx) => {
        const rs = getPs99RarityStyle(h.def, h.entry.variant || 0);
        const nameTxt = variantShortPrefix(h.entry.variant) + h.def.name;
        const delayMs = idx * 45;
        return `<div class="ps99-reveal-slot" style="--rar-col:${rs.col};--rar-glow:${rs.glow};animation-delay:${delayMs}ms">
          <div class="ps99-reveal-stage">
            <div class="ps99-reveal-aura"></div>
            <div class="ps99-reveal-pet-svg">${Data.getPetSvg(h.def, h.entry.variant)}</div>
            <div class="ps99-reveal-disc"></div>
          </div>
          <div class="ps99-reveal-card">
            <span class="ps99-reveal-got">Вы получили:</span>
            <span class="ps99-reveal-name">${nameTxt}</span>
            <span class="ps99-reveal-rar">${rs.label}</span>
          </div>
        </div>`;
      }).join('');
    }

    const hasMega = hatched.some(h => h.def.isMegaTitanic);
    const hasTitanic = hatched.some(h => h.def.isTitanic);
    const hasHuge = hatched.some(h => h.def.isHuge);
    const hasRare = hasMega || hasTitanic || hasHuge || hatched.some(h => h.def.rarity === 'Секретный' || h.def.rarity === 'Мифический' || h.def.rarity === 'Легендарный');
    window.GameAudio.playHatch(hasRare);
    spawnParticles3D(hero.x, 2.2, hero.z, hasMega ? '#E879F9' : hasTitanic ? '#00F5FF' : hasHuge ? '#FACC15' : '#38BDF8', hasMega ? 48 : hasTitanic ? 38 : hasHuge ? 28 : 16);

    if (hasMega) hostApi.showToast('НЕВЕРОЯТНО!! ВЫПАЛ MEGA TITANIC 3D ПИТОМЕЦ!!', 'gold');
    else if (hasTitanic) hostApi.showToast('ЭПИЧЕСКАЯ УДАЧА!! ВЫПАЛ TITANIC 3D (МОЖНО КАТАТЬСЯ)!', 'gold');
    else if (hasHuge) hostApi.showToast('ВЫПАЛ ОГРОМНЫЙ HUGE 3D ПИТОМЕЦ!!', 'gold');
    else if (hatched.length > 0) {
      const best = hatched.reduce((a, b) => getPetPower(b.entry, ps) > getPetPower(a.entry, ps) ? b : a, hatched[0]);
      hostApi.showToast('Питомец получен: ' + variantShortPrefix(best.entry.variant) + best.def.name, 'gold');
    }
  }

  function startPs99EggAnimation(zoneObj, hatched, count) {
    const ov = $('ps99HatchOverlay');
    if (!ov) return;
    clearHatchAnimTimers();
    hatchAnimActive = true;
    hatchAnimStage = 'ready';
    pendingRevealPayload = { zoneObj, hatched, count };

    const ps = getPsState();
    const cols = zoneObj.eggColors || ['#C084FC', '#6D28D9', '#E0F2FE'];
    ov.style.setProperty('--egg-c1', cols[0]);
    ov.style.setProperty('--egg-c2', cols[1]);
    ov.style.setProperty('--egg-c3', cols[2]);

    const eggSvg = Data.getEggSvg(zoneObj);
    const pillIcon = $('ps99HatchPillIcon');
    const eggArt = $('ps99HatchEggArt');
    const label = $('ps99HatchStageLabel');
    const animScene = $('ps99HatchAnimScene');
    const revScene = $('ps99HatchRevealScene');
    const eggWrap = $('ps99HatchEggWrap');
    const burstWrap = $('ps99HatchBurstWrap');
    const silEl = $('ps99HatchSilhouette');

    if (pillIcon) pillIcon.innerHTML = eggSvg;
    if (eggArt) eggArt.innerHTML = eggSvg;
    if (silEl && hatched.length > 0) {
      const best = hatched.reduce((a, b) => getPetPower(b.entry, ps) > getPetPower(a.entry, ps) ? b : a, hatched[0]);
      silEl.innerHTML = Data.getPetSvg(best.def, best.entry.variant);
    }

    if (animScene) animScene.classList.remove('hidden');
    if (revScene) revScene.classList.add('hidden');
    if (eggWrap) eggWrap.classList.remove('hidden');
    if (burstWrap) burstWrap.classList.add('hidden');
    if (label) label.textContent = 'Яйцо готово к открытию';

    ov.classList.remove('hidden', 'stage-crack', 'stage-burst', 'stage-reveal');
    ov.classList.add('stage-ready');
    updateProximityPrompts(ps);

    hatchAnimTimers.push(setTimeout(() => {
      if (!hatchAnimActive || hatchAnimStage !== 'ready') return;
      hatchAnimStage = 'crack';
      ov.classList.remove('stage-ready');
      ov.classList.add('stage-crack');
      if (label) label.textContent = 'Яйцо трескается';
      window.GameAudio.playClick();
    }, 340));

    hatchAnimTimers.push(setTimeout(() => {
      if (!hatchAnimActive || hatchAnimStage !== 'crack') return;
      hatchAnimStage = 'burst';
      ov.classList.remove('stage-crack');
      ov.classList.add('stage-burst');
      if (eggWrap) eggWrap.classList.add('hidden');
      if (burstWrap) burstWrap.classList.remove('hidden');
      if (label) label.textContent = 'Вылетает питомец';
      window.GameAudio.playCoin();
    }, 820));

    hatchAnimTimers.push(setTimeout(() => {
      if (!hatchAnimActive) return;
      revealPs99HatchResults();
    }, 1260));
  }

  function hatchPs99Eggs(count, silentToast, explicitZoneId) {
    if (!silentToast && hatchAnimActive) return false;
    const ps = getPsState();
    const targetZid = explicitZoneId || nearPedestalZoneId || ps.selectedEggZone || ps.zone;
    if (targetZid > ps.maxZone) {
      if (!silentToast) hostApi.showToast('Сначала сними барьер Локации #' + targetZid + '!', 'violet');
      return false;
    }
    const zone = getZone(targetZid);
    const totalCost = zone.eggCost * count;
    if (ps.coins < totalCost) {
      if (!silentToast) hostApi.showToast('Нужно ' + fmt(totalCost) + ' монет PS99!', 'violet');
      return false;
    }
    if (ps.pets.length + count > 450) {
      if (!silentToast) hostApi.showToast('Инвентарь полон (450)! Объедини в Машине или удали слабых.', 'violet');
      ps.autoHatch = false;
      return false;
    }
    ps.coins -= totalCost;
    ps.selectedEggZone = targetZid;

    const luck = getLuckMultiplier(ps);
    const exChances = getExclusiveChances(zone, ps);
    const discSet = new Set(ps.discoveredIds || []);
    const hatched = [];

    for (let i = 0; i < count; i++) {
      let picked = null;
      const exRoll = Math.random() * 100;
      if (exRoll < exChances.megaTitanic) {
        picked = zone.featuredMegaTitanic;
      } else if (exRoll < exChances.megaTitanic + exChances.titanic) {
        picked = zone.featuredTitanic;
      } else if (exRoll < exChances.megaTitanic + exChances.titanic + exChances.huge) {
        picked = zone.featuredHuge;
      } else {
        const weights = zone.pets.map((p, idx) => idx >= 7 ? p.chance * Math.min(5, luck) : p.chance);
        const sum = weights.reduce((a, b) => a + b, 0);
        let roll = Math.random() * sum;
        picked = zone.pets[0];
        for (let j = 0; j < zone.pets.length; j++) {
          roll -= weights[j];
          if (roll <= 0) { picked = zone.pets[j]; break; }
        }
      }

      const varRoll = Math.random();
      const variant = varRoll < (0.014 * Math.min(4, luck)) ? 2 : varRoll < (0.065 * Math.min(4, luck)) ? 1 : 0;
      const entry = {
        uid: 'psp_' + Date.now() + '_' + Math.floor(Math.random() * 999999) + '_' + i,
        petId: picked.id,
        variant
      };
      ps.pets.unshift(entry);
      if (!discSet.has(picked.id)) {
        discSet.add(picked.id);
        ps.discoveredIds.push(picked.id);
      }
      hatched.push({ entry, def: picked });
    }

    lastHatchedBatch = hatched;
    autoEquipBest(true);
    hostApi.scheduleSave();
    updateHud();
    renderPromptHatchPreview();

    if (!silentToast) {
      window.GameAudio.playClick();
      startPs99EggAnimation(zone, hatched, count);
    } else {
      const hasMega = hatched.some(h => h.def.isMegaTitanic);
      const hasTitanic = hatched.some(h => h.def.isTitanic);
      const hasHuge = hatched.some(h => h.def.isHuge);
      window.GameAudio.playHatch(hasMega || hasTitanic || hasHuge);
      spawnParticles3D(hero.x, 2.2, hero.z, hasMega ? '#E879F9' : hasTitanic ? '#00F5FF' : hasHuge ? '#FACC15' : '#38BDF8', hasMega ? 48 : hasTitanic ? 38 : hasHuge ? 28 : 16);
      if (hasMega) hostApi.showToast('НЕВЕРОЯТНО!! ВЫПАЛ MEGA TITANIC 3D ПИТОМЕЦ!!', 'gold');
      else if (hasTitanic) hostApi.showToast('ЭПИЧЕСКАЯ УДАЧА!! ВЫПАЛ TITANIC 3D (МОЖНО КАТАТЬСЯ)!', 'gold');
      else if (hasHuge) hostApi.showToast('ВЫПАЛ ОГРОМНЫЙ HUGE 3D ПИТОМЕЦ!!', 'gold');
    }
    return true;
  }

  function hatchExclusiveAisikiEgg() {
    if (hatchAnimActive) return false;
    const cost = 250;
    const ps = getPsState();
    if (getAisiki() < cost) {
      hostApi.showToast('Нужно ' + cost + ' Айсиков!', 'violet');
      return false;
    }
    if (ps.pets.length >= 450) {
      hostApi.showToast('Инвентарь полон (450)!', 'violet');
      return false;
    }
    spendAisiki(cost);
    const roll = Math.random() * 100;
    let picked = null;
    if (roll < 5) {
      picked = Data.MEGA_TITANIC_PETS[Math.floor(Math.random() * Data.MEGA_TITANIC_PETS.length)];
    } else if (roll < 20) {
      picked = Data.TITANIC_PETS[Math.floor(Math.random() * Data.TITANIC_PETS.length)];
    } else if (roll < 60) {
      picked = Data.HUGE_PETS[Math.floor(Math.random() * Data.HUGE_PETS.length)];
    } else {
      const topZ = getZone(Math.max(10, ps.maxZone));
      picked = topZ.pets[topZ.pets.length - 1];
    }
    const variant = Math.random() < 0.18 ? 2 : Math.random() < 0.45 ? 1 : 0;
    const entry = {
      uid: 'psp_ex_' + Date.now() + '_' + Math.floor(Math.random() * 999999),
      petId: picked.id,
      variant
    };
    ps.pets.unshift(entry);
    if (!ps.discoveredIds.includes(picked.id)) ps.discoveredIds.push(picked.id);
    lastHatchedBatch = [{ entry, def: picked }];
    autoEquipBest(true);
    hostApi.scheduleSave();
    updateHud();
    if (activeSubModal === 'shop') renderSubModal();
    window.GameAudio.playClick();
    startPs99EggAnimation(ZONES[49], lastHatchedBatch, 1);
    return true;
  }

  function renderPromptHatchPreview() {
    const el = $('ps99PromptHatchStrip');
    if (!el || !lastHatchedBatch.length) return;
    const ps = getPsState();
    el.classList.remove('hidden');
    el.innerHTML = lastHatchedBatch.slice(0, 8).map(h => {
      const cls = h.def.isMegaTitanic ? 'is-mega-titanic' : h.def.isTitanic ? 'is-titanic' : h.def.isHuge ? 'is-huge' : '';
      return `<div class="ps99-mini-hatch-chip ${cls}">
        <div class="ps99-mini-hatch-svg">${Data.getPetSvg(h.def, h.entry.variant)}</div>
        <span>${variantShortPrefix(h.entry.variant)}${h.def.name}</span>
      </div>`;
    }).join('');
  }

  function autoEquipBest(silent) {
    const ps = getPsState();
    const maxSlots = getMaxEquipSlots(ps);
    ps.equippedUids = [...ps.pets].sort((a, b) => getPetPower(b, ps) - getPetPower(a, ps)).slice(0, maxSlots).map(p => p.uid);
    rebuildSquadActors(false);
    updateHud();
    hostApi.scheduleSave();
    if (!silent) hostApi.showToast('Надеты лучшие 3D питомцы (' + ps.equippedUids.length + '/' + maxSlots + ')!', 'gold');
  }

  function deleteWeakPets() {
    const ps = getPsState();
    const sorted = [...ps.pets].sort((a, b) => getPetPower(b, ps) - getPetPower(a, ps));
    const keepUids = new Set(ps.equippedUids || []);
    sorted.slice(0, 35).forEach(p => keepUids.add(p.uid));
    const before = ps.pets.length;
    ps.pets = ps.pets.filter(p => {
      const def = getPetDef(p.petId);
      return keepUids.has(p.uid) || def.isHuge || def.isTitanic || def.isMegaTitanic || (p.variant || 0) >= 1;
    });
    const removed = before - ps.pets.length;
    autoEquipBest(true);
    hostApi.scheduleSave();
    hostApi.showToast(removed > 0 ? ('Удалено слабых питомцев: ' + removed) : 'Нет лишних слабых питомцев!', 'violet');
  }

  /* ==================== PHYSICAL BARRIER UNLOCKING (SEAMLESS WALKING!) ==================== */
  function unlockNextBarrier() {
    const ps = getPsState();
    if (ps.maxZone >= ZONES.length) {
      hostApi.showToast('Все 50 локаций уже открыты!', 'gold');
      return false;
    }
    const nextZ = getZone(ps.maxZone + 1);
    if (ps.coins < nextZ.unlockCost) {
      hostApi.showToast('Нужно ' + fmt(nextZ.unlockCost) + ' монет чтобы снять барьер #' + nextZ.id + '!', 'violet');
      return false;
    }
    const oldBarrierZ = World3D.getZoneBorderZ(ps.maxZone);
    ps.coins -= nextZ.unlockCost;
    ps.maxZone = nextZ.id;
    window.GameAudio.playHatch(true);
    spawnParticles3D(0, 2.8, oldBarrierZ, '#00F5FF', 38);
    spawnParticles3D(-6, 2.8, oldBarrierZ, '#E879F9', 22);
    spawnParticles3D(6, 2.8, oldBarrierZ, '#FACC15', 22);
    hostApi.showToast('Барьер снят! Иди вперёд в Локацию #' + nextZ.id + ': ' + nextZ.name + '!', 'gold');
    hostApi.scheduleSave();
    updateHud();
    return true;
  }

  function teleportOrUnlockZone(zid) {
    const ps = getPsState();
    if (zid === 0) {
      window.GameAudio.playClick();
      placeHeroInZone(0);
      updateHud();
      return true;
    }
    if (zid <= ps.maxZone) {
      window.GameAudio.playClick();
      placeHeroInZone(zid);
      updateHud();
      hostApi.scheduleSave();
      return true;
    }
    if (zid === ps.maxZone + 1) {
      return unlockNextBarrier();
    }
    hostApi.showToast('Сначала сними барьер Локации #' + (ps.maxZone + 1) + '!', 'violet');
    return false;
  }

  /* ==================== GAMEPASS & HOVERBOARD PURCHASING (AISIKI) ==================== */
  function buyGamepass(passId) {
    const ps = getPsState();
    const gp = GAMEPASSES.find(g => g.id === passId);
    if (!gp) return false;
    if (ps.gamepasses[gp.id]) {
      hostApi.showToast('Геймпасс уже куплен!', 'gold');
      return true;
    }
    if (getAisiki() < gp.cost) {
      hostApi.showToast('Не хватает Айсиков! Нужно ' + gp.cost + ' Айсиков.', 'violet');
      return false;
    }
    spendAisiki(gp.cost);
    ps.gamepasses[gp.id] = true;
    window.GameAudio.playHatch(true);
    spawnParticles3D(hero.x, 2.2, hero.z, gp.color, 34);
    if (gp.id === 'slots15' || gp.id === 'megaSlots') autoEquipBest(true);
    hostApi.scheduleSave();
    updateHud();
    hostApi.showToast('Куплен геймпасс: ' + gp.name + '!', 'gold');
    if (activeSubModal) renderSubModal();
    return true;
  }

  function buyOrEquipHoverboard(hbId) {
    const ps = getPsState();
    const hb = getHoverboardDef(hbId);
    if (!hb) return false;
    const owned = ps.ownedHoverboards.includes(hb.id);
    if (!owned) {
      if (getAisiki() < hb.cost) {
        hostApi.showToast('Нужно ' + hb.cost + ' Айсиков для «' + hb.name + '»!', 'violet');
        return false;
      }
      spendAisiki(hb.cost);
      ps.ownedHoverboards.push(hb.id);
      window.GameAudio.playHatch(true);
      hostApi.showToast('Куплен 3D Ховерборд: ' + hb.name + '!', 'gold');
    } else {
      window.GameAudio.playClick();
      hostApi.showToast('Надет 3D Ховерборд: ' + hb.name + '!', 'gold');
    }
    ps.equippedHoverboard = hb.id;
    ps.hoverboardActive = true;
    ps.ridingTitanic = false;
    spawnParticles3D(hero.x, 1.0, hero.z, hb.accent, 24);
    hostApi.scheduleSave();
    updateHud();
    if (activeSubModal) renderSubModal();
    return true;
  }

  function toggleHoverboard() {
    const ps = getPsState();
    if (!ps.equippedHoverboard) {
      if (ps.ownedHoverboards.length > 0) {
        ps.equippedHoverboard = ps.ownedHoverboards[0];
      } else {
        hostApi.showToast('Купи Ховерборд за Айсики в Магазине!', 'violet');
        openSubModal('shop');
        return;
      }
    }
    ps.hoverboardActive = !ps.hoverboardActive;
    if (ps.hoverboardActive) ps.ridingTitanic = false;
    const hb = getHoverboardDef(ps.equippedHoverboard);
    hostApi.showToast(ps.hoverboardActive ? ('Ховерборд «' + hb.name + '» активирован!') : 'Ховерборд убран', 'gold');
    hostApi.scheduleSave();
    updateHud();
  }

  /* ==================== PROXIMITY PROMPTS (50-EGG PEDESTALS & ENERGY BARRIER) ==================== */
  function updateProximityPrompts(ps) {
    const eggPrompt = $('ps99EggPrompt');
    const barrierPrompt = $('ps99BarrierPrompt');

    if (activeSubModal || hatchAnimActive) {
      if (eggPrompt) eggPrompt.classList.add('hidden');
      if (barrierPrompt) barrierPrompt.classList.add('hidden');
      return;
    }

    // 1. Check 50 Physical Egg Pedestals in Pre-Location Plaza (z > 4)
    let closestPed = null;
    let closestDist = 4.6;
    if (hero.z > 4.0) {
      for (let i = 0; i < World3D.EGG_PEDESTALS.length; i++) {
        const ped = World3D.EGG_PEDESTALS[i];
        const d = Math.hypot(hero.x - ped.x, hero.z - ped.z);
        if (d < closestDist) { closestDist = d; closestPed = ped; }
      }
    }
    nearPedestalZoneId = closestPed ? closestPed.zoneId : null;

    if (eggPrompt) {
      if (closestPed) {
        const ez = getZone(closestPed.zoneId);
        const unlocked = ez.id <= ps.maxZone;
        const hasPro = !!(ps.gamepasses && ps.gamepasses.autoHatchPro);
        const key = ez.id + '|' + (unlocked ? 1 : 0) + '|' + (ps.autoHatch ? 1 : 0) + '|' + (hasPro ? 1 : 0) + '|' + (ps.coins >= ez.eggCost ? 1 : 0);
        if (eggPrompt.classList.contains('hidden') || key !== lastEggPromptKey) {
          lastEggPromptKey = key;
          const ex = getExclusiveChances(ez, ps);
          $('ps99EggPromptArt').innerHTML = Data.getEggSvg(ez);
          $('ps99EggPromptTitle').textContent = 'Яйцо #' + ez.id + ': ' + ez.eggName;
          $('ps99EggPromptMeta').textContent = unlocked
            ? ('Цена: ' + fmt(ez.eggCost) + ' • HUGE ' + ex.huge + '% • TITANIC ' + ex.titanic + '%')
            : ('Закрыто! Сначала сними барьер Локации #' + ez.id);

          const btns = $('ps99EggPromptBtns');
          if (unlocked) {
            btns.innerHTML = `
              <button class="btn-game btn-blue" data-prox-hatch="1">Открыть 1</button>
              <button class="btn-game btn-purple" data-prox-hatch="3">Открыть 3</button>
              <button class="btn-game btn-gold" data-prox-hatch="8">Открыть 8</button>
              ${hasPro ? '<button class="btn-game btn-green" data-prox-hatch="15">x15</button>' : ''}
              <button id="btnProxAutoHatch" class="btn-game ${ps.autoHatch ? 'btn-green' : 'btn-locked'}">${ps.autoHatch ? 'Авто: ВКЛ' : 'Авто'}</button>`;
            btns.querySelectorAll('[data-prox-hatch]').forEach(b => {
              b.addEventListener('click', () => {
                hatchPs99Eggs(parseInt(b.dataset.proxHatch, 10), false, ez.id);
              });
            });
            const autoB = $('btnProxAutoHatch');
            if (autoB) {
              autoB.addEventListener('click', () => {
                window.GameAudio.playClick();
                ps.selectedEggZone = ez.id;
                ps.autoHatch = !ps.autoHatch;
                autoHatchTimer = 0.2;
                lastEggPromptKey = '';
                hostApi.scheduleSave();
                updateHud();
              });
            }
          } else {
            btns.innerHTML = `<button class="btn-game btn-locked" disabled>Требуется Локация #${ez.id}</button>`;
          }
          eggPrompt.classList.remove('hidden');
        }
      } else {
        if (!eggPrompt.classList.contains('hidden')) {
          eggPrompt.classList.add('hidden');
          lastEggPromptKey = '';
          const strip = $('ps99PromptHatchStrip');
          if (strip) strip.classList.add('hidden');
        }
      }
    }

    // 2. Check Physical Energy Barrier ahead of maxZone
    if (barrierPrompt) {
      if (ps.maxZone < ZONES.length) {
        const borderZ = World3D.getZoneBorderZ(ps.maxZone);
        const distToBarrier = Math.abs(hero.z - borderZ);
        if (distToBarrier < 11.5) {
          const nextZ = getZone(ps.maxZone + 1);
          const canAfford = ps.coins >= nextZ.unlockCost;
          const bKey = nextZ.id + '|' + (canAfford ? 1 : 0);
          if (!nearBarrierShown || bKey !== lastBarrierPromptKey) {
            nearBarrierShown = true;
            lastBarrierPromptKey = bKey;
            $('ps99BarrierTitle').textContent = 'Барьер Локации #' + nextZ.id + ': ' + nextZ.name;
            $('ps99BarrierMeta').textContent = 'Биом: ' + nextZ.biomeName + ' • Цена снятия: ' + fmt(nextZ.unlockCost) + ' монет';
            const btn = $('btnPs99BreakBarrier');
            if (btn) {
              btn.textContent = canAfford ? ('Снять барьер (' + fmt(nextZ.unlockCost) + ')') : ('Нужно ' + fmt(nextZ.unlockCost) + ' монет');
              btn.className = 'btn-game ' + (canAfford ? 'btn-gold' : 'btn-locked');
            }
            barrierPrompt.classList.remove('hidden');
          }
        } else if (nearBarrierShown) {
          nearBarrierShown = false;
          barrierPrompt.classList.add('hidden');
        }
      } else if (nearBarrierShown) {
        nearBarrierShown = false;
        barrierPrompt.classList.add('hidden');
      }
    }
  }

  /* ==================== 3D SIMULATION + WEBGL RENDER + 3D-PROJECTED OVERLAY ==================== */
  function updateAndRender(dt, timeSec) {
    if (!running || !hostApi) return;
    const renderer = hostApi.getRenderer();
    if (!renderer) return;
    if (!breakableMeshes) breakableMeshes = World3D.buildBreakableMeshes(renderer);
    if (!eggPlazaMesh) eggPlazaMesh = World3D.buildEggPlazaWorld(renderer, ZONES);

    const ps = getPsState();
    const gp = ps.gamepasses || {};
    const speedMul = 1 + (ps.upgrades.petSpeed || 0) * 0.16;

    // 0. Boost Potion Timers & Auto-Hatch Loop
    if (ps.boosts) {
      if (ps.boosts.coins > 0) ps.boosts.coins = Math.max(0, ps.boosts.coins - dt);
      if (ps.boosts.dmg > 0) ps.boosts.dmg = Math.max(0, ps.boosts.dmg - dt);
      if (ps.boosts.luck > 0) ps.boosts.luck = Math.max(0, ps.boosts.luck - dt);
    }

    if (ps.autoHatch && !hatchAnimActive) {
      autoHatchTimer -= dt;
      if (autoHatchTimer <= 0) {
        autoHatchTimer = gp.autoHatchPro ? 0.55 : 1.15;
        const targetEggZ = nearPedestalZoneId || ps.selectedEggZone || ps.zone;
        const ez = getZone(targetEggZ);
        if (ez.id <= ps.maxZone && ps.coins >= ez.eggCost && ps.pets.length < 449) {
          hatchPs99Eggs(1, true, ez.id);
        }
      }
    }

    const mountTitanic = findMountedTitanic(ps);
    if (ps.ridingTitanic && !mountTitanic) {
      ps.ridingTitanic = false;
      ps.mountedTitanicUid = null;
    }
    const activeHb = (!mountTitanic && ps.hoverboardActive && ps.equippedHoverboard) ? getHoverboardDef(ps.equippedHoverboard) : null;

    // 1. Seamless Walkable 3D Hero Movement across Egg Plaza (+117) -> Zone 1 -> ... -> Barrier!
    const lockedBarrierZ = ps.maxZone < ZONES.length
      ? (World3D.getZoneBorderZ(ps.maxZone) + 1.65)
      : (World3D.getZoneBorderZ(ZONES.length) + 2.2);

    if (!activeSubModal && !hatchAnimActive) {
      let ix = joy.dx, iy = joy.dy;
      if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
      const mag = Math.hypot(ix, iy);
      if (mag > 0.08) {
        if (mag > 1) { ix /= mag; iy /= mag; }
        const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
        const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw);
        const mx = rightX * ix - fwdX * iy;
        const mz = rightZ * ix - fwdZ * iy;
        const mLen = Math.hypot(mx, mz) || 1;
        const baseSpd = activeHb ? (16.0 * activeHb.speedMul) : (mountTitanic ? 23.0 : 16.0);
        const spd = baseSpd * Math.min(1, mag);

        hero.x = Math.max(-17.2, Math.min(17.2, hero.x + (mx / mLen) * spd * dt));
        hero.z = Math.max(lockedBarrierZ, Math.min(117.2, hero.z + (mz / mLen) * spd * dt));
        hero.speed = spd;
        hero.walkCycle += dt * (mountTitanic ? 9.5 : 11);

        const targetYaw = Math.atan2(mx, mz);
        let diff = targetYaw - hero.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        hero.yaw += diff * Math.min(1, dt * 12);

        if (activeHb && Math.random() < dt * 18) {
          spawnParticles3D(hero.x - Math.sin(hero.yaw) * 1.1, 0.5, hero.z - Math.cos(hero.yaw) * 1.1, activeHb.accent, 1);
        } else if (mountTitanic && Math.random() < dt * 10) {
          spawnParticles3D(hero.x, 0.9, hero.z, mountTitanic.def.isMegaTitanic ? '#E879F9' : '#00F5FF', 1);
        }
      } else {
        hero.speed *= Math.max(0, 1 - dt * 10);
      }
    }

    // Clamp if barrier state changed
    if (hero.z < lockedBarrierZ) hero.z = lockedBarrierZ;

    // Detect Seamless Zone Transition while walking!
    const currentSpaceId = World3D.getZoneIdAtZ(hero.z); // 0 = Egg Plaza, 1..50 = Zone
    if (currentSpaceId >= 1 && currentSpaceId <= ps.maxZone && currentSpaceId !== activeBreakableZoneId) {
      ps.zone = currentSpaceId;
      populateBreakablesForZone(currentSpaceId);
      updateHud();
      if (window.SupabaseOnline) window.SupabaseOnline.syncNow();
    }

    // Update Proximity Prompts for 50 Egg Pedestals & Energy Barrier
    updateProximityPrompts(ps);

    // 2. Breakable Shake Cooldowns, Pop-in Animations & 5s / 10s Delayed Respawns!
    breakables.forEach(br => {
      if (br.shake > 0) br.shake = Math.max(0, br.shake - dt);
      if (br.spawnAnim > 0) br.spawnAnim = Math.max(0, br.spawnAnim - dt * 3.8);
    });
    for (let i = pendingRespawns.length - 1; i >= 0; i--) {
      const pr = pendingRespawns[i];
      pr.timer -= dt;
      if (pr.timer <= 0) {
        pendingRespawns.splice(i, 1);
        if (pr.zoneId === activeBreakableZoneId) {
          const spawned = spawnBreakable3D(getZone(activeBreakableZoneId), pr.isBoss, pr.kind);
          breakables.push(spawned);
          spawnParticles3D(spawned.x, 1.3, spawned.z, pr.isBoss ? '#E879F9' : pr.kind === 'chest' ? '#FACC15' : '#38BDF8', pr.isBoss ? 18 : 8);
        }
      }
    }

    // 3. 3D Pet Squad AI — Natural Curved Pack Trailing Behind Player & Behind Mounted Titanic!
    const inPlaza = currentSpaceId === 0;
    const backX = -Math.sin(hero.yaw);
    const backZ = -Math.cos(hero.yaw);
    const rightX = Math.cos(hero.yaw);
    const rightZ = -Math.sin(hero.yaw);

    // Pre-rank non-mounted followers strictly SMALLEST IN FRONT -> LARGEST IN BACK!
    const followers = squadActors
      .filter(a => !(mountTitanic && a.uid === mountTitanic.entry.uid))
      .slice()
      .sort((a, b) => {
        const ta = a.def.isMegaTitanic ? 3 : a.def.isTitanic ? 2 : a.def.isHuge ? 1 : 0;
        const tb = b.def.isMegaTitanic ? 3 : b.def.isTitanic ? 2 : b.def.isHuge ? 1 : 0;
        if (ta !== tb) return ta - tb;
        const pa = getPetPower(a.entry, ps);
        const pb = getPetPower(b.entry, ps);
        if (pa !== pb) return pa - pb;
        return String(a.uid).localeCompare(String(b.uid));
      });
    const followerRank = new Map();
    followers.forEach((f, i) => followerRank.set(f.uid, i));

    squadActors.forEach((a, idx) => {
      if (mountTitanic && a.uid === mountTitanic.entry.uid) {
        a.x = hero.x; a.z = hero.z; a.yaw = hero.yaw;
        a.hopPhase += dt * (hero.speed > 1 ? 8.0 : 3.2);
        return;
      }

      a.hopPhase += dt * (8.5 * speedMul);
      if (a.lunge > 0) a.lunge = Math.max(0, a.lunge - dt * 4.5);

      // When riding Titanic and moving, or in Egg Plaza, or Auto-Farm OFF -> Escort strictly behind you!
      const forceFollowBehind = inPlaza || (mountTitanic && (hero.speed > 3.5 || !ps.autoFarm));
      let target = !forceFollowBehind ? breakables.find(b => b.id === (tapTargetId || a.targetId)) : null;
      if (!forceFollowBehind && !target && ps.autoFarm && breakables.length > 0) {
        target = breakables[idx % breakables.length];
        a.targetId = target.id;
      }

      if (target) {
        const orbitAng = (idx * 1.12) + timeSec * 0.55;
        const ringR = target.hitRadius + (a.def.isMegaTitanic ? 4.2 : a.def.isTitanic ? 2.8 : a.def.isHuge ? 2.0 : 1.15);
        const gx = target.x + Math.cos(orbitAng) * ringR;
        const gz = target.z + Math.sin(orbitAng) * ringR;
        const dx = gx - a.x, dz = gz - a.z;
        const dist = Math.hypot(dx, dz);
        const moveSpd = Math.max(19.0 * speedMul, hero.speed * 1.3);
        if (dist > 0.55) {
          a.x += (dx / dist) * Math.min(dist, moveSpd * dt);
          a.z += (dz / dist) * Math.min(dist, moveSpd * dt);
          a.yaw = Math.atan2(dx, dz);
        } else {
          a.yaw = Math.atan2(target.x - a.x, target.z - a.z);
          a.atkCd -= dt * speedMul;
          if (a.atkCd <= 0) {
            a.atkCd = 0.56;
            a.lunge = 1.0;
            const hitDmg = Math.max(1, Math.round(getPetPower(a.entry, ps) * (a.dmgScale || 1)));
            damageBreakable(target, hitDmg, false, false);

            if (a.def.isMegaTitanic) {
              const splashDmg = Math.max(1, Math.round(hitDmg * 0.45));
              spawnParticles3D(target.x, 1.4, target.z, '#E879F9', 8);
              const nearby = breakables
                .filter(b => b.id !== target.id && Math.hypot(b.x - target.x, b.z - target.z) < 15.0)
                .slice(0, 3);
              nearby.forEach(nb => damageBreakable(nb, splashDmg, false, true));
            }
          }
        }
      } else {
        // Strict ordered escort pack BEHIND hero: smallest in front -> Huges -> Titanics -> Mega Titanics at the very back!
        const rank = followerRank.get(a.uid) || 0;
        const rowIdx = Math.floor(rank / 3);
        const slotInRow = rank % 3; // 0 = center, 1 = left, 2 = right
        const sideSign = slotInRow === 0 ? 0 : (slotInRow === 1 ? -1 : 1);
        const sizeTier = a.def.isMegaTitanic ? 3 : a.def.isTitanic ? 2 : a.def.isHuge ? 1 : 0;
        const sizePad = sizeTier === 3 ? 4.4 : sizeTier === 2 ? 2.9 : sizeTier === 1 ? 1.5 : 0.0;
        const mountExtraBack = mountTitanic ? (mountTitanic.def.isMegaTitanic ? 9.0 : 6.0) : 2.8;

        const backDist = mountExtraBack + rowIdx * 3.8 + sizeTier * 3.2 + sizePad + slotInRow * 0.15;
        const spreadUnit = sizeTier === 3 ? 5.0 : sizeTier === 2 ? 3.8 : sizeTier === 1 ? 2.8 : 2.1;
        const sideSpread = sideSign * (spreadUnit + Math.min(2, rowIdx) * 0.65);

        const gx = hero.x + backX * backDist + rightX * sideSpread;
        const gz = hero.z + backZ * backDist + rightZ * sideSpread;
        const dx = gx - a.x, dz = gz - a.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.35) {
          const followSpd = Math.max(20, hero.speed * 1.38);
          a.x += (dx / d) * Math.min(d, followSpd * dt);
          a.z += (dz / d) * Math.min(d, followSpd * dt);
          a.yaw = Math.atan2(dx, dz);
        } else {
          // Gently face the same direction as the hero when resting behind you
          let diff = hero.yaw - a.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          a.yaw += diff * Math.min(1, dt * 6);
        }
      }
    });

    // 4. 3D Magnetized Loot Orbs flying into the 3D Hero!
    const magnetPullSpd = (gp.superMagnet ? 58 : 28) + (ps.upgrades.magnet || 0) * 5;
    for (let i = lootOrbs.length - 1; i >= 0; i--) {
      const o = lootOrbs[i];
      o.age += dt;
      o.rot += dt * 7.5;
      if (o.age < (gp.superMagnet ? 0.14 : 0.34)) {
        o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
        o.vy -= 18 * dt;
        if (o.y < 0.55) { o.y = 0.55; o.vy = Math.abs(o.vy) * 0.35; }
      } else {
        const dx = hero.x - o.x, dy = (hero.y + 1.4) - o.y, dz = hero.z - o.z;
        const d = Math.hypot(dx, dy, dz) || 1;
        const spd = magnetPullSpd * dt;
        o.x += (dx / d) * spd; o.y += (dy / d) * spd; o.z += (dz / d) * spd;
        if (d < 1.2 || o.age > 1.8) lootOrbs.splice(i, 1);
      }
    }

    // 5. Floating Damage Texts & 3D Particles
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      floatTexts[i].y += floatTexts[i].vy * dt;
      floatTexts[i].life -= dt;
      if (floatTexts[i].life <= 0) floatTexts.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vy -= 10 * dt; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    // 6. BEGIN 3D WEBGL FRAME — Smooth Follow Camera (wider framing for colossal MEGA TITANIC!)
    const focusX = hero.x * 0.55;
    const focusZ = hero.z;
    const camDist = mountTitanic ? (mountTitanic.def.isMegaTitanic ? 36.5 : 30.5) : activeHb ? 26.0 : 24.5;
    const eye = [
      focusX + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
      Math.max(4.5, (mountTitanic && mountTitanic.def.isMegaTitanic ? 4.2 : 2.4) + Math.sin(camPitch) * camDist),
      focusZ + Math.cos(camYaw) * Math.cos(camPitch) * camDist
    ];
    const targetPt = [focusX, mountTitanic ? (mountTitanic.def.isMegaTitanic ? 4.2 : 2.6) : 1.7, focusZ - 1.2];
    renderer.beginFrame(eye, targetPt, timeSec);

    // Draw Ocean & Sky Floor anchored under Hero
    Mat4.fromTRS(matWorld, 0, 0, hero.z, 0, 0, 0, 1, 1, 1);
    renderer.drawMesh(breakableMeshes.skySea, matWorld);

    // Draw Pre-Location 50-Egg Pedestal Plaza when near south end
    if (hero.z > -44) {
      Mat4.identity(matWorld);
      renderer.drawMesh(eggPlazaMesh, matWorld);
    }

    // Draw Visible Connected 3D Zones around Hero!
    const minVisZid = Math.max(1, currentSpaceId - 1);
    const maxVisZid = Math.min(ZONES.length, currentSpaceId === 0 ? 2 : currentSpaceId + 2);
    for (let zid = minVisZid; zid <= maxVisZid; zid++) {
      const zObj = getZone(zid);
      Mat4.fromTRS(matWorld, 0, 0, World3D.getZoneCenterZ(zid), 0, 0, 0, 1, 1, 1);
      renderer.drawMesh(getZoneMesh(zObj), matWorld);
    }

    // Draw Physical Glowing 3D Energy Barrier locking the next Zone!
    if (ps.maxZone < ZONES.length) {
      const barrierZ = World3D.getZoneBorderZ(ps.maxZone);
      if (Math.abs(hero.z - barrierZ) < 115) {
        Mat4.fromTRS(matTemp, 0, 0, barrierZ, 0, 0, 0, 1, 1, 1);
        renderer.drawMesh(breakableMeshes.barrier, matTemp, 1, '#00F5FF');
      }
    }

    // Draw 3D Breakables in Active Zone (with smooth pop-in scale animation on 5s/10s respawn!)
    const shadowMesh = hostApi.getShadowMesh();
    breakables.forEach(br => {
      if (Math.abs(br.z - hero.z) > 105) return;
      const jx = br.shake > 0 ? Math.sin(timeSec * 72) * 0.22 : 0;
      const popSc = br.spawnAnim > 0 ? Math.max(0.15, 1.0 - br.spawnAnim * 0.85) : 1.0;
      const sc = (br.shake > 0 ? 1.0 + br.shake * 0.32 : 1.0) * popSc;
      const ry = br.kind === 'coins' || br.kind === 'diamonds' ? br.rotY + timeSec * 0.9 : br.rotY;

      if (shadowMesh) {
        const shS = (br.kind === 'boss' ? 3.2 : 1.3) * popSc;
        Mat4.fromTRS(matTemp, br.x, 0.25, br.z, 0, 0, 0, shS, 1, shS);
        renderer.drawMesh(shadowMesh, matTemp);
      }

      if (br.id === tapTargetId) {
        const trS = br.kind === 'boss' ? 1.9 : 1.05;
        Mat4.fromTRS(matTemp, br.x, 0.26, br.z, 0, timeSec * 2.4, 0, trS, 1, trS);
        renderer.drawMesh(breakableMeshes.targetRing, matTemp);
      }

      const mesh = breakableMeshes[br.kind] || breakableMeshes.coins;
      Mat4.fromTRS(matTemp, br.x + jx, br.y, br.z, 0, ry, 0, sc, sc, sc);
      renderer.drawMesh(mesh, matTemp, br.kind === 'boss' ? 2 : 0, '#E879F9');
    });

    function drawPetActor(rig, px, py, pz, pitch, yaw, hopPhase, sc) {
      if (shadowMesh) {
        Mat4.fromTRS(matTemp, px, 0.25, pz, 0, 0, 0, sc * 0.9, 1, sc * 0.9);
        renderer.drawMesh(shadowMesh, matTemp);
      }
      Mat4.fromTRS(matTemp, px, py, pz, pitch, yaw, 0, sc, sc, sc);
      renderer.drawMesh(rig.body, matTemp, rig.neonMode, rig.neonColor);

      if (rig.wingL && rig.wingR) {
        const flap = Math.sin(timeSec * 9.5 + hopPhase) * 0.58 + 0.14;
        Mat4.fromTRS(matChild, -0.68, 1.05, 0, 0, 0, flap, 1, 1, 1);
        Mat4.multiply(matWL, matTemp, matChild);
        renderer.drawMesh(rig.wingL, matWL, rig.neonMode, rig.neonColor);

        Mat4.fromTRS(matChild, 0.68, 1.05, 0, 0, 0, -flap, 1, 1, 1);
        Mat4.multiply(matWR, matTemp, matChild);
        renderer.drawMesh(rig.wingR, matWR, rig.neonMode, rig.neonColor);
      }
    }

    // Draw 3D Pet Squad
    let mountDrawn = false;
    squadActors.forEach(a => {
      const rig = getPetRig(a.def, a.entry.variant || 0);
      const isMount = mountTitanic && a.uid === mountTitanic.entry.uid;
      if (isMount) mountDrawn = true;
      const hop = isMount
        ? (hero.speed > 0.6 ? Math.abs(Math.sin(hero.walkCycle)) * 0.35 : Math.sin(timeSec * 3.0) * 0.14)
        : Math.abs(Math.sin(a.hopPhase)) * (a.def.isMegaTitanic ? 0.5 : a.def.isTitanic ? 0.42 : a.def.isHuge ? 0.52 : 0.46);
      drawPetActor(rig, a.x, a.y + hop, a.z, a.lunge * 0.35, a.yaw, a.hopPhase, rig.scale);
    });

    if (mountTitanic && !mountDrawn) {
      const rig = getPetRig(mountTitanic.def, mountTitanic.entry.variant || 0);
      const hop = hero.speed > 0.6 ? Math.abs(Math.sin(hero.walkCycle)) * 0.35 : Math.sin(timeSec * 3.0) * 0.14;
      drawPetActor(rig, hero.x, hero.y + hop, hero.z, 0, hero.yaw, timeSec * 4, rig.scale);
    }

    // Draw Sculpted 3D Hoverboard beneath Hero's feet!
    const hbHoverY = activeHb ? (0.42 + Math.sin(timeSec * 6.0) * 0.10) : 0;
    if (activeHb) {
      if (shadowMesh) {
        Mat4.fromTRS(matTemp, hero.x, 0.25, hero.z, 0, 0, 0, 1.5, 1, 1.5);
        renderer.drawMesh(shadowMesh, matTemp);
      }
      const tiltPitch = hero.speed > 1.5 ? 0.12 : 0;
      Mat4.fromTRS(matTemp, hero.x, hero.y + hbHoverY, hero.z, tiltPitch, hero.yaw, 0, 1.0, 1.0, 1.0);
      renderer.drawMesh(getHoverboardMesh(activeHb), matTemp, activeHb.neonMode, activeHb.accent);
    }

    // Draw Player's Customized 3D Hero Avatar (perched cleanly atop giant TITANIC or colossal MEGA TITANIC!)
    const heroMeshes = hostApi.getHeroMeshes();
    if (heroMeshes && heroMeshes.heroMesh) {
      const mountLift = mountTitanic ? (mountTitanic.def.isMegaTitanic ? 6.65 : 3.75) : (activeHb ? (hbHoverY + 0.34) : 0);
      const mountBob = mountTitanic ? (hero.speed > 0.6 ? Math.abs(Math.sin(hero.walkCycle)) * 0.35 : Math.sin(timeSec * 3.0) * 0.14) : 0;
      const swing = (!mountTitanic && !activeHb && hero.speed > 0.5) ? Math.sin(hero.walkCycle) * 0.55 : 0;
      if (shadowMesh && !mountTitanic && !activeHb) {
        Mat4.fromTRS(matTemp, hero.x, 0.25, hero.z, 0, 0, 0, 1.0, 1, 1.0);
        renderer.drawMesh(shadowMesh, matTemp);
      }
      Mat4.fromTRS(matTemp, hero.x, hero.y + mountLift + mountBob, hero.z, 0, hero.yaw, 0, 1.1, 1.1, 1.1);
      renderer.drawMesh(heroMeshes.heroMesh, matTemp);

      Mat4.fromTRS(matChild, 0, 0.9, 0, swing, 0, 0, 1, 1, 1);
      Mat4.multiply(matHA, matTemp, matChild);
      Mat4.fromTRS(matChild, 0, -0.9, 0, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(matHA, matHA, matChild);
      renderer.drawMesh(heroMeshes.heroLimbsA, matHA);

      Mat4.fromTRS(matChild, 0, 0.9, 0, -swing, 0, 0, 1, 1, 1);
      Mat4.multiply(matHB, matTemp, matChild);
      Mat4.fromTRS(matChild, 0, -0.9, 0, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(matHB, matHB, matChild);
      renderer.drawMesh(heroMeshes.heroLimbsB, matHB);
    }

    // Draw Live Remote Online Players in the Same PS99 Zone
    const Online = window.SupabaseOnline;
    const remotePsPlayers = Online ? Online.getRemotePlayers(hostApi.getState().playerId).filter(p => p.game_mode === 'ps99' && (p.ps99_zone || 1) === ps.zone) : [];
    const curCz = World3D.getZoneCenterZ(ps.zone);
    remotePsPlayers.forEach((rp, idx) => {
      const rx = -8 + (idx % 4) * 5.2;
      const rz = curCz + 11.5;
      const rHero = hostApi.getRemoteHeroRig(rp.hero_outfit, rp.hero_hat);
      if (rHero) {
        Mat4.fromTRS(matTemp, rx, 0.25, rz, 0, Math.PI, 0, 1.05, 1.05, 1.05);
        renderer.drawMesh(rHero.heroMesh, matTemp);
        renderer.drawMesh(rHero.heroLimbsA, matTemp);
        renderer.drawMesh(rHero.heroLimbsB, matTemp);
      }
    });

    // Draw 3D Spinning Magnetized Loot Coins & Diamonds
    lootOrbs.forEach(o => {
      Mat4.fromTRS(matTemp, o.x, o.y, o.z, o.isDiam ? 0 : Math.PI * 0.5, o.rot, 0, 1, 1, 1);
      renderer.drawMesh(o.isDiam ? breakableMeshes.lootDiam : breakableMeshes.lootCoin, matTemp);
    });

    renderer.drawParticles(particles);
    renderer.endFrame();

    // 7. 3D-Projected HP Bars, 50-Egg Pedestal Labels, Barrier Label & Floating Damage Numbers
    drawProjectedOverlay(renderer, remotePsPlayers, ps, curCz);

    uiSyncTimer -= dt;
    if (uiSyncTimer <= 0) {
      uiSyncTimer = 0.45;
      updateHud();
    }
  }

  function drawProjectedOverlay(renderer, remotePsPlayers, ps, curCz) {
    const ov = $('ps99OverlayCanvas');
    if (!ov) return;
    const w = window.innerWidth || 640;
    const h = window.innerHeight || 360;
    if (ov.width !== w || ov.height !== h) {
      ov.width = w;
      ov.height = h;
      cachedPs99OvCtx = ov.getContext('2d');
    }
    if (!cachedPs99OvCtx) cachedPs99OvCtx = ov.getContext('2d');
    const ctx = cachedPs99OvCtx;
    ctx.clearRect(0, 0, w, h);
    if (activeSubModal) return;

    // 1. Floating Labels for Physical 50 Egg Pedestals in Pre-Location Plaza!
    if (hero.z > -8) {
      ctx.font = '700 10.5px Russo One, sans-serif';
      ctx.textAlign = 'center';
      for (let i = 0; i < World3D.EGG_PEDESTALS.length; i++) {
        const ped = World3D.EGG_PEDESTALS[i];
        if (Math.abs(ped.z - hero.z) > 28) continue;
        const p = renderer.projectToScreen(ped.x, 3.65, ped.z);
        if (!p.visible) continue;
        const ez = getZone(ped.zoneId);
        const unlocked = ez.id <= ps.maxZone;
        const label = '#' + ez.id + ' • ' + fmt(ez.eggCost);
        ctx.fillStyle = '#0F172A';
        ctx.fillText(label, p.x + 1, p.y + 1);
        ctx.fillStyle = ped.zoneId === nearPedestalZoneId ? '#FEF08A' : unlocked ? '#7DD3FC' : '#94A3B8';
        ctx.fillText(label, p.x, p.y);
      }
    }

    // 2. Floating Label above the Physical Energy Barrier
    if (ps.maxZone < ZONES.length) {
      const bz = World3D.getZoneBorderZ(ps.maxZone);
      if (Math.abs(hero.z - bz) < 42) {
        const p = renderer.projectToScreen(0, 6.2, bz);
        if (p.visible) {
          const nz = getZone(ps.maxZone + 1);
          const txt = 'БАРЬЕР #' + nz.id + ': ' + nz.name + ' • ' + fmt(nz.unlockCost);
          ctx.font = '700 13px Russo One, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#0F172A';
          ctx.fillText(txt, p.x + 1.5, p.y + 1.5);
          ctx.fillStyle = '#00F5FF';
          ctx.fillText(txt, p.x, p.y);
        }
      }
    }

    // 3. Breakables HP Bars & Boss Chest Label / Respawn Countdown
    const bossRespawn = pendingRespawns.find(pr => pr.isBoss && pr.zoneId === activeBreakableZoneId);
    if (bossRespawn) {
      const bp = renderer.projectToScreen(0, 3.2, curCz);
      if (bp.visible) {
        ctx.font = '700 12px Russo One, sans-serif';
        ctx.textAlign = 'center';
        const txt = 'БОСС-СУНДУК ЧЕРЕЗ ' + Math.ceil(bossRespawn.timer) + 'с';
        ctx.fillStyle = '#0F172A';
        ctx.fillText(txt, bp.x + 1, bp.y + 1);
        ctx.fillStyle = '#E879F9';
        ctx.fillText(txt, bp.x, bp.y);
      }
    }

    breakables.forEach(br => {
      if (br.hp >= br.maxHp && br.kind !== 'boss' && br.id !== tapTargetId) return;
      const p = renderer.projectToScreen(br.x, br.barY, br.z);
      if (!p.visible) return;
      const bw = br.kind === 'boss' ? 124 : 62;
      const bh = br.kind === 'boss' ? 11 : 7;
      const pct = Math.max(0, br.hp / Math.max(1, br.maxHp));

      if (br.kind === 'boss') {
        ctx.font = '700 11px Russo One, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0F172A';
        ctx.fillText('БОСС-СУНДУК • ' + fmt(br.hp), p.x + 1, p.y - 7);
        ctx.fillStyle = '#FEF08A';
        ctx.fillText('БОСС-СУНДУК • ' + fmt(br.hp), p.x, p.y - 8);
      }

      ctx.fillStyle = 'rgba(10, 16, 40, 0.86)';
      ctx.fillRect(p.x - bw / 2 - 1, p.y - 1, bw + 2, bh + 2);
      ctx.fillStyle = br.kind === 'boss' ? '#E879F9' : '#4ADE80';
      ctx.fillRect(p.x - bw / 2, p.y, bw * pct, bh);
    });

    // 4. Remote Online Players
    remotePsPlayers.forEach((rp, idx) => {
      const rx = -8 + (idx % 4) * 5.2;
      const p = renderer.projectToScreen(rx, 3.0, curCz + 11.5);
      if (!p.visible) return;
      ctx.font = '700 11px Russo One, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(String(rp.nickname || 'Игрок'), p.x + 1, p.y + 1);
      ctx.fillStyle = '#7DD3FC';
      ctx.fillText(String(rp.nickname || 'Игрок'), p.x, p.y);
    });

    // 5. Floating Damage Numbers
    ctx.font = '700 14px Russo One, sans-serif';
    ctx.textAlign = 'center';
    floatTexts.forEach(ft => {
      const p = renderer.projectToScreen(ft.x, ft.y, ft.z);
      if (!p.visible) return;
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.7));
      ctx.fillStyle = '#0F172A';
      ctx.fillText(ft.text, p.x + 1.5, p.y + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, p.x, p.y);
    });
    ctx.globalAlpha = 1;
  }

  /* ==================== HUD & SEAMLESS ZONE STATUS ==================== */
  function updateHud() {
    if (!hostApi) return;
    const ps = getPsState();
    const gp = ps.gamepasses || {};
    const curSpace = World3D.getZoneIdAtZ(hero.z);
    const zone = getZone(curSpace === 0 ? 1 : curSpace);
    const maxSlots = getMaxEquipSlots(ps);

    $('ps99Coins').textContent = fmt(ps.coins);
    $('ps99Diamonds').textContent = fmt(ps.diamonds);
    const aisEl = $('ps99Aisiki');
    if (aisEl) aisEl.textContent = fmt(getAisiki());
    $('ps99Power').textContent = fmt(getTotalSquadPower());
    $('ps99SquadCount').textContent = ps.equippedUids.length + ' / ' + maxSlots;
    $('ps99ZoneName').textContent = curSpace === 0
      ? ('Пред-локация: Площадь 50 Яиц' + (gp.vip ? ' [VIP]' : ''))
      : ('#' + zone.id + '/50: ' + zone.name + (gp.vip ? ' [VIP]' : ''));

    const autoBtn = $('btnPs99AutoFarm');
    if (autoBtn) {
      autoBtn.classList.toggle('active-toggle', !!ps.autoFarm);
      autoBtn.textContent = ps.autoFarm ? 'Авто-Фарм: ВКЛ' : 'Авто-Фарм: ВЫКЛ';
    }

    const hbBtn = $('btnPs99Hoverboard');
    if (hbBtn) {
      const hb = getHoverboardDef(ps.equippedHoverboard);
      hbBtn.classList.toggle('active-toggle', !!(ps.hoverboardActive && hb));
      hbBtn.textContent = hb ? (ps.hoverboardActive ? 'Борд: ВКЛ' : 'Борд: ВЫКЛ') : 'Ховерборд';
    }

    const boostStrip = $('ps99BoostStrip');
    if (boostStrip) {
      const tags = [];
      if (ps.autoHatch) tags.push('Авто-Яйца');
      if (gp.vip) tags.push('VIP x2');
      if (gp.doubleDmg) tags.push('Урон x2');
      if (ps.boosts.coins > 0) tags.push('Монеты ' + fmtSec(ps.boosts.coins));
      if (ps.boosts.dmg > 0) tags.push('Сила ' + fmtSec(ps.boosts.dmg));
      if (ps.boosts.luck > 0) tags.push('Удача ' + fmtSec(ps.boosts.luck));
      boostStrip.textContent = tags.join(' • ');
      boostStrip.classList.toggle('hidden', tags.length === 0);
    }

    const nextZone = ZONES.find(z => z.id === ps.maxZone + 1);
    const unlockBtn = $('btnPs99UnlockZone');
    if (unlockBtn) {
      if (nextZone) {
        unlockBtn.classList.remove('hidden');
        unlockBtn.textContent = 'Барьер #' + nextZone.id + ' (' + fmt(nextZone.unlockCost) + ')';
      } else {
        unlockBtn.classList.add('hidden');
      }
    }

    const zoneRow = $('ps99ZonePills');
    if (zoneRow) {
      zoneRow.innerHTML = `<button class="ps99-zone-pill ${curSpace === 0 ? 'active' : ''}" data-ps-walk="0">50 Яиц</button>`;
      const plazaBtn = zoneRow.querySelector('[data-ps-walk="0"]');
      if (plazaBtn) plazaBtn.addEventListener('click', () => teleportOrUnlockZone(0));
    }
  }

  /* ==================== SUB-MODALS (4-TAB INVENTORY / AISIKI SHOP / MAP 50 / FUSION / UPGRADES) ==================== */
  function openSubModal(kind) {
    activeSubModal = kind;
    $('ps99SubBackdrop').classList.remove('hidden');
    renderSubModal();
  }
  function closeSubModal() {
    activeSubModal = null;
    $('ps99SubBackdrop').classList.add('hidden');
  }

  function renderSubModal() {
    const body = $('ps99SubBody');
    const title = $('ps99SubTitle');
    const ps = getPsState();
    const gp = ps.gamepasses || {};

    if (activeSubModal === 'shop') {
      const aisiki = getAisiki();
      title.textContent = 'Эксклюзивный Магазин (Айсики: ' + fmt(aisiki) + ')';

      body.innerHTML = `
        <div class="ps99-shop-banner">
          <div class="ps99-shop-banner-main">
            <strong>ЭКСКЛЮЗИВНЫЙ МАГАЗИН ЗА АЙСИКИ</strong>
            <small>Геймпасы навсегда, 3D Ховерборды, Эксклюзивное Яйцо Титана и Алмазы!</small>
          </div>
          <div class="curr-pill curr-aisik">
            <span class="svg-ic ic-sm">${window.GameIcons.get('aisik')}</span>
            <span>${fmt(aisiki)} Айсиков</span>
          </div>
        </div>

        <h3 class="ps99-shop-sec-title">Эксклюзивные Предложения</h3>
        <div class="ps99-shop-grid">
          <div class="ps99-gp-card is-exclusive-egg">
            <span class="ps99-gp-tag">ХИТ</span>
            <div class="ps99-gp-art">${Data.getEggSvg(ZONES[49])}</div>
            <div class="ps99-gp-name">Яйцо Титана</div>
            <div class="ps99-gp-desc">40% HUGE • 15% TITANIC • 5% MEGA TITANIC!</div>
            <button id="btnBuyExEgg" class="btn-game btn-green">Купить • 250 Айс.</button>
          </div>
          <div class="ps99-gp-card">
            <span class="ps99-gp-tag">АЛМАЗЫ</span>
            <div class="ps99-gp-art">${window.GameIcons.get('gem')}</div>
            <div class="ps99-gp-name">+50 000 Алмазов</div>
            <div class="ps99-gp-desc">Мгновенно пополняет алмазы PS99 для улучшений</div>
            <button id="btnBuyDiamPack" class="btn-game btn-blue">Купить • 150 Айс.</button>
          </div>
        </div>

        <h3 class="ps99-shop-sec-title">Геймпасы PS99 (Навсегда!)</h3>
        <div class="ps99-shop-grid">
          ${GAMEPASSES.map(g => {
            const owned = !!gp[g.id];
            return `<div class="ps99-gp-card ${owned ? 'owned' : ''}" style="--gp-col:${g.color}">
              <span class="ps99-gp-tag" style="background:${g.color}">${owned ? 'АКТИВЕН' : g.tag}</span>
              <div class="ps99-gp-badge-circle" style="background:linear-gradient(135deg, ${g.color}, ${g.accent})">
                <span class="svg-ic ic-md">${window.GameIcons.get(g.id === 'vip' ? 'crown' : g.id === 'superLuck' || g.id === 'hugeHunter' ? 'star' : g.id === 'doubleDmg' ? 'bolt' : 'paw')}</span>
              </div>
              <div class="ps99-gp-name">${g.name}</div>
              <div class="ps99-gp-desc">${g.desc}</div>
              <button class="btn-game ${owned ? 'btn-blue' : 'btn-green'}" data-buy-gp="${g.id}" ${owned ? 'disabled' : ''}>
                ${owned ? 'Куплено' : ('Купить • ' + g.cost + ' Айс.')}
              </button>
            </div>`;
          }).join('')}
        </div>

        <h3 class="ps99-shop-sec-title">3D Ховерборды (Летай по всем 50 локациям!)</h3>
        <div class="ps99-shop-grid">
          ${HOVERBOARDS.map(hb => {
            const owned = ps.ownedHoverboards.includes(hb.id);
            const eq = ps.equippedHoverboard === hb.id;
            return `<div class="ps99-hb-card ${eq ? 'equipped' : owned ? 'owned' : ''}" style="--gp-col:${hb.color}">
              <div class="ps99-hb-art">${Data.getHoverboardSvg(hb)}</div>
              <div class="ps99-gp-name">${hb.name}</div>
              <div class="ps99-gp-desc">${hb.desc}</div>
              <button class="btn-game ${eq ? 'btn-gold' : owned ? 'btn-blue' : 'btn-green'}" data-buy-hb="${hb.id}">
                ${eq ? 'Надет' : owned ? 'Надеть' : ('Купить • ' + hb.cost + ' Айс.')}
              </button>
            </div>`;
          }).join('')}
        </div>`;

      const exBtn = $('btnBuyExEgg');
      if (exBtn) exBtn.addEventListener('click', () => hatchExclusiveAisikiEgg());

      const diamBtn = $('btnBuyDiamPack');
      if (diamBtn) {
        diamBtn.addEventListener('click', () => {
          if (getAisiki() < 150) { hostApi.showToast('Нужно 150 Айсиков!', 'violet'); return; }
          spendAisiki(150);
          ps.diamonds += 50000;
          window.GameAudio.playCoin();
          hostApi.scheduleSave();
          updateHud();
          hostApi.showToast('+50 000 Алмазов PS99!', 'gold');
          renderSubModal();
        });
      }

      body.querySelectorAll('[data-buy-gp]').forEach(btn => {
        btn.addEventListener('click', () => buyGamepass(btn.dataset.buyGp));
      });
      body.querySelectorAll('[data-buy-hb]').forEach(btn => {
        btn.addEventListener('click', () => buyOrEquipHoverboard(btn.dataset.buyHb));
      });
    } else if (activeSubModal === 'map') {
      title.textContent = 'Карта 50 Локаций (Открыто ' + ps.maxZone + ' / 50)';
      const nextZ = ZONES.find(z => z.id === ps.maxZone + 1);
      body.innerHTML = `
        <div class="ps99-map-header">
          <div class="ps99-map-progress">
            <span>Прогресс мира: <b>${ps.maxZone} / 50 локаций</b> • Без телепортов — все локации соединены!</span>
            <div class="ps99-progress-track"><div class="ps99-progress-fill" style="width:${(ps.maxZone / 50) * 100}%"></div></div>
          </div>
          <div class="ps99-map-header-btns">
            <button id="btnMapToPlaza" class="btn-game btn-blue">К 50 Яйцам</button>
            ${nextZ ? `<button id="btnMapUnlockNext" class="btn-game btn-gold">Снять барьер #${nextZ.id} (${fmt(nextZ.unlockCost)})</button>` : '<span class="ps99-map-complete">ВСЕ 50 ЛОКАЦИЙ ОТКРЫТЫ!</span>'}
          </div>
        </div>
        <div class="ps99-map-biomes">
          ${BIOMES.map(b => {
            const bZones = ZONES.filter(z => z.biomeIdx === b.id);
            return `<div class="ps99-map-biome" style="border-color:${b.mapCol}">
              <div class="ps99-map-biome-head" style="background:linear-gradient(90deg, ${b.mapCol}55, transparent)">
                <strong>Мир ${b.id + 1}: ${b.name}</strong>
                <small>Локации #${b.id * 5 + 1} - #${b.id * 5 + 5}</small>
              </div>
              <div class="ps99-map-grid">
                ${bZones.map(z => {
                  const unlocked = z.id <= ps.maxZone;
                  const isCur = z.id === ps.zone;
                  const isNext = z.id === ps.maxZone + 1;
                  return `<button class="ps99-map-tile ${isCur ? 'current' : unlocked ? 'unlocked' : isNext ? 'next-unlock' : 'locked'}" style="--biome-col:${b.mapCol}" data-map-zone="${z.id}">
                    <span class="ps99-map-num">${z.id}</span>
                    <span class="ps99-map-zname">${z.name}</span>
                    <small>${isCur ? 'Ты здесь' : unlocked ? 'Перейти' : isNext ? ('Барьер: ' + fmt(z.unlockCost)) : 'За барьером'}</small>
                  </button>`;
                }).join('')}
              </div>
            </div>`;
          }).join('')}
        </div>`;

      const plBtn = $('btnMapToPlaza');
      if (plBtn) plBtn.addEventListener('click', () => { teleportOrUnlockZone(0); closeSubModal(); });
      const nextBtn = $('btnMapUnlockNext');
      if (nextBtn && nextZ) {
        nextBtn.addEventListener('click', () => { if (unlockNextBarrier()) renderSubModal(); });
      }
      body.querySelectorAll('[data-map-zone]').forEach(btn => {
        btn.addEventListener('click', () => {
          const zid = parseInt(btn.dataset.mapZone, 10);
          if (zid <= ps.maxZone) { teleportOrUnlockZone(zid); closeSubModal(); }
          else if (zid === ps.maxZone + 1) { if (unlockNextBarrier()) renderSubModal(); }
          else hostApi.showToast('Сначала сними барьер Локации #' + (ps.maxZone + 1) + '!', 'violet');
        });
      });
    } else if (activeSubModal === 'pets') {
      const maxSlots = getMaxEquipSlots(ps);
      const idxInfo = getIndexBonuses(ps);
      title.textContent = 'ИНВЕНТАРЬ • Экипировано: ' + ps.equippedUids.length + ' / ' + maxSlots;

      const tabsHtml = `
        <div class="boutique-tabs ps99-inv-tabs">
          <button class="boutique-tab ${petsTab === 'squad' ? 'active' : ''}" data-pets-tab="squad">Питомцы (${ps.pets.length})</button>
          <button class="boutique-tab ${petsTab === 'index' ? 'active' : ''}" data-pets-tab="index">Индекс (${idxInfo.count}/${ALL_PETS.length})</button>
          <button class="boutique-tab ${petsTab === 'potions' ? 'active' : ''}" data-pets-tab="potions">Зелья</button>
          <button class="boutique-tab ${petsTab === 'hoverboards' ? 'active' : ''}" data-pets-tab="hoverboards">Ховерборды (${ps.ownedHoverboards.length}/${HOVERBOARDS.length})</button>
        </div>`;

      if (petsTab === 'squad') {
        const eqSet = new Set(ps.equippedUids);
        const sorted = [...ps.pets].sort((a, b) => getPetPower(b, ps) - getPetPower(a, ps));
        const hasTitanic = !!findBestRideableTitanic(ps);
        body.innerHTML = tabsHtml + `
          <div class="ps99-pets-toolbar">
            <div class="ps99-toolbar-btns">
              <button id="btnPsAutoBest" class="btn-game btn-green">Надеть лучших</button>
              <button id="btnPsDelWeak" class="btn-game btn-locked">Удалить слабых</button>
            </div>
            <span class="ps99-toolbar-info">Экипировано: <b>${ps.equippedUids.length}/${maxSlots}</b> • Сила: <b>${fmt(getTotalSquadPower())}</b>${hasTitanic ? ' • Нажми на TITANIC в 3D мире, чтобы сесть верхом!' : ''}</span>
          </div>
          <div class="ps99-pets-grid">
            ${sorted.map(entry => {
              const def = getPetDef(entry.petId);
              const eq = eqSet.has(entry.uid);
              const tCls = def.isMegaTitanic ? 'is-mega-titanic' : def.isTitanic ? 'is-titanic' : def.isHuge ? 'is-huge' : '';
              const vCls = entry.variant === 3 ? 'is-dm' : entry.variant === 2 ? 'is-rainbow' : '';
              const vTag = entry.variant === 3 ? 'DM x20' : entry.variant === 2 ? 'RAINBOW' : entry.variant === 1 ? 'GOLD' : '';
              return `<button class="ps99-pet-card ${eq ? 'equipped' : ''} ${tCls} ${vCls}" data-ps-toggle="${entry.uid}">
                ${eq ? '<span class="ps99-eq-badge">В бою</span>' : ''}
                ${vTag ? `<span class="ps99-dm-badge">${vTag}</span>` : ''}
                <div class="ps99-pet-art">${Data.getPetSvg(def, entry.variant)}</div>
                <div class="ps99-pet-name">${variantShortPrefix(entry.variant)}${def.name}</div>
                <div class="ps99-pet-pow">Сила: ${fmt(getPetPower(entry, ps))}</div>
              </button>`;
            }).join('')}
          </div>`;

        $('btnPsAutoBest').addEventListener('click', () => { window.GameAudio.playClick(); autoEquipBest(false); renderSubModal(); });
        $('btnPsDelWeak').addEventListener('click', () => { window.GameAudio.playClick(); deleteWeakPets(); renderSubModal(); });
        body.querySelectorAll('[data-ps-toggle]').forEach(btn => btn.addEventListener('click', () => {
          window.GameAudio.playClick();
          const uid = btn.dataset.psToggle;
          const idx = ps.equippedUids.indexOf(uid);
          if (idx >= 0) { if (ps.equippedUids.length > 1) ps.equippedUids.splice(idx, 1); }
          else if (ps.equippedUids.length < maxSlots) ps.equippedUids.push(uid);
          else hostApi.showToast('Максимум ' + maxSlots + ' питомцев! Купи +15 или Армию 99 в Магазине!', 'violet');
          rebuildSquadActors(false); updateHud(); renderSubModal(); hostApi.scheduleSave();
        }));
      } else if (petsTab === 'index') {
        const discSet = new Set(ps.discoveredIds || []);
        const filters = [
          { id: 'all', label: 'Все (' + ALL_PETS.length + ')' },
          { id: 'mega', label: 'MEGA TITANIC (4)' },
          { id: 'titanic', label: 'TITANIC (8)' },
          { id: 'huge', label: 'HUGE (20)' },
          { id: 'secret', label: 'Секретные' },
          { id: 'mythic', label: 'Мифические' }
        ];
        const filtered = ALL_PETS.filter(p => {
          if (indexFilter === 'mega') return !!p.isMegaTitanic;
          if (indexFilter === 'titanic') return !!p.isTitanic && !p.isMegaTitanic;
          if (indexFilter === 'huge') return !!p.isHuge && !p.isTitanic;
          if (indexFilter === 'secret') return p.rarity === 'Секретный';
          if (indexFilter === 'mythic') return p.rarity === 'Мифический';
          return true;
        });
        const shown = indexFilter === 'all'
          ? [...filtered.filter(p => p.isMegaTitanic || p.isTitanic || p.isHuge), ...filtered.filter(p => !p.isHuge).slice(0, 120)]
          : filtered;

        body.innerHTML = tabsHtml + `
          <div class="ps99-index-summary">
            <div>Открыто в Индексе: <b>${idxInfo.count} / ${ALL_PETS.length}</b> • Бонус: <b>+${idxInfo.slots} слотов, +${Math.round(idxInfo.luck * 100)}% удачи</b></div>
            <div class="ps99-index-milestones">
              ${INDEX_MILESTONES.map(m => `<span class="ps99-milestone-chip ${idxInfo.count >= m.count ? 'done' : ''}">${m.count}: ${m.label}</span>`).join('')}
            </div>
          </div>
          <div class="ps99-index-filters">
            ${filters.map(f => `<button class="ps99-zone-pill ${indexFilter === f.id ? 'active' : ''}" data-idx-filter="${f.id}">${f.label}</button>`).join('')}
          </div>
          <div class="ps99-pets-grid">
            ${shown.map(p => {
              const found = discSet.has(p.id);
              const tCls = p.isMegaTitanic ? 'is-mega-titanic' : p.isTitanic ? 'is-titanic' : p.isHuge ? 'is-huge' : '';
              return `<div class="ps99-pet-card ${tCls} ${found ? '' : 'ps99-undiscovered'}">
                <div class="ps99-pet-art">${Data.getPetSvg(p, 0)}</div>
                <div class="ps99-pet-name">${found ? p.name : '???'}</div>
                <div class="ps99-pet-pow">${p.zoneId ? ('Яйцо #' + p.zoneId + ' • ' + p.rarity) : p.rarity}</div>
              </div>`;
            }).join('')}
          </div>`;

        body.querySelectorAll('[data-idx-filter]').forEach(btn => {
          btn.addEventListener('click', () => {
            window.GameAudio.playClick();
            indexFilter = btn.dataset.idxFilter;
            renderSubModal();
          });
        });
      } else if (petsTab === 'potions') {
        const potions = [
          { key: 'coins', name: 'Зелье Монет x2', desc: 'x2 к монетам на 3 мин', cost: 40, left: ps.boosts.coins || 0, btnCls: 'btn-gold' },
          { key: 'dmg', name: 'Зелье Урона x2', desc: 'x2 к силе отряда на 3 мин', cost: 50, left: ps.boosts.dmg || 0, btnCls: 'btn-purple' },
          { key: 'luck', name: 'Зелье Удачи x3', desc: 'x3 шанс HUGE/TITANIC (3м)', cost: 75, left: ps.boosts.luck || 0, btnCls: 'btn-blue' }
        ];
        body.innerHTML = tabsHtml + `
          <div class="ps99-potions-row">
            ${potions.map(pt => `<div class="ps99-upg-card">
              <div class="ps99-pet-name">${pt.name}</div>
              <div class="ps99-pet-pow">${pt.left > 0 ? ('Активно: ' + fmtSec(pt.left)) : pt.desc}</div>
              <button class="btn-game ${pt.btnCls}" data-ps-potion="${pt.key}" data-ps-cost="${pt.cost}">Выпить (${pt.cost} алм.)</button>
            </div>`).join('')}
          </div>`;
        body.querySelectorAll('[data-ps-potion]').forEach(btn => btn.addEventListener('click', () => {
          const key = btn.dataset.psPotion, cost = parseInt(btn.dataset.psCost, 10);
          if (ps.diamonds < cost) { hostApi.showToast('Нужно ' + cost + ' алмазов!', 'violet'); return; }
          ps.diamonds -= cost;
          ps.boosts[key] = (ps.boosts[key] || 0) + 180;
          window.GameAudio.playHatch(false);
          hostApi.showToast('Зелье активировано (+3 минуты)!', 'gold');
          hostApi.scheduleSave(); updateHud(); renderSubModal();
        }));
      } else if (petsTab === 'hoverboards') {
        body.innerHTML = tabsHtml + `
          <div class="ps99-shop-grid">
            ${HOVERBOARDS.map(hb => {
              const owned = ps.ownedHoverboards.includes(hb.id);
              const eq = ps.equippedHoverboard === hb.id;
              return `<div class="ps99-hb-card ${eq ? 'equipped' : owned ? 'owned' : ''}" style="--gp-col:${hb.color}">
                <div class="ps99-hb-art">${Data.getHoverboardSvg(hb)}</div>
                <div class="ps99-gp-name">${hb.name}</div>
                <div class="ps99-gp-desc">${hb.desc}</div>
                <button class="btn-game ${eq ? 'btn-gold' : owned ? 'btn-blue' : 'btn-green'}" data-inv-hb="${hb.id}">
                  ${eq ? (ps.hoverboardActive ? 'Летишь сейчас!' : 'Включить полёт') : owned ? 'Надеть' : ('Купить • ' + hb.cost + ' Айс.')}
                </button>
              </div>`;
            }).join('')}
          </div>`;
        body.querySelectorAll('[data-inv-hb]').forEach(btn => {
          btn.addEventListener('click', () => buyOrEquipHoverboard(btn.dataset.invHb));
        });
      }

      body.querySelectorAll('[data-pets-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
          window.GameAudio.playClick();
          petsTab = btn.dataset.petsTab;
          renderSubModal();
        });
      });
    } else if (activeSubModal === 'machine') {
      title.textContent = 'Золото (x3) • Радуга (x8) • Тёмная Материя (x20)';
      const groups = {};
      ps.pets.forEach(p => {
        if ((p.variant || 0) >= 3) return;
        const key = p.petId + '_' + (p.variant || 0);
        if (!groups[key]) groups[key] = { petId: p.petId, variant: p.variant || 0, list: [] };
        groups[key].list.push(p);
      });
      const rows = Object.values(groups).sort((a, b) => b.list.length - a.list.length);
      const readyCount = rows.filter(g => g.list.length >= 5).length;

      body.innerHTML = `
        <div class="ps99-machine-note">
          <div><b>5 Обычных</b> = <b>Золотой (x3)</b> • <b>5 Золотых</b> = <b>Радужный (x8)</b> • <b>5 Радужных</b> = <b>Тёмная Материя (x20!)</b></div>
          <button id="btnPsFuseAll" class="btn-game ${readyCount > 0 ? 'btn-purple' : 'btn-locked'}" ${readyCount > 0 ? '' : 'disabled'}>Объединить все (${readyCount})</button>
        </div>
        <div class="ps99-machine-grid">
          ${rows.slice(0, 60).map(g => {
            const def = getPetDef(g.petId);
            const ready = g.list.length >= 5;
            const nv = g.variant + 1;
            const btnCls = !ready ? 'btn-locked' : nv === 3 ? 'btn-purple' : nv === 2 ? 'btn-blue' : 'btn-gold';
            const cta = !ready ? 'Нужно 5 шт.' : nv === 3 ? 'Тёмная Материя x20!' : nv === 2 ? 'Радужный x8!' : 'Золотой x3!';
            return `<div class="ps99-machine-card ${nv === 3 ? 'is-dm' : ''}">
              <div class="ps99-pet-art">${Data.getPetSvg(def, nv)}</div>
              <div class="ps99-pet-name">${variantLabel(nv)} ${def.name}</div>
              <div class="ps99-pet-pow">Есть: ${g.list.length} / 5 (${variantLabel(g.variant)})</div>
              <button class="btn-game ${btnCls}" data-ps-fuse="${g.petId}" data-ps-var="${g.variant}" ${ready ? '' : 'disabled'}>${cta}</button>
            </div>`;
          }).join('')}
        </div>`;

      const fuseAllBtn = $('btnPsFuseAll');
      if (fuseAllBtn && readyCount > 0) {
        fuseAllBtn.addEventListener('click', () => {
          let crafted = 0;
          for (let v = 0; v <= 2; v++) {
            const byId = {};
            ps.pets.forEach(p => {
              if ((p.variant || 0) !== v) return;
              if (!byId[p.petId]) byId[p.petId] = [];
              byId[p.petId].push(p);
            });
            Object.keys(byId).forEach(pid => {
              const arr = byId[pid];
              const times = Math.floor(arr.length / 5);
              if (times <= 0) return;
              const rm = new Set(arr.slice(0, times * 5).map(x => x.uid));
              ps.pets = ps.pets.filter(p => !rm.has(p.uid));
              for (let k = 0; k < times; k++) {
                ps.pets.unshift({ uid: 'psf_' + Date.now() + '_' + Math.floor(Math.random() * 999999) + '_' + k, petId: pid, variant: v + 1 });
                crafted++;
              }
            });
          }
          if (crafted > 0) {
            autoEquipBest(true);
            window.GameAudio.playHatch(true);
            hostApi.showToast('Массовое слияние: создано ' + crafted + ' усиленных питомцев!', 'gold');
            renderSubModal();
          }
        });
      }

      body.querySelectorAll('[data-ps-fuse]').forEach(btn => btn.addEventListener('click', () => {
        const petId = btn.dataset.psFuse, v = parseInt(btn.dataset.psVar, 10);
        const matches = ps.pets.filter(p => p.petId === petId && (p.variant || 0) === v);
        if (matches.length < 5) return;
        const rm = new Set(matches.slice(0, 5).map(x => x.uid));
        ps.pets = ps.pets.filter(p => !rm.has(p.uid));
        ps.pets.unshift({ uid: 'psf_' + Date.now() + '_' + Math.floor(Math.random() * 99999), petId, variant: v + 1 });
        autoEquipBest(true);
        window.GameAudio.playHatch(true);
        hostApi.showToast('Создан ' + variantLabel(v + 1) + ' 3D питомец!', 'gold');
        renderSubModal();
      }));
    } else if (activeSubModal === 'upgrades') {
      title.textContent = 'Улучшения и 10 Перерождений';
      const u = ps.upgrades;
      const items = [
        { key: 'equipSlots', name: '+1 Слот питомца', desc: 'Отряд: ' + getMaxEquipSlots(ps) + ' активных', lvl: u.equipSlots, max: 11, cost: Math.round(45 * Math.pow(2.15, u.equipSlots)) },
        { key: 'tapPower', name: 'Сила Тапа', desc: 'Урон тапа: ' + fmt(getTapDamage(ps)), lvl: u.tapPower, max: 25, cost: Math.round(30 * Math.pow(1.75, u.tapPower)) },
        { key: 'petSpeed', name: 'Скорость 3D отряда', desc: '+' + (u.petSpeed * 16) + '% скорости', lvl: u.petSpeed, max: 18, cost: Math.round(35 * Math.pow(1.85, u.petSpeed)) },
        { key: 'eggLuck', name: 'Удача HUGE & TITANIC', desc: '+' + (u.eggLuck * 30) + '% к шансу редких', lvl: u.eggLuck, max: 20, cost: Math.round(60 * Math.pow(1.9, u.eggLuck)) },
        { key: 'magnet', name: 'Магнит и Добыча', desc: '+' + ((u.magnet || 0) * 14) + '% монет и алмазов', lvl: u.magnet || 0, max: 20, cost: Math.round(50 * Math.pow(1.85, u.magnet || 0)) }
      ];
      const maxRebirths = 10;
      const rebirths = ps.rebirths || 0;
      const rebirthReqZone = Math.min(50, (rebirths + 1) * 5);
      const canRebirth = rebirths < maxRebirths && ps.maxZone >= rebirthReqZone;

      body.innerHTML = `
        <div class="ps99-upg-grid">
          ${items.map(it => {
            const maxed = it.lvl >= it.max;
            return `<div class="ps99-upg-card">
              <div class="ps99-pet-name">${it.name} (Ур. ${it.lvl}/${it.max})</div>
              <div class="ps99-pet-pow">${it.desc}</div>
              <button class="btn-game ${maxed ? 'btn-blue' : 'btn-green'}" data-ps-upg="${it.key}" data-ps-cost="${it.cost}" ${maxed ? 'disabled' : ''}>
                ${maxed ? 'Максимум' : ('Купить (' + fmt(it.cost) + ' алм.)')}
              </button>
            </div>`;
          }).join('')}
        </div>

        <div class="ps99-rebirth-card">
          <div>
            <strong>ПЕРЕРОЖДЕНИЕ #${Math.min(maxRebirths, rebirths + 1)} из ${maxRebirths}</strong>
            <p>${rebirths >= maxRebirths ? 'Достигнут максимальный уровень Перерождения (x11 к силе и монетам)!' : ('Навсегда даёт +100% к силе и монетам, +1 слот отряда и +45% к удаче TITANIC! Питомцы, Геймпасы, Ховерборды, алмазы и Индекс сохраняются. Требуется Локация #' + rebirthReqZone + '.')}</p>
          </div>
          <button id="btnPsRebirth" class="btn-game ${canRebirth ? 'btn-purple' : 'btn-locked'}" ${canRebirth ? '' : 'disabled'}>
            ${rebirths >= maxRebirths ? 'Максимум!' : canRebirth ? 'Переродиться!' : ('Открой Локацию #' + rebirthReqZone)}
          </button>
        </div>`;

      body.querySelectorAll('[data-ps-upg]').forEach(btn => btn.addEventListener('click', () => {
        const key = btn.dataset.psUpg, cost = parseInt(btn.dataset.psCost, 10);
        if (ps.diamonds < cost) { hostApi.showToast('Нужно ' + fmt(cost) + ' алмазов!', 'violet'); return; }
        ps.diamonds -= cost; ps.upgrades[key] = (ps.upgrades[key] || 0) + 1;
        window.GameAudio.playCoin();
        if (key === 'equipSlots') autoEquipBest(true);
        hostApi.scheduleSave(); updateHud(); renderSubModal();
      }));

      const rbBtn = $('btnPsRebirth');
      if (rbBtn && canRebirth) {
        rbBtn.addEventListener('click', () => {
          ps.rebirths = (ps.rebirths || 0) + 1;
          ps.coins = 0; ps.zone = 1; ps.maxZone = 1; ps.selectedEggZone = 1;
          autoEquipBest(true); placeHeroInZone(0);
          window.GameAudio.playHatch(true);
          hostApi.showToast('Перерождение #' + ps.rebirths + '! Сила и монеты выросли навсегда!', 'gold');
          hostApi.scheduleSave(); updateHud(); renderSubModal();
        });
      }
    }
  }

  /* ==================== ADMIN HELPERS ==================== */
  function unlockAllZones() {
    const ps = getPsState();
    ps.maxZone = ZONES.length;
    hostApi.scheduleSave();
    updateHud();
  }

  function grantAllPassesAndBoards() {
    const ps = getPsState();
    GAMEPASSES.forEach(g => { ps.gamepasses[g.id] = true; });
    HOVERBOARDS.forEach(hb => {
      if (!ps.ownedHoverboards.includes(hb.id)) ps.ownedHoverboards.push(hb.id);
    });
    ps.equippedHoverboard = 'hb_cosmic';
    ps.hoverboardActive = true;
    autoEquipBest(true);
    hostApi.scheduleSave();
    updateHud();
  }

  function spawnAdminPet(petId, variant) {
    const ps = getPsState();
    const def = getPetDef(petId);
    const v = Math.max(0, Math.min(3, Number(variant) || 0));
    const entry = {
      uid: 'psp_adm_' + Date.now() + '_' + Math.floor(Math.random() * 999999),
      petId: def.id,
      variant: v
    };
    ps.pets.unshift(entry);
    if (!ps.discoveredIds.includes(def.id)) ps.discoveredIds.push(def.id);
    autoEquipBest(true);
    hostApi.scheduleSave();
    updateHud();
    return def;
  }

  /* ==================== 3D TOUCH PICKING, CAMERA ORBIT & JOYSTICK ==================== */
  function pick3DBreakableAt(clientX, clientY) {
    const renderer = hostApi.getRenderer();
    if (!renderer || breakables.length === 0) return null;
    let best = null, bestDist = 86;
    for (const br of breakables) {
      const p = renderer.projectToScreen(br.x, br.kind === 'boss' ? 2.1 : 1.1, br.z);
      if (!p.visible) continue;
      const d = Math.hypot(clientX - p.x, clientY - p.y);
      const hitLimit = br.kind === 'boss' ? 96 : 64;
      if (d < hitLimit && d < bestDist) { bestDist = d; best = br; }
    }
    return best;
  }

  function pick3DPetAt(clientX, clientY) {
    const renderer = hostApi.getRenderer();
    if (!renderer || squadActors.length === 0) return null;
    let best = null, bestDist = 140;
    for (const a of squadActors) {
      const midH = a.def.isMegaTitanic ? 2.8 : a.def.isTitanic ? 1.7 : a.def.isHuge ? 1.15 : 0.7;
      const p = renderer.projectToScreen(a.x, a.y + midH, a.z);
      if (!p.visible) continue;
      const d = Math.hypot(clientX - p.x, clientY - p.y);
      const hitLimit = a.def.isMegaTitanic ? 132 : a.def.isTitanic ? 90 : a.def.isHuge ? 56 : 36;
      if (d < hitLimit && d < bestDist) {
        bestDist = d;
        best = a;
      }
    }
    return best;
  }

  function init(api) {
    hostApi = api;

    $('btnPs99Back').addEventListener('click', () => { window.GameAudio.playClick(); stop(); hostApi.returnToHub(); });
    $('btnPs99AutoFarm').addEventListener('click', () => {
      window.GameAudio.playClick();
      const ps = getPsState(); ps.autoFarm = !ps.autoFarm;
      updateHud(); hostApi.scheduleSave();
    });
    const hbBtn = $('btnPs99Hoverboard');
    if (hbBtn) hbBtn.addEventListener('click', () => { window.GameAudio.playClick(); toggleHoverboard(); });

    $('btnPs99UnlockZone').addEventListener('click', () => unlockNextBarrier());

    const breakBtn = $('btnPs99BreakBarrier');
    if (breakBtn) breakBtn.addEventListener('click', () => unlockNextBarrier());

    const mapOpenBtn = $('btnPs99OpenMap');
    if (mapOpenBtn) mapOpenBtn.addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('map'); });
    const shopOpenBtn = $('btnPs99OpenShop');
    if (shopOpenBtn) shopOpenBtn.addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('shop'); });
    $('btnPs99OpenPets').addEventListener('click', () => { window.GameAudio.playClick(); petsTab = 'squad'; openSubModal('pets'); });
    $('btnPs99OpenMachine').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('machine'); });
    $('btnPs99OpenUpgrades').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('upgrades'); });
    $('btnPs99OpenOnline').addEventListener('click', () => { window.GameAudio.playClick(); hostApi.openOnlineModal(); });
    const hudCfgBtn = $('btnPs99HudSettings');
    if (hudCfgBtn) hudCfgBtn.addEventListener('click', () => {
      window.GameAudio.playClick();
      if (window.HudEditor) window.HudEditor.openEditor('ps99');
    });
    $('btnPs99SubClose').addEventListener('click', () => { window.GameAudio.playClick(); closeSubModal(); });
    $('ps99SubBackdrop').addEventListener('click', e => { if (e.target === $('ps99SubBackdrop')) closeSubModal(); });
    const hatchAnimScene = $('ps99HatchAnimScene');
    if (hatchAnimScene) {
      hatchAnimScene.addEventListener('click', () => {
        if (hatchAnimActive && hatchAnimStage !== 'reveal') {
          revealPs99HatchResults();
        }
      });
    }
    const btnHatchOk = $('btnPs99HatchOk');
    if (btnHatchOk) {
      btnHatchOk.addEventListener('click', () => {
        window.GameAudio.playClick();
        closePs99HatchOverlay();
      });
    }

    // Compact 3D Movement Joystick for PS99
    const joyZone = $('ps99JoystickZone');
    const joyKnob = $('ps99JoystickKnob');
    if (joyZone && joyKnob) {
      const updJoy = (cx, cy) => {
        const rect = joyZone.getBoundingClientRect();
        const maxR = rect.width * 0.36;
        let dx = cx - (rect.left + rect.width / 2), dy = cy - (rect.top + rect.height / 2);
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
        joy.dx = dx / maxR; joy.dy = dy / maxR;
        joyKnob.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
      };
      joyZone.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        window.GameAudio.unlock();
        joy.active = true; joy.id = e.pointerId;
        if (joyZone.setPointerCapture) try { joyZone.setPointerCapture(e.pointerId); } catch (_) {}
        updJoy(e.clientX, e.clientY);
      });
      joyZone.addEventListener('pointermove', e => { if (joy.active && e.pointerId === joy.id) updJoy(e.clientX, e.clientY); });
      const endJ = e => { if (e.pointerId !== joy.id) return; joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0; joyKnob.style.transform = 'translate(0,0)'; };
      joyZone.addEventListener('pointerup', endJ);
      joyZone.addEventListener('pointercancel', endJ);
    }

    // 3D Touch Layer: Tap = Attack 3D Breakable, Drag = Orbit 3D Camera
    const touchLayer = $('ps99TouchLayer');
    if (touchLayer) {
      touchLayer.addEventListener('pointerdown', e => {
        if (!running || activeSubModal || hatchAnimActive) return;
        window.GameAudio.unlock();
        touchDrag.active = true; touchDrag.id = e.pointerId;
        touchDrag.startX = touchDrag.lastX = e.clientX;
        touchDrag.startY = touchDrag.lastY = e.clientY;
        touchDrag.moved = 0;
      });
      window.addEventListener('pointermove', e => {
        if (!touchDrag.active || e.pointerId !== touchDrag.id || !running) return;
        const dx = e.clientX - touchDrag.lastX;
        const dy = e.clientY - touchDrag.lastY;
        touchDrag.lastX = e.clientX; touchDrag.lastY = e.clientY;
        touchDrag.moved += Math.hypot(dx, dy);
        if (touchDrag.moved > 8) {
          camYaw -= dx * 0.0068;
          camPitch = Math.max(0.22, Math.min(0.95, camPitch + dy * 0.0045));
        }
      });
      const endTouch = e => {
        if (!touchDrag.active || e.pointerId !== touchDrag.id) return;
        const wasTap = touchDrag.moved < 12;
        touchDrag.active = false;
        if (wasTap && running && !activeSubModal && !hatchAnimActive) {
          const ps = getPsState();
          const hitPet = pick3DPetAt(e.clientX, e.clientY);
          if (hitPet && isRideableTitanicDef(hitPet.def)) {
            const curMount = findMountedTitanic(ps);
            if (ps.ridingTitanic && curMount && curMount.entry.uid === hitPet.uid) {
              ps.ridingTitanic = false;
              ps.mountedTitanicUid = null;
              window.GameAudio.playClick();
              hostApi.showToast('Ты слез с ' + hitPet.def.name, 'violet');
            } else {
              ps.mountedTitanicUid = hitPet.uid;
              ps.ridingTitanic = true;
              ps.hoverboardActive = false;
              window.GameAudio.playHatch(false);
              spawnParticles3D(hitPet.x, 2.2, hitPet.z, hitPet.def.isMegaTitanic ? '#E879F9' : '#00F5FF', 16);
              hostApi.showToast('Ты верхом на ' + hitPet.def.name + '! Нажми на него снова, чтобы слезть', 'gold');
            }
            updateHud();
            hostApi.scheduleSave();
            return;
          }
          const hit = pick3DBreakableAt(e.clientX, e.clientY);
          if (hit) {
            tapTargetId = hit.id;
            window.GameAudio.playClick();
            damageBreakable(hit, getTapDamage(ps), true, false);
          } else if (hitPet && hitPet.def.isHuge && !isRideableTitanicDef(hitPet.def)) {
            window.GameAudio.playClick();
            hostApi.showToast('На HUGE кататься нельзя! Нажми на TITANIC или MEGA TITANIC.', 'violet');
          }
        }
      };
      window.addEventListener('pointerup', endTouch);
      window.addEventListener('pointercancel', endTouch);
    }

    window.addEventListener('keydown', e => {
      if (!running) return;
      keys[e.code] = true;
      if (e.code === 'KeyQ' && !activeSubModal && !hatchAnimActive) toggleHoverboard();
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
  }

  function start() {
    running = true;
    closeSubModal();
    camYaw = 0.0; camPitch = 0.44;
    lastEggPromptKey = '';
    lastBarrierPromptKey = '';
    nearBarrierShown = false;
    $('ps99Screen').classList.remove('hidden');
    // Spawn right at the Pre-Location 50-Egg Pedestal Plaza entrance facing Zone 1!
    hero.x = 0; hero.y = 0.25; hero.z = 10.5; hero.yaw = Math.PI;
    const ps = getPsState();
    populateBreakablesForZone(1);
    rebuildSquadActors(true);
    updateHud();
    if (ps.maxZone === 1) {
      hostApi.showToast('Иди назад к 50 Яйцам на подиумах или вперёд в Локацию #1!', 'gold');
    }
  }

  function stop() {
    running = false;
    closePs99HatchOverlay();
    closeSubModal();
    $('ps99Screen').classList.add('hidden');
    const ep = $('ps99EggPrompt'); if (ep) ep.classList.add('hidden');
    const bp = $('ps99BarrierPrompt'); if (bp) bp.classList.add('hidden');
    const ov = $('ps99OverlayCanvas');
    if (ov) ov.getContext('2d').clearRect(0, 0, ov.width, ov.height);
  }

  function handleBack() {
    if (hatchAnimActive) {
      if (hatchAnimStage !== 'reveal') revealPs99HatchResults();
      else closePs99HatchOverlay();
      return true;
    }
    if (activeSubModal) { closeSubModal(); return true; }
    return false;
  }

  return {
    createDefaultPs99State,
    init,
    start,
    stop,
    updateAndRender,
    handleBack,
    getTotalSquadPower,
    getZoneCount: () => ZONES.length,
    getPetCount: () => ALL_PETS.length,
    hatchPs99Eggs,
    hatchExclusiveAisikiEgg,
    unlockNextBarrier,
    teleportOrUnlockZone,
    buyGamepass,
    buyOrEquipHoverboard,
    toggleHoverboard,
    openSubModal,
    unlockAllZones,
    grantAllPassesAndBoards,
    spawnAdminPet,
    autoEquipBest,
    updateHud
  };
})();
