/* Pet Simulator 99 3D MEGA UPDATE — 50 Locations Map, 50 Unique Eggs, 532 Pets (HUGE, TITANIC, MEGA TITANIC), Dark Matter Machine, Auto-Hatch, 3D Titanic Riding, Mega AoE Splash, Boost Potions & 10 Rebirths */
window.PetSim99 = (function () {
  const { Mat4, hexToRgb } = window.Engine3D;
  const World3D = window.PS99World3D;
  const Data = window.PS99Data;
  const $ = id => document.getElementById(id);

  const BIOMES = Data.BIOMES;
  const ZONES = Data.ZONES;
  const ALL_PETS = Data.ALL_PETS;
  const ALL_PETS_MAP = Data.ALL_PETS_MAP;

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
  let petsTab = 'squad'; // 'squad' | 'index'
  let indexFilter = 'all';
  let uiSyncTimer = 0;
  let autoHatchTimer = 1.0;

  // Bounded 3D WebGL Caches (prevents GPU memory bloat across 50 zones & 532 pets)
  const zoneMeshCache = new Map();
  const petRigCache = new Map();
  let breakableMeshes = null;

  // 3D Arena Simulation State
  const hero = { x: 0, y: 0.25, z: 11.2, yaw: Math.PI, walkCycle: 0, speed: 0 };
  let camYaw = 0.0;
  let camPitch = 0.46;
  const joy = { active: false, id: null, dx: 0, dy: 0 };
  const touchDrag = { active: false, id: null, startX: 0, startY: 0, lastX: 0, lastY: 0, moved: 0 };
  const keys = {};

  let breakables = [];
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
    if (!Array.isArray(ps.pets) || ps.pets.length === 0) {
      const uid = 'ps_pet_start_1';
      ps.pets = [{ uid, petId: 'ps_z1_p1', variant: 0 }];
      ps.equippedUids = [uid];
    }
    if (!Array.isArray(ps.equippedUids) || ps.equippedUids.length === 0) {
      ps.equippedUids = [ps.pets[0].uid];
    }
    if (!Array.isArray(ps.discoveredIds)) {
      ps.discoveredIds = [];
    }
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

  function getZone(id) { return ZONES.find(z => z.id === id) || ZONES[0]; }
  function getPetDef(petId) { return ALL_PETS_MAP[petId] || ZONES[0].pets[0]; }

  function getIndexBonuses(ps) {
    const count = (ps.discoveredIds || []).length;
    let slots = 0, luck = 0;
    INDEX_MILESTONES.forEach(m => {
      if (count >= m.count) { slots += m.slots; luck += m.luck; }
    });
    return { count, slots, luck };
  }

  function getMaxEquipSlots(ps) {
    const idxB = getIndexBonuses(ps);
    return Math.min(20, 4 + (ps.upgrades.equipSlots || 0) + (ps.rebirths || 0) + idxB.slots);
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
    return Math.round(base * varMul * rebirthMul * dmgBoost);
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
    return Math.max(3, Math.round((4 + (ps.upgrades.tapPower || 0) * 8 + getTotalSquadPower() * 0.35) * (1 + (ps.rebirths || 0)) * dmgBoost));
  }

  function getLuckMultiplier(ps) {
    const idxB = getIndexBonuses(ps);
    const baseLuck = 1 + (ps.upgrades.eggLuck || 0) * 0.30 + (ps.rebirths || 0) * 0.45 + idxB.luck;
    return (ps.boosts && ps.boosts.luck > 0) ? baseLuck * 3 : baseLuck;
  }

  function findBestRideableTitanic(ps) {
    let best = null;
    let bestScore = -1;
    (ps.pets || []).forEach(entry => {
      const def = getPetDef(entry.petId);
      if (def.isTitanic || def.isMegaTitanic) {
        const sc = (def.isMegaTitanic ? 1000 : 100) + (entry.variant || 0) * 10;
        if (sc > bestScore) { bestScore = sc; best = { entry, def }; }
      }
    });
    return best;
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
    if (zoneMeshCache.size >= 10) {
      const oldestKey = zoneMeshCache.keys().next().value;
      zoneMeshCache.delete(oldestKey);
    }
    const mesh = World3D.buildZoneWorld(renderer, zone);
    zoneMeshCache.set(zone.id, mesh);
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
      if (particles.length > 240) particles.shift();
      particles.push({
        x: x + (Math.random() - 0.5) * 1.5,
        y: y + Math.random() * 1.1,
        z: z + (Math.random() - 0.5) * 1.5,
        vx: (Math.random() - 0.5) * 8.0,
        vy: 3.5 + Math.random() * 6.2,
        vz: (Math.random() - 0.5) * 8.0,
        r: rgb[0], g: rgb[1], b: rgb[2],
        size: 18 + Math.random() * 18,
        life: 0.55 + Math.random() * 0.45
      });
    }
  }

  /* ==================== 3D BREAKABLE SPAWNER ==================== */
  function spawnBreakable3D(zone, isBoss) {
    let x = 0, z = 0;
    if (!isBoss) {
      for (let attempt = 0; attempt < 16; attempt++) {
        x = (Math.random() - 0.5) * 30;
        z = (Math.random() - 0.5) * 22;
        if (Math.hypot(x, z) < 6.4) continue;
        const tooClose = breakables.some(b => Math.hypot(b.x - x, b.z - z) < 3.4);
        if (!tooClose) break;
      }
    }
    const r = Math.random();
    const kind = isBoss ? 'boss' : r < 0.42 ? 'coins' : r < 0.68 ? 'diamonds' : r < 0.88 ? 'chest' : 'safe';
    const baseHp = isBoss ? zone.bossHp : Math.round(zone.hpMin + Math.random() * (zone.hpMax - zone.hpMin));
    const hpMul = kind === 'safe' ? 1.85 : kind === 'chest' ? 1.45 : 1.0;
    const maxHp = Math.max(10, Math.round(baseHp * hpMul));

    return {
      id: nextBreakableId++,
      kind,
      x, y: 0.25, z,
      rotY: isBoss ? 0 : (Math.random() - 0.5) * 1.4,
      hitRadius: kind === 'boss' ? 3.5 : kind === 'safe' || kind === 'chest' ? 1.9 : 1.4,
      barY: kind === 'boss' ? 5.9 : kind === 'safe' ? 3.1 : 2.5,
      hp: maxHp,
      maxHp,
      shake: 0,
      coinReward: Math.round((kind === 'boss' ? 135 : kind === 'safe' ? 42 : kind === 'chest' ? 28 : 14) * zone.coinMul),
      diamReward: Math.round((kind === 'boss' ? 22 : kind === 'diamonds' ? 9 : kind === 'safe' ? 6 : 2) * zone.diamMul)
    };
  }

  function resetArenaForZone() {
    const ps = getPsState();
    const zone = getZone(ps.zone);
    breakables = [];
    lootOrbs = [];
    floatTexts = [];
    particles = [];
    tapTargetId = null;
    hero.x = 0; hero.y = 0.25; hero.z = 11.2; hero.yaw = Math.PI;
    breakables.push(spawnBreakable3D(zone, true));
    for (let i = 0; i < 12; i++) breakables.push(spawnBreakable3D(zone, false));
    rebuildSquadActors();
  }

  function rebuildSquadActors() {
    const ps = getPsState();
    const eqSet = new Set(ps.equippedUids || []);
    const equipped = (ps.pets || []).filter(p => eqSet.has(p.uid));
    const prevByUid = {};
    squadActors.forEach(a => { prevByUid[a.uid] = a; });

    squadActors = equipped.map((entry, idx) => {
      const def = getPetDef(entry.petId);
      const old = prevByUid[entry.uid];
      const ang = (idx / Math.max(1, equipped.length)) * Math.PI * 2;
      return {
        uid: entry.uid,
        entry,
        def,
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
      ps.coins += Math.round(br.coinReward * rebirthMul * magnetMul * coinBoost);
      ps.diamonds += Math.round(br.diamReward * rebirthMul * magnetMul);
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

      breakables.push(spawnBreakable3D(getZone(ps.zone), br.kind === 'boss'));
      hostApi.scheduleSave();
      updateHud();
    }
  }

  /* ==================== EGG HATCHING (50 EGGS + HUGE + TITANIC + MEGA TITANIC + AUTO-HATCH) ==================== */
  function getExclusiveChances(zone, ps) {
    const luck = getLuckMultiplier(ps);
    const zoneBonus = 1 + (zone.id - 1) * 0.015;
    return {
      huge: Math.min(12.0, Number((1.4 * luck * zoneBonus).toFixed(2))),
      titanic: Math.min(4.5, Number((0.28 * luck * zoneBonus).toFixed(2))),
      megaTitanic: Math.min(2.0, Number((0.08 * luck * zoneBonus).toFixed(3)))
    };
  }

  function hatchPs99Eggs(count, silentToast, explicitZoneId) {
    const ps = getPsState();
    const targetZid = explicitZoneId || ps.selectedEggZone || ps.zone;
    if (targetZid > ps.maxZone) {
      if (!silentToast) hostApi.showToast('Сначала открой Локацию #' + targetZid + '!', 'violet');
      return false;
    }
    const zone = getZone(targetZid);
    const totalCost = zone.eggCost * count;
    if (ps.coins < totalCost) {
      if (!silentToast) hostApi.showToast('Нужно ' + fmt(totalCost) + ' монет PS99!', 'violet');
      return false;
    }
    if (ps.pets.length + count > 350) {
      if (!silentToast) hostApi.showToast('Инвентарь полон (350)! Объедини в Машине или удали слабых.', 'violet');
      ps.autoHatch = false;
      return false;
    }
    ps.coins -= totalCost;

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
        const weights = zone.pets.map((p, idx) => idx >= 7 ? p.chance * Math.min(4, luck) : p.chance);
        const sum = weights.reduce((a, b) => a + b, 0);
        let roll = Math.random() * sum;
        picked = zone.pets[0];
        for (let j = 0; j < zone.pets.length; j++) {
          roll -= weights[j];
          if (roll <= 0) { picked = zone.pets[j]; break; }
        }
      }

      const varRoll = Math.random();
      const variant = varRoll < (0.012 * Math.min(4, luck)) ? 2 : varRoll < (0.06 * Math.min(4, luck)) ? 1 : 0;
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

    const hasMega = hatched.some(h => h.def.isMegaTitanic);
    const hasTitanic = hatched.some(h => h.def.isTitanic);
    const hasHuge = hatched.some(h => h.def.isHuge);
    window.GameAudio.playHatch(hasMega || hasTitanic || hasHuge);
    spawnParticles3D(hero.x, 2.2, hero.z, hasMega ? '#E879F9' : hasTitanic ? '#00F5FF' : hasHuge ? '#FACC15' : '#38BDF8', hasMega ? 48 : hasTitanic ? 38 : hasHuge ? 28 : 14);
    hostApi.scheduleSave();
    updateHud();

    if (hasMega) hostApi.showToast('НЕВЕРОЯТНО!! ВЫПАЛ MEGA TITANIC 3D ПИТОМЕЦ!!', 'gold');
    else if (hasTitanic) hostApi.showToast('ЭПИЧЕСКАЯ УДАЧА!! ВЫПАЛ TITANIC 3D (МОЖНО КАТАТЬСЯ)!', 'gold');
    else if (hasHuge) hostApi.showToast('ВЫПАЛ ОГРОМНЫЙ HUGE 3D ПИТОМЕЦ!!', 'gold');

    if (activeSubModal === 'eggs') {
      renderHatchResultStrip();
    }
    return true;
  }

  function renderHatchResultStrip() {
    const strip = $('ps99HatchResult');
    if (!strip || !hostApi) return;
    const ps = getPsState();
    strip.innerHTML = lastHatchedBatch.map(h => {
      const cls = h.def.isMegaTitanic ? 'is-mega-titanic' : h.def.isTitanic ? 'is-titanic' : h.def.isHuge ? 'is-huge' : '';
      return `<div class="ps99-hatched-chip ${cls}">
        <div class="ps99-hatched-art">${Data.getPetSvg(h.def, h.entry.variant)}</div>
        <strong>${variantShortPrefix(h.entry.variant)}${h.def.name}</strong>
        <small>Сила: ${fmt(getPetPower(h.entry, ps))}</small>
      </div>`;
    }).join('');
  }

  function autoEquipBest(silent) {
    const ps = getPsState();
    const maxSlots = getMaxEquipSlots(ps);
    ps.equippedUids = [...ps.pets].sort((a, b) => getPetPower(b, ps) - getPetPower(a, ps)).slice(0, maxSlots).map(p => p.uid);
    rebuildSquadActors();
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

  /* ==================== 3D SIMULATION + WEBGL RENDER + 3D-PROJECTED OVERLAY ==================== */
  function updateAndRender(dt, timeSec) {
    if (!running || !hostApi) return;
    const renderer = hostApi.getRenderer();
    if (!renderer) return;
    if (!breakableMeshes) breakableMeshes = World3D.buildBreakableMeshes(renderer);

    const ps = getPsState();
    const zone = getZone(ps.zone);
    const speedMul = 1 + (ps.upgrades.petSpeed || 0) * 0.16;

    // 0. Boost Potion Timers & Auto-Hatch Loop
    if (ps.boosts) {
      if (ps.boosts.coins > 0) ps.boosts.coins = Math.max(0, ps.boosts.coins - dt);
      if (ps.boosts.dmg > 0) ps.boosts.dmg = Math.max(0, ps.boosts.dmg - dt);
      if (ps.boosts.luck > 0) ps.boosts.luck = Math.max(0, ps.boosts.luck - dt);
    }

    if (ps.autoHatch) {
      autoHatchTimer -= dt;
      if (autoHatchTimer <= 0) {
        autoHatchTimer = 1.15;
        const ez = getZone(ps.selectedEggZone || ps.zone);
        if (ez.id <= ps.maxZone && ps.coins >= ez.eggCost && ps.pets.length < 349) {
          hatchPs99Eggs(1, true, ez.id);
        }
      }
    }

    const mountTitanic = ps.ridingTitanic ? findBestRideableTitanic(ps) : null;
    if (ps.ridingTitanic && !mountTitanic) ps.ridingTitanic = false;

    // 1. Walkable 3D Hero Movement (Boosted +45% when riding a TITANIC / MEGA TITANIC!)
    if (!activeSubModal) {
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
        const spd = (mountTitanic ? 22.5 : 15.5) * Math.min(1, mag);
        hero.x = Math.max(-17.0, Math.min(17.0, hero.x + (mx / mLen) * spd * dt));
        hero.z = Math.max(-13.0, Math.min(13.0, hero.z + (mz / mLen) * spd * dt));
        hero.speed = spd;
        hero.walkCycle += dt * (mountTitanic ? 9.5 : 11);
        const targetYaw = Math.atan2(mx, mz);
        let diff = targetYaw - hero.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        hero.yaw += diff * Math.min(1, dt * 12);
        if (mountTitanic && Math.random() < dt * 10) {
          spawnParticles3D(hero.x, 0.9, hero.z, mountTitanic.def.isMegaTitanic ? '#E879F9' : '#00F5FF', 1);
        }
      } else {
        hero.speed *= Math.max(0, 1 - dt * 10);
      }
    }

    // 2. Breakable Shake Cooldowns
    breakables.forEach(br => { if (br.shake > 0) br.shake = Math.max(0, br.shake - dt); });

    // 3. 3D Pet Squad Rush, Attack AI & MEGA TITANIC AoE Splash Damage!
    squadActors.forEach((a, idx) => {
      // If hero is currently riding this exact Titanic pet, lock it directly under the hero!
      if (mountTitanic && a.uid === mountTitanic.entry.uid) {
        a.x = hero.x;
        a.z = hero.z;
        a.yaw = hero.yaw;
        a.hopPhase += dt * (hero.speed > 1 ? 8.0 : 3.2);
        return;
      }

      a.hopPhase += dt * (8.5 * speedMul);
      if (a.lunge > 0) a.lunge = Math.max(0, a.lunge - dt * 4.5);

      let target = breakables.find(b => b.id === (tapTargetId || a.targetId));
      if (!target && ps.autoFarm && breakables.length > 0) {
        target = breakables[idx % breakables.length];
        a.targetId = target.id;
      }

      if (target) {
        const orbitAng = (idx * 1.12) + timeSec * 0.55;
        const ringR = target.hitRadius + (a.def.isMegaTitanic ? 2.8 : a.def.isTitanic ? 2.3 : a.def.isHuge ? 1.8 : 1.1);
        const gx = target.x + Math.cos(orbitAng) * ringR;
        const gz = target.z + Math.sin(orbitAng) * ringR;
        const dx = gx - a.x, dz = gz - a.z;
        const dist = Math.hypot(dx, dz);
        const moveSpd = 16.5 * speedMul;
        if (dist > 0.45) {
          a.x += (dx / dist) * Math.min(dist, moveSpd * dt);
          a.z += (dz / dist) * Math.min(dist, moveSpd * dt);
          a.yaw = Math.atan2(dx, dz);
        } else {
          a.yaw = Math.atan2(target.x - a.x, target.z - a.z);
          a.atkCd -= dt * speedMul;
          if (a.atkCd <= 0) {
            a.atkCd = 0.56;
            a.lunge = 1.0;
            const hitDmg = getPetPower(a.entry, ps);
            damageBreakable(target, hitDmg, false, false);

            // MEGA TITANIC Signature Ability: Cosmic AoE Splash Shockwave to up to 3 nearby breakables!
            if (a.def.isMegaTitanic) {
              const splashDmg = Math.max(1, Math.round(hitDmg * 0.45));
              spawnParticles3D(target.x, 1.4, target.z, '#E879F9', 8);
              const nearby = breakables
                .filter(b => b.id !== target.id && Math.hypot(b.x - target.x, b.z - target.z) < 13.5)
                .slice(0, 3);
              nearby.forEach(nb => damageBreakable(nb, splashDmg, false, true));
            }
          }
        }
      } else {
        const ang = (idx / Math.max(1, squadActors.length)) * Math.PI * 1.4 - Math.PI * 0.7;
        const gx = hero.x + Math.sin(hero.yaw + Math.PI + ang) * 4.2;
        const gz = hero.z + Math.cos(hero.yaw + Math.PI + ang) * 4.2;
        const dx = gx - a.x, dz = gz - a.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.35) {
          a.x += (dx / d) * Math.min(d, 15 * dt);
          a.z += (dz / d) * Math.min(d, 15 * dt);
          a.yaw = Math.atan2(dx, dz);
        }
      }
    });

    // 4. 3D Magnetized Loot Orbs flying into the 3D Hero!
    const magnetPullSpd = 28 + (ps.upgrades.magnet || 0) * 5;
    for (let i = lootOrbs.length - 1; i >= 0; i--) {
      const o = lootOrbs[i];
      o.age += dt;
      o.rot += dt * 7.5;
      if (o.age < 0.34) {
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

    // 6. BEGIN 3D WEBGL FRAME
    const focusX = hero.x * 0.34;
    const focusZ = hero.z * 0.28;
    const camDist = mountTitanic ? 32.0 : 29.5;
    const eye = [
      focusX + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
      Math.max(4.5, 2.5 + Math.sin(camPitch) * camDist),
      focusZ + Math.cos(camYaw) * Math.cos(camPitch) * camDist
    ];
    const targetPt = [focusX, mountTitanic ? 2.5 : 1.5, focusZ - 1.5];
    renderer.beginFrame(eye, targetPt, timeSec);

    // Draw Sculpted 3D Zone World!
    Mat4.identity(matWorld);
    renderer.drawMesh(getZoneMesh(zone), matWorld);

    // Draw 3D Breakables
    const shadowMesh = hostApi.getShadowMesh();
    breakables.forEach(br => {
      const jx = br.shake > 0 ? Math.sin(timeSec * 72) * 0.22 : 0;
      const sc = br.shake > 0 ? 1.0 + br.shake * 0.32 : 1.0;
      const ry = br.kind === 'coins' || br.kind === 'diamonds' ? br.rotY + timeSec * 0.9 : br.rotY;

      if (shadowMesh) {
        const shS = br.kind === 'boss' ? 3.2 : 1.3;
        Mat4.fromTRS(matTemp, br.x, 0.25, br.z, 0, 0, 0, shS, 1, shS);
        renderer.drawMesh(shadowMesh, matTemp);
      }

      if (br.id === tapTargetId) {
        const trS = br.kind === 'boss' ? 1.9 : 1.05;
        Mat4.fromTRS(matTemp, br.x, 0.26, br.z, 0, timeSec * 2.4, 0, trS, 1, trS);
        renderer.drawMesh(breakableMeshes.targetRing, matTemp);
      }

      Mat4.fromTRS(matTemp, br.x + jx, br.y, br.z, 0, ry, 0, sc, sc, sc);
      renderer.drawMesh(breakableMeshes[br.kind], matTemp, br.kind === 'boss' ? 2 : 0, '#E879F9');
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
        const mWL = Mat4.create();
        Mat4.fromTRS(matChild, -0.68, 1.05, 0, 0, 0, flap, 1, 1, 1);
        Mat4.multiply(mWL, matTemp, matChild);
        renderer.drawMesh(rig.wingL, mWL, rig.neonMode, rig.neonColor);

        const mWR = Mat4.create();
        Mat4.fromTRS(matChild, 0.68, 1.05, 0, 0, 0, -flap, 1, 1, 1);
        Mat4.multiply(mWR, matTemp, matChild);
        renderer.drawMesh(rig.wingR, mWR, rig.neonMode, rig.neonColor);
      }
    }

    // Draw 3D Pet Squad (skipping mounted Titanic if drawn under Hero)
    let mountDrawn = false;
    squadActors.forEach(a => {
      const rig = getPetRig(a.def, a.entry.variant || 0);
      const isMount = mountTitanic && a.uid === mountTitanic.entry.uid;
      if (isMount) mountDrawn = true;
      const hop = isMount
        ? (hero.speed > 0.6 ? Math.abs(Math.sin(hero.walkCycle)) * 0.35 : Math.sin(timeSec * 3.0) * 0.14)
        : Math.abs(Math.sin(a.hopPhase)) * (a.def.isTitanic ? 0.42 : a.def.isHuge ? 0.52 : 0.46);
      drawPetActor(rig, a.x, a.y + hop, a.z, a.lunge * 0.35, a.yaw, a.hopPhase, rig.scale);
    });

    // If riding a Titanic that isn't currently in equipped squad, draw it under the Hero anyway!
    if (mountTitanic && !mountDrawn) {
      const rig = getPetRig(mountTitanic.def, mountTitanic.entry.variant || 0);
      const hop = hero.speed > 0.6 ? Math.abs(Math.sin(hero.walkCycle)) * 0.35 : Math.sin(timeSec * 3.0) * 0.14;
      drawPetActor(rig, hero.x, hero.y + hop, hero.z, 0, hero.yaw, timeSec * 4, rig.scale);
    }

    // Draw Player's Customized 3D Hero Avatar (standing or riding on top of TITANIC / MEGA TITANIC!)
    const heroMeshes = hostApi.getHeroMeshes();
    if (heroMeshes && heroMeshes.heroMesh) {
      const mountLift = mountTitanic ? (mountTitanic.def.isMegaTitanic ? 4.35 : 3.45) : 0;
      const mountBob = mountTitanic ? (hero.speed > 0.6 ? Math.abs(Math.sin(hero.walkCycle)) * 0.35 : Math.sin(timeSec * 3.0) * 0.14) : 0;
      const swing = (!mountTitanic && hero.speed > 0.5) ? Math.sin(hero.walkCycle) * 0.55 : 0;
      if (shadowMesh && !mountTitanic) {
        Mat4.fromTRS(matTemp, hero.x, 0.25, hero.z, 0, 0, 0, 1.0, 1, 1.0);
        renderer.drawMesh(shadowMesh, matTemp);
      }
      Mat4.fromTRS(matTemp, hero.x, hero.y + mountLift + mountBob, hero.z, 0, hero.yaw, 0, 1.1, 1.1, 1.1);
      renderer.drawMesh(heroMeshes.heroMesh, matTemp);

      const mHA = Mat4.create();
      Mat4.fromTRS(matChild, 0, 0.9, 0, swing, 0, 0, 1, 1, 1);
      Mat4.multiply(mHA, matTemp, matChild);
      Mat4.fromTRS(matChild, 0, -0.9, 0, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(mHA, mHA, matChild);
      renderer.drawMesh(heroMeshes.heroLimbsA, mHA);

      const mHB = Mat4.create();
      Mat4.fromTRS(matChild, 0, 0.9, 0, -swing, 0, 0, 1, 1, 1);
      Mat4.multiply(mHB, matTemp, matChild);
      Mat4.fromTRS(matChild, 0, -0.9, 0, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(mHB, mHB, matChild);
      renderer.drawMesh(heroMeshes.heroLimbsB, mHB);
    }

    // Draw Live Remote Online Players in the Same PS99 Zone
    const Online = window.SupabaseOnline;
    const remotePsPlayers = Online ? Online.getRemotePlayers(hostApi.getState().playerId).filter(p => p.game_mode === 'ps99' && (p.ps99_zone || 1) === ps.zone) : [];
    remotePsPlayers.forEach((rp, idx) => {
      const rx = -8 + (idx % 4) * 5.2;
      const rz = 12.2;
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

    // 7. 3D-Projected HP Bars, Boss Labels & Floating Damage Numbers
    drawProjectedOverlay(renderer, remotePsPlayers);

    uiSyncTimer -= dt;
    if (uiSyncTimer <= 0) {
      uiSyncTimer = 0.45;
      updateHud();
    }
  }

  function drawProjectedOverlay(renderer, remotePsPlayers) {
    const ov = $('ps99OverlayCanvas');
    if (!ov) return;
    const w = window.innerWidth || 640;
    const h = window.innerHeight || 360;
    if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; }
    const ctx = ov.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    if (activeSubModal) return;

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

    remotePsPlayers.forEach((rp, idx) => {
      const rx = -8 + (idx % 4) * 5.2;
      const p = renderer.projectToScreen(rx, 3.0, 12.2);
      if (!p.visible) return;
      ctx.font = '700 11px Russo One, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(String(rp.nickname || 'Игрок'), p.x + 1, p.y + 1);
      ctx.fillStyle = '#7DD3FC';
      ctx.fillText(String(rp.nickname || 'Игрок'), p.x, p.y);
    });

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

  /* ==================== HUD & COMPACT 50-ZONE QUICK STRIP ==================== */
  function updateHud() {
    if (!hostApi) return;
    const ps = getPsState();
    const zone = getZone(ps.zone);
    const maxSlots = getMaxEquipSlots(ps);

    $('ps99Coins').textContent = fmt(ps.coins);
    $('ps99Diamonds').textContent = fmt(ps.diamonds);
    $('ps99Power').textContent = fmt(getTotalSquadPower());
    $('ps99SquadCount').textContent = ps.equippedUids.length + ' / ' + maxSlots;
    $('ps99ZoneName').textContent = '#' + zone.id + '/50: ' + zone.name + ' (' + zone.biomeName + ')';

    const autoBtn = $('btnPs99AutoFarm');
    if (autoBtn) {
      autoBtn.classList.toggle('active-toggle', !!ps.autoFarm);
      autoBtn.textContent = ps.autoFarm ? 'Авто-Фарм: ВКЛ' : 'Авто-Фарм: ВЫКЛ';
    }

    const rideBtn = $('btnPs99RideTitanic');
    if (rideBtn) {
      const hasTit = !!findBestRideableTitanic(ps);
      rideBtn.classList.toggle('hidden', !hasTit);
      rideBtn.classList.toggle('active-toggle', !!ps.ridingTitanic);
      rideBtn.textContent = ps.ridingTitanic ? 'Верхом: ВКЛ' : 'Верхом на TITANIC';
    }

    const boostStrip = $('ps99BoostStrip');
    if (boostStrip) {
      const tags = [];
      if (ps.autoHatch) tags.push('Авто-Яйца');
      if (ps.boosts.coins > 0) tags.push('x2 Монеты ' + fmtSec(ps.boosts.coins));
      if (ps.boosts.dmg > 0) tags.push('x2 Урон ' + fmtSec(ps.boosts.dmg));
      if (ps.boosts.luck > 0) tags.push('x3 Удача ' + fmtSec(ps.boosts.luck));
      boostStrip.textContent = tags.join(' • ');
      boostStrip.classList.toggle('hidden', tags.length === 0);
    }

    const nextZone = ZONES.find(z => z.id === ps.maxZone + 1);
    const unlockBtn = $('btnPs99UnlockZone');
    if (unlockBtn) {
      if (nextZone) {
        unlockBtn.classList.remove('hidden');
        unlockBtn.textContent = 'Открыть #' + nextZone.id + ' (' + fmt(nextZone.unlockCost) + ')';
      } else {
        unlockBtn.classList.add('hidden');
      }
    }

    // Compact sliding window around current zone + quick Map 50 button!
    const zoneRow = $('ps99ZonePills');
    if (zoneRow) {
      const minZ = Math.max(1, ps.zone - 2);
      const maxZ = Math.min(ZONES.length, Math.max(minZ + 4, Math.min(ps.maxZone + 1, ps.zone + 2)));
      const windowZones = [];
      for (let zid = minZ; zid <= maxZ; zid++) windowZones.push(getZone(zid));

      zoneRow.innerHTML = `<button class="ps99-zone-pill ps99-pill-map" data-ps-open-map="1">Карта ${ps.maxZone}/50</button>` +
        windowZones.map(z => {
          const unlocked = z.id <= ps.maxZone;
          const active = z.id === ps.zone;
          return `<button class="ps99-zone-pill ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" style="border-color:${active ? '#FEF08A' : z.mapCol}" data-ps-zone="${z.id}">#${z.id} ${z.name.split(' ')[0]}</button>`;
        }).join('');

      const mapBtn = zoneRow.querySelector('[data-ps-open-map]');
      if (mapBtn) mapBtn.addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('map'); });

      zoneRow.querySelectorAll('[data-ps-zone]').forEach(btn => {
        btn.addEventListener('click', () => {
          const zid = parseInt(btn.dataset.psZone, 10);
          teleportOrUnlockZone(zid);
        });
      });
    }
  }

  function teleportOrUnlockZone(zid) {
    const ps = getPsState();
    const z = getZone(zid);
    if (zid <= ps.maxZone) {
      window.GameAudio.playClick();
      ps.zone = zid;
      ps.selectedEggZone = zid;
      resetArenaForZone();
      updateHud();
      hostApi.scheduleSave();
      return true;
    }
    if (zid === ps.maxZone + 1) {
      if (ps.coins < z.unlockCost) {
        hostApi.showToast('Нужно ' + fmt(z.unlockCost) + ' монет для Локации #' + zid + '!', 'violet');
        return false;
      }
      ps.coins -= z.unlockCost;
      ps.maxZone = zid;
      ps.zone = zid;
      ps.selectedEggZone = zid;
      window.GameAudio.playHatch(true);
      resetArenaForZone();
      updateHud();
      hostApi.showToast('Открыта Локация #' + zid + ': ' + z.name + '!', 'gold');
      hostApi.scheduleSave();
      return true;
    }
    hostApi.showToast('Сначала открой Локацию #' + (ps.maxZone + 1) + '!', 'violet');
    return false;
  }

  /* ==================== 5 SUB-MODALS (MAP 50 / 50 EGGS / SQUAD+INDEX 532 / DARK MATTER / UPGRADES+POTIONS+10 REBIRTHS) ==================== */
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

    if (activeSubModal === 'map') {
      title.textContent = 'Карта 50 Локаций (Открыто ' + ps.maxZone + ' / 50)';
      const nextZ = ZONES.find(z => z.id === ps.maxZone + 1);
      body.innerHTML = `
        <div class="ps99-map-header">
          <div class="ps99-map-progress">
            <span>Прогресс мира: <b>${ps.maxZone} / 50 локаций</b> • 10 Биомов</span>
            <div class="ps99-progress-track"><div class="ps99-progress-fill" style="width:${(ps.maxZone / 50) * 100}%"></div></div>
          </div>
          ${nextZ ? `<button id="btnMapUnlockNext" class="btn-game btn-gold">Открыть #${nextZ.id}: ${nextZ.name} (${fmt(nextZ.unlockCost)})</button>` : '<span class="ps99-map-complete">ВСЕ 50 ЛОКАЦИЙ ОТКРЫТЫ!</span>'}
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
                    <small>${isCur ? 'Ты здесь' : unlocked ? 'Телепорт' : isNext ? fmt(z.unlockCost) : 'Закрыто'}</small>
                  </button>`;
                }).join('')}
              </div>
            </div>`;
          }).join('')}
        </div>`;

      const nextBtn = $('btnMapUnlockNext');
      if (nextBtn && nextZ) {
        nextBtn.addEventListener('click', () => {
          if (teleportOrUnlockZone(nextZ.id)) renderSubModal();
        });
      }
      body.querySelectorAll('[data-map-zone]').forEach(btn => {
        btn.addEventListener('click', () => {
          const zid = parseInt(btn.dataset.mapZone, 10);
          if (teleportOrUnlockZone(zid)) closeSubModal();
        });
      });
    } else if (activeSubModal === 'eggs') {
      const selZ = getZone(ps.selectedEggZone || ps.zone);
      const ex = getExclusiveChances(selZ, ps);
      const isUnlocked = selZ.id <= ps.maxZone;
      title.textContent = '50 Уникальных Яиц — ' + selZ.eggName;

      body.innerHTML = `
        <div class="ps99-egg-shelf-wrap">
          <div class="ps99-egg-shelf-title">Витрина всех 50 яиц (нажми любое яйцо #1..#50):</div>
          <div class="ps99-egg-shelf">
            ${ZONES.map(z => {
              const unl = z.id <= ps.maxZone;
              const act = z.id === selZ.id;
              return `<button class="ps99-egg-shelf-item ${act ? 'active-egg' : ''} ${unl ? '' : 'locked-egg'}" data-shelf-egg="${z.id}" title="${z.eggName}">
                <div class="ps99-egg-shelf-svg">${Data.getEggSvg(z)}</div>
                <span>#${z.id}</span>
              </button>`;
            }).join('')}
          </div>
        </div>

        <div class="ps99-egg-hero-bar">
          <div class="ps99-egg-hero-svg">${Data.getEggSvg(selZ)}</div>
          <div class="ps99-egg-hero-info">
            <strong>${selZ.eggName} (${selZ.name})</strong>
            <small>10 уникальных питомцев + HUGE (${ex.huge}%), TITANIC (${ex.titanic}%), MEGA TITANIC (${ex.megaTitanic}%)</small>
            <div class="ps99-hatch-btns">
              <button class="btn-game ${isUnlocked ? 'btn-blue' : 'btn-locked'}" data-ps-hatch="1" ${isUnlocked ? '' : 'disabled'}>x1 (${fmt(selZ.eggCost)})</button>
              <button class="btn-game ${isUnlocked ? 'btn-purple' : 'btn-locked'}" data-ps-hatch="3" ${isUnlocked ? '' : 'disabled'}>x3 (${fmt(selZ.eggCost * 3)})</button>
              <button class="btn-game ${isUnlocked ? 'btn-gold' : 'btn-locked'}" data-ps-hatch="8" ${isUnlocked ? '' : 'disabled'}>x8 (${fmt(selZ.eggCost * 8)})</button>
              <button id="btnPsAutoHatch" class="btn-game ${ps.autoHatch ? 'btn-green' : 'btn-locked'}">${ps.autoHatch ? 'Авто-Яйца: ВКЛ' : 'Авто-Яйца: ВЫКЛ'}</button>
            </div>
          </div>
        </div>

        <div id="ps99HatchResult" class="ps99-hatch-result"></div>

        <div class="ps99-egg-exclusives">
          ${[
            { p: selZ.featuredHuge, ch: ex.huge, cls: 'is-huge', tag: 'HUGE' },
            { p: selZ.featuredTitanic, ch: ex.titanic, cls: 'is-titanic', tag: 'TITANIC • Верхом' },
            { p: selZ.featuredMegaTitanic, ch: ex.megaTitanic, cls: 'is-mega-titanic', tag: 'MEGA TITANIC • AoE' }
          ].map(item => `<div class="ps99-pool-tile ${item.cls}">
            <div class="ps99-pool-art">${Data.getPetSvg(item.p, 0)}</div>
            <div class="ps99-pool-name">${item.p.name}</div>
            <div class="ps99-pool-meta">${item.ch}% • x${item.p.hugeMul} лучш.</div>
            <span class="ps99-tier-pill ${item.cls}">${item.tag}</span>
          </div>`).join('')}
        </div>

        <div class="ps99-egg-pool">
          ${selZ.pets.map(p => `<div class="ps99-pool-tile">
            <div class="ps99-pool-art">${Data.getPetSvg(p, 0)}</div>
            <div class="ps99-pool-name">${p.name}</div>
            <div class="ps99-pool-meta">${p.chance}% • Сила ${fmt(p.basePower)}</div>
          </div>`).join('')}
        </div>`;

      renderHatchResultStrip();

      body.querySelectorAll('[data-shelf-egg]').forEach(btn => {
        btn.addEventListener('click', () => {
          window.GameAudio.playClick();
          ps.selectedEggZone = parseInt(btn.dataset.shelfEgg, 10);
          renderSubModal();
        });
      });
      body.querySelectorAll('[data-ps-hatch]').forEach(btn => {
        btn.addEventListener('click', () => hatchPs99Eggs(parseInt(btn.dataset.psHatch, 10), false, selZ.id));
      });
      const autoH = $('btnPsAutoHatch');
      if (autoH) {
        autoH.addEventListener('click', () => {
          window.GameAudio.playClick();
          if (!isUnlocked && !ps.autoHatch) {
            hostApi.showToast('Сначала открой Локацию #' + selZ.id + '!', 'violet');
            return;
          }
          ps.autoHatch = !ps.autoHatch;
          autoHatchTimer = 0.2;
          hostApi.scheduleSave();
          updateHud();
          renderSubModal();
        });
      }
    } else if (activeSubModal === 'pets') {
      const maxSlots = getMaxEquipSlots(ps);
      const idxInfo = getIndexBonuses(ps);
      title.textContent = 'Отряд (' + ps.equippedUids.length + '/' + maxSlots + ') и Индекс (' + idxInfo.count + '/' + ALL_PETS.length + ')';

      const tabsHtml = `
        <div class="boutique-tabs">
          <button class="boutique-tab ${petsTab === 'squad' ? 'active' : ''}" data-pets-tab="squad">Мой Отряд (${ps.pets.length}/350)</button>
          <button class="boutique-tab ${petsTab === 'index' ? 'active' : ''}" data-pets-tab="index">Индекс 500+ (${idxInfo.count}/${ALL_PETS.length})</button>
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
              ${hasTitanic ? `<button id="btnPsRideModal" class="btn-game ${ps.ridingTitanic ? 'btn-gold' : 'btn-purple'}">${ps.ridingTitanic ? 'Слезть с TITANIC' : 'Сесть на TITANIC'}</button>` : ''}
            </div>
            <span class="ps99-toolbar-info">Сила отряда: <b>${fmt(getTotalSquadPower())}</b></span>
          </div>
          <div class="ps99-pets-grid">
            ${sorted.map(entry => {
              const def = getPetDef(entry.petId);
              const eq = eqSet.has(entry.uid);
              const tCls = def.isMegaTitanic ? 'is-mega-titanic' : def.isTitanic ? 'is-titanic' : def.isHuge ? 'is-huge' : '';
              const vCls = entry.variant === 3 ? 'is-dm' : '';
              return `<button class="ps99-pet-card ${eq ? 'equipped' : ''} ${tCls} ${vCls}" data-ps-toggle="${entry.uid}">
                ${eq ? '<span class="ps99-eq-badge">В бою</span>' : ''}
                ${entry.variant === 3 ? '<span class="ps99-dm-badge">DM x20</span>' : ''}
                <div class="ps99-pet-art">${Data.getPetSvg(def, entry.variant)}</div>
                <div class="ps99-pet-name">${variantShortPrefix(entry.variant)}${def.name}</div>
                <div class="ps99-pet-pow">Сила: ${fmt(getPetPower(entry, ps))}</div>
              </button>`;
            }).join('')}
          </div>`;

        $('btnPsAutoBest').addEventListener('click', () => { window.GameAudio.playClick(); autoEquipBest(false); renderSubModal(); });
        $('btnPsDelWeak').addEventListener('click', () => { window.GameAudio.playClick(); deleteWeakPets(); renderSubModal(); });
        const rmBtn = $('btnPsRideModal');
        if (rmBtn) {
          rmBtn.addEventListener('click', () => {
            window.GameAudio.playClick();
            ps.ridingTitanic = !ps.ridingTitanic;
            hostApi.scheduleSave();
            updateHud();
            renderSubModal();
          });
        }
        body.querySelectorAll('[data-ps-toggle]').forEach(btn => btn.addEventListener('click', () => {
          window.GameAudio.playClick();
          const uid = btn.dataset.psToggle;
          const idx = ps.equippedUids.indexOf(uid);
          if (idx >= 0) { if (ps.equippedUids.length > 1) ps.equippedUids.splice(idx, 1); }
          else if (ps.equippedUids.length < maxSlots) ps.equippedUids.push(uid);
          else hostApi.showToast('Максимум ' + maxSlots + ' питомцев! Купи слоты или заполняй Индекс.', 'violet');
          rebuildSquadActors(); updateHud(); renderSubModal(); hostApi.scheduleSave();
        }));
      } else {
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
        // Show first 120 when 'all' or all matching filtered entries for crisp performance
        const shown = indexFilter === 'all'
          ? [...filtered.filter(p => p.isMegaTitanic || p.isTitanic || p.isHuge), ...filtered.filter(p => !p.isHuge).slice(0, 120)]
          : filtered;

        body.innerHTML = tabsHtml + `
          <div class="ps99-index-summary">
            <div>Открыто в Индексе: <b>${idxInfo.count} / ${ALL_PETS.length}</b> • Бонус Индекса: <b>+${idxInfo.slots} слотов, +${Math.round(idxInfo.luck * 100)}% удачи</b></div>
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
      title.textContent = 'Улучшения, Зелья и 10 Перерождений';
      const u = ps.upgrades;
      const items = [
        { key: 'equipSlots', name: '+1 Слот питомца', desc: 'Отряд: ' + getMaxEquipSlots(ps) + ' / 20 активных', lvl: u.equipSlots, max: 11, cost: Math.round(45 * Math.pow(2.15, u.equipSlots)) },
        { key: 'tapPower', name: 'Сила Тапа', desc: 'Урон тапа: ' + fmt(getTapDamage(ps)), lvl: u.tapPower, max: 25, cost: Math.round(30 * Math.pow(1.75, u.tapPower)) },
        { key: 'petSpeed', name: 'Скорость 3D отряда', desc: '+' + (u.petSpeed * 16) + '% скорости', lvl: u.petSpeed, max: 18, cost: Math.round(35 * Math.pow(1.85, u.petSpeed)) },
        { key: 'eggLuck', name: 'Удача HUGE & TITANIC', desc: '+' + (u.eggLuck * 30) + '% к шансу редких', lvl: u.eggLuck, max: 20, cost: Math.round(60 * Math.pow(1.9, u.eggLuck)) },
        { key: 'magnet', name: 'Магнит и Добыча', desc: '+' + ((u.magnet || 0) * 14) + '% монет и алмазов', lvl: u.magnet || 0, max: 20, cost: Math.round(50 * Math.pow(1.85, u.magnet || 0)) }
      ];
      const potions = [
        { key: 'coins', name: 'Зелье Монет x2', desc: 'x2 к монетам на 3 мин', cost: 40, left: ps.boosts.coins || 0, btnCls: 'btn-gold' },
        { key: 'dmg', name: 'Зелье Урона x2', desc: 'x2 к силе отряда на 3 мин', cost: 50, left: ps.boosts.dmg || 0, btnCls: 'btn-purple' },
        { key: 'luck', name: 'Зелье Удачи x3', desc: 'x3 шанс HUGE/TITANIC (3м)', cost: 75, left: ps.boosts.luck || 0, btnCls: 'btn-blue' }
      ];
      const maxRebirths = 10;
      const rebirths = ps.rebirths || 0;
      const rebirthReqZone = Math.min(50, (rebirths + 1) * 5);
      const canRebirth = rebirths < maxRebirths && ps.maxZone >= rebirthReqZone;

      body.innerHTML = `
        <div class="ps99-potions-row">
          ${potions.map(pt => `<div class="ps99-upg-card">
            <div class="ps99-pet-name">${pt.name}</div>
            <div class="ps99-pet-pow">${pt.left > 0 ? ('Активно: ' + fmtSec(pt.left)) : pt.desc}</div>
            <button class="btn-game ${pt.btnCls}" data-ps-potion="${pt.key}" data-ps-cost="${pt.cost}">Выпить (${pt.cost} алм.)</button>
          </div>`).join('')}
        </div>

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
            <p>${rebirths >= maxRebirths ? 'Достигнут максимальный уровень Перерождения (x11 к силе и монетам)!' : ('Навсегда даёт +100% к силе и монетам, +1 слот отряда и +45% к удаче TITANIC! Питомцы, алмазы и Индекс сохраняются. Требуется Локация #' + rebirthReqZone + '.')}</p>
          </div>
          <button id="btnPsRebirth" class="btn-game ${canRebirth ? 'btn-purple' : 'btn-locked'}" ${canRebirth ? '' : 'disabled'}>
            ${rebirths >= maxRebirths ? 'Максимум!' : canRebirth ? 'Переродиться!' : ('Открой Локацию #' + rebirthReqZone)}
          </button>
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
          autoEquipBest(true); resetArenaForZone();
          window.GameAudio.playHatch(true);
          hostApi.showToast('Перерождение #' + ps.rebirths + '! Сила и монеты выросли навсегда!', 'gold');
          hostApi.scheduleSave(); updateHud(); renderSubModal();
        });
      }
    }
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
    if (!best) {
      let minD = Infinity;
      for (const br of breakables) {
        const p = renderer.projectToScreen(br.x, 1.1, br.z);
        if (!p.visible) continue;
        const d = Math.hypot(clientX - p.x, clientY - p.y);
        if (d < minD) { minD = d; best = br; }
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
    const rideBtn = $('btnPs99RideTitanic');
    if (rideBtn) {
      rideBtn.addEventListener('click', () => {
        window.GameAudio.playClick();
        const ps = getPsState();
        if (!findBestRideableTitanic(ps)) {
          hostApi.showToast('Выбей TITANIC или MEGA TITANIC, чтобы кататься верхом!', 'violet');
          return;
        }
        ps.ridingTitanic = !ps.ridingTitanic;
        hostApi.showToast(ps.ridingTitanic ? 'Ты верхом на TITANIC (+45% скорости)!' : 'Ты спешился с TITANIC', 'gold');
        updateHud(); hostApi.scheduleSave();
      });
    }
    $('btnPs99UnlockZone').addEventListener('click', () => {
      const ps = getPsState();
      teleportOrUnlockZone(ps.maxZone + 1);
    });

    const mapOpenBtn = $('btnPs99OpenMap');
    if (mapOpenBtn) mapOpenBtn.addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('map'); });
    $('btnPs99OpenEggs').addEventListener('click', () => {
      window.GameAudio.playClick();
      const ps = getPsState();
      ps.selectedEggZone = ps.zone;
      openSubModal('eggs');
    });
    $('btnPs99OpenPets').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('pets'); });
    $('btnPs99OpenMachine').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('machine'); });
    $('btnPs99OpenUpgrades').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('upgrades'); });
    $('btnPs99OpenOnline').addEventListener('click', () => { window.GameAudio.playClick(); hostApi.openOnlineModal(); });
    $('btnPs99SubClose').addEventListener('click', () => { window.GameAudio.playClick(); closeSubModal(); });
    $('ps99SubBackdrop').addEventListener('click', e => { if (e.target === $('ps99SubBackdrop')) closeSubModal(); });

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
        if (!running || activeSubModal) return;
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
        if (wasTap && running && !activeSubModal) {
          const hit = pick3DBreakableAt(e.clientX, e.clientY);
          if (hit) {
            tapTargetId = hit.id;
            window.GameAudio.playClick();
            damageBreakable(hit, getTapDamage(getPsState()), true, false);
          }
        }
      };
      window.addEventListener('pointerup', endTouch);
      window.addEventListener('pointercancel', endTouch);
    }

    window.addEventListener('keydown', e => { keys[e.code] = true; });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
  }

  function start() {
    running = true;
    closeSubModal();
    camYaw = 0.0; camPitch = 0.46;
    $('ps99Screen').classList.remove('hidden');
    resetArenaForZone();
    updateHud();
  }

  function stop() {
    running = false;
    closeSubModal();
    $('ps99Screen').classList.add('hidden');
    const ov = $('ps99OverlayCanvas');
    if (ov) ov.getContext('2d').clearRect(0, 0, ov.width, ov.height);
  }

  function handleBack() {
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
    teleportOrUnlockZone,
    openSubModal
  };
})();
