/* AceStrike 3D — Tactical 3D First-Person Shooter (Lobby, 5v5/FFA Combat, Inventory, Skins, Cases, Shop & Radar) */
window.AceStrikeGame = (function () {
  const Data = window.AceStrikeData;
  const W3D = window.AceStrikeWorld3D;
  const { Mat4, hexToRgb } = window.Engine3D;
  const $ = id => document.getElementById(id);

  let hostApi = null;
  let active = false;
  let subMode = 'lobby'; // 'lobby' | 'match'
  let activeModal = null; // null | 'inventory' | 'skins' | 'cases' | 'shop' | 'settings' | 'pause' | 'matchEnd'

  // Modal UI state
  let invTab = 'weapons'; // 'weapons' | 'skins' | 'grenades' | 'other'
  let invSelectedWeapon = 'm4a1';
  let invSelectedSkin = 'cyber_blue';
  let skinsTab = 'chars'; // 'chars' | 'weapons' | 'gloves' | 'knives'
  let skinsSelectedId = 'specops_blue';
  let selectedCaseId = 'common_case';
  let shopTab = 'currency'; // 'currency' | 'skins' | 'bundles' | 'premium'
  let caseSpinning = false;
  let pendingReveal = null;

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
  let grenades3d = [];
  let particles = [];

  // FPS Player State
  const pl = {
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
    slot: 'primary', // 'primary' | 'secondary' | 'knife'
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
    hitmarkerTimer: 0,
    hitmarkerHead: false,
    knifeSwing: 0,
    grenadesLeft: 2,
    spawnProtect: 2.0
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
    if (!Array.isArray(as.ownedWeapons) || as.ownedWeapons.length === 0) as.ownedWeapons = def.ownedWeapons.slice();
    if (!Array.isArray(as.ownedWeaponSkins) || as.ownedWeaponSkins.length === 0) as.ownedWeaponSkins = def.ownedWeaponSkins.slice();
    if (!as.weaponSkinMap || typeof as.weaponSkinMap !== 'object') as.weaponSkinMap = Object.assign({}, def.weaponSkinMap);
    if (!Array.isArray(as.ownedChars) || as.ownedChars.length === 0) as.ownedChars = def.ownedChars.slice();
    if (!Array.isArray(as.ownedGloves) || as.ownedGloves.length === 0) as.ownedGloves = def.ownedGloves.slice();
    if (!Array.isArray(as.ownedKnives) || as.ownedKnives.length === 0) as.ownedKnives = def.ownedKnives.slice();
    if (!as.settings || typeof as.settings !== 'object') as.settings = Object.assign({}, def.settings);
    if (!as.equippedPrimary) as.equippedPrimary = 'm4a1';
    if (!as.equippedSecondary) as.equippedSecondary = 'glock';
    if (!as.equippedChar) as.equippedChar = 'specops_blue';
    if (!as.equippedGlove) as.equippedGlove = 'glv_neon_blue';
    if (!as.equippedKnife) as.equippedKnife = 'knf_bayonet';
    if (!as.selectedMap) as.selectedMap = 'dust_citadel';
    if (!as.selectedMode) as.selectedMode = 'tdm';
    return as;
  }

  function fmt(n) {
    return Math.floor(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function getActiveWeaponId() {
    const as = getAsState();
    if (pl.slot === 'secondary') return as.equippedSecondary || 'glock';
    return as.equippedPrimary || 'm4a1';
  }

  function getWeaponSkinFor(weaponId) {
    const as = getAsState();
    const mapped = as.weaponSkinMap && as.weaponSkinMap[weaponId];
    if (mapped && as.ownedWeaponSkins.includes(mapped)) return mapped;
    const def = Data.getWeaponById(weaponId).defaultSkin;
    return as.ownedWeaponSkins.includes(def) ? def : 'tactical_dark';
  }

  function ensureRendererAssets() {
    const renderer = hostApi && hostApi.getRenderer();
    if (!renderer) return null;
    if (!commonProps) commonProps = W3D.buildCommonProps(renderer);
    if (!lobbyStageMesh) lobbyStageMesh = W3D.buildLobbyStage(renderer);
    if (!botRigBlue) botRigBlue = W3D.buildSoldierRig(renderer, 'blue_bot', 'm4a1', 'cyber_blue');
    if (!botRigRed) botRigRed = W3D.buildSoldierRig(renderer, 'red_bot', 'ak47', 'crimson_fury');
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
    const key = `${pl.slot}|${wId}|${skId}|${as.equippedGlove}|${as.equippedKnife}`;
    if (!fpCache[key]) {
      fpCache[key] = W3D.buildFirstPersonViewmodel(renderer, pl.slot, wId, skId, as.equippedGlove, as.equippedKnife);
    }
    return fpCache[key];
  }

  function getOrBuildMap(renderer, mapId) {
    if (!mapCache[mapId]) {
      mapCache[mapId] = W3D.buildMap(renderer, mapId);
    }
    return mapCache[mapId];
  }

  /* ==================== COLLISION & 3D RAYCASTING ==================== */
  function pointInBox2D(x, z, r, b) {
    return x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ;
  }

  function moveWithCollisions(ent, dx, dz, radius, feetY) {
    const S = curMap.size - 1.2;
    let nx = Math.max(-S, Math.min(S, ent.x + dx));
    let nz = Math.max(-S, Math.min(S, ent.z + dz));
    const cols = curMap.colliders;
    // Slide X
    let hitX = false;
    for (let i = 0; i < cols.length; i++) {
      const b = cols[i];
      if (feetY >= b.maxY - 0.15) continue;
      if (pointInBox2D(nx, ent.z, radius, b)) { hitX = true; break; }
    }
    if (!hitX) ent.x = nx;
    // Slide Z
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

  function hasLineOfSight(x1, y1, z1, x2, y2, z2) {
    const vx = x2 - x1, vy = y2 - y1, vz = z2 - z1;
    const dist = Math.hypot(vx, vy, vz);
    if (dist < 0.1) return true;
    const hit = raycastWorld(x1, y1, z1, vx / dist, vy / dist, vz / dist, dist);
    return hit >= dist - 0.25;
  }

  /* ==================== MATCH LIFECYCLE & BOTS ==================== */
  function pickSpawn(team) {
    const list = team === 'blue' ? curMap.blueSpawns : curMap.redSpawns;
    const sp = list[Math.floor(Math.random() * list.length)];
    return { x: sp.x + (Math.random() - 0.5) * 2.5, z: sp.z + (Math.random() - 0.5) * 2.5 };
  }

  function resetPlayerForSpawn() {
    const as = getAsState();
    const sp = pickSpawn('blue');
    pl.x = sp.x; pl.y = 0; pl.z = sp.z; pl.vy = 0;
    pl.yaw = Math.PI; // Look toward +Z (mid/red base)
    pl.pitch = 0;
    pl.hp = 100;
    pl.armor = as.vip ? 100 : 100;
    pl.crouch = false;
    pl.ads = false;
    pl.alive = true;
    pl.reloading = false;
    pl.reloadTimer = 0;
    pl.fireCooldown = 0.2;
    pl.spawnProtect = 2.0;
    pl.slot = 'primary';
    const w1 = Data.getWeaponById(as.equippedPrimary);
    const w2 = Data.getWeaponById(as.equippedSecondary);
    pl.ammo.primary = w1.magSize;
    pl.reserve.primary = w1.reserve;
    pl.ammo.secondary = w2.magSize;
    pl.reserve.secondary = w2.reserve;
    pl.grenadesLeft = Math.min(3, Math.max(1, as.grenades || 2));
    updateMatchHudValues();
  }

  function spawnBots() {
    const as = getAsState();
    const isFfa = as.selectedMode === 'ffa';
    bots = [];
    const totalBlue = isFfa ? 0 : 4;
    const totalRed = isFfa ? 7 : 5;
    for (let i = 0; i < totalBlue; i++) {
      const sp = pickSpawn('blue');
      bots.push({
        id: 'bot_b_' + i,
        name: Data.BOT_NAMES_BLUE[i % Data.BOT_NAMES_BLUE.length],
        team: 'blue',
        x: sp.x, y: 0, z: sp.z, yaw: Math.PI,
        hp: 100, alive: true, respawnTimer: 0,
        wpIdx: Math.floor(Math.random() * curMap.waypoints.length),
        fireCd: 0.6 + Math.random() * 0.8,
        strafeDir: Math.random() < 0.5 ? -1 : 1,
        strafeTimer: 1.5,
        walkCycle: Math.random() * 6,
        hitFlash: 0,
        muzzleTimer: 0,
        weaponName: i % 2 === 0 ? 'M4A1' : 'Famas'
      });
    }
    for (let i = 0; i < totalRed; i++) {
      const sp = pickSpawn('red');
      bots.push({
        id: 'bot_r_' + i,
        name: Data.BOT_NAMES_RED[i % Data.BOT_NAMES_RED.length],
        team: 'red',
        x: sp.x, y: 0, z: sp.z, yaw: 0,
        hp: 100, alive: true, respawnTimer: 0,
        wpIdx: Math.floor(Math.random() * curMap.waypoints.length),
        fireCd: 0.6 + Math.random() * 0.9,
        strafeDir: Math.random() < 0.5 ? -1 : 1,
        strafeTimer: 1.5,
        walkCycle: Math.random() * 6,
        hitFlash: 0,
        muzzleTimer: 0,
        weaponName: i % 3 === 0 ? 'AK-47' : i % 3 === 1 ? 'P90' : 'AWP'
      });
    }
  }

  function startMatch() {
    const renderer = ensureRendererAssets();
    if (!renderer) return;
    const as = getAsState();
    const modeDef = Data.getModeById(as.selectedMode);
    curMap = getOrBuildMap(renderer, as.selectedMap);
    subMode = 'match';
    activeModal = null;
    matchPaused = false;
    matchEnded = false;
    blueScore = 0;
    redScore = 0;
    matchKills = 0;
    matchDeaths = 0;
    killStreak = 0;
    killStreakTimer = 0;
    matchTimeLeft = modeDef.durationSec;
    killFeed = [];
    tracers = [];
    grenades3d = [];
    particles = [];
    resetPlayerForSpawn();
    spawnBots();
    ['asSubBackdrop', 'asCaseRevealOverlay', 'asRespawnOverlay', 'asSniperScope', 'asStreakBanner'].forEach(id => {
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
    matchPaused = false;
    fireHold.active = false;
    joy.active = false;
    pl.ads = false;
    ['asSubBackdrop', 'asCaseRevealOverlay', 'asRespawnOverlay', 'asSniperScope', 'asStreakBanner'].forEach(id => {
      const el = $(id);
      if (el) el.classList.add('hidden');
    });
    syncScreenVisibility();
    updateLobbyHud();
  }

  /* ==================== COMBAT: SHOOTING, RELOAD, GRENADES, DAMAGE ==================== */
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
      row.appendChild(kSpan);
      row.appendChild(wSpan);
      row.appendChild(vSpan);
      box.appendChild(row);
    });
  }

  function spawnSparkParticles(x, y, z, colorHex, count, speed) {
    const rgb = hexToRgb(colorHex);
    const spd = speed || 5.2;
    for (let i = 0; i < count; i++) {
      if (particles.length > 200) particles.shift();
      particles.push({
        x, y, z,
        vx: (Math.random() - 0.5) * spd,
        vy: 1.0 + Math.random() * spd * 0.7,
        vz: (Math.random() - 0.5) * spd,
        r: rgb[0], g: rgb[1], b: rgb[2],
        size: 10 + Math.random() * 14,
        life: 0.35 + Math.random() * 0.35
      });
    }
  }

  function spawnTracer(x1, y1, z1, x2, y2, z2, colorHex) {
    tracers.push({ x1, y1, z1, x2, y2, z2, life: 0.09, color: colorHex || '#FEF08A' });
    if (tracers.length > 26) tracers.shift();
  }

  function startReload() {
    if (pl.slot === 'knife' || pl.reloading || !pl.alive) return;
    const wDef = Data.getWeaponById(getActiveWeaponId());
    if (pl.ammo[pl.slot] >= wDef.magSize || pl.reserve[pl.slot] <= 0) return;
    pl.reloading = true;
    pl.reloadTotal = wDef.reloadTime;
    pl.reloadTimer = wDef.reloadTime;
    pl.ads = false;
    window.GameAudio.playReload();
    updateMatchHudValues();
  }

  function switchSlot(newSlot) {
    if (pl.slot === newSlot) return;
    pl.slot = newSlot;
    pl.reloading = false;
    pl.reloadTimer = 0;
    pl.ads = false;
    pl.fireCooldown = 0.16;
    window.GameAudio.playClick();
    updateMatchHudValues();
  }

  function getPlayerEyePos() {
    return [pl.x, pl.y + (pl.crouch ? 1.24 : 1.68), pl.z];
  }

  function getForwardVec(yaw, pitch) {
    const cp = Math.cos(pitch);
    return [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
  }

  function rewardKill(headshot) {
    const as = getAsState();
    const mult = as.vip ? 2 : 1;
    const coinGain = (headshot ? 150 : 100) * mult;
    as.coins = Math.floor((as.coins || 0) + coinGain);
    as.kills = (as.kills || 0) + 1;
    matchKills += 1;
    killStreak += 1;
    killStreakTimer = 5.5;
    if (headshot) {
      as.gems = Math.floor((as.gems || 0) + 1);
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
    if (hostApi) hostApi.scheduleSave();
  }

  function damageBot(bot, dmg, attackerName, attackerTeam, weaponName, headshot) {
    if (!bot.alive) return;
    bot.hp -= dmg;
    bot.hitFlash = 0.16;
    spawnSparkParticles(bot.x, bot.y + (headshot ? 1.9 : 1.3), bot.z, headshot ? '#FEF08A' : '#EF4444', headshot ? 14 : 8, 5.5);
    if (bot.hp <= 0) {
      bot.alive = false;
      bot.respawnTimer = 3.2;
      spawnSparkParticles(bot.x, bot.y + 1.2, bot.z, bot.team === 'red' ? '#EF4444' : '#38BDF8', 18, 6.5);
      pushKillFeed(attackerName, attackerTeam, weaponName, bot.name, bot.team, headshot);
      if (attackerTeam === 'blue') blueScore += 1;
      else redScore += 1;
      if (attackerName === getPlayerNick()) {
        rewardKill(headshot);
      }
      checkMatchEndCondition();
      updateMatchHudValues();
    }
  }

  function damagePlayer(dmg, attackerName, attackerTeam, weaponName) {
    if (!pl.alive || pl.spawnProtect > 0 || matchEnded) return;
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
      pl.respawnTimer = 3.0;
      killStreak = 0;
      matchDeaths += 1;
      const as = getAsState();
      as.deaths = (as.deaths || 0) + 1;
      redScore += 1;
      pushKillFeed(attackerName, attackerTeam, weaponName, getPlayerNick(), 'blue', false);
      checkMatchEndCondition();
    }
    updateMatchHudValues();
  }

  function getPlayerNick() {
    const st = hostApi ? hostApi.getState() : null;
    return (st && st.nickname) ? st.nickname : 'Игрок';
  }

  function firePlayerWeapon() {
    if (!pl.alive || pl.reloading || pl.fireCooldown > 0 || matchPaused || matchEnded) return;
    const as = getAsState();

    // Melee Knife Attack
    if (pl.slot === 'knife') {
      const knf = Data.getKnifeById(as.equippedKnife);
      pl.fireCooldown = 0.45;
      pl.knifeSwing = 0.28;
      window.GameAudio.playGunshot('knife');
      const eye = getPlayerEyePos();
      const fwd = getForwardVec(pl.yaw, pl.pitch);
      for (let i = 0; i < bots.length; i++) {
        const b = bots[i];
        if (!b.alive || b.team === 'blue') continue;
        const dx = b.x - eye[0], dy = (b.y + 1.3) - eye[1], dz = b.z - eye[2];
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 3.4) {
          const dot = (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / Math.max(0.01, dist);
          if (dot > 0.55) {
            pl.hitmarkerTimer = 0.22;
            pl.hitmarkerHead = true;
            window.GameAudio.playHitmarker(true);
            damageBot(b, knf.damage, getPlayerNick(), 'blue', knf.name, false);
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
    pl.recoilKick = Math.min(0.16, pl.recoilKick + (wDef.type === 'sniper' ? 0.14 : 0.055));
    pl.recoilPitch = Math.min(0.14, pl.recoilPitch + wDef.recoil * (pl.ads ? 0.55 : 1.0));
    pl.muzzleTimer = 0.06;
    window.GameAudio.playGunshot(wDef.sound);

    const eye = getPlayerEyePos();
    const spreadBase = pl.ads ? wDef.adsSpread : wDef.spread * (pl.crouch ? 0.65 : 1.0);
    const sx = (Math.random() - 0.5) * spreadBase * 2;
    const sy = (Math.random() - 0.5) * spreadBase * 2;
    const fwd = getForwardVec(pl.yaw + sx, pl.pitch + sy);

    const maxRange = wDef.range * 1.15;
    const wallDist = raycastWorld(eye[0], eye[1], eye[2], fwd[0], fwd[1], fwd[2], maxRange);

    let hitBot = null;
    let hitDist = wallDist;
    let hitHead = false;

    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      if (!b.alive) continue;
      if (as.selectedMode === 'tdm' && b.team === 'blue') continue;

      // Head hitbox (y: 1.72..2.22, r: 0.34)
      const headBox = {
        minX: b.x - 0.36, maxX: b.x + 0.36,
        minY: b.y + 1.70, maxY: b.y + 2.26,
        minZ: b.z - 0.36, maxZ: b.z + 0.36
      };
      const tH = rayIntersectsBox(eye[0], eye[1], eye[2], fwd[0], fwd[1], fwd[2], headBox, hitDist);
      if (tH > 0 && tH < hitDist) {
        hitDist = tH;
        hitBot = b;
        hitHead = true;
        continue;
      }
      // Torso/Legs hitbox
      const bodyBox = {
        minX: b.x - 0.48, maxX: b.x + 0.48,
        minY: b.y + 0.05, maxY: b.y + 1.74,
        minZ: b.z - 0.48, maxZ: b.z + 0.48
      };
      const tB = rayIntersectsBox(eye[0], eye[1], eye[2], fwd[0], fwd[1], fwd[2], bodyBox, hitDist);
      if (tB > 0 && tB < hitDist) {
        hitDist = tB;
        hitBot = b;
        hitHead = false;
      }
    }

    const endX = eye[0] + fwd[0] * hitDist;
    const endY = eye[1] + fwd[1] * hitDist;
    const endZ = eye[2] + fwd[2] * hitDist;
    const sk = Data.getSkinById(getWeaponSkinFor(wId));
    const rightX = Math.cos(pl.yaw);
    const rightZ = -Math.sin(pl.yaw);
    spawnTracer(
      eye[0] + rightX * 0.22 + fwd[0] * 0.65,
      eye[1] - 0.16 + fwd[1] * 0.65,
      eye[2] + rightZ * 0.22 + fwd[2] * 0.65,
      endX, endY, endZ,
      sk.neon ? sk.accent : '#FEF08A'
    );

    if (hitBot) {
      const dmg = Math.round(wDef.damage * (hitHead ? 2.0 : 1.0));
      pl.hitmarkerTimer = 0.22;
      pl.hitmarkerHead = hitHead;
      window.GameAudio.playHitmarker(hitHead);
      damageBot(hitBot, dmg, getPlayerNick(), 'blue', wDef.name, hitHead);
    } else if (wallDist < maxRange) {
      spawnSparkParticles(endX, endY, endZ, '#FEF3C7', 6, 3.6);
    }

    if (pl.ammo[pl.slot] <= 0 && pl.reserve[pl.slot] > 0) {
      startReload();
    }
    updateMatchHudValues();
  }

  function throwGrenade() {
    if (!pl.alive || pl.grenadesLeft <= 0 || matchPaused || matchEnded) return;
    pl.grenadesLeft -= 1;
    const as = getAsState();
    if (as.grenades > 0) as.grenades -= 1;
    const eye = getPlayerEyePos();
    const fwd = getForwardVec(pl.yaw, pl.pitch + 0.18);
    grenades3d.push({
      x: eye[0] + fwd[0] * 0.6,
      y: eye[1] - 0.1,
      z: eye[2] + fwd[2] * 0.6,
      vx: fwd[0] * 18,
      vy: fwd[1] * 18 + 3.8,
      vz: fwd[2] * 18,
      fuse: 1.75
    });
    window.GameAudio.playMount();
    updateMatchHudValues();
  }

  function checkMatchEndCondition() {
    if (matchEnded) return;
    const as = getAsState();
    const modeDef = Data.getModeById(as.selectedMode);
    if (blueScore >= modeDef.targetKills || redScore >= modeDef.targetKills || matchTimeLeft <= 0) {
      finishMatch();
    }
  }

  function finishMatch() {
    matchEnded = true;
    fireHold.active = false;
    pl.ads = false;
    const won = blueScore >= redScore;
    const as = getAsState();
    const mult = as.vip ? 2 : 1;
    const rewardCoins = (won ? 850 : 350) * mult + matchKills * 40;
    const rewardGems = won ? 12 : 4;
    as.coins = Math.floor((as.coins || 0) + rewardCoins);
    as.gems = Math.floor((as.gems || 0) + rewardGems);
    if (won) as.wins = (as.wins || 0) + 1;
    if (hostApi) {
      hostApi.saveNow();
      hostApi.refreshAll();
    }
    window.GameAudio.playHatch(won);
    openSubModal('matchEnd', { won, rewardCoins, rewardGems });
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
          b.hp = 100;
          b.alive = true;
          b.wpIdx = Math.floor(Math.random() * wps.length);
        }
        continue;
      }
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
      if (b.muzzleTimer > 0) b.muzzleTimer = Math.max(0, b.muzzleTimer - dt);
      if (b.fireCd > 0) b.fireCd -= dt;

      // Acquire nearest visible enemy target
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
        const tx = target.x - b.x;
        const tz = target.z - b.z;
        b.yaw = Math.atan2(tx, tz);
        // Tactical strafe during gunfight
        b.strafeTimer -= dt;
        if (b.strafeTimer <= 0) {
          b.strafeDir = -b.strafeDir;
          b.strafeTimer = 1.0 + Math.random() * 1.4;
        }
        const perpX = Math.cos(b.yaw) * b.strafeDir;
        const perpZ = -Math.sin(b.yaw) * b.strafeDir;
        const spd = 4.4;
        moveWithCollisions(b, perpX * spd * dt, perpZ * spd * dt, 0.55, 0);
        b.walkCycle += dt * 7.5;

        if (b.fireCd <= 0) {
          b.fireCd = 0.52 + Math.random() * 0.48;
          b.muzzleTimer = 0.08;
          spawnTracer(b.x, 1.42, b.z, target.x, target.y + 1.35, target.z, b.team === 'red' ? '#FB7185' : '#38BDF8');
          const hitChance = Math.max(0.18, 0.58 - bestDist * 0.011);
          if (Math.random() < hitChance) {
            const dmg = 11 + Math.floor(Math.random() * 11);
            if (target.isPlayer) {
              damagePlayer(dmg, b.name, b.team, b.weaponName);
            } else {
              damageBot(target.bot, dmg + 4, b.name, b.team, b.weaponName, Math.random() < 0.18);
            }
          }
        }
      } else {
        // Patrol toward waypoint
        const wp = wps[b.wpIdx % wps.length];
        const dx = wp.x - b.x;
        const dz = wp.z - b.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.2) {
          b.wpIdx = Math.floor(Math.random() * wps.length);
        } else {
          const spd = 6.2;
          const ox = b.x, oz = b.z;
          b.yaw = Math.atan2(dx, dz);
          moveWithCollisions(b, (dx / d) * spd * dt, (dz / d) * spd * dt, 0.55, 0);
          b.walkCycle += dt * 9.0;
          if (Math.hypot(b.x - ox, b.z - oz) < 0.02) {
            b.wpIdx = (b.wpIdx + 1) % wps.length;
          }
        }
      }
    }
  }

  /* ==================== MAIN UPDATE & 3D RENDER LOOP ==================== */
  function checkAutoFireTarget() {
    const as = getAsState();
    if (!as.settings || !as.settings.autoFire || !pl.alive || pl.slot === 'knife') return false;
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
    if (matchTimeLeft <= 0) {
      checkMatchEndCondition();
      return;
    }

    if (pl.spawnProtect > 0) pl.spawnProtect = Math.max(0, pl.spawnProtect - dt);
    if (pl.fireCooldown > 0) pl.fireCooldown = Math.max(0, pl.fireCooldown - dt);
    if (pl.muzzleTimer > 0) pl.muzzleTimer = Math.max(0, pl.muzzleTimer - dt);
    if (pl.hitFlash > 0) pl.hitFlash = Math.max(0, pl.hitFlash - dt);
    if (pl.hitmarkerTimer > 0) pl.hitmarkerTimer = Math.max(0, pl.hitmarkerTimer - dt);
    if (pl.knifeSwing > 0) pl.knifeSwing = Math.max(0, pl.knifeSwing - dt);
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

    // Killfeed decay
    let kfChanged = false;
    for (let i = killFeed.length - 1; i >= 0; i--) {
      killFeed[i].ttl -= dt;
      if (killFeed[i].ttl <= 0) {
        killFeed.splice(i, 1);
        kfChanged = true;
      }
    }
    if (kfChanged) renderKillFeed();

    // Player respawn or movement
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

      // Reload completion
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

      // Movement Input (Joystick + WASD)
      let inX = joy.active ? joy.dx : 0;
      let inY = joy.active ? joy.dy : 0;
      if (keys['KeyW'] || keys['ArrowUp']) inY -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) inY += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) inX -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) inX += 1;
      const mag = Math.hypot(inX, inY);
      if (mag > 1) { inX /= mag; inY /= mag; }

      const speed = (pl.crouch ? 5.2 : pl.ads ? 6.2 : 9.4) * (pl.slot === 'knife' ? 1.15 : 1.0);
      const fwdX = -Math.sin(pl.yaw), fwdZ = -Math.cos(pl.yaw);
      const rgtX = Math.cos(pl.yaw), rgtZ = -Math.sin(pl.yaw);
      const mx = (fwdX * (-inY) + rgtX * inX) * speed * dt;
      const mz = (fwdZ * (-inY) + rgtZ * inX) * speed * dt;
      if (mag > 0.06) {
        moveWithCollisions(pl, mx, mz, 0.56, pl.y);
        if (pl.onGround) pl.bobCycle += dt * (pl.crouch ? 6.5 : 10.5) * mag;
      }

      // Gravity & Jumping onto Crates
      pl.vy -= 23.0 * dt;
      pl.y += pl.vy * dt;
      const floorH = getFloorHeightAt(pl.x, pl.z, pl.y, 0.52);
      if (pl.y <= floorH) {
        pl.y = floorH;
        pl.vy = 0;
        pl.onGround = true;
      } else {
        pl.onGround = false;
      }

      // Smooth FOV interpolation for ADS/Sniper Zoom
      const wDef = Data.getWeaponById(getActiveWeaponId());
      const targetFov = (pl.ads && pl.slot !== 'knife') ? wDef.adsFov : 64;
      pl.fov += (targetFov - pl.fov) * Math.min(1, dt * 14);

      // Firing (Hold Fire or Auto-Fire)
      if (fireHold.active || keys['Space'] && false || checkAutoFireTarget()) {
        firePlayerWeapon();
      }
    }

    // Update 3D Grenades
    for (let i = grenades3d.length - 1; i >= 0; i--) {
      const g = grenades3d[i];
      g.fuse -= dt;
      g.vy -= 18 * dt;
      const nx = g.x + g.vx * dt;
      const nz = g.z + g.vz * dt;
      const ny = g.y + g.vy * dt;
      if (ny <= 0.18) {
        g.y = 0.18;
        g.vy = -g.vy * 0.45;
        g.vx *= 0.72;
        g.vz *= 0.72;
      } else {
        g.y = ny;
      }
      g.x = nx; g.z = nz;
      if (g.fuse <= 0) {
        window.GameAudio.playExplosion();
        spawnSparkParticles(g.x, g.y + 0.5, g.z, '#F97316', 28, 10.5);
        spawnSparkParticles(g.x, g.y + 0.8, g.z, '#FEF08A', 18, 7.5);
        for (let j = 0; j < bots.length; j++) {
          const b = bots[j];
          if (!b.alive) continue;
          const dist = Math.hypot(b.x - g.x, b.z - g.z);
          if (dist < 7.5) {
            const dmg = Math.round(115 * (1 - dist / 8.0));
            damageBot(b, dmg, getPlayerNick(), 'blue', 'Граната', false);
          }
        }
        grenades3d.splice(i, 1);
      }
    }

    // Update Tracers & Particles
    for (let i = tracers.length - 1; i >= 0; i--) {
      tracers[i].life -= dt;
      if (tracers[i].life <= 0) tracers.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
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

    // 2. Bots (Blue Allies + Red Enemies)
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
      const mx = (tr.x1 + tr.x2) * 0.5;
      const my = (tr.y1 + tr.y2) * 0.5;
      const mz = (tr.z1 + tr.z2) * 0.5;
      const dx = tr.x2 - tr.x1, dy = tr.y2 - tr.y1, dz = tr.z2 - tr.z1;
      const len = Math.hypot(dx, dy, dz);
      const yaw = Math.atan2(dx, dz);
      const pitch = -Math.asin(Math.max(-1, Math.min(1, dy / Math.max(0.01, len))));
      Mat4.fromTRS(matTemp, mx, my, mz, pitch, yaw, 0, 1, 1, Math.min(len, 22));
      renderer.drawMesh(commonProps.tracer, matTemp, 1, tr.color);
    }

    // 4. Flying 3D Grenades
    for (let i = 0; i < grenades3d.length; i++) {
      const g = grenades3d[i];
      Mat4.fromTRS(matTemp, g.x, g.y, g.z, timeSec * 8, timeSec * 6, 0, 1, 1, 1);
      renderer.drawMesh(commonProps.grenade, matTemp);
    }

    // 5. Particles
    renderer.drawParticles(particles);

    // 6. First-Person 3D Weapon Viewmodel (rendered cleanly on top of depth buffer!)
    const wDef = Data.getWeaponById(getActiveWeaponId());
    const hideForSniperScope = pl.ads && wDef.type === 'sniper' && pl.slot !== 'knife';
    if (pl.alive && !hideForSniperScope) {
      renderer.clearDepth();
      const fp = getFpViewmodel(renderer);
      const bobX = Math.cos(pl.bobCycle) * 0.014 * (pl.ads ? 0.2 : 1);
      const bobY = Math.abs(Math.sin(pl.bobCycle)) * 0.018 * (pl.ads ? 0.2 : 1);
      const adsShiftX = (pl.ads && pl.slot !== 'knife') ? -0.18 : 0;
      const adsShiftY = (pl.ads && pl.slot !== 'knife') ? 0.055 : 0;
      const reloadDip = pl.reloading ? Math.sin((pl.reloadTimer / Math.max(0.1, pl.reloadTotal)) * Math.PI) * -0.26 : 0;
      const knifeAnim = pl.knifeSwing > 0 ? Math.sin((pl.knifeSwing / 0.28) * Math.PI) * 0.55 : 0;

      // Camera-to-World Transform (position at eye, rotated by pl.yaw and effPitch)
      Mat4.fromTRS(matFp, eye[0], eye[1], eye[2], 0, pl.yaw, 0, 1, 1, 1);
      Mat4.fromTRS(matFpRot, 0, 0, 0, effPitch, 0, 0, 1, 1, 1);
      Mat4.multiply(matFp, matFp, matFpRot);
      Mat4.fromTRS(
        matChild,
        bobX + adsShiftX - knifeAnim * 0.28,
        -bobY + adsShiftY + reloadDip,
        pl.recoilKick - knifeAnim * 0.22,
        pl.recoilKick * 1.4 - (pl.reloading ? 0.45 : 0) - knifeAnim * 0.5,
        knifeAnim * 0.6,
        pl.reloading ? 0.35 : 0,
        1, 1, 1
      );
      Mat4.multiply(matTemp, matFp, matChild);
      renderer.drawMesh(fp.mesh, matTemp, fp.rainbow ? 2 : 0, fp.accent);

      if (pl.muzzleTimer > 0 && pl.slot !== 'knife') {
        Mat4.fromTRS(matChild, 0.22 + adsShiftX, -0.16 + adsShiftY, -1.25, 0, 0, timeSec * 30, 0.9, 0.9, 1.1);
        Mat4.multiply(matTemp, matFp, matChild);
        renderer.drawMesh(commonProps.muzzleFlash, matTemp);
      }
    }

    renderer.endFrame();
  }

  function updateAndRender(dt, timeSec) {
    if (!active) return;
    const renderer = ensureRendererAssets();
    if (!renderer) return;
    if (subMode === 'lobby') {
      renderLobby(renderer, dt, timeSec);
    } else {
      updateMatch(dt, timeSec);
      renderMatch(renderer, dt, timeSec);
    }
  }

  /* ==================== RADAR MINIMAP & DYNAMIC HUD ==================== */
  let lastClockSec = -1;
  function updateMatchClock() {
    const s = Math.ceil(matchTimeLeft);
    if (s === lastClockSec) return;
    lastClockSec = s;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    const el = $('asScoreTimer');
    if (el) el.textContent = `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function updateDynamicCrosshairAndFeedback() {
    const ch = $('asCrosshair');
    const as = getAsState();
    const wDef = Data.getWeaponById(getActiveWeaponId());
    const showScope = pl.alive && pl.ads && wDef.type === 'sniper' && pl.slot !== 'knife';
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
    if (dmgVig) {
      dmgVig.style.opacity = pl.hitFlash > 0 ? String(Math.min(0.85, pl.hitFlash * 2.4)) : '0';
    }
  }

  function drawRadarMinimap() {
    const canvas = $('asRadarCanvas');
    if (!canvas || !curMap) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const S = curMap.size;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(11, 19, 38, 0.88)';
    ctx.fillRect(0, 0, W, H);

    const toX = wx => ((wx + S) / (S * 2)) * W;
    const toY = wz => ((wz + S) / (S * 2)) * H;
    const scale = W / (S * 2);

    // Draw walls & crates
    ctx.fillStyle = 'rgba(148, 163, 184, 0.36)';
    for (let i = 0; i < curMap.colliders.length; i++) {
      const b = curMap.colliders[i];
      if (b.maxY < 1.2) continue;
      ctx.fillRect(toX(b.minX), toY(b.minZ), Math.max(2, (b.maxX - b.minX) * scale), Math.max(2, (b.maxZ - b.minZ) * scale));
    }

    // Bots
    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      if (!b.alive) continue;
      ctx.fillStyle = b.team === 'blue' ? '#38BDF8' : '#EF4444';
      ctx.beginPath();
      ctx.arc(toX(b.x), toY(b.z), 3.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player view cone + white arrow
    const px = toX(pl.x), py = toY(pl.z);
    const fx = -Math.sin(pl.yaw), fz = -Math.cos(pl.yaw);
    const ang = Math.atan2(fz, fx);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, 16, ang - 0.45, ang + 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(px, py, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function updateMatchHudValues() {
    const as = getAsState();
    if ($('asScoreBlue')) $('asScoreBlue').textContent = String(blueScore);
    if ($('asScoreRed')) $('asScoreRed').textContent = String(redScore);
    if ($('asHpVal')) $('asHpVal').textContent = String(Math.ceil(pl.hp));
    if ($('asArmorVal')) $('asArmorVal').textContent = String(Math.ceil(pl.armor));
    if ($('asHpFill')) $('asHpFill').style.width = Math.max(0, Math.min(100, pl.hp)) + '%';
    if ($('asArmorFill')) $('asArmorFill').style.width = Math.max(0, Math.min(100, pl.armor)) + '%';
    if ($('asGrenadeCount')) $('asGrenadeCount').textContent = String(pl.grenadesLeft);

    const ammoMain = $('asAmmoCurrent');
    const ammoRes = $('asAmmoReserve');
    if (pl.slot === 'knife') {
      if (ammoMain) ammoMain.textContent = '∞';
      if (ammoRes) ammoRes.textContent = 'НОЖ';
    } else if (pl.reloading) {
      if (ammoMain) ammoMain.textContent = '...';
      if (ammoRes) ammoRes.textContent = 'ПЕРЕЗ.';
    } else {
      if (ammoMain) ammoMain.textContent = String(pl.ammo[pl.slot]);
      if (ammoRes) ammoRes.textContent = '/ ' + String(pl.reserve[pl.slot]);
    }

    const pDef = Data.getWeaponById(as.equippedPrimary);
    const sDef = Data.getWeaponById(as.equippedSecondary);
    if ($('asSlot1Name')) $('asSlot1Name').textContent = pDef.name;
    if ($('asSlot2Name')) $('asSlot2Name').textContent = sDef.name;
    if ($('btnAsSlot1')) $('btnAsSlot1').classList.toggle('active', pl.slot === 'primary');
    if ($('btnAsSlot2')) $('btnAsSlot2').classList.toggle('active', pl.slot === 'secondary');
    if ($('btnAsSlot3')) $('btnAsSlot3').classList.toggle('active', pl.slot === 'knife');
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
      if (titleEl) titleEl.textContent = 'Инвентарь';
      if (iconEl) iconEl.innerHTML = window.GameIcons.get('caseBox');
      renderInventoryModal(body);
    } else if (activeModal === 'skins') {
      if (titleEl) titleEl.textContent = 'Скины';
      if (iconEl) iconEl.innerHTML = window.GameIcons.get('skinShirt');
      renderSkinsModal(body);
    } else if (activeModal === 'cases') {
      if (titleEl) titleEl.textContent = 'Кейсы';
      if (iconEl) iconEl.innerHTML = window.GameIcons.get('caseBox');
      renderCasesModal(body);
    } else if (activeModal === 'shop') {
      if (titleEl) titleEl.textContent = 'Магазин';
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

  /* 1. INVENTORY MODAL (Matches Reference Screenshot!) */
  function renderInventoryModal(body) {
    const as = getAsState();
    const tabs = [
      { id: 'weapons', label: 'Оружие', icon: 'rifle' },
      { id: 'skins', label: 'Скины', icon: 'skinShirt' },
      { id: 'grenades', label: 'Гранаты', icon: 'grenade' },
      { id: 'other', label: 'Прочее', icon: 'settings' }
    ];

    let gridHtml = '';
    let detailHtml = '';

    if (invTab === 'weapons') {
      const selW = Data.getWeaponById(invSelectedWeapon);
      const selSkinId = getWeaponSkinFor(selW.id);
      const owned = as.ownedWeapons.includes(selW.id);
      const isEq = as.equippedPrimary === selW.id || as.equippedSecondary === selW.id;

      gridHtml = `<div class="as-item-grid">${Data.WEAPONS.map(w => {
        const wOwned = as.ownedWeapons.includes(w.id);
        const wEq = as.equippedPrimary === w.id || as.equippedSecondary === w.id;
        const skId = wOwned ? getWeaponSkinFor(w.id) : w.defaultSkin;
        const rar = Data.RARITIES[w.rarity] || Data.RARITIES.common;
        return `<button class="as-grid-card ${w.id === selW.id ? 'selected' : ''} ${!wOwned ? 'locked' : ''}" data-inv-wpn="${w.id}" style="--rar-col:${rar.color}">
          ${wEq ? '<span class="as-card-tag">В БОЮ</span>' : !wOwned ? `<span class="as-card-tag is-price">${fmt(w.costCoins)}</span>` : ''}
          <div class="as-card-art">${Data.getWeaponSvg(w.id, skId)}</div>
          <div class="as-card-name">${w.name}</div>
        </button>`;
      }).join('')}</div>`;

      const rpmPct = Math.min(100, Math.round((selW.rpm / 900) * 100));
      const dmgPct = Math.min(100, Math.round((selW.damage / 110) * 100));
      detailHtml = `<div class="as-detail-panel">
        <div class="as-detail-title">${selW.name}</div>
        <div class="as-detail-sub">${selW.slot === 'primary' ? 'Основное оружие' : 'Пистолет'} • Скин: ${Data.getSkinById(selSkinId).name}</div>
        <div class="as-detail-preview">${Data.getWeaponSvg(selW.id, selSkinId)}</div>
        <div class="as-stats-list">
          <div class="as-stat-row"><span>Урон</span><div class="as-stat-bar"><div style="width:${dmgPct}%"></div></div></div>
          <div class="as-stat-row"><span>Скорострельность</span><div class="as-stat-bar"><div style="width:${rpmPct}%"></div></div></div>
          <div class="as-stat-row"><span>Точность</span><div class="as-stat-bar"><div style="width:${selW.accuracy}%"></div></div></div>
          <div class="as-stat-row"><span>Дальность</span><div class="as-stat-bar"><div style="width:${selW.range}%"></div></div></div>
        </div>
        <button id="btnAsInvAction" class="as-primary-cta ${isEq ? 'is-equipped' : ''}">
          ${isEq ? 'Экипировано' : owned ? 'Экипировать' : `Купить за ${fmt(selW.costCoins)} монет`}
        </button>
      </div>`;
    } else if (invTab === 'skins') {
      const selSk = Data.getSkinById(invSelectedSkin);
      const owned = as.ownedWeaponSkins.includes(selSk.id);
      const curW = Data.getWeaponById(as.equippedPrimary);
      const isApplied = getWeaponSkinFor(curW.id) === selSk.id;

      gridHtml = `<div class="as-item-grid">${Data.WEAPON_SKINS.map(sk => {
        const sOwned = as.ownedWeaponSkins.includes(sk.id);
        const rar = Data.RARITIES[sk.rarity] || Data.RARITIES.common;
        return `<button class="as-grid-card ${sk.id === selSk.id ? 'selected' : ''} ${!sOwned ? 'locked' : ''}" data-inv-skin="${sk.id}" style="--rar-col:${rar.color}">
          ${sOwned ? '' : `<span class="as-card-tag is-price">${sk.costGems > 0 && sk.costCoins === 0 ? sk.costGems + ' крист.' : fmt(sk.costCoins)}</span>`}
          <div class="as-card-art">${Data.getWeaponSvg(curW.id, sk.id)}</div>
          <div class="as-card-name">${sk.name}</div>
        </button>`;
      }).join('')}</div>`;

      detailHtml = `<div class="as-detail-panel">
        <div class="as-detail-title">${selSk.name}</div>
        <div class="as-detail-sub">Применяется на ${curW.name}</div>
        <div class="as-detail-preview">${Data.getWeaponSvg(curW.id, selSk.id)}</div>
        <div class="as-detail-desc">Редкость: <b style="color:${Data.RARITIES[selSk.rarity].color}">${Data.RARITIES[selSk.rarity].label}</b></div>
        <button id="btnAsInvSkinAction" class="as-primary-cta ${isApplied ? 'is-equipped' : ''}">
          ${isApplied ? 'Надето на ' + curW.name : owned ? 'Надеть на ' + curW.name : selSk.costCoins > 0 ? `Купить за ${fmt(selSk.costCoins)} монет` : `Купить за ${selSk.costGems} крист.`}
        </button>
      </div>`;
    } else if (invTab === 'grenades') {
      gridHtml = `<div class="as-simple-cards">
        <div class="as-gear-card">
          <div class="as-gear-ic">${window.GameIcons.get('grenade')}</div>
          <strong>Осколочная граната (HE)</strong>
          <p>В наличии: <b>${as.grenades || 0} шт.</b> • Взрыв по площади до 115 урона</p>
          <button id="btnAsBuyGrenade" class="as-primary-cta">Купить +3 шт. (450 монет)</button>
        </div>
      </div>`;
      detailHtml = `<div class="as-detail-panel">
        <div class="as-detail-title">Тактические Гранаты</div>
        <div class="as-detail-desc">Используй кнопку гранаты в бою, чтобы выбивать врагов из-за ящиков на Пыльной Цитадели!</div>
      </div>`;
    } else {
      gridHtml = `<div class="as-simple-cards">
        <div class="as-gear-card">
          <div class="as-gear-ic">${window.GameIcons.get('armorVest')}</div>
          <strong>Профиль бойца AceStrike</strong>
          <p>Убийств: <b>${as.kills || 0}</b> • Смертей: <b>${as.deaths || 0}</b> • Побед: <b>${as.wins || 0}</b></p>
          <p>Статус VIP: <b>${as.vip ? 'АКТИВЕН (x2 монеты)' : 'Не активен'}</b></p>
        </div>
      </div>`;
      detailHtml = `<div class="as-detail-panel">
        <div class="as-detail-title">Арсенал открыт</div>
        <div class="as-detail-desc">Оружия: ${as.ownedWeapons.length}/${Data.WEAPONS.length}<br>Скинов: ${as.ownedWeaponSkins.length}/${Data.WEAPON_SKINS.length}<br>Бойцов: ${as.ownedChars.length}/${Data.CHARACTER_SKINS.length}</div>
      </div>`;
    }

    body.innerHTML = `<div class="as-split-layout">
      <div class="as-side-tabs">${tabs.map(t => `
        <button class="as-side-tab ${invTab === t.id ? 'active' : ''}" data-inv-tab="${t.id}">
          <span class="svg-ic ic-xs">${window.GameIcons.get(t.icon)}</span>
          <span>${t.label}</span>
        </button>`).join('')}
      </div>
      <div class="as-center-col">${gridHtml}</div>
      ${detailHtml}
    </div>`;

    body.querySelectorAll('[data-inv-tab]').forEach(btn => {
      btn.addEventListener('click', () => { window.GameAudio.playClick(); invTab = btn.dataset.invTab; renderSubModal(); });
    });
    body.querySelectorAll('[data-inv-wpn]').forEach(btn => {
      btn.addEventListener('click', () => { window.GameAudio.playClick(); invSelectedWeapon = btn.dataset.invWpn; renderSubModal(); });
    });
    body.querySelectorAll('[data-inv-skin]').forEach(btn => {
      btn.addEventListener('click', () => { window.GameAudio.playClick(); invSelectedSkin = btn.dataset.invSkin; renderSubModal(); });
    });

    const actBtn = $('btnAsInvAction');
    if (actBtn) {
      actBtn.addEventListener('click', () => {
        const w = Data.getWeaponById(invSelectedWeapon);
        if (as.ownedWeapons.includes(w.id)) {
          if (w.slot === 'primary') as.equippedPrimary = w.id;
          else as.equippedSecondary = w.id;
          window.GameAudio.playMount();
          hostApi.showToast(`Экипировано: ${w.name}`, 'gold');
        } else if (as.coins >= w.costCoins) {
          as.coins -= w.costCoins;
          as.ownedWeapons.push(w.id);
          if (w.slot === 'primary') as.equippedPrimary = w.id;
          else as.equippedSecondary = w.id;
          window.GameAudio.playCoin();
          hostApi.showToast(`Куплено и экипировано: ${w.name}!`, 'gold');
        } else {
          hostApi.showToast('Недостаточно монет AceStrike!', 'violet');
          return;
        }
        hostApi.scheduleSave();
        renderSubModal();
      });
    }
    const skinAct = $('btnAsInvSkinAction');
    if (skinAct) {
      skinAct.addEventListener('click', () => {
        const sk = Data.getSkinById(invSelectedSkin);
        const curW = as.equippedPrimary || 'm4a1';
        if (!as.ownedWeaponSkins.includes(sk.id)) {
          if (sk.costCoins > 0) {
            if (as.coins < sk.costCoins) { hostApi.showToast('Недостаточно монет!', 'violet'); return; }
            as.coins -= sk.costCoins;
          } else {
            if (as.gems < sk.costGems) { hostApi.showToast('Недостаточно кристаллов!', 'violet'); return; }
            as.gems -= sk.costGems;
          }
          as.ownedWeaponSkins.push(sk.id);
          window.GameAudio.playCoin();
        } else {
          window.GameAudio.playMount();
        }
        as.weaponSkinMap[curW] = sk.id;
        fpCache = {};
        hostApi.scheduleSave();
        hostApi.showToast(`Скин «${sk.name}» установлен!`, 'gold');
        renderSubModal();
      });
    }
    const buyGren = $('btnAsBuyGrenade');
    if (buyGren) {
      buyGren.addEventListener('click', () => {
        if (as.coins < 450) { hostApi.showToast('Нужно 450 монет!', 'violet'); return; }
        as.coins -= 450;
        as.grenades = (as.grenades || 0) + 3;
        window.GameAudio.playCoin();
        hostApi.scheduleSave();
        renderSubModal();
      });
    }
  }

  /* 2. SKINS MODAL (Characters, Weapons, Gloves, Knives — Matches Reference Screenshot!) */
  function renderSkinsModal(body) {
    const as = getAsState();
    const tabs = [
      { id: 'chars', label: 'Персонаж', icon: 'friends' },
      { id: 'weapons', label: 'Оружие', icon: 'rifle' },
      { id: 'gloves', label: 'Перчатки', icon: 'climb' },
      { id: 'knives', label: 'Нож', icon: 'knife' }
    ];

    let list = [];
    let ownedArr = [];
    let equippedId = '';
    if (skinsTab === 'chars') {
      list = Data.CHARACTER_SKINS;
      ownedArr = as.ownedChars;
      equippedId = as.equippedChar;
    } else if (skinsTab === 'weapons') {
      list = Data.WEAPON_SKINS;
      ownedArr = as.ownedWeaponSkins;
      equippedId = getWeaponSkinFor(as.equippedPrimary);
    } else if (skinsTab === 'gloves') {
      list = Data.GLOVE_SKINS;
      ownedArr = as.ownedGloves;
      equippedId = as.equippedGlove;
    } else {
      list = Data.KNIFE_SKINS;
      ownedArr = as.ownedKnives;
      equippedId = as.equippedKnife;
    }

    if (!list.some(it => it.id === skinsSelectedId)) {
      skinsSelectedId = equippedId || list[0].id;
    }
    const sel = list.find(it => it.id === skinsSelectedId) || list[0];
    const isOwned = ownedArr.includes(sel.id);
    const isEq = equippedId === sel.id;

    const getArt = it => {
      if (skinsTab === 'chars') return Data.getCharSvg(it.id);
      if (skinsTab === 'weapons') return Data.getWeaponSvg(as.equippedPrimary, it.id);
      if (skinsTab === 'gloves') return Data.getGloveSvg(it.id);
      return Data.getKnifeSvg(it.id);
    };

    const gridHtml = `<div class="as-item-grid">${list.map(it => {
      const ow = ownedArr.includes(it.id);
      const rar = Data.RARITIES[it.rarity] || Data.RARITIES.common;
      return `<button class="as-grid-card ${it.id === sel.id ? 'selected' : ''} ${!ow ? 'locked' : ''}" data-skin-id="${it.id}" style="--rar-col:${rar.color}">
        ${equippedId === it.id ? '<span class="as-card-tag">ВЫБРАНО</span>' : !ow ? `<span class="as-card-tag is-price">${it.costCoins > 0 ? fmt(it.costCoins) : it.costGems + ' крист.'}</span>` : ''}
        <div class="as-card-art ${skinsTab === 'chars' ? 'is-char' : ''}">${getArt(it)}</div>
        <div class="as-card-name">${it.name}</div>
      </button>`;
    }).join('')}</div>`;

    const rarSel = Data.RARITIES[sel.rarity] || Data.RARITIES.common;
    const detailHtml = `<div class="as-detail-panel">
      <div class="as-detail-title">${sel.name}</div>
      <div class="as-detail-sub" style="color:${rarSel.color}">${rarSel.label}</div>
      <div class="as-detail-preview ${skinsTab === 'chars' ? 'is-char-big' : ''}">${getArt(sel)}</div>
      <button id="btnAsSkinSelect" class="as-primary-cta ${isEq ? 'is-equipped' : ''}">
        ${isEq ? 'Выбрано' : isOwned ? 'Выбрать' : sel.costCoins > 0 ? `Купить (${fmt(sel.costCoins)} мон.)` : `Купить (${sel.costGems} крист.)`}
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

    body.querySelectorAll('[data-skins-tab]').forEach(btn => {
      btn.addEventListener('click', () => { window.GameAudio.playClick(); skinsTab = btn.dataset.skinsTab; renderSubModal(); });
    });
    body.querySelectorAll('[data-skin-id]').forEach(btn => {
      btn.addEventListener('click', () => { window.GameAudio.playClick(); skinsSelectedId = btn.dataset.skinId; renderSubModal(); });
    });
    const selBtn = $('btnAsSkinSelect');
    if (selBtn) {
      selBtn.addEventListener('click', () => {
        if (!isOwned) {
          if (sel.costCoins > 0) {
            if (as.coins < sel.costCoins) { hostApi.showToast('Недостаточно монет!', 'violet'); return; }
            as.coins -= sel.costCoins;
          } else {
            if (as.gems < sel.costGems) { hostApi.showToast('Недостаточно кристаллов!', 'violet'); return; }
            as.gems -= sel.costGems;
          }
          ownedArr.push(sel.id);
          window.GameAudio.playCoin();
        } else {
          window.GameAudio.playMount();
        }
        if (skinsTab === 'chars') as.equippedChar = sel.id;
        else if (skinsTab === 'weapons') as.weaponSkinMap[as.equippedPrimary] = sel.id;
        else if (skinsTab === 'gloves') as.equippedGlove = sel.id;
        else as.equippedKnife = sel.id;
        fpCache = {};
        lobbyHeroKey = '';
        hostApi.scheduleSave();
        hostApi.showToast(`Установлено: ${sel.name}`, 'gold');
        renderSubModal();
      });
    }
  }

  /* 3. CASES MODAL + ANIMATED ROULETTE + REVEAL ("Вы получили: АК-47 | Ночной Дым") */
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
      return {
        title: `${w.name} | ${s.name}`,
        art: Data.getWeaponSvg(w.id, s.id),
        rarity: drop.rarity || s.rarity
      };
    }
    if (drop.type === 'char') {
      const c = Data.getCharById(drop.charId);
      return { title: `Боец | ${c.name}`, art: Data.getCharSvg(c.id), rarity: drop.rarity || c.rarity };
    }
    if (drop.type === 'knife') {
      const k = Data.getKnifeById(drop.knifeId);
      return { title: `Нож | ${k.name}`, art: Data.getKnifeSvg(k.id), rarity: drop.rarity || k.rarity };
    }
    return { title: drop.label || '1 600 монет', art: window.GameIcons.get('coin'), rarity: 'epic' };
  }

  function grantCaseDrop(drop) {
    const as = getAsState();
    let extraMsg = '';
    if (drop.type === 'skin') {
      if (!as.ownedWeapons.includes(drop.weaponId)) as.ownedWeapons.push(drop.weaponId);
      if (!as.ownedWeaponSkins.includes(drop.skinId)) {
        as.ownedWeaponSkins.push(drop.skinId);
      } else {
        as.coins += 900;
        extraMsg = ' (Дубликат: +900 монет)';
      }
      as.weaponSkinMap[drop.weaponId] = drop.skinId;
      as.equippedPrimary = Data.getWeaponById(drop.weaponId).slot === 'primary' ? drop.weaponId : as.equippedPrimary;
      fpCache = {};
      lobbyHeroKey = '';
    } else if (drop.type === 'char') {
      if (!as.ownedChars.includes(drop.charId)) {
        as.ownedChars.push(drop.charId);
      } else {
        as.coins += 1200;
        extraMsg = ' (Дубликат: +1 200 монет)';
      }
      as.equippedChar = drop.charId;
      lobbyHeroKey = '';
    } else if (drop.type === 'knife') {
      if (!as.ownedKnives.includes(drop.knifeId)) {
        as.ownedKnives.push(drop.knifeId);
      } else {
        as.gems += 20;
        extraMsg = ' (Дубликат: +20 крист.)';
      }
      as.equippedKnife = drop.knifeId;
      fpCache = {};
    } else if (drop.type === 'coins') {
      as.coins += (drop.amount || 1600);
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

      // Play roulette tick sounds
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
        const dupNote = grantCaseDrop(winner);
        showCaseReveal(winDesc, dupNote);
      }, 2700);
    } else {
      caseSpinning = false;
      const dupNote = grantCaseDrop(winner);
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
    body.innerHTML = `<div class="as-cases-layout">
      <div class="as-cases-row">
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
        <div id="asCaseRouletteWrap" class="as-roul-wrap hidden">
          <div class="as-roul-needle"></div>
          <div id="asCaseRouletteStrip" class="as-roul-strip"></div>
        </div>
        <button id="btnAsOpenCase" class="as-primary-cta as-open-case-btn">Открыть кейс (${fmt(cDef.costCoins)})</button>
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

  /* 4. SHOP MODAL (Matches Reference Screenshot — Currency, Skins, Bundles, VIP Premium) */
  function renderShopModal(body) {
    const as = getAsState();
    const tabs = [
      { id: 'currency', label: 'Валюта', icon: 'coin' },
      { id: 'skins', label: 'Скины', icon: 'skinShirt' },
      { id: 'bundles', label: 'Наборы', icon: 'caseBox' },
      { id: 'premium', label: 'Премиум', icon: 'crown' }
    ];

    let contentHtml = '';
    if (shopTab === 'currency') {
      const canDaily = Date.now() - (as.lastDailyBonusTs || 0) > 12 * 3600 * 1000;
      const packs = [
        { id: 'pack_1k', amount: 1500, label: '1 500 монет', priceTxt: '10 Айсиков', aisikiCost: 10, gemsBonus: 10 },
        { id: 'pack_5k', amount: 5000, label: '5 000 монет', priceTxt: '30 Айсиков', aisikiCost: 30, gemsBonus: 35 },
        { id: 'pack_15k', amount: 15000, label: '15 000 монет', priceTxt: '75 Айсиков', aisikiCost: 75, gemsBonus: 90 },
        { id: 'pack_50k', amount: 50000, label: '50 000 монет', priceTxt: '200 Айсиков', aisikiCost: 200, gemsBonus: 250 }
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
    } else if (shopTab === 'skins') {
      const featured = [
        { id: 'ak47|night_smoke', title: 'AK-47 | Ночной Дым', art: Data.getWeaponSvg('ak47', 'night_smoke'), costGems: 35 },
        { id: 'awp|gold_dragon', title: 'AWP | Золотой Охотник', art: Data.getWeaponSvg('awp', 'gold_dragon'), costGems: 55 },
        { id: 'char|neon_cyber', title: 'Боец | Кибер Неон', art: Data.getCharSvg('neon_cyber'), costGems: 95 },
        { id: 'knife|knf_cyber', title: 'Нож | Кибер Клинок', art: Data.getKnifeSvg('knf_cyber'), costGems: 80 }
      ];
      contentHtml = `<div class="as-shop-cards-grid">${featured.map(f => `
        <div class="as-shop-card">
          <div class="as-shop-item-art">${f.art}</div>
          <div class="as-shop-amt">${f.title}</div>
          <button class="as-shop-buy-btn" data-buy-feat="${f.id}">${f.costGems} крист.</button>
        </div>`).join('')}
      </div>`;
    } else if (shopTab === 'bundles') {
      contentHtml = `<div class="as-shop-cards-grid">
        <div class="as-shop-card">
          <div class="as-shop-item-art">${Data.getWeaponSvg('awp', 'gold_dragon')}</div>
          <div class="as-shop-amt">Набор Снайпера</div>
          <div class="as-shop-sub">AWP + Deagle + 5 гранат</div>
          <button class="as-shop-buy-btn" data-buy-bundle="sniper">5 500 монет</button>
        </div>
        <div class="as-shop-card">
          <div class="as-shop-item-art">${Data.getWeaponSvg('ak47', 'night_smoke')}</div>
          <div class="as-shop-amt">Штурм Элита</div>
          <div class="as-shop-sub">AK-47 + Ночной Дым + Алый Призрак</div>
          <button class="as-shop-buy-btn" data-buy-bundle="assault">7 200 монет</button>
        </div>
      </div>`;
    } else {
      contentHtml = `<div class="as-vip-card">
        <div class="as-vip-ic">${window.GameIcons.get('crown')}</div>
        <h3>ACE STRIKE VIP ПРЕМИУМ</h3>
        <p>Навсегда: x2 монет за каждое убийство и матч, золотой бейдж VIP и +20 кристаллов бонусом!</p>
        <button id="btnAsBuyVip" class="as-primary-cta ${as.vip ? 'is-equipped' : ''}">
          ${as.vip ? 'VIP АКТИВИРОВАН' : 'Активировать за 90 кристаллов'}
        </button>
      </div>`;
    }

    body.innerHTML = `<div class="as-split-layout as-shop-split">
      <div class="as-side-tabs">${tabs.map(t => `
        <button class="as-side-tab ${shopTab === t.id ? 'active' : ''}" data-shop-tab="${t.id}">
          <span class="svg-ic ic-xs">${window.GameIcons.get(t.icon)}</span>
          <span>${t.label}</span>
        </button>`).join('')}
      </div>
      <div class="as-shop-main">${contentHtml}</div>
    </div>`;

    body.querySelectorAll('[data-shop-tab]').forEach(btn => {
      btn.addEventListener('click', () => { window.GameAudio.playClick(); shopTab = btn.dataset.shopTab; renderSubModal(); });
    });

    const dailyBtn = $('btnAsClaimDaily');
    if (dailyBtn) {
      dailyBtn.addEventListener('click', () => {
        if (Date.now() - (as.lastDailyBonusTs || 0) <= 12 * 3600 * 1000) return;
        as.lastDailyBonusTs = Date.now();
        as.coins += 1500;
        as.gems += 15;
        window.GameAudio.playHatch(true);
        hostApi.saveNow();
        hostApi.showToast('Получено +1 500 монет и +15 кристаллов!', 'gold');
        renderSubModal();
      });
    }

    body.querySelectorAll('[data-buy-pack]').forEach(btn => {
      btn.addEventListener('click', () => {
        const map = {
          pack_1k: { c: 1500, g: 10, a: 10 },
          pack_5k: { c: 5000, g: 35, a: 30 },
          pack_15k: { c: 15000, g: 90, a: 75 },
          pack_50k: { c: 50000, g: 250, a: 200 }
        };
        const p = map[btn.dataset.buyPack];
        if (!p) return;
        if (!hostApi.spendAisiki(p.a)) {
          hostApi.showToast(`Нужно ${p.a} Айсиков!`, 'violet');
          return;
        }
        as.coins += p.c;
        as.gems += p.g;
        window.GameAudio.playCoin();
        hostApi.saveNow();
        hostApi.showToast(`Начислено +${fmt(p.c)} монет и +${p.g} крист.!`, 'gold');
        renderSubModal();
      });
    });

    body.querySelectorAll('[data-buy-feat]').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.buyFeat;
        const costs = { 'ak47|night_smoke': 35, 'awp|gold_dragon': 55, 'char|neon_cyber': 95, 'knife|knf_cyber': 80 };
        const cost = costs[val] || 50;
        if (as.gems < cost) { hostApi.showToast('Недостаточно кристаллов!', 'violet'); return; }
        as.gems -= cost;
        if (val === 'ak47|night_smoke') {
          if (!as.ownedWeapons.includes('ak47')) as.ownedWeapons.push('ak47');
          if (!as.ownedWeaponSkins.includes('night_smoke')) as.ownedWeaponSkins.push('night_smoke');
          as.weaponSkinMap.ak47 = 'night_smoke';
          as.equippedPrimary = 'ak47';
        } else if (val === 'awp|gold_dragon') {
          if (!as.ownedWeapons.includes('awp')) as.ownedWeapons.push('awp');
          if (!as.ownedWeaponSkins.includes('gold_dragon')) as.ownedWeaponSkins.push('gold_dragon');
          as.weaponSkinMap.awp = 'gold_dragon';
          as.equippedPrimary = 'awp';
        } else if (val === 'char|neon_cyber') {
          if (!as.ownedChars.includes('neon_cyber')) as.ownedChars.push('neon_cyber');
          as.equippedChar = 'neon_cyber';
        } else if (val === 'knife|knf_cyber') {
          if (!as.ownedKnives.includes('knf_cyber')) as.ownedKnives.push('knf_cyber');
          as.equippedKnife = 'knf_cyber';
        }
        fpCache = {};
        lobbyHeroKey = '';
        window.GameAudio.playHatch(true);
        hostApi.saveNow();
        hostApi.showToast('Товар куплен и экипирован!', 'gold');
        renderSubModal();
      });
    });

    body.querySelectorAll('[data-buy-bundle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const isSniper = btn.dataset.buyBundle === 'sniper';
        const cost = isSniper ? 5500 : 7200;
        if (as.coins < cost) { hostApi.showToast('Недостаточно монет!', 'violet'); return; }
        as.coins -= cost;
        if (isSniper) {
          ['awp', 'deagle'].forEach(w => { if (!as.ownedWeapons.includes(w)) as.ownedWeapons.push(w); });
          as.grenades = (as.grenades || 0) + 5;
          as.equippedPrimary = 'awp';
          as.equippedSecondary = 'deagle';
        } else {
          if (!as.ownedWeapons.includes('ak47')) as.ownedWeapons.push('ak47');
          if (!as.ownedWeaponSkins.includes('night_smoke')) as.ownedWeaponSkins.push('night_smoke');
          if (!as.ownedChars.includes('crimson_shadow')) as.ownedChars.push('crimson_shadow');
          as.weaponSkinMap.ak47 = 'night_smoke';
          as.equippedPrimary = 'ak47';
          as.equippedChar = 'crimson_shadow';
        }
        fpCache = {};
        lobbyHeroKey = '';
        window.GameAudio.playHatch(true);
        hostApi.saveNow();
        hostApi.showToast('Набор успешно приобретён!', 'gold');
        renderSubModal();
      });
    });

    const vipBtn = $('btnAsBuyVip');
    if (vipBtn && !as.vip) {
      vipBtn.addEventListener('click', () => {
        if (as.gems < 90) { hostApi.showToast('Нужно 90 кристаллов!', 'violet'); return; }
        as.gems -= 90;
        as.vip = true;
        as.gems += 20;
        window.GameAudio.playHatch(true);
        hostApi.saveNow();
        hostApi.showToast('VIP статус AceStrike активирован!', 'gold');
        renderSubModal();
      });
    }
  }

  /* 5. SETTINGS, PAUSE & MATCH END MODALS */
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
      <div class="setting-row">
        <span>Цвет прицела</span>
        <div class="as-color-dots">
          ${['#FFFFFF', '#38BDF8', '#4ADE80', '#FACC15', '#EF4444'].map(c => `
            <button class="as-color-dot ${s.crosshairColor === c ? 'active' : ''}" data-ch-col="${c}" style="background:${c}"></button>`).join('')}
        </div>
      </div>
      <div class="as-settings-btns">
        <button id="btnAsOpenHudEd" class="as-primary-cta">Настроить кнопки боя (HUD)</button>
      </div>
    </div>`;

    $('asOptSens').addEventListener('input', e => {
      as.settings.sensitivity = parseFloat(e.target.value) || 1.0;
      hostApi.scheduleSave();
    });
    $('asOptAutoFire').addEventListener('change', e => {
      as.settings.autoFire = !!e.target.checked;
      hostApi.scheduleSave();
    });
    body.querySelectorAll('[data-ch-col]').forEach(btn => {
      btn.addEventListener('click', () => {
        as.settings.crosshairColor = btn.dataset.chCol;
        hostApi.scheduleSave();
        renderSubModal();
      });
    });
    $('btnAsOpenHudEd').addEventListener('click', () => {
      closeSubModal();
      if (subMode !== 'match') startMatch();
      if (window.HudEditor) window.HudEditor.openEditor('acestrike', 'acestrike');
    });
  }

  function renderPauseModal(body) {
    body.innerHTML = `<div class="as-pause-stack">
      <div class="as-pause-score">СЧЁТ: <b style="color:#38BDF8">${blueScore}</b> — <b style="color:#EF4444">${redScore}</b> • Твои фраги: <b>${matchKills}</b></div>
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
    // Lobby Navigation Buttons (matches reference screenshot!)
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
      const as = getAsState();
      const idx = Data.MAPS.findIndex(m => m.id === as.selectedMap);
      as.selectedMap = Data.MAPS[(idx + 1) % Data.MAPS.length].id;
      hostApi.scheduleSave();
      updateLobbyHud();
    });
    $('btnAsCycleMode').addEventListener('click', () => {
      window.GameAudio.playClick();
      const as = getAsState();
      const idx = Data.MODES.findIndex(m => m.id === as.selectedMode);
      as.selectedMode = Data.MODES[(idx + 1) % Data.MODES.length].id;
      hostApi.scheduleSave();
      updateLobbyHud();
    });

    $('btnAsSubClose').addEventListener('click', () => { window.GameAudio.playClick(); closeSubModal(); });
    $('btnAsRevealClaim').addEventListener('click', () => {
      window.GameAudio.playCoin();
      $('asCaseRevealOverlay').classList.add('hidden');
      const w = $('asCaseRouletteWrap');
      if (w) w.classList.add('hidden');
      renderSubModal();
    });

    // Lobby 3D Hero Rotation Touch
    const lobbyTouch = $('asLobbyTouch');
    if (lobbyTouch) {
      lobbyTouch.addEventListener('pointerdown', e => {
        if (subMode !== 'lobby' || activeModal) return;
        lobbyDrag.active = true;
        lobbyDrag.id = e.pointerId;
        lobbyDrag.lastX = e.clientX;
      });
    }

    // Match HUD Buttons
    $('btnAsPause').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('pause'); });
    $('btnAsSlot1').addEventListener('click', () => switchSlot('primary'));
    $('btnAsSlot2').addEventListener('click', () => switchSlot('secondary'));
    $('btnAsSlot3').addEventListener('click', () => switchSlot('knife'));
    $('btnAsReload').addEventListener('click', () => startReload());
    $('btnAsGrenade').addEventListener('click', () => throwGrenade());
    $('btnAsScope').addEventListener('click', () => {
      if (pl.slot === 'knife') return;
      pl.ads = !pl.ads;
      window.GameAudio.playClick();
      updateMatchHudValues();
    });
    $('btnAsCrouch').addEventListener('click', () => {
      pl.crouch = !pl.crouch;
      window.GameAudio.playClick();
      updateMatchHudValues();
    });
    $('btnAsJump').addEventListener('pointerdown', e => {
      e.preventDefault();
      if (pl.onGround && pl.alive) {
        pl.vy = 8.8;
        pl.onGround = false;
        pl.crouch = false;
      }
    });

    // Fire Button (supports holding to spray AND dragging finger while firing to aim!)
    const btnFire = $('btnAsFire');
    if (btnFire) {
      btnFire.addEventListener('pointerdown', e => {
        e.preventDefault();
        e.stopPropagation();
        fireHold.active = true;
        fireHold.id = e.pointerId;
        fireHold.lastX = e.clientX;
        fireHold.lastY = e.clientY;
        firePlayerWeapon();
      });
    }

    // Match Left Virtual Joystick
    const joyZone = $('asJoystickZone');
    const joyKnob = $('asJoystickKnob');
    const setJoyFromPoint = (cx, cy) => {
      const rect = joyZone.getBoundingClientRect();
      const ox = rect.left + rect.width * 0.5;
      const oy = rect.top + rect.height * 0.5;
      const maxR = rect.width * 0.38;
      let dx = cx - ox, dy = cy - oy;
      const d = Math.hypot(dx, dy);
      if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
      joy.dx = dx / maxR;
      joy.dy = dy / maxR;
      if (joyKnob) joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    if (joyZone) {
      joyZone.addEventListener('pointerdown', e => {
        e.preventDefault();
        joy.active = true;
        joy.id = e.pointerId;
        setJoyFromPoint(e.clientX, e.clientY);
      });
    }

    // Match Camera Look Touch Layer
    const lookLayer = $('asTouchLayer');
    if (lookLayer) {
      lookLayer.addEventListener('pointerdown', e => {
        if (subMode !== 'match' || activeModal) return;
        lookDrag.active = true;
        lookDrag.id = e.pointerId;
        lookDrag.lastX = e.clientX;
        lookDrag.lastY = e.clientY;
      });
    }

    // Global Pointer Move / Up
    window.addEventListener('pointermove', e => {
      if (!active) return;
      if (lobbyDrag.active && e.pointerId === lobbyDrag.id) {
        lobbyYaw += (e.clientX - lobbyDrag.lastX) * 0.011;
        lobbyDrag.lastX = e.clientX;
      }
      if (joy.active && e.pointerId === joy.id) {
        setJoyFromPoint(e.clientX, e.clientY);
      }
      const as = getAsState();
      const sens = ((as.settings && as.settings.sensitivity) || 1.0) * (pl.ads ? 0.0024 : 0.0052);
      if (lookDrag.active && e.pointerId === lookDrag.id) {
        pl.yaw -= (e.clientX - lookDrag.lastX) * sens;
        pl.pitch = Math.max(-1.18, Math.min(1.18, pl.pitch - (e.clientY - lookDrag.lastY) * sens));
        lookDrag.lastX = e.clientX;
        lookDrag.lastY = e.clientY;
      }
      if (fireHold.active && e.pointerId === fireHold.id) {
        pl.yaw -= (e.clientX - fireHold.lastX) * sens;
        pl.pitch = Math.max(-1.18, Math.min(1.18, pl.pitch - (e.clientY - fireHold.lastY) * sens));
        fireHold.lastX = e.clientX;
        fireHold.lastY = e.clientY;
      }
    });

    const endPtr = e => {
      if (lobbyDrag.active && e.pointerId === lobbyDrag.id) lobbyDrag.active = false;
      if (joy.active && e.pointerId === joy.id) {
        joy.active = false;
        joy.dx = 0; joy.dy = 0;
        if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
      }
      if (lookDrag.active && e.pointerId === lookDrag.id) lookDrag.active = false;
      if (fireHold.active && e.pointerId === fireHold.id) fireHold.active = false;
    };
    window.addEventListener('pointerup', endPtr);
    window.addEventListener('pointercancel', endPtr);

    // Keyboard Support
    window.addEventListener('keydown', e => {
      if (!active || subMode !== 'match') return;
      keys[e.code] = true;
      if (e.code === 'KeyR') startReload();
      if (e.code === 'KeyG') throwGrenade();
      if (e.code === 'Digit1') switchSlot('primary');
      if (e.code === 'Digit2') switchSlot('secondary');
      if (e.code === 'Digit3') switchSlot('knife');
      if (e.code === 'Space' && pl.onGround && pl.alive) { pl.vy = 8.8; pl.onGround = false; }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
  }

  /* ==================== PUBLIC MODULE API ==================== */
  function init(api) {
    hostApi = api;
    bindInputs();
  }

  function start() {
    active = true;
    subMode = 'lobby';
    activeModal = null;
    ensureRendererAssets();
    syncScreenVisibility();
    updateLobbyHud();
  }

  function stop() {
    active = false;
    fireHold.active = false;
    joy.active = false;
    lookDrag.active = false;
    lobbyDrag.active = false;
    closeSubModal();
    syncScreenVisibility();
  }

  function handleBack() {
    if (!active) return false;
    if (pendingReveal) {
      $('asCaseRevealOverlay').classList.add('hidden');
      pendingReveal = null;
      return true;
    }
    if (activeModal) {
      closeSubModal();
      return true;
    }
    if (subMode === 'match') {
      openSubModal('pause');
      return true;
    }
    return false;
  }

  function updateHud() {
    if (!active) return;
    if (subMode === 'lobby') updateLobbyHud();
    else updateMatchHudValues();
  }

  return {
    createDefaultState: Data.createDefaultState,
    init,
    start,
    stop,
    updateAndRender,
    handleBack,
    updateHud,
    isInMatch: () => active && subMode === 'match',
    ensureMatchForHudEdit() {
      if (!active) start();
      if (subMode !== 'match') startMatch();
    }
  };
})();
