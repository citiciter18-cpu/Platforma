/* AceStrike 3D — 23 Weapons, 7 Knives w/ Animations, 4 CS2 Grenades w/ Grips & Effects, Rich Skins, Cases & Radar */
window.AceStrikeGame = (function () {
  const Data = window.AceStrikeData;
  const W3D = window.AceStrikeWorld3D;
  const { Mat4, hexToRgb } = window.Engine3D;
  const $ = id => document.getElementById(id);

  let hostApi = null;
  let active = false;
  let subMode = 'lobby'; // 'lobby' | 'match'
  let activeModal = null;

  // Modal UI state
  let invTab = 'weapons'; // 'weapons' | 'knives' | 'gloves'
  let invWeaponFilter = 'all'; // 'all' | 'pistols' | 'rifles' | 'snipers' | 'smg' | 'heavy'
  let invSelectedWeapon = 'm4a1';
  let invSelectedKnife = 'knf_kitchen';
  let invSelectedGlove = 'glv_tactical';
  let invSelectedChar = 'specops_blue';
  let invSelectedGrdSkin = 'grd_cs2';
  let invSearch = '';
  let knifeCombo = 0;
  let knifeComboT = 0;

  let skinsTab = 'chars'; // 'chars' | 'weapons' | 'knives' | 'grenades' | 'gloves'
  let skinsSelectedId = 'specops_blue';
  let skinsPreviewKnife = 'knf_kitchen';
  let skinsPreviewGrenade = 'he';

  let selectedCaseId = 'common_case';
  let shopTab = 'currency';
  let caseSpinning = false;
  let pendingReveal = null;

  // In-Match Buy Menu state
  let buyMenuOpen = false;
  let buyCategory = 'rifles'; // 'pistols' | 'smg' | 'rifles' | 'snipers' | 'heavy' | 'gear'

  // 3D Assets
  let lobbyStageMesh = null;
  let lobbyHeroRig = null;
  let lobbyHeroKey = '';
  let commonProps = null;
  let mapCache = {};
  let botRigBlue = null;
  let botRigRed = null;
  let fpCache = {};

  // Lobby 3D orbit
  let lobbyYaw = 0.25;
  const lobbyDrag = { active: false, id: null, lastX: 0 };

  // Match State
  let curMap = null;
  let matchPaused = false;
  let matchEnded = false;
  let blueScore = 0;
  let redScore = 0;
  let matchTimeLeft = 270;
  let matchKills = 0;
  let matchDeaths = 0;
  let killStreak = 0;
  let killStreakTimer = 0;
  let killFeed = [];
  let bots = [];
  let tracers = [];
  let grenades3d = []; // { type, x, y, z, vx, vy, vz, fuse, fromPlayer, launcher }
  let rockets3d = [];  // { x, y, z, vx, vy, vz, life, splash, dmg, weaponName }
  let smokeZones = []; // { x, y, z, radius, ttl }
  let fireZones = [];  // { x, y, z, radius, ttl, tickCd }
  let particles = [];

  // Arms Race State
  let armsRaceTier = 0;

  // Bomb Defusal (Закладка Бомбы) Round & C4 State
  const defuse = {
    round: 1,
    phase: 'buy', // 'buy' | 'live' | 'post'
    buyTimer: 7.0,
    liveElapsed: 0,
    postTimer: 0,
    bombState: 'carried', // 'carried' | 'dropped' | 'planted' | 'defused' | 'exploded'
    carrierId: null, // 'player' or bot.id
    bombX: 0,
    bombZ: 0,
    bombSite: null, // 'A' | 'B'
    bombFuse: 35.0,
    beepTimer: 0,
    plantProgress: 0,
    defuseProgress: 0,
    playerAction: null, // 'plant' | 'defuse' | null
    botActorId: null,
    botActionProgress: 0,
    targetSite: 'A',
    roundWinner: null,
    roundReason: ''
  };

  // FPS Player State
  const pl = {
    team: 'blue', // 'blue' (CT / Спецназ) | 'red' (T / Террористы)
    primaryId: 'm4a1',
    secondaryId: 'glock',
    matchMoney: 800,
    hasBomb: false,
    x: 0, y: 0, z: -38, vy: 0,
    yaw: 0, pitch: 0,
    hp: 100, maxHp: 100,
    armor: 100, maxArmor: 100,
    crouch: false,
    ads: false,
    fov: 62,
    onGround: true,
    alive: true,
    respawnTimer: 0,
    slot: 'primary', // 'primary' | 'secondary' | 'knife' | 'grenade' | 'bomb'
    activeGrenade: 'he', // 'he' | 'flash' | 'smoke' | 'molotov'
    matchGrenades: { he: 2, flash: 2, smoke: 2, molotov: 2 },
    ammo: { primary: 30, secondary: 20 },
    reserve: { primary: 90, secondary: 80 },
    reloading: false,
    reloadTimer: 0,
    reloadTotal: 1.7,
    fireCooldown: 0,
    recoilPitch: 0,
    recoilKick: 0,
    muzzleTimer: 0,
    bobCycle: 0,
    hitFlash: 0,
    blindFlash: 0,
    hitmarkerTimer: 0,
    hitmarkerHead: false,
    knifeSwing: 0, knifeSwingTotal: 0.38,
    inspectTimer: 0, inspectTotal: 1.65, inspectSfxPhase: 0,
    equipAnim: 0,
    grenadeThrowAnim: 0,
    spawnProtect: 2.0,
    lastYaw: 0, lastPitch: 0,
    swayX: 0, swayY: 0, adsBlend: 0
  };

  // Controls
  const joy = { active: false, id: null, dx: 0, dy: 0 };
  const lookDrag = { active: false, id: null, lastX: 0, lastY: 0 };
  const fireHold = { active: false, id: null, lastX: 0, lastY: 0 };
  const keys = {};

  // Reusable matrices
  const matTemp = Mat4.create();
  const matChild = Mat4.create();
  const matLeg = Mat4.create();
  const matFp = Mat4.create();
  const matFpRot = Mat4.create();
  const matPart = Mat4.create();
  const matOff = Mat4.create();

  function getAsState() {
    const st = hostApi ? hostApi.getState() : null;
    if (!st) return Data.createDefaultState();
    if (!st.acestrike || typeof st.acestrike !== 'object') {
      st.acestrike = Data.createDefaultState();
    }
    const def = Data.createDefaultState();
    const as = st.acestrike;
    if (typeof as.coins !== 'number' || !isFinite(as.coins)) as.coins = def.coins;
    if (typeof as.gems !== 'number' || !isFinite(as.gems)) as.gems = def.gems;
    // All 23 weapons are always available to buy inside the match
    as.ownedWeapons = Data.WEAPONS.map(w => w.id);
    if (!Array.isArray(as.ownedWeaponSkins) || as.ownedWeaponSkins.length === 0) {
      as.ownedWeaponSkins = ['default_classic'];
    } else if (!as.ownedWeaponSkins.includes('default_classic')) {
      as.ownedWeaponSkins.unshift('default_classic');
    }
    if (!as.weaponSkinMap || typeof as.weaponSkinMap !== 'object') as.weaponSkinMap = {};
    if (!Array.isArray(as.ownedChars) || as.ownedChars.length === 0) as.ownedChars = def.ownedChars.slice();
    if (!Array.isArray(as.ownedGloves) || as.ownedGloves.length === 0) as.ownedGloves = def.ownedGloves.slice();
    if (!Array.isArray(as.ownedKnives) || as.ownedKnives.length === 0) {
      as.ownedKnives = def.ownedKnives.slice();
    } else {
      as.ownedKnives = as.ownedKnives.map(id => id === 'knf_bayonet' ? 'knf_kitchen' : id === 'knf_cyber' ? 'knf_mantis' : id);
      if (!as.ownedKnives.includes('knf_kitchen')) as.ownedKnives.unshift('knf_kitchen');
    }
    if (!Array.isArray(as.ownedKnifeFinishes) || as.ownedKnifeFinishes.length === 0) as.ownedKnifeFinishes = def.ownedKnifeFinishes.slice();
    if (!as.knifeFinishMap || typeof as.knifeFinishMap !== 'object') as.knifeFinishMap = Object.assign({}, def.knifeFinishMap);
    if (!as.grenadeStocks || typeof as.grenadeStocks !== 'object') as.grenadeStocks = Object.assign({}, def.grenadeStocks);
    ['he', 'flash', 'smoke', 'molotov'].forEach(gid => {
      if (typeof as.grenadeStocks[gid] !== 'number') as.grenadeStocks[gid] = 4;
    });
    if (!as.equippedGrenade) as.equippedGrenade = 'he';
    if (!Array.isArray(as.ownedGrenadeSkins) || as.ownedGrenadeSkins.length === 0) as.ownedGrenadeSkins = def.ownedGrenadeSkins.slice();
    if (!as.grenadeSkinMap || typeof as.grenadeSkinMap !== 'object') as.grenadeSkinMap = Object.assign({}, def.grenadeSkinMap);
    if (!as.settings || typeof as.settings !== 'object') as.settings = Object.assign({}, def.settings);
    else as.settings = Object.assign({}, def.settings, as.settings);
    if (typeof as.settings.hudOpacity !== 'number' || as.settings.hudOpacity < 0.25 || as.settings.hudOpacity > 1) as.settings.hudOpacity = 1;
    if (!as.equippedPrimary) as.equippedPrimary = 'm4a1';
    if (!as.equippedSecondary) as.equippedSecondary = 'glock';
    if (!as.equippedChar) as.equippedChar = 'specops_blue';
    if (!as.equippedGlove || !as.ownedGloves.includes(as.equippedGlove)) as.equippedGlove = as.ownedGloves[0] || 'glv_tactical';
    if (!as.equippedKnife || as.equippedKnife === 'knf_bayonet' || !as.ownedKnives.includes(as.equippedKnife)) as.equippedKnife = as.ownedKnives[0] || 'knf_kitchen';
    if (as.equippedKnife === 'knf_cyber') as.equippedKnife = as.ownedKnives.includes('knf_mantis') ? 'knf_mantis' : 'knf_kitchen';
    if (!as.selectedMap) as.selectedMap = 'dust_citadel';
    if (!as.selectedMode || !Data.MODES.some(m => m.id === as.selectedMode)) as.selectedMode = 'defuse';
    if (as.selectedTeam !== 'ct' && as.selectedTeam !== 't') as.selectedTeam = 'ct';
    return as;
  }

  function fmt(n) {
    return Math.floor(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function isFriendlyBot(b) {
    const m = getAsState().selectedMode;
    return (m === 'tdm' || m === 'defuse') && b.team === pl.team;
  }

  function getActiveWeaponId() {
    if (pl.slot === 'secondary') return pl.secondaryId || 'glock';
    if (pl.primaryId) return pl.primaryId;
    return pl.secondaryId || 'glock';
  }

  function getWeaponSkinFor(weaponId) {
    const as = getAsState();
    const mapped = as.weaponSkinMap && as.weaponSkinMap[weaponId];
    if (mapped && as.ownedWeaponSkins.includes(mapped)) return mapped;
    return 'default_classic';
  }

  function getKnifeFinishFor(knifeId) {
    const as = getAsState();
    const mapped = as.knifeFinishMap && as.knifeFinishMap[knifeId];
    if (mapped && as.ownedKnifeFinishes.includes(mapped)) return mapped;
    const def = Data.getKnifeById(knifeId).defaultFinish;
    return as.ownedKnifeFinishes.includes(def) ? def : 'steel_classic';
  }

  function getGrenadeSkinFor(grenadeId) {
    const as = getAsState();
    const mapped = as.grenadeSkinMap && as.grenadeSkinMap[grenadeId];
    if (mapped && as.ownedGrenadeSkins.includes(mapped)) return mapped;
    return 'grd_cs2';
  }

  function ensureRendererAssets() {
    const renderer = hostApi && hostApi.getRenderer();
    if (!renderer) return null;
    if (!commonProps) commonProps = W3D.buildCommonProps(renderer);
    if (!lobbyStageMesh) lobbyStageMesh = W3D.buildLobbyStage(renderer);
    if (!botRigBlue) botRigBlue = W3D.buildSoldierRig(renderer, 'blue_bot', 'm4a4', 'default_classic');
    if (!botRigRed) botRigRed = W3D.buildSoldierRig(renderer, 'red_bot', 'ak47', 'default_classic');
    return renderer;
  }

  function getLobbyHeroRig(renderer) {
    const as = getAsState();
    const wId = as.equippedPrimary || 'm4a1';
    const skId = getWeaponSkinFor(wId);
    const key = `${as.equippedChar}|${wId}|${skId}`;
    if (lobbyHeroKey !== key || !lobbyHeroRig) {
      lobbyHeroRig = W3D.buildSoldierRig(renderer, as.equippedChar, wId, skId);
      lobbyHeroKey = key;
    }
    return lobbyHeroRig;
  }

  function getFpViewmodel(renderer) {
    const as = getAsState();
    const wId = getActiveWeaponId();
    const skId = getWeaponSkinFor(wId);
    const kFin = getKnifeFinishFor(as.equippedKnife);
    const gId = pl.activeGrenade || as.equippedGrenade || 'he';
    const gSk = getGrenadeSkinFor(gId);
    const key = `${pl.slot}|${wId}|${skId}|${as.equippedGlove}|${as.equippedKnife}|${kFin}|${gId}|${gSk}`;
    if (!fpCache[key]) {
      fpCache[key] = W3D.buildFirstPersonViewmodel(renderer, pl.slot, wId, skId, as.equippedGlove, as.equippedKnife, kFin, gId, gSk);
    }
    return fpCache[key];
  }

  function getOrBuildMap(renderer, mapId) {
    if (!mapCache[mapId]) mapCache[mapId] = W3D.buildMap(renderer, mapId);
    return mapCache[mapId];
  }

  /* ==================== COLLISION & 3D RAYCASTING ==================== */
  function pointInBox2D(x, z, r, b) {
    return x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ;
  }

  function moveWithCollisions(ent, dx, dz, radius, feetY) {
    const S = curMap.size - 1.2;
    const nx = Math.max(-S, Math.min(S, ent.x + dx));
    const nz = Math.max(-S, Math.min(S, ent.z + dz));
    const cols = curMap.colliders;
    let hitX = false;
    for (let i = 0; i < cols.length; i++) {
      const b = cols[i];
      if (feetY >= b.maxY - 0.15) continue;
      if (pointInBox2D(nx, ent.z, radius, b)) { hitX = true; break; }
    }
    if (!hitX) ent.x = nx;
    let hitZ = false;
    for (let i = 0; i < cols.length; i++) {
      const b = cols[i];
      if (feetY >= b.maxY - 0.15) continue;
      if (pointInBox2D(ent.x, nz, radius, b)) { hitZ = true; break; }
    }
    if (!hitZ) ent.z = nz;
  }

  function getFloorHeightAt(x, z, curY, radius) {
    let floorY = 0;
    const cols = curMap.colliders;
    for (let i = 0; i < cols.length; i++) {
      const b = cols[i];
      if (pointInBox2D(x, z, radius * 0.78, b) && curY >= b.maxY - 0.45 && b.maxY <= 3.2) {
        if (b.maxY > floorY) floorY = b.maxY;
      }
    }
    return floorY;
  }

  function rayIntersectsBox(ox, oy, oz, dx, dy, dz, b, maxDist) {
    let tmin = 0.01;
    let tmax = maxDist;
    const axes = [
      [ox, dx, b.minX, b.maxX],
      [oy, dy, b.minY, b.maxY],
      [oz, dz, b.minZ, b.maxZ]
    ];
    for (let i = 0; i < 3; i++) {
      const [o, d, mn, mx] = axes[i];
      if (Math.abs(d) < 1e-6) {
        if (o < mn || o > mx) return -1;
      } else {
        let t1 = (mn - o) / d;
        let t2 = (mx - o) / d;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return -1;
      }
    }
    return tmin;
  }

  function raycastWorld(ox, oy, oz, dx, dy, dz, maxDist) {
    let closest = maxDist;
    const cols = curMap.colliders;
    for (let i = 0; i < cols.length; i++) {
      const t = rayIntersectsBox(ox, oy, oz, dx, dy, dz, cols[i], closest);
      if (t > 0 && t < closest) closest = t;
    }
    return closest;
  }

  function segmentBlockedBySmoke(x1, z1, x2, z2) {
    for (let i = 0; i < smokeZones.length; i++) {
      const sm = smokeZones[i];
      const dx = x2 - x1, dz = z2 - z1;
      const lenSq = dx * dx + dz * dz;
      if (lenSq < 0.01) continue;
      const t = Math.max(0, Math.min(1, ((sm.x - x1) * dx + (sm.z - z1) * dz) / lenSq));
      const cx = x1 + t * dx, cz = z1 + t * dz;
      if (Math.hypot(cx - sm.x, cz - sm.z) < sm.radius * 0.72) return true;
    }
    return false;
  }

  function hasLineOfSight(x1, y1, z1, x2, y2, z2) {
    if (segmentBlockedBySmoke(x1, z1, x2, z2)) return false;
    const vx = x2 - x1, vy = y2 - y1, vz = z2 - z1;
    const dist = Math.hypot(vx, vy, vz);
    if (dist < 0.1) return true;
    const hit = raycastWorld(x1, y1, z1, vx / dist, vy / dist, vz / dist, dist);
    return hit >= dist - 0.25;
  }

  /* ==================== MATCH LIFECYCLE, DEFUSE ROUNDS, ARMS RACE & BOTS ==================== */
  function pickSpawn(team) {
    const list = team === 'blue' ? curMap.blueSpawns : curMap.redSpawns;
    const sp = list[Math.floor(Math.random() * list.length)];
    return { x: sp.x + (Math.random() - 0.5) * 2.4, z: sp.z + (Math.random() - 0.5) * 2.4 };
  }

  function applyArmsRaceWeapon(announce) {
    const tierId = Data.ARMS_RACE_LADDER[Math.min(armsRaceTier, Data.ARMS_RACE_LADDER.length - 1)];
    pl.reloading = false;
    pl.reloadTimer = 0;
    pl.ads = false;
    pl.equipAnim = 0.45;
    if (tierId === 'knife') {
      pl.primaryId = null;
      pl.secondaryId = null;
      pl.slot = 'knife';
      pl.ammo.primary = 0; pl.reserve.primary = 0;
      pl.ammo.secondary = 0; pl.reserve.secondary = 0;
      if (announce && hostApi) hostApi.showToast('ФИНАЛ ГОНКИ (16/16)! Убей врага НОЖОМ для победы!', 'gold');
    } else {
      const wDef = Data.getWeaponById(tierId);
      pl.primaryId = wDef.id;
      pl.secondaryId = null;
      pl.slot = 'primary';
      pl.ammo.primary = wDef.magSize;
      pl.reserve.primary = wDef.reserve * 2;
      if (announce && hostApi) hostApi.showToast(`Уровень ${armsRaceTier + 1}/${Data.ARMS_RACE_LADDER.length}: ${wDef.name}!`, 'gold');
    }
    updateMatchHudValues();
  }

  function resetPlayerForSpawn(keepDefuseGear) {
    const as = getAsState();
    const mode = as.selectedMode;
    const sp = pickSpawn(pl.team);
    pl.x = sp.x; pl.y = 0; pl.z = sp.z; pl.vy = 0;
    pl.yaw = pl.team === 'blue' ? Math.PI : 0;
    pl.pitch = 0;
    pl.hp = 100;
    pl.crouch = false;
    pl.ads = false;
    pl.alive = true;
    pl.reloading = false;
    pl.reloadTimer = 0;
    pl.fireCooldown = 0.2;
    pl.spawnProtect = mode === 'defuse' ? 0.5 : 2.0;
    pl.blindFlash = 0;
    pl.inspectTimer = 0;
    pl.equipAnim = 0.42;
    pl.grenadeThrowAnim = 0;
    pl.activeGrenade = as.equippedGrenade || 'he';

    if (mode === 'arms_race') {
      pl.armor = 100;
      pl.hasBomb = false;
      pl.matchGrenades = { he: 0, flash: 0, smoke: 0, molotov: 0 };
      applyArmsRaceWeapon(false);
      return;
    }

    if (mode === 'defuse') {
      if (!keepDefuseGear) {
        pl.armor = 0;
        pl.primaryId = null;
        pl.secondaryId = pl.team === 'blue' ? 'usps' : 'glock';
        pl.matchGrenades = { he: 0, flash: 0, smoke: 0, molotov: 0 };
      }
      pl.slot = pl.primaryId ? 'primary' : 'secondary';
    } else {
      pl.armor = 100;
      pl.hasBomb = false;
      if (!pl.primaryId) pl.primaryId = 'm4a1';
      if (!pl.secondaryId) pl.secondaryId = 'glock';
      pl.matchGrenades = { he: 2, flash: 2, smoke: 2, molotov: 2 };
      pl.slot = 'primary';
    }

    if (pl.primaryId) {
      const w1 = Data.getWeaponById(pl.primaryId);
      pl.ammo.primary = w1.magSize;
      pl.reserve.primary = w1.reserve;
    } else {
      pl.ammo.primary = 0; pl.reserve.primary = 0;
    }
    const w2 = Data.getWeaponById(pl.secondaryId || 'glock');
    pl.ammo.secondary = w2.magSize;
    pl.reserve.secondary = w2.reserve;
    updateMatchHudValues();
  }

  function spawnBots() {
    const as = getAsState();
    const mode = as.selectedMode;
    const isFfa = mode === 'ffa' || mode === 'arms_race';
    bots = [];
    let totalBlue = 4;
    let totalRed = 5;
    if (isFfa) {
      totalBlue = 0; totalRed = 7;
    } else if (mode === 'defuse') {
      totalBlue = pl.team === 'blue' ? 4 : 5;
      totalRed = pl.team === 'red' ? 4 : 5;
    }
    const botWpnsBlue = ['M4A4', 'AUG', 'MP5', 'M4A1-S', 'FAMAS'];
    const botWpnsRed = ['AK-47', 'P90', 'AWP', 'XM1014', 'SCAR-20', 'SG-553'];
    for (let i = 0; i < totalBlue; i++) {
      const sp = pickSpawn('blue');
      bots.push({
        id: 'bot_b_' + i, name: Data.BOT_NAMES_BLUE[i % Data.BOT_NAMES_BLUE.length],
        team: 'blue', x: sp.x, y: 0, z: sp.z, yaw: Math.PI,
        hp: 100, alive: true, respawnTimer: 0, blindTimer: 0,
        wpIdx: Math.floor(Math.random() * curMap.waypoints.length),
        fireCd: 0.6 + Math.random() * 0.8,
        strafeDir: Math.random() < 0.5 ? -1 : 1, strafeTimer: 1.5,
        walkCycle: Math.random() * 6, hitFlash: 0, muzzleTimer: 0,
        weaponName: botWpnsBlue[i % botWpnsBlue.length],
        raceTier: 0,
        guardSite: i % 2 === 0 ? 'A' : 'B'
      });
    }
    for (let i = 0; i < totalRed; i++) {
      const sp = pickSpawn('red');
      bots.push({
        id: 'bot_r_' + i, name: Data.BOT_NAMES_RED[i % Data.BOT_NAMES_RED.length],
        team: 'red', x: sp.x, y: 0, z: sp.z, yaw: 0,
        hp: 100, alive: true, respawnTimer: 0, blindTimer: 0,
        wpIdx: Math.floor(Math.random() * curMap.waypoints.length),
        fireCd: 0.6 + Math.random() * 0.9,
        strafeDir: Math.random() < 0.5 ? -1 : 1, strafeTimer: 1.5,
        walkCycle: Math.random() * 6, hitFlash: 0, muzzleTimer: 0,
        weaponName: isFfa && mode === 'arms_race' ? Data.getWeaponById(Data.ARMS_RACE_LADDER[0]).name : botWpnsRed[i % botWpnsRed.length],
        raceTier: 0,
        guardSite: i % 2 === 0 ? 'A' : 'B'
      });
    }
  }

  function startDefuseRound(isFirstRound) {
    const modeDef = Data.getModeById('defuse');
    const keepGear = !isFirstRound && pl.alive;
    defuse.round = isFirstRound ? 1 : defuse.round + 1;
    defuse.phase = 'buy';
    defuse.buyTimer = modeDef.buyTimeSec || 7.0;
    defuse.liveElapsed = 0;
    defuse.postTimer = 0;
    defuse.bombState = 'carried';
    defuse.bombSite = null;
    defuse.bombFuse = modeDef.bombFuseSec || 35.0;
    defuse.beepTimer = 0;
    defuse.plantProgress = 0;
    defuse.defuseProgress = 0;
    defuse.playerAction = null;
    defuse.botActorId = null;
    defuse.botActionProgress = 0;
    defuse.targetSite = Math.random() < 0.5 ? 'A' : 'B';
    defuse.roundWinner = null;
    defuse.roundReason = '';
    matchTimeLeft = modeDef.roundSec || 105;

    tracers = [];
    grenades3d = [];
    rockets3d = [];
    smokeZones = [];
    fireZones = [];
    particles = [];

    if (isFirstRound) {
      pl.matchMoney = 800;
    }
    pl.hasBomb = false;
    resetPlayerForSpawn(keepGear);
    spawnBots();

    // Randomly assign C4 Bomb to one alive Terrorist (player if T, or any T bot)!
    const tMembers = [];
    if (pl.team === 'red') tMembers.push({ id: 'player', name: getPlayerNick() });
    bots.forEach(b => { if (b.team === 'red' && b.alive) tMembers.push({ id: b.id, name: b.name }); });
    const chosen = tMembers.length ? tMembers[Math.floor(Math.random() * tMembers.length)] : null;
    if (chosen) {
      defuse.carrierId = chosen.id;
      pl.hasBomb = chosen.id === 'player';
      if (hostApi) {
        if (pl.hasBomb) {
          hostApi.showToast(`Раунд ${defuse.round}: Бомба C4 выпала ТЕБЕ! Иди на A или B!`, 'gold');
        } else if (pl.team === 'red') {
          hostApi.showToast(`Раунд ${defuse.round}: C4 у ${chosen.name}. 7с на закупку!`, 'blue');
        } else {
          hostApi.showToast(`Раунд ${defuse.round}: Спецназ — 7с на закупку! Защищай A и B!`, 'blue');
        }
      }
    }

    const respEl = $('asRespawnOverlay');
    if (respEl) respEl.classList.add('hidden');
    updateMatchHudValues();
  }

  function startMatch() {
    const renderer = ensureRendererAssets();
    if (!renderer) return;
    const as = getAsState();
    const modeDef = Data.getModeById(as.selectedMode);
    curMap = getOrBuildMap(renderer, as.selectedMap);
    subMode = 'match';
    applyHudOpacity();
    activeModal = null;
    buyMenuOpen = false;
    matchPaused = false;
    matchEnded = false;
    blueScore = 0;
    redScore = 0;
    matchKills = 0;
    matchDeaths = 0;
    killStreak = 0;
    killStreakTimer = 0;
    armsRaceTier = 0;
    matchTimeLeft = modeDef.durationSec;
    killFeed = [];
    tracers = [];
    grenades3d = [];
    rockets3d = [];
    smokeZones = [];
    fireZones = [];
    particles = [];

    pl.team = (as.selectedMode === 'defuse' && as.selectedTeam === 't') ? 'red' : 'blue';
    pl.hasBomb = false;

    if (as.selectedMode === 'defuse') {
      startDefuseRound(true);
    } else if (as.selectedMode === 'arms_race') {
      pl.matchMoney = 0;
      resetPlayerForSpawn(false);
      spawnBots();
      if (hostApi) hostApi.showToast('Гонка Вооружений: 16 уровней до ножа!', 'gold');
    } else {
      pl.matchMoney = 4500;
      pl.primaryId = as.equippedPrimary || 'm4a1';
      pl.secondaryId = as.equippedSecondary || 'glock';
      resetPlayerForSpawn(false);
      spawnBots();
    }

    ['asSubBackdrop', 'asBuyMenuOverlay', 'asCaseRevealOverlay', 'asRespawnOverlay', 'asSniperScope', 'asStreakBanner'].forEach(id => {
      const el = $(id);
      if (el) el.classList.add('hidden');
    });
    syncScreenVisibility();
    updateMatchHudValues();
    renderKillFeed();
    if (window.HudEditor) window.HudEditor.applyAllLayouts();
    window.GameAudio.playMount();
  }

  function returnToLobby() {
    subMode = 'lobby';
    activeModal = null;
    buyMenuOpen = false;
    matchPaused = false;
    fireHold.active = false;
    joy.active = false;
    pl.ads = false;
    pl.blindFlash = 0;
    ['asSubBackdrop', 'asBuyMenuOverlay', 'asCaseRevealOverlay', 'asRespawnOverlay', 'asSniperScope', 'asStreakBanner', 'asBombActionWrap', 'asRoundBanner'].forEach(id => {
      const el = $(id);
      if (el) el.classList.add('hidden');
    });
    syncScreenVisibility();
    updateLobbyHud();
  }

  /* ==================== COMBAT: 23 WEAPONS, 7 KNIVES, 4 CS2 GRENADES ==================== */
  function pushKillFeed(killer, killerTeam, weapon, victim, victimTeam, headshot) {
    killFeed.unshift({ killer, killerTeam, weapon, victim, victimTeam, headshot: !!headshot, ttl: 5.5 });
    if (killFeed.length > 4) killFeed.pop();
    renderKillFeed();
  }

  function renderKillFeed() {
    const box = $('asKillFeed');
    if (!box) return;
    box.replaceChildren();
    killFeed.forEach(item => {
      const row = document.createElement('div');
      row.className = 'as-kf-row';
      const kSpan = document.createElement('span');
      kSpan.className = item.killerTeam === 'blue' ? 'as-kf-blue' : 'as-kf-red';
      kSpan.textContent = item.killer;
      const wSpan = document.createElement('span');
      wSpan.className = 'as-kf-wpn';
      wSpan.textContent = item.headshot ? `[HS ${item.weapon}]` : `[${item.weapon}]`;
      const vSpan = document.createElement('span');
      vSpan.className = item.victimTeam === 'blue' ? 'as-kf-blue' : 'as-kf-red';
      vSpan.textContent = item.victim;
      row.appendChild(kSpan); row.appendChild(wSpan); row.appendChild(vSpan);
      box.appendChild(row);
    });
  }

  function spawnSparkParticles(x, y, z, colorHex, count, speed) {
    const rgb = hexToRgb(colorHex);
    const spd = speed || 5.2;
    for (let i = 0; i < count; i++) {
      if (particles.length > 240) particles.shift();
      particles.push({
        x, y, z,
        vx: (Math.random() - 0.5) * spd,
        vy: 1.0 + Math.random() * spd * 0.7,
        vz: (Math.random() - 0.5) * spd,
        r: rgb[0], g: rgb[1], b: rgb[2],
        size: 10 + Math.random() * 14,
        life: 0.35 + Math.random() * 0.40
      });
    }
  }

  function spawnTracer(x1, y1, z1, x2, y2, z2, colorHex) {
    tracers.push({ x1, y1, z1, x2, y2, z2, life: 0.09, color: colorHex || '#FEF08A' });
    if (tracers.length > 34) tracers.shift();
  }

  function startReload() {
    if (pl.slot === 'knife' || pl.slot === 'grenade' || pl.slot === 'bomb' || pl.reloading || !pl.alive) return;
    const wDef = Data.getWeaponById(getActiveWeaponId());
    if (pl.ammo[pl.slot] >= wDef.magSize || pl.reserve[pl.slot] <= 0) return;
    pl.reloading = true;
    pl.reloadTotal = wDef.reloadTime;
    pl.reloadTimer = wDef.reloadTime;
    pl.ads = false;
    window.GameAudio.playReload();
    updateMatchHudValues();
  }

  function cycleActiveGrenade() {
    const order = ['he', 'flash', 'smoke', 'molotov'];
    const curIdx = order.indexOf(pl.activeGrenade);
    const next = order[(curIdx + 1) % order.length];
    pl.activeGrenade = next;
    const as = getAsState();
    as.equippedGrenade = next;
    pl.equipAnim = 0.36;
    window.GameAudio.playClick();
    if (hostApi) hostApi.showToast(`Граната: ${Data.getGrenadeById(next).name}`, 'blue');
    updateMatchHudValues();
  }

  function switchSlot(newSlot) {
    const mode = getAsState().selectedMode;
    if (newSlot === 'primary' && !pl.primaryId) return;
    if (newSlot === 'secondary' && !pl.secondaryId) return;
    if (newSlot === 'bomb' && !pl.hasBomb) return;
    if (newSlot === 'grenade' && mode === 'arms_race') return;
    if (newSlot === 'grenade' && pl.slot === 'grenade') {
      cycleActiveGrenade();
      return;
    }
    if (pl.slot === newSlot) {
      if (newSlot === 'knife') triggerInspect();
      return;
    }
    pl.slot = newSlot;
    pl.reloading = false;
    pl.reloadTimer = 0;
    pl.ads = false;
    pl.fireCooldown = 0.16;
    pl.equipAnim = newSlot === 'knife' ? 0.55 : 0.35;
    pl.inspectTimer = 0;
    defuse.playerAction = null;
    defuse.plantProgress = 0;
    defuse.defuseProgress = 0;
    if (newSlot === 'knife') window.GameAudio.playKnifeTrick();
    else window.GameAudio.playClick();
    updateMatchHudValues();
  }

  function triggerInspect() {
    if (!pl.alive || matchPaused || matchEnded) return;
    const wasInspecting = pl.inspectTimer > 0;
    let dur = 1.15;
    let knifeName = '';
    if (pl.slot === 'knife') {
      const knf = Data.getKnifeById(getAsState().equippedKnife);
      knifeName = knf ? knf.name : '';
      const at = knf ? knf.animType : '';
      // Долгий кинематографичный осмотр: Бабочка — 6,5с, Керамбит — 6с, Кунай — 5,5с
      dur = at === 'butterfly' ? 6.5 : at === 'karambit' ? 6.0 : at === 'kunai' ? 5.5 : 1.65;
    } else if (getActiveWeaponId() === 'awp' && getWeaponSkinFor('awp') === 'awp_dragon_lore') {
      // 🐉 AWP Dragon Lore: долгий кинематографичный осмотр на 6 сек
      dur = 6.0;
      knifeName = 'AWP Dragon Lore';
    }
    pl.inspectTimer = dur;
    pl.inspectTotal = dur;
    pl.inspectSfxPhase = 0;
    pl.ads = false;
    if (pl.slot === 'knife') window.GameAudio.playKnifeTrick();
    else window.GameAudio.playClick();
    if (!wasInspecting && dur >= 5 && hostApi) hostApi.showToast(`Осмотр: ${knifeName} — ${String(dur).replace('.', ',')} сек трюков!`, 'gold');
  }

  /* ==================== IN-MATCH WEAPON BUY MENU (ALL 23 WEAPONS + GEAR) ==================== */
  function canUseBuyMenu() {
    if (subMode !== 'match' || matchEnded || !pl.alive) return false;
    const mode = getAsState().selectedMode;
    if (mode === 'arms_race') return false;
    if (mode === 'defuse') {
      return defuse.phase === 'buy' || (defuse.phase === 'live' && defuse.liveElapsed <= 10.0);
    }
    return true;
  }

  function openBuyMenu() {
    if (!canUseBuyMenu()) {
      if (hostApi) hostApi.showToast('Время закупки в этом раунде закончилось!', 'violet');
      return;
    }
    buyMenuOpen = true;
    fireHold.active = false;
    joy.active = false;
    pl.ads = false;
    const ov = $('asBuyMenuOverlay');
    if (ov) ov.classList.remove('hidden');
    renderBuyMenu();
  }

  function closeBuyMenu() {
    buyMenuOpen = false;
    const ov = $('asBuyMenuOverlay');
    if (ov) ov.classList.add('hidden');
    updateMatchHudValues();
  }

  function buyMatchWeapon(weaponId) {
    if (!canUseBuyMenu()) { closeBuyMenu(); return; }
    const w = Data.getWeaponById(weaponId);
    const cost = w.matchCost || 0;
    if (pl.matchMoney < cost) {
      if (hostApi) hostApi.showToast(`Не хватает денег! Нужно $${cost}`, 'violet');
      return;
    }
    pl.matchMoney -= cost;
    if (w.slot === 'primary') {
      pl.primaryId = w.id;
      pl.ammo.primary = w.magSize;
      pl.reserve.primary = w.reserve;
      pl.slot = 'primary';
    } else {
      pl.secondaryId = w.id;
      pl.ammo.secondary = w.magSize;
      pl.reserve.secondary = w.reserve;
      if (!pl.primaryId) pl.slot = 'secondary';
    }
    pl.reloading = false;
    pl.equipAnim = 0.36;
    window.GameAudio.playCoin();
    if (hostApi) hostApi.showToast(`Куплено: ${w.name} ($${cost})`, 'gold');
    renderBuyMenu();
    updateMatchHudValues();
  }

  function buyMatchGear(gearId) {
    if (!canUseBuyMenu()) { closeBuyMenu(); return; }
    const gearMap = {
      armor:   { cost: 650, label: 'Бронежилет + Шлем (100)' },
      he:      { cost: 300, label: 'Хаешка (HE)' },
      flash:   { cost: 200, label: 'Флешка (Flash)' },
      smoke:   { cost: 300, label: 'Дымовая (Smoke)' },
      molotov: { cost: 400, label: 'Молик (Molotov)' }
    };
    const item = gearMap[gearId];
    if (!item) return;
    if (gearId === 'armor' && pl.armor >= 100) {
      if (hostApi) hostApi.showToast('Броня уже 100%!', 'blue');
      return;
    }
    if (pl.matchMoney < item.cost) {
      if (hostApi) hostApi.showToast(`Нужно $${item.cost}!`, 'violet');
      return;
    }
    pl.matchMoney -= item.cost;
    if (gearId === 'armor') {
      pl.armor = 100;
    } else {
      pl.matchGrenades[gearId] = (pl.matchGrenades[gearId] || 0) + 1;
      pl.activeGrenade = gearId;
    }
    window.GameAudio.playCoin();
    if (hostApi) hostApi.showToast(`Куплено: ${item.label}`, 'gold');
    renderBuyMenu();
    updateMatchHudValues();
  }

  function renderBuyMenu() {
    const body = $('asBuyMenuBody');
    if (!body) return;
    const moneyEl = $('asBuyMoneyVal');
    const timerEl = $('asBuyTimerVal');
    if (moneyEl) moneyEl.textContent = `$${fmt(pl.matchMoney)}`;
    if (timerEl) {
      const mode = getAsState().selectedMode;
      if (mode === 'defuse') {
        timerEl.textContent = defuse.phase === 'buy'
          ? `Закуп: ${Math.ceil(defuse.buyTimer)}с`
          : `Окно: ${Math.max(0, Math.ceil(10 - defuse.liveElapsed))}с`;
      } else {
        timerEl.textContent = 'Свободный закуп';
      }
    }

    const cats = [
      { id: 'pistols', label: 'Пистолеты (7)' },
      { id: 'smg', label: 'ПП (3)' },
      { id: 'rifles', label: 'Винтовки (7)' },
      { id: 'snipers', label: 'Снайперки (2)' },
      { id: 'heavy', label: 'Тяжёлое / RPG (4)' },
      { id: 'gear', label: 'Броня и Гранаты' }
    ];

    let gridHtml = '';
    if (buyCategory === 'gear') {
      const gearItems = [
        { id: 'armor', name: 'Броня + Шлем', meta: `Сейчас: ${Math.ceil(pl.armor)}/100`, cost: 650, art: window.GameIcons.get('armorVest'), eq: pl.armor >= 100 },
        { id: 'he', name: 'Хаешка (HE)', meta: `В наличии: ${pl.matchGrenades.he || 0}`, cost: 300, art: Data.getGrenadeSvg('he', getGrenadeSkinFor('he')), eq: false },
        { id: 'flash', name: 'Флешка (Flash)', meta: `В наличии: ${pl.matchGrenades.flash || 0}`, cost: 200, art: Data.getGrenadeSvg('flash', getGrenadeSkinFor('flash')), eq: false },
        { id: 'smoke', name: 'Дымовая (Smoke)', meta: `В наличии: ${pl.matchGrenades.smoke || 0}`, cost: 300, art: Data.getGrenadeSvg('smoke', getGrenadeSkinFor('smoke')), eq: false },
        { id: 'molotov', name: 'Молик (Molotov)', meta: `В наличии: ${pl.matchGrenades.molotov || 0}`, cost: 400, art: Data.getGrenadeSvg('molotov', getGrenadeSkinFor('molotov')), eq: false }
      ];
      gridHtml = gearItems.map(g => {
        const can = pl.matchMoney >= g.cost && !g.eq;
        return `<button class="as-buy-card ${g.eq ? 'is-equipped' : ''}" data-buy-gear="${g.id}" ${can ? '' : 'disabled'}>
          <div class="as-buy-art">${g.art}</div>
          <div class="as-buy-name">${g.name}</div>
          <div class="as-buy-meta">${g.meta}</div>
          <div class="as-buy-price ${pl.matchMoney < g.cost ? 'is-too-exp' : ''}">${g.eq ? 'МАКС.' : '$' + g.cost}</div>
        </button>`;
      }).join('');
    } else {
      const list = Data.WEAPONS.filter(w => w.category === buyCategory);
      gridHtml = list.map(w => {
        const skId = getWeaponSkinFor(w.id);
        const skName = Data.getResolvedWeaponPalette(w.id, skId).name;
        const eq = pl.primaryId === w.id || pl.secondaryId === w.id;
        const cost = w.matchCost || 0;
        const can = pl.matchMoney >= cost;
        return `<button class="as-buy-card ${eq ? 'is-equipped' : ''}" data-buy-wpn="${w.id}" ${can ? '' : 'disabled'}>
          <div class="as-buy-art">${Data.getWeaponSvg(w.id, skId)}</div>
          <div class="as-buy-name">${w.name}</div>
          <div class="as-buy-meta">Урон ${w.damage} • ${skName}</div>
          <div class="as-buy-price ${!can ? 'is-too-exp' : ''}">${eq ? 'В РУКАХ' : cost === 0 ? 'БЕСПЛАТНО' : '$' + fmt(cost)}</div>
        </button>`;
      }).join('');
    }

    body.innerHTML = `<div class="as-buy-layout">
      <div class="as-buy-cats">
        ${cats.map(c => `<button class="as-side-tab ${buyCategory === c.id ? 'active' : ''}" data-buy-cat="${c.id}">${c.label}</button>`).join('')}
        <button class="as-side-tab as-buy-market-btn" data-buy-market="1"><span class="svg-ic ic-xs">${window.GameIcons.get('shop')}</span><span>Рынок игроков</span></button>
      </div>
      <div class="as-buy-grid">${gridHtml}</div>
    </div>`;

    body.querySelectorAll('[data-buy-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.GameAudio.playClick();
        buyCategory = btn.dataset.buyCat;
        renderBuyMenu();
      });
    });
    body.querySelectorAll('[data-buy-wpn]').forEach(btn => {
      btn.addEventListener('click', () => buyMatchWeapon(btn.dataset.buyWpn));
    });
    body.querySelectorAll('[data-buy-gear]').forEach(btn => {
      btn.addEventListener('click', () => buyMatchGear(btn.dataset.buyGear));
    });
    const buyMktBtn = body.querySelector('[data-buy-market]');
    if (buyMktBtn) buyMktBtn.addEventListener('click', () => {
      window.GameAudio.playClick();
      closeBuyMenu();
      shopTab = 'market';
      openSubModal('shop');
    });
  }

  /* ==================== BOMB DEFUSAL HELPERS ==================== */
  function getPlayerBombSite() {
    if (!curMap || !curMap.sites) return null;
    const sA = curMap.sites.A, sB = curMap.sites.B;
    if (Math.hypot(pl.x - sA.x, pl.z - sA.z) <= sA.radius) return 'A';
    if (Math.hypot(pl.x - sB.x, pl.z - sB.z) <= sB.radius) return 'B';
    return null;
  }

  function finishDefuseRound(winnerTeam, reasonText) {
    if (defuse.phase === 'post' || matchEnded) return;
    defuse.phase = 'post';
    defuse.postTimer = 3.2;
    defuse.roundWinner = winnerTeam;
    defuse.roundReason = reasonText;
    defuse.playerAction = null;
    defuse.plantProgress = 0;
    defuse.defuseProgress = 0;
    if (buyMenuOpen) closeBuyMenu();

    if (winnerTeam === 'blue') blueScore += 1;
    else redScore += 1;

    const playerWonRound = winnerTeam === pl.team;
    pl.matchMoney = Math.min(16000, pl.matchMoney + (playerWonRound ? 3250 : 1900));
    window.GameAudio.playHatch(playerWonRound);

    const winTeamRu = winnerTeam === 'blue' ? 'СПЕЦНАЗ (CT)' : 'ТЕРРОРИСТЫ (T)';
    if (hostApi) hostApi.showToast(`${winTeamRu} выиграли раунд! ${reasonText}`, playerWonRound ? 'gold' : 'violet');

    const modeDef = Data.getModeById('defuse');
    if (blueScore >= modeDef.targetWins || redScore >= modeDef.targetWins) {
      finishMatch();
      return;
    }
    updateMatchHudValues();
  }

  function checkDefuseRoundElimination() {
    if (getAsState().selectedMode !== 'defuse' || defuse.phase !== 'live' || matchEnded) return;
    let aliveCT = (pl.team === 'blue' && pl.alive) ? 1 : 0;
    let aliveT = (pl.team === 'red' && pl.alive) ? 1 : 0;
    for (let i = 0; i < bots.length; i++) {
      if (!bots[i].alive) continue;
      if (bots[i].team === 'blue') aliveCT++;
      else aliveT++;
    }
    if (aliveCT === 0) {
      finishDefuseRound('red', 'Весь спецназ уничтожен');
    } else if (aliveT === 0 && defuse.bombState !== 'planted') {
      finishDefuseRound('blue', 'Все террористы уничтожены');
    }
  }

  function togglePlayerBombAction() {
    if (getAsState().selectedMode !== 'defuse' || defuse.phase !== 'live' || !pl.alive) return;
    if (defuse.playerAction) {
      defuse.playerAction = null;
      defuse.plantProgress = 0;
      defuse.defuseProgress = 0;
      updateMatchHudValues();
      return;
    }
    const site = getPlayerBombSite();
    if (pl.team === 'red' && defuse.bombState === 'carried' && defuse.carrierId === 'player' && site) {
      defuse.playerAction = 'plant';
      defuse.plantProgress = 0;
      pl.slot = 'bomb';
      window.GameAudio.playClick();
    } else if (pl.team === 'blue' && defuse.bombState === 'planted' && Math.hypot(pl.x - defuse.bombX, pl.z - defuse.bombZ) <= 3.8) {
      defuse.playerAction = 'defuse';
      defuse.defuseProgress = 0;
      window.GameAudio.playClick();
    }
    updateMatchHudValues();
  }

  function skipDefuseRoundSpectate() {
    if (getAsState().selectedMode !== 'defuse' || defuse.phase !== 'live' || pl.alive) return;
    let aliveCT = 0, aliveT = 0;
    bots.forEach(b => { if (b.alive) { if (b.team === 'blue') aliveCT++; else aliveT++; } });
    let winner = 'blue';
    let reason = 'Раунд завершён';
    if (defuse.bombState === 'planted') {
      winner = (aliveCT > aliveT + 1) ? 'blue' : 'red';
      reason = winner === 'blue' ? 'Боты обезвредили C4' : 'Бомба C4 взорвалась';
    } else {
      winner = (aliveT > aliveCT) ? 'red' : 'blue';
      reason = winner === 'blue' ? 'Спецназ удержал точки' : 'Террористы захватили точку';
    }
    finishDefuseRound(winner, reason);
  }

  function getPlayerEyePos() {
    return [pl.x, pl.y + (pl.crouch ? 1.24 : 1.68), pl.z];
  }

  function getForwardVec(yaw, pitch) {
    const cp = Math.cos(pitch);
    return [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
  }

  function getPlayerNick() {
    const st = hostApi ? hostApi.getState() : null;
    return (st && st.nickname) ? st.nickname : 'Игрок';
  }

  function rewardKill(headshot) {
    const as = getAsState();
    const mode = as.selectedMode;
    const mult = as.vip ? 2 : 1;
    const coinGain = (headshot ? 150 : 100) * mult;
    as.coins = Math.floor((as.coins || 0) + coinGain);
    as.kills = (as.kills || 0) + 1;
    matchKills += 1;
    killStreak += 1;
    killStreakTimer = 5.5;
    if (headshot) as.gems = Math.floor((as.gems || 0) + 1);

    // In-match cash reward for Buy Menu!
    if (mode === 'defuse') {
      pl.matchMoney = Math.min(16000, pl.matchMoney + 300);
    } else if (mode === 'tdm' || mode === 'ffa') {
      pl.matchMoney = Math.min(16000, pl.matchMoney + (headshot ? 700 : 500));
    }

    const banner = $('asStreakBanner');
    if (banner) {
      let txt = headshot ? `В ГОЛОВУ! +${coinGain}` : `УБИЙСТВО! +${coinGain}`;
      if (killStreak === 2) txt = `ДВОЙНОЕ УБИЙСТВО! +${coinGain}`;
      else if (killStreak === 3) txt = `ТРОЙНОЕ УБИЙСТВО! +${coinGain}`;
      else if (killStreak >= 4) txt = `ДОМИНАЦИЯ x${killStreak}! +${coinGain}`;
      banner.textContent = txt;
      banner.classList.remove('hidden');
      banner.classList.toggle('is-hs', !!headshot);
    }

    // Arms Race instant weapon upgrade!
    if (mode === 'arms_race') {
      armsRaceTier += 1;
      blueScore = armsRaceTier;
      if (armsRaceTier >= Data.ARMS_RACE_LADDER.length) {
        if (hostApi) hostApi.scheduleSave();
        finishMatch();
        return;
      }
      window.GameAudio.playHatch(true);
      applyArmsRaceWeapon(true);
    }

    if (hostApi) hostApi.scheduleSave();
  }

  function damageBot(bot, dmg, attackerName, attackerTeam, weaponName, headshot, attackerBot) {
    if (!bot.alive) return;
    bot.hp -= dmg;
    bot.hitFlash = 0.14;
    if (bot.hp <= 0) {
      bot.alive = false;
      const mode = getAsState().selectedMode;
      bot.respawnTimer = mode === 'defuse' ? 9999 : 3.2;
      spawnSparkParticles(bot.x, bot.y + 1.3, bot.z, bot.team === 'red' ? '#EF4444' : '#38BDF8', 14, 6.2);

      // If this bot carried the C4, drop it on the ground!
      if (mode === 'defuse' && defuse.bombState === 'carried' && defuse.carrierId === bot.id) {
        defuse.bombState = 'dropped';
        defuse.carrierId = null;
        defuse.bombX = bot.x;
        defuse.bombZ = bot.z;
        defuse.botActorId = null;
        defuse.botActionProgress = 0;
        if (hostApi) hostApi.showToast('Террорист уронил бомбу C4!', 'gold');
      }

      if (mode === 'tdm' || mode === 'ffa') {
        if (attackerTeam === 'blue') blueScore += 1;
        else redScore += 1;
      } else if (mode === 'arms_race' && attackerBot) {
        attackerBot.raceTier = Math.min(Data.ARMS_RACE_LADDER.length, (attackerBot.raceTier || 0) + 1);
        if (attackerBot.raceTier > redScore) redScore = attackerBot.raceTier;
        const nextW = Data.ARMS_RACE_LADDER[Math.min(attackerBot.raceTier, Data.ARMS_RACE_LADDER.length - 1)];
        attackerBot.weaponName = nextW === 'knife' ? 'Нож' : Data.getWeaponById(nextW).name;
      }

      pushKillFeed(attackerName, attackerTeam, weaponName, bot.name, bot.team, headshot);
      if (attackerName === getPlayerNick()) rewardKill(headshot);
      if (mode === 'defuse') checkDefuseRoundElimination();
      else checkMatchEndCondition();
      updateMatchHudValues();
    }
  }

  function damagePlayer(dmg, attackerName, attackerTeam, weaponName, attackerBot) {
    if (!pl.alive || pl.spawnProtect > 0 || matchEnded) return;
    const mode = getAsState().selectedMode;
    if (mode === 'defuse' && defuse.phase !== 'live') return;
    let rem = dmg;
    if (pl.armor > 0) {
      const absorb = Math.min(pl.armor, Math.round(dmg * 0.52));
      pl.armor = Math.max(0, pl.armor - absorb);
      rem = Math.max(1, dmg - absorb);
    }
    pl.hp = Math.max(0, pl.hp - rem);
    pl.hitFlash = 0.34;
    if (pl.hp <= 0) {
      pl.alive = false;
      pl.ads = false;
      if (buyMenuOpen) closeBuyMenu();
      defuse.playerAction = null;
      defuse.plantProgress = 0;
      defuse.defuseProgress = 0;
      pl.respawnTimer = mode === 'defuse' ? 9999 : 3.0;
      killStreak = 0;
      matchDeaths += 1;
      const as = getAsState();
      as.deaths = (as.deaths || 0) + 1;

      // Drop C4 if player carried it
      if (mode === 'defuse' && defuse.bombState === 'carried' && defuse.carrierId === 'player') {
        defuse.bombState = 'dropped';
        defuse.carrierId = null;
        defuse.bombX = pl.x;
        defuse.bombZ = pl.z;
        pl.hasBomb = false;
        if (hostApi) hostApi.showToast('Вы уронили бомбу C4!', 'violet');
      }

      if (mode === 'tdm' || mode === 'ffa') {
        redScore += 1;
      } else if (mode === 'arms_race' && attackerBot) {
        attackerBot.raceTier = Math.min(Data.ARMS_RACE_LADDER.length, (attackerBot.raceTier || 0) + 1);
        if (attackerBot.raceTier > redScore) redScore = attackerBot.raceTier;
      }
      pushKillFeed(attackerName, attackerTeam, weaponName, getPlayerNick(), pl.team, false);
      if (mode === 'defuse') checkDefuseRoundElimination();
      else checkMatchEndCondition();
    }
    updateMatchHudValues();
  }

  function triggerExplosionAoE(x, y, z, radius, maxDmg, weaponLabel, hitColor) {
    window.GameAudio.playExplosion();
    spawnSparkParticles(x, y + 0.5, z, hitColor || '#F97316', 26, 10.5);
    spawnSparkParticles(x, y + 0.8, z, '#FEF08A', 16, 7.5);
    let anyHit = false;
    for (let j = 0; j < bots.length; j++) {
      const b = bots[j];
      if (!b.alive) continue;
      if (isFriendlyBot(b)) continue;
      const dist = Math.hypot(b.x - x, b.z - z);
      if (dist < radius) {
        const dmg = Math.round(maxDmg * (1 - dist / (radius + 0.8)));
        damageBot(b, Math.max(18, dmg), getPlayerNick(), pl.team, weaponLabel, false);
        anyHit = true;
      }
    }
    if (anyHit) {
      pl.hitmarkerTimer = 0.25;
      pl.hitmarkerHead = false;
      window.GameAudio.playHitmarker(false);
    }
  }

  function detonateGrenade(g) {
    const gDef = Data.getGrenadeById(g.type);
    if (g.type === 'he' || g.launcher) {
      triggerExplosionAoE(g.x, g.y, g.z, g.splashRadius || gDef.radius, g.maxDmg || gDef.damage, g.weaponName || gDef.name, '#F97316');
      return;
    }
    if (g.type === 'flash') {
      window.GameAudio.playFlashbang();
      spawnSparkParticles(g.x, g.y + 0.5, g.z, '#FFFFFF', 24, 9.0);
      spawnSparkParticles(g.x, g.y + 0.5, g.z, '#38BDF8', 16, 7.0);
      let blinded = 0;
      for (let i = 0; i < bots.length; i++) {
        const b = bots[i];
        if (!b.alive) continue;
        if (isFriendlyBot(b)) continue;
        const dist = Math.hypot(b.x - g.x, b.z - g.z);
        if (dist < gDef.radius) {
          b.blindTimer = gDef.blindSec;
          blinded++;
        }
      }
      if (blinded > 0) {
        pl.hitmarkerTimer = 0.28;
        pl.hitmarkerHead = false;
        if (hostApi) hostApi.showToast(`Флешка ослепила врагов: ${blinded}!`, 'blue');
      }
      const eye = getPlayerEyePos();
      const dx = g.x - eye[0], dz = g.z - eye[2];
      const distP = Math.hypot(dx, dz);
      if (distP < 12) {
        const fwd = getForwardVec(pl.yaw, pl.pitch);
        const dot = (dx * fwd[0] + dz * fwd[2]) / Math.max(0.1, distP);
        if (dot > 0.55) pl.blindFlash = Math.min(0.75, (1 - distP / 13) * 0.85);
      }
      return;
    }
    if (g.type === 'smoke') {
      window.GameAudio.playSmoke();
      spawnSparkParticles(g.x, g.y + 0.8, g.z, '#E2E8F0', 22, 5.5);
      smokeZones.push({ x: g.x, y: 0, z: g.z, radius: gDef.radius, ttl: gDef.durationSec });
      if (smokeZones.length > 4) smokeZones.shift();
      return;
    }
    if (g.type === 'molotov') {
      window.GameAudio.playMolotov();
      spawnSparkParticles(g.x, g.y + 0.4, g.z, '#F97316', 24, 7.5);
      spawnSparkParticles(g.x, g.y + 0.6, g.z, '#FEF08A', 14, 5.5);
      fireZones.push({ x: g.x, y: 0, z: g.z, radius: gDef.radius, ttl: gDef.durationSec, tickCd: 0.1 });
      if (fireZones.length > 4) fireZones.shift();
    }
  }

  function throwActiveGrenade() {
    if (!pl.alive || matchPaused || matchEnded || pl.fireCooldown > 0) return;
    if (getAsState().selectedMode === 'defuse' && defuse.phase !== 'live') return;
    const order = ['he', 'flash', 'smoke', 'molotov'];
    let gType = pl.activeGrenade || 'he';
    if ((pl.matchGrenades[gType] || 0) <= 0) {
      const avail = order.find(id => (pl.matchGrenades[id] || 0) > 0);
      if (!avail) {
        if (hostApi) hostApi.showToast('Нет гранат — купи в меню ЗАКУП!', 'violet');
        fireHold.active = false;
        switchSlot(pl.primaryId ? 'primary' : 'secondary');
        return;
      }
      gType = avail;
      pl.activeGrenade = avail;
    }
    pl.matchGrenades[gType] -= 1;
    pl.fireCooldown = 0.65;
    pl.grenadeThrowAnim = 0.44;
    fireHold.active = false;

    const gDef = Data.getGrenadeById(gType);
    const eye = getPlayerEyePos();
    const fwd = getForwardVec(pl.yaw, pl.pitch + 0.16);
    grenades3d.push({
      type: gType,
      x: eye[0] + fwd[0] * 0.6,
      y: eye[1] - 0.08,
      z: eye[2] + fwd[2] * 0.6,
      vx: fwd[0] * (gType === 'molotov' ? 20 : 18.5),
      vy: fwd[1] * 18.5 + 3.8,
      vz: fwd[2] * (gType === 'molotov' ? 20 : 18.5),
      fuse: gDef.fuse,
      weaponName: gDef.name
    });
    window.GameAudio.playMount();
    if ((pl.matchGrenades[gType] || 0) <= 0) {
      const nextAvail = order.find(id => (pl.matchGrenades[id] || 0) > 0);
      if (nextAvail) pl.activeGrenade = nextAvail;
    }
    updateMatchHudValues();
  }

  function firePlayerWeapon() {
    if (!pl.alive || pl.reloading || pl.fireCooldown > 0 || matchPaused || matchEnded || buyMenuOpen) return;
    const as = getAsState();
    if (as.selectedMode === 'defuse' && defuse.phase !== 'live') return;

    // Slot 5: Plant C4 when on Site A or B!
    if (pl.slot === 'bomb') {
      fireHold.active = false;
      const site = getPlayerBombSite();
      if (site && defuse.bombState === 'carried' && defuse.carrierId === 'player') {
        if (!defuse.playerAction) togglePlayerBombAction();
      } else if (hostApi) {
        hostApi.showToast('Дойди до точки A или B, чтобы заложить C4!', 'gold');
      }
      return;
    }

    // Slot 4: Throw currently held CS2 grenade via Fire button!
    if (pl.slot === 'grenade') {
      throwActiveGrenade();
      return;
    }

    // Slot 3: Melee Knife Attack
    if (pl.slot === 'knife') {
      const knf = Data.getKnifeById(as.equippedKnife);
      pl.fireCooldown = knf.speed || 0.42;
      pl.knifeSwing = pl.knifeSwingTotal = knf.speed || 0.42;
      knifeCombo = (knifeCombo + 1) % 3;
      knifeComboT = 1.0;
      pl.inspectTimer = 0;
      window.GameAudio.playGunshot('knife');
      const eye = getPlayerEyePos();
      const fwd = getForwardVec(pl.yaw, pl.pitch);
      for (let i = 0; i < bots.length; i++) {
        const b = bots[i];
        if (!b.alive) continue;
        if (isFriendlyBot(b)) continue;
        const dx = b.x - eye[0], dy = (b.y + 1.3) - eye[1], dz = b.z - eye[2];
        const dist = Math.hypot(dx, dy, dz);
        if (dist < (knf.range || 3.4)) {
          const dot = (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / Math.max(0.01, dist);
          if (dot > 0.52) {
            pl.hitmarkerTimer = 0.24;
            pl.hitmarkerHead = true;
            window.GameAudio.playHitmarker(true);
            damageBot(b, knf.damage, getPlayerNick(), pl.team, knf.name, false);
            break;
          }
        }
      }
      return;
    }

    const wId = getActiveWeaponId();
    const wDef = Data.getWeaponById(wId);
    if (pl.ammo[pl.slot] <= 0) {
      startReload();
      return;
    }

    pl.ammo[pl.slot] -= 1;
    pl.fireCooldown = 60 / wDef.rpm;
    pl.inspectTimer = 0;
    pl.recoilKick = Math.min(0.18, pl.recoilKick + (wDef.type === 'sniper' || wDef.type === 'launcher' ? 0.15 : wDef.type === 'shotgun' ? 0.12 : 0.055));
    pl.recoilPitch = Math.min(0.16, pl.recoilPitch + wDef.recoil * (pl.ads ? 0.55 : 1.0));
    pl.muzzleTimer = 0.065;
    window.GameAudio.playGunshot(wDef.sound);

    const eye = getPlayerEyePos();

    if (wDef.type === 'launcher') {
      const fwd = getForwardVec(pl.yaw, pl.pitch + (wDef.projectile === 'gl' ? 0.11 : 0));
      if (wDef.projectile === 'rocket') {
        rockets3d.push({
          x: eye[0] + fwd[0] * 0.9, y: eye[1] - 0.12 + fwd[1] * 0.9, z: eye[2] + fwd[2] * 0.9,
          vx: fwd[0] * 34, vy: fwd[1] * 34, vz: fwd[2] * 34,
          life: 3.2, splash: wDef.splashRadius || 7.5, dmg: wDef.damage, weaponName: wDef.name
        });
      } else {
        grenades3d.push({
          type: 'he', launcher: true,
          x: eye[0] + fwd[0] * 0.8, y: eye[1] - 0.1 + fwd[1] * 0.8, z: eye[2] + fwd[2] * 0.8,
          vx: fwd[0] * 26, vy: fwd[1] * 26 + 2.6, vz: fwd[2] * 26,
          fuse: 1.15, splashRadius: wDef.splashRadius || 6.4, maxDmg: wDef.damage, weaponName: wDef.name
        });
      }
      if (pl.ammo[pl.slot] <= 0 && pl.reserve[pl.slot] > 0) startReload();
      updateMatchHudValues();
      return;
    }

    const pellets = wDef.pellets || 1;
    const spreadBase = pl.ads ? wDef.adsSpread : wDef.spread * (pl.crouch ? 0.65 : 1.0);
    const maxRange = wDef.range * 1.15;
    const sk = Data.getResolvedWeaponPalette(wId, getWeaponSkinFor(wId));
    const rightX = Math.cos(pl.yaw), rightZ = -Math.sin(pl.yaw);
    let hitAny = false;
    let hitAnyHead = false;

    for (let p = 0; p < pellets; p++) {
      const sx = (Math.random() - 0.5) * spreadBase * 2;
      const sy = (Math.random() - 0.5) * spreadBase * 2;
      const fwd = getForwardVec(pl.yaw + sx, pl.pitch + sy);
      const wallDist = raycastWorld(eye[0], eye[1], eye[2], fwd[0], fwd[1], fwd[2], maxRange);

      let hitBot = null;
      let hitDist = wallDist;
      let hitHead = false;

      for (let i = 0; i < bots.length; i++) {
        const b = bots[i];
        if (!b.alive) continue;
        if (isFriendlyBot(b)) continue;

        const headBox = { minX: b.x - 0.36, maxX: b.x + 0.36, minY: b.y + 1.70, maxY: b.y + 2.26, minZ: b.z - 0.36, maxZ: b.z + 0.36 };
        const tH = rayIntersectsBox(eye[0], eye[1], eye[2], fwd[0], fwd[1], fwd[2], headBox, hitDist);
        if (tH > 0 && tH < hitDist) { hitDist = tH; hitBot = b; hitHead = true; continue; }

        const bodyBox = { minX: b.x - 0.48, maxX: b.x + 0.48, minY: b.y + 0.05, maxY: b.y + 1.74, minZ: b.z - 0.48, maxZ: b.z + 0.48 };
        const tB = rayIntersectsBox(eye[0], eye[1], eye[2], fwd[0], fwd[1], fwd[2], bodyBox, hitDist);
        if (tB > 0 && tB < hitDist) { hitDist = tB; hitBot = b; hitHead = false; }
      }

      const endX = eye[0] + fwd[0] * hitDist;
      const endY = eye[1] + fwd[1] * hitDist;
      const endZ = eye[2] + fwd[2] * hitDist;
      if (p < 3) {
        spawnTracer(
          eye[0] + rightX * 0.22 + fwd[0] * 0.65,
          eye[1] - 0.16 + fwd[1] * 0.65,
          eye[2] + rightZ * 0.22 + fwd[2] * 0.65,
          endX, endY, endZ,
          sk.neon ? sk.accent : '#FEF08A'
        );
      }
      if (hitBot) {
        hitAny = true;
        if (hitHead) hitAnyHead = true;
        const dmg = Math.round(wDef.damage * (hitHead ? 2.0 : 1.0));
        damageBot(hitBot, dmg, getPlayerNick(), pl.team, wDef.name, hitHead);
      } else if (wallDist < maxRange && p < 3) {
        spawnSparkParticles(endX, endY, endZ, '#FEF3C7', 4, 3.4);
      }
    }

    if (hitAny) {
      pl.hitmarkerTimer = 0.22;
      pl.hitmarkerHead = hitAnyHead;
      window.GameAudio.playHitmarker(hitAnyHead);
    }

    if (pl.ammo[pl.slot] <= 0 && pl.reserve[pl.slot] > 0) startReload();
    updateMatchHudValues();
  }

  function checkMatchEndCondition() {
    if (matchEnded) return;
    const as = getAsState();
    const modeDef = Data.getModeById(as.selectedMode);
    if (as.selectedMode === 'defuse') {
      if (blueScore >= modeDef.targetWins || redScore >= modeDef.targetWins) finishMatch();
      return;
    }
    if (as.selectedMode === 'arms_race') {
      if (armsRaceTier >= Data.ARMS_RACE_LADDER.length || redScore >= Data.ARMS_RACE_LADDER.length || matchTimeLeft <= 0) {
        finishMatch();
      }
      return;
    }
    if (blueScore >= modeDef.targetKills || redScore >= modeDef.targetKills || matchTimeLeft <= 0) {
      finishMatch();
    }
  }

  function finishMatch() {
    matchEnded = true;
    if (buyMenuOpen) closeBuyMenu();
    fireHold.active = false;
    pl.ads = false;
    const as = getAsState();
    const won = as.selectedMode === 'defuse'
      ? (pl.team === 'blue' ? blueScore >= redScore : redScore >= blueScore)
      : (blueScore >= redScore);
    const mult = as.vip ? 2 : 1;
    const rewardCoins = (won ? 1100 : 450) * mult + matchKills * 55;
    const rewardGems = won ? 15 : 5;
    as.coins = Math.floor((as.coins || 0) + rewardCoins);
    as.gems = Math.floor((as.gems || 0) + rewardGems);
    if (won) as.wins = (as.wins || 0) + 1;
    if (hostApi) { hostApi.saveNow(); hostApi.refreshAll(); }
    window.GameAudio.playHatch(won);
    openSubModal('matchEnd', { won, rewardCoins, rewardGems, modeId: as.selectedMode });
  }

  /* ==================== AI BOT SIMULATION ==================== */
  function updateBots(dt) {
    const as = getAsState();
    const isFfa = as.selectedMode === 'ffa';
    const wps = curMap.waypoints;

    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      if (!b.alive) {
        b.respawnTimer -= dt;
        if (b.respawnTimer <= 0) {
          const sp = pickSpawn(b.team);
          b.x = sp.x; b.y = 0; b.z = sp.z;
          b.hp = 100; b.alive = true; b.blindTimer = 0;
          b.wpIdx = Math.floor(Math.random() * wps.length);
        }
        continue;
      }
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
      if (b.muzzleTimer > 0) b.muzzleTimer = Math.max(0, b.muzzleTimer - dt);
      if (b.fireCd > 0) b.fireCd -= dt;
      if (b.blindTimer > 0) {
        b.blindTimer = Math.max(0, b.blindTimer - dt);
        b.yaw += dt * 4.5; // Disoriented spinning while flashbanged!
        b.walkCycle += dt * 4.0;
        continue;
      }

      let target = null;
      let bestDist = 36;
      if (pl.alive && (isFfa || b.team !== 'blue')) {
        const d = Math.hypot(pl.x - b.x, pl.z - b.z);
        if (d < bestDist && hasLineOfSight(b.x, 1.55, b.z, pl.x, pl.y + 1.4, pl.z)) {
          bestDist = d;
          target = { isPlayer: true, x: pl.x, y: pl.y, z: pl.z };
        }
      }
      for (let j = 0; j < bots.length; j++) {
        if (i === j) continue;
        const o = bots[j];
        if (!o.alive) continue;
        if (!isFfa && o.team === b.team) continue;
        const d = Math.hypot(o.x - b.x, o.z - b.z);
        if (d < bestDist && hasLineOfSight(b.x, 1.55, b.z, o.x, 1.5, o.z)) {
          bestDist = d;
          target = { isPlayer: false, bot: o, x: o.x, y: o.y, z: o.z };
        }
      }

      if (target) {
        const tx = target.x - b.x, tz = target.z - b.z;
        b.yaw = Math.atan2(tx, tz);
        b.strafeTimer -= dt;
        if (b.strafeTimer <= 0) { b.strafeDir = -b.strafeDir; b.strafeTimer = 1.0 + Math.random() * 1.4; }
        const perpX = Math.cos(b.yaw) * b.strafeDir;
        const perpZ = -Math.sin(b.yaw) * b.strafeDir;
        moveWithCollisions(b, perpX * 4.4 * dt, perpZ * 4.4 * dt, 0.55, 0);
        b.walkCycle += dt * 7.5;

        if (b.fireCd <= 0) {
          b.fireCd = 0.52 + Math.random() * 0.48;
          b.muzzleTimer = 0.08;
          spawnTracer(b.x, 1.42, b.z, target.x, target.y + 1.35, target.z, b.team === 'red' ? '#FB7185' : '#38BDF8');
          const hitChance = Math.max(0.18, 0.58 - bestDist * 0.011);
          if (Math.random() < hitChance) {
            const dmg = 11 + Math.floor(Math.random() * 11);
            if (target.isPlayer) damagePlayer(dmg, b.name, b.team, b.weaponName);
            else damageBot(target.bot, dmg + 4, b.name, b.team, b.weaponName, Math.random() < 0.18);
          }
        }
      } else {
        const wp = wps[b.wpIdx % wps.length];
        const dx = wp.x - b.x, dz = wp.z - b.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.2) {
          b.wpIdx = Math.floor(Math.random() * wps.length);
        } else {
          const ox = b.x, oz = b.z;
          b.yaw = Math.atan2(dx, dz);
          moveWithCollisions(b, (dx / d) * 6.2 * dt, (dz / d) * 6.2 * dt, 0.55, 0);
          b.walkCycle += dt * 9.0;
          if (Math.hypot(b.x - ox, b.z - oz) < 0.02) b.wpIdx = (b.wpIdx + 1) % wps.length;
        }
      }
    }
  }

  /* ==================== MAIN UPDATE & 3D RENDER LOOP ==================== */
  function checkAutoFireTarget() {
    const as = getAsState();
    if (!as.settings || !as.settings.autoFire || !pl.alive || pl.slot === 'knife' || pl.slot === 'grenade') return false;
    const eye = getPlayerEyePos();
    const fwd = getForwardVec(pl.yaw, pl.pitch);
    const wallDist = raycastWorld(eye[0], eye[1], eye[2], fwd[0], fwd[1], fwd[2], 65);
    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      if (!b.alive) continue;
      if (as.selectedMode === 'tdm' && b.team === 'blue') continue;
      const box = { minX: b.x - 0.52, maxX: b.x + 0.52, minY: b.y + 0.1, maxY: b.y + 2.2, minZ: b.z - 0.52, maxZ: b.z + 0.52 };
      const t = rayIntersectsBox(eye[0], eye[1], eye[2], fwd[0], fwd[1], fwd[2], box, wallDist);
      if (t > 0 && t < wallDist) return true;
    }
    return false;
  }

  function updateMatch(dt, timeSec) {
    if (matchPaused || matchEnded) return;
    matchTimeLeft = Math.max(0, matchTimeLeft - dt);
    if (matchTimeLeft <= 0) { checkMatchEndCondition(); return; }

    if (pl.spawnProtect > 0) pl.spawnProtect = Math.max(0, pl.spawnProtect - dt);
    if (pl.fireCooldown > 0) pl.fireCooldown = Math.max(0, pl.fireCooldown - dt);
    if (pl.muzzleTimer > 0) pl.muzzleTimer = Math.max(0, pl.muzzleTimer - dt);
    if (pl.hitFlash > 0) pl.hitFlash = Math.max(0, pl.hitFlash - dt);
    if (pl.blindFlash > 0) pl.blindFlash = Math.max(0, pl.blindFlash - dt * 0.45);
    if (pl.hitmarkerTimer > 0) pl.hitmarkerTimer = Math.max(0, pl.hitmarkerTimer - dt);
    if (pl.knifeSwing > 0) pl.knifeSwing = Math.max(0, pl.knifeSwing - dt);
    if (knifeComboT > 0) { knifeComboT -= dt; if (knifeComboT <= 0) knifeCombo = 0; }
    if (pl.inspectTimer > 0) {
      pl.inspectTimer = Math.max(0, pl.inspectTimer - dt);
      // Щелчки-акценты в середине длинного осмотра ножей (Бабочка/Керамбит/Кунай)
      const iTot = pl.inspectTotal || 1.65;
      if (iTot >= 5 && pl.inspectTimer > 0) {
        const ph = 1 - pl.inspectTimer / iTot;
        const mi = (ph >= 0.30 ? 1 : 0) + (ph >= 0.55 ? 1 : 0) + (ph >= 0.80 ? 1 : 0);
        if (mi > (pl.inspectSfxPhase || 0)) {
          pl.inspectSfxPhase = mi;
          window.GameAudio.playKnifeTrick();
        }
      }
    }
    // Weapon sway lag from look velocity + smooth ADS blend
    {
      const dYaw = ((pl.yaw - pl.lastYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      const dPitch = pl.pitch - pl.lastPitch;
      const invDt = dt > 0 ? 1 / dt : 0;
      const tSwX = Math.max(-0.055, Math.min(0.055, dYaw * invDt * 0.011));
      const tSwY = Math.max(-0.045, Math.min(0.045, -dPitch * invDt * 0.011));
      pl.swayX += (tSwX - pl.swayX) * Math.min(1, dt * 13);
      pl.swayY += (tSwY - pl.swayY) * Math.min(1, dt * 13);
      pl.lastYaw = pl.yaw; pl.lastPitch = pl.pitch;
    }
    pl.adsBlend = (pl.adsBlend || 0) + ((pl.ads ? 1 : 0) - (pl.adsBlend || 0)) * Math.min(1, dt * 11);
    if (pl.equipAnim > 0) pl.equipAnim = Math.max(0, pl.equipAnim - dt);
    if (pl.grenadeThrowAnim > 0) pl.grenadeThrowAnim = Math.max(0, pl.grenadeThrowAnim - dt);
    if (pl.recoilKick > 0) pl.recoilKick = Math.max(0, pl.recoilKick - dt * 0.55);
    if (pl.recoilPitch > 0) pl.recoilPitch = Math.max(0, pl.recoilPitch - dt * 0.28);

    if (killStreakTimer > 0) {
      killStreakTimer -= dt;
      if (killStreakTimer <= 0) {
        killStreak = 0;
        const b = $('asStreakBanner');
        if (b) b.classList.add('hidden');
      }
    }

    let kfChanged = false;
    for (let i = killFeed.length - 1; i >= 0; i--) {
      killFeed[i].ttl -= dt;
      if (killFeed[i].ttl <= 0) { killFeed.splice(i, 1); kfChanged = true; }
    }
    if (kfChanged) renderKillFeed();

    if (!pl.alive) {
      pl.respawnTimer -= dt;
      const respEl = $('asRespawnOverlay');
      if (respEl) {
        respEl.classList.remove('hidden');
        const cdEl = $('asRespawnCountdown');
        if (cdEl) cdEl.textContent = Math.max(1, Math.ceil(pl.respawnTimer));
      }
      if (pl.respawnTimer <= 0) {
        if (respEl) respEl.classList.add('hidden');
        resetPlayerForSpawn();
      }
    } else {
      const respEl = $('asRespawnOverlay');
      if (respEl && !respEl.classList.contains('hidden')) respEl.classList.add('hidden');

      if (pl.reloading) {
        pl.reloadTimer -= dt;
        if (pl.reloadTimer <= 0) {
          const wDef = Data.getWeaponById(getActiveWeaponId());
          const need = wDef.magSize - pl.ammo[pl.slot];
          const take = Math.min(need, pl.reserve[pl.slot]);
          pl.ammo[pl.slot] += take;
          pl.reserve[pl.slot] -= take;
          pl.reloading = false;
          updateMatchHudValues();
        }
      }

      let inX = joy.active ? joy.dx : 0;
      let inY = joy.active ? joy.dy : 0;
      if (keys['KeyW'] || keys['ArrowUp']) inY -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) inY += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) inX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) inX += 1;
      const mag = Math.hypot(inX, inY);
      if (mag > 1) { inX /= mag; inY /= mag; }

      const speed = (pl.crouch ? 5.2 : pl.ads ? 6.2 : 9.4) * (pl.slot === 'knife' ? 1.18 : pl.slot === 'grenade' ? 1.08 : 1.0);
      const fwdX = -Math.sin(pl.yaw), fwdZ = -Math.cos(pl.yaw);
      const rgtX = Math.cos(pl.yaw), rgtZ = -Math.sin(pl.yaw);
      const mx = (fwdX * (-inY) + rgtX * inX) * speed * dt;
      const mz = (fwdZ * (-inY) + rgtZ * inX) * speed * dt;
      if (mag > 0.06) {
        moveWithCollisions(pl, mx, mz, 0.56, pl.y);
        if (pl.onGround) pl.bobCycle += dt * (pl.crouch ? 6.5 : 10.5) * mag;
      }

      pl.vy -= 23.0 * dt;
      pl.y += pl.vy * dt;
      const floorH = getFloorHeightAt(pl.x, pl.z, pl.y, 0.52);
      if (pl.y <= floorH) { pl.y = floorH; pl.vy = 0; pl.onGround = true; }
      else pl.onGround = false;

      const wDef = Data.getWeaponById(getActiveWeaponId());
      const targetFov = (pl.ads && pl.slot !== 'knife' && pl.slot !== 'grenade') ? wDef.adsFov : 64;
      pl.fov += (targetFov - pl.fov) * Math.min(1, dt * 14);

      if ((fireHold.active && pl.slot !== 'grenade') || checkAutoFireTarget()) {
        firePlayerWeapon();
      }
    }

    // Update RPG-7 Flying Rockets
    for (let i = rockets3d.length - 1; i >= 0; i--) {
      const r = rockets3d[i];
      r.life -= dt;
      const stepDist = Math.hypot(r.vx, r.vy, r.vz) * dt;
      const nx = r.x + r.vx * dt, ny = r.y + r.vy * dt, nz = r.z + r.vz * dt;
      const hitWall = raycastWorld(r.x, r.y, r.z, r.vx / 34, r.vy / 34, r.vz / 34, stepDist + 0.35) < stepDist + 0.3;
      let hitBot = false;
      for (let j = 0; j < bots.length; j++) {
        const b = bots[j];
        if (!b.alive) continue;
        if (Math.hypot(b.x - nx, b.z - nz) < 1.1 && ny > b.y && ny < b.y + 2.3) { hitBot = true; break; }
      }
      r.x = nx; r.y = ny; r.z = nz;
      if (Math.random() < 0.75) spawnSparkParticles(r.x, r.y, r.z, '#CBD5E1', 1, 1.4);
      if (hitWall || hitBot || r.y <= 0.15 || r.life <= 0) {
        triggerExplosionAoE(r.x, Math.max(0.2, r.y), r.z, r.splash, r.dmg, r.weaponName, '#F97316');
        rockets3d.splice(i, 1);
      }
    }

    // Update Thrown 3D Grenades (HE, Flash, Smoke, Molotov, GL Shell)
    for (let i = grenades3d.length - 1; i >= 0; i--) {
      const g = grenades3d[i];
      g.fuse -= dt;
      g.vy -= 18 * dt;
      const nx = g.x + g.vx * dt;
      const nz = g.z + g.vz * dt;
      const ny = g.y + g.vy * dt;
      let hitFloor = false;
      if (ny <= 0.18) {
        g.y = 0.18;
        hitFloor = true;
        if (g.type === 'molotov' || g.launcher) {
          detonateGrenade(g);
          grenades3d.splice(i, 1);
          continue;
        }
        g.vy = -g.vy * 0.42;
        g.vx *= 0.68;
        g.vz *= 0.68;
      } else {
        g.y = ny;
      }
      g.x = nx; g.z = nz;
      if (g.type === 'molotov' && Math.random() < 0.7) spawnSparkParticles(g.x, g.y + 0.25, g.z, '#FB923C', 1, 1.8);
      if (g.fuse <= 0 && !hitFloor) {
        detonateGrenade(g);
        grenades3d.splice(i, 1);
      } else if (g.fuse <= 0) {
        detonateGrenade(g);
        grenades3d.splice(i, 1);
      }
    }

    // Update Active Smoke Zones
    for (let i = smokeZones.length - 1; i >= 0; i--) {
      smokeZones[i].ttl -= dt;
      if (Math.random() < 0.25) {
        const sm = smokeZones[i];
        spawnSparkParticles(sm.x + (Math.random() - 0.5) * 3.2, 1.4 + Math.random() * 1.4, sm.z + (Math.random() - 0.5) * 3.2, '#E2E8F0', 1, 1.2);
      }
      if (smokeZones[i].ttl <= 0) smokeZones.splice(i, 1);
    }

    // Update Active Molotov Fire Zones (continuous burn DPS!)
    for (let i = fireZones.length - 1; i >= 0; i--) {
      const fz = fireZones[i];
      fz.ttl -= dt;
      fz.tickCd -= dt;
      if (Math.random() < 0.45) {
        spawnSparkParticles(fz.x + (Math.random() - 0.5) * 3.4, 0.4, fz.z + (Math.random() - 0.5) * 3.4, '#F97316', 1, 3.2);
      }
      if (fz.tickCd <= 0) {
        fz.tickCd = 0.45;
        for (let j = 0; j < bots.length; j++) {
          const b = bots[j];
          if (!b.alive) continue;
          if (getAsState().selectedMode === 'tdm' && b.team === 'blue') continue;
          if (Math.hypot(b.x - fz.x, b.z - fz.z) < fz.radius) {
            damageBot(b, 22, getPlayerNick(), 'blue', 'Молик', false);
            pl.hitmarkerTimer = 0.16;
            pl.hitmarkerHead = false;
          }
        }
      }
      if (fz.ttl <= 0) fireZones.splice(i, 1);
    }

    for (let i = tracers.length - 1; i >= 0; i--) {
      tracers[i].life -= dt;
      if (tracers[i].life <= 0) tracers.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vy -= 11 * dt;
    }

    updateBots(dt);
    updateDynamicCrosshairAndFeedback();
    drawRadarMinimap();
    updateMatchClock();
  }

  function renderLobby(renderer, dt, timeSec) {
    if (!lobbyDrag.active) lobbyYaw += dt * 0.16;
    const eye = [-0.55, 1.72, 3.85];
    const target = [-0.35, 1.38, 0.0];
    renderer.beginFrame(eye, target, timeSec, 48, 0.25);

    Mat4.identity(matTemp);
    renderer.drawMesh(lobbyStageMesh, matTemp);

    const rig = getLobbyHeroRig(renderer);
    const breath = Math.sin(timeSec * 2.2) * 0.025;
    Mat4.fromTRS(matTemp, 0.42, breath, 0.0, 0, lobbyYaw, 0, 1.05, 1.05, 1.05);
    renderer.drawMesh(rig.body, matTemp, rig.rainbow ? 2 : 0, rig.accent);
    Mat4.fromTRS(matLeg, 0.42, 0, 0.0, 0, lobbyYaw, 0, 1.05, 1.05, 1.05);
    renderer.drawMesh(rig.legL, matLeg);
    renderer.drawMesh(rig.legR, matLeg);

    renderer.endFrame();
  }

  function renderMatch(renderer, dt, timeSec) {
    const eye = getPlayerEyePos();
    const effPitch = Math.max(-1.25, Math.min(1.25, pl.pitch + pl.recoilPitch));
    const fwd = getForwardVec(pl.yaw, effPitch);
    const target = [eye[0] + fwd[0] * 10, eye[1] + fwd[1] * 10, eye[2] + fwd[2] * 10];

    renderer.beginFrame(eye, target, timeSec, pl.fov, 0.12);

    // 1. Tactical Arena
    Mat4.identity(matTemp);
    renderer.drawMesh(curMap.mesh, matTemp);

    // 2. Bots
    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      if (!b.alive) continue;
      const rig = b.team === 'blue' ? botRigBlue : botRigRed;
      Mat4.fromTRS(matTemp, b.x, b.y + 0.02, b.z, 0, 0, 0, 1.0, 1.0, 1.0);
      renderer.drawMesh(commonProps.shadow, matTemp);

      const swing = Math.sin(b.walkCycle) * 0.48;
      Mat4.fromTRS(matTemp, b.x, b.y, b.z, 0, b.yaw, 0, 1.0, 1.0, 1.0);
      renderer.drawMesh(rig.body, matTemp, b.hitFlash > 0 ? 1 : 0, '#FFFFFF');

      Mat4.fromTRS(matChild, 0, 0.85, 0, swing, 0, 0, 1, 1, 1);
      Mat4.multiply(matLeg, matTemp, matChild);
      Mat4.fromTRS(matChild, 0, -0.85, 0, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(matLeg, matLeg, matChild);
      renderer.drawMesh(rig.legL, matLeg);

      Mat4.fromTRS(matChild, 0, 0.85, 0, -swing, 0, 0, 1, 1, 1);
      Mat4.multiply(matLeg, matTemp, matChild);
      Mat4.fromTRS(matChild, 0, -0.85, 0, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(matLeg, matLeg, matChild);
      renderer.drawMesh(rig.legR, matLeg);

      if (b.muzzleTimer > 0) {
        const mx = b.x + Math.sin(b.yaw) * 1.05;
        const mz = b.z + Math.cos(b.yaw) * 1.05;
        Mat4.fromTRS(matTemp, mx, b.y + 1.38, mz, 0, b.yaw, 0, 1.2, 1.2, 1.2);
        renderer.drawMesh(commonProps.muzzleFlash, matTemp);
      }
    }

    // 3. Bullet Tracers
    for (let i = 0; i < tracers.length; i++) {
      const tr = tracers[i];
      const mx = (tr.x1 + tr.x2) * 0.5, my = (tr.y1 + tr.y2) * 0.5, mz = (tr.z1 + tr.z2) * 0.5;
      const dx = tr.x2 - tr.x1, dy = tr.y2 - tr.y1, dz = tr.z2 - tr.z1;
      const len = Math.hypot(dx, dy, dz);
      const yaw = Math.atan2(dx, dz);
      const pitch = -Math.asin(Math.max(-1, Math.min(1, dy / Math.max(0.01, len))));
      Mat4.fromTRS(matTemp, mx, my, mz, pitch, yaw, 0, 1, 1, Math.min(len, 22));
      renderer.drawMesh(commonProps.tracer, matTemp, 0, tr.color);
    }

    // 4. Flying RPG Rockets
    for (let i = 0; i < rockets3d.length; i++) {
      const r = rockets3d[i];
      const yaw = Math.atan2(r.vx, r.vz);
      const pitch = -Math.asin(Math.max(-1, Math.min(1, r.vy / 34)));
      Mat4.fromTRS(matTemp, r.x, r.y, r.z, pitch, yaw, timeSec * 14, 1.15, 1.15, 1.15);
      renderer.drawMesh(commonProps.rocket, matTemp);
    }

    // 5. Flying 3D Grenades (HE, Flash, Smoke, Molotov, GL)
    for (let i = 0; i < grenades3d.length; i++) {
      const g = grenades3d[i];
      const mesh = g.launcher ? commonProps.glShell :
        g.type === 'flash' ? commonProps.grenadeFlash :
        g.type === 'smoke' ? commonProps.grenadeSmoke :
        g.type === 'molotov' ? commonProps.grenadeMolotov : commonProps.grenadeHe;
      Mat4.fromTRS(matTemp, g.x, g.y, g.z, timeSec * 8, timeSec * 6, 0, 1, 1, 1);
      renderer.drawMesh(mesh, matTemp);
    }

    // 6. Active Volumetric Smoke Clouds & Molotov Fire Pools
    for (let i = 0; i < smokeZones.length; i++) {
      const sm = smokeZones[i];
      const grow = Math.min(1.0, (10.5 - sm.ttl) * 2.2) * Math.min(1.0, sm.ttl * 0.65);
      const pulse = 1.0 + Math.sin(timeSec * 2.1 + i) * 0.05;
      Mat4.fromTRS(matTemp, sm.x, 0, sm.z, 0, timeSec * 0.25 + i, 0, grow * pulse, grow * pulse, grow * pulse);
      renderer.drawMesh(commonProps.smokeCloud, matTemp);
    }
    for (let i = 0; i < fireZones.length; i++) {
      const fz = fireZones[i];
      const fade = Math.min(1.0, fz.ttl * 0.8);
      const flickerY = 0.85 + Math.sin(timeSec * 16 + i * 2) * 0.22;
      Mat4.fromTRS(matTemp, fz.x, 0.02, fz.z, 0, timeSec * 1.4 + i, 0, fade, fade * flickerY, fade);
      renderer.drawMesh(commonProps.firePool, matTemp);
    }

    // 7. Particles
    renderer.drawParticles(particles);

    // 8. First-Person 3D Viewmodel (23 Weapons + 7 Articulated Multi-Part Knives + 4 CS2 Grenades + Extended Gloved Arms!)
    const wDef = Data.getWeaponById(getActiveWeaponId());
    const hideForSniperScope = pl.ads && wDef.type === 'sniper' && pl.slot !== 'knife' && pl.slot !== 'grenade';
    if (pl.alive && !hideForSniperScope) {
      renderer.clearDepth();
      const fp = getFpViewmodel(renderer);
      const bobAdsK = 1 - (pl.adsBlend || 0) * 0.8;
      const bobX = Math.cos(pl.bobCycle) * 0.015 * bobAdsK;
      const bobY = Math.abs(Math.sin(pl.bobCycle)) * 0.019 * bobAdsK;
      const breathY = Math.sin(timeSec * 2.4) * 0.0055 * bobAdsK;

      Mat4.fromTRS(matFp, eye[0], eye[1], eye[2], 0, pl.yaw, 0, 1, 1, 1);
      Mat4.fromTRS(matFpRot, 0, 0, 0, effPitch, 0, 0, 1, 1, 1);
      Mat4.multiply(matFp, matFp, matFpRot);

      if (fp.isArticulatedKnife) {
        const aType = fp.animType || 'kitchen';
        const pv = fp.pivot || [0.18, -0.17, -0.52];
        const equipP = pl.equipAnim > 0 ? Math.max(0, Math.min(1, 1 - pl.equipAnim / 0.55)) : 0;
        const inspP = pl.inspectTimer > 0 ? Math.max(0, Math.min(1, 1 - pl.inspectTimer / Math.max(0.1, pl.inspectTotal || 1.65))) : 0;

        let offX = bobX;
        let offY = -bobY + breathY - (pl.equipAnim > 0 ? Math.sin((1 - equipP) * Math.PI * 0.5) * 0.14 : 0);
        let offZ = 0;
        let rotX = 0, rotY = 0, rotZ = 0;

        // Left off-hand reactive framing motion
        let offHX = -bobX * 0.8;
        let offHY = -bobY * 0.8 + breathY * 0.8;
        let offHZ = 0;
        let offHRx = 0, offHRy = 0, offHRz = 0;

        // Articulated blade & 2nd handle local motion around pivot
        let bOffX = 0, bOffY = 0, bOffZ = 0;
        let bRx = 0, bRy = 0, bRz = 0;
        let h2Rx = 0, h2Ry = 0, h2Rz = 0;

        // --- A. MELEE SLASH ANIMATIONS (alternating forehand/backhand combo!) ---
        if (pl.knifeSwing > 0) {
          const u = 1 - pl.knifeSwing / (pl.knifeSwingTotal || 0.38);
          const p = Math.sin(u * Math.PI);
          const dir = knifeCombo === 1 ? -1 : 1;
          const finisher = knifeCombo === 2;
          const cK = finisher ? 1.5 : (knifeCombo === 1 ? 1.12 : 1);
          if (u < 0.16) { const wnd = 1 - u / 0.16; offX += dir * wnd * 0.06; offY += wnd * 0.04; rotZ += dir * wnd * 0.2; }
          offHX -= p * 0.05; offHY -= p * 0.04; offHZ += p * 0.06;
          if (aType === 'kukri') {
            // Heavy overhead cleaving chop
            offX += dir * p * 0.08 * cK - u * 0.16 * dir;
            offY += Math.sin(u * Math.PI * 0.6) * 0.14 - p * p * 0.25 * cK;
            offZ -= p * 0.22 * cK;
            rotX -= p * 1.15 * cK; rotZ += dir * p * 0.55 * cK;
            bRx -= p * 0.28;
            if (finisher) { bRx -= p * 0.5; offY -= p * 0.09; rotZ -= p * 0.3; }
          } else if (aType === 'karambit') {
            // Sweeping curved claw slash + crisp ring flick
            offX -= dir * p * 0.30 * cK; offY += p * 0.04; offZ -= p * 0.18 * cK;
            rotY += dir * p * 0.85 * cK; rotZ -= dir * p * 0.65 * cK;
            bRz -= dir * p * 1.45 * cK;
            if (finisher) bRz -= dir * u * Math.PI * 2;
          } else if (aType === 'kunai') {
            // Lightning ninja forward thrust + blade spin
            offX -= p * 0.09; offZ -= p * 0.34 * cK;
            rotX -= p * 0.48 * cK; rotY += p * 0.32;
            bRz += u * Math.PI * 2;
            if (finisher) { offZ -= p * 0.12; bRz += u * Math.PI * 2; }
          } else if (aType === 'mantis') {
            // Ultra-fast twin-prong cyber X-slash with scissor snap
            offX -= dir * p * 0.28 * cK; offZ -= p * 0.24 * cK;
            rotY += dir * p * 0.72 * cK; rotZ += dir * Math.sin(u * Math.PI * 2) * 0.45;
            h2Rz -= p * 1.35 * cK; bRz += dir * p * 0.45;
            if (finisher) h2Rz -= p * 0.9;
          } else {
            // Butterfly / Flip / Kitchen crisp forehand-backhand slash
            offX -= dir * p * 0.27 * cK; offY -= p * 0.05; offZ -= p * 0.20 * cK;
            rotX -= p * 0.45 * cK; rotY += dir * p * 0.65 * cK; rotZ -= dir * p * 0.42;
            if (fp.handle2Mesh) h2Rz -= p * 0.55 * cK;
            if (finisher) { rotX -= p * 0.3; bRz += dir * p * 0.85; if (fp.handle2Mesh) h2Rz -= p * 0.9; }
          }
        }

        // --- B. SIGNATURE ARTICULATED TRICKS (Inspect button / Equip flourish!) ---
        const isInspect = pl.inspectTimer > 0;
        const t = isInspect ? inspP : (pl.equipAnim > 0 ? equipP : 0);
        if (t > 0) {
          const s1 = Math.sin(t * Math.PI);
          const s2 = Math.sin(t * Math.PI * 2);
          offHX += s1 * 0.03; offHY -= s1 * 0.03; offHRz += s1 * 0.14;

          if (aType === 'butterfly') {
            // БАБОЧКА: Genuine multi-part balisong aerial fan-out & reverse latch spin!
            offX -= s1 * 0.09; offY += s1 * 0.06; offZ -= s1 * 0.03;
            rotX += s2 * 0.22; rotY += s1 * 0.45; rotZ += Math.sin(t * Math.PI * 3) * 0.24;
            if (isInspect && (pl.inspectTotal || 0) >= 5) {
              // === ДОЛГИЙ ОСМОТР 6.5с: веер -> подбросы -> ножницы рукоятей -> сборка ===
              const ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
              const segB = (a, b) => ss((t - a) / (b - a));
              const pulseB = (a, b) => Math.sin(Math.max(0, Math.min(1, (t - a) / (b - a))) * Math.PI);
              const envP = pulseB(0.10, 0.90);
              const fan = segB(0.02, 0.20) * (1 - segB(0.84, 0.99));
              const toss = pulseB(0.24, 0.46) * 0.11 + pulseB(0.56, 0.78) * 0.09;
              bOffY = toss; bOffZ = -toss * 0.35;
              offY -= toss * 0.45;
              h2Rz = -2.9 * fan + Math.sin(t * Math.PI * 6 + 1.3) * 0.55 * envP + Math.sin(t * Math.PI * 14) * 0.30 * pulseB(0.52, 0.82);
              h2Ry = Math.sin(t * Math.PI * 4 + 0.7) * 0.60 * envP;
              bRz = Math.sin(t * Math.PI * 6) * 1.15 * envP - Math.sin(t * Math.PI * 14 + 0.9) * 0.30 * pulseB(0.52, 0.82);
              bRy = Math.sin(t * Math.PI * 4) * 0.70 * envP;
              rotZ += Math.sin(t * Math.PI * 4) * 0.16 * envP;
              rotY += Math.sin(t * Math.PI * 2) * 0.30 * Math.sin(t * Math.PI);
              offHX += Math.sin(t * Math.PI * 2) * 0.02 * envP;
              offHY -= pulseB(0.24, 0.78) * 0.045;
              offHRz += Math.sin(t * Math.PI) * 0.22;
            } else if (isInspect) {
              h2Rz = -Math.sin(t * Math.PI * 3) * 2.85;
              h2Ry = Math.sin(t * Math.PI * 2) * 0.55;
              bRz = Math.sin(t * Math.PI * 2) * Math.PI * 1.15;
              bRy = Math.sin(t * Math.PI * 4) * 0.65;
            } else {
              // Fast crisp balisong open on draw
              h2Rz = -(1 - t) * 2.9;
              bRz = (1 - t) * 2.75;
            }
          } else if (aType === 'flip') {
            // ФЛИП: Blade folds and snaps out cleanly from pivot hinge with elastic wrist flick!
            offX -= s1 * 0.08; offY += s1 * 0.05;
            rotY += s1 * 0.62; rotZ += s2 * 0.25;
            if (isInspect) {
              // Double folding snap-open showcase
              const foldWave = Math.max(0, Math.sin(t * Math.PI * 2));
              bRx = -foldWave * 2.65;
              bRz = s2 * 0.35;
              rotX += s1 * 0.24;
            } else {
              // Snap blade out of handle on equip
              bRx = -(1 - Math.min(1, t * 1.35)) * 2.8;
              rotX -= (1 - t) * 0.45;
            }
          } else if (aType === 'karambit') {
            // КЕРАМБИТ: Spins right around the player's gloved index finger ring!
            offX -= s1 * 0.11; offY += s1 * 0.05; offZ -= s1 * 0.02;
            rotX -= s1 * 0.18; rotY += s1 * 0.48; rotZ += s2 * 0.18;
            if (isInspect && (pl.inspectTotal || 0) >= 5) {
              // === ДОЛГИЙ ОСМОТР 6с: медленный оборот -> перекаты по пальцу -> флерри -> ловля ===
              const ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
              const pulseK = (a, b) => Math.sin(Math.max(0, Math.min(1, (t - a) / (b - a))) * Math.PI);
              const env = Math.sin(t * Math.PI);
              const envP = pulseK(0.05, 0.95);
              bRz = -ss(t) * Math.PI * 6; // 3 полных оборота вокруг кольца на пальце
              bRy = Math.sin(t * Math.PI * 6) * 0.30 * envP;
              bRx = Math.sin(t * Math.PI * 3) * 0.18 * envP;
              offX += Math.cos(t * Math.PI * 6) * 0.013 * envP;
              offY += Math.sin(t * Math.PI * 6) * 0.013 * envP;
              rotY += Math.sin(t * Math.PI * 2) * 0.35 * env;
              rotZ += pulseK(0.80, 1.0) * 0.35; // финальный щелчок-ловля
              offHRz += env * 0.20;
              offHY -= pulseK(0.15, 0.85) * 0.035;
            } else {
              bRz = -(isInspect ? t * Math.PI * 4 : (1 - t) * Math.PI * 2);
              bRy = s1 * 0.24;
            }
          } else if (aType === 'kunai') {
            // КУНАЙ: Tosses into the air, spins mid-air & catches back in palm!
            offX -= s1 * 0.08; offY -= s1 * 0.04;
            rotX += s1 * 0.28; rotY += s1 * 0.36;
            if (isInspect && (pl.inspectTotal || 0) >= 5) {
              // === ДОЛГИЙ ОСМОТР 5.5с: два подброса с двойными сальто и ловлей ===
              const ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
              const segU = (a, b) => ss((t - a) / (b - a));
              const pulseU = (a, b) => Math.sin(Math.max(0, Math.min(1, (t - a) / (b - a))) * Math.PI);
              const env = Math.sin(t * Math.PI);
              const toss1 = pulseU(0.08, 0.42), toss2 = pulseU(0.52, 0.86);
              const toss = toss1 + toss2;
              bOffY = toss1 * 0.20 + toss2 * 0.25;
              bOffZ = -toss * 0.05;
              bRx = segU(0.08, 0.42) * Math.PI * 4 + segU(0.52, 0.86) * Math.PI * 4; // по 2 сальто за подброс
              bRz = Math.sin(t * Math.PI * 4) * 0.30 * pulseU(0.05, 0.95);
              bRy = Math.sin(t * Math.PI * 2) * 0.22 * env;
              offY += toss * 0.03 - (pulseU(0.38, 0.50) + pulseU(0.82, 0.94)) * 0.035;
              rotY += Math.sin(t * Math.PI * 2) * 0.28 * env;
              rotX += pulseU(0.86, 1.0) * 0.30; // финальный поклон клинком
              offHY += toss * 0.055;
              offHX += toss * 0.04;
              offHRz += env * 0.18;
            } else {
              const arc = Math.sin(t * Math.PI);
              bOffY = arc * (isInspect ? 0.21 : 0.13);
              bOffZ = -arc * 0.06;
              bRx = (isInspect ? t * Math.PI * 4 : t * Math.PI * 2);
              bRz = arc * 0.32;
            }
          } else if (aType === 'mantis') {
            // МАНТИС: Lightning cyber scissor handle split + rapid glowing twin-prong whirl!
            offX -= s1 * 0.10; offY += s1 * 0.06;
            rotY += s1 * 0.55; rotZ += s2 * 0.30;
            h2Rz = -Math.sin(t * Math.PI * (isInspect ? 4 : 2)) * 2.95;
            h2Ry = s2 * 0.68;
            bRy = (isInspect ? t * Math.PI * 4 : (1 - t) * Math.PI * 2);
            bRz = Math.sin(t * Math.PI * 3) * 0.95;
          } else if (aType === 'kukri') {
            // КУКРИ: Heavy martial wrist draw twirl & gleaming recurve presentation
            offX -= s1 * 0.09; offY += s1 * 0.05;
            rotX -= s1 * 0.28; rotY += s2 * 0.72; rotZ += s1 * 0.35;
            bRz = s2 * 0.45;
          } else {
            // КУХОННЫЙ: Smooth reverse-grip flip & metallic steel blade inspection
            offX -= s1 * 0.09; offY += s1 * 0.04;
            rotY += s1 * 0.78; rotZ += s1 * 0.22;
            bRy = isInspect ? Math.sin(t * Math.PI) * Math.PI : 0;
          }
        }

        // --- C. INSPECT CENTER-STAGE + IDLE FLOURISH + SPRINT POSE ---
        if (isInspect) {
          const stage = Math.sin(inspP * Math.PI);
          offX = offX * (1 - stage * 0.65) + (-0.02) * (stage * 0.65);
          offY += stage * 0.055;
          offZ -= stage * 0.09;
          rotY += Math.sin(inspP * Math.PI * 2) * 0.18 * stage;
          offHY -= stage * 0.045;
          offHX += stage * 0.05;
        } else if (pl.knifeSwing <= 0 && pl.equipAnim <= 0) {
          const iw = timeSec;
          bRx += Math.sin(iw * 1.7) * 0.045;
          bRz += Math.sin(iw * 2.3 + 1.2) * 0.055;
          bRy += Math.sin(iw * 1.3 + 0.5) * 0.04;
          offHY += Math.sin(iw * 2.0) * 0.006;
          let mvX = joy.active ? joy.dx : 0, mvY = joy.active ? joy.dy : 0;
          if (keys.KeyW || keys.ArrowUp) mvY -= 1;
          if (keys.KeyS || keys.ArrowDown) mvY += 1;
          if (keys.KeyA || keys.ArrowLeft) mvX -= 1;
          if (keys.KeyD || keys.ArrowRight) mvX += 1;
          const mvMag = Math.min(1, Math.hypot(mvX, mvY));
          if (mvMag > 0.25 && pl.onGround) {
            const sk = (mvMag - 0.25) / 0.75;
            rotX -= sk * 0.42;
            offY -= sk * 0.05;
            offZ -= sk * 0.05;
            bRx -= sk * 0.3;
          }
        }

        // 1. Draw extended gloved Left Off-Hand
        Mat4.fromTRS(matChild, offHX, offHY, offHZ, offHRx, offHRy, offHRz, 1, 1, 1);
        Mat4.multiply(matOff, matFp, matChild);
        renderer.drawMesh(fp.offHandMesh, matOff, fp.glvRainbow ? 2 : 0, fp.glvAccent);

        // 2. Draw extended gloved Right Arm + stationary handle
        Mat4.fromTRS(matChild, offX, offY, offZ, rotX, rotY, rotZ, 1, 1, 1);
        Mat4.multiply(matTemp, matFp, matChild);
        renderer.drawMesh(fp.handMesh, matTemp, fp.glvRainbow ? 2 : 0, fp.glvAccent);

        // 3. Draw articulated sculpted 3D Blade around pivot
        Mat4.fromTRS(matChild, pv[0] + bOffX, pv[1] + bOffY, pv[2] + bOffZ, bRx, bRy, bRz, 1, 1, 1);
        Mat4.multiply(matPart, matTemp, matChild);
        renderer.drawMesh(fp.bladeMesh, matPart, fp.rainbow ? 2 : 0, fp.accent);

        // 4. Draw articulated 2nd Handle (Butterfly / Mantis) around pivot
        if (fp.handle2Mesh) {
          Mat4.fromTRS(matChild, pv[0] + bOffX, pv[1] + bOffY, pv[2] + bOffZ, h2Rx, h2Ry, h2Rz, 1, 1, 1);
          Mat4.multiply(matPart, matTemp, matChild);
          renderer.drawMesh(fp.handle2Mesh, matPart, fp.rainbow ? 2 : 0, fp.accent);
        }

        // 5. Blade swoosh trail — glowing arc lagging behind the slash
        if (fp.trailMesh && pl.knifeSwing > 0) {
          const tu = 1 - pl.knifeSwing / (pl.knifeSwingTotal || 0.38);
          const tp = Math.sin(tu * Math.PI);
          if (tp > 0.05) {
            const tdir = knifeCombo === 1 ? -1 : 1;
            const ts = 0.35 + tp * 0.85;
            Mat4.fromTRS(matChild, pv[0], pv[1], pv[2], bRx * 0.35, bRy * 0.35, bRz + tdir * (1 - tu) * 1.15, ts, ts, 1);
            Mat4.multiply(matPart, matTemp, matChild);
            renderer.drawMesh(fp.trailMesh, matPart, 0, fp.accent);
          }
        }
      } else {
        // Weapons & 4 CS2 Grenades viewmodel
        const adsB = (pl.adsBlend || 0) * (pl.slot !== 'grenade' ? 1 : 0);
        const adsShiftX = -0.18 * adsB;
        const adsShiftY = 0.055 * adsB;
        const equipPhase = pl.equipAnim > 0 ? Math.sin((pl.equipAnim / 0.45) * Math.PI) : 0;
        const equipDip = -equipPhase * 0.14;
        // Phased reload animation: tilt down -> magazine swap -> charging rack snap
        let reloadDip = 0, reloadRotX = 0, reloadRotZ = 0;
        if (pl.reloading) {
          const rp = Math.max(0, Math.min(1, 1 - pl.reloadTimer / Math.max(0.1, pl.reloadTotal)));
          if (rp < 0.3) { const k = rp / 0.3; reloadDip = -0.13 * k; reloadRotX = -0.42 * k; reloadRotZ = 0.38 * k; }
          else if (rp < 0.62) { const k = (rp - 0.3) / 0.32; const s = Math.sin(k * Math.PI); reloadDip = -0.13 - s * 0.11; reloadRotX = -0.42 + s * 0.22; reloadRotZ = 0.38 - 0.28 * k; }
          else { const k = (rp - 0.62) / 0.38; const rack = Math.sin(Math.min(1, k * 1.7) * Math.PI); reloadDip = -0.13 * (1 - k); reloadRotX = -0.34 * (1 - k) - rack * 0.16; reloadRotZ = 0.10 * (1 - k); }
        }
        // Strafe lean into movement + look-velocity sway lag
        const strafeIn = Math.max(-1, Math.min(1, (joy.active ? joy.dx : 0) + (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)));
        const leanZ = strafeIn * 0.045 * (1 - adsB * 0.6);
        let offX = bobX + adsShiftX + (pl.swayX || 0) * (1 - adsB * 0.55);
        let offY = -bobY + breathY + adsShiftY + reloadDip + equipDip + (pl.swayY || 0) * (1 - adsB * 0.55);
        let offZ = pl.recoilKick;
        let rotX = pl.recoilKick * 1.4 + reloadRotX - equipPhase * 0.38;
        let rotY = (pl.swayX || 0) * 2.4 * (1 - adsB * 0.5);
        let rotZ = reloadRotZ - leanZ + (pl.swayY || 0) * 1.6;

        if (pl.slot === 'grenade') {
          offY += Math.sin(timeSec * 3.0) * 0.008;
          if (pl.grenadeThrowAnim > 0) {
            const tp = Math.sin((pl.grenadeThrowAnim / 0.44) * Math.PI);
            offY += tp * 0.14; offZ -= tp * 0.26; rotX -= tp * 0.95;
          }
          if (pl.inspectTimer > 0) {
            const ip = Math.sin((1 - pl.inspectTimer / 1.15) * Math.PI);
            offX -= ip * 0.09; rotY += ip * 0.72; rotZ += ip * 0.28;
          }
        } else if (pl.inspectTimer > 0) {
          const iTotW = Math.max(0.1, pl.inspectTotal || 1.15);
          const ipP = 1 - pl.inspectTimer / iTotW;
          const ip = Math.sin(ipP * Math.PI);
          if (iTotW >= 5 && getActiveWeaponId() === 'awp' && getWeaponSkinFor('awp') === 'awp_dragon_lore') {
            // 🐉 Dragon Lore: медленный разворот — драконья сторона к камере, потом правая
            const ssW = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
            const segW = (a2, b2) => ssW((ipP - a2) / (b2 - a2));
            const pulseW = (a2, b2) => Math.sin(Math.max(0, Math.min(1, (ipP - a2) / (b2 - a2))) * Math.PI);
            rotY += 1.30 * segW(0.02, 0.25) * (1 - segW(0.62, 0.85)) - 0.55 * segW(0.62, 0.85) * (1 - segW(0.88, 1.0));
            rotY += Math.sin(ipP * Math.PI * 2) * 0.12 * ip;
            rotZ += 0.28 * ip - 0.35 * pulseW(0.60, 0.88);
            rotX += 0.16 * ip - 0.18 * pulseW(0.58, 0.86);
            offX -= ip * 0.05; offY += ip * 0.055; offZ += ip * 0.10;
          } else {
            offX -= ip * 0.08; offY += ip * 0.04; rotY += ip * 0.68; rotZ -= ip * 0.22; rotX += ip * 0.20;
          }
        }

        Mat4.fromTRS(matChild, offX, offY, offZ, rotX, rotY, rotZ, 1, 1, 1);
        Mat4.multiply(matTemp, matFp, matChild);
        renderer.drawMesh(fp.mesh, matTemp, fp.rainbow ? 2 : 0, fp.accent);

        if (pl.muzzleTimer > 0 && pl.slot !== 'grenade') {
          Mat4.fromTRS(matChild, 0.22 + adsShiftX, -0.16 + adsShiftY, -1.25, 0, 0, timeSec * 30, 0.95, 0.95, 1.15);
          Mat4.multiply(matTemp, matFp, matChild);
          renderer.drawMesh(commonProps.muzzleFlash, matTemp);
        }
      }
    }

    renderer.endFrame();
  }

  function updateAndRender(dt, timeSec) {
    if (!active) return;
    const renderer = ensureRendererAssets();
    if (!renderer) return;
    if (subMode === 'lobby') renderLobby(renderer, dt, timeSec);
    else { updateMatch(dt, timeSec); renderMatch(renderer, dt, timeSec); }
  }

  /* ==================== RADAR MINIMAP & DYNAMIC HUD ==================== */
  let lastClockSec = -1;
  function updateMatchClock() {
    const s = Math.ceil(matchTimeLeft);
    if (s === lastClockSec) return;
    lastClockSec = s;
    const m = Math.floor(s / 60), rem = s % 60;
    const el = $('asScoreTimer');
    if (el) el.textContent = `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function updateDynamicCrosshairAndFeedback() {
    const ch = $('asCrosshair');
    const as = getAsState();
    const wDef = Data.getWeaponById(getActiveWeaponId());
    const showScope = pl.alive && pl.ads && wDef.type === 'sniper' && pl.slot !== 'knife' && pl.slot !== 'grenade';
    const scopeEl = $('asSniperScope');
    if (scopeEl) scopeEl.classList.toggle('hidden', !showScope);
    if (ch) {
      ch.classList.toggle('hidden', !pl.alive || showScope);
      const gap = Math.round(6 + pl.recoilKick * 95 + (pl.crouch ? -2 : 0) - (pl.ads ? 4 : 0));
      ch.style.setProperty('--ch-gap', Math.max(2, gap) + 'px');
      ch.style.setProperty('--ch-col', (as.settings && as.settings.crosshairColor) || '#FFFFFF');
    }
    const hm = $('asHitmarker');
    if (hm) {
      hm.classList.toggle('hidden', pl.hitmarkerTimer <= 0);
      hm.classList.toggle('is-hs', pl.hitmarkerHead);
    }
    const dmgVig = $('asDamageVignette');
    if (dmgVig) dmgVig.style.opacity = pl.hitFlash > 0 ? String(Math.min(0.85, pl.hitFlash * 2.4)) : '0';
    const flOv = $('asFlashOverlay');
    if (flOv) flOv.style.opacity = pl.blindFlash > 0 ? String(Math.min(0.92, pl.blindFlash)) : '0';
  }

  function drawRadarMinimap() {
    const canvas = $('asRadarCanvas');
    if (!canvas || !curMap) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, S = curMap.size;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(11, 19, 38, 0.88)';
    ctx.fillRect(0, 0, W, H);

    const toX = wx => ((wx + S) / (S * 2)) * W;
    const toY = wz => ((wz + S) / (S * 2)) * H;
    const scale = W / (S * 2);

    ctx.fillStyle = 'rgba(148, 163, 184, 0.36)';
    for (let i = 0; i < curMap.colliders.length; i++) {
      const b = curMap.colliders[i];
      if (b.maxY < 1.2) continue;
      ctx.fillRect(toX(b.minX), toY(b.minZ), Math.max(2, (b.maxX - b.minX) * scale), Math.max(2, (b.maxZ - b.minZ) * scale));
    }

    // Smoke & Fire on radar!
    smokeZones.forEach(sm => {
      ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.beginPath(); ctx.arc(toX(sm.x), toY(sm.z), sm.radius * scale, 0, Math.PI * 2); ctx.fill();
    });
    fireZones.forEach(fz => {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.55)';
      ctx.beginPath(); ctx.arc(toX(fz.x), toY(fz.z), fz.radius * scale, 0, Math.PI * 2); ctx.fill();
    });

    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      if (!b.alive) continue;
      ctx.fillStyle = b.team === 'blue' ? '#38BDF8' : '#EF4444';
      ctx.beginPath(); ctx.arc(toX(b.x), toY(b.z), 3.1, 0, Math.PI * 2); ctx.fill();
    }

    const px = toX(pl.x), py = toY(pl.z);
    const fx = -Math.sin(pl.yaw), fz = -Math.cos(pl.yaw);
    const ang = Math.atan2(fz, fx);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 16, ang - 0.45, ang + 0.45); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
  }

  function updateMatchHudValues() {
    const as = getAsState();
    if ($('asScoreBlue')) $('asScoreBlue').textContent = String(blueScore);
    if ($('asScoreRed')) $('asScoreRed').textContent = String(redScore);
    if ($('asHpVal')) $('asHpVal').textContent = String(Math.ceil(pl.hp));
    if ($('asArmorVal')) $('asArmorVal').textContent = String(Math.ceil(pl.armor));
    if ($('asHpFill')) $('asHpFill').style.width = Math.max(0, Math.min(100, pl.hp)) + '%';
    if ($('asArmorFill')) $('asArmorFill').style.width = Math.max(0, Math.min(100, pl.armor)) + '%';

    const gDef = Data.getGrenadeById(pl.activeGrenade);
    const gCnt = pl.matchGrenades[gDef.id] || 0;

    const ammoMain = $('asAmmoCurrent');
    const ammoRes = $('asAmmoReserve');
    if (pl.slot === 'knife') {
      if (ammoMain) ammoMain.textContent = '∞';
      if (ammoRes) ammoRes.textContent = Data.getKnifeById(as.equippedKnife).name;
    } else if (pl.slot === 'grenade') {
      if (ammoMain) ammoMain.textContent = String(gCnt);
      if (ammoRes) ammoRes.textContent = gDef.short + ' • ОГОНЬ';
    } else if (pl.reloading) {
      if (ammoMain) ammoMain.textContent = '...';
      if (ammoRes) ammoRes.textContent = 'ПЕРЕЗ.';
    } else {
      if (ammoMain) ammoMain.textContent = String(pl.ammo[pl.slot]);
      if (ammoRes) ammoRes.textContent = '/ ' + String(pl.reserve[pl.slot]);
    }

    const pDef = Data.getWeaponById(as.equippedPrimary);
    const sDef = Data.getWeaponById(as.equippedSecondary);
    const kDef = Data.getKnifeById(as.equippedKnife);
    if ($('asSlot1Name')) $('asSlot1Name').textContent = pDef.name;
    if ($('asSlot2Name')) $('asSlot2Name').textContent = sDef.name;
    if ($('asSlot3Name')) $('asSlot3Name').textContent = kDef.name;
    if ($('asSlot4Name')) $('asSlot4Name').textContent = `${gDef.short}:${gCnt}`;
    if ($('btnAsSlot1')) $('btnAsSlot1').classList.toggle('active', pl.slot === 'primary');
    if ($('btnAsSlot2')) $('btnAsSlot2').classList.toggle('active', pl.slot === 'secondary');
    if ($('btnAsSlot3')) $('btnAsSlot3').classList.toggle('active', pl.slot === 'knife');
    if ($('btnAsSlot4')) $('btnAsSlot4').classList.toggle('active', pl.slot === 'grenade');
    if ($('btnAsFire')) $('btnAsFire').classList.toggle('is-grenade-mode', pl.slot === 'grenade');
    if ($('btnAsScope')) $('btnAsScope').classList.toggle('active', pl.ads);
    if ($('btnAsCrouch')) $('btnAsCrouch').classList.toggle('active', pl.crouch);
  }

  function updateLobbyHud() {
    const as = getAsState();
    const aisiki = hostApi ? hostApi.getAisiki() : 0;
    if ($('asLobbyCoins')) $('asLobbyCoins').textContent = fmt(as.coins);
    if ($('asLobbyGems')) $('asLobbyGems').textContent = fmt(as.gems);
    if ($('asLobbyAisiki')) $('asLobbyAisiki').textContent = fmt(aisiki);
    if ($('asModalCoins')) $('asModalCoins').textContent = fmt(as.coins);
    if ($('asModalGems')) $('asModalGems').textContent = fmt(as.gems);

    const mapDef = Data.getMapById(as.selectedMap);
    const modeDef = Data.getModeById(as.selectedMode);
    if ($('asSelectedMapName')) $('asSelectedMapName').textContent = mapDef.name;
    if ($('asSelectedModeName')) $('asSelectedModeName').textContent = modeDef.short;
    if ($('asLobbyStatsLine')) $('asLobbyStatsLine').textContent = `Убийств: ${as.kills || 0} • Побед: ${as.wins || 0}`;

    const onlineEl = $('asLobbyOnlineCount');
    if (onlineEl && window.SupabaseOnline) {
      const st = window.SupabaseOnline.getStatus();
      const base = st && st.connected ? Math.max(1, st.onlineCount) : 1;
      onlineEl.textContent = st && st.connected ? String(base) : 'Офлайн';
    }
  }

  function syncScreenVisibility() {
    const root = $('acestrikeScreen');
    if (!root) return;
    root.classList.toggle('hidden', !active);
    const lobby = $('asLobbyUi');
    const match = $('asMatchHud');
    if (lobby) lobby.classList.toggle('hidden', subMode !== 'lobby');
    if (match) match.classList.toggle('hidden', subMode !== 'match');
  }

  /* ==================== LOBBY MODALS (INVENTORY, SKINS, CASES, SHOP, SETTINGS) ==================== */
  function openSubModal(kind, extra) {
    activeModal = kind;
    const bd = $('asSubBackdrop');
    if (bd) bd.classList.remove('hidden');
    if (kind === 'pause') matchPaused = true;
    renderSubModal(extra);
  }

  function closeSubModal() {
    if (caseSpinning) return;
    activeModal = null;
    pendingReveal = null;
    matchPaused = false;
    const bd = $('asSubBackdrop');
    if (bd) bd.classList.add('hidden');
    const rev = $('asCaseRevealOverlay');
    if (rev) rev.classList.add('hidden');
    updateLobbyHud();
  }

  function renderSubModal(extra) {
    const titleEl = $('asModalTitle');
    const iconEl = $('asModalIcon');
    const body = $('asModalBody');
    if (!body) return;
    updateLobbyHud();

    if (activeModal === 'inventory') {
      if (titleEl) titleEl.textContent = 'Инвентарь — Оружие • Ножи • Перчатки • Бойцы • Гранаты';
      if (iconEl) iconEl.innerHTML = window.GameIcons.get('caseBox');
      renderInventoryModal(body);
    } else if (activeModal === 'maps') {
      if (titleEl) titleEl.textContent = `Выбор карты (${Data.MAPS.length} арен 3D)`;
      if (iconEl) iconEl.innerHTML = window.GameIcons.get('map');
      renderMapsModal(body);
    } else if (activeModal === 'skins') {
      if (titleEl) titleEl.textContent = 'Скины — Бойцы, Пушки, Ножи, Гранаты и Перчатки';
      if (iconEl) iconEl.innerHTML = window.GameIcons.get('skinShirt');
      renderSkinsModal(body);
    } else if (activeModal === 'cases') {
      if (titleEl) titleEl.textContent = 'Кейсы AceStrike';
      if (iconEl) iconEl.innerHTML = window.GameIcons.get('caseBox');
      renderCasesModal(body);
    } else if (activeModal === 'shop') {
      if (titleEl) titleEl.textContent = 'Магазин AceStrike';
      if (iconEl) iconEl.innerHTML = window.GameIcons.get('shop');
      renderShopModal(body);
    } else if (activeModal === 'settings') {
      if (titleEl) titleEl.textContent = 'Настройки AceStrike';
      if (iconEl) iconEl.innerHTML = window.GameIcons.get('settings');
      renderSettingsModal(body);
    } else if (activeModal === 'pause') {
      if (titleEl) titleEl.textContent = 'Пауза';
      if (iconEl) iconEl.innerHTML = window.GameIcons.get('pause');
      renderPauseModal(body);
    } else if (activeModal === 'matchEnd') {
      if (titleEl) titleEl.textContent = (extra && extra.won) ? 'ПОБЕДА!' : 'МАТЧ ЗАВЕРШЁН';
      if (iconEl) iconEl.innerHTML = window.GameIcons.get('trophy');
      renderMatchEndModal(body, extra || { won: true, rewardCoins: 500, rewardGems: 5 });
    }
  }

  /* 0. 7-MAP VISUAL PICKER MODAL */
  function renderMapsModal(body) {
    const as = getAsState();
    body.innerHTML = `<div class="as-maps-wrap">
      <div class="as-maps-grid">
        ${Data.MAPS.map(m => {
          const isSel = as.selectedMap === m.id;
          const th = m.theme || { sky: '#1E3A8A', ground: '#334155', accent: '#38BDF8', wall: '#475569' };
          return `<button class="as-map-card ${isSel ? 'selected' : ''}" data-pick-map="${m.id}" style="--map-acc:${th.accent}">
            <div class="as-map-swatch" style="background:linear-gradient(180deg, ${th.sky} 0%, ${th.wall} 58%, ${th.ground} 100%)">
              <span class="as-map-horizon" style="background:${th.accent}"></span>
              ${isSel ? '<span class="as-map-badge">ВЫБРАНА</span>' : ''}
            </div>
            <div class="as-map-info">
              <strong>${m.name}</strong>
              <small>${m.subtitle}</small>
            </div>
          </button>`;
        }).join('')}
      </div>
      <div class="as-maps-footer">
        <button id="btnAsMapPlayNow" class="as-primary-cta">Играть на карте «${Data.getMapById(as.selectedMap).name}»</button>
      </div>
    </div>`;

    body.querySelectorAll('[data-pick-map]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.GameAudio.playClick();
        as.selectedMap = btn.dataset.pickMap;
        hostApi.scheduleSave();
        updateLobbyHud();
        hostApi.showToast(`Карта: ${Data.getMapById(as.selectedMap).name}`, 'blue');
        renderSubModal();
      });
    });
    const playNow = $('btnAsMapPlayNow');
    if (playNow) {
      playNow.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        startMatch();
      });
    }
  }

  function jumpToCaseForDrop(kind, itemId, itemLabel) {
    const targetCase = Data.findCaseForDrop(kind, itemId);
    selectedCaseId = targetCase.id;
    window.GameAudio.playClick();
    if (hostApi) {
      hostApi.showToast(`${itemLabel ? `«${itemLabel}»` : 'Скин'} выбивается в кейсе «${targetCase.name}»!`, 'gold');
    }
    openSubModal('cases');
  }

  /* 1. INVENTORY MODAL — STRICTLY 3 TABS: WEAPON SKINS, KNIVES (7), GLOVES (10) */
  function renderInventoryModal(body) {
    const as = getAsState();
    if (!['weapons', 'knives', 'gloves', 'chars', 'grenades'].includes(invTab)) invTab = 'weapons';
    const tabs = [
      { id: 'weapons', label: `Оружие (${Data.WEAPONS.length})`, icon: 'rifle' },
      { id: 'knives', label: `Ножи (${Data.KNIVES.length})`, icon: 'knife' },
      { id: 'gloves', label: `Перчатки (${Data.GLOVE_SKINS.length})`, icon: 'climb' },
      { id: 'chars', label: `Бойцы (${Data.CHARACTER_SKINS.length})`, icon: 'friends' },
      { id: 'grenades', label: `Гранаты (${Data.GRENADE_SKINS.length})`, icon: 'grenade' }
    ];
    const invSearchLc = String(invSearch || '').toLowerCase();
    const invMatch = nm => !invSearchLc || String(nm).toLowerCase().includes(invSearchLc);

    let centerHtml = '';
    let detailHtml = '';

    if (invTab === 'weapons') {
      const filters = [
        { id: 'all', label: 'Все (23)' },
        { id: 'pistols', label: 'Пистолеты (7)' },
        { id: 'rifles', label: 'Винтовки (7)' },
        { id: 'snipers', label: 'Снайп. (2)' },
        { id: 'smg', label: 'ПП (3)' },
        { id: 'heavy', label: 'Тяж./RPG (4)' }
      ];
      const filtered = (invWeaponFilter === 'all'
        ? Data.WEAPONS
        : Data.WEAPONS.filter(w => w.category === invWeaponFilter)).filter(w => invMatch(w.name));
      if (!filtered.some(w => w.id === invSelectedWeapon) && filtered.length) {
        invSelectedWeapon = filtered[0].id;
      }
      const selW = Data.getWeaponById(invSelectedWeapon);
      const selSkinId = getWeaponSkinFor(selW.id);
      const owned = as.ownedWeapons.includes(selW.id);
      const isEq = as.equippedPrimary === selW.id || as.equippedSecondary === selW.id;

      centerHtml = `
        <div class="as-filter-row">
          ${filters.map(f => `<button class="as-filter-pill ${invWeaponFilter === f.id ? 'active' : ''}" data-wpn-flt="${f.id}">${f.label}</button>`).join('')}
        </div>
        <div class="as-item-grid">${filtered.map(w => {
          const wOwned = as.ownedWeapons.includes(w.id);
          const wEq = as.equippedPrimary === w.id || as.equippedSecondary === w.id;
          const skId = wOwned ? getWeaponSkinFor(w.id) : w.defaultSkin;
          const rar = Data.RARITIES[w.rarity] || Data.RARITIES.common;
          return `<button class="as-grid-card ${w.id === selW.id ? 'selected' : ''} ${!wOwned ? 'locked' : ''}" data-inv-wpn="${w.id}" style="--rar-col:${rar.color}">
            ${wEq ? '<span class="as-card-tag">В БОЮ</span>' : !wOwned ? `<span class="as-card-tag is-price">${fmt(w.costCoins)}</span>` : ''}
            <div class="as-card-art">${Data.getWeaponSvg(w.id, skId)}</div>
            <div class="as-card-name">${w.name}</div><div class="as-card-rar" style="color:${rar.color}">${rar.label}</div>
          </button>`;
        }).join('')}</div>`;

      const rpmPct = Math.min(100, Math.round((selW.rpm / 900) * 100));
      const dmgPct = Math.min(100, Math.round((selW.damage / 135) * 100));
      detailHtml = `<div class="as-detail-panel">
        <div class="as-detail-title">${selW.name}</div>
        <div class="as-detail-sub">${selW.slot === 'primary' ? 'Основное' : 'Пистолет'} • Скин: ${Data.getSkinById(selSkinId).name}</div>
        <div class="as-detail-preview">${Data.getWeaponSvg(selW.id, selSkinId)}</div>
        <div class="as-mini-skins-lbl">Скины на ${selW.name} (выбиваются в кейсах):</div>
        <div class="as-mini-skins-row">
          ${Data.WEAPON_SKINS.map(sk => {
            const sOw = as.ownedWeaponSkins.includes(sk.id);
            const activeSk = selSkinId === sk.id;
            return `<button class="as-mini-skin-chip ${activeSk ? 'active' : ''} ${!sOw ? 'locked' : ''}" data-apply-wskin="${sk.id}" style="--sk-col:${sk.accent}" title="${sk.name}">
              <span class="as-sk-dot" style="background:${sk.accent}"></span>
              <span>${sk.name}</span>
              ${!sOw ? '<em class="as-case-chip-tag">Кейс</em>' : ''}
            </button>`;
          }).join('')}
        </div>
        <div class="as-stats-list">
          <div class="as-stat-row"><span>Урон</span><div class="as-stat-bar"><div style="width:${dmgPct}%"></div></div></div>
          <div class="as-stat-row"><span>Скорость</span><div class="as-stat-bar"><div style="width:${rpmPct}%"></div></div></div>
          <div class="as-stat-row"><span>Точность</span><div class="as-stat-bar"><div style="width:${selW.accuracy}%"></div></div></div>
        </div>
        <button id="btnAsInvAction" class="as-primary-cta ${isEq ? 'is-equipped' : ''}">
          ${isEq ? 'Экипировано' : owned ? 'Экипировать' : selW.costCoins > 0 ? `Открыть за ${fmt(selW.costCoins)} мон.` : `Открыть за ${selW.costGems} крист.`}
        </button>
      </div>`;
    } else if (invTab === 'knives') {
      const selK = Data.getKnifeById(invSelectedKnife);
      const selFinId = getKnifeFinishFor(selK.id);
      const owned = as.ownedKnives.includes(selK.id);
      const isEq = as.equippedKnife === selK.id;
      const knfCase = Data.findCaseForDrop('knife', selK.id);

      centerHtml = `<div class="as-item-grid">${Data.KNIVES.filter(k => invMatch(k.name)).map(k => {
        const kOwned = as.ownedKnives.includes(k.id);
        const kEq = as.equippedKnife === k.id;
        const finId = kOwned ? getKnifeFinishFor(k.id) : k.defaultFinish;
        const rar = Data.RARITIES[k.rarity] || Data.RARITIES.common;
        return `<button class="as-grid-card ${k.id === selK.id ? 'selected' : ''} ${!kOwned ? 'locked' : ''}" data-inv-knf="${k.id}" style="--rar-col:${rar.color}">
          ${kEq ? '<span class="as-card-tag">В БОЮ</span>' : !kOwned ? '<span class="as-card-tag is-case-only">КЕЙС</span>' : ''}
          <div class="as-card-art">${Data.getKnifeSvg(k.id, finId)}</div>
          <div class="as-card-name">${k.name}</div><div class="as-card-rar" style="color:${rar.color}">${rar.label}</div>
        </button>`;
      }).join('')}</div>`;

      detailHtml = `<div class="as-detail-panel">
        <div class="as-detail-title">${selK.name}</div>
        <div class="as-detail-sub">${selK.animLabel}</div>
        <div class="as-detail-preview">${Data.getKnifeSvg(selK.id, selFinId)}</div>
        <div class="as-mini-skins-lbl">Скин клинка (${Data.getKnifeFinishById(selFinId).name}):</div>
        <div class="as-mini-skins-row">
          ${Data.KNIFE_FINISHES.map(fn => {
            const fOw = as.ownedKnifeFinishes.includes(fn.id);
            const activeFn = selFinId === fn.id;
            return `<button class="as-mini-skin-chip ${activeFn ? 'active' : ''} ${!fOw ? 'locked' : ''}" data-apply-kfin="${fn.id}" style="--sk-col:${fn.edge}" title="${fn.name}">
              <span class="as-sk-dot" style="background:${fn.edge}"></span>
              <span>${fn.name}</span>
              ${!fOw ? '<em class="as-case-chip-tag">Кейс</em>' : ''}
            </button>`;
          }).join('')}
        </div>
        <div class="as-stats-list">
          <div class="as-stat-row"><span>Урон</span><div class="as-stat-bar"><div style="width:${Math.min(100, selK.damage)}%"></div></div></div>
          <div class="as-stat-row"><span>Скорость</span><div class="as-stat-bar"><div style="width:${Math.round((0.55 - selK.speed) * 380)}%"></div></div></div>
        </div>
        <button id="btnAsInvKnifeAction" class="as-primary-cta ${isEq ? 'is-equipped' : !owned ? 'is-case-cta' : ''}">
          ${isEq ? 'Экипировано' : owned ? 'Выбрать нож' : `Выбить: ${knfCase.name}`}
        </button>
      </div>`;
    } else if (invTab === 'gloves') {
      // Tab 3: GLOVES (detailed tactical hand gloves — unboxed from cases!)
      if (!Data.GLOVE_SKINS.some(g => g.id === invSelectedGlove)) invSelectedGlove = as.equippedGlove || 'glv_tactical';
      const selGlv = Data.getGloveById(invSelectedGlove);
      const owned = as.ownedGloves.includes(selGlv.id);
      const isEq = as.equippedGlove === selGlv.id;
      const rarSel = Data.RARITIES[selGlv.rarity] || Data.RARITIES.common;
      const glvCase = Data.findCaseForDrop('glove', selGlv.id);

      centerHtml = `<div class="as-item-grid">${Data.GLOVE_SKINS.filter(g => invMatch(g.name)).map(g => {
        const gOwned = as.ownedGloves.includes(g.id);
        const gEq = as.equippedGlove === g.id;
        const rar = Data.RARITIES[g.rarity] || Data.RARITIES.common;
        return `<button class="as-grid-card ${g.id === selGlv.id ? 'selected' : ''} ${!gOwned ? 'locked' : ''}" data-inv-glv="${g.id}" style="--rar-col:${rar.color}">
          ${gEq ? '<span class="as-card-tag">НАДЕТО</span>' : !gOwned ? '<span class="as-card-tag is-case-only">КЕЙС</span>' : ''}
          <div class="as-card-art is-char">${Data.getGloveSvg(g.id)}</div>
          <div class="as-card-name">${g.name}</div><div class="as-card-rar" style="color:${rar.color}">${rar.label}</div>
        </button>`;
      }).join('')}</div>`;

      detailHtml = `<div class="as-detail-panel">
        <div class="as-detail-title">${selGlv.name}</div>
        <div class="as-detail-sub" style="color:${rarSel.color}">${rarSel.label} • Перчатки на обе руки</div>
        <div class="as-detail-preview is-char-big">${Data.getGloveSvg(selGlv.id)}</div>
        <div class="as-detail-desc">${owned ? 'Тактические 3D-перчатки с бронекостяшками и двойными манжетами — видны на руках с любым оружием, ножом и гранатой!' : `Эксклюзивные 3D-перчатки — выбиваются только из кейса «${glvCase.name}»!`}</div>
        <button id="btnAsInvGloveAction" class="as-primary-cta ${isEq ? 'is-equipped' : !owned ? 'is-case-cta' : ''}">
          ${isEq ? 'Надето на руки' : owned ? 'Надеть перчатки' : `Выбить: ${glvCase.name}`}
        </button>
      </div>`;
    } else if (invTab === 'chars') {
      if (!Data.CHARACTER_SKINS.some(c => c.id === invSelectedChar)) invSelectedChar = as.equippedChar || 'specops_blue';
      const selC = Data.getCharById(invSelectedChar);
      const cOwned = as.ownedChars.includes(selC.id);
      const cEq = as.equippedChar === selC.id;
      const cRar = Data.RARITIES[selC.rarity] || Data.RARITIES.common;
      const cCase = Data.findCaseForDrop('char', selC.id);
      centerHtml = `<div class="as-item-grid">${Data.CHARACTER_SKINS.filter(c => invMatch(c.name)).map(c => {
        const cOw = as.ownedChars.includes(c.id);
        const cEq2 = as.equippedChar === c.id;
        const rar = Data.RARITIES[c.rarity] || Data.RARITIES.common;
        return `<button class="as-grid-card ${c.id === selC.id ? 'selected' : ''} ${!cOw ? 'locked' : ''}" data-inv-char="${c.id}" style="--rar-col:${rar.color}">
          ${cEq2 ? '<span class="as-card-tag">НАДЕТО</span>' : !cOw ? '<span class="as-card-tag is-case-only">КЕЙС</span>' : ''}
          <div class="as-card-art is-char">${Data.getCharSvg(c.id)}</div>
          <div class="as-card-name">${c.name}</div><div class="as-card-rar" style="color:${rar.color}">${rar.label}</div>
        </button>`;
      }).join('')}</div>`;
      detailHtml = `<div class="as-detail-panel">
        <div class="as-detail-title">${selC.name}</div>
        <div class="as-detail-sub" style="color:${cRar.color}">${cRar.label} • Боевой персонаж</div>
        <div class="as-detail-preview is-char-big">${Data.getCharSvg(selC.id)}</div>
        <div class="as-detail-desc">${cOwned ? 'Твой боец: виден в лобби и в бою. Броня, визор и шлем — как в Standoff 2.' : `Выбивается только из кейса «${cCase.name}»!`}</div>
        <button id="btnAsInvCharAction" class="as-primary-cta ${cEq ? 'is-equipped' : !cOwned ? 'is-case-cta' : ''}">
          ${cEq ? 'Сейчас выбран' : cOwned ? 'Выбрать бойца' : `Выбить: ${cCase.name}`}
        </button>
      </div>`;
    } else {
      if (!Data.GRENADE_SKINS.some(g => g.id === invSelectedGrdSkin)) invSelectedGrdSkin = getGrenadeSkinFor('he');
      const selGS = Data.getGrenadeSkinById(invSelectedGrdSkin);
      const gsOwned = as.ownedGrenadeSkins.includes(selGS.id);
      const gsEq = getGrenadeSkinFor('he') === selGS.id;
      const gsRar = Data.RARITIES[selGS.rarity] || Data.RARITIES.common;
      const gsCase = Data.findCaseForDrop('grenadeSkin', selGS.id);
      centerHtml = `<div class="as-item-grid">${Data.GRENADE_SKINS.filter(g => invMatch(g.name)).map(g => {
        const gOw = as.ownedGrenadeSkins.includes(g.id);
        const gEq2 = getGrenadeSkinFor('he') === g.id;
        const rar = Data.RARITIES[g.rarity] || Data.RARITIES.common;
        return `<button class="as-grid-card ${g.id === selGS.id ? 'selected' : ''} ${!gOw ? 'locked' : ''}" data-inv-grd="${g.id}" style="--rar-col:${rar.color}">
          ${gEq2 ? '<span class="as-card-tag">НАДЕТО</span>' : !gOw ? '<span class="as-card-tag is-case-only">КЕЙС</span>' : ''}
          <div class="as-card-art is-char">${Data.getGrenadeSvg('he', g.id)}</div>
          <div class="as-card-name">${g.name}</div><div class="as-card-rar" style="color:${rar.color}">${rar.label}</div>
        </button>`;
      }).join('')}</div>`;
      detailHtml = `<div class="as-detail-panel">
        <div class="as-detail-title">${selGS.name}</div>
        <div class="as-detail-sub" style="color:${gsRar.color}">${gsRar.label} • Скин на все 4 гранаты</div>
        <div class="as-detail-preview">${Data.getGrenadeSvg('he', selGS.id)}</div>
        <div class="as-grd-quad">${Data.GRENADES.map(g => `<div class="as-grd-mini" title="${g.name}">${Data.getGrenadeSvg(g.id, selGS.id)}<span>${g.short}</span></div>`).join('')}</div>
        <button id="btnAsInvGrdAction" class="as-primary-cta ${gsEq ? 'is-equipped' : !gsOwned ? 'is-case-cta' : ''}">
          ${gsEq ? 'Применено ко всем' : gsOwned ? 'Применить на все 4 гранаты' : `Выбить: ${gsCase.name}`}
        </button>
      </div>`;
    }

    body.innerHTML = `<div class="as-split-layout">
      <div class="as-side-tabs">${tabs.map(t => `
        <button class="as-side-tab ${invTab === t.id ? 'active' : ''}" data-inv-tab="${t.id}">
          <span class="svg-ic ic-xs">${window.GameIcons.get(t.icon)}</span>
          <span>${t.label}</span>
        </button>`).join('')}
      </div>
      <div class="as-center-col"><div class="as-inv-search-wrap"><span class="as-inv-search-ic">🔍</span><input id="asInvSearch" class="as-inv-search" type="text" autocomplete="off" placeholder="Поиск скинов, ножей, бойцов…" value="${String(invSearch || '').replace(/"/g, '&quot;')}" /></div>${centerHtml}</div>
      ${detailHtml}
    </div>`;

    body.querySelectorAll('[data-inv-tab]').forEach(btn => btn.addEventListener('click', () => { window.GameAudio.playClick(); invTab = btn.dataset.invTab; renderSubModal(); }));
    body.querySelectorAll('[data-wpn-flt]').forEach(btn => btn.addEventListener('click', () => { window.GameAudio.playClick(); invWeaponFilter = btn.dataset.wpnFlt; renderSubModal(); }));
    body.querySelectorAll('[data-inv-wpn]').forEach(btn => btn.addEventListener('click', () => { window.GameAudio.playClick(); invSelectedWeapon = btn.dataset.invWpn; renderSubModal(); }));
    body.querySelectorAll('[data-inv-knf]').forEach(btn => btn.addEventListener('click', () => { window.GameAudio.playClick(); invSelectedKnife = btn.dataset.invKnf; renderSubModal(); }));
    body.querySelectorAll('[data-inv-glv]').forEach(btn => btn.addEventListener('click', () => { window.GameAudio.playClick(); invSelectedGlove = btn.dataset.invGlv; renderSubModal(); }));
    body.querySelectorAll('[data-inv-char]').forEach(btn => btn.addEventListener('click', () => { window.GameAudio.playClick(); invSelectedChar = btn.dataset.invChar; renderSubModal(); }));
    body.querySelectorAll('[data-inv-grd]').forEach(btn => btn.addEventListener('click', () => { window.GameAudio.playClick(); invSelectedGrdSkin = btn.dataset.invGrd; renderSubModal(); }));
    const invGridEl = body.querySelector('.as-item-grid');
    if (invGridEl && !invGridEl.querySelector('.as-grid-card')) invGridEl.innerHTML = '<div class="as-inv-empty">🔍 Ничего не найдено — попробуй другой запрос или сбрось поиск.</div>';
    const invSearchEl = $('asInvSearch');
    if (invSearchEl) invSearchEl.addEventListener('input', e => {
      invSearch = e.target.value;
      renderSubModal();
      const n = document.getElementById('asInvSearch');
      if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch (err2) {} }
    });
    const btnInvChar = $('btnAsInvCharAction');
    if (btnInvChar) btnInvChar.addEventListener('click', () => {
      const c = Data.getCharById(invSelectedChar);
      if (!as.ownedChars.includes(c.id)) { jumpToCaseForDrop('char', c.id, c.name); return; }
      window.GameAudio.playMount();
      as.equippedChar = c.id;
      fpCache = {}; lobbyHeroKey = ''; hostApi.scheduleSave(); updateLobbyHud();
      hostApi.showToast(`Боец «${c.name}» выбран!`, 'gold');
      renderSubModal();
    });
    const btnInvGrd = $('btnAsInvGrdAction');
    if (btnInvGrd) btnInvGrd.addEventListener('click', () => {
      const gs = Data.getGrenadeSkinById(invSelectedGrdSkin);
      if (!as.ownedGrenadeSkins.includes(gs.id)) { jumpToCaseForDrop('grenadeSkin', gs.id, gs.name); return; }
      window.GameAudio.playMount();
      ['he', 'flash', 'smoke', 'molotov'].forEach(gid => { as.grenadeSkinMap[gid] = gs.id; });
      fpCache = {}; hostApi.scheduleSave();
      hostApi.showToast(`Скин «${gs.name}» применён на все гранаты!`, 'gold');
      renderSubModal();
    });

    // Apply owned Weapon Skin or route to its Case if locked (never direct buy!)
    body.querySelectorAll('[data-apply-wskin]').forEach(btn => {
      btn.addEventListener('click', () => {
        const sk = Data.getSkinById(btn.dataset.applyWskin);
        if (!as.ownedWeaponSkins.includes(sk.id)) {
          jumpToCaseForDrop('weaponSkin', sk.id, sk.name);
          return;
        }
        window.GameAudio.playMount();
        as.weaponSkinMap[invSelectedWeapon] = sk.id;
        fpCache = {}; lobbyHeroKey = ''; hostApi.scheduleSave();
        hostApi.showToast(`Скин «${sk.name}» установлен!`, 'gold');
        renderSubModal();
      });
    });

    // Apply owned Knife Finish or route to its Case if locked (never direct buy!)
    body.querySelectorAll('[data-apply-kfin]').forEach(btn => {
      btn.addEventListener('click', () => {
        const fn = Data.getKnifeFinishById(btn.dataset.applyKfin);
        if (!as.ownedKnifeFinishes.includes(fn.id)) {
          jumpToCaseForDrop('knifeFinish', fn.id, fn.name);
          return;
        }
        window.GameAudio.playKnifeTrick();
        as.knifeFinishMap[invSelectedKnife] = fn.id;
        fpCache = {}; hostApi.scheduleSave();
        hostApi.showToast(`Скин ножа «${fn.name}» применён!`, 'gold');
        renderSubModal();
      });
    });

    const actBtn = $('btnAsInvAction');
    if (actBtn) {
      actBtn.addEventListener('click', () => {
        const w = Data.getWeaponById(invSelectedWeapon);
        if (as.ownedWeapons.includes(w.id)) {
          if (w.slot === 'primary') as.equippedPrimary = w.id; else as.equippedSecondary = w.id;
          window.GameAudio.playMount();
          hostApi.showToast(`Экипировано: ${w.name}`, 'gold');
        } else if (w.costCoins > 0) {
          if (as.coins < w.costCoins) { hostApi.showToast('Недостаточно монет AceStrike!', 'violet'); return; }
          as.coins -= w.costCoins; as.ownedWeapons.push(w.id);
          if (w.slot === 'primary') as.equippedPrimary = w.id; else as.equippedSecondary = w.id;
          window.GameAudio.playCoin(); hostApi.showToast(`Открыто и экипировано: ${w.name}!`, 'gold');
        } else {
          if (as.gems < w.costGems) { hostApi.showToast('Недостаточно кристаллов!', 'violet'); return; }
          as.gems -= w.costGems; as.ownedWeapons.push(w.id);
          if (w.slot === 'primary') as.equippedPrimary = w.id; else as.equippedSecondary = w.id;
          window.GameAudio.playCoin(); hostApi.showToast(`Открыто: ${w.name}!`, 'gold');
        }
        lobbyHeroKey = ''; fpCache = {}; hostApi.scheduleSave(); renderSubModal();
      });
    }

    const knfBtn = $('btnAsInvKnifeAction');
    if (knfBtn) {
      knfBtn.addEventListener('click', () => {
        const k = Data.getKnifeById(invSelectedKnife);
        if (as.ownedKnives.includes(k.id)) {
          as.equippedKnife = k.id;
          window.GameAudio.playKnifeTrick();
          hostApi.showToast(`Выбран нож: ${k.name}`, 'gold');
          fpCache = {}; hostApi.scheduleSave(); renderSubModal();
        } else {
          jumpToCaseForDrop('knife', k.id, `Нож ${k.name}`);
        }
      });
    }

    const glvBtn = $('btnAsInvGloveAction');
    if (glvBtn) {
      glvBtn.addEventListener('click', () => {
        const g = Data.getGloveById(invSelectedGlove);
        if (as.ownedGloves.includes(g.id)) {
          as.equippedGlove = g.id;
          window.GameAudio.playMount();
          hostApi.showToast(`Надеты перчатки: ${g.name}`, 'gold');
          fpCache = {}; hostApi.scheduleSave(); renderSubModal();
        } else {
          jumpToCaseForDrop('glove', g.id, `Перчатки ${g.name}`);
        }
      });
    }
  }

  /* 2. SKINS MODAL (Characters, Weapon Skins, 7-Knife Finishes, 4-Grenade Skins, Gloves — ALL FROM CASES!) */
  function renderSkinsModal(body) {
    const as = getAsState();
    const tabs = [
      { id: 'chars', label: 'Персонаж', icon: 'friends' },
      { id: 'weapons', label: 'Оружие', icon: 'rifle' },
      { id: 'knives', label: 'Скины ножей', icon: 'knife' },
      { id: 'grenades', label: 'Скины гранат', icon: 'grenade' },
      { id: 'gloves', label: 'Перчатки', icon: 'climb' }
    ];

    let list = [], ownedArr = [], equippedId = '', switcherHtml = '', dropKind = 'char';
    if (skinsTab === 'chars') {
      list = Data.CHARACTER_SKINS; ownedArr = as.ownedChars; equippedId = as.equippedChar; dropKind = 'char';
    } else if (skinsTab === 'weapons') {
      list = Data.WEAPON_SKINS; ownedArr = as.ownedWeaponSkins; equippedId = getWeaponSkinFor(as.equippedPrimary); dropKind = 'weaponSkin';
    } else if (skinsTab === 'knives') {
      list = Data.KNIFE_FINISHES; ownedArr = as.ownedKnifeFinishes; dropKind = 'knifeFinish';
      if (!Data.KNIVES.some(k => k.id === skinsPreviewKnife)) skinsPreviewKnife = as.equippedKnife;
      equippedId = getKnifeFinishFor(skinsPreviewKnife);
      switcherHtml = `<div class="as-filter-row">${Data.KNIVES.map(k => `
        <button class="as-filter-pill ${skinsPreviewKnife === k.id ? 'active' : ''}" data-sk-knf="${k.id}">${k.name}</button>`).join('')}</div>`;
    } else if (skinsTab === 'grenades') {
      list = Data.GRENADE_SKINS; ownedArr = as.ownedGrenadeSkins; dropKind = 'grenadeSkin';
      equippedId = getGrenadeSkinFor(skinsPreviewGrenade);
      switcherHtml = `<div class="as-filter-row">${Data.GRENADES.map(g => `
        <button class="as-filter-pill ${skinsPreviewGrenade === g.id ? 'active' : ''}" data-sk-grd="${g.id}">${g.name}</button>`).join('')}</div>`;
    } else {
      list = Data.GLOVE_SKINS; ownedArr = as.ownedGloves; equippedId = as.equippedGlove; dropKind = 'glove';
    }

    if (!list.some(it => it.id === skinsSelectedId)) skinsSelectedId = equippedId || list[0].id;
    const sel = list.find(it => it.id === skinsSelectedId) || list[0];
    const isOwned = ownedArr.includes(sel.id);
    const isEq = equippedId === sel.id;
    const dropCase = Data.findCaseForDrop(dropKind, sel.id);

    const getArt = it => {
      if (skinsTab === 'chars') return Data.getCharSvg(it.id);
      if (skinsTab === 'weapons') return Data.getWeaponSvg(as.equippedPrimary, it.id);
      if (skinsTab === 'knives') return Data.getKnifeSvg(skinsPreviewKnife, it.id);
      if (skinsTab === 'grenades') return Data.getGrenadeSvg(skinsPreviewGrenade, it.id);
      return Data.getGloveSvg(it.id);
    };

    const gridHtml = `${switcherHtml}<div class="as-item-grid">${list.map(it => {
      const ow = ownedArr.includes(it.id);
      const rar = Data.RARITIES[it.rarity] || Data.RARITIES.common;
      return `<button class="as-grid-card ${it.id === sel.id ? 'selected' : ''} ${!ow ? 'locked' : ''}" data-skin-id="${it.id}" style="--rar-col:${rar.color}">
        ${equippedId === it.id ? '<span class="as-card-tag">ВЫБРАНО</span>' : !ow ? '<span class="as-card-tag is-case-only">КЕЙС</span>' : ''}
        <div class="as-card-art ${skinsTab === 'chars' || skinsTab === 'grenades' ? 'is-char' : ''}">${getArt(it)}</div>
        <div class="as-card-name">${it.name}</div>
      </button>`;
    }).join('')}</div>`;

    const rarSel = Data.RARITIES[sel.rarity] || Data.RARITIES.common;
    const all4Preview = skinsTab === 'grenades'
      ? `<div class="as-grd-quad">${Data.GRENADES.map(g => `<div class="as-grd-mini" title="${g.name}">${Data.getGrenadeSvg(g.id, sel.id)}<span>${g.short}</span></div>`).join('')}</div>`
      : '';
    const subLabel = skinsTab === 'knives'
      ? `${rarSel.label} • На нож: ${Data.getKnifeById(skinsPreviewKnife).name}`
      : skinsTab === 'grenades'
      ? `${rarSel.label} • Скин на все 4 гранаты`
      : rarSel.label;

    const detailHtml = `<div class="as-detail-panel">
      <div class="as-detail-title">${sel.name}</div>
      <div class="as-detail-sub" style="color:${rarSel.color}">${subLabel}</div>
      <div class="as-detail-preview ${skinsTab === 'chars' ? 'is-char-big' : ''}">${getArt(sel)}</div>
      ${all4Preview}
      ${!isOwned ? `<div class="as-case-hint-note">Выбивается только в кейсе «${dropCase.name}»</div>` : ''}
      <button id="btnAsSkinSelect" class="as-primary-cta ${isEq ? 'is-equipped' : !isOwned ? 'is-case-cta' : ''}">
        ${isEq ? 'Выбрано' : isOwned ? (skinsTab === 'grenades' ? 'Применить на все 4 гранаты' : 'Выбрать') : `Выбить: ${dropCase.name}`}
      </button>
    </div>`;

    body.innerHTML = `<div class="as-split-layout">
      <div class="as-side-tabs">${tabs.map(t => `
        <button class="as-side-tab ${skinsTab === t.id ? 'active' : ''}" data-skins-tab="${t.id}">
          <span class="svg-ic ic-xs">${window.GameIcons.get(t.icon)}</span>
          <span>${t.label}</span>
        </button>`).join('')}
      </div>
      <div class="as-center-col">${gridHtml}</div>
      ${detailHtml}
    </div>`;

    body.querySelectorAll('[data-skins-tab]').forEach(btn => btn.addEventListener('click', () => { window.GameAudio.playClick(); skinsTab = btn.dataset.skinsTab; renderSubModal(); }));
    body.querySelectorAll('[data-skin-id]').forEach(btn => btn.addEventListener('click', () => { window.GameAudio.playClick(); skinsSelectedId = btn.dataset.skinId; renderSubModal(); }));
    body.querySelectorAll('[data-sk-knf]').forEach(btn => btn.addEventListener('click', () => { window.GameAudio.playClick(); skinsPreviewKnife = btn.dataset.skKnf; renderSubModal(); }));
    body.querySelectorAll('[data-sk-grd]').forEach(btn => btn.addEventListener('click', () => { window.GameAudio.playClick(); skinsPreviewGrenade = btn.dataset.skGrd; renderSubModal(); }));

    const selBtn = $('btnAsSkinSelect');
    if (selBtn) {
      selBtn.addEventListener('click', () => {
        if (!isOwned) {
          jumpToCaseForDrop(dropKind, sel.id, sel.name);
          return;
        }
        window.GameAudio.playMount();
        if (skinsTab === 'chars') as.equippedChar = sel.id;
        else if (skinsTab === 'weapons') as.weaponSkinMap[as.equippedPrimary] = sel.id;
        else if (skinsTab === 'knives') as.knifeFinishMap[skinsPreviewKnife] = sel.id;
        else if (skinsTab === 'grenades') {
          ['he', 'flash', 'smoke', 'molotov'].forEach(gid => { as.grenadeSkinMap[gid] = sel.id; });
        } else as.equippedGlove = sel.id;

        fpCache = {}; lobbyHeroKey = ''; hostApi.scheduleSave();
        hostApi.showToast(`Установлено: ${sel.name}`, 'gold');
        renderSubModal();
      });
    }
  }

  /* 3. CASES MODAL + ANIMATED ROULETTE + REVEAL */
  function rollCaseDrop(caseDef) {
    const total = caseDef.pool.reduce((acc, it) => acc + it.weight, 0);
    let r = Math.random() * total;
    for (let i = 0; i < caseDef.pool.length; i++) {
      r -= caseDef.pool[i].weight;
      if (r <= 0) return caseDef.pool[i];
    }
    return caseDef.pool[0];
  }

  function describeCaseDrop(drop) {
    if (drop.type === 'skin') {
      const w = Data.getWeaponById(drop.weaponId);
      const s = Data.getSkinById(drop.skinId);
      return { title: `${w.name} | ${s.name}`, art: Data.getWeaponSvg(w.id, s.id), rarity: drop.rarity || s.rarity };
    }
    if (drop.type === 'char') {
      const c = Data.getCharById(drop.charId);
      return { title: `Боец | ${c.name}`, art: Data.getCharSvg(c.id), rarity: drop.rarity || c.rarity };
    }
    if (drop.type === 'knife') {
      const k = Data.getKnifeById(drop.knifeId);
      const f = Data.getKnifeFinishById(drop.finishId || k.defaultFinish);
      return { title: `${k.name} | ${f.name}`, art: Data.getKnifeSvg(k.id, f.id), rarity: drop.rarity || k.rarity };
    }
    if (drop.type === 'glove') {
      const g = Data.getGloveById(drop.gloveId);
      return { title: `Перчатки | ${g.name}`, art: Data.getGloveSvg(g.id), rarity: drop.rarity || g.rarity };
    }
    if (drop.type === 'grenadeSkin') {
      const gs = Data.getGrenadeSkinById(drop.grenadeSkinId);
      return { title: `Гранаты | ${gs.name}`, art: Data.getGrenadeSvg('he', gs.id), rarity: drop.rarity || gs.rarity };
    }
    return { title: drop.label || '2 500 монет', art: window.GameIcons.get('coin'), rarity: 'epic' };
  }

  function grantCaseDrop(drop, caseDef) {
    const as = getAsState();
    const dupRefund = Math.round(((caseDef && caseDef.costCoins) || 3500) * 0.35);
    let extraMsg = '';
    if (drop.type === 'skin') {
      if (!as.ownedWeapons.includes(drop.weaponId)) as.ownedWeapons.push(drop.weaponId);
      if (!as.ownedWeaponSkins.includes(drop.skinId)) as.ownedWeaponSkins.push(drop.skinId);
      else { as.coins += dupRefund; extraMsg = ` (Дубликат: +${fmt(dupRefund)} мон.)`; }
      as.weaponSkinMap[drop.weaponId] = drop.skinId;
      const wDef = Data.getWeaponById(drop.weaponId);
      if (wDef.slot === 'primary') as.equippedPrimary = wDef.id; else as.equippedSecondary = wDef.id;
      fpCache = {}; lobbyHeroKey = '';
    } else if (drop.type === 'char') {
      if (!as.ownedChars.includes(drop.charId)) as.ownedChars.push(drop.charId);
      else { as.coins += dupRefund; extraMsg = ` (Дубликат: +${fmt(dupRefund)} мон.)`; }
      as.equippedChar = drop.charId;
      lobbyHeroKey = '';
    } else if (drop.type === 'knife') {
      const k = Data.getKnifeById(drop.knifeId);
      const fId = drop.finishId || k.defaultFinish;
      const hadKnife = as.ownedKnives.includes(k.id);
      if (!hadKnife) as.ownedKnives.push(k.id);
      if (!as.ownedKnifeFinishes.includes(fId)) as.ownedKnifeFinishes.push(fId);
      else if (hadKnife) { as.coins += dupRefund; as.gems += 25; extraMsg = ` (Дубликат: +${fmt(dupRefund)} мон., +25 кр.)`; }
      as.equippedKnife = k.id;
      as.knifeFinishMap[k.id] = fId;
      fpCache = {};
    } else if (drop.type === 'glove') {
      if (!as.ownedGloves.includes(drop.gloveId)) as.ownedGloves.push(drop.gloveId);
      else { as.coins += dupRefund; extraMsg = ` (Дубликат: +${fmt(dupRefund)} мон.)`; }
      as.equippedGlove = drop.gloveId;
      fpCache = {};
    } else if (drop.type === 'grenadeSkin') {
      if (!as.ownedGrenadeSkins.includes(drop.grenadeSkinId)) as.ownedGrenadeSkins.push(drop.grenadeSkinId);
      else { as.coins += dupRefund; extraMsg = ` (Дубликат: +${fmt(dupRefund)} мон.)`; }
      ['he', 'flash', 'smoke', 'molotov'].forEach(gid => { as.grenadeSkinMap[gid] = drop.grenadeSkinId; });
      fpCache = {};
    } else if (drop.type === 'coins') {
      as.coins += (drop.amount || 2500);
    }
    hostApi.saveNow();
    return extraMsg;
  }

  function openSelectedCase() {
    if (caseSpinning) return;
    const as = getAsState();
    const cDef = Data.getCaseById(selectedCaseId);
    if (as.coins < cDef.costCoins) {
      hostApi.showToast(`Недостаточно монет! Нужно ${fmt(cDef.costCoins)}`, 'violet');
      return;
    }
    as.coins -= cDef.costCoins;
    hostApi.scheduleSave();
    updateLobbyHud();

    caseSpinning = true;
    const winner = rollCaseDrop(cDef);
    const winDesc = describeCaseDrop(winner);
    const strip = $('asCaseRouletteStrip');
    const wrap = $('asCaseRouletteWrap');
    if (wrap && strip) {
      wrap.classList.remove('hidden');
      const items = [];
      const winIndex = 24;
      for (let i = 0; i < 32; i++) {
        const d = i === winIndex ? winner : cDef.pool[Math.floor(Math.random() * cDef.pool.length)];
        const desc = describeCaseDrop(d);
        const rar = Data.RARITIES[desc.rarity] || Data.RARITIES.common;
        items.push(`<div class="as-roul-item" style="--rar-col:${rar.color}">
          <div class="as-roul-art">${desc.art}</div>
          <span>${desc.title}</span>
        </div>`);
      }
      strip.style.transition = 'none';
      strip.style.transform = 'translateX(0px)';
      strip.innerHTML = items.join('');

      let tick = 0;
      const tickInt = setInterval(() => {
        tick++;
        window.GameAudio.playCaseTick();
        if (tick >= 14) clearInterval(tickInt);
      }, 155);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const itemW = 122;
          const centerOffset = (wrap.clientWidth || 320) * 0.5 - itemW * 0.5;
          const targetX = -(winIndex * itemW - centerOffset);
          strip.style.transition = 'transform 2.55s cubic-bezier(0.12, 0.85, 0.18, 1)';
          strip.style.transform = `translateX(${targetX}px)`;
        });
      });

      setTimeout(() => {
        clearInterval(tickInt);
        caseSpinning = false;
        const dupNote = grantCaseDrop(winner, cDef);
        showCaseReveal(winDesc, dupNote);
      }, 2700);
    } else {
      caseSpinning = false;
      const dupNote = grantCaseDrop(winner, cDef);
      showCaseReveal(winDesc, dupNote);
    }
  }

  function showCaseReveal(winDesc, dupNote) {
    pendingReveal = winDesc;
    const rar = Data.RARITIES[winDesc.rarity] || Data.RARITIES.epic;
    const rev = $('asCaseRevealOverlay');
    if (!rev) return;
    rev.style.setProperty('--rev-col', rar.color);
    $('asRevealArt').innerHTML = winDesc.art;
    $('asRevealName').textContent = winDesc.title + (dupNote || '');
    $('asRevealRarity').textContent = rar.label.toUpperCase();
    rev.classList.remove('hidden');
    window.GameAudio.playHatch(true);
    updateLobbyHud();
  }

  function renderCasesModal(body) {
    const cDef = Data.getCaseById(selectedCaseId);
    const poolHtml = cDef.pool.map(d => {
      const desc = describeCaseDrop(d);
      const rar = Data.RARITIES[desc.rarity] || Data.RARITIES.common;
      return `<div class="as-case-drop-pill" style="--rar-col:${rar.color}" title="${desc.title}">
        <span class="as-drop-dot" style="background:${rar.color}"></span>
        <span>${desc.title}</span>
      </div>`;
    }).join('');

    body.innerHTML = `<div class="as-cases-layout">
      <div class="as-cases-row as-cases-four">
        ${Data.CASES.map(c => `
          <button class="as-case-card ${c.id === cDef.id ? 'selected' : ''}" data-case-id="${c.id}" style="--case-col:${c.accent}">
            <div class="as-case-card-title">${c.name}</div>
            <div class="as-case-card-art">${Data.getCaseSvg(c.id)}</div>
            <div class="as-case-price">
              <span class="svg-ic ic-xs">${window.GameIcons.get('coin')}</span>
              <span>${fmt(c.costCoins)}</span>
            </div>
          </button>`).join('')}
      </div>
      <div class="as-case-stage" style="--case-col:${cDef.accent}">
        <div class="as-case-hero-art">${Data.getCaseSvg(cDef.id)}</div>
        <div class="as-case-hero-meta">
          <strong>${cDef.name}</strong>
          <small>${cDef.subtitle}</small>
        </div>
        <div class="as-case-drops-list">${poolHtml}</div>
        <div id="asCaseRouletteWrap" class="as-roul-wrap hidden">
          <div class="as-roul-needle"></div>
          <div id="asCaseRouletteStrip" class="as-roul-strip"></div>
        </div>
        <button id="btnAsOpenCase" class="as-primary-cta as-open-case-btn">Открыть кейс (${fmt(cDef.costCoins)} мон.)</button>
      </div>
    </div>`;

    body.querySelectorAll('[data-case-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (caseSpinning) return;
        window.GameAudio.playClick();
        selectedCaseId = btn.dataset.caseId;
        renderSubModal();
      });
    });
    const openBtn = $('btnAsOpenCase');
    if (openBtn) openBtn.addEventListener('click', openSelectedCase);
  }

  /* 4. SHOP MODAL — CURRENCY, CASES & VIP ONLY (ALL SKINS UNBOXED FROM CASES!) */
  function renderShopModal(body) {
    const as = getAsState();
    if (!['currency', 'cases', 'premium', 'market'].includes(shopTab)) shopTab = 'currency';
    const tabs = [
      { id: 'currency', label: 'Валюта', icon: 'coin' },
      { id: 'cases', label: 'Кейсы', icon: 'caseBox' },
      { id: 'premium', label: 'Премиум', icon: 'crown' },
      { id: 'market', label: 'Рынок', icon: 'shop' }
    ];

    let contentHtml = '';
    if (shopTab === 'currency') {
      const canDaily = Date.now() - (as.lastDailyBonusTs || 0) > 12 * 3600 * 1000;
      const packs = [
        { id: 'pack_1k', label: '2 500 монет', priceTxt: '10 Айсиков', gemsBonus: 10 },
        { id: 'pack_5k', label: '8 000 монет', priceTxt: '30 Айсиков', gemsBonus: 35 },
        { id: 'pack_15k', label: '22 000 монет', priceTxt: '75 Айсиков', gemsBonus: 90 },
        { id: 'pack_50k', label: '65 000 монет', priceTxt: '200 Айсиков', gemsBonus: 250 }
      ];
      contentHtml = `<div class="as-shop-banner">
        <div>
          <strong>Ежедневный тактический паёк</strong>
          <small>Бесплатные +1 500 монет и +15 кристаллов каждые 12 часов</small>
        </div>
        <button id="btnAsClaimDaily" class="as-primary-cta" ${canDaily ? '' : 'disabled'}>${canDaily ? 'Забрать +1 500' : 'Получено'}</button>
      </div>
      <div class="as-shop-cards-grid">${packs.map(p => `
        <div class="as-shop-card">
          <div class="as-shop-coin-art">${window.GameIcons.get('coin')}</div>
          <div class="as-shop-amt">${p.label}</div>
          <div class="as-shop-sub">+${p.gemsBonus} крист.</div>
          <button class="as-shop-buy-btn" data-buy-pack="${p.id}">${p.priceTxt}</button>
        </div>`).join('')}
      </div>`;
    } else if (shopTab === 'cases') {
      contentHtml = `<div class="as-shop-banner">
        <div>
          <strong>Все скины — только из кейсов!</strong>
          <small>Скины оружия, ножи, перчатки, гранаты и бойцы выбиваются в рулетке кейсов</small>
        </div>
      </div>
      <div class="as-shop-cards-grid">${Data.CASES.map(c => `
        <div class="as-shop-card" style="border-color:${c.accent}66">
          <div class="as-shop-item-art">${Data.getCaseSvg(c.id)}</div>
          <div class="as-shop-amt">${c.name}</div>
          <div class="as-shop-sub">${fmt(c.costCoins)} монет</div>
          <button class="as-shop-buy-btn" data-shop-open-case="${c.id}">К кейсу</button>
        </div>`).join('')}
      </div>`;
    } else if (shopTab === 'market') {
      contentHtml = '<div id="asMarketBody"></div>';
    } else {
      contentHtml = `<div class="as-vip-card">
        <div class="as-vip-ic">${window.GameIcons.get('crown')}</div>
        <h3>ACE STRIKE VIP ПРЕМИУМ</h3>
        <p>Навсегда: x2 монет за каждое убийство и матч, чтобы быстрее открывать дорогие кейсы +20 кристаллов бонусом!</p>
        <button id="btnAsBuyVip" class="as-primary-cta ${as.vip ? 'is-equipped' : ''}">
          ${as.vip ? 'VIP АКТИВИРОВАН' : 'Активировать за 90 кристаллов'}
        </button>
      </div>`;
    }

    body.innerHTML = `<div class="as-split-layout as-shop-split">
      <div class="as-side-tabs">${tabs.map(t => `
        <button class="as-side-tab ${shopTab === t.id ? 'active' : ''}" data-shop-tab="${t.id}">
          <span class="svg-ic ic-xs">${window.GameIcons.get(t.icon)}</span>
          <span>${t.label}</span>${t.id === 'market' ? '<span class="as-tab-new">NEW</span>' : ''}
        </button>`).join('')}
      </div>
      <div class="as-shop-main">${contentHtml}</div>
    </div>`;

    body.querySelectorAll('[data-shop-tab]').forEach(btn => btn.addEventListener('click', () => { window.GameAudio.playClick(); shopTab = btn.dataset.shopTab; renderSubModal(); if (shopTab === 'market' && window.AceStrikeMarket) window.AceStrikeMarket.refresh(); }));
    if (shopTab === 'market' && window.AceStrikeMarket) {
      const mBody = $('asMarketBody');
      if (mBody) {
        try { window.AceStrikeMarket.render(mBody); }
        catch (e) { mBody.innerHTML = '<div class="as-market-error">Рынок временно недоступен. Закрой и открой магазин снова.</div>'; }
        if (!mBody.innerHTML || !mBody.innerHTML.trim()) {
          mBody.innerHTML = '<div class="as-market-error">Открываем рынок… Если список пуст — переключи вкладку ещё раз.</div>';
        }
      }
    }
    const dailyBtn = $('btnAsClaimDaily');
    if (dailyBtn) {
      dailyBtn.addEventListener('click', () => {
        if (Date.now() - (as.lastDailyBonusTs || 0) <= 12 * 3600 * 1000) return;
        as.lastDailyBonusTs = Date.now();
        as.coins += 1500; as.gems += 15;
        window.GameAudio.playHatch(true); hostApi.saveNow();
        hostApi.showToast('Получено +1 500 монет и +15 кристаллов!', 'gold');
        renderSubModal();
      });
    }
    body.querySelectorAll('[data-buy-pack]').forEach(btn => {
      btn.addEventListener('click', () => {
        const map = { pack_1k: { c: 2500, g: 10, a: 10 }, pack_5k: { c: 8000, g: 35, a: 30 }, pack_15k: { c: 22000, g: 90, a: 75 }, pack_50k: { c: 65000, g: 250, a: 200 } };
        const p = map[btn.dataset.buyPack];
        if (!p || !hostApi.spendAisiki(p.a)) { hostApi.showToast(`Нужно ${p ? p.a : 10} Айсиков!`, 'violet'); return; }
        as.coins += p.c; as.gems += p.g;
        window.GameAudio.playCoin(); hostApi.saveNow();
        hostApi.showToast(`Начислено +${fmt(p.c)} монет и +${p.g} крист.!`, 'gold');
        renderSubModal();
      });
    });
    body.querySelectorAll('[data-shop-open-case]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.GameAudio.playClick();
        selectedCaseId = btn.dataset.shopOpenCase;
        openSubModal('cases');
      });
    });
    const vipBtn = $('btnAsBuyVip');
    if (vipBtn && !as.vip) {
      vipBtn.addEventListener('click', () => {
        if (as.gems < 90) { hostApi.showToast('Нужно 90 кристаллов!', 'violet'); return; }
        as.gems -= 90; as.vip = true; as.gems += 20;
        window.GameAudio.playHatch(true); hostApi.saveNow();
        hostApi.showToast('VIP статус AceStrike активирован!', 'gold');
        renderSubModal();
      });
    }
  }

  /* 5. SETTINGS, PAUSE & MATCH END MODALS */
  function applyHudOpacity() {
    try {
      const as = getAsState();
      const v = (as.settings && typeof as.settings.hudOpacity === 'number') ? as.settings.hudOpacity : 1;
      document.querySelectorAll('#asMatchHud .as-act-circle, #asMatchHud .as-fire-btn, #asMatchHud .as-slot-btn, #btnAsPause, #btnAsBuyMenu, #btnAsBombAction').forEach(el => { el.style.opacity = String(v); });
    } catch (e) {}
  }

  function renderSettingsModal(body) {
    const as = getAsState();
    const s = as.settings;
    body.innerHTML = `<div class="as-settings-box">
      <label class="setting-row setting-slider-row">
        <span>Чувствительность прицела (${(s.sensitivity || 1).toFixed(1)})</span>
        <input id="asOptSens" type="range" min="0.4" max="2.4" step="0.1" value="${s.sensitivity || 1.0}" />
      </label>
      <label class="setting-row">
        <span>Авто-огонь при наведении на врага</span>
        <input id="asOptAutoFire" type="checkbox" ${s.autoFire ? 'checked' : ''} />
      </label>
      <label class="setting-row setting-slider-row">
        <span>Прозрачность кнопок боя (${Math.round((typeof s.hudOpacity === 'number' ? s.hudOpacity : 1) * 100)}%)</span>
        <input id="asOptHudOpacity" type="range" min="0.25" max="1" step="0.05" value="${typeof s.hudOpacity === 'number' ? s.hudOpacity : 1}" />
      </label>
      <div class="setting-row">
        <span>Цвет прицела</span>
        <div class="as-color-dots">
          ${['#E8E2CF', '#C9A45C', '#8A9A5B', '#B8523A', '#7FA8B8'].map(c => `
            <button class="as-color-dot ${s.crosshairColor === c ? 'active' : ''}" data-ch-col="${c}" style="background:${c}"></button>`).join('')}
        </div>
      </div>
      <div class="as-settings-btns">
        <button id="btnAsOpenHudEd" class="as-primary-cta">Настроить кнопки боя (HUD)</button>
      </div>
    </div>`;

    $('asOptSens').addEventListener('input', e => { as.settings.sensitivity = parseFloat(e.target.value) || 1.0; hostApi.scheduleSave(); });
    $('asOptAutoFire').addEventListener('change', e => { as.settings.autoFire = !!e.target.checked; hostApi.scheduleSave(); });
    const asHudOp = $('asOptHudOpacity');
    if (asHudOp) asHudOp.addEventListener('input', e => { as.settings.hudOpacity = parseFloat(e.target.value) || 1; applyHudOpacity(); hostApi.scheduleSave(); });
    applyHudOpacity();
    body.querySelectorAll('[data-ch-col]').forEach(btn => btn.addEventListener('click', () => { as.settings.crosshairColor = btn.dataset.chCol; hostApi.scheduleSave(); renderSubModal(); }));
    $('btnAsOpenHudEd').addEventListener('click', () => {
      closeSubModal();
      if (subMode !== 'match') startMatch();
      if (window.HudEditor) window.HudEditor.openEditor('acestrike', 'acestrike');
    });
  }

  function renderPauseModal(body) {
    body.innerHTML = `<div class="as-pause-stack">
      <div class="as-pause-score">СЧЁТ: <b style="color:#7FA8B8">${blueScore}</b> — <b style="color:#B8523A">${redScore}</b> • Твои фраги: <b>${matchKills}</b></div>
      <button id="btnAsResume" class="as-primary-cta">Продолжить бой</button>
      <button id="btnAsPauseSettings" class="as-sec-btn">Настройки прицела</button>
      <button id="btnAsPauseRestart" class="as-sec-btn">Перезапустить матч</button>
      <button id="btnAsExitToLobby" class="as-danger-btn">Выйти в лобби AceStrike</button>
    </div>`;
    $('btnAsResume').addEventListener('click', () => { window.GameAudio.playClick(); closeSubModal(); });
    $('btnAsPauseSettings').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('settings'); });
    $('btnAsPauseRestart').addEventListener('click', () => { window.GameAudio.playClick(); startMatch(); });
    $('btnAsExitToLobby').addEventListener('click', () => { window.GameAudio.playClick(); returnToLobby(); });
  }

  function renderMatchEndModal(body, extra) {
    body.innerHTML = `<div class="as-pause-stack">
      <div class="as-end-banner ${extra.won ? 'is-win' : 'is-lose'}">
        <strong>${extra.won ? 'СИНЯЯ КОМАНДА ПОБЕДИЛА!' : 'ПОРАЖЕНИЕ — В СЛЕДУЮЩИЙ РАЗ ПОБЕДИШЬ!'}</strong>
        <span>Счёт: ${blueScore} : ${redScore} • Убийств: ${matchKills} • Смертей: ${matchDeaths}</span>
      </div>
      <div class="as-end-rewards">
        <span>+${fmt(extra.rewardCoins)} монет</span>
        <span>+${extra.rewardGems} кристаллов</span>
      </div>
      <button id="btnAsPlayAgain" class="as-primary-cta">Играть снова</button>
      <button id="btnAsBackLobbyEnd" class="as-sec-btn">В лобби AceStrike</button>
    </div>`;
    $('btnAsPlayAgain').addEventListener('click', () => { window.GameAudio.playClick(); startMatch(); });
    $('btnAsBackLobbyEnd').addEventListener('click', () => { window.GameAudio.playClick(); returnToLobby(); });
  }

  /* ==================== INPUT BINDINGS ==================== */
  function bindInputs() {
    $('btnAsPlay').addEventListener('click', () => { window.GameAudio.unlock(); window.GameAudio.playClick(); startMatch(); });
    $('btnAsShop').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('shop'); });
    $('btnAsInventory').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('inventory'); });
    $('btnAsSkins').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('skins'); });
    $('btnAsCases').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('cases'); });
    $('btnAsSettings').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('settings'); });
    $('btnAsExit').addEventListener('click', () => { window.GameAudio.playClick(); if (hostApi) hostApi.returnToHub(); });
    $('btnAsLobbyShopCoins').addEventListener('click', () => { window.GameAudio.playClick(); shopTab = 'currency'; openSubModal('shop'); });
    $('btnAsLobbyShopGems').addEventListener('click', () => { window.GameAudio.playClick(); shopTab = 'currency'; openSubModal('shop'); });

    $('btnAsCycleMap').addEventListener('click', () => {
      window.GameAudio.playClick();
      openSubModal('maps');
    });
    $('btnAsCycleMode').addEventListener('click', () => {
      window.GameAudio.playClick();
      const as = getAsState();
      const idx = Data.MODES.findIndex(m => m.id === as.selectedMode);
      as.selectedMode = Data.MODES[(idx + 1) % Data.MODES.length].id;
      hostApi.scheduleSave(); updateLobbyHud();
    });

    $('btnAsSubClose').addEventListener('click', () => { window.GameAudio.playClick(); closeSubModal(); });
    $('btnAsRevealClaim').addEventListener('click', () => {
      window.GameAudio.playCoin();
      $('asCaseRevealOverlay').classList.add('hidden');
      const w = $('asCaseRouletteWrap');
      if (w) w.classList.add('hidden');
      renderSubModal();
    });

    const lobbyTouch = $('asLobbyTouch');
    if (lobbyTouch) {
      lobbyTouch.addEventListener('pointerdown', e => {
        if (subMode !== 'lobby' || activeModal) return;
        lobbyDrag.active = true; lobbyDrag.id = e.pointerId; lobbyDrag.lastX = e.clientX;
      });
    }

    const bindTap = (id, fn) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(e); });
    };
    bindTap('btnAsPause', () => { window.GameAudio.playClick(); openSubModal('pause'); });
    bindTap('btnAsSlot1', () => switchSlot('primary'));
    bindTap('btnAsSlot2', () => switchSlot('secondary'));
    bindTap('btnAsSlot3', () => switchSlot('knife'));
    bindTap('btnAsSlot4', () => switchSlot('grenade'));
    bindTap('btnAsInspect', () => triggerInspect());
    bindTap('btnAsReload', () => startReload());
    bindTap('btnAsScope', () => {
      if (pl.slot === 'knife' || pl.slot === 'grenade') return;
      pl.ads = !pl.ads;
      window.GameAudio.playClick();
      updateMatchHudValues();
    });
    bindTap('btnAsCrouch', () => {
      pl.crouch = !pl.crouch;
      window.GameAudio.playClick();
      updateMatchHudValues();
    });
    bindTap('btnAsBuyMenu', () => { window.GameAudio.playClick(); openBuyMenu(); });
    bindTap('btnAsBombAction', () => { togglePlayerBombAction(); });
    bindTap('btnAsSkipRound', () => { skipDefuseRoundSpectate(); });
    $('btnAsJump').addEventListener('pointerdown', e => {
      e.preventDefault();
      if (pl.onGround && pl.alive) { pl.vy = 8.8; pl.onGround = false; pl.crouch = false; }
    });

    const btnFire = $('btnAsFire');
    if (btnFire) {
      btnFire.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        fireHold.active = true; fireHold.id = e.pointerId;
        fireHold.lastX = e.clientX; fireHold.lastY = e.clientY;
        try { btnFire.setPointerCapture(e.pointerId); } catch (_) {}
        firePlayerWeapon();
      });
    }

    const joyZone = $('asJoystickZone');
    const joyKnob = $('asJoystickKnob');
    const setJoyFromPoint = (cx, cy) => {
      const rect = joyZone.getBoundingClientRect();
      const ox = rect.left + rect.width * 0.5, oy = rect.top + rect.height * 0.5;
      const maxR = rect.width * 0.38;
      let dx = cx - ox, dy = cy - oy;
      const d = Math.hypot(dx, dy);
      if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
      joy.dx = dx / maxR; joy.dy = dy / maxR;
      if (joyKnob) joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    if (joyZone) {
      joyZone.addEventListener('pointerdown', e => {
        e.preventDefault(); joy.active = true; joy.id = e.pointerId;
        try { joyZone.setPointerCapture(e.pointerId); } catch (_) {}
        setJoyFromPoint(e.clientX, e.clientY);
      });
    }

    const lookLayer = $('asTouchLayer');
    if (lookLayer) {
      lookLayer.addEventListener('pointerdown', e => {
        if (subMode !== 'match' || activeModal) return;
        e.preventDefault();
        lookDrag.active = true; lookDrag.id = e.pointerId;
        lookDrag.lastX = e.clientX; lookDrag.lastY = e.clientY;
        try { lookLayer.setPointerCapture(e.pointerId); } catch (_) {}
      });
    }

    window.addEventListener('pointermove', e => {
      if (!active) return;
      if (lobbyDrag.active && e.pointerId === lobbyDrag.id) {
        lobbyYaw += (e.clientX - lobbyDrag.lastX) * 0.011;
        lobbyDrag.lastX = e.clientX;
      }
      if (joy.active && e.pointerId === joy.id) setJoyFromPoint(e.clientX, e.clientY);
      const as = getAsState();
      const sens = ((as.settings && as.settings.sensitivity) || 1.0) * (pl.ads ? 0.0024 : 0.0052);
      if (lookDrag.active && e.pointerId === lookDrag.id) {
        pl.yaw -= (e.clientX - lookDrag.lastX) * sens;
        pl.pitch = Math.max(-1.18, Math.min(1.18, pl.pitch - (e.clientY - lookDrag.lastY) * sens));
        lookDrag.lastX = e.clientX; lookDrag.lastY = e.clientY;
      }
      if (fireHold.active && e.pointerId === fireHold.id) {
        pl.yaw -= (e.clientX - fireHold.lastX) * sens;
        pl.pitch = Math.max(-1.18, Math.min(1.18, pl.pitch - (e.clientY - fireHold.lastY) * sens));
        fireHold.lastX = e.clientX; fireHold.lastY = e.clientY;
      }
    });

    const endPtr = e => {
      if (lobbyDrag.active && e.pointerId === lobbyDrag.id) lobbyDrag.active = false;
      if (joy.active && e.pointerId === joy.id) {
        joy.active = false; joy.dx = 0; joy.dy = 0;
        if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
      }
      if (lookDrag.active && e.pointerId === lookDrag.id) lookDrag.active = false;
      if (fireHold.active && e.pointerId === fireHold.id) fireHold.active = false;
    };
    window.addEventListener('pointerup', endPtr);
    window.addEventListener('pointercancel', endPtr);
    window.addEventListener('lostpointercapture', endPtr);

    window.addEventListener('keydown', e => {
      if (!active || subMode !== 'match') return;
      keys[e.code] = true;
      if (e.code === 'KeyR') startReload();
      if (e.code === 'KeyF') triggerInspect();
      if (e.code === 'KeyG') { if (pl.slot !== 'grenade') switchSlot('grenade'); else cycleActiveGrenade(); }
      if (e.code === 'Digit1') switchSlot('primary');
      if (e.code === 'Digit2') switchSlot('secondary');
      if (e.code === 'Digit3') switchSlot('knife');
      if (e.code === 'Digit4') switchSlot('grenade');
      if (e.code === 'Space' && pl.onGround && pl.alive) { pl.vy = 8.8; pl.onGround = false; }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
  }

  /* ==================== PUBLIC MODULE API ==================== */
  function init(api) {
    hostApi = api; bindInputs();
    if (window.AceStrikeMarket) {
      window.AceStrikeMarket.init({
        getAsState,
        getHostApi: () => hostApi,
        getPlayerId: () => { const st = hostApi && hostApi.getState ? hostApi.getState() : null; return st ? (st.playerId || '') : ''; },
        getPlayerNick: () => getPlayerNick(),
        fmt,
        onInventoryChanged: () => { if (hostApi && hostApi.scheduleSave) hostApi.scheduleSave(); updateLobbyHud(); },
        rerenderModal: () => { if (activeModal === 'shop' && shopTab === 'market') renderSubModal(); },
        openCases: () => { shopTab = 'cases'; renderSubModal(); }
      });
    }
  }

  function start() {
    active = true; subMode = 'lobby'; activeModal = null;
    syncScreenVisibility();
    updateLobbyHud();
    try { if (window.AceStrikeMarket) window.AceStrikeMarket.checkPayouts(); } catch (e) {}
    try { ensureRendererAssets(); } catch (e) { console.error('AceStrike assets error:', e); }
  }

  function ensureMatchForHudEdit() {
    if (!active) start();
    if (subMode !== 'match') startMatch();
  }

  function stop() {
    active = false; fireHold.active = false; joy.active = false;
    lookDrag.active = false; lobbyDrag.active = false;
    closeSubModal(); syncScreenVisibility();
  }

  function handleBack() {
    if (!active) return false;
    if (pendingReveal) { $('asCaseRevealOverlay').classList.add('hidden'); pendingReveal = null; return true; }
    if (activeModal) { closeSubModal(); return true; }
    if (subMode === 'match') { openSubModal('pause'); return true; }
    return false;
  }

  function updateHud() {
    if (!active) return;
    if (subMode === 'lobby') updateLobbyHud();
    else updateMatchHudValues();
  }

  return {
    createDefaultState: Data.createDefaultState,
    init, start, stop, updateAndRender, handleBack, updateHud, ensureMatchForHudEdit,
    isActive: () => active
  };
})();
