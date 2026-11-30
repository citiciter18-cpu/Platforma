/* Albion Online 3D MMORPG — T1–T8 Gear, Destiny Board Branches, Enchanting .0–.4, Food, 3D Dungeons, Cities/PvE/PvP Zones */
window.MmorpgGame = (function () {
  const Data = window.MMORPGData;
  const W3D = window.MMORPGWorld3D;
  const { Mat4, hexToRgb } = window.Engine3D;
  const Audio = window.GameAudio;
  const Icons = window.GameIcons;
  const Online = window.SupabaseOnline;

  const $ = id => document.getElementById(id);

  let hostApi = null;
  let active = false;
  let eventsBound = false;
  let subModalTab = 'items';
  let bagFilter = 'all';
  let marketFilter = 'weapon';
  let selectedBagUid = null;

  let minimapZoom = 1.0;
  let minimapTick = 0;

  let worldMesh = null;
  let dungeonPortals = [];
  let mobMeshes = null;
  const heroRigCache = {};
  const weaponMeshCache = {};
  const mountRigCache = {};
  const remoteInterp = {};
  const remotePvpCooldown = {};

  // Active 3D Dungeon State
  let activeDungeon = null;
  // activeDungeon = { def, arena, wave, totalWaves, bossSpawned, chestSpawned, chestOpened, chestX, chestZ, returnX, returnZ, returnZoneId, mobs: [] }

  const player = {
    x: 0, y: 0.35, z: 12,
    yaw: Math.PI, speed: 0,
    walkCycle: 0,
    hp: 220, maxHp: 220,
    mp: 120, maxMp: 120,
    swingTimer: 0,
    attackCd: 0,
    skill1Cd: 0,
    skill2Cd: 0,
    dashTimer: 0,
    dashCd: 0,
    inCombatTimer: 0,
    aoeFxTimer: 0,
    aoeFxX: 0,
    aoeFxZ: 0,
    aoeFxScale: 1
  };

  let camYaw = 0.25;
  let camPitch = 0.46;
  const joy = { active: false, id: null, dx: 0, dy: 0 };
  const keys = {};
  const camDrag = { active: false, id: null, lastX: 0, lastY: 0, downX: 0, downY: 0, moved: false };

  const mobs = [];
  let targetMobUid = null;
  const particles = [];
  const popups = [];
  let hudTick = 0;
  let nearbyPortal = null;

  function fmt(n) {
    const v = Math.floor(Number(n) || 0);
    if (v >= 1e9) return (v / 1e9).toFixed(2).replace(/\.00$/, '') + 'B';
    if (v >= 1e6) return (v / 1e6).toFixed(2).replace(/\.00$/, '') + 'M';
    if (v >= 1e4) return (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function makeUid(prefix) {
    return (prefix || 'bg') + '_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 99999).toString(36);
  }

  /* ==================== SAVE NORMALIZATION & MIGRATION ==================== */
  function getMmoState() {
    const st = hostApi ? hostApi.getState() : {};
    if (!st.mmorpg || typeof st.mmorpg !== 'object') {
      st.mmorpg = Data.createDefaultMmorpgState();
    }
    const m = st.mmorpg;
    const def = Data.createDefaultMmorpgState();

    m.gold = Math.max(0, Math.floor(m.gold ?? def.gold));
    m.zoneId = Math.max(1, Math.min(Data.ZONES_MMO.length, Math.floor(m.zoneId || 1)));

    if (!m.branches || typeof m.branches !== 'object') {
      m.branches = Object.assign({}, def.branches);
    }
    ['sword', 'armor', 'reaver'].forEach(bk => {
      if (!m.branches[bk] || typeof m.branches[bk] !== 'object') {
        m.branches[bk] = { lv: 1, fame: 0 };
      } else {
        m.branches[bk].lv = Math.max(1, Math.min(Data.MAX_BRANCH_LEVEL, Math.floor(m.branches[bk].lv || 1)));
        m.branches[bk].fame = Math.max(0, Math.floor(m.branches[bk].fame || 0));
      }
    });

    if (!m.mats || typeof m.mats !== 'object') {
      m.mats = Object.assign({}, def.mats);
    } else {
      ['runes', 'souls', 'relics', 'shards'].forEach(mk => {
        m.mats[mk] = Math.max(0, Math.floor(m.mats[mk] || 0));
      });
    }

    if (!m.foodBag || typeof m.foodBag !== 'object') {
      m.foodBag = Object.assign({}, def.foodBag);
    }
    if (typeof m.activeFoodTimer !== 'number' || m.activeFoodTimer <= 0) {
      m.activeFoodTimer = 0;
      m.activeFoodId = null;
    }

    // Migrate / normalize bag instances
    if (!Array.isArray(m.bag) || m.bag.length === 0) {
      m.bag = [];
      const legacyIds = Array.isArray(m.ownedItemIds) && m.ownedItemIds.length > 0
        ? m.ownedItemIds
        : ['mm_item_001', 'mm_t1_armor'];
      legacyIds.forEach((rawId, idx) => {
        const it = Data.getItemById(rawId);
        if (it) {
          m.bag.push({
            uid: rawId === 'mm_item_001' ? 'bag_start_sword' : rawId === 'mm_t1_armor' ? 'bag_start_armor' : ('bag_mig_' + idx),
            itemId: it.id,
            enchant: 0
          });
        }
      });
    } else {
      m.bag = m.bag
        .filter(e => e && e.itemId && Data.getItemById(e.itemId))
        .map((e, idx) => ({
          uid: String(e.uid || ('bag_u_' + idx)),
          itemId: e.itemId,
          enchant: Math.max(0, Math.min(4, Math.floor(e.enchant || 0)))
        }));
    }

    // Guarantee starter sword & starter basic armor always exist if bag somehow became empty
    if (!m.bag.some(e => e.itemId === 'mm_item_001') && m.bag.length === 0) {
      m.bag.push({ uid: 'bag_start_sword', itemId: 'mm_item_001', enchant: 0 });
    }
    if (!m.bag.some(e => e.itemId === 'mm_t1_armor') && !m.bag.some(e => Data.getItemById(e.itemId).slot === 'armor')) {
      m.bag.push({ uid: 'bag_start_armor', itemId: 'mm_t1_armor', enchant: 0 });
    }

    if (!m.equippedSlots || typeof m.equippedSlots !== 'object') {
      m.equippedSlots = Object.assign({}, def.equippedSlots);
    }

    // Normalize equippedSlots from legacy itemId strings -> bag uids, and drop broken refs
    const slotsList = ['weapon', 'helmet', 'armor', 'boots', 'shield', 'ring', 'amulet', 'relic'];
    slotsList.forEach(sl => {
      const val = m.equippedSlots[sl];
      if (!val) {
        m.equippedSlots[sl] = null;
        return;
      }
      let found = m.bag.find(e => e.uid === val);
      if (!found) {
        found = m.bag.find(e => e.itemId === val);
      }
      if (found) {
        const item = Data.getItemById(found.itemId);
        if (item && item.slot === sl && Data.canEquipItem(m, item).ok) {
          m.equippedSlots[sl] = found.uid;
        } else {
          m.equippedSlots[sl] = null;
        }
      } else {
        m.equippedSlots[sl] = null;
      }
    });

    // If no weapon equipped, try equipping starter sword or best unlocked weapon in bag
    if (!m.equippedSlots.weapon) {
      const wepEntry = m.bag.find(e => {
        const it = Data.getItemById(e.itemId);
        return it && it.slot === 'weapon' && Data.canEquipItem(m, it).ok;
      });
      if (wepEntry) m.equippedSlots.weapon = wepEntry.uid;
    }
    if (!m.equippedSlots.armor) {
      const armEntry = m.bag.find(e => {
        const it = Data.getItemById(e.itemId);
        return it && it.slot === 'armor' && Data.canEquipItem(m, it).ok;
      });
      if (armEntry) m.equippedSlots.armor = armEntry.uid;
    }

    // Keep equippedWeaponTypeId strictly synced with equipped weapon in hand!
    const eqWepEntry = m.equippedSlots.weapon ? m.bag.find(e => e.uid === m.equippedSlots.weapon) : null;
    const eqWepItem = eqWepEntry ? Data.getItemById(eqWepEntry.itemId) : null;
    m.equippedWeaponTypeId = (eqWepItem && eqWepItem.weaponTypeId) ? eqWepItem.weaponTypeId : 'sword';

    // Sync ownedItemIds for external compatibility
    m.ownedItemIds = Array.from(new Set(m.bag.map(e => e.itemId)));

    if (!Array.isArray(m.ownedMounts) || m.ownedMounts.length === 0) m.ownedMounts = ['m_horse'];
    if (!m.equippedMountId) m.equippedMountId = 'm_horse';
    if (typeof m.potions !== 'number' || m.potions < 0) m.potions = 0;
    if (typeof m.manaPotions !== 'number' || m.manaPotions < 0) m.manaPotions = 0;
    m.dungeonClears = Math.max(0, Math.floor(m.dungeonClears || 0));
    m.pvpKills = Math.max(0, Math.floor(m.pvpKills || 0));

    return m;
  }

  function getBagEntry(mm, uid) {
    if (!uid || !mm || !Array.isArray(mm.bag)) return null;
    return mm.bag.find(e => e.uid === uid) || null;
  }

  function addBagItem(mm, itemId, enchant) {
    const uid = makeUid('bg');
    mm.bag.push({ uid, itemId, enchant: Math.max(0, Math.min(4, enchant || 0)) });
    mm.ownedItemIds = Array.from(new Set(mm.bag.map(e => e.itemId)));
    return uid;
  }

  /* ==================== STATS & ITEM POWER (NO CHARACTER LEVEL) ==================== */
  function computeStats() {
    const mm = getMmoState();
    const wepEntry = getBagEntry(mm, mm.equippedSlots.weapon);
    const wepItem = wepEntry ? Data.getItemById(wepEntry.itemId) : null;
    const wType = Data.getWeaponType((wepItem && wepItem.weaponTypeId) || mm.equippedWeaponTypeId);
    const wepBranch = Data.getBranchState(mm, wType.id);
    const armorBranch = Data.getBranchState(mm, 'armor');
    const reaverBranch = Data.getBranchState(mm, 'reaver');

    let maxHp = 140 + Math.round((armorBranch.lv - 1) * 18);
    let atk = 14 + Math.round((wepBranch.lv - 1) * 4.5);
    let def = 6 + Math.round((armorBranch.lv - 1) * 2.2);
    let crit = wType.critBonus;

    let ipWeightedSum = 0;
    let equippedIpWeightTotal = 0;
    let equippedCount = 0;
    const slotWeights = {
      weapon: 2.2,
      armor: 1.5,
      helmet: 1.0,
      boots: 1.0,
      shield: 1.1,
      relic: 0.9,
      ring: 0.75,
      amulet: 0.75
    };

    const slots = mm.equippedSlots || {};
    Object.keys(slotWeights).forEach(slKey => {
      const uid = slots[slKey];
      const entry = uid ? getBagEntry(mm, uid) : null;
      const item = entry ? Data.getItemById(entry.itemId) : null;
      const w = slotWeights[slKey];
      if (!item) return;

      equippedIpWeightTotal += w;
      equippedCount += 1;

      const ench = entry.enchant || 0;
      const enchMul = 1 + ench * 0.22;
      const bId = item.branchId || (item.slot === 'weapon' ? item.weaponTypeId : 'armor');
      const bLv = Data.getBranchState(mm, bId).lv;
      const itemIp = Data.getItemPower(item, ench, bLv);
      ipWeightedSum += itemIp * w;

      maxHp += Math.round((item.hpBonus || 0) * enchMul);
      atk += Math.round((item.atkBonus || 0) * enchMul);
      def += Math.round((item.defBonus || 0) * enchMul);
      crit += (item.critBonus || 0);
    });

    const activeFood = (mm.activeFoodId && mm.activeFoodTimer > 0) ? Data.getFoodDef(mm.activeFoodId) : null;
    let cdRed = 0;
    let lifesteal = 0;
    let fameBonus = 0;
    let foodIp = 0;
    if (activeFood) {
      maxHp += activeFood.hpFlat || 0;
      atk = Math.round((atk + (activeFood.atkFlat || 0)) * (1 + (activeFood.atkPct || 0)));
      def += activeFood.defFlat || 0;
      cdRed = activeFood.cdRed || 0;
      lifesteal = activeFood.lifesteal || 0;
      fameBonus = activeFood.fameBonus || 0;
      foodIp = activeFood.tier * 12;
    }

    atk = Math.max(12, Math.round(atk * wType.atkMul));
    crit = Math.min(78, crit);
    const avgEquippedIp = equippedIpWeightTotal > 0 ? (ipWeightedSum / equippedIpWeightTotal) : 100;
    const slotBonus = Math.max(0, equippedCount - 2) * 16;
    const avgIp = Math.max(100, Math.round(avgEquippedIp + slotBonus + foodIp));

    return {
      ip: avgIp,
      maxHp,
      maxMp: 110 + Math.round((wepBranch.lv - 1) * 4 + (armorBranch.lv - 1) * 2),
      atk,
      def,
      crit,
      cdRed,
      lifesteal,
      fameBonus,
      range: wType.range,
      atkSpeed: wType.speed,
      weaponType: wType,
      wepBranch,
      armorBranch,
      reaverBranch,
      activeFood
    };
  }

  function getPlayerGearConfig(mm, st) {
    const slots = mm.equippedSlots || {};
    const armorEntry = getBagEntry(mm, slots.armor);
    const helmEntry = getBagEntry(mm, slots.helmet);
    const shieldEntry = getBagEntry(mm, slots.shield);
    const capeEntry = getBagEntry(mm, slots.relic);
    const bootsEntry = getBagEntry(mm, slots.boots);
    const wepEntry = getBagEntry(mm, slots.weapon);

    const armorItem = armorEntry ? Data.getItemById(armorEntry.itemId) : null;
    const helmItem = helmEntry ? Data.getItemById(helmEntry.itemId) : null;
    const shieldItem = shieldEntry ? Data.getItemById(shieldEntry.itemId) : null;
    const capeItem = capeEntry ? Data.getItemById(capeEntry.itemId) : null;
    const bootsItem = bootsEntry ? Data.getItemById(bootsEntry.itemId) : null;
    const wepEnch = wepEntry ? Data.getEnchantDef(wepEntry.enchant) : null;
    const wType = Data.getWeaponType(mm.equippedWeaponTypeId);
    const baseOutfit = (st && st.heroStyle && st.heroStyle.outfit) || '#1D4ED8';

    return {
      armorColor: armorItem ? armorItem.color : baseOutfit,
      trimColor: (wepEnch && wepEnch.lv > 0) ? wepEnch.color : (wType ? wType.color : '#38BDF8'),
      helmColor: helmItem ? helmItem.color : null,
      shieldColor: shieldItem ? shieldItem.color : null,
      capeColor: capeItem ? capeItem.color : '#1E3A8A',
      bootsColor: bootsItem ? bootsItem.color : (armorItem ? armorItem.color : baseOutfit)
    };
  }

  function getMmoHeroRig(gearConfig) {
    const renderer = hostApi.getRenderer();
    const cfg = gearConfig || {};
    const key = [
      cfg.armorColor || '', cfg.trimColor || '', cfg.helmColor || '',
      cfg.shieldColor || '', cfg.capeColor || '', cfg.bootsColor || ''
    ].join('|');
    if (!heroRigCache[key]) {
      const ks = Object.keys(heroRigCache);
      if (ks.length > 20) delete heroRigCache[ks[0]];
      heroRigCache[key] = W3D.buildMmoHeroRig(renderer, cfg);
    }
    return heroRigCache[key];
  }

  function getWeaponMesh(weaponTypeId, enchantLv) {
    const renderer = hostApi.getRenderer();
    const ench = Math.max(0, Math.min(4, enchantLv || 0));
    const key = weaponTypeId + ':' + ench;
    if (!weaponMeshCache[key]) {
      const enchDef = Data.getEnchantDef(ench);
      const glowHex = ench > 0 ? enchDef.color : null;
      weaponMeshCache[key] = W3D.buildWeaponMesh(renderer, Data.getWeaponType(weaponTypeId), glowHex);
    }
    return weaponMeshCache[key];
  }

  function getMountRig(mountId) {
    const renderer = hostApi.getRenderer();
    if (!mountRigCache[mountId]) {
      mountRigCache[mountId] = W3D.buildMountRig(renderer, Data.getMountDef(mountId));
    }
    return mountRigCache[mountId];
  }

  function spawnParticles(x, y, z, colorHex, count) {
    const rgb = hexToRgb(colorHex || '#38BDF8');
    for (let i = 0; i < count; i++) {
      if (particles.length > 220) particles.shift();
      particles.push({
        x: x + (Math.random() - 0.5) * 1.6,
        y: y + Math.random() * 1.2,
        z: z + (Math.random() - 0.5) * 1.6,
        vx: (Math.random() - 0.5) * 5.2,
        vy: 2.2 + Math.random() * 4.5,
        vz: (Math.random() - 0.5) * 5.2,
        r: rgb[0], g: rgb[1], b: rgb[2],
        size: 16 + Math.random() * 18,
        life: 0.55 + Math.random() * 0.45
      });
    }
  }

  function addPopup(x, y, z, text, color) {
    if (popups.length > 26) popups.shift();
    popups.push({ x, y, z, text, color: color || '#FFFFFF', life: 1.05, maxLife: 1.05 });
  }

  /* ==================== OVERWORLD MOBS (0 IN CITIES, ONLY MOBS IN PVE, +OUTLAWS IN PVP) ==================== */
  function makeMobStat(zone, isBoss, idx, isOutlaw) {
    const tier = Math.max(1, Math.min(8, zone.tier || 1));
    const scaleT = Math.pow(1.52, tier - 1);
    const maxHp = Math.round((isBoss ? 520 : isOutlaw ? 260 : 135) * scaleT);
    const dmg = Math.max(6, Math.round((isBoss ? 28 : isOutlaw ? 20 : 11) * Math.pow(1.42, tier - 1)));
    const ang = (idx / 5) * Math.PI * 2 + zone.id * 0.9;
    const rad = isBoss ? zone.r * 0.28 : zone.r * (0.34 + (idx % 3) * 0.16);
    const sx = zone.cx + Math.cos(ang) * rad;
    const sz = zone.cz + Math.sin(ang) * rad;
    const kind = isOutlaw ? 'outlaw' : isBoss ? (zone.bossKind || zone.mobKind) : zone.mobKind;
    const baseFame = Math.round((isBoss ? 220 : isOutlaw ? 120 : 48) * Math.pow(1.45, tier - 1) * (zone.lootMul || 1));
    const baseSilver = Math.round((isBoss ? 340 : isOutlaw ? 220 : 65) * Math.pow(1.42, tier - 1) * (zone.lootMul || 1));

    return {
      uid: 'mob_' + zone.id + '_' + (isBoss ? 'boss' : isOutlaw ? 'out_' + idx : idx),
      zoneId: zone.id,
      kind,
      name: isOutlaw ? `Разбойник ПвП [T${tier}]` : isBoss ? `${zone.bossName} [T${tier}]` : `${zone.mobName} [T${tier}]`,
      isBoss: !!isBoss,
      isOutlaw: !!isOutlaw,
      tier,
      x: sx, z: sz,
      homeX: sx, homeZ: sz,
      yaw: Math.random() * Math.PI * 2,
      hp: maxHp,
      maxHp,
      dmg,
      fameReward: baseFame,
      silverReward: baseSilver,
      atkCd: 0.7 + Math.random(),
      respawnTimer: 0,
      hitFlash: 0,
      wanderAng: Math.random() * Math.PI * 2,
      wanderTimer: 1 + Math.random() * 2,
      scale: isBoss ? (kind === 'dragon_boss' ? 1.38 : 1.55) : 1.0
    };
  }

  function populateWorldMobs() {
    mobs.length = 0;
    Data.ZONES_MMO.forEach(z => {
      // SAFE CITIES HAVE ZERO MOBS!
      if (z.zoneType === 'city') return;

      for (let i = 0; i < 4; i++) {
        mobs.push(makeMobStat(z, false, i, false));
      }
      mobs.push(makeMobStat(z, true, 4, false));

      // PvP Red & Black Zones also have dangerous PvP Outlaw Raiders with rich Silver & Runes!
      if (z.zoneType === 'pvp_red' || z.zoneType === 'pvp_black') {
        mobs.push(makeMobStat(z, false, 5, true));
        mobs.push(makeMobStat(z, false, 6, true));
      }
    });
  }

  function detectCurrentZone() {
    let best = Data.ZONES_MMO[0];
    let bestScore = Infinity;
    for (let i = 0; i < Data.ZONES_MMO.length; i++) {
      const z = Data.ZONES_MMO[i];
      const d = Math.hypot(player.x - z.cx, player.z - z.cz);
      if (d <= z.r && d < bestScore) {
        bestScore = d;
        best = z;
      }
    }
    if (bestScore === Infinity) {
      let minD = Infinity;
      for (let i = 0; i < Data.ZONES_MMO.length; i++) {
        const z = Data.ZONES_MMO[i];
        const d = Math.hypot(player.x - z.cx, player.z - z.cz);
        if (d < minD) { minD = d; best = z; }
      }
    }
    return best;
  }

  function teleportToZone(zoneId) {
    if (activeDungeon) exitDungeon(true);
    const z = Data.getZoneDef(zoneId);
    const mm = getMmoState();
    mm.zoneId = z.id;
    player.x = z.cx;
    player.z = z.cz + (z.zoneType === 'city' ? 10 : 9);
    player.yaw = Math.PI;
    targetMobUid = null;
    spawnParticles(player.x, player.y + 1.5, player.z, z.accent, 22);
    hostApi.scheduleSave();
    updateHud();
    drawMinimap();
    const tag = z.zoneType === 'city' ? 'Безопасный Город' : z.zoneType === 'pve' ? 'ПвЕ (Только мобы)' : 'Опасная ПвП Зона';
    if (hostApi) hostApi.showToast(`Переход: ${z.name} • ${tag}`, z.zoneType.startsWith('pvp') ? 'violet' : 'gold');
  }

  /* ==================== DESTINY BOARD FAME PROGRESSION ==================== */
  function grantBranchFame(mm, branchId, amount, labelName) {
    if (!mm.branches[branchId]) mm.branches[branchId] = { lv: 1, fame: 0 };
    const b = mm.branches[branchId];
    b.fame += Math.max(1, Math.floor(amount));
    let leveled = false;
    while (b.lv < Data.MAX_BRANCH_LEVEL) {
      const req = Data.branchXpForLevel(b.lv);
      if (b.fame >= req) {
        b.fame -= req;
        b.lv += 1;
        leveled = true;
      } else {
        break;
      }
    }
    if (b.lv >= Data.MAX_BRANCH_LEVEL) {
      b.lv = Data.MAX_BRANCH_LEVEL;
      b.fame = 0;
    }
    if (leveled) {
      const unlockedTier = Data.getUnlockedTierForBranch(b.lv);
      if (Audio.playHatch) Audio.playHatch(true);
      spawnParticles(player.x, player.y + 1.8, player.z, '#FACC15', 24);
      if (hostApi) {
        hostApi.showToast(`Доска Судьбы: «${labelName}» Ур.${b.lv}! Открыто снаряжение до T${unlockedTier}`, 'gold');
      }
    }
  }

  function pickLootGearForTier(tier) {
    const t = Math.max(1, Math.min(8, tier || 1));
    const pool = Data.ITEMS_580.filter(it => it.tier === t || it.tier === Math.max(1, t - 1));
    if (pool.length === 0) return Data.ITEMS_580[0];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function grantMaterialsAndLoot(tier, isBoss, isDungeonChest, x, z) {
    const mm = getMmoState();
    const runeCount = isDungeonChest ? (4 + tier * 2) : isBoss ? (2 + tier) : (Math.random() < 0.55 ? 1 + Math.floor(tier / 2) : 0);
    if (runeCount > 0) mm.mats.runes += runeCount;
    if (tier >= 4 && (isBoss || isDungeonChest || Math.random() < 0.25)) {
      const sc = isDungeonChest ? tier : isBoss ? 2 : 1;
      mm.mats.souls += sc;
    }
    if (tier >= 6 && (isBoss || isDungeonChest || Math.random() < 0.18)) {
      const rc = isDungeonChest ? Math.max(2, tier - 3) : 1;
      mm.mats.relics += rc;
    }
    if (tier >= 7 && (isDungeonChest || (isBoss && Math.random() < 0.45))) {
      mm.mats.shards += isDungeonChest ? (tier === 8 ? 5 : 2) : 1;
    }

    const gearChance = isDungeonChest ? 1.0 : isBoss ? 0.72 : 0.22;
    if (Math.random() < gearChance) {
      const drop = pickLootGearForTier(tier);
      const ench = isDungeonChest && Math.random() < 0.45 ? 1 : (isBoss && Math.random() < 0.2 ? 1 : 0);
      addBagItem(mm, drop.id, ench);
      const eDef = Data.getEnchantDef(ench);
      const tag = ench > 0 ? eDef.tag : '';
      addPopup(x, 4.6, z, `ЛУТ: ${drop.name}${tag}`, ench > 0 ? eDef.color : drop.color);
      if (hostApi) hostApi.showToast(`Добыча в рюкзак: ${drop.name}${tag}!`, 'gold');
    }

    // Occasional potion or food drop
    if (isBoss || isDungeonChest || Math.random() < 0.16) {
      mm.potions = Math.min(99, (mm.potions || 0) + 1);
      if (Math.random() < 0.5) mm.manaPotions = Math.min(99, (mm.manaPotions || 0) + 1);
    }
  }

  function grantRewardsFromMob(mob) {
    const mm = getMmoState();
    const stats = computeStats();
    mm.kills = (mm.kills || 0) + 1;
    if (mob.isBoss) mm.bossKills = (mm.bossKills || 0) + 1;
    if (mob.isOutlaw) mm.pvpKills = (mm.pvpKills || 0) + 1;

    const bonusMul = 1 + (stats.fameBonus || 0);
    const silver = Math.round(mob.silverReward * bonusMul);
    const fame = Math.round(mob.fameReward * bonusMul);

    mm.gold += silver;
    addPopup(mob.x, 3.6, mob.z, `+${fmt(silver)} Сер. • +${fmt(fame)} Славы`, '#FDE047');

    // Award Fame to equipped weapon branch + armor + reaver!
    const wType = stats.weaponType;
    grantBranchFame(mm, wType.id, fame, wType.name);
    grantBranchFame(mm, 'armor', Math.round(fame * 0.55), 'Броня и Щиты');
    grantBranchFame(mm, 'reaver', Math.round(fame * 0.45), 'Знаток данжей');

    grantMaterialsAndLoot(mob.tier, mob.isBoss, false, mob.x, mob.z);

    hostApi.scheduleSave();
    updateHud();
  }

  /* ==================== 3D DUNGEON INSTANCE ENGINE ==================== */
  function spawnDungeonWave() {
    if (!activeDungeon) return;
    const dg = activeDungeon.def;
    const mobsList = activeDungeon.mobs;
    mobsList.length = 0;

    const scaleT = Math.pow(1.52, dg.tier - 1);
    if (activeDungeon.wave <= dg.waves) {
      const cnt = 4 + activeDungeon.wave;
      for (let i = 0; i < cnt; i++) {
        const ang = (i / cnt) * Math.PI * 2;
        const rx = Math.cos(ang) * 12;
        const rz = -4 + Math.sin(ang) * 12;
        const maxHp = Math.round(165 * scaleT);
        const dmg = Math.max(8, Math.round(13 * Math.pow(1.42, dg.tier - 1)));
        mobsList.push({
          uid: `dg_w${activeDungeon.wave}_${i}`,
          kind: dg.mobKind,
          name: `Страж Данжа [T${dg.tier}]`,
          isBoss: false,
          isOutlaw: false,
          tier: dg.tier,
          x: rx, z: rz,
          homeX: rx, homeZ: rz,
          yaw: 0,
          hp: maxHp,
          maxHp,
          dmg,
          fameReward: Math.round(65 * Math.pow(1.45, dg.tier - 1)),
          silverReward: Math.round(90 * Math.pow(1.42, dg.tier - 1)),
          atkCd: 0.7 + Math.random() * 0.5,
          respawnTimer: 0,
          hitFlash: 0,
          wanderAng: 0,
          wanderTimer: 2,
          scale: 1.08
        });
      }
      if (hostApi) hostApi.showToast(`Данж ${dg.name}: Волна ${activeDungeon.wave} / ${dg.waves}!`, 'gold');
    } else if (!activeDungeon.bossSpawned) {
      activeDungeon.bossSpawned = true;
      const maxHp = Math.round(760 * scaleT);
      const dmg = Math.max(15, Math.round(30 * Math.pow(1.42, dg.tier - 1)));
      mobsList.push({
        uid: 'dg_boss',
        kind: dg.bossKind,
        name: `${dg.bossName} [БОСС T${dg.tier}]`,
        isBoss: true,
        isOutlaw: false,
        tier: dg.tier,
        x: 0, z: -24,
        homeX: 0, homeZ: -24,
        yaw: 0,
        hp: maxHp,
        maxHp,
        dmg,
        fameReward: dg.fameReward,
        silverReward: dg.silverReward,
        atkCd: 1.0,
        respawnTimer: 0,
        hitFlash: 0,
        wanderAng: 0,
        wanderTimer: 2,
        scale: dg.bossKind === 'dragon_boss' ? 1.45 : 1.65
      });
      if (Audio.playHatch) Audio.playHatch(false);
      spawnParticles(0, 2.2, -24, dg.color, 30);
      if (hostApi) hostApi.showToast(`Появился Босс Данжа: ${dg.bossName}!`, 'violet');
    }
  }

  function enterDungeon(dungeonId) {
    const mm = getMmoState();
    const dg = Data.getDungeonDef(dungeonId);
    const reaver = Data.getBranchState(mm, 'reaver').lv;
    if (reaver < dg.reqReaver) {
      if (hostApi) hostApi.showToast(`Для этого данжа нужна ветвь «Знаток данжей» Ур.${dg.reqReaver} (сейчас ${reaver})!`, 'violet');
      return;
    }

    const renderer = hostApi.getRenderer();
    const arena = W3D.buildDungeonArena(renderer, dg);
    activeDungeon = {
      def: dg,
      arena,
      wave: 1,
      totalWaves: dg.waves,
      bossSpawned: false,
      chestSpawned: false,
      chestOpened: false,
      chestX: 0,
      chestZ: -24,
      returnX: player.x,
      returnZ: player.z,
      returnZoneId: mm.zoneId,
      mobs: []
    };

    mm.mountActive = false;
    targetMobUid = null;
    player.x = 0;
    player.z = 26;
    player.yaw = Math.PI;
    spawnDungeonWave();
    closeSubModal();
    updateHud();
    drawMinimap();
  }

  function openDungeonChest() {
    if (!activeDungeon || !activeDungeon.chestSpawned || activeDungeon.chestOpened) return;
    activeDungeon.chestOpened = true;
    const mm = getMmoState();
    const dg = activeDungeon.def;

    mm.dungeonClears = (mm.dungeonClears || 0) + 1;
    mm.gold += dg.silverReward;
    mm.mats.runes += dg.runes || 0;
    mm.mats.souls += dg.souls || 0;
    mm.mats.relics += dg.relics || 0;
    mm.mats.shards += dg.shards || 0;

    // Bonus Albion Food drop matching dungeon tier
    const fDef = Data.FOODS_8[Math.max(0, Math.min(7, dg.tier - 1))];
    if (fDef) mm.foodBag[fDef.id] = (mm.foodBag[fDef.id] || 0) + 2;

    const wType = Data.getWeaponType(mm.equippedWeaponTypeId);
    grantBranchFame(mm, wType.id, dg.fameReward, wType.name);
    grantBranchFame(mm, 'armor', Math.round(dg.fameReward * 0.65), 'Броня и Щиты');
    grantBranchFame(mm, 'reaver', Math.round(dg.fameReward * 0.8), 'Знаток данжей');
    grantMaterialsAndLoot(dg.tier, true, true, activeDungeon.chestX, activeDungeon.chestZ);

    if (Audio.playHatch) Audio.playHatch(true);
    spawnParticles(activeDungeon.chestX, 2.0, activeDungeon.chestZ, '#FACC15', 38);
    addPopup(activeDungeon.chestX, 3.8, activeDungeon.chestZ, `СУНДУК ДАНЖА! +${fmt(dg.silverReward)} Сер.`, '#FDE047');
    if (hostApi) {
      hostApi.showToast(`Данж пройден! Открыт сундук [T${dg.tier}]: Руны/Души и экипировка!`, 'gold');
      hostApi.scheduleSave();
    }
    updateHud();
  }

  function exitDungeon(silent) {
    if (!activeDungeon) return;
    const rx = activeDungeon.returnX || 0;
    const rz = activeDungeon.returnZ || 12;
    activeDungeon = null;
    targetMobUid = null;
    player.x = rx;
    player.z = rz;
    player.yaw = Math.PI;
    spawnParticles(player.x, 1.5, player.z, '#38BDF8', 20);
    if (!silent && hostApi) hostApi.showToast('Вы вышли из Данжа на поверхность Альбиона', 'gold');
    updateHud();
    drawMinimap();
  }

  /* ==================== COMBAT & SKILLS ==================== */
  function getActiveMobsList() {
    return activeDungeon ? activeDungeon.mobs : mobs;
  }

  function findTargetOrNearestMob(maxRange) {
    const list = getActiveMobsList();
    if (targetMobUid) {
      const t = list.find(m => m.uid === targetMobUid && m.respawnTimer <= 0 && m.hp > 0);
      if (t && Math.hypot(t.x - player.x, t.z - player.z) <= maxRange) return t;
    }
    let best = null;
    let bestD = maxRange;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (m.respawnTimer > 0 || m.hp <= 0) continue;
      const d = Math.hypot(m.x - player.x, m.z - player.z);
      if (d <= bestD) { bestD = d; best = m; }
    }
    return best;
  }

  function damageMob(mob, rawDmg, isSkill) {
    if (!mob || mob.respawnTimer > 0 || mob.hp <= 0) return;
    const stats = computeStats();
    const isCrit = Math.random() * 100 < stats.crit;
    const dmg = Math.max(1, Math.round(rawDmg * (0.9 + Math.random() * 0.2) * (isCrit ? 1.85 : 1.0)));
    mob.hp = Math.max(0, mob.hp - dmg);
    mob.hitFlash = 0.22;
    targetMobUid = mob.uid;
    player.inCombatTimer = 5.0;

    if (stats.lifesteal > 0) {
      player.hp = Math.min(stats.maxHp, player.hp + Math.max(1, Math.round(dmg * stats.lifesteal)));
    }

    spawnParticles(mob.x, 1.8, mob.z, isCrit ? '#FACC15' : (isSkill ? '#38BDF8' : '#FB7185'), isCrit ? 14 : 8);
    addPopup(mob.x, 2.8, mob.z, (isCrit ? 'КРИТ ' : '') + fmt(dmg), isCrit ? '#FACC15' : '#FFFFFF');

    if (mob.hp <= 0) {
      if (activeDungeon) {
        mob.respawnTimer = 99999;
        if (targetMobUid === mob.uid) targetMobUid = null;
        spawnParticles(mob.x, 2.0, mob.z, '#C084FC', 22);
        grantRewardsFromMob(mob);

        const alive = activeDungeon.mobs.filter(x => x.hp > 0 && x.respawnTimer <= 0).length;
        if (alive === 0) {
          if (!activeDungeon.bossSpawned) {
            activeDungeon.wave += 1;
            spawnDungeonWave();
          } else if (!activeDungeon.chestSpawned) {
            activeDungeon.chestSpawned = true;
            activeDungeon.chestX = mob.x;
            activeDungeon.chestZ = mob.z;
            spawnParticles(mob.x, 2.2, mob.z, '#FACC15', 30);
            if (hostApi) hostApi.showToast('Босс повержен! Подойди к Золотому Сундуку!', 'gold');
          }
        }
      } else {
        mob.respawnTimer = mob.isBoss ? 14 : 6.5;
        if (targetMobUid === mob.uid) targetMobUid = null;
        spawnParticles(mob.x, 2.0, mob.z, '#C084FC', 22);
        grantRewardsFromMob(mob);
      }
    }
    updateHud();
  }

  function tryPvpStrikeOnlinePlayers(range, dmgVal) {
    if (activeDungeon || !Online) return;
    const z = detectCurrentZone();
    if (!z || (z.zoneType !== 'pvp_red' && z.zoneType !== 'pvp_black')) return;
    const st = hostApi ? hostApi.getState() : {};
    const remotes = Online.getRemotePlayers(st.playerId).filter(rp => rp.game_mode === 'mmorpg');
    const mm = getMmoState();
    const now = performance.now();

    for (let i = 0; i < remotes.length; i++) {
      const rp = remotes[i];
      const ri = remoteInterp[rp.player_id];
      if (!ri) continue;
      // Remote player must also be in a PvP zone
      const rZone = Data.getZoneDef(rp.ps99_zone || 1);
      if (rZone.zoneType !== 'pvp_red' && rZone.zoneType !== 'pvp_black') continue;
      const dist = Math.hypot(ri.x - player.x, ri.z - player.z);
      if (dist <= range + 1.5 && now - (remotePvpCooldown[rp.player_id] || 0) > 650) {
        remotePvpCooldown[rp.player_id] = now;
        const dmg = Math.round(dmgVal * 0.85);
        spawnParticles(ri.x, 2.0, ri.z, '#EF4444', 16);
        addPopup(ri.x, 3.2, ri.z, `ПвП -${fmt(dmg)}`, '#EF4444');
        mm.gold += 35;
        grantBranchFame(mm, mm.equippedWeaponTypeId, 45, Data.getWeaponType(mm.equippedWeaponTypeId).name);
        hostApi.scheduleSave();
      }
    }
  }

  function triggerBasicAttack() {
    if (!active || player.attackCd > 0) return;
    const stats = computeStats();
    const mm = getMmoState();
    if (mm.mountActive) mm.mountActive = false; // Albion rule: attacking dismounts
    player.attackCd = Math.max(0.22, 0.52 / stats.atkSpeed);
    player.swingTimer = 0.34;
    if (Audio.playClick) Audio.playClick();

    const target = findTargetOrNearestMob(stats.range + 2.2);
    if (target) {
      player.yaw = Math.atan2(target.x - player.x, target.z - player.z);
      damageMob(target, stats.atk, false);
    } else {
      spawnParticles(player.x + Math.sin(player.yaw) * 2.2, 1.5, player.z + Math.cos(player.yaw) * 2.2, stats.weaponType.color, 6);
    }
    tryPvpStrikeOnlinePlayers(stats.range + 2.0, stats.atk);
  }

  function triggerSkill1() {
    if (!active || player.skill1Cd > 0) return;
    const stats = computeStats();
    const mm = getMmoState();
    if (mm.mountActive) mm.mountActive = false;
    if (player.mp < 15) {
      if (hostApi) hostApi.showToast('Недостаточно маны (нужно 15 MP)!', 'violet');
      return;
    }
    player.mp -= 15;
    player.skill1Cd = Math.max(1.8, 4.2 * (1 - (stats.cdRed || 0)));
    player.swingTimer = 0.45;
    player.aoeFxTimer = 0.45;
    player.aoeFxX = player.x;
    player.aoeFxZ = player.z;
    player.aoeFxScale = 1.75;
    if (Audio.playBoost) Audio.playBoost();

    const list = getActiveMobsList();
    const hitRadius = stats.range + 5.0;
    let hits = 0;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (m.respawnTimer <= 0 && m.hp > 0 && Math.hypot(m.x - player.x, m.z - player.z) <= hitRadius) {
        damageMob(m, stats.atk * 1.9, true);
        hits++;
      }
    }
    tryPvpStrikeOnlinePlayers(hitRadius, stats.atk * 1.6);
    spawnParticles(player.x, 1.6, player.z, stats.weaponType.color || '#38BDF8', 22);
    if (hits === 0) addPopup(player.x, 2.8, player.z, stats.weaponType.wName.toUpperCase() + '!', '#38BDF8');
    updateHud();
  }

  function triggerSkill2() {
    if (!active || player.skill2Cd > 0) return;
    const stats = computeStats();
    const mm = getMmoState();
    if (mm.mountActive) mm.mountActive = false;
    if (player.mp < 30) {
      if (hostApi) hostApi.showToast('Недостаточно маны (нужно 30 MP)!', 'violet');
      return;
    }
    player.mp -= 30;
    player.skill2Cd = Math.max(3.5, 8.2 * (1 - (stats.cdRed || 0)));
    player.swingTimer = 0.5;
    if (Audio.playHatch) Audio.playHatch(false);

    const centerMob = findTargetOrNearestMob(22);
    const cx = centerMob ? centerMob.x : player.x + Math.sin(player.yaw) * 6;
    const cz = centerMob ? centerMob.z : player.z + Math.cos(player.yaw) * 6;
    player.aoeFxTimer = 0.55;
    player.aoeFxX = cx;
    player.aoeFxZ = cz;
    player.aoeFxScale = 2.5;

    const list = getActiveMobsList();
    spawnParticles(cx, 2.2, cz, '#F43F5E', 34);
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (m.respawnTimer <= 0 && m.hp > 0 && Math.hypot(m.x - cx, m.z - cz) <= 9.5) {
        damageMob(m, stats.atk * 3.15, true);
      }
    }
    tryPvpStrikeOnlinePlayers(9.5, stats.atk * 2.4);
    addPopup(cx, 3.2, cz, stats.weaponType.eName.toUpperCase() + '!', '#E879F9');
    updateHud();
  }

  /* ==================== FOOD, POTIONS & MOUNT ==================== */
  function eatFood(foodId) {
    const mm = getMmoState();
    const fDef = Data.getFoodDef(foodId);
    if (!fDef) return;
    const cnt = mm.foodBag[foodId] || 0;
    if (cnt <= 0) {
      if (hostApi) hostApi.showToast(`Нет «${fDef.name}» в сумке! Купи на Рынке.`, 'violet');
      return;
    }
    mm.foodBag[foodId] = cnt - 1;
    mm.activeFoodId = fDef.id;
    mm.activeFoodTimer = fDef.duration;
    const stats = computeStats();
    player.maxHp = stats.maxHp;
    player.hp = Math.min(stats.maxHp, player.hp + Math.round(stats.maxHp * 0.25));
    if (Audio.playPotion) Audio.playPotion();
    spawnParticles(player.x, 1.8, player.z, '#FACC15', 18);
    addPopup(player.x, 3.1, player.z, `ЕДА: ${fDef.name}!`, fDef.color);
    if (hostApi) {
      hostApi.showToast(`Съедено: ${fDef.name} (${Math.round(fDef.duration / 60)} мин.)`, 'gold');
      hostApi.scheduleSave();
    }
    updateHud();
  }

  function triggerQuickFood() {
    if (!active) return;
    const mm = getMmoState();
    // Pick highest tier available food in bag
    let bestFood = null;
    for (let i = Data.FOODS_8.length - 1; i >= 0; i--) {
      const f = Data.FOODS_8[i];
      if ((mm.foodBag[f.id] || 0) > 0) {
        bestFood = f;
        break;
      }
    }
    if (bestFood) {
      eatFood(bestFood.id);
    } else {
      marketFilter = 'food';
      openSubModal('market');
      if (hostApi) hostApi.showToast('Еда закончилась — выбери блюдо на Рынке!', 'violet');
    }
  }

  function triggerHealPotion() {
    if (!active) return;
    const mm = getMmoState();
    const stats = computeStats();
    if (mm.potions <= 0) {
      if (mm.gold >= 60) {
        mm.gold -= 60;
        mm.potions = 1;
      } else {
        if (hostApi) hostApi.showToast('Нет зелий HP (нужно 60 серебра)!', 'violet');
        return;
      }
    }
    mm.potions -= 1;
    player.hp = Math.min(stats.maxHp, player.hp + Math.round(stats.maxHp * 0.60));
    player.mp = Math.min(stats.maxMp, player.mp + Math.round(stats.maxMp * 0.15));
    if (Audio.playPotion) Audio.playPotion();
    spawnParticles(player.x, 1.8, player.z, '#EF4444', 18);
    addPopup(player.x, 3.0, player.z, '+ЗЕЛЬЕ HP', '#4ADE80');
    hostApi.scheduleSave();
    updateHud();
  }

  function triggerManaPotion() {
    if (!active) return;
    const mm = getMmoState();
    const stats = computeStats();
    if (mm.manaPotions <= 0) {
      if (mm.gold >= 50) {
        mm.gold -= 50;
        mm.manaPotions = 1;
      } else {
        if (hostApi) hostApi.showToast('Нет зелий маны (нужно 50 серебра)!', 'violet');
        return;
      }
    }
    mm.manaPotions -= 1;
    player.mp = Math.min(stats.maxMp, player.mp + Math.round(stats.maxMp * 0.72));
    if (Audio.playPotion) Audio.playPotion();
    spawnParticles(player.x, 1.8, player.z, '#0EA5E9', 18);
    addPopup(player.x, 3.0, player.z, '+ЗЕЛЬЕ MP', '#38BDF8');
    hostApi.scheduleSave();
    updateHud();
  }

  function toggleMount() {
    if (!active) return;
    if (activeDungeon) {
      if (hostApi) hostApi.showToast('Внутри Данжа нельзя оседлать маунта!', 'violet');
      return;
    }
    const mm = getMmoState();
    mm.mountActive = !mm.mountActive;
    if (Audio.playClick) Audio.playClick();
    const mDef = Data.getMountDef(mm.equippedMountId);
    spawnParticles(player.x, 1.5, player.z, mDef.accent, 14);
    if (hostApi) {
      hostApi.showToast(mm.mountActive ? `Верхом: ${mDef.name}` : 'Вы спешились', 'violet');
      hostApi.scheduleSave();
    }
    updateHud();
  }

  function triggerDash() {
    if (!active || player.dashCd > 0) return;
    player.dashTimer = 1.35;
    player.dashCd = 3.2;
    if (Audio.playBoost) Audio.playBoost();
    spawnParticles(player.x, 1.2, player.z, '#22D3EE', 14);
  }

  /* ==================== CUSTOM RPG SVG ARTWORK HELPERS ==================== */
  function getWeaponSvg(wDef, colOverride) {
    const c = colOverride || (wDef && wDef.color) || '#38BDF8';
    const a = (wDef && wDef.accent) || '#FACC15';
    const k = (wDef && wDef.modelKind) || 'sword';
    let shape = '';
    if (k === 'sword' || k === 'greatsword' || k === 'runeblade' || k === 'katana' || k === 'rapier') {
      shape = `<path d="M10 38L16 32M13 29l6 6M16 32L37 11l3-5-5 3L14 30z" fill="${c}" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round"/>
               <circle cx="10" cy="38" r="2.4" fill="${a}"/><path d="M18 28L34 12" stroke="${a}" stroke-width="1.6"/>`;
    } else if (k === 'dagger' || k === 'twin' || k === 'claws') {
      shape = `<path d="M11 35l5-5 16-16 2 5-16 16z" fill="${c}" stroke="#FFFFFF" stroke-width="1.5"/>
               <path d="M21 37l5-5 11-11 1 4-11 11z" fill="${a}" stroke="#FFFFFF" stroke-width="1.2"/>`;
    } else if (k === 'axe' || k === 'battleaxe' || k === 'halberd') {
      shape = `<path d="M10 38L34 14" stroke="#92400E" stroke-width="3.2" stroke-linecap="round"/>
               <path d="M24 12c6-2 11 2 12 9-4 1-8 0-12-3z" fill="${c}" stroke="#FFFFFF" stroke-width="1.5"/>
               ${k === 'battleaxe' ? `<path d="M26 24c2 6-2 11-9 12-1-4 0-8 3-12z" fill="${a}" stroke="#FFFFFF" stroke-width="1.3"/>` : ''}`;
    } else if (k === 'hammer' || k === 'mace' || k === 'flail') {
      shape = `<path d="M10 38L30 18" stroke="#92400E" stroke-width="3.2" stroke-linecap="round"/>
               <rect x="23" y="8" width="15" height="11" rx="2.5" transform="rotate(45 30 14)" fill="${c}" stroke="#FFFFFF" stroke-width="1.6"/>
               <circle cx="30" cy="14" r="3" fill="${a}"/>`;
    } else if (k === 'spear' || k === 'trident') {
      shape = `<path d="M9 39L32 16" stroke="#92400E" stroke-width="3" stroke-linecap="round"/>
               <polygon points="30,12 40,8 36,18" fill="${c}" stroke="#FFFFFF" stroke-width="1.5"/>
               ${k === 'trident' ? `<path d="M25 14l5-6M34 23l6-5" stroke="${a}" stroke-width="2" stroke-linecap="round"/>` : ''}`;
    } else if (k === 'bow' || k === 'crossbow') {
      shape = `<path d="M14 9c13 3 18 11 15 26" stroke="${c}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
               <path d="M14 9L29 35M11 27L35 13" stroke="${a}" stroke-width="1.8" stroke-linecap="round"/>
               <polygon points="34,11 39,11 36,16" fill="#FFFFFF"/>`;
    } else if (k === 'staff' || k === 'wand' || k === 'book') {
      shape = `<path d="M10 38L29 19" stroke="#7E22CE" stroke-width="3" stroke-linecap="round"/>
               <circle cx="32" cy="14" r="6.5" fill="${c}" stroke="#FFFFFF" stroke-width="1.6"/>
               <circle cx="32" cy="14" r="3" fill="${a}"/>`;
    } else if (k === 'scythe') {
      shape = `<path d="M11 39L32 12" stroke="#312E81" stroke-width="3.2" stroke-linecap="round"/>
               <path d="M32 12c-8-4-16-2-20 4 6 0 11 2 15 5z" fill="${a}" stroke="#FFFFFF" stroke-width="1.5"/>`;
    } else {
      shape = `<circle cx="24" cy="24" r="12" fill="none" stroke="${c}" stroke-width="4"/>
               <circle cx="24" cy="24" r="5" fill="${a}"/>`;
    }
    return `<svg viewBox="0 0 48 48" aria-hidden="true">${shape}</svg>`;
  }

  function getMmoItemSvg(item) {
    if (!item) return '';
    if (item.slot === 'weapon') {
      return getWeaponSvg(Data.getWeaponType(item.weaponTypeId), item.color);
    }
    const c = item.color || '#38BDF8';
    const svgMap = {
      helmet: `<svg viewBox="0 0 48 48"><path d="M10 27c0-10 6-17 14-17s14 7 14 17v10l-6-3H16l-6 3V27z" fill="${c}" stroke="#FFFFFF" stroke-width="2"/><rect x="19" y="20" width="10" height="12" rx="2" fill="#0F172A" stroke="#38BDF8" stroke-width="1.4"/><path d="M24 5v6" stroke="#FACC15" stroke-width="3.5" stroke-linecap="round"/></svg>`,
      armor: `<svg viewBox="0 0 48 48"><path d="M12 10l6-3h12l6 3 6 9-6 4v17H12V23l-6-4 6-9z" fill="${c}" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/><path d="M24 14v20M17 21h14" stroke="#FACC15" stroke-width="2.4" stroke-linecap="round"/></svg>`,
      boots: `<svg viewBox="0 0 48 48"><path d="M13 10h12v18l11 4v8H11V10z" fill="${c}" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/><path d="M13 16h12" stroke="#FACC15" stroke-width="2.6"/></svg>`,
      shield: `<svg viewBox="0 0 48 48"><path d="M24 6l16 6.5v12c0 9.5-7 15.5-16 18.5-9-3-16-9-16-18.5v-12L24 6z" fill="${c}" stroke="#FFFFFF" stroke-width="2"/><polygon points="24,14 28,22 24,31 20,22" fill="#FDE047"/></svg>`,
      ring: `<svg viewBox="0 0 48 48"><circle cx="24" cy="28" r="11" fill="none" stroke="#FACC15" stroke-width="4.5"/><polygon points="24,7 31,14 24,21 17,14" fill="${c}" stroke="#FFFFFF" stroke-width="1.6"/></svg>`,
      amulet: `<svg viewBox="0 0 48 48"><path d="M12 8c0 9 5.5 14 12 14s12-5 12-14" stroke="#FACC15" stroke-width="2.8" fill="none"/><polygon points="24,19 34,29 24,41 14,29" fill="${c}" stroke="#FFFFFF" stroke-width="2"/><circle cx="24" cy="29" r="3.5" fill="#FEF08A"/></svg>`,
      relic: `<svg viewBox="0 0 48 48"><path d="M14 10h20l5 28-15-5-15 5 5-28z" fill="${c}" stroke="#FFFFFF" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="22" r="5" fill="#FDE047"/></svg>`
    };
    return svgMap[item.slot] || svgMap.relic;
  }

  function getMountSvg(mDef) {
    const c = mDef.color || '#B45309';
    const a = mDef.accent || '#FDE68A';
    const bt = mDef.bodyType || 'horse';
    const hasWings = bt === 'dragon' || bt === 'gryphon' || bt === 'phoenix';
    const hasHorn = bt === 'phantom' || bt === 'stag' || bt === 'ox' || bt === 'ram' || bt === 'mammoth';
    return `
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <ellipse cx="32" cy="43" rx="20" ry="3.5" fill="${a}" opacity="0.25"/>
        ${hasWings ? `<path d="M24 22L10 9l8 15M29 20L18 6l9 14" fill="${a}" stroke="#FFFFFF" stroke-width="1.4" opacity="0.9"/>` : ''}
        <path d="M15 28c0-6 6-9 16-9h10l6-9 6 3-3 8 3 4-4 3h-6v13h-4v-9H23v9h-4V28z" fill="${c}" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round"/>
        <path d="M15 26l-7-4 2 6z" fill="${a}"/>
        ${hasHorn ? `<path d="M49 11l6-7-2 8z" fill="${a}" stroke="#FFFFFF" stroke-width="1.2"/>` : ''}
        <circle cx="48" cy="16" r="1.8" fill="#FFFFFF"/>
      </svg>`;
  }

  function getHeroPaperdollSvg(mm) {
    const slots = mm.equippedSlots || {};
    const armorEn = getBagEntry(mm, slots.armor);
    const helmEn = getBagEntry(mm, slots.helmet);
    const shieldEn = getBagEntry(mm, slots.shield);
    const capeEn = getBagEntry(mm, slots.relic);
    const bootsEn = getBagEntry(mm, slots.boots);
    const wepEn = getBagEntry(mm, slots.weapon);

    const armorCol = armorEn ? Data.getItemById(armorEn.itemId).color : '#334155';
    const helmCol = helmEn ? Data.getItemById(helmEn.itemId).color : null;
    const shieldCol = shieldEn ? Data.getItemById(shieldEn.itemId).color : null;
    const capeCol = capeEn ? Data.getItemById(capeEn.itemId).color : '#1E3A8A';
    const bootsCol = bootsEn ? Data.getItemById(bootsEn.itemId).color : '#0F172A';
    const wType = Data.getWeaponType(mm.equippedWeaponTypeId);
    const wepCol = (wepEn && wepEn.enchant > 0) ? Data.getEnchantDef(wepEn.enchant).color : (wType ? wType.color : '#38BDF8');

    return `
      <svg viewBox="0 0 110 130" aria-hidden="true">
        <ellipse cx="55" cy="118" rx="34" ry="6" fill="#38BDF8" opacity="0.24"/>
        <path d="M35 46l-8 54h56l-8-54z" fill="${capeCol}" stroke="#38BDF8" stroke-width="1.4"/>
        <rect x="40" y="82" width="11" height="28" rx="4" fill="${bootsCol}" stroke="#94A3B8" stroke-width="1.4"/>
        <rect x="59" y="82" width="11" height="28" rx="4" fill="${bootsCol}" stroke="#94A3B8" stroke-width="1.4"/>
        <path d="M34 44h42l-4 40H38z" fill="${armorCol}" stroke="#BAE6FD" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="55,52 61,60 55,68 49,60" fill="${wepCol}" stroke="#FFFFFF" stroke-width="1.2"/>
        <rect x="23" y="46" width="11" height="30" rx="5" fill="${armorCol}" stroke="#BAE6FD" stroke-width="1.5"/>
        <rect x="76" y="46" width="11" height="30" rx="5" fill="${armorCol}" stroke="#BAE6FD" stroke-width="1.5"/>
        <path d="M84 68l20-34 3-3-3 6-16 34z" fill="${wepCol}" stroke="#FFFFFF" stroke-width="1.8"/>
        <path d="M77 65l12 7" stroke="#FACC15" stroke-width="3" stroke-linecap="round"/>
        ${shieldCol ? `<path d="M18 52l14 4v14c0 9-6 14-14 16-8-2-14-7-14-16V56l14-4z" fill="${shieldCol}" stroke="#FACC15" stroke-width="2"/>` : ''}
        <circle cx="55" cy="28" r="14" fill="#FDE1C3"/>
        ${helmCol
          ? `<path d="M40 27c0-10 6-16 15-16s15 6 15 16v8l-6-3H46l-6 3v-8z" fill="${helmCol}" stroke="#FFFFFF" stroke-width="1.8"/><rect x="49" y="21" width="12" height="10" rx="2" fill="#0F172A"/><path d="M55 7v5" stroke="#FACC15" stroke-width="3" stroke-linecap="round"/>`
          : `<path d="M38 26c0-11 7-18 17-18s17 7 17 18l-4-6-6 3-7-6-7 6-6-3z" fill="#0F172A" stroke="#38BDF8" stroke-width="1.2"/>`}
        <rect x="47" y="25" width="4" height="4" rx="1" fill="#38BDF8"/>
        <rect x="59" y="25" width="4" height="4" rx="1" fill="#38BDF8"/>
      </svg>`;
  }

  /* ==================== EQUIP / SELL / ENCHANT ACTIONS ==================== */
  function equipBagItem(uid) {
    const mm = getMmoState();
    const entry = getBagEntry(mm, uid);
    if (!entry) return;
    const item = Data.getItemById(entry.itemId);
    const check = Data.canEquipItem(mm, item);
    if (!check.ok) {
      if (hostApi) hostApi.showToast(check.reason, 'violet');
      return;
    }
    mm.equippedSlots[item.slot] = entry.uid;
    if (item.slot === 'weapon' && item.weaponTypeId) {
      mm.equippedWeaponTypeId = item.weaponTypeId;
    }
    if (Audio.playClick) Audio.playClick();
    hostApi.scheduleSave();
    updateHud();
    renderSubModal();
    if (hostApi) hostApi.showToast(`Надето: ${item.name}${Data.getEnchantDef(entry.enchant).tag}`, 'gold');
  }

  function unequipSlot(slotKey) {
    const mm = getMmoState();
    if (slotKey === 'weapon') {
      if (hostApi) hostApi.showToast('Нельзя остаться без оружия — выбери другой клинок в сумке!', 'violet');
      return;
    }
    mm.equippedSlots[slotKey] = null;
    if (Audio.playClick) Audio.playClick();
    hostApi.scheduleSave();
    updateHud();
    renderSubModal();
  }

  function sellBagItem(uid) {
    const mm = getMmoState();
    const entry = getBagEntry(mm, uid);
    if (!entry) return;
    const isEquipped = Object.values(mm.equippedSlots).includes(uid);
    if (isEquipped) {
      if (hostApi) hostApi.showToast('Сначала сними этот предмет!', 'violet');
      return;
    }
    if (mm.bag.length <= 1) {
      if (hostApi) hostApi.showToast('Нельзя продать последний предмет!', 'violet');
      return;
    }
    const item = Data.getItemById(entry.itemId);
    const val = Math.max(25, Math.round(item.priceGold * 0.45 * (1 + (entry.enchant || 0) * 0.6)));
    mm.bag = mm.bag.filter(e => e.uid !== uid);
    mm.ownedItemIds = Array.from(new Set(mm.bag.map(e => e.itemId)));
    mm.gold += val;
    if (selectedBagUid === uid) selectedBagUid = null;
    if (Audio.playCoin) Audio.playCoin();
    hostApi.scheduleSave();
    updateHud();
    renderSubModal();
    if (hostApi) hostApi.showToast(`Продано: +${fmt(val)} серебра`, 'gold');
  }

  function enchantBagItem(uid) {
    const mm = getMmoState();
    const entry = getBagEntry(mm, uid);
    if (!entry) return;
    if (entry.enchant >= 4) {
      if (hostApi) hostApi.showToast('Предмет уже зачарован на максимум (.4)!', 'gold');
      return;
    }
    const nextEnch = Data.getEnchantDef(entry.enchant + 1);
    const haveMat = mm.mats[nextEnch.matKey] || 0;
    if (haveMat < nextEnch.matCost) {
      if (hostApi) hostApi.showToast(`Не хватает ресурса «${nextEnch.matName}»: нужно ${nextEnch.matCost} (есть ${haveMat})!`, 'violet');
      return;
    }
    if (mm.gold < nextEnch.silverCost) {
      if (hostApi) hostApi.showToast(`Нужно ${fmt(nextEnch.silverCost)} серебра!`, 'violet');
      return;
    }
    mm.mats[nextEnch.matKey] -= nextEnch.matCost;
    mm.gold -= nextEnch.silverCost;
    entry.enchant += 1;
    if (Audio.playHatch) Audio.playHatch(true);
    spawnParticles(player.x, 1.8, player.z, nextEnch.color, 28);
    hostApi.scheduleSave();
    updateHud();
    renderSubModal();
    const item = Data.getItemById(entry.itemId);
    if (hostApi) hostApi.showToast(`Успешно зачаровано: ${item.name}${nextEnch.tag} (+100 IP)!`, 'gold');
  }

  function autoEquipBestUnlocked() {
    const mm = getMmoState();
    const slots = ['weapon', 'helmet', 'armor', 'boots', 'shield', 'ring', 'amulet', 'relic'];
    let changed = 0;
    slots.forEach(sl => {
      let bestEntry = null;
      let bestIp = -1;
      mm.bag.forEach(entry => {
        const it = Data.getItemById(entry.itemId);
        if (!it || it.slot !== sl) return;
        if (!Data.canEquipItem(mm, it).ok) return;
        const bId = it.branchId || (it.slot === 'weapon' ? it.weaponTypeId : 'armor');
        const bLv = Data.getBranchState(mm, bId).lv;
        const ip = Data.getItemPower(it, entry.enchant, bLv);
        if (ip > bestIp) { bestIp = ip; bestEntry = entry; }
      });
      if (bestEntry && mm.equippedSlots[sl] !== bestEntry.uid) {
        mm.equippedSlots[sl] = bestEntry.uid;
        const it = Data.getItemById(bestEntry.itemId);
        if (sl === 'weapon' && it.weaponTypeId) mm.equippedWeaponTypeId = it.weaponTypeId;
        changed++;
      }
    });
    if (hostApi) {
      hostApi.scheduleSave();
      hostApi.showToast(changed > 0 ? 'Надето лучшее открытое снаряжение из сумки!' : 'Уже надето лучшее доступное снаряжение!', 'gold');
    }
    renderSubModal();
    updateHud();
  }

  /* ==================== 5-TAB ALBION MODAL ==================== */
  function openSubModal(tab) {
    subModalTab = tab || 'items';
    const bd = $('mmorpgSubBackdrop');
    if (bd) bd.classList.remove('hidden');
    renderSubModal();
  }

  function closeSubModal() {
    const bd = $('mmorpgSubBackdrop');
    if (bd) bd.classList.add('hidden');
  }

  function renderSubModal() {
    const body = $('mmorpgSubBody');
    const titleEl = $('mmorpgSubTitle');
    if (!body) return;
    const mm = getMmoState();
    const stats = computeStats();

    const titles = {
      items: 'Инвентарь Альбиона и Снаряжение',
      destiny: 'Доска Судьбы (Ветви мастерства)',
      market: 'Рынок T1–T8, Еда и Зелья',
      enchant: 'Кузня Зачарования (.1 – .4)',
      dungeons: 'Карта Альбиона и Данжи (T3–T8)',
      mounts: 'Стойло: 15 Верховых Маунтов'
    };
    if (titleEl) titleEl.textContent = titles[subModalTab] || 'Albion 3D';

    body.replaceChildren();

    const tabsRow = document.createElement('div');
    tabsRow.className = 'mmo-sub-tabs mmo-sub-tabs-6';
    [
      ['items', 'Инвентарь'],
      ['destiny', 'Доска Судьбы'],
      ['market', 'Рынок T1–T8'],
      ['enchant', 'Зачарование'],
      ['dungeons', 'Карта и Данжи'],
      ['mounts', 'Маунты']
    ].forEach(([key, lbl]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'boutique-tab' + (subModalTab === key ? ' active' : '');
      b.textContent = lbl;
      b.addEventListener('click', () => {
        if (Audio.playClick) Audio.playClick();
        subModalTab = key;
        renderSubModal();
      });
      tabsRow.appendChild(b);
    });
    body.appendChild(tabsRow);

    const summary = document.createElement('div');
    summary.className = 'mmo-stats-strip';
    summary.textContent = `Мощь (IP): ${stats.ip} • АТК: ${fmt(stats.atk)} • HP: ${fmt(stats.maxHp)} • ЗАЩ: ${fmt(stats.def)} • Серебро: ${fmt(mm.gold)} • Руны: ${mm.mats.runes} • Души: ${mm.mats.souls} • Рел.: ${mm.mats.relics} • Оск.: ${mm.mats.shards}`;
    body.appendChild(summary);

    if (subModalTab === 'items') renderItemsTab(body, mm, stats);
    else if (subModalTab === 'destiny') renderDestinyTab(body, mm, stats);
    else if (subModalTab === 'market') renderMarketTab(body, mm);
    else if (subModalTab === 'enchant') renderEnchantTab(body, mm);
    else if (subModalTab === 'dungeons') renderDungeonsAndMapTab(body, mm);
    else if (subModalTab === 'mounts') renderMountsTab(body, mm);
  }

  /* TAB 1: ALBION PAPERDOLL + BAG GRID + INSPECTOR + FOOD IN BAG */
  function renderItemsTab(body, mm, stats) {
    const layout = document.createElement('div');
    layout.className = 'mmo-albion-inv';

    // Left: Paperdoll
    const equipShell = document.createElement('div');
    equipShell.className = 'mmo-equip-shell';
    const leftCol = document.createElement('div');
    leftCol.className = 'mmo-doll-col';
    const rightCol = document.createElement('div');
    rightCol.className = 'mmo-doll-col';

    const makeSlotBox = (slotKey, label) => {
      const uid = mm.equippedSlots && mm.equippedSlots[slotKey];
      const entry = uid ? getBagEntry(mm, uid) : null;
      const item = entry ? Data.getItemById(entry.itemId) : null;
      const ench = entry ? Data.getEnchantDef(entry.enchant) : null;

      const box = document.createElement('button');
      box.type = 'button';
      box.className = 'mmo-doll-slot' + (bagFilter === slotKey ? ' active' : '');
      if (item) {
        box.style.borderColor = (ench && ench.lv > 0) ? ench.color : item.color;
        box.innerHTML = getMmoItemSvg(item) + `<i class="mmo-slot-tier" style="color:${item.color}">T${item.tier}${ench && ench.lv > 0 ? ench.tag : ''}</i>`;
      } else {
        box.innerHTML = Icons.get(slotKey) || '';
      }
      const cap = document.createElement('span');
      cap.textContent = label;
      box.appendChild(cap);
      box.addEventListener('click', () => {
        if (Audio.playClick) Audio.playClick();
        if (entry) selectedBagUid = entry.uid;
        bagFilter = bagFilter === slotKey ? 'all' : slotKey;
        renderSubModal();
      });
      return box;
    };

    [['helmet', 'Шлем'], ['armor', 'Броня'], ['boots', 'Сапоги'], ['shield', 'Щит']]
      .forEach(([k, l]) => leftCol.appendChild(makeSlotBox(k, l)));
    [['weapon', 'Оружие'], ['relic', 'Плащ'], ['ring', 'Кольцо'], ['amulet', 'Амулет']]
      .forEach(([k, l]) => rightCol.appendChild(makeSlotBox(k, l)));

    const centerDoll = document.createElement('div');
    centerDoll.className = 'mmo-doll-stage';
    centerDoll.innerHTML = `
      <div class="mmo-ip-pill">IP ${stats.ip}</div>
      ${getHeroPaperdollSvg(mm)}
      <div class="mmo-doll-sub">${stats.weaponType.name} (Ур.${stats.wepBranch.lv})</div>
      <div class="mmo-doll-food-row">
        <span class="svg-ic ic-xs">${Icons.get('food')}</span>
        <span>${stats.activeFood ? stats.activeFood.name + ' (' + Math.ceil(mm.activeFoodTimer) + 'с)' : 'Еда не активна'}</span>
      </div>`;

    const bestBtn = document.createElement('button');
    bestBtn.type = 'button';
    bestBtn.className = 'btn-game btn-gold mmo-auto-btn';
    bestBtn.textContent = 'Надеть лучшее';
    bestBtn.addEventListener('click', autoEquipBestUnlocked);
    centerDoll.appendChild(bestBtn);

    equipShell.appendChild(leftCol);
    equipShell.appendChild(centerDoll);
    equipShell.appendChild(rightCol);
    layout.appendChild(equipShell);

    // Right: Bag Grid & Inspector
    const bagPane = document.createElement('div');
    bagPane.className = 'mmo-bag-pane';

    const filters = document.createElement('div');
    filters.className = 'mmo-slot-filters';
    [
      ['all', `Рюкзак (${mm.bag.length})`],
      ['weapon', 'Оружие'],
      ['armor', 'Броня'],
      ['helmet', 'Шлемы'],
      ['boots', 'Сапоги'],
      ['shield', 'Щиты'],
      ['food', 'Еда и Ресурсы']
    ].forEach(([fk, fl]) => {
      const fb = document.createElement('button');
      fb.type = 'button';
      fb.className = 'filter-tab' + (bagFilter === fk ? ' active' : '');
      fb.textContent = fl;
      fb.addEventListener('click', () => {
        bagFilter = fk;
        renderSubModal();
      });
      filters.appendChild(fb);
    });
    bagPane.appendChild(filters);

    if (bagFilter === 'food') {
      const matBox = document.createElement('div');
      matBox.className = 'mmo-mats-strip';
      matBox.innerHTML = `
        <span>Руны (.1): <b>${mm.mats.runes}</b></span>
        <span>Души (.2): <b>${mm.mats.souls}</b></span>
        <span>Реликвии (.3): <b>${mm.mats.relics}</b></span>
        <span>Осколки (.4): <b>${mm.mats.shards}</b></span>`;
      bagPane.appendChild(matBox);

      const fGrid = document.createElement('div');
      fGrid.className = 'mmo-sub-grid';
      Data.FOODS_8.forEach(f => {
        const cnt = mm.foodBag[f.id] || 0;
        const c = document.createElement('div');
        c.className = 'mmo-item-card' + (mm.activeFoodId === f.id && mm.activeFoodTimer > 0 ? ' is-equipped' : '');
        c.style.setProperty('--rar-col', f.color);
        c.innerHTML = `
          <div class="mmo-item-top"><span class="mmo-rar-tag" style="color:${f.color}">T${f.tier} ЕДА</span><span class="mmo-lv-req">В сумке: ${cnt}</span></div>
          <div class="mmo-item-name">${f.name}</div>
          <div class="mmo-item-desc">${f.desc}</div>`;
        const eatBtn = document.createElement('button');
        eatBtn.type = 'button';
        eatBtn.className = 'btn-game ' + (cnt > 0 ? 'btn-green' : 'btn-gold');
        eatBtn.textContent = cnt > 0 ? 'Съесть' : `Купить (${fmt(f.priceSilver)} Сер.)`;
        eatBtn.addEventListener('click', () => {
          if (cnt > 0) {
            eatFood(f.id);
            renderSubModal();
          } else {
            if (mm.gold < f.priceSilver) {
              if (hostApi) hostApi.showToast(`Нужно ${fmt(f.priceSilver)} серебра!`, 'violet');
              return;
            }
            mm.gold -= f.priceSilver;
            mm.foodBag[f.id] = (mm.foodBag[f.id] || 0) + 1;
            if (Audio.playCoin) Audio.playCoin();
            hostApi.scheduleSave();
            updateHud();
            renderSubModal();
          }
        });
        c.appendChild(eatBtn);
        fGrid.appendChild(c);
      });
      bagPane.appendChild(fGrid);
    } else {
      const filteredBag = mm.bag.filter(e => {
        const it = Data.getItemById(e.itemId);
        if (!it) return false;
        return bagFilter === 'all' || it.slot === bagFilter;
      });

      if (!selectedBagUid && filteredBag.length > 0) selectedBagUid = filteredBag[0].uid;

      const bagGrid = document.createElement('div');
      bagGrid.className = 'mmo-bag-grid';
      filteredBag.forEach(entry => {
        const item = Data.getItemById(entry.itemId);
        const ench = Data.getEnchantDef(entry.enchant);
        const isEq = mm.equippedSlots[item.slot] === entry.uid;
        const canEq = Data.canEquipItem(mm, item);
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'mmo-bag-slot' + (isEq ? ' is-equipped' : '') + (selectedBagUid === entry.uid ? ' is-selected' : '') + (!canEq.ok ? ' is-locked' : '');
        tile.style.setProperty('--rar-col', ench.lv > 0 ? ench.color : item.color);
        tile.innerHTML = `
          ${getMmoItemSvg(item)}
          <span class="mmo-tier-badge" style="background:${Data.getTierDef(item.tier).bg};color:${item.color}">T${item.tier}${ench.lv > 0 ? ench.tag : ''}</span>
          ${isEq ? '<span class="mmo-eq-dot">НАД</span>' : ''}
          ${!canEq.ok ? '<span class="mmo-lock-dot">ЗАМ</span>' : ''}`;
        tile.addEventListener('click', () => {
          if (Audio.playClick) Audio.playClick();
          selectedBagUid = entry.uid;
          renderSubModal();
        });
        bagGrid.appendChild(tile);
      });
      bagPane.appendChild(bagGrid);

      // Selected Item Inspector Card
      const selEntry = getBagEntry(mm, selectedBagUid) || filteredBag[0] || null;
      if (selEntry) {
        const item = Data.getItemById(selEntry.itemId);
        const ench = Data.getEnchantDef(selEntry.enchant);
        const bId = item.branchId || (item.slot === 'weapon' ? item.weaponTypeId : 'armor');
        const bSt = Data.getBranchState(mm, bId);
        const itemIp = Data.getItemPower(item, selEntry.enchant, bSt.lv);
        const check = Data.canEquipItem(mm, item);
        const isEq = mm.equippedSlots[item.slot] === selEntry.uid;
        const sellVal = Math.max(25, Math.round(item.priceGold * 0.45 * (1 + selEntry.enchant * 0.6)));

        const insp = document.createElement('div');
        insp.className = 'mmo-inspector-card';
        insp.style.borderColor = ench.lv > 0 ? ench.color : item.color;
        insp.innerHTML = `
          <div class="mmo-insp-head">
            <div class="mmo-item-svg">${getMmoItemSvg(item)}</div>
            <div>
              <strong style="color:${item.color}">${item.name}${ench.lv > 0 ? ' ' + ench.tag : ''}</strong>
              <div class="mmo-insp-ip">IP ${itemIp} • ${ench.name} • ${check.ok ? 'Доступно к надеванию' : check.reason}</div>
            </div>
          </div>
          <div class="mmo-item-stats">+${fmt(Math.round(item.atkBonus * (1 + selEntry.enchant * 0.22)))} АТК • +${fmt(Math.round(item.hpBonus * (1 + selEntry.enchant * 0.22)))} HP • +${fmt(Math.round(item.defBonus * (1 + selEntry.enchant * 0.22)))} ЗАЩ</div>
          <div class="mmo-item-desc">${item.desc}</div>`;

        const btnRow = document.createElement('div');
        btnRow.className = 'mmo-insp-actions';

        const eqBtn = document.createElement('button');
        eqBtn.type = 'button';
        eqBtn.className = 'btn-game ' + (isEq ? 'btn-blue' : check.ok ? 'btn-green' : 'btn-gold');
        if (isEq) {
          eqBtn.textContent = item.slot === 'weapon' ? 'В руках' : 'Снять';
          eqBtn.disabled = item.slot === 'weapon';
          eqBtn.addEventListener('click', () => unequipSlot(item.slot));
        } else {
          eqBtn.textContent = check.ok ? 'Надеть' : `Закрыто (Ур.${Data.getTierDef(item.tier).reqBranchLv})`;
          eqBtn.addEventListener('click', () => equipBagItem(selEntry.uid));
        }

        const enchBtn = document.createElement('button');
        enchBtn.type = 'button';
        enchBtn.className = 'btn-game btn-purple';
        enchBtn.textContent = selEntry.enchant < 4 ? `Зачаровать (.${selEntry.enchant + 1})` : 'Макс. чары (.4)';
        enchBtn.addEventListener('click', () => {
          subModalTab = 'enchant';
          renderSubModal();
        });

        const sellBtn = document.createElement('button');
        sellBtn.type = 'button';
        sellBtn.className = 'btn-game btn-red';
        sellBtn.textContent = `Продать (${fmt(sellVal)})`;
        sellBtn.disabled = isEq;
        sellBtn.addEventListener('click', () => sellBagItem(selEntry.uid));

        btnRow.appendChild(eqBtn);
        btnRow.appendChild(enchBtn);
        btnRow.appendChild(sellBtn);
        insp.appendChild(btnRow);
        bagPane.appendChild(insp);
      }
    }

    layout.appendChild(bagPane);
    body.appendChild(layout);
  }

  /* TAB 2: DESTINY BOARD (NO LEVEL — BRANCH MASTERY FOR EACH WEAPON, ARMOR & REAVER) */
  function renderDestinyTab(body, mm, stats) {
    const note = document.createElement('div');
    note.className = 'mmo-destiny-note';
    note.textContent = 'В Альбионе нет общего уровня: сражайся нужным оружием, чтобы качать его ветвь и открывать Тиры T1–T8. Нельзя надеть меч или топор, пока не откроешь его ветвь и не купишь/выбьешь сам предмет!';
    body.appendChild(note);

    const grid = document.createElement('div');
    grid.className = 'mmo-sub-grid';

    const branches = [
      { id: 'armor', name: 'Броня, Шлемы, Сапоги и Щиты', category: 'Экипировка', color: '#38BDF8', desc: 'Открывает ношение брони и щитов T1–T8. Качается автоматически в любом бою.', isWeapon: false },
      { id: 'reaver', name: 'Знаток данжей и Маунтов', category: 'Боец (Reaver)', color: '#FACC15', desc: 'Открывает элитные Данжи (T3–T8) и продвинутых маунтов Альбиона.', isWeapon: false },
      ...Data.WEAPONS_23.map(w => ({
        id: w.id,
        name: w.name,
        category: w.category,
        color: w.color,
        desc: `Умения: [Q] ${w.qName} • [W] ${w.wName} • [E] ${w.eName}`,
        isWeapon: true
      }))
    ];

    branches.forEach(br => {
      const bSt = Data.getBranchState(mm, br.id);
      const req = Data.branchXpForLevel(bSt.lv);
      const pct = bSt.lv >= Data.MAX_BRANCH_LEVEL ? 100 : Math.min(100, Math.round((bSt.fame / Math.max(1, req)) * 100));
      const unlockedTier = Data.getUnlockedTierForBranch(bSt.lv);
      const isCurrentWep = br.isWeapon && mm.equippedWeaponTypeId === br.id;
      const ownedEntries = br.isWeapon ? mm.bag.filter(e => {
        const it = Data.getItemById(e.itemId);
        return it && it.slot === 'weapon' && it.weaponTypeId === br.id;
      }) : [];

      const card = document.createElement('div');
      card.className = 'mmo-item-card' + (isCurrentWep ? ' is-equipped' : '');
      card.style.setProperty('--rar-col', br.color);

      const pips = Data.TIERS_8.map(t => `<span class="mmo-tier-pip${bSt.lv >= t.reqBranchLv ? ' on' : ''}" style="${bSt.lv >= t.reqBranchLv ? 'background:' + t.color + ';color:#0F172A' : ''}">T${t.tier}</span>`).join('');

      card.innerHTML = `
        <div class="mmo-item-top">
          <span class="mmo-rar-tag" style="color:${br.color}">${br.category}</span>
          <span class="mmo-lv-req">Ветвь Ур.${bSt.lv} (до T${unlockedTier})</span>
        </div>
        <div class="mmo-item-name">${br.name}</div>
        <div class="mmo-fame-track"><div class="mmo-fame-fill" style="width:${pct}%"></div></div>
        <div class="mmo-item-stats">Слава: ${fmt(bSt.fame)} / ${fmt(req)} (${pct}%)</div>
        <div class="mmo-tier-pips">${pips}</div>
        <div class="mmo-item-desc">${br.desc}</div>`;

      if (br.isWeapon) {
        const btn = document.createElement('button');
        btn.type = 'button';
        const unlockedOwned = ownedEntries.filter(e => Data.canEquipItem(mm, Data.getItemById(e.itemId)).ok);
        if (isCurrentWep) {
          btn.className = 'btn-game btn-green';
          btn.textContent = 'Активная ветвь (в руках)';
          btn.disabled = true;
        } else if (unlockedOwned.length > 0) {
          btn.className = 'btn-game btn-blue';
          btn.textContent = `Взять из рюкзака (${unlockedOwned.length} шт.)`;
          btn.addEventListener('click', () => equipBagItem(unlockedOwned[0].uid));
        } else {
          btn.className = 'btn-game btn-gold';
          btn.textContent = 'Купить на Рынке';
          btn.addEventListener('click', () => {
            marketFilter = 'weapon';
            subModalTab = 'market';
            renderSubModal();
          });
        }
        card.appendChild(btn);
      }
      grid.appendChild(card);
    });

    body.appendChild(grid);
  }

  /* TAB 3: ALBION MARKET (T1–T8 WEAPONS, ARMOR, FOOD, RUNES & POTIONS) */
  function renderMarketTab(body, mm) {
    const fRow = document.createElement('div');
    fRow.className = 'mmo-slot-filters';
    [
      ['weapon', 'Оружие T1–T8'],
      ['armor', 'Броня и Аксесс. T1–T8'],
      ['food', 'Еда T1–T8'],
      ['supplies', 'Зелья и Руны']
    ].forEach(([k, l]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'filter-tab' + (marketFilter === k ? ' active' : '');
      b.textContent = l;
      b.addEventListener('click', () => { marketFilter = k; renderSubModal(); });
      fRow.appendChild(b);
    });
    body.appendChild(fRow);

    const grid = document.createElement('div');
    grid.className = 'mmo-sub-grid';

    if (marketFilter === 'food') {
      Data.FOODS_8.forEach(f => {
        const have = mm.foodBag[f.id] || 0;
        const card = document.createElement('div');
        card.className = 'mmo-item-card';
        card.style.setProperty('--rar-col', f.color);
        card.innerHTML = `
          <div class="mmo-item-top"><span class="mmo-rar-tag" style="color:${f.color}">T${f.tier} ЕДА</span><span class="mmo-lv-req">Есть: ${have}</span></div>
          <div class="mmo-item-name">${f.name}</div>
          <div class="mmo-item-desc">${f.desc}</div>`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-game btn-gold';
        btn.textContent = `Купить (${fmt(f.priceSilver)} Сер.)`;
        btn.addEventListener('click', () => {
          if (mm.gold < f.priceSilver) {
            if (hostApi) hostApi.showToast(`Нужно ${fmt(f.priceSilver)} серебра!`, 'violet');
            return;
          }
          mm.gold -= f.priceSilver;
          mm.foodBag[f.id] = (mm.foodBag[f.id] || 0) + 1;
          if (Audio.playCoin) Audio.playCoin();
          hostApi.scheduleSave();
          updateHud();
          renderSubModal();
          if (hostApi) hostApi.showToast(`Куплено блюдо: ${f.name}`, 'gold');
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
    } else if (marketFilter === 'supplies') {
      const packs = [
        { name: 'Зелье здоровья x5', desc: 'Мгновенно восстанавливает 60% HP в бою.', price: 240, col: '#EF4444', fn: () => { mm.potions = Math.min(99, mm.potions + 5); } },
        { name: 'Зелье энергии (MP) x5', desc: 'Восстанавливает 72% маны для Q/W/E умений.', price: 200, col: '#38BDF8', fn: () => { mm.manaPotions = Math.min(99, mm.manaPotions + 5); } },
        { name: 'Набор Рун x12 (.1)', desc: 'Ресурс для зачарования снаряжения в .1 (+100 IP).', price: 600, col: '#4ADE80', fn: () => { mm.mats.runes += 12; } },
        { name: 'Набор Душ x12 (.2)', desc: 'Ресурс для зачарования снаряжения в .2 (+200 IP).', price: 2400, col: '#38BDF8', fn: () => { mm.mats.souls += 12; } },
        { name: 'Набор Реликвий x12 (.3)', desc: 'Ресурс для редких чар .3 (+300 IP).', price: 7800, col: '#C084FC', fn: () => { mm.mats.relics += 12; } },
        { name: 'Авалонские осколки x10 (.4)', desc: 'Редчайший ресурс для призматических чар .4 (+400 IP)!', price: 24000, col: '#FDE047', fn: () => { mm.mats.shards += 10; } }
      ];
      packs.forEach(pk => {
        const card = document.createElement('div');
        card.className = 'mmo-item-card';
        card.style.setProperty('--rar-col', pk.col);
        card.innerHTML = `
          <div class="mmo-item-top"><span class="mmo-rar-tag" style="color:${pk.col}">РАСХОДНИКИ</span></div>
          <div class="mmo-item-name">${pk.name}</div>
          <div class="mmo-item-desc">${pk.desc}</div>`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-game btn-gold';
        btn.textContent = `Купить (${fmt(pk.price)} Сер.)`;
        btn.addEventListener('click', () => {
          if (mm.gold < pk.price) {
            if (hostApi) hostApi.showToast(`Нужно ${fmt(pk.price)} серебра!`, 'violet');
            return;
          }
          mm.gold -= pk.price;
          pk.fn();
          if (Audio.playCoin) Audio.playCoin();
          hostApi.scheduleSave();
          updateHud();
          renderSubModal();
          if (hostApi) hostApi.showToast(`Куплено: ${pk.name}`, 'gold');
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
    } else {
      const items = Data.ITEMS_580.filter(it => marketFilter === 'weapon' ? it.slot === 'weapon' : it.slot !== 'weapon');
      items.forEach(it => {
        const check = Data.canEquipItem(mm, it);
        const ownedCount = mm.bag.filter(e => e.itemId === it.id).length;
        const card = document.createElement('div');
        card.className = 'mmo-item-card' + (ownedCount > 0 ? ' is-owned' : '');
        card.style.setProperty('--rar-col', it.color);
        card.innerHTML = `
          <div class="mmo-item-top">
            <span class="mmo-rar-tag" style="color:${it.color}">T${it.tier} • IP ${it.baseIp}</span>
            <span class="mmo-lv-req">${check.ok ? (ownedCount > 0 ? `В сумке: ${ownedCount}` : 'Открыто') : 'Закрыто'}</span>
          </div>
          <div class="mmo-item-art-row">
            <div class="mmo-item-svg">${getMmoItemSvg(it)}</div>
            <div class="mmo-item-name">${it.name}</div>
          </div>
          <div class="mmo-item-stats">+${fmt(it.atkBonus)} АТК • +${fmt(it.hpBonus)} HP • +${fmt(it.defBonus)} ЗАЩ</div>
          <div class="mmo-item-desc">${check.ok ? it.desc : check.reason}</div>`;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-game ' + (check.ok ? 'btn-gold' : 'btn-blue');
        btn.textContent = `Купить (${fmt(it.priceGold)} Сер.)`;
        btn.addEventListener('click', () => {
          if (mm.gold < it.priceGold) {
            if (hostApi) hostApi.showToast(`Не хватает серебра (нужно ${fmt(it.priceGold)})!`, 'violet');
            return;
          }
          mm.gold -= it.priceGold;
          const uid = addBagItem(mm, it.id, 0);
          selectedBagUid = uid;
          if (check.ok) {
            mm.equippedSlots[it.slot] = uid;
            if (it.slot === 'weapon' && it.weaponTypeId) mm.equippedWeaponTypeId = it.weaponTypeId;
          }
          if (Audio.playCoin) Audio.playCoin();
          hostApi.scheduleSave();
          updateHud();
          renderSubModal();
          if (hostApi) hostApi.showToast(check.ok ? `Куплено и надето: ${it.name}` : `Куплено в рюкзак: ${it.name} (${check.reason})`, 'gold');
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
    }

    body.appendChild(grid);
  }

  /* TAB 4: ALBION ENCHANTING FORGE (.0 -> .1 -> .2 -> .3 -> .4) */
  function renderEnchantTab(body, mm) {
    const info = document.createElement('div');
    info.className = 'mmo-destiny-note';
    info.textContent = 'Кузня Зачарования Альбиона: улучшай оружие и броню рунами (.1), душами (.2), реликвиями (.3) и осколками (.4). Каждый уровень чар добавляет +100 IP и свечение оружия!';
    body.appendChild(info);

    const grid = document.createElement('div');
    grid.className = 'mmo-sub-grid';

    mm.bag.forEach(entry => {
      const item = Data.getItemById(entry.itemId);
      const curEnch = Data.getEnchantDef(entry.enchant);
      const nextEnch = entry.enchant < 4 ? Data.getEnchantDef(entry.enchant + 1) : null;
      const bId = item.branchId || (item.slot === 'weapon' ? item.weaponTypeId : 'armor');
      const bSt = Data.getBranchState(mm, bId);
      const curIp = Data.getItemPower(item, entry.enchant, bSt.lv);
      const isEq = mm.equippedSlots[item.slot] === entry.uid;

      const card = document.createElement('div');
      card.className = 'mmo-item-card' + (isEq ? ' is-equipped' : '');
      card.style.setProperty('--rar-col', curEnch.lv > 0 ? curEnch.color : item.color);

      const dots = [1, 2, 3, 4].map(n => {
        const ed = Data.getEnchantDef(n);
        return `<span class="mmo-ench-dot${entry.enchant >= n ? ' on' : ''}" style="${entry.enchant >= n ? 'background:' + ed.color : ''}">.${n}</span>`;
      }).join('');

      card.innerHTML = `
        <div class="mmo-item-top">
          <span class="mmo-rar-tag" style="color:${curEnch.color}">${curEnch.name} (${curEnch.tag})</span>
          <span class="mmo-lv-req">IP ${curIp}</span>
        </div>
        <div class="mmo-item-art-row">
          <div class="mmo-item-svg">${getMmoItemSvg(item)}</div>
          <div class="mmo-item-name">${item.name}${curEnch.lv > 0 ? ' ' + curEnch.tag : ''}</div>
        </div>
        <div class="mmo-ench-dots">${dots}</div>
        <div class="mmo-item-desc">${nextEnch ? `След. уровень ${nextEnch.tag} (+100 IP): ${nextEnch.matCost} ${nextEnch.matName} + ${fmt(nextEnch.silverCost)} Сер.` : 'Максимальное призматическое зачарование .4!'}</div>`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-game ' + (nextEnch ? 'btn-purple' : 'btn-green');
      btn.disabled = !nextEnch;
      btn.textContent = nextEnch ? `Зачаровать до ${nextEnch.tag}` : 'Максимум (.4)';
      btn.addEventListener('click', () => enchantBagItem(entry.uid));
      card.appendChild(btn);
      grid.appendChild(card);
    });

    body.appendChild(grid);
  }

  /* TAB 5: ALBION WORLD MAP (CITIES / PVE MOBS-ONLY / PVP ZONES) + 6 DUNGEONS */
  function renderDungeonsAndMapTab(body, mm) {
    const mapWrap = document.createElement('div');
    mapWrap.className = 'mmo-world-map-wrap';
    const cv = document.createElement('canvas');
    cv.width = 480;
    cv.height = 310;
    cv.className = 'mmo-world-map-canvas';
    mapWrap.appendChild(cv);

    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const cx = w / 2, cy = h / 2;
    const sc = Math.min(w, h) / (W3D.WORLD_RADIUS * 2.15);

    const seaGrad = ctx.createLinearGradient(0, 0, 0, h);
    seaGrad.addColorStop(0, '#0369A1');
    seaGrad.addColorStop(1, '#0C4A6E');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.arc(cx, cy, (W3D.WORLD_RADIUS + 12) * sc, 0, Math.PI * 2);
    ctx.fillStyle = '#F59E0B';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, W3D.WORLD_RADIUS * sc, 0, Math.PI * 2);
    ctx.fillStyle = '#1E6B3E';
    ctx.fill();

    // Roads
    Data.ZONES_MMO.forEach(z => {
      if (z.id <= 1) return;
      ctx.strokeStyle = z.zoneType.startsWith('pvp') ? '#475569' : '#CBD5E1';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + z.cx * sc, cy + z.cz * sc);
      ctx.stroke();
    });

    // Zones (City / PvE / PvP Red / PvP Black)
    Data.ZONES_MMO.forEach(z => {
      const zx = cx + z.cx * sc;
      const zy = cy + z.cz * sc;
      const pinCol = z.zoneType === 'city' ? '#38BDF8' : z.zoneType === 'pve' ? '#4ADE80' : z.zoneType === 'pvp_red' ? '#EF4444' : '#C084FC';
      ctx.beginPath();
      ctx.arc(zx, zy, z.r * sc * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = z.col + '52';
      ctx.fill();
      ctx.strokeStyle = pinCol;
      ctx.lineWidth = 2;
      ctx.stroke();

      const tag = z.townName || z.name;
      ctx.font = 'bold 9.5px Rubik, sans-serif';
      const tw = Math.min(118, Math.max(54, ctx.measureText(tag).width + 12));
      ctx.fillStyle = 'rgba(10, 17, 40, 0.90)';
      ctx.fillRect(zx - tw / 2, zy - 9, tw, 18);
      ctx.strokeStyle = pinCol;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(zx - tw / 2, zy - 9, tw, 18);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(tag, zx, zy + 3);
    });

    // Dungeon portals
    dungeonPortals.forEach(p => {
      const px = cx + p.x * sc;
      const py = cy + p.z * sc;
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Hero Dot
    ctx.beginPath();
    ctx.arc(cx + player.x * sc, cy + player.z * sc, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Legend
    ctx.fillStyle = 'rgba(10, 17, 40, 0.92)';
    ctx.fillRect(8, h - 72, 148, 64);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.strokeRect(8, h - 72, 148, 64);
    [
      ['#38BDF8', 'Город (0 мобов)', h - 57],
      ['#4ADE80', 'ПвЕ (Только мобы)', h - 43],
      ['#EF4444', 'Красная ПвП Зона', h - 29],
      ['#C084FC', 'Чёрная ПвП Зона', h - 15]
    ].forEach(([col, lbl, ly]) => {
      ctx.beginPath(); ctx.arc(19, ly - 3, 4, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
      ctx.fillStyle = '#F8FAFC'; ctx.font = 'bold 10px Rubik, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(lbl, 29, ly);
    });

    cv.style.cursor = 'pointer';
    cv.addEventListener('click', e => {
      const rect = cv.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * w;
      const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * h;
      let nearest = null, bestD = Infinity;
      Data.ZONES_MMO.forEach(z => {
        const d = Math.hypot(px - (cx + z.cx * sc), py - (cy + z.cz * sc));
        if (d < Math.max(26, z.r * sc * 0.85) && d < bestD) { bestD = d; nearest = z; }
      });
      if (nearest) {
        if (Audio.playClick) Audio.playClick();
        teleportToZone(nearest.id);
        closeSubModal();
      }
    });
    body.appendChild(mapWrap);

    // 6 Albion Dungeons Section
    const dgHead = document.createElement('h3');
    dgHead.className = 'mmo-section-title';
    dgHead.textContent = 'Данжи Альбиона (T3–T8) — Соло, Элитные и Рейд';
    body.appendChild(dgHead);

    const dgGrid = document.createElement('div');
    dgGrid.className = 'mmo-sub-grid';
    const reaverLv = Data.getBranchState(mm, 'reaver').lv;
    Data.DUNGEONS_6.forEach(dg => {
      const unlocked = reaverLv >= dg.reqReaver;
      const card = document.createElement('div');
      card.className = 'mmo-item-card' + (unlocked ? ' is-owned' : '');
      card.style.setProperty('--rar-col', dg.color);
      card.innerHTML = `
        <div class="mmo-item-top">
          <span class="mmo-rar-tag" style="color:${dg.color}">ДАНЖ T${dg.tier} • ${dg.waves} волн + Босс</span>
          <span class="mmo-lv-req">Рек. IP ${dg.recIp}</span>
        </div>
        <div class="mmo-item-name">${dg.name}</div>
        <div class="mmo-item-stats">Награда: +${fmt(dg.fameReward)} Славы • +${fmt(dg.silverReward)} Сер. • Руны/Души</div>
        <div class="mmo-item-desc">${dg.desc}</div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-game ' + (unlocked ? 'btn-green' : 'btn-blue');
      btn.textContent = unlocked ? 'Войти в Данж' : `Нужен Reaver Ур.${dg.reqReaver} (сейчас ${reaverLv})`;
      btn.addEventListener('click', () => enterDungeon(dg.id));
      card.appendChild(btn);
      dgGrid.appendChild(card);
    });
    body.appendChild(dgGrid);

    // Zones Teleport List
    const znHead = document.createElement('h3');
    znHead.className = 'mmo-section-title';
    znHead.textContent = 'Регионы Королевского Континента и Запределья';
    body.appendChild(znHead);

    const list = document.createElement('div');
    list.className = 'mmo-zones-list';
    Data.ZONES_MMO.forEach(z => {
      const row = document.createElement('div');
      row.className = 'mmo-zone-row' + (mm.zoneId === z.id ? ' active' : '');
      const zTag = z.zoneType === 'city' ? 'ГОРОД • БЕЗ МОБОВ'
        : z.zoneType === 'pve' ? `ПвЕ • ТОЛЬКО МОБЫ T${z.tier}`
          : z.zoneType === 'pvp_red' ? `КРАСНАЯ ПвП T${z.tier} (x${z.lootMul})`
            : `ЧЁРНАЯ ПвП T${z.tier} (x${z.lootMul})`;

      row.innerHTML = `
        <div class="mmo-zone-info">
          <strong>${z.name}</strong>
          <small>${zTag} • ${z.zoneType === 'city' ? 'Кузня, Рынок, Стойло, Портал Данжа' : `Моб: ${z.mobName} • Босс: ${z.bossName}`}</small>
        </div>`;

      const tpBtn = document.createElement('button');
      tpBtn.type = 'button';
      tpBtn.className = 'btn-game ' + (z.zoneType.startsWith('pvp') ? 'btn-red' : z.zoneType === 'pve' ? 'btn-green' : 'btn-blue');
      tpBtn.textContent = 'Телепорт';
      tpBtn.addEventListener('click', () => {
        if (Audio.playClick) Audio.playClick();
        teleportToZone(z.id);
        closeSubModal();
      });
      row.appendChild(tpBtn);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  /* TAB 6: 15 ALBION MOUNTS */
  function renderMountsTab(body, mm) {
    const grid = document.createElement('div');
    grid.className = 'mmo-sub-grid';
    const reaverLv = Data.getBranchState(mm, 'reaver').lv;

    Data.MOUNTS_15.forEach((m, idx) => {
      const owned = mm.ownedMounts.includes(m.id);
      const equipped = mm.equippedMountId === m.id;
      const unlocked = reaverLv >= (m.reqReaver || 1);
      const card = document.createElement('div');
      card.className = 'mmo-item-card' + (equipped ? ' is-equipped' : owned ? ' is-owned' : '');
      card.style.setProperty('--rar-col', m.accent);

      card.innerHTML = `
        <div class="mmo-item-top">
          <span class="mmo-rar-tag" style="color:${m.accent}">T${m.tier} Маунт #${idx + 1}</span>
          <span class="mmo-lv-req">Reaver ${m.reqReaver}+</span>
        </div>
        <div class="mmo-weapon-stage">${getMountSvg(m)}</div>
        <div class="mmo-item-name">${m.name}</div>
        <div class="mmo-item-stats">Скорость: x${m.speedMul.toFixed(2)}</div>
        <div class="mmo-item-desc">${m.desc}</div>`;

      if (owned) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-game ' + (equipped ? 'btn-green' : 'btn-blue');
        btn.textContent = equipped ? 'Активный маунт' : 'Выбрать маунта';
        btn.disabled = equipped;
        btn.addEventListener('click', () => {
          mm.equippedMountId = m.id;
          mm.mountActive = true;
          if (Audio.playClick) Audio.playClick();
          hostApi.scheduleSave();
          updateHud();
          renderSubModal();
        });
        card.appendChild(btn);
      } else {
        const row = document.createElement('div');
        row.className = 'mmo-mount-buy-row';

        const buyGold = document.createElement('button');
        buyGold.type = 'button';
        buyGold.className = 'btn-game btn-gold';
        buyGold.textContent = unlocked ? `${fmt(m.costGold)} Сер.` : `Ур.${m.reqReaver}`;
        buyGold.addEventListener('click', () => {
          if (!unlocked) {
            if (hostApi) hostApi.showToast(`Нужна ветвь «Знаток данжей» Ур.${m.reqReaver}!`, 'violet');
            return;
          }
          if (mm.gold < m.costGold) {
            if (hostApi) hostApi.showToast(`Нужно ${fmt(m.costGold)} серебра!`, 'violet');
            return;
          }
          mm.gold -= m.costGold;
          mm.ownedMounts.push(m.id);
          mm.equippedMountId = m.id;
          mm.mountActive = true;
          if (Audio.playHatch) Audio.playHatch(true);
          hostApi.scheduleSave();
          updateHud();
          renderSubModal();
        });

        const buyAis = document.createElement('button');
        buyAis.type = 'button';
        buyAis.className = 'btn-game btn-purple';
        buyAis.textContent = `${m.costAisiki} Айс.`;
        buyAis.addEventListener('click', () => {
          if (!hostApi.spendAisiki(m.costAisiki)) {
            if (hostApi) hostApi.showToast(`Нужно ${m.costAisiki} Айсиков!`, 'violet');
            return;
          }
          mm.ownedMounts.push(m.id);
          mm.equippedMountId = m.id;
          mm.mountActive = true;
          if (Audio.playHatch) Audio.playHatch(true);
          hostApi.scheduleSave();
          updateHud();
          renderSubModal();
        });

        row.appendChild(buyGold);
        row.appendChild(buyAis);
        card.appendChild(row);
      }
      grid.appendChild(card);
    });
    body.appendChild(grid);
  }

  /* ==================== LIVE MINIMAP ==================== */
  function drawMinimap() {
    const cv = $('mmoMinimapCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const cx = w * 0.5, cy = h * 0.5;

    if (activeDungeon) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, w, h);
      const sc = 1.15;
      ctx.strokeStyle = activeDungeon.def.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(cx + (-30 - player.x) * sc, cy + (-38 - player.z) * sc, 60 * sc, 76 * sc);

      activeDungeon.mobs.forEach(m => {
        if (m.hp <= 0 || m.respawnTimer > 0) return;
        ctx.beginPath();
        ctx.arc(cx + (m.x - player.x) * sc, cy + (m.z - player.z) * sc, m.isBoss ? 3.8 : 2.3, 0, Math.PI * 2);
        ctx.fillStyle = m.isBoss ? '#FACC15' : '#FB7185';
        ctx.fill();
      });
      if (activeDungeon.chestSpawned && !activeDungeon.chestOpened) {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(cx + (activeDungeon.chestX - player.x) * sc - 3, cy + (activeDungeon.chestZ - player.z) * sc - 3, 6, 6);
      }
    } else {
      const sc = (w / 155) * minimapZoom;
      ctx.fillStyle = '#075985';
      ctx.fillRect(0, 0, w, h);

      ctx.beginPath();
      ctx.arc(cx - player.x * sc, cy - player.z * sc, W3D.WORLD_RADIUS * sc, 0, Math.PI * 2);
      ctx.fillStyle = '#1E6B3E';
      ctx.fill();

      Data.ZONES_MMO.forEach(z => {
        const zx = cx + (z.cx - player.x) * sc;
        const zy = cy + (z.cz - player.z) * sc;
        if (z.id > 1) {
          ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
          ctx.lineWidth = Math.max(1, 2.2 * sc);
          ctx.beginPath();
          ctx.moveTo(cx - player.x * sc, cy - player.z * sc);
          ctx.lineTo(zx, zy);
          ctx.stroke();
        }
        const pinCol = z.zoneType === 'city' ? '#38BDF8' : z.zoneType === 'pve' ? '#4ADE80' : z.zoneType === 'pvp_red' ? '#EF4444' : '#C084FC';
        ctx.beginPath();
        ctx.arc(zx, zy, Math.max(4, z.r * sc * 0.45), 0, Math.PI * 2);
        ctx.fillStyle = z.col + '55';
        ctx.fill();
        ctx.strokeStyle = pinCol;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });

      dungeonPortals.forEach(p => {
        const px = cx + (p.x - player.x) * sc;
        const py = cy + (p.z - player.z) * sc;
        if (px < 0 || px > w || py < 0 || py > h) return;
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(px - 2, py - 2, 4, 4);
      });

      for (let i = 0; i < mobs.length; i++) {
        const m = mobs[i];
        if (m.respawnTimer > 0 || m.hp <= 0) continue;
        const mx = cx + (m.x - player.x) * sc;
        const my = cy + (m.z - player.z) * sc;
        if (mx < 0 || mx > w || my < 0 || my > h) continue;
        ctx.beginPath();
        ctx.arc(mx, my, m.isBoss ? 3.2 : 1.9, 0, Math.PI * 2);
        ctx.fillStyle = m.isBoss ? '#FACC15' : m.isOutlaw ? '#EF4444' : '#FB7185';
        ctx.fill();
      }
    }

    // Player arrow
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-player.yaw + Math.PI);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(4, 4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /* ==================== HUD & INPUTS ==================== */
  function updateHud() {
    if (!hostApi) return;
    const st = hostApi.getState();
    const mm = getMmoState();
    const stats = computeStats();
    player.maxHp = stats.maxHp;
    player.maxMp = stats.maxMp;
    if (player.hp > player.maxHp) player.hp = player.maxHp;
    if (player.mp > player.maxMp) player.mp = player.maxMp;

    const reqFame = Data.branchXpForLevel(stats.wepBranch.lv);
    const zone = detectCurrentZone();
    if (!activeDungeon) mm.zoneId = zone.id;

    if ($('mmoHeroName')) $('mmoHeroName').textContent = (st && st.nickname) ? st.nickname : 'Герой';
    if ($('mmoHeroIp')) $('mmoHeroIp').textContent = `IP ${stats.ip}`;
    if ($('mmoBranchLabel')) $('mmoBranchLabel').textContent = `${stats.weaponType.name} • Ур.${stats.wepBranch.lv}`;

    const zp = $('mmoZoneName');
    if (zp) {
      zp.className = 'mmo-zone-pill';
      if (activeDungeon) {
        zp.textContent = `ДАНЖ T${activeDungeon.def.tier}: ${activeDungeon.def.name}`;
        zp.classList.add('is-pvp');
      } else if (zone.zoneType === 'city') {
        zp.textContent = `${zone.name} • ГОРОД`;
        zp.classList.add('is-city');
      } else if (zone.zoneType === 'pve') {
        zp.textContent = `${zone.name} • ТОЛЬКО МОБЫ`;
        zp.classList.add('is-pve');
      } else {
        zp.textContent = `${zone.name} • ПвП (x${zone.lootMul})`;
        zp.classList.add('is-pvp');
      }
    }

    if ($('mmoHpText')) $('mmoHpText').textContent = `HP ${fmt(player.hp)} / ${fmt(player.maxHp)}`;
    if ($('mmoHpFill')) $('mmoHpFill').style.width = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100)) + '%';
    if ($('mmoMpText')) $('mmoMpText').textContent = `MP ${fmt(player.mp)} / ${fmt(player.maxMp)}`;
    if ($('mmoMpFill')) $('mmoMpFill').style.width = Math.max(0, Math.min(100, (player.mp / Math.max(1, player.maxMp)) * 100)) + '%';
    if ($('mmoXpFill')) {
      const pct = stats.wepBranch.lv >= Data.MAX_BRANCH_LEVEL ? 100 : Math.min(100, (stats.wepBranch.fame / Math.max(1, reqFame)) * 100);
      $('mmoXpFill').style.width = pct + '%';
    }

    if ($('mmoGoldVal')) $('mmoGoldVal').textContent = fmt(mm.gold);
    if ($('mmoAisiki')) $('mmoAisiki').textContent = fmt(hostApi.getAisiki());
    if ($('mmoMountLabel')) $('mmoMountLabel').textContent = mm.mountActive ? 'Слезть' : 'Маунт';
    if ($('mmoPotionCount')) $('mmoPotionCount').textContent = String(mm.potions || 0);
    if ($('mmoManaCount')) $('mmoManaCount').textContent = String(mm.manaPotions || 0);
    if ($('mmoAttackLabel')) $('mmoAttackLabel').textContent = stats.weaponType.qName.split(' ')[0].toUpperCase();

    const totalFood = Object.values(mm.foodBag || {}).reduce((a, b) => a + (b || 0), 0);
    if ($('mmoFoodCount')) $('mmoFoodCount').textContent = String(totalFood);
    const foodPill = $('mmoFoodBuffPill');
    if (foodPill) {
      if (stats.activeFood && mm.activeFoodTimer > 0) {
        foodPill.classList.remove('hidden');
        foodPill.textContent = `${stats.activeFood.name} (${Math.ceil(mm.activeFoodTimer)}с)`;
      } else {
        foodPill.classList.add('hidden');
      }
    }

    // Dungeon Banner & Portal Prompt
    const dgBar = $('mmoDungeonBar');
    if (dgBar) {
      if (activeDungeon) {
        dgBar.classList.remove('hidden');
        const txt = activeDungeon.chestSpawned
          ? (activeDungeon.chestOpened ? 'Сундук открыт — выходи через портал!' : 'Собери Золотой Сундук!')
          : activeDungeon.bossSpawned
            ? `Босс: ${activeDungeon.def.bossName}`
            : `Волна ${activeDungeon.wave} / ${activeDungeon.totalWaves}`;
        if ($('mmoDungeonStatus')) $('mmoDungeonStatus').textContent = `${activeDungeon.def.name} • ${txt}`;
      } else {
        dgBar.classList.add('hidden');
      }
    }

    const portalPrompt = $('mmoPortalPrompt');
    if (portalPrompt) {
      if (!activeDungeon && nearbyPortal) {
        portalPrompt.classList.remove('hidden');
        if ($('mmoPortalPromptText')) $('mmoPortalPromptText').textContent = `Войти: ${nearbyPortal.label}`;
      } else {
        portalPrompt.classList.add('hidden');
      }
    }

    const targetBar = $('mmoTargetBar');
    if (targetBar) {
      const list = getActiveMobsList();
      const tm = targetMobUid ? list.find(m => m.uid === targetMobUid && m.respawnTimer <= 0 && m.hp > 0) : null;
      if (tm) {
        targetBar.classList.remove('hidden');
        if ($('mmoTargetName')) $('mmoTargetName').textContent = `${tm.isBoss ? '[БОСС] ' : tm.isOutlaw ? '[ПвП] ' : ''}${tm.name}`;
        if ($('mmoTargetHpText')) $('mmoTargetHpText').textContent = `${fmt(tm.hp)} / ${fmt(tm.maxHp)}`;
        if ($('mmoTargetHpFill')) $('mmoTargetHpFill').style.width = Math.max(0, Math.min(100, (tm.hp / Math.max(1, tm.maxHp)) * 100)) + '%';
      } else {
        targetBar.classList.add('hidden');
      }
    }
  }

  function pickMobAtScreen(clientX, clientY) {
    const renderer = hostApi.getRenderer();
    if (!renderer) return null;
    const canvas = $('mmorpgOverlayCanvas');
    const rect = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0 };
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const list = getActiveMobsList();
    let best = null;
    let bestDist = 72;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (m.respawnTimer > 0 || m.hp <= 0) continue;
      const p = renderer.projectToScreen(m.x, 1.5, m.z);
      if (!p || !p.visible) continue;
      const d = Math.hypot(p.x - sx, p.y - sy);
      if (d < bestDist) { bestDist = d; best = m; }
    }
    return best;
  }

  function bindEvents() {
    if (eventsBound) return;
    eventsBound = true;

    const joyZone = $('mmoJoystickZone');
    const joyKnob = $('mmoJoystickKnob');
    if (joyZone && joyKnob) {
      const updateJoy = (cx, cy) => {
        const rect = joyZone.getBoundingClientRect();
        const ox = rect.left + rect.width / 2;
        const oy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.36;
        let dx = cx - ox, dy = cy - oy;
        const d = Math.hypot(dx, dy);
        if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
        joy.dx = dx / maxR;
        joy.dy = dy / maxR;
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      };
      joyZone.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (Audio.unlock) Audio.unlock();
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
    }

    const touchLayer = $('mmorpgTouchLayer');
    if (touchLayer) {
      touchLayer.addEventListener('pointerdown', e => {
        if (!active) return;
        if (Audio.unlock) Audio.unlock();
        camDrag.active = true;
        camDrag.id = e.pointerId;
        camDrag.lastX = e.clientX;
        camDrag.lastY = e.clientY;
        camDrag.downX = e.clientX;
        camDrag.downY = e.clientY;
        camDrag.moved = false;
      });
      window.addEventListener('pointermove', e => {
        if (!active || !camDrag.active || e.pointerId !== camDrag.id) return;
        const dx = e.clientX - camDrag.lastX;
        const dy = e.clientY - camDrag.lastY;
        camDrag.lastX = e.clientX;
        camDrag.lastY = e.clientY;
        if (Math.hypot(e.clientX - camDrag.downX, e.clientY - camDrag.downY) > 10) camDrag.moved = true;
        camYaw -= dx * 0.0068;
        camPitch = Math.max(0.14, Math.min(0.88, camPitch + dy * 0.0048));
      });
      const endCam = e => {
        if (!camDrag.active || e.pointerId !== camDrag.id) return;
        camDrag.active = false;
        if (active && !camDrag.moved) {
          const picked = pickMobAtScreen(e.clientX, e.clientY);
          if (picked) {
            targetMobUid = picked.uid;
            if (Audio.playClick) Audio.playClick();
            updateHud();
          }
        }
      };
      window.addEventListener('pointerup', endCam);
      window.addEventListener('pointercancel', endCam);
    }

    if ($('btnMmoBack')) $('btnMmoBack').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); hostApi.returnToHub(); });
    if ($('btnMmoOpenOnline')) $('btnMmoOpenOnline').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); hostApi.openOnlineModal(); });
    if ($('btnMmoQuickChat')) $('btnMmoQuickChat').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); hostApi.openOnlineModal(); });
    if ($('btnMmoHudSettings')) $('btnMmoHudSettings').addEventListener('click', () => {
      if (Audio.playClick) Audio.playClick();
      if (window.HudEditor) window.HudEditor.openEditor('mmorpg', 'mmorpg');
    });

    if ($('btnMmoSideInv')) $('btnMmoSideInv').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('items'); });
    if ($('btnMmoSideDestiny')) $('btnMmoSideDestiny').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('destiny'); });
    if ($('btnMmoSideEnchant')) $('btnMmoSideEnchant').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('enchant'); });
    if ($('btnMmoSideMap')) $('btnMmoSideMap').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('dungeons'); });
    if ($('btnMmoSideRank')) $('btnMmoSideRank').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); hostApi.openOnlineModal(); });

    if ($('mmoMinimapCanvas')) $('mmoMinimapCanvas').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('dungeons'); });
    if ($('btnMmoMapZoomIn')) $('btnMmoMapZoomIn').addEventListener('click', () => {
      if (Audio.playClick) Audio.playClick();
      minimapZoom = Math.min(2.2, minimapZoom + 0.28);
      drawMinimap();
    });
    if ($('btnMmoMapZoomOut')) $('btnMmoMapZoomOut').addEventListener('click', () => {
      if (Audio.playClick) Audio.playClick();
      minimapZoom = Math.max(0.65, minimapZoom - 0.28);
      drawMinimap();
    });

    if ($('btnMmoOpenItems')) $('btnMmoOpenItems').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('items'); });
    if ($('btnMmoOpenDestiny')) $('btnMmoOpenDestiny').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('destiny'); });
    if ($('btnMmoOpenMarket')) $('btnMmoOpenMarket').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('market'); });
    if ($('btnMmoOpenEnchant')) $('btnMmoOpenEnchant').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('enchant'); });
    if ($('btnMmoOpenMap')) $('btnMmoOpenMap').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('dungeons'); });
    if ($('btnMmoOpenMounts')) $('btnMmoOpenMounts').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('mounts'); });
    if ($('btnMmoToggleDock')) $('btnMmoToggleDock').addEventListener('click', () => {
      if (Audio.playClick) Audio.playClick();
      const bar = $('mmoBottomBar');
      const btn = $('btnMmoToggleDock');
      if (!bar || !btn) return;
      const collapsed = bar.classList.toggle('is-collapsed');
      const ic = btn.querySelector('.svg-ic');
      const lbl = btn.querySelector('span:last-child');
      if (ic && window.GameIcons) ic.innerHTML = window.GameIcons.get(collapsed ? 'chevronUp' : 'chevronDown');
      if (lbl) lbl.textContent = collapsed ? 'Меню' : 'Скрыть';
      btn.setAttribute('aria-label', collapsed ? 'Развернуть панель меню' : 'Свернуть панель меню');
    });

    if ($('btnMmoEnterPortal')) $('btnMmoEnterPortal').addEventListener('click', () => {
      if (nearbyPortal) enterDungeon(nearbyPortal.dungeonId);
    });
    if ($('btnMmoExitDungeon')) $('btnMmoExitDungeon').addEventListener('click', () => exitDungeon(false));
    if ($('mmoFoodBuffPill')) $('mmoFoodBuffPill').addEventListener('click', () => {
      bagFilter = 'food';
      openSubModal('items');
    });

    if ($('btnMmoSubClose')) $('btnMmoSubClose').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); closeSubModal(); });
    if ($('mmorpgSubBackdrop')) $('mmorpgSubBackdrop').addEventListener('click', e => {
      if (e.target === $('mmorpgSubBackdrop')) closeSubModal();
    });

    if ($('btnMmoAttack')) $('btnMmoAttack').addEventListener('click', triggerBasicAttack);
    if ($('btnMmoSkill1')) $('btnMmoSkill1').addEventListener('click', triggerSkill1);
    if ($('btnMmoSkill2')) $('btnMmoSkill2').addEventListener('click', triggerSkill2);
    if ($('btnMmoFood')) $('btnMmoFood').addEventListener('click', triggerQuickFood);
    if ($('btnMmoHeal')) $('btnMmoHeal').addEventListener('click', triggerHealPotion);
    if ($('btnMmoMana')) $('btnMmoMana').addEventListener('click', triggerManaPotion);
    if ($('btnMmoMount')) $('btnMmoMount').addEventListener('click', toggleMount);
    if ($('btnMmoDash')) $('btnMmoDash').addEventListener('click', triggerDash);

    window.addEventListener('keydown', e => {
      const t = e.target;
      const isTyping = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
      if (isTyping) {
        if (e.code === 'Escape') {
          const bd = $('mmorpgSubBackdrop');
          if (bd && !bd.classList.contains('hidden')) closeSubModal();
        }
        return;
      }
      keys[e.code] = true;
      if (!active) return;
      if (e.code === 'Escape') {
        const bd = $('mmorpgSubBackdrop');
        if (bd && !bd.classList.contains('hidden')) { closeSubModal(); return; }
      }
      if (e.code === 'Space') { e.preventDefault(); triggerBasicAttack(); }
      if (e.code === 'Digit1') triggerSkill1();
      if (e.code === 'Digit2') triggerSkill2();
      if (e.code === 'KeyF') triggerQuickFood();
      if (e.code === 'KeyQ') triggerHealPotion();
      if (e.code === 'KeyE') triggerManaPotion();
      if (e.code === 'KeyR') toggleMount();
      if (e.code === 'ShiftLeft') triggerDash();
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
  }

  function init(api) {
    hostApi = api;
    bindEvents();
  }

  function start() {
    const scr = $('mmorpgScreen');
    if (scr) scr.classList.remove('hidden');
    const renderer = hostApi.getRenderer();
    if (renderer && renderer.resize) renderer.resize();
    if (!worldMesh) {
      const built = W3D.buildLargeMap(renderer);
      worldMesh = built.mesh;
      dungeonPortals = built.dungeonPortals || [];
    }
    if (!mobMeshes) mobMeshes = W3D.buildMobMeshes(renderer);
    if (mobs.length === 0) populateWorldMobs();

    const mm = getMmoState();
    const z = Data.getZoneDef(mm.zoneId);
    player.x = z.cx;
    player.z = z.cz + 10;
    const stats = computeStats();
    player.maxHp = stats.maxHp;
    player.hp = stats.maxHp;
    player.maxMp = stats.maxMp;
    player.mp = stats.maxMp;
    active = true;
    bindEvents();
    updateHud();
    drawMinimap();
  }

  function stop() {
    active = false;
    activeDungeon = null;
    joy.active = false; joy.dx = 0; joy.dy = 0;
    camDrag.active = false;
    Object.keys(keys).forEach(k => { keys[k] = false; });
    const scr = $('mmorpgScreen');
    if (scr) scr.classList.add('hidden');
    closeSubModal();
  }

  function handleBack() {
    const bd = $('mmorpgSubBackdrop');
    if (bd && !bd.classList.contains('hidden')) {
      closeSubModal();
      return true;
    }
    if (activeDungeon) {
      exitDungeon(false);
      return true;
    }
    return false;
  }

  function getOnlineSyncPayload() {
    const mm = getMmoState();
    const stats = computeStats();
    const st = hostApi ? hostApi.getState() : {};
    return {
      x: player.x,
      y: player.y,
      z: player.z,
      yaw: player.yaw,
      petId: 'mmo:' + mm.equippedWeaponTypeId + ':ip' + stats.ip,
      petNeon: mm.mountActive ? 1 : 0,
      heroOutfit: (st.heroStyle && st.heroStyle.outfit) || '#1D4ED8',
      heroHat: (st.heroStyle && st.heroStyle.hat) || 'none',
      ps99Zone: mm.zoneId
    };
  }

  /* ==================== SIMULATION + 3D & 2D OVERLAY RENDER ==================== */
  const matWorld = Mat4.create();
  const matTemp = Mat4.create();
  const matChild = Mat4.create();
  const matHA = Mat4.create();
  const matHB = Mat4.create();
  const matWep = Mat4.create();
  const matWing = Mat4.create();

  function drawOverlay(renderer, remoteList) {
    const canvas = $('mmorpgOverlayCanvas');
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    const mm = getMmoState();
    const st = hostApi ? hostApi.getState() : {};
    const stats = computeStats();

    // 0. Hero Nameplate + IP + HP Bar
    const pHead = renderer.projectToScreen(player.x, (mm.mountActive ? 4.8 : 3.45), player.z);
    if (pHead && pHead.visible) {
      const pName = `${(st && st.nickname) ? String(st.nickname).slice(0, 14) : 'Герой'} [${stats.ip} IP]`;
      ctx.font = 'bold 11px Rubik, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(pName, pHead.x + 1, pHead.y - 7);
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(pName, pHead.x, pHead.y - 8);
      const bw = 60;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(pHead.x - bw / 2, pHead.y - 4, bw, 5);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(pHead.x - bw / 2 + 1, pHead.y - 3, (bw - 2) * Math.max(0, Math.min(1, player.hp / Math.max(1, player.maxHp))), 3);
    }

    if (!activeDungeon) {
      // 1. Neighboring Zone & Dungeon Portal Labels (skip current zone banner to avoid overlapping portal & HUD)
      const curZone = detectCurrentZone();
      for (let i = 0; i < Data.ZONES_MMO.length; i++) {
        const z = Data.ZONES_MMO[i];
        if (curZone && z.id === curZone.id) continue;
        const zDist = Math.hypot(z.cx - player.x, z.cz - player.z);
        if (zDist < 24 || zDist > 85) continue;
        const p = renderer.projectToScreen(z.cx, 8.2, z.cz);
        if (!p || !p.visible) continue;
        ctx.font = 'bold 11px Rubik, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(10, 18, 46, 0.82)';
        ctx.fillRect(p.x - 74, p.y - 16, 148, 20);
        ctx.strokeStyle = z.accent;
        ctx.strokeRect(p.x - 74, p.y - 16, 148, 20);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(z.name, p.x, p.y - 2);
      }

      for (let i = 0; i < dungeonPortals.length; i++) {
        const dp = dungeonPortals[i];
        if (Math.hypot(dp.x - player.x, dp.z - player.z) > 55) continue;
        const p = renderer.projectToScreen(dp.x, 5.4, dp.z);
        if (!p || !p.visible) continue;
        ctx.font = 'bold 10.5px Rubik, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(10, 35, 20, 0.86)';
        ctx.fillRect(p.x - 54, p.y - 15, 108, 18);
        ctx.strokeStyle = '#4ADE80';
        ctx.strokeRect(p.x - 54, p.y - 15, 108, 18);
        ctx.fillStyle = '#86EFAC';
        ctx.fillText(dp.label, p.x, p.y - 2);
      }
    } else if (activeDungeon.chestSpawned && !activeDungeon.chestOpened) {
      const cp = renderer.projectToScreen(activeDungeon.chestX, 2.8, activeDungeon.chestZ);
      if (cp && cp.visible) {
        ctx.font = 'bold 12px "Russo One", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FEF08A';
        ctx.fillText('СУНДУК ДАНЖА!', cp.x, cp.y - 6);
      }
    }

    // 2. Mobs HP Bars
    const list = getActiveMobsList();
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (m.respawnTimer > 0 || m.hp <= 0) continue;
      if (Math.hypot(m.x - player.x, m.z - player.z) > 78) continue;
      const p = renderer.projectToScreen(m.x, m.isBoss ? 5.6 : 3.2, m.z);
      if (!p || !p.visible) continue;
      const bw = m.isBoss ? 116 : 78;
      const pct = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
      ctx.fillStyle = 'rgba(10, 15, 36, 0.86)';
      ctx.fillRect(p.x - bw / 2, p.y - 22, bw, 18);
      ctx.strokeStyle = m.uid === targetMobUid ? '#FACC15' : (m.isBoss ? '#E879F9' : m.isOutlaw ? '#EF4444' : 'rgba(148,163,184,0.45)');
      ctx.strokeRect(p.x - bw / 2, p.y - 22, bw, 18);

      ctx.fillStyle = m.isBoss ? '#E879F9' : m.isOutlaw ? '#F97316' : '#EF4444';
      ctx.fillRect(p.x - bw / 2 + 2, p.y - 9, (bw - 4) * pct, 4);

      ctx.font = 'bold 10px Rubik, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = m.isBoss ? '#FEF08A' : m.isOutlaw ? '#FCA5A5' : '#F8FAFC';
      ctx.fillText(m.name, p.x, p.y - 12);
    }

    // 3. Remote Online Players
    if (!activeDungeon && Array.isArray(remoteList)) {
      remoteList.forEach(rp => {
        const ri = remoteInterp[rp.player_id];
        if (!ri) return;
        const p = renderer.projectToScreen(ri.x, ri.y + 3.2, ri.z);
        if (!p || !p.visible) return;
        const nameTxt = String(rp.nickname || 'Игрок').slice(0, 20);
        const rZone = Data.getZoneDef(rp.ps99_zone || 1);
        const isPvp = rZone.zoneType === 'pvp_red' || rZone.zoneType === 'pvp_black';
        ctx.font = 'bold 11px Rubik, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(10, 18, 46, 0.78)';
        const tw = Math.max(60, ctx.measureText(nameTxt).width + 14);
        ctx.fillRect(p.x - tw / 2, p.y - 16, tw, 17);
        ctx.fillStyle = isPvp ? '#FCA5A5' : '#7DD3FC';
        ctx.fillText(nameTxt, p.x, p.y - 4);
      });
    }

    // 4. Floating Popups
    for (let i = 0; i < popups.length; i++) {
      const pop = popups[i];
      const age = 1 - pop.life / pop.maxLife;
      const p = renderer.projectToScreen(pop.x, pop.y + age * 2.2, pop.z);
      if (!p || !p.visible) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life * 1.4));
      ctx.font = 'bold 13px "Russo One", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(pop.text, p.x + 1, p.y + 1);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, p.x, p.y);
      ctx.globalAlpha = 1;
    }
  }

  function updateAndRender(dt, timeSec) {
    if (!active || !hostApi) return;
    const renderer = hostApi.getRenderer();
    const st = hostApi.getState();
    const mm = getMmoState();
    const stats = computeStats();
    const mountDef = Data.getMountDef(mm.equippedMountId);

    if (player.attackCd > 0) player.attackCd = Math.max(0, player.attackCd - dt);
    if (player.skill1Cd > 0) player.skill1Cd = Math.max(0, player.skill1Cd - dt);
    if (player.skill2Cd > 0) player.skill2Cd = Math.max(0, player.skill2Cd - dt);
    if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);
    if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
    if (player.swingTimer > 0) player.swingTimer = Math.max(0, player.swingTimer - dt);
    if (player.aoeFxTimer > 0) player.aoeFxTimer = Math.max(0, player.aoeFxTimer - dt);
    if (player.inCombatTimer > 0) player.inCombatTimer = Math.max(0, player.inCombatTimer - dt);

    if (mm.activeFoodTimer > 0) {
      mm.activeFoodTimer = Math.max(0, mm.activeFoodTimer - dt);
      if (mm.activeFoodTimer <= 0) mm.activeFoodId = null;
    }

    const curZone = detectCurrentZone();
    const inSafeCity = !activeDungeon && curZone.zoneType === 'city';
    player.mp = Math.min(stats.maxMp, player.mp + stats.maxMp * (inSafeCity ? 0.22 : 0.08) * dt);
    if (player.inCombatTimer <= 0) {
      const foodRegen = (stats.activeFood && stats.activeFood.tier === 1) ? 0.14 : 0.07;
      player.hp = Math.min(stats.maxHp, player.hp + stats.maxHp * (inSafeCity ? 0.24 : foodRegen) * dt);
    }

    if ($('mmoSkill1Cd')) $('mmoSkill1Cd').textContent = player.skill1Cd > 0 ? Math.ceil(player.skill1Cd) + 'с' : stats.weaponType.wName.split(' ')[0];
    if ($('mmoSkill2Cd')) $('mmoSkill2Cd').textContent = player.skill2Cd > 0 ? Math.ceil(player.skill2Cd) + 'с' : stats.weaponType.eName.split(' ')[0];

    let ix = joy.dx, iy = joy.dy;
    if (keys['KeyW'] || keys['ArrowUp']) iy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) iy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) ix -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) ix += 1;
    const mag = Math.hypot(ix, iy);
    if (mag > 1) { ix /= mag; iy /= mag; }

    const baseSpd = 18.0 * (mm.mountActive ? mountDef.speedMul : 1.0) * (player.dashTimer > 0 ? 1.75 : 1.0);
    if (mag > 0.08) {
      const fwdX = -Math.sin(camYaw), fwdZ = -Math.cos(camYaw);
      const rightX = Math.cos(camYaw), rightZ = -Math.sin(camYaw);
      const mx = rightX * ix - fwdX * iy;
      const mz = rightZ * ix - fwdZ * iy;
      const mLen = Math.hypot(mx, mz) || 1;
      const nx = mx / mLen, nz = mz / mLen;
      const spd = baseSpd * Math.min(1, mag);
      player.x += nx * spd * dt;
      player.z += nz * spd * dt;
      player.speed = spd;
      player.walkCycle += dt * (mm.mountActive ? 13 : 11);

      const tyaw = Math.atan2(nx, nz);
      let dYaw = tyaw - player.yaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      player.yaw += dYaw * Math.min(1, dt * 12);
    } else {
      player.speed *= Math.max(0, 1 - dt * 10);
    }

    if (activeDungeon) {
      player.x = Math.max(-27, Math.min(27, player.x));
      player.z = Math.max(-36, Math.min(36, player.z));
      if (activeDungeon.chestSpawned && !activeDungeon.chestOpened) {
        if (Math.hypot(player.x - activeDungeon.chestX, player.z - activeDungeon.chestZ) < 4.5) {
          openDungeonChest();
        }
      }
      if (activeDungeon.chestOpened && Math.hypot(player.x, player.z - 32) < 4.2) {
        exitDungeon(false);
      }
    } else {
      const rFrom0 = Math.hypot(player.x, player.z);
      if (rFrom0 > W3D.WORLD_RADIUS - 6) {
        player.x = (player.x / rFrom0) * (W3D.WORLD_RADIUS - 6);
        player.z = (player.z / rFrom0) * (W3D.WORLD_RADIUS - 6);
      }
      // Check nearby overworld dungeon portal
      let foundPortal = null;
      for (let i = 0; i < dungeonPortals.length; i++) {
        const dp = dungeonPortals[i];
        if (Math.hypot(player.x - dp.x, player.z - dp.z) < 7.2) {
          foundPortal = dp;
          break;
        }
      }
      nearbyPortal = foundPortal;
    }

    // Mobs AI
    const activeList = getActiveMobsList();
    for (let i = 0; i < activeList.length; i++) {
      const m = activeList[i];
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.respawnTimer > 0) {
        if (!activeDungeon) {
          m.respawnTimer -= dt;
          if (m.respawnTimer <= 0) {
            m.respawnTimer = 0;
            m.hp = m.maxHp;
            m.x = m.homeX;
            m.z = m.homeZ;
          }
        }
        continue;
      }

      const dPlayer = Math.hypot(player.x - m.x, player.z - m.z);
      const dHome = Math.hypot(m.x - m.homeX, m.z - m.homeZ);
      const aggroR = activeDungeon ? 55 : 22;
      const leashR = activeDungeon ? 90 : 42;

      if (dPlayer < aggroR && dHome < leashR) {
        const dx = player.x - m.x, dz = player.z - m.z;
        const d = Math.hypot(dx, dz) || 1;
        m.yaw = Math.atan2(dx, dz);
        if (d > (m.isBoss ? 3.8 : 2.9)) {
          const mSpd = m.isBoss ? 8.2 : m.isOutlaw ? 8.8 : 6.8;
          m.x += (dx / d) * mSpd * dt;
          m.z += (dz / d) * mSpd * dt;
        } else {
          m.atkCd -= dt;
          if (m.atkCd <= 0) {
            m.atkCd = m.isBoss ? 1.45 : 1.75;
            const taken = Math.max(2, Math.round(m.dmg - stats.def * 0.45));
            player.hp = Math.max(0, player.hp - taken);
            player.inCombatTimer = 5.0;
            addPopup(player.x, 3.0, player.z, `-${fmt(taken)}`, '#FB7185');
            if (player.hp <= 0) {
              if (activeDungeon) exitDungeon(true);
              player.hp = stats.maxHp;
              player.mp = stats.maxMp;
              player.x = 0;
              player.z = 10;
              if (hostApi) hostApi.showToast('Герой восстановлен в Городе Бриджуотер!', 'violet');
            }
            updateHud();
          }
        }
      } else {
        m.wanderTimer -= dt;
        if (m.wanderTimer <= 0) {
          m.wanderTimer = 2 + Math.random() * 2.5;
          m.wanderAng = Math.random() * Math.PI * 2;
        }
        const tx = m.homeX + Math.cos(m.wanderAng) * 7;
        const tz = m.homeZ + Math.sin(m.wanderAng) * 7;
        const dx = tx - m.x, dz = tz - m.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.6) {
          m.x += (dx / d) * 3.0 * dt;
          m.z += (dz / d) * 3.0 * dt;
          m.yaw = Math.atan2(dx, dz);
        }
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt;
      pt.vy -= 4.2 * dt; pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      popups[i].life -= dt;
      if (popups[i].life <= 0) popups.splice(i, 1);
    }

    hudTick += dt;
    minimapTick += dt;
    if (hudTick > 0.25) {
      hudTick = 0;
      updateHud();
    }
    if (minimapTick > 0.14) {
      minimapTick = 0;
      drawMinimap();
    }

    // 3D Render
    const camDist = mm.mountActive ? 19.5 : 16.0;
    const eye = [
      player.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
      Math.max(2.6, player.y + 3.4 + Math.sin(camPitch) * camDist),
      player.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist
    ];
    const target = [player.x, player.y + 2.4, player.z];
    renderer.beginFrame(eye, target, timeSec);

    Mat4.identity(matWorld);
    renderer.drawMesh(activeDungeon ? activeDungeon.arena.mesh : worldMesh, matWorld);

    if (activeDungeon && activeDungeon.chestSpawned && !activeDungeon.chestOpened) {
      Mat4.fromTRS(matTemp, activeDungeon.chestX, 0.25 + Math.sin(timeSec * 3) * 0.12, activeDungeon.chestZ, 0, timeSec * 0.8, 0, 1, 1, 1);
      renderer.drawMesh(activeDungeon.arena.chestMesh, matTemp, 1, '#FACC15');
    }

    const shadowMesh = hostApi.getShadowMesh();
    if (shadowMesh) {
      Mat4.fromTRS(matTemp, player.x, 0.34, player.z, 0, 0, 0, mm.mountActive ? 1.5 : 1.0, 1, mm.mountActive ? 1.5 : 1.0);
      renderer.drawMesh(shadowMesh, matTemp);
    }

    let heroY = player.y;
    if (mm.mountActive && !activeDungeon) {
      const mRig = getMountRig(mm.equippedMountId);
      const gallopBob = player.speed > 0.5 ? Math.abs(Math.sin(player.walkCycle)) * 0.26 : Math.sin(timeSec * 2.5) * 0.06;
      Mat4.fromTRS(matTemp, player.x, player.y + gallopBob, player.z, 0, player.yaw, 0, 1, 1, 1);
      renderer.drawMesh(mRig.body, matTemp, mRig.neonMode, mRig.neonColor);
      if (mRig.wingL && mRig.wingR) {
        const flap = Math.sin(timeSec * 6.5) * 0.45 + 0.1;
        Mat4.fromTRS(matChild, -0.8, 1.85, 0.2, 0, 0, flap, 1, 1, 1);
        Mat4.multiply(matWing, matTemp, matChild);
        renderer.drawMesh(mRig.wingL, matWing, mRig.neonMode, mRig.neonColor);
        Mat4.fromTRS(matChild, 0.8, 1.85, 0.2, 0, 0, -flap, 1, 1, 1);
        Mat4.multiply(matWing, matTemp, matChild);
        renderer.drawMesh(mRig.wingR, matWing, mRig.neonMode, mRig.neonColor);
      }
      heroY = player.y + mRig.riderY - 0.55 + gallopBob;
    }

    const heroMeshes = getMmoHeroRig(getPlayerGearConfig(mm, st));
    if (heroMeshes) {
      const swing = (!mm.mountActive && player.speed > 0.5) ? Math.sin(player.walkCycle) * 0.52 : 0;
      const atkAng = player.swingTimer > 0 ? Math.sin((player.swingTimer / 0.35) * Math.PI) * 1.45 : swing;
      Mat4.fromTRS(matTemp, player.x, heroY, player.z, 0, player.yaw, 0, 1, 1, 1);
      renderer.drawMesh(heroMeshes.heroMesh, matTemp);

      Mat4.fromTRS(matChild, 0, 0.9, 0, atkAng, 0, 0, 1, 1, 1);
      Mat4.multiply(matHA, matTemp, matChild);
      Mat4.fromTRS(matChild, 0, -0.9, 0, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(matHA, matHA, matChild);
      renderer.drawMesh(heroMeshes.heroLimbsA, matHA);

      Mat4.fromTRS(matChild, 0, 0.9, 0, -swing, 0, 0, 1, 1, 1);
      Mat4.multiply(matHB, matTemp, matChild);
      Mat4.fromTRS(matChild, 0, -0.9, 0, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(matHB, matHB, matChild);
      renderer.drawMesh(heroMeshes.heroLimbsB, matHB);

      const wepEntry = getBagEntry(mm, mm.equippedSlots.weapon);
      const wepMesh = getWeaponMesh(mm.equippedWeaponTypeId, wepEntry ? wepEntry.enchant : 0);
      Mat4.fromTRS(matChild, 0.56, 0.96, 0.24, 1.15, 0, 0, 1.05, 1.05, 1.05);
      Mat4.multiply(matWep, matHA, matChild);
      renderer.drawMesh(wepMesh, matWep);
    }

    if (player.swingTimer > 0 && mobMeshes && mobMeshes.slashArc) {
      const sc = 0.85 + (1 - player.swingTimer / 0.35) * 0.45;
      Mat4.fromTRS(matTemp, player.x, heroY + 0.1, player.z, 0, player.yaw + player.swingTimer * 5, 0, sc, 1, sc);
      renderer.drawMesh(mobMeshes.slashArc, matTemp, 1, stats.weaponType.color);
    }

    if (player.aoeFxTimer > 0 && mobMeshes && mobMeshes.aoeRing) {
      const s = player.aoeFxScale * (1.25 - player.aoeFxTimer);
      Mat4.fromTRS(matTemp, player.aoeFxX, 0.45, player.aoeFxZ, 0, timeSec * 7, 0, s, 1, s);
      renderer.drawMesh(mobMeshes.aoeRing, matTemp, 1, '#38BDF8');
    }

    for (let i = 0; i < activeList.length; i++) {
      const m = activeList[i];
      if (m.respawnTimer > 0 || m.hp <= 0) continue;
      if (Math.hypot(m.x - player.x, m.z - player.z) > 95) continue;
      const mesh = mobMeshes[m.kind] || mobMeshes.slime;
      if (shadowMesh) {
        Mat4.fromTRS(matTemp, m.x, 0.33, m.z, 0, 0, 0, m.scale * 1.1, 1, m.scale * 1.1);
        renderer.drawMesh(shadowMesh, matTemp);
      }
      const bob = (m.kind === 'slime' || m.kind === 'king_slime') ? Math.abs(Math.sin(timeSec * 3.5 + i)) * 0.25 : 0;
      Mat4.fromTRS(matTemp, m.x, 0.34 + bob, m.z, 0, m.yaw, 0, m.scale, m.scale, m.scale);
      renderer.drawMesh(mesh, matTemp, m.hitFlash > 0 ? 1 : (m.isBoss ? 1 : 0), m.hitFlash > 0 ? '#FFFFFF' : '#E879F9');

      if (m.uid === targetMobUid && mobMeshes.targetRing) {
        Mat4.fromTRS(matTemp, m.x, 0.36, m.z, 0, timeSec * 2.5, 0, m.scale, 1, m.scale);
        renderer.drawMesh(mobMeshes.targetRing, matTemp, 1, '#EF4444');
      }
    }

    const remoteList = (!activeDungeon && Online) ? Online.getRemotePlayers(st.playerId).filter(rp => rp.game_mode === 'mmorpg') : [];
    if (!activeDungeon && Online && Online.stepRemoteInterp) {
      Online.stepRemoteInterp(remoteInterp, remoteList, dt, {
        minX: -300, maxX: 300, minY: 0.25, maxY: 30, minZ: -300, maxZ: 300,
        maxSpeed: 75, teleportDist: 60, smoothRate: 12, yawRate: 12
      });
    }
    if (!activeDungeon) {
      for (let i = 0; i < remoteList.length; i++) {
        const rp = remoteList[i];
        const ri = remoteInterp[rp.player_id];
        if (!ri) continue;
        const rHero = getMmoHeroRig({
          armorColor: rp.hero_outfit || '#1D4ED8',
          trimColor: '#38BDF8',
          helmColor: null,
          shieldColor: null,
          capeColor: '#1E3A8A',
          bootsColor: '#1E293B'
        });
        if (shadowMesh) {
          Mat4.fromTRS(matTemp, ri.x, 0.33, ri.z, 0, 0, 0, 1, 1, 1);
          renderer.drawMesh(shadowMesh, matTemp);
        }
        Mat4.fromTRS(matTemp, ri.x, ri.y, ri.z, 0, ri.yaw, 0, 1, 1, 1);
        renderer.drawMesh(rHero.heroMesh, matTemp);
        renderer.drawMesh(rHero.heroLimbsA, matTemp);
        renderer.drawMesh(rHero.heroLimbsB, matTemp);
      }
    }

    renderer.drawParticles(particles);
    renderer.endFrame();
    drawOverlay(renderer, remoteList);
  }

  return {
    init,
    start,
    stop,
    handleBack,
    updateAndRender,
    getOnlineSyncPayload,
    updateHud
  };
})();
