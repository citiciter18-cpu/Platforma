/* Dragon Realm Adopt 3D & Pet Simulator 99 — Main Game Loop + Supabase Live Multiplayer */
(function () {
  const Data = window.GameData;
  const Audio = window.GameAudio;
  const { Mat4, Renderer, hexToRgb } = window.Engine3D;
  const World = window.World3D;
  const UI = window.GameUI;
  const Online = window.SupabaseOnline;
  const PS99 = window.PetSim99;
  const Gorilla = window.GorillaGame;
  const Drive = window.DriveGame;
  const MMORPG = window.MmorpgGame;
  const MMORPGData = window.MMORPGData;
  const AceStrike = window.AceStrikeGame;
  const Minecraft = window.MinecraftGame;
  const Fishing = window.FishingGame;
  const Wizard = window.WizardGame;
  const Workshop = window.WorkshopGame;
  const RobCity = window.RobCityGame;

  const SAVE_KEY = 'dragon_realm_adopt_save_v5';
  const LS_PERM_ID = 'dr_permanent_player_id_v1';
  const SHOWCASE_IDS = ['starter_cat', 'starter_dog', 'moss_spirit', 'jelly_wisp', 'moss_stag', 'cosmic_dragon', 'astral_crown_dragon'];

  let state = Data.createDefaultState();
  let mode = 'hub'; // 'hub' | 'ps99' | 'gorilla' | 'drive' | 'mmorpg' | 'acestrike' | 'minecraft' | 'menu' | 'play'
  let showcaseIndex = 0;

  let renderer = null;
  let worldData = null;
  let props = null;
  const petRigCache = {};
  const remoteHeroRigCache = {};
  const remoteInterp = {};
  const particles = [];

  // Player & Companion 3D Transforms
  const player = {
    x: 0, y: 0.25, z: 22,
    vy: 0, yaw: Math.PI, speed: 0,
    isRiding: false, isFlying: false,
    boostTimer: 0, boostCooldown: 0,
    verticalInput: 0,
    walkCycle: 0
  };
  const companion = { x: 2.5, y: 0.25, z: 23.5, yaw: Math.PI, walkCycle: 0 };

  let camYaw = 0;
  let camPitch = 0.34;
  let menuOrbitYaw = 0.45;
  let menuOrbitPitch = 0.28;
  let menuAutoSpin = true;

  let trackedStationId = null;
  let activeCare = null;
  let needSpawnTimer = 2.5;
  let nearbyStation = null;
  let distanceRefreshTimer = 0;

  const joy = { active: false, id: null, dx: 0, dy: 0 };
  const keys = {};
  const camDrag = { active: false, id: null, lastX: 0, lastY: 0 };

  /* ==================== PERSISTENCE (v2/v3/v4 -> v5 Migration + PS99 + Online Identity) ==================== */
  function resolvePermanentPlayerId(existingSavedId) {
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.getPermanentPlayerId === 'function') {
        const nativeId = String(window.AndroidBridge.getPermanentPlayerId() || '').trim();
        if (/^[a-zA-Z0-9_-]{6,48}$/.test(nativeId)) return nativeId;
      }
    } catch (e) {}
    try {
      const stored = String(localStorage.getItem(LS_PERM_ID) || '').trim();
      if (/^[a-zA-Z0-9_-]{6,48}$/.test(stored)) return stored;
      const candidate = (existingSavedId && /^[a-zA-Z0-9_-]{6,48}$/.test(existingSavedId))
        ? existingSavedId
        : ('ID_' + Math.floor(1000000 + Math.random() * 9000000));
      localStorage.setItem(LS_PERM_ID, candidate);
      return candidate;
    } catch (e) {
      return existingSavedId || ('ID_' + Math.floor(1000000 + Math.random() * 9000000));
    }
  }

  function lockImmutablePlayerId(idVal) {
    try {
      Object.defineProperty(state, 'playerId', {
        value: idVal,
        writable: false,
        configurable: false,
        enumerable: true
      });
    } catch (e) {
      // Already non-configurable on same object
    }
  }

  function ensureOnlineAndPs99Defaults() {
    if (typeof state.aisiki !== 'number' || !isFinite(state.aisiki) || state.aisiki < 0) {
      state.aisiki = 0;
    } else {
      state.aisiki = Math.floor(state.aisiki);
    }
    state.isAdmin = !!state.isAdmin;
    const permId = resolvePermanentPlayerId(typeof state.playerId === 'string' ? state.playerId : '');
    lockImmutablePlayerId(permId);
    if (!Array.isArray(state.claimedGrantIds)) {
      state.claimedGrantIds = [];
    }
    if (!state.nickname || typeof state.nickname !== 'string') {
      state.nickname = 'Игрок_' + String(Math.floor(1000 + Math.random() * 9000));
    }
    const defPs = PS99 ? PS99.createDefaultPs99State() : null;
    if (defPs) {
      if (!state.ps99 || typeof state.ps99 !== 'object') {
        state.ps99 = defPs;
      } else {
        state.ps99 = Object.assign({}, defPs, state.ps99);
        state.ps99.upgrades = Object.assign({}, defPs.upgrades, state.ps99.upgrades || {});
        state.ps99.gamepasses = Object.assign({}, defPs.gamepasses, state.ps99.gamepasses || {});
        if (!Array.isArray(state.ps99.ownedHoverboards)) state.ps99.ownedHoverboards = [];
        if (!Array.isArray(state.ps99.pets) || state.ps99.pets.length === 0) state.ps99.pets = defPs.pets;
        if (!Array.isArray(state.ps99.equippedUids) || state.ps99.equippedUids.length === 0) {
          state.ps99.equippedUids = [state.ps99.pets[0].uid];
        }
      }
    }
    const defGor = Gorilla ? Gorilla.createDefaultGorillaState() : null;
    if (defGor) {
      if (!state.gorilla || typeof state.gorilla !== 'object') {
        state.gorilla = defGor;
      } else {
        state.gorilla = Object.assign({}, defGor, state.gorilla);
        if (!Array.isArray(state.gorilla.ownedSkins)) {
          state.gorilla.ownedSkins = ['classic'];
        } else if (!state.gorilla.ownedSkins.includes('classic')) {
          state.gorilla.ownedSkins.unshift('classic');
        }
        if (!Array.isArray(state.gorilla.ownedHats)) {
          state.gorilla.ownedHats = ['none'];
        } else if (!state.gorilla.ownedHats.includes('none')) {
          state.gorilla.ownedHats.unshift('none');
        }
      }
    }
    const defDrv = Drive ? Drive.createDefaultDriveState() : null;
    if (defDrv) {
      if (!state.drive || typeof state.drive !== 'object') {
        state.drive = defDrv;
      } else {
        state.drive = Object.assign({}, defDrv, state.drive);
        if (!Array.isArray(state.drive.ownedCars) || state.drive.ownedCars.length === 0) {
          state.drive.ownedCars = ['street_hatch'];
        } else if (!state.drive.ownedCars.includes('street_hatch')) {
          state.drive.ownedCars.unshift('street_hatch');
        }
        if (!Array.isArray(state.drive.ownedPaints)) {
          state.drive.ownedPaints = ['sky', 'crimson', 'amber'];
        }
      }
    }
    const defMmo = MMORPGData ? MMORPGData.createDefaultMmorpgState() : null;
    if (defMmo) {
      if (!state.mmorpg || typeof state.mmorpg !== 'object') {
        state.mmorpg = defMmo;
      } else {
        state.mmorpg = Object.assign({}, defMmo, state.mmorpg);
        state.mmorpg.equippedSlots = Object.assign({}, defMmo.equippedSlots, state.mmorpg.equippedSlots || {});
        if (!Array.isArray(state.mmorpg.ownedItemIds) || state.mmorpg.ownedItemIds.length === 0) {
          state.mmorpg.ownedItemIds = ['mm_item_001'];
        }
        if (!Array.isArray(state.mmorpg.ownedMounts) || state.mmorpg.ownedMounts.length === 0) {
          state.mmorpg.ownedMounts = ['m_horse'];
        }
      }
    }
    const defAs = AceStrike ? AceStrike.createDefaultState() : null;
    if (defAs) {
      if (!state.acestrike || typeof state.acestrike !== 'object') {
        state.acestrike = defAs;
      } else {
        state.acestrike = Object.assign({}, defAs, state.acestrike);
      }
    }
    const defMc = Minecraft ? Minecraft.createDefaultState() : null;
    if (defMc) {
      if (!state.minecraft || typeof state.minecraft !== 'object') {
        state.minecraft = defMc;
      } else {
        state.minecraft = Object.assign({}, defMc, state.minecraft);
      }
    }
    if (!state.hudLayouts || typeof state.hudLayouts !== 'object') {
      state.hudLayouts = { ps99: {}, gorilla: {}, drive: {}, adopt: {}, mmorpg: {}, acestrike: {} };
    } else {
      ['ps99', 'gorilla', 'drive', 'adopt', 'mmorpg', 'acestrike'].forEach(k => {
        if (!state.hudLayouts[k] || typeof state.hudLayouts[k] !== 'object') state.hudLayouts[k] = {};
      });
    }
  }

  function hashAccessCode(raw) {
    const s = String(raw || '').trim().toUpperCase();
    let h1 = 2166136261 >>> 0;
    let h2 = 3735928559 >>> 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
      h2 = Math.imul(h2 ^ (c + i * 31), 2246822519) >>> 0;
    }
    return h1.toString(16) + ':' + h2.toString(16);
  }
  const ADMIN_DIGEST = '1df1355b:91ca9a33';

  function loadSave() {
    try {
      let raw = null;
      if (window.AndroidBridge && typeof window.AndroidBridge.loadState === 'function') {
        raw = window.AndroidBridge.loadState();
      } else {
        raw = localStorage.getItem(SAVE_KEY) ||
          localStorage.getItem('dragon_realm_adopt_save_v4') ||
          localStorage.getItem('dragon_realm_adopt_save_v3');
      }
      if (raw && raw.length > 2) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.saveVersion >= 2 && parsed.saveVersion <= 5)) {
          const def = Data.createDefaultState();
          state = Object.assign({}, def, parsed);
          state.saveVersion = 5;
          state.potions = Object.assign({}, def.potions, parsed.potions || {});
          state.stats = Object.assign({}, def.stats, parsed.stats || {});
          state.settings = Object.assign({}, def.settings, parsed.settings || {});
          state.heroStyle = Object.assign({}, def.heroStyle, parsed.heroStyle || {});
          if (!Array.isArray(state.heroStyle.ownedHats)) state.heroStyle.ownedHats = ['none'];
          if (!state.heroStyle.ownedHats.includes('none')) state.heroStyle.ownedHats.unshift('none');
          state.ownedPetAccessories = Array.isArray(parsed.ownedPetAccessories) ? parsed.ownedPetAccessories : ['none'];
          if (!state.ownedPetAccessories.includes('none')) state.ownedPetAccessories.unshift('none');
          state.ownedPets = Array.isArray(parsed.ownedPets) ? parsed.ownedPets.map(p => ({
            uid: p.uid,
            petId: p.petId,
            stage: p.stage || 0,
            xp: p.xp || 0,
            neonTier: p.neonTier || 0,
            canRide: !!p.canRide,
            canFly: !!p.canFly,
            accessory: p.accessory || 'none'
          })) : [];
          state.activeNeeds = Array.isArray(parsed.activeNeeds) ? parsed.activeNeeds : [];
          state.claimedQuests = Array.isArray(parsed.claimedQuests) ? parsed.claimedQuests : [];
        }
      }
    } catch (e) {
      console.warn('Load save fallback:', e);
    }
    ensureOnlineAndPs99Defaults();
    Audio.setSettings(state.settings.sfx, state.settings.music);
  }

  let saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 300);
  }

  let pendingGiftTx = null;

  function syncAllSubGameHuds() {
    saveNow();
    UI.refreshAll();
    if (PS99 && PS99.updateHud) PS99.updateHud();
    if (Gorilla && Gorilla.updateHud) Gorilla.updateHud();
    if (Drive && Drive.updateHud) Drive.updateHud();
    if (MMORPG && MMORPG.updateHud) MMORPG.updateHud();
    if (AceStrike && AceStrike.updateHud) AceStrike.updateHud();
    if (Minecraft && Minecraft.updateHud) Minecraft.updateHud();
  }

  function ensureMmorpgBagSynced() {
    if (!MMORPGData) return null;
    if (!state.mmorpg || typeof state.mmorpg !== 'object') {
      state.mmorpg = MMORPGData.createDefaultMmorpgState();
    }
    const mm = state.mmorpg;
    if (!mm.foodBag || typeof mm.foodBag !== 'object') mm.foodBag = {};
    if (!Array.isArray(mm.ownedMounts) || mm.ownedMounts.length === 0) mm.ownedMounts = ['m_horse'];
    if (!mm.equippedMountId) mm.equippedMountId = 'm_horse';
    if (typeof mm.potions !== 'number' || mm.potions < 0) mm.potions = 0;
    if (typeof mm.manaPotions !== 'number' || mm.manaPotions < 0) mm.manaPotions = 0;
    if (!Array.isArray(mm.bag) || mm.bag.length === 0) {
      mm.bag = [];
      const legacyIds = Array.isArray(mm.ownedItemIds) && mm.ownedItemIds.length > 0
        ? mm.ownedItemIds
        : ['mm_item_001', 'mm_t1_armor'];
      legacyIds.forEach((rawId, idx) => {
        const it = MMORPGData.getItemById(rawId);
        if (it) {
          mm.bag.push({
            uid: rawId === 'mm_item_001' ? 'bag_start_sword' : rawId === 'mm_t1_armor' ? 'bag_start_armor' : ('bag_mig_' + idx),
            itemId: it.id,
            enchant: 0
          });
        }
      });
    }
    if (!mm.equippedSlots || typeof mm.equippedSlots !== 'object') {
      mm.equippedSlots = { weapon: null, helmet: null, armor: null, boots: null, shield: null, ring: null, amulet: null, relic: null };
    }
    mm.ownedItemIds = Array.from(new Set(mm.bag.map(e => e.itemId)));
    return mm;
  }

  function saveNow() {
    try {
      const json = JSON.stringify(state);
      if (window.AndroidBridge && typeof window.AndroidBridge.saveState === 'function') {
        window.AndroidBridge.saveState(json);
      } else {
        localStorage.setItem(SAVE_KEY, json);
      }
    } catch (e) {}
  }

  function rebuildHeroRig() {
    if (!renderer || !props) return;
    const hr = World.buildHeroRig(renderer, state.heroStyle);
    props.heroMesh = hr.heroMesh;
    props.heroLimbsA = hr.heroLimbsA;
    props.heroLimbsB = hr.heroLimbsB;
  }

  /* ==================== PET HELPERS ==================== */
  function getActivePetEntry() {
    if (!state.equippedPetUid) return state.ownedPets[0] || null;
    return state.ownedPets.find(p => p.uid === state.equippedPetUid) || state.ownedPets[0] || null;
  }

  function getPetRig(petId) {
    if (!petRigCache[petId]) {
      petRigCache[petId] = World.buildPetRig(renderer, Data.getPetById(petId));
    }
    return petRigCache[petId];
  }

  function makePetEntry(petId, neonTier, canRide, canFly, accessory) {
    const tier = neonTier || 0;
    return {
      uid: 'pet_' + Date.now() + '_' + Math.floor(Math.random() * 99999),
      petId,
      stage: tier === 2 ? 4 : 0,
      xp: 0,
      neonTier: tier,
      canRide: !!canRide,
      canFly: !!canFly,
      accessory: accessory || 'none'
    };
  }

  function grantPlayerXp(amount) {
    state.xp += amount;
    let req = state.level * 100;
    while (state.xp >= req) {
      state.xp -= req;
      state.level += 1;
      req = state.level * 100;
      UI.showToast('Новый уровень: Ур. ' + state.level + '!', 'gold');
    }
  }

  function grantPetXp(entry, amount) {
    if (!entry) return;
    const info = Data.getStageInfo(entry);
    if (info.isFullGrown) return;
    entry.xp = (entry.xp || 0) + amount;
    let curInfo = Data.getStageInfo(entry);
    while (!curInfo.isFullGrown && entry.xp >= curInfo.xpReq) {
      entry.xp -= curInfo.xpReq;
      entry.stage = (entry.stage || 0) + 1;
      curInfo = Data.getStageInfo(entry);
      const pet = Data.getPetById(entry.petId);
      if (curInfo.isFullGrown) {
        entry.xp = 0;
        if ((entry.neonTier || 0) === 0) {
          state.stats.fullGrownCount = (state.stats.fullGrownCount || 0) + 1;
          UI.showToast(`${pet.name} стал Фулл Гровн! Иди в Неон Пещеру!`, 'gold');
        } else {
          UI.showToast(`Неон ${pet.name} стал Фулл Гровн! 4 таких = Мега Неон!`, 'gold');
        }
        Audio.playHatch(true);
        spawnParticles(companion.x, companion.y + 1.8, companion.z, pet.neonColor, 26);
      } else {
        UI.showToast(`${pet.name} вырос: ${curInfo.name}!`, 'violet');
      }
    }
  }

  /* ==================== ADOPT ME SCATTERED NEEDS ==================== */
  function spawnRandomNeed() {
    if (!state.starterChosen || state.activeNeeds.length >= 3) return;
    const available = Data.NEED_TYPES.filter(n => !state.activeNeeds.includes(n.id));
    if (available.length === 0) return;
    const pick = available[Math.floor(Math.random() * available.length)];
    state.activeNeeds.push(pick.id);
    if (!trackedStationId) trackedStationId = pick.stationId;
    const stObj = World.getStationById(pick.stationId);
    UI.showToast(`Задание: ${pick.title} — ${stObj.short}!`, 'violet');
    UI.refreshAll();
    scheduleSave();
  }

  function completeNeed(needId) {
    const need = Data.NEED_TYPES.find(n => n.id === needId);
    if (!need) return;
    state.activeNeeds = state.activeNeeds.filter(id => id !== needId);
    state.coins += need.coins;
    state.stats.needsDone = (state.stats.needsDone || 0) + 1;
    grantPlayerXp(need.playerXp);
    const activeEntry = getActivePetEntry();
    grantPetXp(activeEntry, need.petXp);
    Audio.playCoin();
    spawnParticles(player.x, player.y + 2.2, player.z, need.color, 26);
    UI.showToast(`${need.title} выполнено! +${need.coins} монет`, 'gold');

    if (state.activeNeeds.length > 0) {
      const next = Data.NEED_TYPES.find(n => n.id === state.activeNeeds[0]);
      trackedStationId = next ? next.stationId : null;
    } else {
      trackedStationId = null;
      needSpawnTimer = 3.0;
    }
    UI.refreshAll();
    scheduleSave();
  }

  function spawnParticles(x, y, z, colorHex, count) {
    const rgb = hexToRgb(colorHex);
    for (let i = 0; i < count; i++) {
      if (particles.length > 260) particles.shift();
      particles.push({
        x: x + (Math.random() - 0.5) * 1.4,
        y: y + Math.random() * 0.9,
        z: z + (Math.random() - 0.5) * 1.4,
        vx: (Math.random() - 0.5) * 4.2,
        vy: 1.8 + Math.random() * 4.2,
        vz: (Math.random() - 0.5) * 4.2,
        r: rgb[0], g: rgb[1], b: rgb[2],
        size: 16 + Math.random() * 20,
        life: 0.75 + Math.random() * 0.6
      });
    }
  }

  function getRainbowHex(t) {
    const cols = ['#FF3B8D', '#FF7A1A', '#FFE600', '#00FF88', '#00F5FF', '#B93BFF'];
    return cols[Math.floor(t * 4) % cols.length];
  }

  /* ==================== GAME API FOR UI ==================== */
  const gameApi = {
    getState: () => state,
    getMode: () => mode,
    getActivePetEntry,
    getTrackedStationId: () => trackedStationId,
    getPlayerPos: () => ({ x: player.x, y: player.y, z: player.z, yaw: player.yaw }),

    getShowcasePet() {
      const active = getActivePetEntry();
      if (active) return Data.getPetById(active.petId);
      return Data.getPetById(SHOWCASE_IDS[showcaseIndex % SHOWCASE_IDS.length]);
    },

    cycleShowcasePet() {
      showcaseIndex = (showcaseIndex + 1) % SHOWCASE_IDS.length;
      if (state.ownedPets.length > 1) {
        const idx = state.ownedPets.findIndex(p => p.uid === state.equippedPetUid);
        state.equippedPetUid = state.ownedPets[(idx + 1) % state.ownedPets.length].uid;
      }
      UI.refreshAll();
    },

    openDragonMenu() {
      mode = 'menu';
      UI.setMode('menu');
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('MENU');
      }
    },

    returnToHub() {
      mode = 'hub';
      if (PS99) PS99.stop();
      if (Gorilla) Gorilla.stop();
      if (Drive) Drive.stop();
      if (MMORPG) MMORPG.stop();
      if (AceStrike) AceStrike.stop();
      if (Minecraft) Minecraft.stop();
      if (Fishing) Fishing.stop(); if (Wizard) Wizard.stop(); if (Workshop) Workshop.stop(); if (RobCity) RobCity.stop();
      player.isFlying = false;
      player.isRiding = false;
      activeCare = null;
      UI.updateCareProgress(null);
      UI.updateMovementHud(false, false);
      UI.setMode('hub');
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('MENU');
      }
    },

    enterPs99() {
      mode = 'ps99';
      if (Gorilla) Gorilla.stop();
      if (Drive) Drive.stop();
      if (MMORPG) MMORPG.stop();
      if (AceStrike) AceStrike.stop();
      if (Minecraft) Minecraft.stop();
      if (Fishing) Fishing.stop(); if (Wizard) Wizard.stop(); if (Workshop) Workshop.stop(); if (RobCity) RobCity.stop();
      UI.setMode('ps99');
      if (PS99) PS99.start();
      if (Online) Online.syncNow();
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('PLAY');
      }
    },

    enterGorilla() {
      if (!Gorilla) {
        UI.showToast('Модуль Горилла 3D не загрузился — обнови страницу!', 'violet');
        return;
      }
      mode = 'gorilla';
      if (PS99) PS99.stop();
      if (Drive) Drive.stop();
      if (MMORPG) MMORPG.stop();
      if (AceStrike) AceStrike.stop();
      if (Minecraft) Minecraft.stop();
      if (Fishing) Fishing.stop(); if (Wizard) Wizard.stop(); if (Workshop) Workshop.stop(); if (RobCity) RobCity.stop();
      UI.setMode('gorilla');
      Gorilla.start();
      if (Online) Online.syncNow();
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('PLAY');
      }
    },

    enterDrive() {
      if (!Drive) {
        UI.showToast('Модуль Мега Драйв 3D не загрузился — обнови страницу!', 'violet');
        return;
      }
      mode = 'drive';
      if (PS99) PS99.stop();
      if (Gorilla) Gorilla.stop();
      if (MMORPG) MMORPG.stop();
      if (AceStrike) AceStrike.stop();
      if (Minecraft) Minecraft.stop();
      if (Fishing) Fishing.stop(); if (Wizard) Wizard.stop(); if (Workshop) Workshop.stop(); if (RobCity) RobCity.stop();
      UI.setMode('drive');
      Drive.start();
      if (Online) Online.syncNow();
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('PLAY');
      }
    },

    enterMmorpg() {
      if (!MMORPG) {
        UI.showToast('Модуль MMORPG 3D не загрузился — обнови страницу!', 'violet');
        return;
      }
      mode = 'mmorpg';
      if (PS99) PS99.stop();
      if (Gorilla) Gorilla.stop();
      if (Drive) Drive.stop();
      if (AceStrike) AceStrike.stop();
      if (Minecraft) Minecraft.stop();
      if (Fishing) Fishing.stop(); if (Wizard) Wizard.stop(); if (Workshop) Workshop.stop(); if (RobCity) RobCity.stop();
      UI.setMode('mmorpg');
      MMORPG.start();
      if (Online) Online.syncNow();
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('PLAY');
      }
    },

    enterAceStrike() {
      if (!AceStrike) {
        UI.showToast('Модуль AceStrike 3D не загрузился — обнови страницу!', 'violet');
        return;
      }
      mode = 'acestrike';
      if (PS99) PS99.stop();
      if (Gorilla) Gorilla.stop();
      if (Drive) Drive.stop();
      if (MMORPG) MMORPG.stop();
      if (Minecraft) Minecraft.stop();
      if (Fishing) Fishing.stop(); if (Wizard) Wizard.stop(); if (Workshop) Workshop.stop(); if (RobCity) RobCity.stop();
      UI.setMode('acestrike');
      AceStrike.start();
      if (Online) Online.syncNow();
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('PLAY');
      }
    },

    enterMinecraft() {
      if (!Minecraft) {
        UI.showToast('Модуль Майнкрафт 3D не загрузился — обнови страницу!', 'violet');
        return;
      }
      mode = 'minecraft';
      if (PS99) PS99.stop();
      if (Gorilla) Gorilla.stop();
      if (Drive) Drive.stop();
      if (MMORPG) MMORPG.stop();
      if (AceStrike) AceStrike.stop();
      if (Fishing) Fishing.stop(); if (Wizard) Wizard.stop(); if (Workshop) Workshop.stop(); if (RobCity) RobCity.stop();
      UI.setMode('minecraft');
      Minecraft.start();
      if (Online) Online.syncNow();
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('PLAY');
      }
    },

    enterFishing() {
      if (!Fishing) {
        UI.showToast('Модуль Рыбалка 3D не загрузился — обнови страницу!', 'violet');
        return;
      }
      mode = 'fishing';
      if (PS99) PS99.stop();
      if (Gorilla) Gorilla.stop();
      if (Drive) Drive.stop();
      if (MMORPG) MMORPG.stop();
      if (AceStrike) AceStrike.stop();
      if (Minecraft) Minecraft.stop();
      if (RobCity) RobCity.stop();
      UI.setMode('fishing');
      Fishing.start();
      if (Online) Online.syncNow();
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('PLAY');
      }
    },

    enterWizard() {
      if (!Wizard) {
        UI.showToast('Модуль Чародеи 3D не загрузился — обнови страницу!', 'violet');
        return;
      }
      mode = 'wizard';
      if (PS99) PS99.stop();
      if (Gorilla) Gorilla.stop();
      if (Drive) Drive.stop();
      if (MMORPG) MMORPG.stop();
      if (AceStrike) AceStrike.stop();
      if (Minecraft) Minecraft.stop();
      if (Fishing) Fishing.stop();
      if (Workshop) Workshop.stop(); if (RobCity) RobCity.stop();
      UI.setMode('wizard');
      Wizard.start();
      if (Online) Online.syncNow();
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('PLAY');
      }
    },

    enterWorkshop() {
      if (!Workshop) {
        UI.showToast('Модуль Мастерская не загрузился — обнови страницу!', 'violet');
        return;
      }
      mode = 'workshop';
      if (PS99) PS99.stop();
      if (Gorilla) Gorilla.stop();
      if (Drive) Drive.stop();
      if (MMORPG) MMORPG.stop();
      if (AceStrike) AceStrike.stop();
      if (Minecraft) Minecraft.stop();
      if (Fishing) Fishing.stop();
      if (Wizard) Wizard.stop();
      if (RobCity) RobCity.stop();
      UI.setMode('workshop');
      Workshop.start();
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('PLAY');
      }
    },

    enterRobCity() {
      if (!RobCity) {
        UI.showToast('Модуль Rob City не загрузился — обнови страницу!', 'violet');
        return;
      }
      mode = 'robcity';
      if (PS99) PS99.stop();
      if (Gorilla) Gorilla.stop();
      if (Drive) Drive.stop();
      if (MMORPG) MMORPG.stop();
      if (AceStrike) AceStrike.stop();
      if (Minecraft) Minecraft.stop();
      if (Fishing) Fishing.stop();
      if (Wizard) Wizard.stop();
      if (Workshop) Workshop.stop();
      UI.setMode('robcity');
      RobCity.start();
      if (Online) Online.syncNow();
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('PLAY');
      }
    },

    openOnlineModal() {
      UI.openModal('online');
    },

    setNickname(rawNick) {
      const cleaned = String(rawNick || '').replace(/[^\p{L}\p{N}_\- ]/gu, '').trim().slice(0, 20);
      if (cleaned.length < 2) {
        return { ok: false, msg: 'Никнейм должен быть от 2 до 20 символов' };
      }
      state.nickname = cleaned;
      saveNow();
      if (Online) Online.syncNow();
      return { ok: true, msg: 'Никнейм обновлён: ' + cleaned };
    },

    async setNicknameAsync(rawNick) {
      const cleaned = String(rawNick || '').replace(/[^\p{L}\p{N}_\- ]/gu, '').trim().slice(0, 20);
      if (cleaned.length < 2) {
        return { ok: false, msg: 'Никнейм должен быть от 2 до 20 символов' };
      }
      if (cleaned.toLowerCase() === String(state.nickname || '').trim().toLowerCase()) {
        state.nickname = cleaned;
        saveNow();
        if (Online) Online.syncNow();
        return { ok: true, msg: 'Никнейм обновлён: ' + cleaned };
      }
      if (Online && Online.isConfigured && Online.isConfigured() && Online.checkNicknameAvailable) {
        const res = await Online.checkNicknameAvailable(state.playerId, cleaned);
        if (res && res.ok === true && res.available === false) {
          return { ok: false, msg: 'Этот никнейм уже занят другим игроком!' };
        }
        if (res && res.ok === false && res.configured) {
          return { ok: false, msg: 'Не удалось проверить ник в Supabase — проверь интернет' };
        }
      }
      state.nickname = cleaned;
      saveNow();
      if (Online) Online.syncNow();
      return { ok: true, msg: 'Никнейм обновлён: ' + cleaned };
    },

    sendOnlineChat(msg) {
      if (!Online) return { ok: false, msg: 'Онлайн модуль не загружен' };
      const gm = mode === 'play' ? 'adopt' : mode === 'ps99' ? 'ps99' : mode === 'mmorpg' ? 'mmorpg' : 'hub';
      return Online.sendChat(state.playerId, state.nickname || 'Игрок', gm, msg);
    },

    pushCloudSave() {
      if (!Online || !Online.isConfigured()) {
        UI.showToast('Настрой SUPABASE_URL и SUPABASE_ANON_KEY в панели Secrets!', 'violet');
        return;
      }
      Online.pushCloudSave(state.playerId, state);
      UI.showToast('Отправка сохранения в облако...', 'violet');
    },

    scheduleSave,

    getAisiki() {
      return Math.floor(state.aisiki || 0);
    },

    addAisiki(amount) {
      const add = Math.max(0, Math.floor(Number(amount) || 0));
      state.aisiki = Math.floor(state.aisiki || 0) + add;
      saveNow();
      UI.refreshAll();
      if (PS99 && PS99.updateHud) PS99.updateHud();
      if (Gorilla && Gorilla.updateHud) Gorilla.updateHud();
      if (Drive && Drive.updateHud) Drive.updateHud();
      if (MMORPG && MMORPG.updateHud) MMORPG.updateHud();
      if (AceStrike && AceStrike.updateHud) AceStrike.updateHud();
      return state.aisiki;
    },

    spendAisiki(amount) {
      const cost = Math.max(0, Math.floor(Number(amount) || 0));
      if ((state.aisiki || 0) < cost) return false;
      state.aisiki = Math.floor(state.aisiki) - cost;
      saveNow();
      UI.refreshAll();
      if (PS99 && PS99.updateHud) PS99.updateHud();
      if (Gorilla && Gorilla.updateHud) Gorilla.updateHud();
      if (Drive && Drive.updateHud) Drive.updateHud();
      if (MMORPG && MMORPG.updateHud) MMORPG.updateHud();
      if (AceStrike && AceStrike.updateHud) AceStrike.updateHud();
      return true;
    },

    verifyAdminCode(rawCode) {
      if (hashAccessCode(rawCode) === ADMIN_DIGEST) {
        state.isAdmin = true;
        saveNow();
        Audio.playHatch(true);
        return { ok: true, msg: 'Доступ к Админ-Панели открыт!' };
      }
      return { ok: false, msg: 'Неверный код доступа!' };
    },

    applyGrantLocally(cmd, payload) {
      const p = payload && typeof payload === 'object' ? payload : {};
      const isGift = !!p.isGift;
      if (cmd === 'aisiki') {
        const amt = Math.max(1, Math.min(1000000000, Math.floor(Number(p.amount ?? payload) || 10000)));
        state.aisiki = Math.floor(state.aisiki || 0) + amt;
        syncAllSubGameHuds();
        return { ok: true, msg: '+' + amt.toLocaleString('ru-RU') + ' Айсиков!' };
      }
      if (cmd === 'adopt_coins') {
        const amt = Math.max(1, Math.min(1000000000, Math.floor(Number(p.amount ?? payload) || 250000)));
        state.coins = Math.floor(state.coins || 0) + amt;
        syncAllSubGameHuds();
        return { ok: true, msg: '+' + amt.toLocaleString('ru-RU') + ' монет!' };
      }
      if (cmd === 'adopt_gems') {
        const amt = Math.max(1, Math.min(100000000, Math.floor(Number(p.amount ?? payload) || 5000)));
        state.gems = Math.floor(state.gems || 0) + amt;
        syncAllSubGameHuds();
        return { ok: true, msg: '+' + amt.toLocaleString('ru-RU') + ' кристаллов!' };
      }
      if (cmd === 'adopt_potions') {
        const cnt = Math.max(1, Math.min(999, Math.floor(Number(p.amount ?? payload) || 10)));
        state.potions.ride = (state.potions.ride || 0) + cnt;
        state.potions.fly = (state.potions.fly || 0) + cnt;
        state.potions.luck = (state.potions.luck || 0) + cnt;
        syncAllSubGameHuds();
        return { ok: true, msg: '+' + cnt + ' зелий Райда, Полёта и Удачи!' };
      }
      if (cmd === 'adopt_potion') {
        const pType = ['ride', 'fly', 'luck'].includes(p.potionType) ? p.potionType : 'ride';
        const cnt = Math.max(1, Math.min(999, Math.floor(Number(p.amount) || 1)));
        state.potions[pType] = (state.potions[pType] || 0) + cnt;
        syncAllSubGameHuds();
        const label = pType === 'fly' ? 'Полёта (F)' : pType === 'luck' ? 'Удачи' : 'Райда (R)';
        return { ok: true, msg: '+' + cnt + ' зелий ' + label + '!' };
      }
      if (cmd === 'adopt_pet') {
        const petId = String(p.petId || 'astral_crown_dragon');
        const neonTier = Math.max(0, Math.min(2, Number(p.neonTier) || 0));
        const canRide = p.canRide !== undefined ? !!p.canRide : !isGift;
        const canFly = p.canFly !== undefined ? !!p.canFly : !isGift;
        const acc = typeof p.accessory === 'string' && p.accessory ? p.accessory : 'none';
        const entry = makePetEntry(petId, neonTier, canRide, canFly, acc);
        if (typeof p.stage === 'number' && isFinite(p.stage)) {
          entry.stage = Math.max(0, Math.min(4, Math.floor(p.stage)));
        }
        if (typeof p.xp === 'number' && isFinite(p.xp)) {
          entry.xp = Math.max(0, Math.floor(p.xp));
        }
        state.ownedPets.unshift(entry);
        if (!isGift || !state.equippedPetUid) {
          state.equippedPetUid = entry.uid;
        }
        syncAllSubGameHuds();
        const def = Data.getPetById(petId);
        return { ok: true, msg: 'Питомец ' + (def ? def.name : petId) + '!' };
      }
      if (cmd === 'ps99_coins') {
        if (!state.ps99 && PS99) state.ps99 = PS99.createDefaultPs99State();
        const amt = Math.max(1, Number(p.amount ?? payload) || 1e15);
        state.ps99.coins = (state.ps99.coins || 0) + amt;
        syncAllSubGameHuds();
        return { ok: true, msg: '+' + Math.floor(amt).toLocaleString('ru-RU') + ' монет PS99!' };
      }
      if (cmd === 'ps99_diamonds') {
        if (!state.ps99 && PS99) state.ps99 = PS99.createDefaultPs99State();
        const amt = Math.max(1, Math.floor(Number(p.amount ?? payload) || 1000000));
        state.ps99.diamonds = (state.ps99.diamonds || 0) + amt;
        syncAllSubGameHuds();
        return { ok: true, msg: '+' + amt.toLocaleString('ru-RU') + ' алмазов PS99!' };
      }
      if (cmd === 'ps99_wealth') {
        if (!state.ps99 && PS99) state.ps99 = PS99.createDefaultPs99State();
        state.ps99.coins = (state.ps99.coins || 0) + 1e15;
        state.ps99.diamonds = (state.ps99.diamonds || 0) + 1000000;
        syncAllSubGameHuds();
        return { ok: true, msg: 'Выдано +1Qa монет и +1M алмазов PS99!' };
      }
      if (cmd === 'ps99_zones') {
        if (PS99 && PS99.unlockAllZones) PS99.unlockAllZones();
        syncAllSubGameHuds();
        return { ok: true, msg: 'Все 50 локаций PS99 открыты, барьеры сняты!' };
      }
      if (cmd === 'ps99_passes') {
        if (PS99 && PS99.grantAllPassesAndBoards) PS99.grantAllPassesAndBoards();
        syncAllSubGameHuds();
        return { ok: true, msg: 'Выданы все 8 Геймпасов и 6 3D Ховербордов!' };
      }
      if (cmd === 'ps99_rebirth') {
        if (!state.ps99 && PS99) state.ps99 = PS99.createDefaultPs99State();
        state.ps99.rebirths = Math.min(10, (state.ps99.rebirths || 0) + 1);
        state.ps99.upgrades.equipSlots = 11;
        state.ps99.upgrades.tapPower = 25;
        state.ps99.upgrades.petSpeed = 18;
        state.ps99.upgrades.eggLuck = 20;
        state.ps99.upgrades.magnet = 20;
        syncAllSubGameHuds();
        return { ok: true, msg: 'Перерождение #' + state.ps99.rebirths + ' и макс. улучшения PS99!' };
      }
      if (cmd === 'ps99_pet') {
        const petId = String(p.petId || 'mega_cosmic_dragon');
        const variant = Math.max(0, Math.min(3, Number(p.variant) || 0));
        if (PS99 && PS99.spawnAdminPet) {
          const def = PS99.spawnAdminPet(petId, variant);
          syncAllSubGameHuds();
          return { ok: true, msg: 'Питомец PS99: ' + (def ? def.name : petId) + '!' };
        }
      }
      if (cmd === 'ps99_hoverboard') {
        if (!state.ps99 && PS99) state.ps99 = PS99.createDefaultPs99State();
        const psData = window.PS99Data;
        const boardId = String(p.boardId || '');
        const hb = psData && Array.isArray(psData.HOVERBOARDS) ? psData.HOVERBOARDS.find(b => b.id === boardId) : null;
        if (!hb) return { ok: false, msg: 'Неизвестный ховерборд' };
        if (!Array.isArray(state.ps99.ownedHoverboards)) state.ps99.ownedHoverboards = [];
        if (state.ps99.ownedHoverboards.includes(hb.id)) {
          const comp = Math.max(1000, Math.round((hb.cost || 100) * 150));
          state.ps99.diamonds = (state.ps99.diamonds || 0) + comp;
          syncAllSubGameHuds();
          return { ok: true, msg: hb.name + ' (уже есть — компенсация +' + comp.toLocaleString('ru-RU') + ' алмазов PS99!)' };
        }
        state.ps99.ownedHoverboards.push(hb.id);
        if (!state.ps99.equippedHoverboard) state.ps99.equippedHoverboard = hb.id;
        syncAllSubGameHuds();
        return { ok: true, msg: 'Ховерборд ' + hb.name + '!' };
      }
      if (cmd === 'mmo_gold') {
        const mm = ensureMmorpgBagSynced();
        if (!mm) return { ok: false, msg: 'MMORPG не загружен' };
        const amt = Math.max(1, Math.min(1000000000, Math.floor(Number(p.amount) || 0)));
        if (amt <= 0) return { ok: false, msg: 'Некорректная сумма' };
        mm.gold = Math.floor(mm.gold || 0) + amt;
        syncAllSubGameHuds();
        return { ok: true, msg: '+' + amt.toLocaleString('ru-RU') + ' серебра в Albion MMORPG!' };
      }
      if (cmd === 'mmo_item') {
        const mm = ensureMmorpgBagSynced();
        if (!mm || !MMORPGData) return { ok: false, msg: 'MMORPG не загружен' };
        const item = MMORPGData.getItemById(String(p.itemId || ''));
        if (!item) return { ok: false, msg: 'Неизвестный предмет MMORPG' };
        const ench = Math.max(0, Math.min(4, Math.floor(Number(p.enchant) || 0)));
        const uid = 'bg_gift_' + Date.now() + '_' + Math.floor(Math.random() * 99999);
        mm.bag.push({ uid, itemId: item.id, enchant: ench });
        mm.ownedItemIds = Array.from(new Set(mm.bag.map(e => e.itemId)));
        syncAllSubGameHuds();
        return { ok: true, msg: item.name + (ench > 0 ? ' .' + ench : '') + ' (Albion MMORPG)!' };
      }
      if (cmd === 'mmo_food') {
        const mm = ensureMmorpgBagSynced();
        if (!mm || !MMORPGData) return { ok: false, msg: 'MMORPG не загружен' };
        const food = MMORPGData.getFoodDef(String(p.foodId || ''));
        const amt = Math.max(1, Math.min(999, Math.floor(Number(p.amount) || 1)));
        if (!food) return { ok: false, msg: 'Неизвестная еда' };
        mm.foodBag[food.id] = Math.floor(mm.foodBag[food.id] || 0) + amt;
        syncAllSubGameHuds();
        return { ok: true, msg: '+' + amt + 'x ' + food.name + ' (Albion MMORPG)!' };
      }
      if (cmd === 'mmo_potions') {
        const mm = ensureMmorpgBagSynced();
        if (!mm) return { ok: false, msg: 'MMORPG не загружен' };
        const kind = p.kind === 'mp' ? 'mp' : 'hp';
        const amt = Math.max(1, Math.min(999, Math.floor(Number(p.amount) || 1)));
        if (kind === 'mp') {
          mm.manaPotions = Math.floor(mm.manaPotions || 0) + amt;
        } else {
          mm.potions = Math.floor(mm.potions || 0) + amt;
        }
        syncAllSubGameHuds();
        return { ok: true, msg: '+' + amt + (kind === 'mp' ? ' зелий маны (MP)' : ' зелий здоровья (HP)') + ' в Albion MMORPG!' };
      }
      if (cmd === 'mmo_mount') {
        const mm = ensureMmorpgBagSynced();
        if (!mm || !MMORPGData) return { ok: false, msg: 'MMORPG не загружен' };
        const mountId = String(p.mountId || '');
        const mDef = Array.isArray(MMORPGData.MOUNTS_15) ? MMORPGData.MOUNTS_15.find(m => m.id === mountId) : null;
        if (!mDef) return { ok: false, msg: 'Неизвестный маунт' };
        if (mm.ownedMounts.includes(mDef.id)) {
          const comp = Math.max(500, Math.round((mDef.costGold || 1000) * 0.5));
          mm.gold = Math.floor(mm.gold || 0) + comp;
          syncAllSubGameHuds();
          return { ok: true, msg: mDef.name + ' (уже есть — компенсация +' + comp.toLocaleString('ru-RU') + ' серебра!)' };
        }
        mm.ownedMounts.push(mDef.id);
        syncAllSubGameHuds();
        return { ok: true, msg: 'Маунт ' + mDef.name + ' (Albion MMORPG)!' };
      }
      if (cmd === 'drive_car') {
        const DW = window.DriveWorld3D;
        if (!state.drive && Drive) state.drive = Drive.createDefaultDriveState();
        const carId = String(p.carId || '');
        const carDef = DW && DW.CARS ? DW.CARS.find(c => c.id === carId) : null;
        if (!carDef || !state.drive) return { ok: false, msg: 'Неизвестная машина' };
        if (!Array.isArray(state.drive.ownedCars)) state.drive.ownedCars = ['street_hatch'];
        if (state.drive.ownedCars.includes(carDef.id)) {
          const comp = Math.max(1500, Math.round((carDef.costCoins || 3000) * 0.5));
          state.coins = Math.floor(state.coins || 0) + comp;
          syncAllSubGameHuds();
          return { ok: true, msg: carDef.name + ' (уже есть — компенсация +' + comp.toLocaleString('ru-RU') + ' монет!)' };
        }
        state.drive.ownedCars.push(carDef.id);
        syncAllSubGameHuds();
        return { ok: true, msg: 'Машина ' + carDef.name + ' (Мега Драйв 3D)!' };
      }
      if (cmd === 'drive_paint') {
        const DW = window.DriveWorld3D;
        if (!state.drive && Drive) state.drive = Drive.createDefaultDriveState();
        const paintId = String(p.paintId || '');
        const paintDef = DW && DW.PAINTS ? DW.PAINTS.find(pt => pt.id === paintId) : null;
        if (!paintDef || !state.drive) return { ok: false, msg: 'Неизвестная краска' };
        if (!Array.isArray(state.drive.ownedPaints)) state.drive.ownedPaints = ['sky', 'crimson', 'amber'];
        if (state.drive.ownedPaints.includes(paintDef.id)) {
          const comp = Math.max(1000, Math.round((paintDef.cost || 2000) * 0.5));
          state.coins = Math.floor(state.coins || 0) + comp;
          syncAllSubGameHuds();
          return { ok: true, msg: 'Краска «' + paintDef.name + '» (уже есть — компенсация +' + comp.toLocaleString('ru-RU') + ' монет!)' };
        }
        state.drive.ownedPaints.push(paintDef.id);
        syncAllSubGameHuds();
        return { ok: true, msg: 'Краска «' + paintDef.name + '» (Мега Драйв 3D)!' };
      }
      if (cmd === 'gorilla_bananas') {
        if (!state.gorilla && Gorilla) state.gorilla = Gorilla.createDefaultGorillaState();
        const amt = Math.max(1, Math.min(10000000, Math.floor(Number(p.amount) || 0)));
        if (!state.gorilla || amt <= 0) return { ok: false, msg: 'Некорректное количество бананов' };
        state.gorilla.bananas = Math.floor(state.gorilla.bananas || 0) + amt;
        syncAllSubGameHuds();
        return { ok: true, msg: '+' + amt.toLocaleString('ru-RU') + ' бананов (Горилла 3D)!' };
      }
      if (cmd === 'gorilla_skin') {
        const GW = window.GorillaWorld3D;
        if (!state.gorilla && Gorilla) state.gorilla = Gorilla.createDefaultGorillaState();
        const skinId = String(p.skinId || '');
        const sk = GW && GW.SKINS ? GW.SKINS.find(s => s.id === skinId) : null;
        if (!sk || !state.gorilla) return { ok: false, msg: 'Неизвестный скин гориллы' };
        if (!Array.isArray(state.gorilla.ownedSkins)) state.gorilla.ownedSkins = ['classic'];
        if (state.gorilla.ownedSkins.includes(sk.id)) {
          const comp = Math.max(60, Math.round((sk.cost || 150) * 0.5));
          state.gorilla.bananas = Math.floor(state.gorilla.bananas || 0) + comp;
          syncAllSubGameHuds();
          return { ok: true, msg: 'Скин «' + sk.name + '» (уже есть — компенсация +' + comp + ' бананов!)' };
        }
        state.gorilla.ownedSkins.push(sk.id);
        syncAllSubGameHuds();
        return { ok: true, msg: 'Скин «' + sk.name + '» (Горилла 3D)!' };
      }
      if (cmd === 'gorilla_hat') {
        const GW = window.GorillaWorld3D;
        if (!state.gorilla && Gorilla) state.gorilla = Gorilla.createDefaultGorillaState();
        const hatId = String(p.hatId || '');
        const ht = GW && GW.HATS ? GW.HATS.find(h => h.id === hatId) : null;
        if (!ht || !state.gorilla) return { ok: false, msg: 'Неизвестная шапка гориллы' };
        if (!Array.isArray(state.gorilla.ownedHats)) state.gorilla.ownedHats = ['none'];
        if (state.gorilla.ownedHats.includes(ht.id)) {
          const comp = Math.max(50, Math.round((ht.cost || 120) * 0.5));
          state.gorilla.bananas = Math.floor(state.gorilla.bananas || 0) + comp;
          syncAllSubGameHuds();
          return { ok: true, msg: 'Украшение «' + ht.name + '» (уже есть — компенсация +' + comp + ' бананов!)' };
        }
        state.gorilla.ownedHats.push(ht.id);
        syncAllSubGameHuds();
        return { ok: true, msg: 'Украшение «' + ht.name + '» (Горилла 3D)!' };
      }
      if (cmd === 'gorilla_all') {
        if (Gorilla && Gorilla.unlockAllCosmetics) Gorilla.unlockAllCosmetics();
        syncAllSubGameHuds();
        return { ok: true, msg: 'Открыты все скины, шапки и +500 бананов в Горилла 3D!' };
      }
      if (cmd === 'drive_all') {
        if (Drive && Drive.unlockAllCars) Drive.unlockAllCars();
        syncAllSubGameHuds();
        return { ok: true, msg: 'Открыты все машины и краски в Мега Драйв 3D!' };
      }
      return { ok: false, msg: 'Неизвестная команда' };
    },

    runAdminCommand(cmd, payload) {
      if (!state.isAdmin) return { ok: false, msg: 'Нет прав администратора!' };
      if (cmd === 'adopt_coins' && (payload === undefined || payload === null)) {
        state.coins += 250000;
        state.gems += 5000;
        syncAllSubGameHuds();
        return { ok: true, msg: '+250 000 монет и +5 000 кристаллов!' };
      }
      return this.applyGrantLocally(cmd, payload);
    },

    sendGrantToPlayer(targetPlayerId, grantType, payloadObj) {
      if (!state.isAdmin) return { ok: false, msg: 'Нет прав администратора!' };
      const cleanId = String(targetPlayerId || '').trim();
      if (!/^[a-zA-Z0-9_-]{6,48}$/.test(cleanId)) {
        return { ok: false, msg: 'Укажи корректный ID игрока (например ID_1234567)' };
      }
      if (cleanId === state.playerId) {
        return this.applyGrantLocally(grantType, payloadObj);
      }
      if (!Online) return { ok: false, msg: 'Онлайн модуль не загружен' };
      const res = Online.sendAdminGrant(cleanId, grantType, payloadObj || {}, state.playerId);
      if (!res.ok) return res;
      return { ok: true, msg: `Отправляем награду игроку ${cleanId}...` };
    },

    ensureMmorpgBagSynced,

    isGiftSending() {
      return !!pendingGiftTx;
    },

    handleGrantSent(data) {
      if (!pendingGiftTx) return false;
      const tx = pendingGiftTx;
      pendingGiftTx = null;
      if (tx.timerId) clearTimeout(tx.timerId);
      if (data && data.ok) {
        Audio.playCoin();
        saveNow();
        UI.showToast(`Подарок отправлен (${tx.summary}) игроку ${tx.targetId}!`, 'gold');
      } else {
        try { tx.rollback(); } catch (e) {}
        syncAllSubGameHuds();
        const err = (data && data.error) || '';
        UI.showToast(
          err === 'http_404' || err === 'http_403'
            ? 'Ошибка Supabase (таблица player_grants) — подарок возвращён!'
            : 'Не удалось доставить подарок — предмет возвращён!',
          'violet'
        );
      }
      if (UI && UI.onGiftTxSettled) UI.onGiftTxSettled(!!(data && data.ok));
      return true;
    },

    sendPlayerGift(targetPlayerId, giftSpec) {
      const cleanId = String(targetPlayerId || '').trim();
      if (!/^[a-zA-Z0-9_-]{6,48}$/.test(cleanId)) {
        return { ok: false, msg: 'Укажи корректный ID получателя (например ID_1234567)' };
      }
      if (cleanId === state.playerId) {
        return { ok: false, msg: 'Нельзя отправить подарок самому себе!' };
      }
      if (!Online || !Online.isConfigured()) {
        return { ok: false, msg: 'Сначала подключи Supabase в разделе «Онлайн»!' };
      }
      if (pendingGiftTx) {
        return { ok: false, msg: 'Подожди завершения предыдущей отправки!' };
      }

      const spec = giftSpec && typeof giftSpec === 'object' ? giftSpec : {};
      const type = String(spec.type || '');
      let grantPayload = null;
      let summary = '';
      let rollback = null;

      if (type === 'aisiki') {
        const amt = Math.floor(Number(spec.amount) || 0);
        if (amt < 1) return { ok: false, msg: 'Укажи сумму от 1 Айсика' };
        if (Math.floor(state.aisiki || 0) < amt) return { ok: false, msg: 'Недостаточно Айсиков!' };
        state.aisiki = Math.floor(state.aisiki || 0) - amt;
        grantPayload = { amount: amt };
        summary = `${amt.toLocaleString('ru-RU')} Айсиков`;
        rollback = () => { state.aisiki = Math.floor(state.aisiki || 0) + amt; };
      } else if (type === 'adopt_coins') {
        const amt = Math.floor(Number(spec.amount) || 0);
        if (amt < 1) return { ok: false, msg: 'Укажи сумму от 1 монеты' };
        if (Math.floor(state.coins || 0) < amt) return { ok: false, msg: 'Недостаточно монет!' };
        state.coins = Math.floor(state.coins || 0) - amt;
        grantPayload = { amount: amt };
        summary = `${amt.toLocaleString('ru-RU')} монет`;
        rollback = () => { state.coins = Math.floor(state.coins || 0) + amt; };
      } else if (type === 'adopt_gems') {
        const amt = Math.floor(Number(spec.amount) || 0);
        if (amt < 1) return { ok: false, msg: 'Укажи сумму от 1 кристалла' };
        if (Math.floor(state.gems || 0) < amt) return { ok: false, msg: 'Недостаточно кристаллов!' };
        state.gems = Math.floor(state.gems || 0) - amt;
        grantPayload = { amount: amt };
        summary = `${amt.toLocaleString('ru-RU')} кристаллов`;
        rollback = () => { state.gems = Math.floor(state.gems || 0) + amt; };
      } else if (type === 'adopt_potion') {
        const pType = ['ride', 'fly', 'luck'].includes(spec.potionType) ? spec.potionType : '';
        const amt = Math.floor(Number(spec.amount) || 1);
        if (!pType || amt < 1) return { ok: false, msg: 'Некорректное зелье' };
        if ((state.potions[pType] || 0) < amt) return { ok: false, msg: 'Недостаточно зелий!' };
        state.potions[pType] = (state.potions[pType] || 0) - amt;
        const label = pType === 'fly' ? 'Полёта' : pType === 'luck' ? 'Удачи' : 'Райда';
        grantPayload = { potionType: pType, amount: amt };
        summary = `${amt}x зелье ${label}`;
        rollback = () => { state.potions[pType] = (state.potions[pType] || 0) + amt; };
      } else if (type === 'adopt_pet') {
        if (!Array.isArray(state.ownedPets) || state.ownedPets.length <= 1) {
          return { ok: false, msg: 'Нельзя подарить последнего питомца в Драконьем Крае!' };
        }
        const idx = state.ownedPets.findIndex(p => p.uid === spec.uid);
        if (idx < 0) return { ok: false, msg: 'Питомец не найден!' };
        const entry = state.ownedPets[idx];
        const prevEquipped = state.equippedPetUid;
        state.ownedPets.splice(idx, 1);
        if (state.equippedPetUid === entry.uid) {
          state.equippedPetUid = state.ownedPets[0] ? state.ownedPets[0].uid : null;
        }
        const def = Data.getPetById(entry.petId);
        grantPayload = {
          petId: entry.petId,
          neonTier: entry.neonTier || 0,
          stage: entry.stage || 0,
          xp: entry.xp || 0,
          canRide: !!entry.canRide,
          canFly: !!entry.canFly,
          accessory: entry.accessory || 'none'
        };
        summary = (entry.neonTier === 2 ? 'Мега ' : entry.neonTier === 1 ? 'Неон ' : '') + (def ? def.name : entry.petId);
        rollback = () => {
          state.ownedPets.splice(Math.min(idx, state.ownedPets.length), 0, entry);
          state.equippedPetUid = prevEquipped;
        };
      } else if (type === 'ps99_coins') {
        if (!state.ps99) return { ok: false, msg: 'Данные Pet Sim 99 не найдены' };
        const amt = Math.floor(Number(spec.amount) || 0);
        if (amt < 1) return { ok: false, msg: 'Укажи сумму от 1 монеты PS99' };
        if (Math.floor(state.ps99.coins || 0) < amt) return { ok: false, msg: 'Недостаточно монет PS99!' };
        state.ps99.coins = Math.floor(state.ps99.coins || 0) - amt;
        grantPayload = { amount: amt };
        summary = `${amt.toLocaleString('ru-RU')} монет PS99`;
        rollback = () => { state.ps99.coins = Math.floor(state.ps99.coins || 0) + amt; };
      } else if (type === 'ps99_diamonds') {
        if (!state.ps99) return { ok: false, msg: 'Данные Pet Sim 99 не найдены' };
        const amt = Math.floor(Number(spec.amount) || 0);
        if (amt < 1) return { ok: false, msg: 'Укажи сумму от 1 алмаза PS99' };
        if (Math.floor(state.ps99.diamonds || 0) < amt) return { ok: false, msg: 'Недостаточно алмазов PS99!' };
        state.ps99.diamonds = Math.floor(state.ps99.diamonds || 0) - amt;
        grantPayload = { amount: amt };
        summary = `${amt.toLocaleString('ru-RU')} алмазов PS99`;
        rollback = () => { state.ps99.diamonds = Math.floor(state.ps99.diamonds || 0) + amt; };
      } else if (type === 'ps99_pet') {
        if (!state.ps99 || !Array.isArray(state.ps99.pets) || state.ps99.pets.length <= 1) {
          return { ok: false, msg: 'Нельзя подарить последнего питомца в Pet Sim 99!' };
        }
        const idx = state.ps99.pets.findIndex(p => p.uid === spec.uid);
        if (idx < 0) return { ok: false, msg: 'Питомец PS99 не найден!' };
        const entry = state.ps99.pets[idx];
        const prevEquipped = Array.isArray(state.ps99.equippedUids) ? state.ps99.equippedUids.slice() : [];
        const prevMounted = state.ps99.mountedTitanicUid || null;
        const prevRiding = !!state.ps99.ridingTitanic;
        state.ps99.pets.splice(idx, 1);
        if (Array.isArray(state.ps99.equippedUids)) {
          state.ps99.equippedUids = state.ps99.equippedUids.filter(u => u !== entry.uid);
        }
        if (state.ps99.mountedTitanicUid === entry.uid) {
          state.ps99.mountedTitanicUid = null;
          state.ps99.ridingTitanic = false;
        }
        if (PS99 && PS99.autoEquipBest) PS99.autoEquipBest(true);
        const psData = window.PS99Data;
        const def = psData && psData.ALL_PETS_MAP ? psData.ALL_PETS_MAP[entry.petId] : null;
        grantPayload = { petId: entry.petId, variant: entry.variant || 0 };
        summary = (def ? def.name : entry.petId) + ' (PS99)';
        rollback = () => {
          state.ps99.pets.splice(Math.min(idx, state.ps99.pets.length), 0, entry);
          state.ps99.equippedUids = prevEquipped;
          state.ps99.mountedTitanicUid = prevMounted;
          state.ps99.ridingTitanic = prevRiding;
          if (PS99 && PS99.autoEquipBest) PS99.autoEquipBest(true);
        };
      } else if (type === 'ps99_hoverboard') {
        if (!state.ps99 || !Array.isArray(state.ps99.ownedHoverboards)) {
          return { ok: false, msg: 'Ховерборд не найден!' };
        }
        const boardId = String(spec.boardId || '');
        const idx = state.ps99.ownedHoverboards.indexOf(boardId);
        if (idx < 0) return { ok: false, msg: 'У тебя нет этого ховерборда!' };
        const prevBoards = state.ps99.ownedHoverboards.slice();
        const prevEq = state.ps99.equippedHoverboard || null;
        const prevActive = !!state.ps99.hoverboardActive;
        state.ps99.ownedHoverboards.splice(idx, 1);
        if (state.ps99.equippedHoverboard === boardId) {
          state.ps99.equippedHoverboard = state.ps99.ownedHoverboards[0] || null;
          if (!state.ps99.equippedHoverboard) state.ps99.hoverboardActive = false;
        }
        const psData = window.PS99Data;
        const hb = psData && psData.HOVERBOARDS ? psData.HOVERBOARDS.find(b => b.id === boardId) : null;
        grantPayload = { boardId };
        summary = hb ? hb.name : boardId;
        rollback = () => {
          state.ps99.ownedHoverboards = prevBoards;
          state.ps99.equippedHoverboard = prevEq;
          state.ps99.hoverboardActive = prevActive;
        };
      } else if (type === 'mmo_gold') {
        const mm = ensureMmorpgBagSynced();
        const amt = Math.floor(Number(spec.amount) || 0);
        if (!mm || amt < 1) return { ok: false, msg: 'Укажи сумму от 1 серебра' };
        if (Math.floor(mm.gold || 0) < amt) return { ok: false, msg: 'Недостаточно серебра в Albion MMORPG!' };
        mm.gold = Math.floor(mm.gold || 0) - amt;
        grantPayload = { amount: amt };
        summary = `${amt.toLocaleString('ru-RU')} серебра (MMORPG)`;
        rollback = () => { mm.gold = Math.floor(mm.gold || 0) + amt; };
      } else if (type === 'mmo_item') {
        const mm = ensureMmorpgBagSynced();
        if (!mm || !MMORPGData) return { ok: false, msg: 'Инвентарь MMORPG не найден' };
        const idx = mm.bag.findIndex(e => e.uid === spec.uid);
        if (idx < 0) return { ok: false, msg: 'Предмет не найден в рюкзаке!' };
        const entry = mm.bag[idx];
        const item = MMORPGData.getItemById(entry.itemId);
        if (!item) return { ok: false, msg: 'Предмет не найден!' };
        if (mm.bag.length <= 1) return { ok: false, msg: 'Нельзя подарить последний предмет!' };
        if (item.slot === 'weapon') {
          const wCount = mm.bag.filter(e => {
            const it = MMORPGData.getItemById(e.itemId);
            return it && it.slot === 'weapon';
          }).length;
          if (wCount <= 1) return { ok: false, msg: 'Нельзя подарить последнее оружие!' };
        }
        if (item.slot === 'armor') {
          const aCount = mm.bag.filter(e => {
            const it = MMORPGData.getItemById(e.itemId);
            return it && it.slot === 'armor';
          }).length;
          if (aCount <= 1) return { ok: false, msg: 'Нельзя подарить последнюю броню!' };
        }
        const prevSlots = Object.assign({}, mm.equippedSlots);
        const prevWepType = mm.equippedWeaponTypeId;
        mm.bag.splice(idx, 1);
        mm.ownedItemIds = Array.from(new Set(mm.bag.map(e => e.itemId)));
        Object.keys(mm.equippedSlots).forEach(sl => {
          if (mm.equippedSlots[sl] === entry.uid) {
            const fallback = mm.bag.find(e => {
              const it = MMORPGData.getItemById(e.itemId);
              return it && it.slot === sl && MMORPGData.canEquipItem(mm, it).ok;
            });
            mm.equippedSlots[sl] = fallback ? fallback.uid : null;
          }
        });
        const eqWep = mm.equippedSlots.weapon ? mm.bag.find(e => e.uid === mm.equippedSlots.weapon) : null;
        const eqWepItem = eqWep ? MMORPGData.getItemById(eqWep.itemId) : null;
        mm.equippedWeaponTypeId = (eqWepItem && eqWepItem.weaponTypeId) ? eqWepItem.weaponTypeId : 'sword';
        grantPayload = { itemId: entry.itemId, enchant: entry.enchant || 0 };
        summary = item.name + (entry.enchant > 0 ? ' .' + entry.enchant : '');
        rollback = () => {
          mm.bag.splice(Math.min(idx, mm.bag.length), 0, entry);
          mm.ownedItemIds = Array.from(new Set(mm.bag.map(e => e.itemId)));
          mm.equippedSlots = prevSlots;
          mm.equippedWeaponTypeId = prevWepType;
        };
      } else if (type === 'mmo_food') {
        const mm = ensureMmorpgBagSynced();
        const foodId = String(spec.foodId || '');
        const amt = Math.floor(Number(spec.amount) || 1);
        const food = MMORPGData ? MMORPGData.getFoodDef(foodId) : null;
        if (!mm || !food || amt < 1) return { ok: false, msg: 'Еда не найдена' };
        if (Math.floor(mm.foodBag[foodId] || 0) < amt) return { ok: false, msg: 'Недостаточно еды!' };
        mm.foodBag[foodId] = Math.floor(mm.foodBag[foodId] || 0) - amt;
        if (mm.foodBag[foodId] <= 0) delete mm.foodBag[foodId];
        grantPayload = { foodId, amount: amt };
        summary = `${amt}x ${food.name}`;
        rollback = () => { mm.foodBag[foodId] = Math.floor(mm.foodBag[foodId] || 0) + amt; };
      } else if (type === 'mmo_potions') {
        const mm = ensureMmorpgBagSynced();
        const kind = spec.kind === 'mp' ? 'mp' : 'hp';
        const amt = Math.floor(Number(spec.amount) || 1);
        if (!mm || amt < 1) return { ok: false, msg: 'Некорректное количество' };
        const cur = kind === 'mp' ? Math.floor(mm.manaPotions || 0) : Math.floor(mm.potions || 0);
        if (cur < amt) return { ok: false, msg: 'Недостаточно зелий MMORPG!' };
        if (kind === 'mp') mm.manaPotions = cur - amt;
        else mm.potions = cur - amt;
        grantPayload = { kind, amount: amt };
        summary = `${amt}x зелье ${kind === 'mp' ? 'MP' : 'HP'}`;
        rollback = () => {
          if (kind === 'mp') mm.manaPotions = Math.floor(mm.manaPotions || 0) + amt;
          else mm.potions = Math.floor(mm.potions || 0) + amt;
        };
      } else if (type === 'mmo_mount') {
        const mm = ensureMmorpgBagSynced();
        const mountId = String(spec.mountId || '');
        if (!mm || !mountId || mountId === 'm_horse') {
          return { ok: false, msg: 'Стартового скакуна подарить нельзя!' };
        }
        const idx = mm.ownedMounts.indexOf(mountId);
        if (idx < 0) return { ok: false, msg: 'Маунт не найден!' };
        const prevMounts = mm.ownedMounts.slice();
        const prevEq = mm.equippedMountId;
        const prevAct = !!mm.mountActive;
        mm.ownedMounts.splice(idx, 1);
        if (mm.equippedMountId === mountId) {
          mm.equippedMountId = mm.ownedMounts[0] || 'm_horse';
          mm.mountActive = false;
        }
        const mDef = MMORPGData && MMORPGData.MOUNTS_15 ? MMORPGData.MOUNTS_15.find(m => m.id === mountId) : null;
        grantPayload = { mountId };
        summary = mDef ? mDef.name : mountId;
        rollback = () => {
          mm.ownedMounts = prevMounts;
          mm.equippedMountId = prevEq;
          mm.mountActive = prevAct;
        };
      } else if (type === 'drive_car') {
        const DW = window.DriveWorld3D;
        const carId = String(spec.carId || '');
        if (!state.drive || !Array.isArray(state.drive.ownedCars) || carId === 'street_hatch') {
          return { ok: false, msg: 'Стартовую машину подарить нельзя!' };
        }
        const idx = state.drive.ownedCars.indexOf(carId);
        if (idx < 0) return { ok: false, msg: 'Машина не найдена в гараже!' };
        const prevCars = state.drive.ownedCars.slice();
        const prevCarId = state.drive.carId;
        state.drive.ownedCars.splice(idx, 1);
        if (state.drive.carId === carId) {
          state.drive.carId = state.drive.ownedCars[0] || 'street_hatch';
        }
        const carDef = DW && DW.CARS ? DW.CARS.find(c => c.id === carId) : null;
        grantPayload = { carId };
        summary = carDef ? carDef.name : carId;
        rollback = () => {
          state.drive.ownedCars = prevCars;
          state.drive.carId = prevCarId;
        };
      } else if (type === 'drive_paint') {
        const DW = window.DriveWorld3D;
        const paintId = String(spec.paintId || '');
        if (['sky', 'crimson', 'amber'].includes(paintId)) {
          return { ok: false, msg: 'Стартовую краску подарить нельзя!' };
        }
        if (!state.drive || !Array.isArray(state.drive.ownedPaints)) return { ok: false, msg: 'Краска не найдена!' };
        const idx = state.drive.ownedPaints.indexOf(paintId);
        if (idx < 0) return { ok: false, msg: 'Краска не куплена!' };
        const paintDef = DW && DW.PAINTS ? DW.PAINTS.find(pt => pt.id === paintId) : null;
        const prevPaints = state.drive.ownedPaints.slice();
        const prevHex = state.drive.paintHex;
        state.drive.ownedPaints.splice(idx, 1);
        if (paintDef && state.drive.paintHex === paintDef.hex) {
          state.drive.paintHex = '#38BDF8';
        }
        grantPayload = { paintId };
        summary = paintDef ? ('Краска «' + paintDef.name + '»') : paintId;
        rollback = () => {
          state.drive.ownedPaints = prevPaints;
          state.drive.paintHex = prevHex;
        };
      } else if (type === 'gorilla_bananas') {
        if (!state.gorilla) return { ok: false, msg: 'Данные Горилла 3D не найдены' };
        const amt = Math.floor(Number(spec.amount) || 0);
        if (amt < 1) return { ok: false, msg: 'Укажи от 1 банана' };
        if (Math.floor(state.gorilla.bananas || 0) < amt) return { ok: false, msg: 'Недостаточно бананов!' };
        state.gorilla.bananas = Math.floor(state.gorilla.bananas || 0) - amt;
        grantPayload = { amount: amt };
        summary = `${amt.toLocaleString('ru-RU')} бананов`;
        rollback = () => { state.gorilla.bananas = Math.floor(state.gorilla.bananas || 0) + amt; };
      } else if (type === 'gorilla_skin') {
        const GW = window.GorillaWorld3D;
        const skinId = String(spec.skinId || '');
        if (!state.gorilla || !Array.isArray(state.gorilla.ownedSkins) || skinId === 'classic') {
          return { ok: false, msg: 'Базовый скин подарить нельзя!' };
        }
        const idx = state.gorilla.ownedSkins.indexOf(skinId);
        if (idx < 0) return { ok: false, msg: 'Скин не найден!' };
        const prevSkins = state.gorilla.ownedSkins.slice();
        const prevSkinId = state.gorilla.skinId;
        state.gorilla.ownedSkins.splice(idx, 1);
        if (state.gorilla.skinId === skinId) state.gorilla.skinId = 'classic';
        const sk = GW && GW.SKINS ? GW.SKINS.find(s => s.id === skinId) : null;
        grantPayload = { skinId };
        summary = sk ? ('Скин «' + sk.name + '»') : skinId;
        rollback = () => {
          state.gorilla.ownedSkins = prevSkins;
          state.gorilla.skinId = prevSkinId;
        };
      } else if (type === 'gorilla_hat') {
        const GW = window.GorillaWorld3D;
        const hatId = String(spec.hatId || '');
        if (!state.gorilla || !Array.isArray(state.gorilla.ownedHats) || hatId === 'none') {
          return { ok: false, msg: 'Базовый вид подарить нельзя!' };
        }
        const idx = state.gorilla.ownedHats.indexOf(hatId);
        if (idx < 0) return { ok: false, msg: 'Украшение не найдено!' };
        const prevHats = state.gorilla.ownedHats.slice();
        const prevHatId = state.gorilla.hatId;
        state.gorilla.ownedHats.splice(idx, 1);
        if (state.gorilla.hatId === hatId) state.gorilla.hatId = 'none';
        const ht = GW && GW.HATS ? GW.HATS.find(h => h.id === hatId) : null;
        grantPayload = { hatId };
        summary = ht ? ('Шапка «' + ht.name + '»') : hatId;
        rollback = () => {
          state.gorilla.ownedHats = prevHats;
          state.gorilla.hatId = prevHatId;
        };
      } else {
        return { ok: false, msg: 'Неизвестный тип подарка!' };
      }

      const txId = 'gift_' + Date.now() + '_' + Math.floor(Math.random() * 99999);
      const fullPayload = Object.assign({}, grantPayload, {
        isGift: true,
        senderId: state.playerId,
        senderNick: state.nickname || 'Игрок',
        txId
      });

      const timerId = setTimeout(() => {
        if (pendingGiftTx && pendingGiftTx.txId === txId) {
          gameApi.handleGrantSent({ ok: false, error: 'timeout' });
        }
      }, 10000);

      pendingGiftTx = { txId, targetId: cleanId, summary, rollback, timerId };
      syncAllSubGameHuds();

      const res = Online.sendAdminGrant(cleanId, type, fullPayload, 'gift:' + state.playerId);
      if (!res || !res.ok) {
        clearTimeout(timerId);
        pendingGiftTx = null;
        try { rollback(); } catch (e) {}
        syncAllSubGameHuds();
        return { ok: false, msg: (res && res.msg) || 'Не удалось отправить подарок!' };
      }
      return { ok: true, pending: true, msg: `Отправляем подарок (${summary}) игроку ${cleanId}...` };
    },

    addBonusCoins(amount) {
      state.coins += Math.max(0, Math.floor(amount || 0));
      scheduleSave();
      UI.refreshAll();
    },

    enterWorld() {
      mode = 'play';
      UI.setMode('play');
      Audio.startMusic();
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('PLAY');
      }
      if (!state.starterChosen || state.ownedPets.length === 0) {
        UI.openModal('starter');
      } else if (state.activeNeeds.length === 0) {
        spawnRandomNeed();
      }
    },

    returnToMenu() {
      mode = 'menu';
      player.isFlying = false;
      player.isRiding = false;
      activeCare = null;
      UI.updateCareProgress(null);
      UI.updateMovementHud(false, false);
      UI.setMode('menu');
      if (window.AndroidBridge && typeof window.AndroidBridge.onScreenChanged === 'function') {
        window.AndroidBridge.onScreenChanged('MENU');
      }
    },

    chooseStarter(petId) {
      const entry = makePetEntry(petId, 0, false, false, 'none');
      state.ownedPets = [entry];
      state.equippedPetUid = entry.uid;
      state.starterChosen = true;
      state.activeNeeds = ['food', 'school'];
      trackedStationId = 'cafe';
      spawnParticles(player.x, player.y + 1.6, player.z, '#4ADE80', 30);
      UI.showToast(`Твой первый питомец — ${Data.getPetById(petId).name}!`, 'gold');
      UI.refreshAll();
      saveNow();
    },

    /* STYLE BOUTIQUE: HERO CUSTOMIZATION & 3D PET ACCESSORIES */
    setHeroColor(part, hex) {
      if (!state.heroStyle) state.heroStyle = Data.createDefaultState().heroStyle;
      if (part === 'skin' || part === 'hair' || part === 'outfit') {
        state.heroStyle[part] = hex;
        rebuildHeroRig();
        spawnParticles(player.x, player.y + 1.5, player.z, hex, 14);
        scheduleSave();
      }
    },

    selectOrBuyHeroHat(hatId) {
      const hat = Data.HERO_HATS.find(h => h.id === hatId);
      if (!hat) return { ok: false, msg: 'Предмет не найден' };
      const owned = state.heroStyle.ownedHats || ['none'];
      if (!owned.includes(hatId)) {
        if (state.coins < hat.cost) {
          return { ok: false, msg: `Нужно ${hat.cost} монет! Зарабатывай в заданиях или мини-играх.` };
        }
        state.coins -= hat.cost;
        owned.push(hatId);
        state.heroStyle.ownedHats = owned;
      }
      state.heroStyle.hat = hatId;
      rebuildHeroRig();
      spawnParticles(player.x, player.y + 2.0, player.z, hat.color, 20);
      saveNow();
      return { ok: true, msg: hatId === 'none' ? 'Головной убор снят' : `Надето: ${hat.name}!` };
    },

    selectOrBuyPetAccessory(accId) {
      const entry = getActivePetEntry();
      if (!entry) return { ok: false, msg: 'Сначала выбери питомца!' };
      const acc = Data.PET_ACCESSORIES.find(a => a.id === accId);
      if (!acc) return { ok: false, msg: 'Украшение не найдено' };
      const owned = state.ownedPetAccessories || ['none'];
      if (!owned.includes(accId)) {
        if (state.coins < acc.cost) {
          return { ok: false, msg: `Нужно ${acc.cost} монет!` };
        }
        state.coins -= acc.cost;
        owned.push(accId);
        state.ownedPetAccessories = owned;
      }
      entry.accessory = accId;
      spawnParticles(companion.x, companion.y + 1.8, companion.z, acc.color, 20);
      saveNow();
      return { ok: true, msg: accId === 'none' ? 'Украшение снято' : `Питомец надел: ${acc.name}!` };
    },

    trackStation(stationId) {
      trackedStationId = stationId;
      UI.refreshAll();
    },

    equipPet(uid) {
      const found = state.ownedPets.find(p => p.uid === uid);
      if (!found) return;
      state.equippedPetUid = uid;
      if (!found.canRide && player.isRiding) player.isRiding = false;
      if (!found.canFly && player.isFlying) {
        player.isFlying = false;
        player.y = 0.25;
      }
      UI.updateMovementHud(player.isRiding, player.isFlying);
      UI.refreshAll();
      scheduleSave();
    },

    setRide(val) {
      const entry = getActivePetEntry();
      if (!entry) { UI.showToast('Сначала выбери питомца!', 'violet'); return; }
      if (val && !entry.canRide) {
        UI.showToast('Нужно Зелье Райда (R) — 2 500 монет!', 'violet');
        UI.openModal('potions');
        return;
      }
      player.isRiding = val;
      if (!val) player.isFlying = false;
      UI.updateMovementHud(player.isRiding, player.isFlying);
    },

    toggleRide() { this.setRide(!player.isRiding); },

    setFly(val) {
      const entry = getActivePetEntry();
      if (!entry) { UI.showToast('Сначала выбери питомца!', 'violet'); return; }
      if (val && !entry.canFly) {
        UI.showToast('Нужно Зелье Полёта (F) — 4 500 монет!', 'violet');
        UI.openModal('potions');
        return;
      }
      player.isFlying = val;
      if (val) {
        player.isRiding = true;
        if (player.y < 3.6) player.y = 4.6;
        player.vy = 2.0;
        Audio.playFlap();
      }
      UI.updateMovementHud(player.isRiding, player.isFlying);
    },

    toggleFly() { this.setFly(!player.isFlying); },

    triggerBoost() {
      if (player.boostCooldown > 0) return;
      player.boostTimer = 1.65;
      player.boostCooldown = 3.2;
      Audio.playBoost();
      spawnParticles(player.x, player.y + 1.0, player.z, '#38BDF8', 18);
    },

    setVerticalInput(dir) {
      player.verticalInput = dir;
      if (dir > 0 && !player.isFlying && player.y <= 0.35) {
        player.vy = 10.8;
        Audio.playClick();
      }
    },

    enterNearbyStation() {
      if (!nearbyStation) return;
      if (nearbyStation.modal) {
        UI.openModal(nearbyStation.modal);
      } else {
        UI.showToast(nearbyStation.name + ': приходи сюда, когда появится нужное задание!', 'violet');
      }
    },

    getEggWeights(egg) {
      const raw = egg.pool.map(pid => {
        const r = Data.getRarity(Data.getPetById(pid).rarity);
        let w = r.baseChance;
        if (state.luckActive) w = (r.id === 'common' || r.id === 'uncommon') ? w * 0.6 : w * 1.55;
        return w;
      });
      const sum = raw.reduce((a, b) => a + b, 0);
      return raw.map(w => (w / sum) * 100);
    },

    canHatchEgg(egg) {
      if (state.ownedPets.length >= 150) return { ok: false, msg: 'Инвентарь переполнен (150)!' };
      if (state.coins < egg.cost) return { ok: false, msg: `Нужно ${egg.cost} монет! Выполняй задания или мини-игры.` };
      return { ok: true };
    },

    hatchEgg(egg) {
      state.coins -= egg.cost;
      const weights = this.getEggWeights(egg);
      let roll = Math.random() * 100;
      let pickedId = egg.pool[0];
      for (let i = 0; i < egg.pool.length; i++) {
        roll -= weights[i];
        if (roll <= 0) { pickedId = egg.pool[i]; break; }
      }
      const entry = makePetEntry(pickedId, 0, false, false, 'none');
      state.ownedPets.unshift(entry);
      if (!state.equippedPetUid) state.equippedPetUid = entry.uid;
      state.stats.eggsHatched = (state.stats.eggsHatched || 0) + 1;
      grantPlayerXp(40);
      saveNow();
      return entry;
    },

    /* NEON & MEGA NEON FUSION SYSTEM (ONLY INSIDE 3D NEON CAVE) */
    fuseNeon(petId, targetTier) {
      const reqTier = targetTier - 1;
      const eligible = state.ownedPets.filter(p =>
        p.petId === petId && (p.neonTier || 0) === reqTier && Data.getStageInfo(p).isFullGrown
      );
      if (eligible.length < 4) {
        return { ok: false, msg: 'Нужно 4 одинаковых Фулл Гровн питомца!' };
      }
      const consumed = eligible.slice(0, 4);
      const consumedUids = new Set(consumed.map(c => c.uid));
      const keepRide = consumed.some(c => c.canRide);
      const keepFly = consumed.some(c => c.canFly);
      const keepAcc = (consumed.find(c => c.accessory && c.accessory !== 'none') || {}).accessory || 'none';

      state.ownedPets = state.ownedPets.filter(p => !consumedUids.has(p.uid));
      const fused = makePetEntry(petId, targetTier, keepRide, keepFly, keepAcc);
      state.ownedPets.unshift(fused);
      state.equippedPetUid = fused.uid;
      state.stats.neonsMade = (state.stats.neonsMade || 0) + 1;
      grantPlayerXp(targetTier === 2 ? 400 : 180);

      const pet = Data.getPetById(petId);
      spawnParticles(player.x, player.y + 2.0, player.z, targetTier === 2 ? '#FF3B8D' : pet.neonColor, 40);
      saveNow();
      return { ok: true, entry: fused };
    },

    buyLuck() {
      if (state.luckActive) return { ok: false, msg: 'x2 Удача уже активна!' };
      if (state.coins < 1800) return { ok: false, msg: 'Нужно 1 800 монет!' };
      state.coins -= 1800;
      state.luckActive = true;
      saveNow();
      return { ok: true };
    },

    buyPotion(id) {
      const p = Data.POTIONS.find(x => x.id === id);
      if (!p) return { ok: false, msg: 'Ошибка зелья' };
      if (state.coins < p.costCoins) return { ok: false, msg: `Нужно ${p.costCoins} монет!` };
      state.coins -= p.costCoins;
      state.potions[id] = (state.potions[id] || 0) + 1;
      saveNow();
      return { ok: true };
    },

    usePotion(id) {
      if ((state.potions[id] || 0) <= 0) return { ok: false, msg: 'Сначала купи это зелье!' };
      if (id === 'luck') {
        state.potions.luck -= 1;
        state.luckActive = true;
        saveNow();
        return { ok: true, msg: 'Эликсир x2 Удачи активирован!' };
      }
      const entry = getActivePetEntry();
      if (!entry) return { ok: false, msg: 'Нет активного питомца!' };
      const pet = Data.getPetById(entry.petId);
      if (id === 'ride') {
        if (entry.canRide) return { ok: false, msg: 'Этот питомец уже умеет возить (R)!' };
        state.potions.ride -= 1;
        entry.canRide = true;
        state.stats.potionsFed = (state.stats.potionsFed || 0) + 1;
        spawnParticles(companion.x, companion.y + 1.5, companion.z, '#FBBF24', 24);
        saveNow();
        return { ok: true, msg: `${pet.name} выпил Зелье Райда (R)!` };
      }
      if (id === 'fly') {
        if (entry.canFly) return { ok: false, msg: 'Этот питомец уже умеет летать (F)!' };
        state.potions.fly -= 1;
        entry.canFly = true;
        state.stats.potionsFed = (state.stats.potionsFed || 0) + 1;
        spawnParticles(companion.x, companion.y + 1.5, companion.z, '#E879F9', 26);
        saveNow();
        return { ok: true, msg: `${pet.name} выпил Зелье Полёта (F)!` };
      }
      return { ok: false, msg: 'Неизвестное зелье' };
    },

    buyShopItem(itemId) {
      const item = Data.SHOP_ITEMS.find(i => i.id === itemId);
      if (!item) return { ok: false, msg: 'Товар не найден' };
      if (state.coins < item.cost) return { ok: false, msg: `Не хватает монет (нужно ${item.cost})!` };
      state.coins -= item.cost;
      if (item.reward.gems) state.gems += item.reward.gems;
      if (item.reward.ridePotions) state.potions.ride += item.reward.ridePotions;
      if (item.reward.flyPotions) state.potions.fly += item.reward.flyPotions;
      if (item.reward.luckPotions) state.potions.luck += item.reward.luckPotions;
      saveNow();
      return { ok: true, msg: 'Куплено: ' + item.title };
    },

    claimQuest(qId) {
      const q = Data.QUEST_TEMPLATES.find(x => x.id === qId);
      if (!q || state.claimedQuests.includes(qId)) return { ok: false };
      if ((state.stats[q.stat] || 0) < q.target) return { ok: false };
      state.claimedQuests.push(qId);
      state.coins += q.rewardCoins;
      state.gems += q.rewardGems;
      grantPlayerXp(q.rewardXp);
      saveNow();
      return { ok: true, msg: `Награда: +${q.rewardCoins} монет, +${q.rewardGems} кристаллов!` };
    },

    updateSetting(key, val) {
      state.settings[key] = val;
      if (key === 'sfx' || key === 'music') Audio.setSettings(state.settings.sfx, state.settings.music);
      if (key === 'highQuality') renderer.setHighQuality(val);
      scheduleSave();
    },

    teleportToPlaza() {
      player.x = 0; player.y = 0.25; player.z = 22;
      player.vy = 0; player.isFlying = false;
      companion.x = 2.5; companion.z = 23.5;
      UI.updateMovementHud(player.isRiding, false);
    },

    resetProgress() {
      if (window.AndroidBridge && typeof window.AndroidBridge.clearState === 'function') {
        window.AndroidBridge.clearState();
      }
      const keepNick = state.nickname;
      const keepHud = state.hudLayouts;
      const keepGrants = state.claimedGrantIds;
      state = Data.createDefaultState();
      state.saveVersion = 5;
      state.nickname = keepNick;
      if (Array.isArray(keepGrants)) state.claimedGrantIds = keepGrants;
      if (keepHud && typeof keepHud === 'object') state.hudLayouts = keepHud;
      ensureOnlineAndPs99Defaults();
      if (window.HudEditor) window.HudEditor.applyAllLayouts();
      rebuildHeroRig();
      player.x = 0; player.y = 0.25; player.z = 22;
      player.isRiding = false; player.isFlying = false;
      trackedStationId = null;
      activeCare = null;
      UI.updateCareProgress(null);
      UI.updateMovementHud(false, false);
      saveNow();
      UI.refreshAll();
      if (mode === 'play') UI.openModal('starter');
      UI.showToast('Новая игра начата!', 'violet');
    }
  };

  /* ==================== INPUT HANDLERS ==================== */
  function setupInputs() {
    const canvas = document.getElementById('gameCanvas');
    const joyZone = document.getElementById('joystickZone');
    const joyKnob = document.getElementById('joystickKnob');

    const updateJoy = (cx, cy) => {
      const rect = joyZone.getBoundingClientRect();
      const ox = rect.left + rect.width / 2;
      const oy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.36;
      let dx = cx - ox, dy = cy - oy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
      joy.dx = dx / maxR;
      joy.dy = dy / maxR;
      joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    };

    joyZone.addEventListener('pointerdown', e => {
      e.preventDefault();
      Audio.unlock();
      joy.active = true;
      joy.id = e.pointerId;
      joyZone.setPointerCapture(e.pointerId);
      updateJoy(e.clientX, e.clientY);
    });
    joyZone.addEventListener('pointermove', e => {
      if (!joy.active || e.pointerId !== joy.id) return;
      updateJoy(e.clientX, e.clientY);
    });
    const endJoy = e => {
      if (e.pointerId !== joy.id) return;
      joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0;
      joyKnob.style.transform = 'translate(0px, 0px)';
    };
    joyZone.addEventListener('pointerup', endJoy);
    joyZone.addEventListener('pointercancel', endJoy);

    canvas.addEventListener('pointerdown', e => {
      if (UI.getActiveModal() || mode === 'hub' || mode === 'ps99' || mode === 'gorilla' || mode === 'drive' || mode === 'mmorpg' || mode === 'acestrike' || mode === 'minecraft' || mode === 'fishing' || mode === 'robcity') return;
      Audio.unlock();
      camDrag.active = true;
      camDrag.id = e.pointerId;
      camDrag.lastX = e.clientX;
      camDrag.lastY = e.clientY;
      if (mode === 'menu') menuAutoSpin = false;
    });
    window.addEventListener('pointermove', e => {
      if (!camDrag.active || e.pointerId !== camDrag.id) return;
      const dx = e.clientX - camDrag.lastX;
      const dy = e.clientY - camDrag.lastY;
      camDrag.lastX = e.clientX;
      camDrag.lastY = e.clientY;
      const sens = 0.0068 * (state.settings.camSens || 1.0);
      if (mode === 'menu') {
        menuOrbitYaw -= dx * sens;
        menuOrbitPitch = Math.max(0.08, Math.min(0.72, menuOrbitPitch + dy * sens * 0.7));
      } else if (mode === 'play') {
        camYaw -= dx * sens;
        camPitch = Math.max(0.10, Math.min(0.88, camPitch + dy * sens * 0.7));
      }
    });
    const endDrag = e => { if (e.pointerId === camDrag.id) camDrag.active = false; };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', e => {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
        return;
      }
      keys[e.code] = true;
      if (mode === 'play' && !UI.getActiveModal()) {
        if (e.code === 'KeyF') gameApi.toggleFly();
        if (e.code === 'KeyR') gameApi.toggleRide();
        if (e.code === 'KeyM') UI.openModal('bigmap');
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') gameApi.triggerBoost();
        if (e.code === 'Space' && !player.isFlying && player.y <= 0.35) player.vy = 10.8;
      }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
    window.addEventListener('resize', () => { if (renderer) renderer.resize(); });
  }

  /* ==================== SIMULATION UPDATE ==================== */
  function updateSimulation(dt, timeSec) {
    if (mode === 'ps99' || mode === 'gorilla' || mode === 'drive' || mode === 'mmorpg' || mode === 'acestrike' || mode === 'minecraft' || mode === 'fishing' || mode === 'robcity') return;
    if (mode === 'hub' || mode === 'menu') {
      if (menuAutoSpin || mode === 'hub') menuOrbitYaw += dt * 0.22;
      if (mode === 'menu' && Math.random() < dt * 10) {
        const sp = gameApi.getShowcasePet();
        spawnParticles((Math.random() - 0.5) * 4, 3.8 + Math.random() * 2, 16 + (Math.random() - 0.5) * 4, sp.neonColor, 1);
      }
    } else if (!UI.getActiveModal()) {
      const activeEntry = getActivePetEntry();
      const pet = activeEntry ? Data.getPetById(activeEntry.petId) : null;

      let ix = joy.dx, iy = joy.dy;
      if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
      const mag = Math.hypot(ix, iy);
      if (mag > 1) { ix /= mag; iy /= mag; }

      if (player.boostTimer > 0) player.boostTimer = Math.max(0, player.boostTimer - dt);
      if (player.boostCooldown > 0) player.boostCooldown = Math.max(0, player.boostCooldown - dt);

      const baseSpeed = player.isFlying
        ? (pet ? pet.flySpeed : 28)
        : (player.isRiding ? (pet ? pet.speed : 22) : 18.5);
      const boostMul = player.boostTimer > 0 ? 1.65 : 1.0;

      if (mag > 0.08) {
        const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
        const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw);
        const moveX = rightX * ix - fwdX * iy;
        const moveZ = rightZ * ix - fwdZ * iy;
        const moveLen = Math.hypot(moveX, moveZ) || 1;
        const nx = moveX / moveLen, nz = moveZ / moveLen;
        const spd = baseSpeed * boostMul * Math.min(1, mag);
        player.x += nx * spd * dt;
        player.z += nz * spd * dt;
        player.speed = spd;
        player.walkCycle += dt * (player.isRiding ? 11 : 10);

        const targetYaw = Math.atan2(nx, nz);
        let diff = targetYaw - player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.yaw += diff * Math.min(1, dt * 11);
      } else {
        player.speed *= Math.max(0, 1 - dt * 10);
      }

      // Vertical physics
      let vIn = player.verticalInput;
      if (keys['Space']) vIn = 1;
      if (keys['KeyC'] || keys['ControlLeft']) vIn = -1;

      if (player.isFlying) {
        const targetVy = vIn * 17.5;
        player.vy += (targetVy - player.vy) * Math.min(1, dt * 7);
        player.y += player.vy * dt;
        if (player.y < 1.8) { player.y = 1.8; player.vy = 0; }
        if (player.y > 76) { player.y = 76; player.vy = 0; }
      } else {
        player.vy -= 26 * dt;
        player.y += player.vy * dt;
        if (player.y <= 0.25) { player.y = 0.25; player.vy = 0; }
      }

      const maxR = World.WORLD_RADIUS - 5;
      const distFromOrigin = Math.hypot(player.x, player.z);
      if (distFromOrigin > maxR) {
        player.x = (player.x / distFromOrigin) * maxR;
        player.z = (player.z / distFromOrigin) * maxR;
      }

      // Companion pet smooth following & trotting
      if (player.isRiding) {
        companion.x = player.x;
        companion.y = player.y;
        companion.z = player.z;
        companion.yaw = player.yaw;
        companion.walkCycle = player.walkCycle;
      } else {
        const desiredX = player.x - Math.sin(player.yaw) * 3.1 + Math.cos(player.yaw) * 1.4;
        const desiredZ = player.z - Math.cos(player.yaw) * 3.1 - Math.sin(player.yaw) * 1.4;
        const dx = desiredX - companion.x;
        const dz = desiredZ - companion.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.25) {
          const step = Math.min(d, Math.max(12, player.speed * 1.15) * dt);
          companion.x += (dx / d) * step;
          companion.z += (dz / d) * step;
          companion.yaw = Math.atan2(dx, dz);
          companion.walkCycle += dt * 12;
        }
        companion.y = 0.25;
      }

      // Neon & Mega Neon magical stardust sparkles
      if (activeEntry && (activeEntry.neonTier || 0) > 0 && Math.random() < dt * (activeEntry.neonTier === 2 ? 14 : 7)) {
        const col = activeEntry.neonTier === 2 ? getRainbowHex(timeSec) : pet.neonColor;
        spawnParticles(companion.x, companion.y + 1.0, companion.z, col, 1);
      }

      // Sky Flight Rings
      if (player.isFlying) {
        for (const ring of worldData.skyRings) {
          if (ring.cooldown > 0) { ring.cooldown -= dt; continue; }
          if (Math.hypot(player.x - ring.x, player.y - ring.y, player.z - ring.z) < 6.4) {
            ring.cooldown = 12;
            state.coins += 65;
            state.gems += 5;
            state.stats.ringsPassed = (state.stats.ringsPassed || 0) + 1;
            grantPlayerXp(28);
            Audio.playCoin();
            spawnParticles(ring.x, ring.y, ring.z, '#FBBF24', 24);
            UI.showToast('Кольцо полёта! +65 монет, +5 кристаллов', 'gold');
            UI.refreshAll();
            scheduleSave();
          }
        }
      }

      if (state.starterChosen && state.activeNeeds.length < 3) {
        needSpawnTimer -= dt;
        if (needSpawnTimer <= 0) {
          spawnRandomNeed();
          needSpawnTimer = 15 + Math.random() * 7;
        }
      }

      // Check Station Proximity (including 3D Neon Cave & 3D Style Boutique!)
      nearbyStation = null;
      let matchedNeed = null;
      for (const st of worldData.stations) {
        const d = Math.hypot(player.x - st.x, player.z - st.z);
        if (d < st.radius && player.y < 8) {
          nearbyStation = st;
          for (const nId of state.activeNeeds) {
            if (st.needIds && st.needIds.includes(nId)) {
              matchedNeed = Data.NEED_TYPES.find(t => t.id === nId);
              break;
            }
          }
          break;
        }
      }

      if (matchedNeed) {
        if (!activeCare || activeCare.need.id !== matchedNeed.id) {
          activeCare = { need: matchedNeed, pct: 0 };
        }
        activeCare.pct = Math.min(100, activeCare.pct + dt * 44);
        UI.updateCareProgress(activeCare);
        if (Math.random() < dt * 10) {
          spawnParticles(companion.x, companion.y + 1.4, companion.z, matchedNeed.color, 1);
        }
        if (activeCare.pct >= 100) {
          const doneId = activeCare.need.id;
          activeCare = null;
          UI.updateCareProgress(null);
          completeNeed(doneId);
        }
      } else if (activeCare) {
        activeCare = null;
        UI.updateCareProgress(null);
      }

      UI.updatePortalPrompt(nearbyStation);

      distanceRefreshTimer -= dt;
      if (distanceRefreshTimer <= 0) {
        distanceRefreshTimer = 0.45;
        if (state.activeNeeds.length > 0) UI.refreshAll();
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt;
      pt.vy -= 2.4 * dt; pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
  }

  /* ==================== RENDERING ==================== */
  const matWorld = Mat4.create();
  const matTemp = Mat4.create();
  const matChild = Mat4.create();
  const matLegA = Mat4.create();
  const matLegB = Mat4.create();
  const matWL = Mat4.create();
  const matWR = Mat4.create();
  const matTail = Mat4.create();
  const matAcc = Mat4.create();
  const matHA = Mat4.create();
  const matHB = Mat4.create();
  let cachedNeedsKey = '';
  let cachedNeedStations = new Set();

  function drawPetRig(rig, px, py, pz, yaw, pitch, flap, swing, showWings, neonMode, neonColor, accessoryId) {
    Mat4.fromTRS(matTemp, px, py, pz, pitch, yaw, 0, 1, 1, 1);
    renderer.drawMesh(rig.body, matTemp, neonMode, neonColor);

    if (rig.legsA) {
      Mat4.fromTRS(matChild, 0, 0.35, 0, swing, 0, 0, 1, 1, 1);
      Mat4.multiply(matLegA, matTemp, matChild);
      Mat4.fromTRS(matChild, 0, -0.35, 0, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(matLegA, matLegA, matChild);
      renderer.drawMesh(rig.legsA, matLegA, neonMode, neonColor);
    }
    if (rig.legsB) {
      Mat4.fromTRS(matChild, 0, 0.35, 0, -swing, 0, 0, 1, 1, 1);
      Mat4.multiply(matLegB, matTemp, matChild);
      Mat4.fromTRS(matChild, 0, -0.35, 0, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(matLegB, matLegB, matChild);
      renderer.drawMesh(rig.legsB, matLegB, neonMode, neonColor);
    }

    if (showWings && rig.wingL && rig.wingR) {
      Mat4.fromTRS(matChild, -rig.wingX, rig.wingY, 0, 0, 0, flap, 1, 1, 1);
      Mat4.multiply(matWL, matTemp, matChild);
      renderer.drawMesh(rig.wingL, matWL, neonMode, neonColor);

      Mat4.fromTRS(matChild, rig.wingX, rig.wingY, 0, 0, 0, -flap, 1, 1, 1);
      Mat4.multiply(matWR, matTemp, matChild);
      renderer.drawMesh(rig.wingR, matWR, neonMode, neonColor);
    }
    if (rig.tail) {
      Mat4.fromTRS(matChild, 0, rig.tailY, rig.tailZ, 0, Math.sin(swing * 2.2) * 0.32, 0, 1, 1, 1);
      Mat4.multiply(matTail, matTemp, matChild);
      renderer.drawMesh(rig.tail, matTail, neonMode, neonColor);
    }

    // LIVE 3D Pet Accessory rendered right onto the pet!
    if (accessoryId && accessoryId !== 'none' && props && props.petAccessories && props.petAccessories[accessoryId]) {
      const ay = accessoryId === 'wings_cape' ? (rig.accY - 0.65) : rig.accY;
      const az = accessoryId === 'wings_cape' ? -0.35 : rig.accZ;
      Mat4.fromTRS(matChild, 0, ay, az, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(matAcc, matTemp, matChild);
      renderer.drawMesh(props.petAccessories[accessoryId], matAcc);
    }
  }

  function getRemoteHeroRig(outfitHex, hatId) {
    const safeOutfit = /^#[0-9A-Fa-f]{6}$/.test(outfitHex || '') ? outfitHex : '#3B82F6';
    const safeHat = Data.HERO_HATS.some(h => h.id === hatId) ? hatId : 'none';
    const key = safeOutfit + '|' + safeHat;
    if (!remoteHeroRigCache[key]) {
      const keysArr = Object.keys(remoteHeroRigCache);
      if (keysArr.length > 24) delete remoteHeroRigCache[keysArr[0]];
      remoteHeroRigCache[key] = World.buildHeroRig(renderer, {
        skin: '#F5CFA6',
        hair: '#1E1B4B',
        outfit: safeOutfit,
        hat: safeHat
      });
    }
    return remoteHeroRigCache[key];
  }

  function renderScene(dt, timeSec) {
    if (mode === 'ps99' || mode === 'gorilla' || mode === 'drive' || mode === 'mmorpg' || mode === 'acestrike' || mode === 'minecraft' || mode === 'fishing' || mode === 'robcity') return;
    let eye, target;
    if (mode === 'hub' || mode === 'menu') {
      const pivot = [0, 3.4, 15];
      const radius = mode === 'hub' ? 24.0 : 16.5;
      eye = [
        pivot[0] + Math.sin(menuOrbitYaw) * Math.cos(menuOrbitPitch) * radius,
        pivot[1] + Math.sin(menuOrbitPitch) * radius + 3.0,
        pivot[2] + Math.cos(menuOrbitYaw) * Math.cos(menuOrbitPitch) * radius
      ];
      target = [0, 3.0, 5];
    } else {
      const camDist = player.isFlying ? 19.5 : 15.0;
      eye = [
        player.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
        Math.max(2.2, player.y + 3.0 + Math.sin(camPitch) * camDist),
        player.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
      ];
      target = [player.x, player.y + 2.3, player.z];
    }

    renderer.beginFrame(eye, target, timeSec);

    // 1. Huge Static Island + All 9 Districts (including Neon Cave & Style Boutique!)
    Mat4.identity(matWorld);
    renderer.drawMesh(worldData.staticMesh, matWorld);

    // 2. Sky Rings
    for (const ring of worldData.skyRings) {
      if (ring.cooldown > 0) continue;
      Mat4.fromTRS(matTemp, ring.x, ring.y + Math.sin(timeSec * 2 + ring.id) * 0.7, ring.z, 0, ring.rotY + timeSec * 0.5, 0, 1, 1, 1);
      renderer.drawMesh(props.skyRingMesh, matTemp);
    }

    // 3. Tall Golden Task Beacons + Cyan Map Waypoint Beacon
    const needsArr = state.activeNeeds || [];
    const needsKey = needsArr.join('|');
    if (needsKey !== cachedNeedsKey) {
      cachedNeedsKey = needsKey;
      cachedNeedStations = new Set(needsArr.map(id => {
        const n = Data.NEED_TYPES.find(t => t.id === id);
        return n ? n.stationId : '';
      }));
    }
    const needStations = cachedNeedStations;
    worldData.stations.forEach(st => {
      const isNeed = needStations.has(st.id);
      const isTracked = trackedStationId === st.id;
      if (isNeed) {
        const pulse = 1.0 + Math.sin(timeSec * 4.2) * 0.08;
        Mat4.fromTRS(matTemp, st.x, 0.25, st.z, 0, timeSec * 1.4, 0, pulse, 1, pulse);
        renderer.drawMesh(props.taskBeaconMesh, matTemp);
      } else if (isTracked) {
        const pulse = 1.0 + Math.sin(timeSec * 3.5) * 0.07;
        Mat4.fromTRS(matTemp, st.x, 0.25, st.z, 0, timeSec * 1.2, 0, pulse, 1, pulse);
        renderer.drawMesh(props.waypointBeaconMesh, matTemp);
      }
    });

    // 4. Showcase OR Live Player + Articulated Companion Pet + Accessories + Overhead Nameplate
    if (mode !== 'play') {
      const activeEntry = getActivePetEntry();
      const pet = gameApi.getShowcasePet();
      const rig = getPetRig(pet.id);
      const bob = Math.sin(timeSec * 2.2) * 0.5;
      const flap = Math.sin(timeSec * 5.2) * 0.48 + 0.14;
      const neonMode = activeEntry ? (activeEntry.neonTier || 0) : (pet.rarity === 'secret' ? 2 : pet.rarity === 'mythic' ? 1 : 0);
      const accId = activeEntry ? (activeEntry.accessory || 'none') : 'none';
      drawPetRig(rig, 0, 3.0 + bob, 16, Math.sin(timeSec * 0.45) * 0.4, 0, flap, Math.sin(timeSec * 3.5) * 0.16, rig.hasNaturalWings || (activeEntry && activeEntry.canFly), neonMode, pet.neonColor, accId);
      UI.updateOverheadTag(null, null, false);
    } else {
      const activeEntry = getActivePetEntry();
      const heroWalkSwing = player.speed > 0.6 && !player.isRiding ? Math.sin(player.walkCycle) * 0.55 : 0;

      Mat4.fromTRS(matTemp, player.x, 0.22, player.z, 0, 0, 0, 1.0, 1, 1.0);
      renderer.drawMesh(props.shadowMesh, matTemp);

      if (trackedStationId) {
        const targetSt = World.getStationById(trackedStationId);
        const adx = targetSt.x - player.x, adz = targetSt.z - player.z;
        if (Math.hypot(adx, adz) > 13) {
          const arrowYaw = Math.atan2(adx, adz);
          Mat4.fromTRS(matTemp, player.x + Math.sin(arrowYaw) * 3.8, player.y + 1.8 + Math.sin(timeSec * 5) * 0.22, player.z + Math.cos(arrowYaw) * 3.8, 0, arrowYaw, 0, 1.15, 1.15, 1.15);
          renderer.drawMesh(props.navArrowMesh, matTemp);
        }
      }

      if (activeEntry) {
        const pet = Data.getPetById(activeEntry.petId);
        const rig = getPetRig(pet.id);
        const neonMode = activeEntry.neonTier || 0;
        const petBob = player.isFlying
          ? Math.sin(timeSec * 3.6) * 0.32
          : (Math.abs(Math.sin(companion.walkCycle)) * (player.speed > 0.5 || !player.isRiding ? 0.16 : 0.04));
        const flap = player.isFlying ? Math.sin(timeSec * 8.2) * 0.68 + 0.16 : Math.sin(timeSec * 3.0) * 0.16;
        const showWings = rig.hasNaturalWings || (activeEntry.canFly && player.isFlying);
        const pitch = player.isFlying ? -player.vy * 0.015 : 0;
        const legSwing = player.isFlying ? 0.25 : Math.sin(companion.walkCycle) * 0.52;

        if (!player.isRiding) {
          Mat4.fromTRS(matTemp, companion.x, 0.22, companion.z, 0, 0, 0, 0.85, 1, 0.85);
          renderer.drawMesh(props.shadowMesh, matTemp);
        }

        const petDrawY = companion.y + petBob;
        drawPetRig(rig, companion.x, petDrawY, companion.z, companion.yaw, pitch, flap, legSwing, showWings, neonMode, pet.neonColor, activeEntry.accessory || 'none');

        const tagScreen = renderer.projectToScreen(companion.x, petDrawY + rig.tagY, companion.z);
        UI.updateOverheadTag(tagScreen, activeEntry, mode === 'play');

        const heroY = player.isRiding ? (petDrawY + rig.riderY - 0.52) : player.y;
        const heroScale = player.isRiding ? 0.92 : 1.0;
        Mat4.fromTRS(matTemp, player.x, heroY, player.z, 0, player.yaw, 0, heroScale, heroScale, heroScale);
        renderer.drawMesh(props.heroMesh, matTemp);

        Mat4.fromTRS(matChild, 0, 0.9, 0, heroWalkSwing, 0, 0, 1, 1, 1);
        Mat4.multiply(matHA, matTemp, matChild);
        Mat4.fromTRS(matChild, 0, -0.9, 0, 0, 0, 0, 1, 1, 1);
        Mat4.multiply(matHA, matHA, matChild);
        renderer.drawMesh(props.heroLimbsA, matHA);

        Mat4.fromTRS(matChild, 0, 0.9, 0, -heroWalkSwing, 0, 0, 1, 1, 1);
        Mat4.multiply(matHB, matTemp, matChild);
        Mat4.fromTRS(matChild, 0, -0.9, 0, 0, 0, 0, 1, 1, 1);
        Mat4.multiply(matHB, matHB, matChild);
        renderer.drawMesh(props.heroLimbsB, matHB);
      } else {
        Mat4.fromTRS(matTemp, player.x, player.y, player.z, 0, player.yaw, 0, 1, 1, 1);
        renderer.drawMesh(props.heroMesh, matTemp);
        renderer.drawMesh(props.heroLimbsA, matTemp);
        renderer.drawMesh(props.heroLimbsB, matTemp);
        UI.updateOverheadTag(null, null, false);
      }

      // 5. Render Live Remote Online Players (Supabase) in 3D World with Smooth Velocity Prediction!
      const remoteList = Online ? Online.getRemotePlayers(state.playerId) : [];
      const adoptRemotes = remoteList.filter(rp => rp.game_mode === 'adopt');
      if (Online && Online.stepRemoteInterp) {
        Online.stepRemoteInterp(remoteInterp, adoptRemotes, dt, {
          minX: -175, maxX: 175, minY: 0.25, maxY: 80, minZ: -175, maxZ: 175,
          maxSpeed: 36, teleportDist: 50, smoothRate: 11, yawRate: 12
        });
      }
      for (const rp of adoptRemotes) {
        const ri = remoteInterp[rp.player_id];
        if (!ri) continue;
        const rHero = getRemoteHeroRig(rp.hero_outfit, rp.hero_hat);
        Mat4.fromTRS(matTemp, ri.x, 0.22, ri.z, 0, 0, 0, 1.0, 1, 1.0);
        renderer.drawMesh(props.shadowMesh, matTemp);

        const rSwing = ri.speed > 0.45 ? Math.sin(ri.armCycle) * 0.5 : 0;
        Mat4.fromTRS(matTemp, ri.x, ri.y, ri.z, 0, ri.yaw, 0, 1, 1, 1);
        renderer.drawMesh(rHero.heroMesh, matTemp);
        if (rSwing !== 0) {
          Mat4.fromTRS(matChild, 0, 0.9, 0, rSwing, 0, 0, 1, 1, 1);
          Mat4.multiply(matHA, matTemp, matChild);
          Mat4.fromTRS(matChild, 0, -0.9, 0, 0, 0, 0, 1, 1, 1);
          Mat4.multiply(matHA, matHA, matChild);
          renderer.drawMesh(rHero.heroLimbsA, matHA);

          Mat4.fromTRS(matChild, 0, 0.9, 0, -rSwing, 0, 0, 1, 1, 1);
          Mat4.multiply(matHB, matTemp, matChild);
          Mat4.fromTRS(matChild, 0, -0.9, 0, 0, 0, 0, 1, 1, 1);
          Mat4.multiply(matHB, matHB, matChild);
          renderer.drawMesh(rHero.heroLimbsB, matHB);
        } else {
          renderer.drawMesh(rHero.heroLimbsA, matTemp);
          renderer.drawMesh(rHero.heroLimbsB, matTemp);
        }

        if (rp.pet_id) {
          const rPet = Data.getPetById(rp.pet_id);
          if (rPet) {
            const rRig = getPetRig(rPet.id);
            const rpx = ri.x - Math.sin(ri.yaw) * 3.0 + Math.cos(ri.yaw) * 1.3;
            const rpz = ri.z - Math.cos(ri.yaw) * 3.0 - Math.sin(ri.yaw) * 1.3;
            const rNeon = Math.max(0, Math.min(2, Number(rp.pet_neon) || 0));
            const rLeg = ri.speed > 0.45 ? Math.sin(ri.armCycle) * 0.42 : 0;
            drawPetRig(rRig, rpx, 0.25 + Math.abs(Math.sin(timeSec * 4)) * 0.08, rpz, ri.yaw, 0, Math.sin(timeSec * 3.2) * 0.2, rLeg, rRig.hasNaturalWings, rNeon, rPet.neonColor, 'none');
          }
        }
      }

      UI.drawMinimap(player.x, player.z, player.yaw, worldData.stations, state.activeNeeds, trackedStationId, remoteList);
    }

    renderer.drawParticles(particles);
    renderer.endFrame();
  }

  /* ==================== BOOTSTRAP ==================== */
  let lastTs = 0;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000);
    lastTs = ts;
    const timeSec = ts / 1000;
    if (mode === 'ps99' && PS99) {
      PS99.updateAndRender(dt, timeSec);
    } else if (mode === 'gorilla' && Gorilla) {
      Gorilla.updateAndRender(dt, timeSec);
    } else if (mode === 'drive' && Drive) {
      Drive.updateAndRender(dt, timeSec);
    } else if (mode === 'mmorpg' && MMORPG) {
      MMORPG.updateAndRender(dt, timeSec);
    } else if (mode === 'acestrike' && AceStrike) {
      AceStrike.updateAndRender(dt, timeSec);
    } else if (mode === 'minecraft' && Minecraft) {
      Minecraft.updateAndRender(dt, timeSec);
    } else if (mode === 'fishing' && Fishing) {
      Fishing.updateAndRender(dt, timeSec);
    } else if (mode === 'wizard' && Wizard) {
      Wizard.updateAndRender(dt, timeSec);
    } else if (mode === 'workshop' && Workshop) {
      Workshop.updateAndRender(dt, timeSec);
    } else if (mode === 'robcity' && RobCity) {
      RobCity.updateAndRender(dt, timeSec);
    } else {
      updateSimulation(dt, timeSec);
      renderScene(dt, timeSec);
    }
    requestAnimationFrame(frame);
  }

  window.DragonRealm = {
    setSafeInsets(top, right, bottom, left) {
      const root = document.documentElement;
      if (!root) return;
      root.style.setProperty('--safe-top', Math.max(8, top || 0) + 'px');
      root.style.setProperty('--safe-right', Math.max(8, right || 0) + 'px');
      root.style.setProperty('--safe-bottom', Math.max(8, bottom || 0) + 'px');
      root.style.setProperty('--safe-left', Math.max(8, left || 0) + 'px');
    },
    handleBack() {
      if (window.HudEditor && window.HudEditor.isEditing()) {
        window.HudEditor.closeEditor(true);
        return;
      }
      const m = UI.getActiveModal();
      if (m && m !== 'starter') {
        UI.closeModal();
      } else if (mode === 'ps99') {
        if (PS99 && PS99.handleBack()) return;
        if (PS99) PS99.stop();
        gameApi.returnToHub();
      } else if (mode === 'gorilla') {
        if (Gorilla && Gorilla.handleBack()) return;
        if (Gorilla) Gorilla.stop();
        gameApi.returnToHub();
      } else if (mode === 'drive') {
        if (Drive && Drive.handleBack()) return;
        if (Drive) Drive.stop();
        gameApi.returnToHub();
      } else if (mode === 'mmorpg') {
        if (MMORPG && MMORPG.handleBack()) return;
        if (MMORPG) MMORPG.stop();
        gameApi.returnToHub();
      } else if (mode === 'acestrike') {
        if (AceStrike && AceStrike.handleBack()) return;
        if (AceStrike) AceStrike.stop();
        gameApi.returnToHub();
      } else if (mode === 'minecraft') {
        if (Minecraft && Minecraft.handleBack()) return;
        if (Minecraft) Minecraft.stop();
        gameApi.returnToHub();
      } else if (mode === 'fishing') {
        if (Fishing && Fishing.handleBack()) return;
        if (Fishing) Fishing.stop(); if (Wizard) Wizard.stop(); if (Workshop) Workshop.stop(); if (RobCity) RobCity.stop();
        gameApi.returnToHub();
      } else if (mode === 'wizard') {
        if (Wizard && Wizard.handleBack()) return;
        if (Wizard) Wizard.stop();
        gameApi.returnToHub();
      } else if (mode === 'workshop') {
        if (Workshop && Workshop.handleBack()) return;
        if (Workshop) Workshop.stop(); if (RobCity) RobCity.stop();
        gameApi.returnToHub();
      } else if (mode === 'robcity') {
        if (RobCity && RobCity.handleBack()) return;
        if (RobCity) RobCity.stop();
        gameApi.returnToHub();
      } else if (mode === 'play') {
        gameApi.returnToMenu();
      } else if (mode === 'menu') {
        gameApi.returnToHub();
      }
    }
  };

  function start() {
    try {
      loadSave();
      const canvas = document.getElementById('gameCanvas');
      renderer = new Renderer(canvas);
      renderer.setHighQuality(state.settings.highQuality);
      worldData = World.buildWorld(renderer);
      props = World.buildPropMeshes(renderer, state.heroStyle);
      UI.init(gameApi);
      if (PS99) {
        PS99.init({
          getState: () => state,
          getRenderer: () => renderer,
          getHeroMeshes: () => props,
          getShadowMesh: () => props && props.shadowMesh,
          getRemoteHeroRig,
          getAisiki: gameApi.getAisiki,
          addAisiki: gameApi.addAisiki,
          spendAisiki: gameApi.spendAisiki,
          scheduleSave,
          addBonusCoins: gameApi.addBonusCoins,
          showToast: UI.showToast,
          returnToHub: gameApi.returnToHub,
          openOnlineModal: gameApi.openOnlineModal
        });
      }
      if (Gorilla) {
        Gorilla.init({
          getState: () => state,
          getRenderer: () => renderer,
          getShadowMesh: () => props && props.shadowMesh,
          getAisiki: gameApi.getAisiki,
          addAisiki: gameApi.addAisiki,
          spendAisiki: gameApi.spendAisiki,
          scheduleSave,
          saveNow,
          refreshAll: UI.refreshAll,
          addBonusCoins: gameApi.addBonusCoins,
          showToast: UI.showToast,
          returnToHub: gameApi.returnToHub,
          openOnlineModal: gameApi.openOnlineModal
        });
      }
      if (Drive) {
        Drive.init({
          getState: () => state,
          getRenderer: () => renderer,
          getAisiki: gameApi.getAisiki,
          addAisiki: gameApi.addAisiki,
          spendAisiki: gameApi.spendAisiki,
          scheduleSave,
          saveNow,
          refreshAll: UI.refreshAll,
          addBonusCoins: gameApi.addBonusCoins,
          showToast: UI.showToast,
          returnToHub: gameApi.returnToHub,
          openOnlineModal: gameApi.openOnlineModal
        });
      }
      if (MMORPG) {
        MMORPG.init({
          getState: () => state,
          getRenderer: () => renderer,
          getHeroMeshes: () => props,
          getShadowMesh: () => props && props.shadowMesh,
          getRemoteHeroRig,
          getAisiki: gameApi.getAisiki,
          addAisiki: gameApi.addAisiki,
          spendAisiki: gameApi.spendAisiki,
          scheduleSave,
          saveNow,
          refreshAll: UI.refreshAll,
          addBonusCoins: gameApi.addBonusCoins,
          showToast: UI.showToast,
          returnToHub: gameApi.returnToHub,
          openOnlineModal: gameApi.openOnlineModal
        });
      }
      if (AceStrike) {
        AceStrike.init({
          getState: () => state,
          getRenderer: () => renderer,
          getAisiki: gameApi.getAisiki,
          addAisiki: gameApi.addAisiki,
          spendAisiki: gameApi.spendAisiki,
          scheduleSave,
          saveNow,
          refreshAll: UI.refreshAll,
          showToast: UI.showToast,
          returnToHub: gameApi.returnToHub,
          openOnlineModal: gameApi.openOnlineModal
        });
      }
      if (Minecraft) {
        Minecraft.init({
          getState: () => state,
          getRenderer: () => renderer,
          scheduleSave,
          saveNow,
          refreshAll: UI.refreshAll,
          showToast: UI.showToast,
          returnToHub: gameApi.returnToHub
        });
      }
      if (Fishing) {
        Fishing.init({
          getState: () => state,
          getRenderer: () => renderer,
          getAisiki: gameApi.getAisiki,
          addAisiki: gameApi.addAisiki,
          spendAisiki: gameApi.spendAisiki,
          scheduleSave,
          saveNow,
          refreshAll: UI.refreshAll,
          addBonusCoins: gameApi.addBonusCoins,
          showToast: UI.showToast,
          returnToHub: gameApi.returnToHub,
          openOnlineModal: gameApi.openOnlineModal
        });
      }
      if (Wizard) {
        Wizard.init({
          getState: () => state,
          getRenderer: () => renderer,
          getAisiki: gameApi.getAisiki,
          addAisiki: gameApi.addAisiki,
          spendAisiki: gameApi.spendAisiki,
          scheduleSave,
          saveNow,
          refreshAll: UI.refreshAll,
          addBonusCoins: gameApi.addBonusCoins,
          showToast: UI.showToast,
          returnToHub: gameApi.returnToHub,
          openOnlineModal: gameApi.openOnlineModal
        });
      }
      if (Workshop) {
        Workshop.init({
          getState: () => state,
          getRenderer: () => renderer,
          showToast: UI.showToast,
          returnToHub: gameApi.returnToHub
        });
      }
      if (RobCity) {
        RobCity.init({
          getState: () => state,
          getRenderer: () => renderer,
          showToast: UI.showToast,
          returnToHub: gameApi.returnToHub
        });
      }
      if (window.HudEditor) {
        window.HudEditor.init({
          getState: () => state,
          scheduleSave,
          showToast: UI.showToast,
          ensureGameScreenForHudEdit(gameKey) {
            if (gameKey === 'ps99' && mode !== 'ps99') {
              gameApi.enterPs99();
            } else if (gameKey === 'gorilla' && mode !== 'gorilla') {
              gameApi.enterGorilla();
            } else if (gameKey === 'drive' && mode !== 'drive') {
              gameApi.enterDrive();
            } else if (gameKey === 'mmorpg' && mode !== 'mmorpg') {
              gameApi.enterMmorpg();
            } else if (gameKey === 'acestrike') {
              if (mode !== 'acestrike') gameApi.enterAceStrike();
              if (AceStrike && AceStrike.ensureMatchForHudEdit) AceStrike.ensureMatchForHudEdit();
            } else if (gameKey === 'adopt' && mode !== 'play') {
              mode = 'play';
              if (PS99) PS99.stop();
              if (Gorilla) Gorilla.stop();
              if (Drive) Drive.stop();
              if (MMORPG) MMORPG.stop();
              if (AceStrike) AceStrike.stop();
              UI.setMode('play');
            }
          },
          restoreModeAfterHudEdit(prevMode) {
            if (prevMode === 'hub') gameApi.returnToHub();
            else if (prevMode === 'menu') gameApi.returnToMenu();
            else if (prevMode === 'ps99' && mode !== 'ps99') gameApi.enterPs99();
            else if (prevMode === 'gorilla' && mode !== 'gorilla') gameApi.enterGorilla();
            else if (prevMode === 'drive' && mode !== 'drive') gameApi.enterDrive();
            else if (prevMode === 'mmorpg' && mode !== 'mmorpg') gameApi.enterMmorpg();
            else if (prevMode === 'acestrike' && mode !== 'acestrike') gameApi.enterAceStrike();
            else if (prevMode === 'play' && mode !== 'play') gameApi.enterWorld();
          }
        });
      }
      if (Online) {
        Online.on('grants', data => {
          if (!data || !data.ok || !Array.isArray(data.grants) || data.grants.length === 0) return;
          if (!Array.isArray(state.claimedGrantIds)) state.claimedGrantIds = [];
          let appliedAny = false;
          data.grants.forEach(g => {
            if (!g || !g.id || state.claimedGrantIds.includes(g.id)) return;
            const res = gameApi.applyGrantLocally(g.grant_type, g.grant_payload);
            state.claimedGrantIds.push(g.id);
            if (state.claimedGrantIds.length > 100) state.claimedGrantIds.shift();
            Online.markGrantClaimed(g.id);
            if (res && res.ok) {
              appliedAny = true;
              const gp = g.grant_payload && typeof g.grant_payload === 'object' ? g.grant_payload : {};
              if (gp.isGift) {
                const fromNick = gp.senderNick ? String(gp.senderNick) : 'друга';
                UI.showToast('Подарок от ' + fromNick + ': ' + res.msg, 'gold');
              } else {
                UI.showToast('Админ выдал вам: ' + res.msg, 'gold');
              }
            }
          });
          if (appliedAny) {
            Audio.playHatch(true);
            saveNow();
          }
        });
        Online.startLoop(() => {
          if (mode === 'gorilla' && Gorilla) {
            const gp = Gorilla.getOnlineSyncPayload();
            return {
              playerId: state.playerId,
              nickname: state.nickname || 'Игрок',
              gameMode: 'hub',
              x: gp.x,
              y: gp.y,
              z: gp.z,
              yaw: gp.yaw,
              petId: gp.petId,
              petNeon: gp.petNeon,
              heroOutfit: gp.heroOutfit,
              heroHat: gp.heroHat,
              coins: Math.floor(state.coins || 0),
              ps99Power: PS99 ? PS99.getTotalSquadPower() : 1,
              ps99Zone: gp.ps99Zone
            };
          }
          if (mode === 'drive' && Drive) {
            const dp = Drive.getOnlineSyncPayload();
            return {
              playerId: state.playerId,
              nickname: state.nickname || 'Игрок',
              gameMode: 'hub',
              x: dp.x,
              y: dp.y,
              z: dp.z,
              yaw: dp.yaw,
              petId: dp.petId,
              petNeon: dp.petNeon,
              heroOutfit: dp.heroOutfit,
              heroHat: dp.heroHat,
              coins: Math.floor(state.coins || 0),
              ps99Power: PS99 ? PS99.getTotalSquadPower() : 1,
              ps99Zone: dp.ps99Zone || 1
            };
          }
          if (mode === 'robcity' && RobCity) {
            const rp = RobCity.getOnlineSyncPayload();
            return {
              playerId: state.playerId,
              nickname: state.nickname || 'Игрок',
              gameMode: 'hub',
              x: rp.x,
              y: rp.y,
              z: rp.z,
              yaw: rp.yaw,
              petId: rp.petId,
              petNeon: rp.petNeon,
              heroOutfit: rp.heroOutfit,
              heroHat: rp.heroHat,
              coins: Math.floor(state.coins || 0),
              ps99Power: PS99 ? PS99.getTotalSquadPower() : 1,
              ps99Zone: rp.ps99Zone || 50
            };
          }
          if (mode === 'mmorpg' && MMORPG) {
            const mp = MMORPG.getOnlineSyncPayload();
            return {
              playerId: state.playerId,
              nickname: state.nickname || 'Игрок',
              gameMode: 'mmorpg',
              x: mp.x,
              y: mp.y,
              z: mp.z,
              yaw: mp.yaw,
              petId: mp.petId,
              petNeon: mp.petNeon,
              heroOutfit: mp.heroOutfit,
              heroHat: mp.heroHat,
              coins: Math.floor(state.coins || 0),
              ps99Power: PS99 ? PS99.getTotalSquadPower() : 1,
              ps99Zone: mp.ps99Zone || 1
            };
          }
          const activeEntry = getActivePetEntry();
          return {
            playerId: state.playerId,
            nickname: state.nickname || 'Игрок',
            gameMode: mode === 'play' ? 'adopt' : mode === 'ps99' ? 'ps99' : mode === 'acestrike' ? 'acestrike' : mode === 'minecraft' ? 'minecraft' : 'hub',
            x: player.x,
            y: player.y,
            z: player.z,
            yaw: player.yaw,
            petId: mode === 'minecraft' ? 'minecraft:world' : (activeEntry ? activeEntry.petId : ''),
            petNeon: activeEntry ? (activeEntry.neonTier || 0) : 0,
            heroOutfit: (state.heroStyle && state.heroStyle.outfit) || '#3B82F6',
            heroHat: (state.heroStyle && state.heroStyle.hat) || 'none',
            coins: Math.floor(state.coins || 0),
            ps99Power: PS99 ? PS99.getTotalSquadPower() : 1,
            ps99Zone: (state.ps99 && state.ps99.zone) || 1
          };
        });
      }
      setupInputs();
      UI.setMode('hub');
      UI.refreshAll();
      requestAnimationFrame(frame);
    } catch (e) {
      console.error('Game start error:', e);
    } finally {
      if (window.AndroidBridge && typeof window.AndroidBridge.onGameReady === 'function') {
        window.AndroidBridge.onGameReady();
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
