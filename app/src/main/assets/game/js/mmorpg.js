/* MMORPG 3D — 580 Unique Items, 23 Weapon Types, 15 3D Mounts, 10-Biome World Map, Max Level 1000 */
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
  let itemSlotFilter = 'all';
  let itemOwnedOnly = false;
  let itemSearchQuery = '';
  let itemPage = 0;
  const ITEMS_PER_PAGE = 40;

  let worldMesh = null;
  let mobMeshes = null;
  const weaponMeshCache = {};
  const mountRigCache = {};
  const remoteInterp = {};

  const player = {
    x: 0, y: 0.35, z: 8,
    yaw: Math.PI, speed: 0,
    walkCycle: 0,
    hp: 150, maxHp: 150,
    mp: 100, maxMp: 100,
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
  let camPitch = 0.42;
  const joy = { active: false, id: null, dx: 0, dy: 0 };
  const keys = {};
  const camDrag = { active: false, id: null, lastX: 0, lastY: 0, downX: 0, downY: 0, moved: false };

  const mobs = [];
  let targetMobUid = null;
  const particles = [];
  const popups = [];
  let hudTick = 0;

  function fmt(n) {
    const v = Math.floor(Number(n) || 0);
    if (v >= 1e9) return (v / 1e9).toFixed(2).replace(/\.00$/, '') + 'B';
    if (v >= 1e6) return (v / 1e6).toFixed(2).replace(/\.00$/, '') + 'M';
    if (v >= 1e4) return (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function getMmoState() {
    const st = hostApi ? hostApi.getState() : {};
    if (!st.mmorpg || typeof st.mmorpg !== 'object') {
      st.mmorpg = Data.createDefaultMmorpgState();
    }
    const m = st.mmorpg;
    m.level = Math.max(1, Math.min(Data.MAX_LEVEL, Math.floor(m.level || 1)));
    m.xp = Math.max(0, Math.floor(m.xp || 0));
    m.gold = Math.max(0, Math.floor(m.gold || 0));
    m.zoneId = Math.max(1, Math.min(Data.ZONES_MMO.length, Math.floor(m.zoneId || 1)));
    if (!m.equippedWeaponTypeId) m.equippedWeaponTypeId = 'sword';
    if (!m.equippedSlots || typeof m.equippedSlots !== 'object') {
      m.equippedSlots = Data.createDefaultMmorpgState().equippedSlots;
    }
    if (!Array.isArray(m.ownedItemIds) || m.ownedItemIds.length === 0) {
      m.ownedItemIds = ['mm_item_001'];
    }
    if (!Array.isArray(m.ownedMounts) || m.ownedMounts.length === 0) {
      m.ownedMounts = ['m_horse'];
    }
    if (!m.equippedMountId) m.equippedMountId = 'm_horse';
    if (typeof m.potions !== 'number' || m.potions < 0) m.potions = 0;
    return m;
  }

  function computeStats() {
    const mm = getMmoState();
    const lv = mm.level;
    const wType = Data.getWeaponType(mm.equippedWeaponTypeId);
    let maxHp = Math.round(130 + (lv - 1) * 48 + Math.pow(lv, 1.32) * 2.4);
    let atk = Math.round(20 + (lv - 1) * 7.2 + Math.pow(lv, 1.24) * 0.85);
    let def = Math.round(6 + (lv - 1) * 2.6);
    let crit = wType.critBonus;

    const slots = mm.equippedSlots || {};
    Object.keys(slots).forEach(slKey => {
      const itemId = slots[slKey];
      if (!itemId) return;
      const item = Data.getItemById(itemId);
      if (!item) return;
      maxHp += item.hpBonus || 0;
      atk += item.atkBonus || 0;
      def += item.defBonus || 0;
      crit += item.critBonus || 0;
    });

    atk = Math.max(10, Math.round(atk * wType.atkMul));
    crit = Math.min(75, crit);
    return {
      maxHp,
      maxMp: 100 + Math.floor(lv * 1.4),
      atk,
      def,
      crit,
      range: wType.range,
      atkSpeed: wType.speed,
      weaponType: wType
    };
  }

  function getWeaponMesh(weaponTypeId) {
    const renderer = hostApi.getRenderer();
    if (!weaponMeshCache[weaponTypeId]) {
      weaponMeshCache[weaponTypeId] = W3D.buildWeaponMesh(renderer, Data.getWeaponType(weaponTypeId));
    }
    return weaponMeshCache[weaponTypeId];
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

  function makeMobStat(zone, isBoss, idx) {
    const lv = isBoss
      ? zone.maxLv
      : idx === 0
        ? zone.minLv
        : Math.max(zone.minLv, Math.min(zone.maxLv, Math.round(zone.minLv + ((zone.maxLv - zone.minLv) * (idx % 4)) / 4)));
    const hpScale = Math.round(80 + lv * 52 + Math.pow(lv, 1.38) * 2.8);
    const maxHp = isBoss ? Math.round(hpScale * 4.4) : hpScale;
    const dmg = Math.max(5, Math.round((8 + lv * 3.1) * (isBoss ? 1.85 : 1.0)));
    const ang = (idx / 4) * Math.PI * 2 + zone.id * 0.9;
    const rad = isBoss ? zone.r * 0.28 : zone.r * (0.34 + (idx % 2) * 0.22);
    const sx = zone.cx + Math.cos(ang) * rad;
    const sz = zone.cz + Math.sin(ang) * rad;
    return {
      uid: 'mob_' + zone.id + '_' + (isBoss ? 'boss' : idx),
      zoneId: zone.id,
      kind: isBoss && zone.id === 10 ? 'dragon_boss' : zone.mobKind,
      name: isBoss ? zone.bossName : zone.mobName,
      isBoss,
      level: lv,
      x: sx, z: sz,
      homeX: sx, homeZ: sz,
      yaw: Math.random() * Math.PI * 2,
      hp: maxHp,
      maxHp,
      dmg,
      xpReward: Math.round((28 + lv * 14 + Math.pow(lv, 1.2) * 1.4) * (isBoss ? 4.2 : 1.0)),
      goldReward: Math.round((18 + lv * 7.5) * (isBoss ? 4.5 : 1.0)),
      atkCd: 0.6 + Math.random(),
      respawnTimer: 0,
      hitFlash: 0,
      wanderAng: Math.random() * Math.PI * 2,
      wanderTimer: 1 + Math.random() * 2,
      scale: isBoss ? (zone.mobKind === 'dragon_boss' ? 1.35 : 1.65) : 1.0
    };
  }

  function populateWorldMobs() {
    mobs.length = 0;
    Data.ZONES_MMO.forEach(z => {
      for (let i = 0; i < 4; i++) {
        mobs.push(makeMobStat(z, false, i));
      }
      mobs.push(makeMobStat(z, true, 4));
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
    const z = Data.getZoneDef(zoneId);
    const mm = getMmoState();
    mm.zoneId = z.id;
    player.x = z.cx;
    player.z = z.cz + (z.id === 1 ? 10 : 9);
    player.yaw = Math.PI;
    targetMobUid = null;
    spawnParticles(player.x, player.y + 1.5, player.z, z.accent, 22);
    hostApi.scheduleSave();
    updateHud();
    if (hostApi) hostApi.showToast('Телепорт: ' + z.name + ' (Ур. ' + z.minLv + '–' + z.maxLv + ')', 'gold');
  }

  function grantRewardsFromMob(mob) {
    const mm = getMmoState();
    mm.kills = (mm.kills || 0) + 1;
    if (mob.isBoss) mm.bossKills = (mm.bossKills || 0) + 1;
    mm.gold += mob.goldReward;
    mm.xp += mob.xpReward;
    addPopup(mob.x, 3.6, mob.z, `+${fmt(mob.goldReward)} зол. • +${fmt(mob.xpReward)} XP`, '#FDE047');

    // Item drop from 580-item catalog near mob level
    const dropChance = mob.isBoss ? 0.90 : 0.34;
    if (Math.random() < dropChance) {
      const candidates = Data.ITEMS_580.filter(it =>
        it.reqLevel >= Math.max(1, mob.level - 45) && it.reqLevel <= Math.min(Data.MAX_LEVEL, mob.level + 35)
      );
      const pool = candidates.length > 0 ? candidates : Data.ITEMS_580;
      const drop = pool[Math.floor(Math.random() * pool.length)];
      if (drop) {
        if (!mm.ownedItemIds.includes(drop.id)) {
          mm.ownedItemIds.push(drop.id);
          addPopup(mob.x, 4.7, mob.z, `ДРОП: ${drop.name}!`, drop.color);
          if (hostApi) hostApi.showToast(`Получен предмет: ${drop.name}!`, 'gold');
        } else {
          const bonus = Math.max(30, Math.round(drop.priceGold * 0.25));
          mm.gold += bonus;
          addPopup(mob.x, 4.7, mob.z, `+${fmt(bonus)} зол. (дубль)`, '#38BDF8');
        }
      }
    }

    // Level up up to MAX_LEVEL (1000)
    let leveled = false;
    while (mm.level < Data.MAX_LEVEL) {
      const req = Data.xpForLevel(mm.level);
      if (mm.xp >= req) {
        mm.xp -= req;
        mm.level += 1;
        mm.potions = Math.min(99, (mm.potions || 0) + 1);
        leveled = true;
      } else {
        break;
      }
    }
    if (mm.level >= Data.MAX_LEVEL) {
      mm.level = Data.MAX_LEVEL;
      mm.xp = 0;
    }
    if (leveled) {
      const stats = computeStats();
      player.maxHp = stats.maxHp;
      player.hp = stats.maxHp;
      player.maxMp = stats.maxMp;
      player.mp = stats.maxMp;
      if (Audio.playHatch) Audio.playHatch(true);
      spawnParticles(player.x, player.y + 1.8, player.z, '#FACC15', 32);
      if (hostApi) hostApi.showToast(`НОВЫЙ УРОВЕНЬ: ${mm.level} / ${Data.MAX_LEVEL}!`, 'gold');
    }

    hostApi.scheduleSave();
    updateHud();
  }

  function findTargetOrNearestMob(maxRange) {
    if (targetMobUid) {
      const t = mobs.find(m => m.uid === targetMobUid && m.respawnTimer <= 0 && m.hp > 0);
      if (t && Math.hypot(t.x - player.x, t.z - player.z) <= maxRange) return t;
    }
    let best = null;
    let bestD = maxRange;
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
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

    spawnParticles(mob.x, 1.8, mob.z, isCrit ? '#FACC15' : (isSkill ? '#38BDF8' : '#FB7185'), isCrit ? 14 : 8);
    addPopup(mob.x, 2.8, mob.z, (isCrit ? 'КРИТ ' : '') + fmt(dmg), isCrit ? '#FACC15' : '#FFFFFF');

    if (mob.hp <= 0) {
      mob.respawnTimer = mob.isBoss ? 14 : 6.5;
      if (targetMobUid === mob.uid) targetMobUid = null;
      spawnParticles(mob.x, 2.0, mob.z, '#C084FC', 22);
      grantRewardsFromMob(mob);
    }
    updateHud();
  }

  function triggerBasicAttack() {
    if (!active || player.attackCd > 0) return;
    const stats = computeStats();
    player.attackCd = Math.max(0.22, 0.52 / stats.atkSpeed);
    player.swingTimer = 0.34;
    if (Audio.playClick) Audio.playClick();

    const target = findTargetOrNearestMob(stats.range + 2.0);
    if (target) {
      player.yaw = Math.atan2(target.x - player.x, target.z - player.z);
      damageMob(target, stats.atk, false);
    } else {
      spawnParticles(player.x + Math.sin(player.yaw) * 2.2, 1.5, player.z + Math.cos(player.yaw) * 2.2, stats.weaponType.color, 6);
    }
  }

  function triggerWhirlwindSkill() {
    if (!active || player.skill1Cd > 0) return;
    const stats = computeStats();
    if (player.mp < 15) {
      if (hostApi) hostApi.showToast('Недостаточно маны (нужно 15 MP)!', 'violet');
      return;
    }
    player.mp -= 15;
    player.skill1Cd = 4.2;
    player.swingTimer = 0.45;
    player.aoeFxTimer = 0.45;
    player.aoeFxX = player.x;
    player.aoeFxZ = player.z;
    player.aoeFxScale = 1.65;
    if (Audio.playBoost) Audio.playBoost();

    const hitRadius = stats.range + 4.8;
    let hits = 0;
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      if (m.respawnTimer <= 0 && m.hp > 0 && Math.hypot(m.x - player.x, m.z - player.z) <= hitRadius) {
        damageMob(m, stats.atk * 1.85, true);
        hits++;
      }
    }
    spawnParticles(player.x, 1.6, player.z, '#38BDF8', 22);
    if (hits === 0 && hostApi) addPopup(player.x, 2.8, player.z, 'ВИХРЬ!', '#38BDF8');
    updateHud();
  }

  function triggerMeteorSkill() {
    if (!active || player.skill2Cd > 0) return;
    const stats = computeStats();
    if (player.mp < 30) {
      if (hostApi) hostApi.showToast('Недостаточно маны (нужно 30 MP)!', 'violet');
      return;
    }
    player.mp -= 30;
    player.skill2Cd = 8.5;
    player.swingTimer = 0.5;
    if (Audio.playHatch) Audio.playHatch(false);

    const centerMob = findTargetOrNearestMob(22);
    const cx = centerMob ? centerMob.x : player.x + Math.sin(player.yaw) * 6;
    const cz = centerMob ? centerMob.z : player.z + Math.cos(player.yaw) * 6;
    player.aoeFxTimer = 0.55;
    player.aoeFxX = cx;
    player.aoeFxZ = cz;
    player.aoeFxScale = 2.4;

    spawnParticles(cx, 2.2, cz, '#F43F5E', 34);
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      if (m.respawnTimer <= 0 && m.hp > 0 && Math.hypot(m.x - cx, m.z - cz) <= 9.5) {
        damageMob(m, stats.atk * 3.1, true);
      }
    }
    updateHud();
  }

  function triggerHealPotion() {
    if (!active) return;
    const mm = getMmoState();
    const stats = computeStats();
    if (mm.potions <= 0) {
      if (mm.gold >= 50) {
        mm.gold -= 50;
        mm.potions = 1;
      } else {
        if (hostApi) hostApi.showToast('Нет зелий (нужно 50 золота или победить монстра)!', 'violet');
        return;
      }
    }
    mm.potions -= 1;
    player.hp = Math.min(stats.maxHp, player.hp + Math.round(stats.maxHp * 0.55));
    player.mp = Math.min(stats.maxMp, player.mp + Math.round(stats.maxMp * 0.45));
    if (Audio.playPotion) Audio.playPotion();
    spawnParticles(player.x, 1.8, player.z, '#4ADE80', 18);
    addPopup(player.x, 3.0, player.z, '+ЗЕЛЬЕ HP/MP', '#4ADE80');
    hostApi.scheduleSave();
    updateHud();
  }

  function toggleMount() {
    if (!active) return;
    const mm = getMmoState();
    mm.mountActive = !mm.mountActive;
    if (Audio.playClick) Audio.playClick();
    const mDef = Data.getMountDef(mm.equippedMountId);
    spawnParticles(player.x, 1.5, player.z, mDef.accent, 14);
    if (hostApi) {
      hostApi.showToast(mm.mountActive ? `Маунт призван: ${mDef.name}` : 'Маунт отозван', 'violet');
      hostApi.scheduleSave();
    }
    updateHud();
  }

  function triggerDash() {
    if (!active || player.dashCd > 0) return;
    player.dashTimer = 1.4;
    player.dashCd = 3.2;
    if (Audio.playBoost) Audio.playBoost();
    spawnParticles(player.x, 1.2, player.z, '#22D3EE', 14);
  }

  /* ==================== SUB-MODAL (580 ITEMS / 23 WEAPONS / 15 MOUNTS / WORLD MAP) ==================== */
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

  function autoEquipBestItems() {
    const mm = getMmoState();
    const slots = ['weapon', 'helmet', 'armor', 'boots', 'shield', 'ring', 'amulet', 'relic'];
    let changed = 0;
    slots.forEach(sl => {
      let bestItem = null;
      mm.ownedItemIds.forEach(id => {
        const it = Data.getItemById(id);
        if (it && it.slot === sl && it.reqLevel <= mm.level) {
          if (!bestItem || it.power > bestItem.power) bestItem = it;
        }
      });
      if (bestItem && mm.equippedSlots[sl] !== bestItem.id) {
        mm.equippedSlots[sl] = bestItem.id;
        if (sl === 'weapon' && bestItem.weaponTypeId) {
          mm.equippedWeaponTypeId = bestItem.weaponTypeId;
        }
        changed++;
      }
    });
    if (hostApi) {
      hostApi.scheduleSave();
      hostApi.showToast(changed > 0 ? 'Надета лучшая экипировка!' : 'У тебя уже всё лучшее по уровню!', 'gold');
    }
    renderSubModal();
    updateHud();
  }

  function renderSubModal() {
    const body = $('mmorpgSubBody');
    const titleEl = $('mmorpgSubTitle');
    if (!body) return;
    const mm = getMmoState();
    const stats = computeStats();

    const titles = {
      items: 'Снаряжение и Предметы (580)',
      weapons: 'Арсенал: 23 вида оружия',
      mounts: 'Стойло: 15 видов маунтов',
      map: 'Карта Мира (Ур. 1 – 1000)'
    };
    if (titleEl) titleEl.textContent = titles[subModalTab] || 'MMORPG 3D';

    body.replaceChildren();

    // Top summary + tabs
    const tabsRow = document.createElement('div');
    tabsRow.className = 'mmo-sub-tabs';
    [
      ['items', 'Предметы (580)'],
      ['weapons', '23 Оружия'],
      ['mounts', '15 Маунтов'],
      ['map', 'Карта Мира']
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
    summary.textContent = `Ур. ${mm.level}/${Data.MAX_LEVEL} • АТК: ${fmt(stats.atk)} • HP: ${fmt(stats.maxHp)} • ЗАЩ: ${fmt(stats.def)} • Крит: ${stats.crit}% • В коллекции: ${mm.ownedItemIds.length}/580`;
    body.appendChild(summary);

    if (subModalTab === 'items') {
      renderItemsTab(body, mm);
    } else if (subModalTab === 'weapons') {
      renderWeaponsTab(body, mm);
    } else if (subModalTab === 'mounts') {
      renderMountsTab(body, mm);
    } else if (subModalTab === 'map') {
      renderMapTab(body, mm);
    }
  }

  function renderItemsTab(body, mm) {
    const tools = document.createElement('div');
    tools.className = 'mmo-items-tools';

    const searchInp = document.createElement('input');
    searchInp.type = 'text';
    searchInp.placeholder = 'Поиск среди 580 предметов...';
    searchInp.value = itemSearchQuery;
    searchInp.addEventListener('input', e => {
      itemSearchQuery = e.target.value;
      itemPage = 0;
      renderItemsGridOnly();
    });

    const ownedBtn = document.createElement('button');
    ownedBtn.type = 'button';
    ownedBtn.className = 'ps99-mini-btn' + (itemOwnedOnly ? ' active' : '');
    ownedBtn.textContent = itemOwnedOnly ? 'Только мои: ВКЛ' : 'Только мои: ВЫКЛ';
    ownedBtn.addEventListener('click', () => {
      itemOwnedOnly = !itemOwnedOnly;
      itemPage = 0;
      renderSubModal();
    });

    const bestBtn = document.createElement('button');
    bestBtn.type = 'button';
    bestBtn.className = 'btn-game btn-gold';
    bestBtn.textContent = 'Надеть лучшее';
    bestBtn.addEventListener('click', autoEquipBestItems);

    tools.appendChild(searchInp);
    tools.appendChild(ownedBtn);
    tools.appendChild(bestBtn);
    body.appendChild(tools);

    const filters = document.createElement('div');
    filters.className = 'mmo-slot-filters';
    [
      ['all', 'Все'],
      ['weapon', 'Оружие'],
      ['helmet', 'Шлем'],
      ['armor', 'Кираса'],
      ['boots', 'Сапоги'],
      ['shield', 'Щит'],
      ['ring', 'Кольцо'],
      ['amulet', 'Амулет'],
      ['relic', 'Реликвия']
    ].forEach(([slKey, slLabel]) => {
      const fb = document.createElement('button');
      fb.type = 'button';
      fb.className = 'filter-tab' + (itemSlotFilter === slKey ? ' active' : '');
      fb.textContent = slLabel;
      fb.addEventListener('click', () => {
        itemSlotFilter = slKey;
        itemPage = 0;
        renderSubModal();
      });
      filters.appendChild(fb);
    });
    body.appendChild(filters);

    const gridWrap = document.createElement('div');
    gridWrap.id = 'mmoItemsGridHost';
    body.appendChild(gridWrap);

    function renderItemsGridOnly() {
      gridWrap.replaceChildren();
      const q = itemSearchQuery.trim().toLowerCase();
      const ownedSet = new Set(mm.ownedItemIds);
      const filtered = Data.ITEMS_580.filter(it => {
        if (itemSlotFilter !== 'all' && it.slot !== itemSlotFilter) return false;
        if (itemOwnedOnly && !ownedSet.has(it.id)) return false;
        if (q && !it.name.toLowerCase().includes(q) && !it.desc.toLowerCase().includes(q)) return false;
        return true;
      });

      const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
      if (itemPage >= totalPages) itemPage = totalPages - 1;
      const slice = filtered.slice(itemPage * ITEMS_PER_PAGE, (itemPage + 1) * ITEMS_PER_PAGE);

      const grid = document.createElement('div');
      grid.className = 'mmo-sub-grid';

      slice.forEach(it => {
        const owned = ownedSet.has(it.id);
        const equipped = mm.equippedSlots[it.slot] === it.id;
        const card = document.createElement('div');
        card.className = 'mmo-item-card' + (equipped ? ' is-equipped' : owned ? ' is-owned' : '');
        card.style.setProperty('--rar-col', it.color);

        const top = document.createElement('div');
        top.className = 'mmo-item-top';
        const rar = Data.RARITIES[it.rarity] || Data.RARITIES.common;
        const badge = document.createElement('span');
        badge.className = 'mmo-rar-tag';
        badge.style.color = it.color;
        badge.textContent = rar.name;
        const lvReq = document.createElement('span');
        lvReq.className = 'mmo-lv-req';
        lvReq.textContent = 'Ур. ' + it.reqLevel;
        top.appendChild(badge);
        top.appendChild(lvReq);

        const nm = document.createElement('div');
        nm.className = 'mmo-item-name';
        nm.textContent = it.name;

        const statsLine = document.createElement('div');
        statsLine.className = 'mmo-item-stats';
        statsLine.textContent = `+${fmt(it.atkBonus)} АТК • +${fmt(it.hpBonus)} HP • +${fmt(it.defBonus)} ЗАЩ`;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-game ' + (equipped ? 'btn-green' : owned ? 'btn-blue' : 'btn-gold');
        if (equipped) {
          btn.textContent = 'Надето';
          btn.disabled = true;
        } else if (owned) {
          btn.textContent = mm.level >= it.reqLevel ? 'Надеть' : `Нужен Ур.${it.reqLevel}`;
          btn.disabled = mm.level < it.reqLevel;
          btn.addEventListener('click', () => {
            mm.equippedSlots[it.slot] = it.id;
            if (it.slot === 'weapon' && it.weaponTypeId) mm.equippedWeaponTypeId = it.weaponTypeId;
            if (Audio.playClick) Audio.playClick();
            hostApi.scheduleSave();
            updateHud();
            renderSubModal();
          });
        } else {
          btn.textContent = `Купить (${fmt(it.priceGold)} зол.)`;
          btn.addEventListener('click', () => {
            if (mm.gold < it.priceGold) {
              if (hostApi) hostApi.showToast(`Не хватает золота (нужно ${fmt(it.priceGold)})!`, 'violet');
              return;
            }
            mm.gold -= it.priceGold;
            mm.ownedItemIds.push(it.id);
            if (mm.level >= it.reqLevel) {
              mm.equippedSlots[it.slot] = it.id;
              if (it.slot === 'weapon' && it.weaponTypeId) mm.equippedWeaponTypeId = it.weaponTypeId;
            }
            if (Audio.playCoin) Audio.playCoin();
            hostApi.scheduleSave();
            updateHud();
            renderSubModal();
          });
        }

        card.appendChild(top);
        card.appendChild(nm);
        card.appendChild(statsLine);
        card.appendChild(btn);
        grid.appendChild(card);
      });

      gridWrap.appendChild(grid);

      if (totalPages > 1) {
        const pager = document.createElement('div');
        pager.className = 'mmo-pager';
        const prev = document.createElement('button');
        prev.type = 'button';
        prev.className = 'ps99-mini-btn';
        prev.textContent = 'Назад';
        prev.disabled = itemPage <= 0;
        prev.addEventListener('click', () => { itemPage--; renderItemsGridOnly(); });

        const info = document.createElement('span');
        info.textContent = `Стр. ${itemPage + 1} / ${totalPages} (${filtered.length} шт.)`;

        const next = document.createElement('button');
        next.type = 'button';
        next.className = 'ps99-mini-btn';
        next.textContent = 'Дальше';
        next.disabled = itemPage >= totalPages - 1;
        next.addEventListener('click', () => { itemPage++; renderItemsGridOnly(); });

        pager.appendChild(prev);
        pager.appendChild(info);
        pager.appendChild(next);
        gridWrap.appendChild(pager);
      }
    }

    renderItemsGridOnly();
  }

  function renderWeaponsTab(body, mm) {
    const grid = document.createElement('div');
    grid.className = 'mmo-sub-grid';
    const ownedSet = new Set(mm.ownedItemIds);

    Data.WEAPONS_23.forEach((w, idx) => {
      const isActive = mm.equippedWeaponTypeId === w.id;
      const card = document.createElement('div');
      card.className = 'mmo-item-card' + (isActive ? ' is-equipped' : '');
      card.style.setProperty('--rar-col', w.color);

      const top = document.createElement('div');
      top.className = 'mmo-item-top';
      const num = document.createElement('span');
      num.className = 'mmo-rar-tag';
      num.style.color = w.accent;
      num.textContent = `#${idx + 1} • ${w.category}`;
      const rng = document.createElement('span');
      rng.className = 'mmo-lv-req';
      rng.textContent = `Дальн. ${w.range}м`;
      top.appendChild(num);
      top.appendChild(rng);

      const nm = document.createElement('div');
      nm.className = 'mmo-item-name';
      nm.textContent = w.name;

      const statsLine = document.createElement('div');
      statsLine.className = 'mmo-item-stats';
      statsLine.textContent = `Урон x${w.atkMul.toFixed(2)} • Крит +${w.critBonus}% • Скор. x${w.speed.toFixed(2)}`;

      const desc = document.createElement('div');
      desc.className = 'mmo-item-desc';
      desc.textContent = w.desc;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-game ' + (isActive ? 'btn-green' : 'btn-blue');
      btn.textContent = isActive ? 'В руках' : 'Взять стиль';
      btn.disabled = isActive;
      btn.addEventListener('click', () => {
        mm.equippedWeaponTypeId = w.id;
        // Auto-equip strongest owned weapon of this type if eligible
        let best = null;
        Data.ITEMS_580.forEach(it => {
          if (it.slot === 'weapon' && it.weaponTypeId === w.id && ownedSet.has(it.id) && it.reqLevel <= mm.level) {
            if (!best || it.power > best.power) best = it;
          }
        });
        if (best) mm.equippedSlots.weapon = best.id;
        if (Audio.playClick) Audio.playClick();
        hostApi.scheduleSave();
        updateHud();
        renderSubModal();
        if (hostApi) hostApi.showToast(`Выбрано оружие: ${w.name}`, 'gold');
      });

      card.appendChild(top);
      card.appendChild(nm);
      card.appendChild(statsLine);
      card.appendChild(desc);
      card.appendChild(btn);
      grid.appendChild(card);
    });
    body.appendChild(grid);
  }

  function renderMountsTab(body, mm) {
    const grid = document.createElement('div');
    grid.className = 'mmo-sub-grid';

    Data.MOUNTS_15.forEach((m, idx) => {
      const owned = mm.ownedMounts.includes(m.id);
      const equipped = mm.equippedMountId === m.id;
      const card = document.createElement('div');
      card.className = 'mmo-item-card' + (equipped ? ' is-equipped' : owned ? ' is-owned' : '');
      card.style.setProperty('--rar-col', m.accent);

      const top = document.createElement('div');
      top.className = 'mmo-item-top';
      const num = document.createElement('span');
      num.className = 'mmo-rar-tag';
      num.style.color = m.accent;
      num.textContent = `Маунт #${idx + 1}`;
      const lv = document.createElement('span');
      lv.className = 'mmo-lv-req';
      lv.textContent = `Ур. ${m.reqLevel}+`;
      top.appendChild(num);
      top.appendChild(lv);

      const nm = document.createElement('div');
      nm.className = 'mmo-item-name';
      nm.textContent = m.name;

      const spd = document.createElement('div');
      spd.className = 'mmo-item-stats';
      spd.textContent = `Скорость x${m.speedMul.toFixed(2)}`;

      const desc = document.createElement('div');
      desc.className = 'mmo-item-desc';
      desc.textContent = m.desc;

      card.appendChild(top);
      card.appendChild(nm);
      card.appendChild(spd);
      card.appendChild(desc);

      if (equipped) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-game btn-green';
        btn.textContent = mm.mountActive ? 'Активен сейчас' : 'Выбран (нажми Маунт)';
        btn.addEventListener('click', () => {
          mm.mountActive = true;
          closeSubModal();
          updateHud();
        });
        card.appendChild(btn);
      } else if (owned) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-game btn-blue';
        btn.textContent = 'Оседлать';
        btn.addEventListener('click', () => {
          mm.equippedMountId = m.id;
          mm.mountActive = true;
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
        buyGold.textContent = `${fmt(m.costGold)} зол.`;
        buyGold.addEventListener('click', () => {
          if (mm.level < m.reqLevel) {
            if (hostApi) hostApi.showToast(`Нужен уровень ${m.reqLevel} (или купи за Айсики)!`, 'violet');
            return;
          }
          if (mm.gold < m.costGold) {
            if (hostApi) hostApi.showToast(`Нужно ${fmt(m.costGold)} золота!`, 'violet');
            return;
          }
          mm.gold -= m.costGold;
          mm.ownedMounts.push(m.id);
          mm.equippedMountId = m.id;
          mm.mountActive = true;
          if (Audio.playCoin) Audio.playCoin();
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

  function renderMapTab(body, mm) {
    const mapWrap = document.createElement('div');
    mapWrap.className = 'mmo-world-map-wrap';
    const cv = document.createElement('canvas');
    cv.width = 420;
    cv.height = 300;
    cv.className = 'mmo-world-map-canvas';
    mapWrap.appendChild(cv);

    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const cx = w / 2, cy = h / 2;
    const sc = Math.min(w, h) / (W3D.WORLD_RADIUS * 2.15);

    ctx.fillStyle = '#072A4D';
    ctx.fillRect(0, 0, w, h);
    ctx.beginPath();
    ctx.arc(cx, cy, W3D.WORLD_RADIUS * sc, 0, Math.PI * 2);
    ctx.fillStyle = '#153F2B';
    ctx.fill();

    Data.ZONES_MMO.forEach(z => {
      const zx = cx + z.cx * sc;
      const zy = cy + z.cz * sc;
      if (z.id > 1) {
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(zx, zy);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(zx, zy, z.r * sc * 0.65, 0, Math.PI * 2);
      ctx.fillStyle = z.col + '55';
      ctx.fill();
      ctx.strokeStyle = z.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 10px Rubik, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`#${z.id} ${z.minLv}-${z.maxLv}`, zx, zy + 3);
    });

    // Player dot
    ctx.beginPath();
    ctx.arc(cx + player.x * sc, cy + player.z * sc, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    cv.style.cursor = 'pointer';
    cv.title = 'Нажми на зону на карте для телепорта';
    cv.addEventListener('click', e => {
      const rect = cv.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * w;
      const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * h;
      let nearest = null;
      let bestD = Infinity;
      Data.ZONES_MMO.forEach(z => {
        const zx = cx + z.cx * sc;
        const zy = cy + z.cz * sc;
        const d = Math.hypot(px - zx, py - zy);
        if (d < Math.max(24, z.r * sc * 0.85) && d < bestD) {
          bestD = d;
          nearest = z;
        }
      });
      if (nearest) {
        if (Audio.playClick) Audio.playClick();
        teleportToZone(nearest.id);
        closeSubModal();
      }
    });

    body.appendChild(mapWrap);

    const list = document.createElement('div');
    list.className = 'mmo-zones-list';
    Data.ZONES_MMO.forEach(z => {
      const row = document.createElement('div');
      row.className = 'mmo-zone-row' + (mm.zoneId === z.id ? ' active' : '');

      const info = document.createElement('div');
      info.className = 'mmo-zone-info';
      const title = document.createElement('strong');
      title.textContent = `${z.id}. ${z.name}`;
      const meta = document.createElement('small');
      meta.textContent = `Уровень ${z.minLv}–${z.maxLv} • Враг: ${z.mobName} • Босс: ${z.bossName}`;
      info.appendChild(title);
      info.appendChild(meta);

      const tpBtn = document.createElement('button');
      tpBtn.type = 'button';
      tpBtn.className = 'btn-game btn-blue';
      tpBtn.textContent = 'Телепорт';
      tpBtn.addEventListener('click', () => {
        if (Audio.playClick) Audio.playClick();
        teleportToZone(z.id);
        closeSubModal();
      });

      row.appendChild(info);
      row.appendChild(tpBtn);
      list.appendChild(row);
    });
    body.appendChild(list);
  }

  /* ==================== HUD & INPUTS ==================== */
  function updateHud() {
    if (!hostApi) return;
    const mm = getMmoState();
    const stats = computeStats();
    player.maxHp = stats.maxHp;
    player.maxMp = stats.maxMp;
    if (player.hp > player.maxHp) player.hp = player.maxHp;
    if (player.mp > player.maxMp) player.mp = player.maxMp;

    const req = Data.xpForLevel(mm.level);
    const zone = detectCurrentZone();
    mm.zoneId = zone.id;

    if ($('mmoHeroLevel')) $('mmoHeroLevel').textContent = `Ур. ${mm.level} / ${Data.MAX_LEVEL}`;
    if ($('mmoZoneName')) $('mmoZoneName').textContent = `${zone.name} (${zone.minLv}–${zone.maxLv})`;
    if ($('mmoHpText')) $('mmoHpText').textContent = `${fmt(player.hp)} / ${fmt(player.maxHp)}`;
    if ($('mmoHpFill')) $('mmoHpFill').style.width = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100)) + '%';
    if ($('mmoMpText')) $('mmoMpText').textContent = `${fmt(player.mp)} / ${fmt(player.maxMp)}`;
    if ($('mmoMpFill')) $('mmoMpFill').style.width = Math.max(0, Math.min(100, (player.mp / Math.max(1, player.maxMp)) * 100)) + '%';
    if ($('mmoXpFill')) {
      const pct = mm.level >= Data.MAX_LEVEL ? 100 : Math.min(100, (mm.xp / Math.max(1, req)) * 100);
      $('mmoXpFill').style.width = pct + '%';
    }
    if ($('mmoGoldVal')) $('mmoGoldVal').textContent = fmt(mm.gold);
    if ($('mmoAisiki')) $('mmoAisiki').textContent = fmt(hostApi.getAisiki());
    if ($('mmoMountLabel')) $('mmoMountLabel').textContent = mm.mountActive ? 'Слезть' : 'Маунт';
    if ($('mmoPotionCount')) $('mmoPotionCount').textContent = String(mm.potions || 0);
    if ($('mmoWeaponLabel')) $('mmoWeaponLabel').textContent = stats.weaponType.name;

    const targetBar = $('mmoTargetBar');
    if (targetBar) {
      const tm = targetMobUid ? mobs.find(m => m.uid === targetMobUid && m.respawnTimer <= 0 && m.hp > 0) : null;
      if (tm) {
        targetBar.classList.remove('hidden');
        if ($('mmoTargetName')) $('mmoTargetName').textContent = `${tm.isBoss ? '[БОСС] ' : ''}${tm.name} • Ур. ${tm.level}`;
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
    let best = null;
    let bestDist = 72;
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      if (m.respawnTimer > 0 || m.hp <= 0) continue;
      const p = renderer.projectToScreen(m.x, 1.5, m.z);
      if (!p || !p.visible) continue;
      const d = Math.hypot(p.x - sx, p.y - sy);
      if (d < bestDist) {
        bestDist = d;
        best = m;
      }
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

    if ($('btnMmoBack')) $('btnMmoBack').addEventListener('click', () => {
      if (Audio.playClick) Audio.playClick();
      hostApi.returnToHub();
    });
    if ($('btnMmoOpenOnline')) $('btnMmoOpenOnline').addEventListener('click', () => {
      if (Audio.playClick) Audio.playClick();
      hostApi.openOnlineModal();
    });
    if ($('btnMmoHudSettings')) $('btnMmoHudSettings').addEventListener('click', () => {
      if (Audio.playClick) Audio.playClick();
      if (window.HudEditor) window.HudEditor.openEditor('mmorpg', 'mmorpg');
    });

    if ($('btnMmoOpenItems')) $('btnMmoOpenItems').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('items'); });
    if ($('btnMmoOpenWeapons')) $('btnMmoOpenWeapons').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('weapons'); });
    if ($('btnMmoOpenMounts')) $('btnMmoOpenMounts').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('mounts'); });
    if ($('btnMmoOpenMap')) $('btnMmoOpenMap').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('map'); });
    if ($('btnMmoSubClose')) $('btnMmoSubClose').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); closeSubModal(); });
    if ($('mmorpgSubBackdrop')) $('mmorpgSubBackdrop').addEventListener('click', e => {
      if (e.target === $('mmorpgSubBackdrop')) closeSubModal();
    });

    if ($('btnMmoAttack')) $('btnMmoAttack').addEventListener('click', triggerBasicAttack);
    if ($('btnMmoSkill1')) $('btnMmoSkill1').addEventListener('click', triggerWhirlwindSkill);
    if ($('btnMmoSkill2')) $('btnMmoSkill2').addEventListener('click', triggerMeteorSkill);
    if ($('btnMmoHeal')) $('btnMmoHeal').addEventListener('click', triggerHealPotion);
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
      if (e.code === 'Digit1') triggerWhirlwindSkill();
      if (e.code === 'Digit2') triggerMeteorSkill();
      if (e.code === 'KeyQ') triggerHealPotion();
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
    if (!worldMesh) worldMesh = W3D.buildLargeMap(renderer);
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
  }

  function stop() {
    active = false;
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
    return false;
  }

  function getOnlineSyncPayload() {
    const mm = getMmoState();
    const st = hostApi ? hostApi.getState() : {};
    return {
      x: player.x,
      y: player.y,
      z: player.z,
      yaw: player.yaw,
      petId: 'mmo:' + mm.equippedWeaponTypeId + ':' + mm.level,
      petNeon: mm.mountActive ? 1 : 0,
      heroOutfit: (st.heroStyle && st.heroStyle.outfit) || '#3B82F6',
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

    // 1. Zone Portal Labels
    for (let i = 1; i < Data.ZONES_MMO.length; i++) {
      const z = Data.ZONES_MMO[i];
      if (Math.hypot(z.cx - player.x, z.cz - player.z) > 85) continue;
      const p = renderer.projectToScreen(z.cx, 7.6, z.cz);
      if (!p || !p.visible) continue;
      ctx.font = 'bold 11px Rubik, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10, 18, 46, 0.8)';
      ctx.fillRect(p.x - 68, p.y - 16, 136, 20);
      ctx.strokeStyle = z.accent;
      ctx.strokeRect(p.x - 68, p.y - 16, 136, 20);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`${z.name} (${z.minLv}+)`, p.x, p.y - 2);
    }

    // 2. Mob HP Bars
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      if (m.respawnTimer > 0 || m.hp <= 0) continue;
      if (Math.hypot(m.x - player.x, m.z - player.z) > 78) continue;
      const p = renderer.projectToScreen(m.x, m.isBoss ? 5.6 : 3.2, m.z);
      if (!p || !p.visible) continue;
      const bw = m.isBoss ? 106 : 68;
      const pct = Math.max(0, Math.min(1, m.hp / Math.max(1, m.maxHp)));
      ctx.fillStyle = 'rgba(10, 15, 36, 0.84)';
      ctx.fillRect(p.x - bw / 2, p.y - 22, bw, 18);
      ctx.strokeStyle = m.uid === targetMobUid ? '#FACC15' : (m.isBoss ? '#E879F9' : 'rgba(148,163,184,0.45)');
      ctx.strokeRect(p.x - bw / 2, p.y - 22, bw, 18);

      ctx.fillStyle = m.isBoss ? '#E879F9' : '#EF4444';
      ctx.fillRect(p.x - bw / 2 + 2, p.y - 9, (bw - 4) * pct, 4);

      ctx.font = 'bold 10px Rubik, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = m.isBoss ? '#FEF08A' : '#F8FAFC';
      ctx.fillText(`Ур.${m.level} ${m.name}`, p.x, p.y - 12);
    }

    // 3. Remote MMORPG Players
    if (Array.isArray(remoteList)) {
      remoteList.forEach(rp => {
        const ri = remoteInterp[rp.player_id];
        if (!ri) return;
        const p = renderer.projectToScreen(ri.x, ri.y + 3.1, ri.z);
        if (!p || !p.visible) return;
        const nameTxt = String(rp.nickname || 'Игрок').slice(0, 20);
        ctx.font = 'bold 11px Rubik, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(10, 18, 46, 0.78)';
        const tw = Math.max(60, ctx.measureText(nameTxt).width + 14);
        ctx.fillRect(p.x - tw / 2, p.y - 16, tw, 17);
        ctx.fillStyle = '#7DD3FC';
        ctx.fillText(nameTxt, p.x, p.y - 4);
      });
    }

    // 4. Floating Damage & Loot Popups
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
    const mm = getMmoState();
    const stats = computeStats();
    const mountDef = Data.getMountDef(mm.equippedMountId);

    // Cooldowns & Regen
    if (player.attackCd > 0) player.attackCd = Math.max(0, player.attackCd - dt);
    if (player.skill1Cd > 0) player.skill1Cd = Math.max(0, player.skill1Cd - dt);
    if (player.skill2Cd > 0) player.skill2Cd = Math.max(0, player.skill2Cd - dt);
    if (player.dashTimer > 0) player.dashTimer = Math.max(0, player.dashTimer - dt);
    if (player.dashCd > 0) player.dashCd = Math.max(0, player.dashCd - dt);
    if (player.swingTimer > 0) player.swingTimer = Math.max(0, player.swingTimer - dt);
    if (player.aoeFxTimer > 0) player.aoeFxTimer = Math.max(0, player.aoeFxTimer - dt);
    if (player.inCombatTimer > 0) player.inCombatTimer = Math.max(0, player.inCombatTimer - dt);

    player.mp = Math.min(stats.maxMp, player.mp + stats.maxMp * 0.08 * dt);
    if (player.inCombatTimer <= 0) {
      player.hp = Math.min(stats.maxHp, player.hp + stats.maxHp * 0.06 * dt);
    }

    // Skill Cooldown labels
    if ($('mmoSkill1Cd')) $('mmoSkill1Cd').textContent = player.skill1Cd > 0 ? Math.ceil(player.skill1Cd) + 'с' : 'Вихрь';
    if ($('mmoSkill2Cd')) $('mmoSkill2Cd').textContent = player.skill2Cd > 0 ? Math.ceil(player.skill2Cd) + 'с' : 'Метеор';

    // Movement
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

    const rFrom0 = Math.hypot(player.x, player.z);
    if (rFrom0 > W3D.WORLD_RADIUS - 6) {
      player.x = (player.x / rFrom0) * (W3D.WORLD_RADIUS - 6);
      player.z = (player.z / rFrom0) * (W3D.WORLD_RADIUS - 6);
    }

    // Mobs AI & Combat
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.respawnTimer > 0) {
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) {
          m.respawnTimer = 0;
          m.hp = m.maxHp;
          m.x = m.homeX;
          m.z = m.homeZ;
        }
        continue;
      }

      const dPlayer = Math.hypot(player.x - m.x, player.z - m.z);
      const dHome = Math.hypot(m.x - m.homeX, m.z - m.homeZ);

      if (dPlayer < 22 && dHome < 42) {
        const dx = player.x - m.x, dz = player.z - m.z;
        const d = Math.hypot(dx, dz) || 1;
        m.yaw = Math.atan2(dx, dz);
        if (d > (m.isBoss ? 3.8 : 2.9)) {
          const mSpd = m.isBoss ? 8.0 : 6.8;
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
              player.hp = stats.maxHp;
              player.mp = stats.maxMp;
              player.x = 0;
              player.z = 8;
              if (hostApi) hostApi.showToast('Герой восстановлен в Светлой Цитадели!', 'violet');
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
    if (hudTick > 0.25) {
      hudTick = 0;
      updateHud();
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
    renderer.drawMesh(worldMesh, matWorld);

    // Draw Mount + Hero + 3D Weapon
    const shadowMesh = hostApi.getShadowMesh();
    if (shadowMesh) {
      Mat4.fromTRS(matTemp, player.x, 0.34, player.z, 0, 0, 0, mm.mountActive ? 1.5 : 1.0, 1, mm.mountActive ? 1.5 : 1.0);
      renderer.drawMesh(shadowMesh, matTemp);
    }

    let heroY = player.y;
    if (mm.mountActive) {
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

    const heroMeshes = hostApi.getHeroMeshes();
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

      // 3D Weapon attached directly to right hand (heroLimbsA)
      const wMesh = getWeaponMesh(mm.equippedWeaponTypeId);
      Mat4.fromTRS(matChild, 0.56, 0.85, 0.28, 1.15, 0, 0, 1.05, 1.05, 1.05);
      Mat4.multiply(matWep, matHA, matChild);
      renderer.drawMesh(wMesh, matWep);
    }

    // AoE Ring FX
    if (player.aoeFxTimer > 0 && mobMeshes && mobMeshes.aoeRing) {
      const s = player.aoeFxScale * (1.25 - player.aoeFxTimer);
      Mat4.fromTRS(matTemp, player.aoeFxX, 0.45, player.aoeFxZ, 0, timeSec * 7, 0, s, 1, s);
      renderer.drawMesh(mobMeshes.aoeRing, matTemp, 1, '#38BDF8');
    }

    // Mobs & Target Indicator
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      if (m.respawnTimer > 0 || m.hp <= 0) continue;
      if (Math.hypot(m.x - player.x, m.z - player.z) > 95) continue;
      const mesh = mobMeshes[m.kind] || mobMeshes.slime;
      if (shadowMesh) {
        Mat4.fromTRS(matTemp, m.x, 0.33, m.z, 0, 0, 0, m.scale * 1.1, 1, m.scale * 1.1);
        renderer.drawMesh(shadowMesh, matTemp);
      }
      const bob = m.kind === 'slime' ? Math.abs(Math.sin(timeSec * 3.5 + i)) * 0.25 : 0;
      Mat4.fromTRS(matTemp, m.x, 0.34 + bob, m.z, 0, m.yaw, 0, m.scale, m.scale, m.scale);
      renderer.drawMesh(mesh, matTemp, m.hitFlash > 0 ? 1 : (m.isBoss ? 1 : 0), m.hitFlash > 0 ? '#FFFFFF' : '#E879F9');

      if (m.uid === targetMobUid && mobMeshes.targetRing) {
        Mat4.fromTRS(matTemp, m.x, 0.36, m.z, 0, timeSec * 2.5, 0, m.scale, 1, m.scale);
        renderer.drawMesh(mobMeshes.targetRing, matTemp, 1, '#EF4444');
      }
    }

    // Remote MMORPG Players
    const st = hostApi.getState();
    const remoteList = Online ? Online.getRemotePlayers(st.playerId).filter(rp => rp.game_mode === 'mmorpg') : [];
    if (Online && Online.stepRemoteInterp) {
      Online.stepRemoteInterp(remoteInterp, remoteList, dt, {
        minX: -300, maxX: 300, minY: 0.25, maxY: 30, minZ: -300, maxZ: 300,
        maxSpeed: 75, teleportDist: 60, smoothRate: 12, yawRate: 12
      });
    }
    for (let i = 0; i < remoteList.length; i++) {
      const rp = remoteList[i];
      const ri = remoteInterp[rp.player_id];
      if (!ri) continue;
      const rHero = hostApi.getRemoteHeroRig(rp.hero_outfit, rp.hero_hat);
      if (shadowMesh) {
        Mat4.fromTRS(matTemp, ri.x, 0.33, ri.z, 0, 0, 0, 1, 1, 1);
        renderer.drawMesh(shadowMesh, matTemp);
      }
      Mat4.fromTRS(matTemp, ri.x, ri.y, ri.z, 0, ri.yaw, 0, 1, 1, 1);
      renderer.drawMesh(rHero.heroMesh, matTemp);
      renderer.drawMesh(rHero.heroLimbsA, matTemp);
      renderer.drawMesh(rHero.heroLimbsB, matTemp);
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
