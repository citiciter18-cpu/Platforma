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

  let minimapZoom = 1.0;
  let minimapTick = 0;

  let worldMesh = null;
  let mobMeshes = null;
  const heroRigCache = {};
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
  let camPitch = 0.44;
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

  function getPlayerGearConfig(mm, st) {
    const slots = mm.equippedSlots || {};
    const armorItem = slots.armor ? Data.getItemById(slots.armor) : null;
    const helmItem = slots.helmet ? Data.getItemById(slots.helmet) : null;
    const shieldItem = slots.shield ? Data.getItemById(slots.shield) : null;
    const wepType = Data.getWeaponType(mm.equippedWeaponTypeId);
    const baseOutfit = (st && st.heroStyle && st.heroStyle.outfit) || '#1D4ED8';
    return {
      armorColor: armorItem ? armorItem.color : baseOutfit,
      trimColor: wepType ? wepType.color : '#38BDF8',
      helmColor: helmItem ? helmItem.color : null,
      shieldColor: shieldItem ? shieldItem.color : null
    };
  }

  function getMmoHeroRig(gearConfig) {
    const renderer = hostApi.getRenderer();
    const cfg = gearConfig || {};
    const key = [cfg.armorColor || '', cfg.trimColor || '', cfg.helmColor || '', cfg.shieldColor || ''].join('|');
    if (!heroRigCache[key]) {
      const ks = Object.keys(heroRigCache);
      if (ks.length > 16) delete heroRigCache[ks[0]];
      heroRigCache[key] = W3D.buildMmoHeroRig(renderer, cfg);
    }
    return heroRigCache[key];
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
    const rad = isBoss ? zone.r * 0.30 : zone.r * (0.36 + (idx % 2) * 0.22);
    const sx = zone.cx + Math.cos(ang) * rad;
    const sz = zone.cz + Math.sin(ang) * rad;
    const kind = isBoss ? (zone.bossKind || zone.mobKind) : zone.mobKind;
    return {
      uid: 'mob_' + zone.id + '_' + (isBoss ? 'boss' : idx),
      zoneId: zone.id,
      kind,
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
      scale: isBoss ? (kind === 'dragon_boss' ? 1.35 : 1.55) : 1.0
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
    drawMinimap();
    if (hostApi) hostApi.showToast('Телепорт: ' + z.name + ' (Ур. ' + z.minLv + '–' + z.maxLv + ')', 'gold');
  }

  function grantRewardsFromMob(mob) {
    const mm = getMmoState();
    mm.kills = (mm.kills || 0) + 1;
    if (mob.isBoss) mm.bossKills = (mm.bossKills || 0) + 1;
    mm.gold += mob.goldReward;
    mm.xp += mob.xpReward;
    addPopup(mob.x, 3.6, mob.z, `+${fmt(mob.goldReward)} зол. • +${fmt(mob.xpReward)} XP`, '#FDE047');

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
    player.hp = Math.min(stats.maxHp, player.hp + Math.round(stats.maxHp * 0.60));
    player.mp = Math.min(stats.maxMp, player.mp + Math.round(stats.maxMp * 0.25));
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
    player.mp = Math.min(stats.maxMp, player.mp + Math.round(stats.maxMp * 0.70));
    player.hp = Math.min(stats.maxHp, player.hp + Math.round(stats.maxHp * 0.20));
    if (Audio.playPotion) Audio.playPotion();
    spawnParticles(player.x, 1.8, player.z, '#0EA5E9', 18);
    addPopup(player.x, 3.0, player.z, '+ЗЕЛЬЕ MP', '#38BDF8');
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
      relic: `<svg viewBox="0 0 48 48"><polygon points="24,5 40,24 24,43 8,24" fill="${c}" stroke="#FFFFFF" stroke-width="2"/><circle cx="24" cy="24" r="6" fill="#FDE047"/></svg>`
    };
    return svgMap[item.slot] || svgMap.relic;
  }

  function getMountSvg(mDef) {
    const c = mDef.color || '#B45309';
    const a = mDef.accent || '#FDE68A';
    const bt = mDef.bodyType || 'horse';
    const hasWings = bt === 'dragon' || bt === 'wyvern' || bt === 'gryphon' || bt === 'phoenix';
    const hasHorn = bt === 'unicorn' || bt === 'phantom' || bt === 'stag';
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
    const armorCol = slots.armor ? Data.getItemById(slots.armor).color : '#1D4ED8';
    const helmCol = slots.helmet ? Data.getItemById(slots.helmet).color : null;
    const shieldCol = slots.shield ? Data.getItemById(slots.shield).color : null;
    const wType = Data.getWeaponType(mm.equippedWeaponTypeId);
    const wepCol = wType ? wType.color : '#38BDF8';
    return `
      <svg viewBox="0 0 110 130" aria-hidden="true">
        <ellipse cx="55" cy="118" rx="34" ry="6" fill="#38BDF8" opacity="0.24"/>
        <!-- Cape -->
        <path d="M35 46l-8 54h56l-8-54z" fill="#1E3A8A" stroke="#38BDF8" stroke-width="1.4"/>
        <!-- Legs & Boots -->
        <rect x="40" y="82" width="11" height="28" rx="4" fill="#0F172A" stroke="#94A3B8" stroke-width="1.4"/>
        <rect x="59" y="82" width="11" height="28" rx="4" fill="#0F172A" stroke="#94A3B8" stroke-width="1.4"/>
        <!-- Armor Chest -->
        <path d="M34 44h42l-4 40H38z" fill="${armorCol}" stroke="#BAE6FD" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="55,52 61,60 55,68 49,60" fill="#38BDF8" stroke="#FFFFFF" stroke-width="1.2"/>
        <!-- Arms -->
        <rect x="23" y="46" width="11" height="30" rx="5" fill="${armorCol}" stroke="#BAE6FD" stroke-width="1.5"/>
        <rect x="76" y="46" width="11" height="30" rx="5" fill="${armorCol}" stroke="#BAE6FD" stroke-width="1.5"/>
        <!-- Sword in Right Hand -->
        <path d="M84 68l20-34 3-3-3 6-16 34z" fill="${wepCol}" stroke="#FFFFFF" stroke-width="1.8"/>
        <path d="M77 65l12 7" stroke="#FACC15" stroke-width="3" stroke-linecap="round"/>
        <!-- Shield in Left Hand -->
        ${shieldCol ? `<path d="M18 52l14 4v14c0 9-6 14-14 16-8-2-14-7-14-16V56l14-4z" fill="${shieldCol}" stroke="#FACC15" stroke-width="2"/>` : ''}
        <!-- Head + Hair / Helmet -->
        <circle cx="55" cy="28" r="14" fill="#FDE1C3"/>
        ${helmCol
          ? `<path d="M40 27c0-10 6-16 15-16s15 6 15 16v8l-6-3H46l-6 3v-8z" fill="${helmCol}" stroke="#FFFFFF" stroke-width="1.8"/><rect x="49" y="21" width="12" height="10" rx="2" fill="#0F172A"/><path d="M55 7v5" stroke="#FACC15" stroke-width="3" stroke-linecap="round"/>`
          : `<path d="M38 26c0-11 7-18 17-18s17 7 17 18l-4-6-6 3-7-6-7 6-6-3z" fill="#0F172A" stroke="#38BDF8" stroke-width="1.2"/>`}
        <rect x="47" y="25" width="4" height="4" rx="1" fill="#38BDF8"/>
        <rect x="59" y="25" width="4" height="4" rx="1" fill="#38BDF8"/>
      </svg>`;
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
      items: 'Инвентарь и Снаряжение (580)',
      weapons: 'Арсенал: 23 вида оружия',
      mounts: 'Стойло: 15 видов маунтов',
      map: 'Карта Мира (Ур. 1 – 1000)'
    };
    if (titleEl) titleEl.textContent = titles[subModalTab] || 'MMORPG 3D';

    body.replaceChildren();

    const tabsRow = document.createElement('div');
    tabsRow.className = 'mmo-sub-tabs';
    [
      ['items', 'Инвентарь (580)'],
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
    summary.textContent = `Ур. ${mm.level}/${Data.MAX_LEVEL} • АТК: ${fmt(stats.atk)} • HP: ${fmt(stats.maxHp)} • ЗАЩ: ${fmt(stats.def)} • Крит: ${stats.crit}% • Золото: ${fmt(mm.gold)} • Предметов: ${mm.ownedItemIds.length}/580`;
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
    // Rucoy-style Paperdoll Equipment Preview + 580-item grid
    const equipShell = document.createElement('div');
    equipShell.className = 'mmo-equip-shell';

    const leftCol = document.createElement('div');
    leftCol.className = 'mmo-doll-col';
    const rightCol = document.createElement('div');
    rightCol.className = 'mmo-doll-col';

    const makeSlotBox = (slotKey, label) => {
      const itemId = mm.equippedSlots && mm.equippedSlots[slotKey];
      const item = itemId ? Data.getItemById(itemId) : null;
      const box = document.createElement('button');
      box.type = 'button';
      box.className = 'mmo-doll-slot' + (itemSlotFilter === slotKey ? ' active' : '');
      box.title = item ? `${item.name} (+${fmt(item.atkBonus)} АТК / +${fmt(item.hpBonus)} HP)` : `Слот: ${label}`;
      if (item) {
        box.style.borderColor = item.color;
        box.innerHTML = getMmoItemSvg(item);
      } else {
        box.innerHTML = Icons.get(slotKey) || '';
      }
      const cap = document.createElement('span');
      cap.textContent = label;
      box.appendChild(cap);
      box.addEventListener('click', () => {
        if (Audio.playClick) Audio.playClick();
        itemSlotFilter = itemSlotFilter === slotKey ? 'all' : slotKey;
        itemPage = 0;
        renderSubModal();
      });
      return box;
    };

    [
      ['helmet', 'Шлем'],
      ['armor', 'Кираса'],
      ['boots', 'Сапоги'],
      ['shield', 'Щит']
    ].forEach(([k, l]) => leftCol.appendChild(makeSlotBox(k, l)));

    [
      ['weapon', 'Оружие'],
      ['ring', 'Кольцо'],
      ['amulet', 'Амулет'],
      ['relic', 'Реликвия']
    ].forEach(([k, l]) => rightCol.appendChild(makeSlotBox(k, l)));

    const centerDoll = document.createElement('div');
    centerDoll.className = 'mmo-doll-stage';
    centerDoll.innerHTML = getHeroPaperdollSvg(mm);
    const dollSub = document.createElement('div');
    dollSub.className = 'mmo-doll-sub';
    dollSub.textContent = Data.getWeaponType(mm.equippedWeaponTypeId).name;
    centerDoll.appendChild(dollSub);

    equipShell.appendChild(leftCol);
    equipShell.appendChild(centerDoll);
    equipShell.appendChild(rightCol);
    body.appendChild(equipShell);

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

        const artRow = document.createElement('div');
        artRow.className = 'mmo-item-art-row';
        const artBox = document.createElement('div');
        artBox.className = 'mmo-item-svg';
        artBox.innerHTML = getMmoItemSvg(it);
        const nm = document.createElement('div');
        nm.className = 'mmo-item-name';
        nm.textContent = it.name;
        artRow.appendChild(artBox);
        artRow.appendChild(nm);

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
        card.appendChild(artRow);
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

      const artStage = document.createElement('div');
      artStage.className = 'mmo-weapon-stage';
      artStage.innerHTML = getWeaponSvg(w, w.color);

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
      card.appendChild(artStage);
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

      const artStage = document.createElement('div');
      artStage.className = 'mmo-weapon-stage';
      artStage.innerHTML = getMountSvg(m);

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
      card.appendChild(artStage);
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
    cv.width = 460;
    cv.height = 310;
    cv.className = 'mmo-world-map-canvas';
    mapWrap.appendChild(cv);

    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const cx = w / 2, cy = h / 2;
    const sc = Math.min(w, h) / (W3D.WORLD_RADIUS * 2.15);

    // Sea background
    const seaGrad = ctx.createLinearGradient(0, 0, 0, h);
    seaGrad.addColorStop(0, '#0284C7');
    seaGrad.addColorStop(1, '#075985');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, w, h);

    // Sand shore & lush green RPG continent
    ctx.beginPath();
    ctx.arc(cx, cy, (W3D.WORLD_RADIUS + 10) * sc, 0, Math.PI * 2);
    ctx.fillStyle = '#FDE68A';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, W3D.WORLD_RADIUS * sc, 0, Math.PI * 2);
    ctx.fillStyle = '#228B22';
    ctx.fill();

    // River ring around Central Town
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 42 * sc, 0, Math.PI * 2);
    ctx.stroke();

    // Roads between towns & regions
    Data.ZONES_MMO.forEach(z => {
      const zx = cx + z.cx * sc;
      const zy = cy + z.cz * sc;
      if (z.id > 1) {
        ctx.strokeStyle = '#D6D3D1';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(zx, zy);
        ctx.stroke();
      }
    });

    // Zone territories & color-coded RPG markers (Город / Обычная зона / ПвП зона)
    Data.ZONES_MMO.forEach(z => {
      const zx = cx + z.cx * sc;
      const zy = cy + z.cz * sc;
      const zType = z.zoneType || 'normal';
      const pinCol = zType === 'town' ? '#0EA5E9' : zType === 'pvp' ? '#EF4444' : '#22C55E';

      ctx.beginPath();
      ctx.arc(zx, zy, z.r * sc * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = z.col + '48';
      ctx.fill();
      ctx.strokeStyle = pinCol;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Label pill
      const tagText = z.townName || z.name;
      ctx.font = 'bold 9.5px Rubik, sans-serif';
      const tw = Math.min(110, Math.max(46, ctx.measureText(tagText).width + 12));
      ctx.fillStyle = 'rgba(10, 17, 40, 0.88)';
      ctx.fillRect(zx - tw / 2, zy - 9, tw, 18);
      ctx.strokeStyle = pinCol;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(zx - tw / 2, zy - 9, tw, 18);
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.fillText(tagText, zx, zy + 3);
    });

    // Player golden star dot
    ctx.beginPath();
    ctx.arc(cx + player.x * sc, cy + player.z * sc, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Legend Box (Город / Обычная зона / ПвП зона)
    ctx.fillStyle = 'rgba(10, 17, 40, 0.90)';
    ctx.fillRect(8, h - 58, 122, 50);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(8, h - 58, 122, 50);
    [
      ['#0EA5E9', 'Город', h - 43],
      ['#22C55E', 'Обычная зона', h - 29],
      ['#EF4444', 'ПвП зона', h - 15]
    ].forEach(([col, lbl, ly]) => {
      ctx.beginPath();
      ctx.arc(19, ly - 3, 4, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = 'bold 10px Rubik, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, 29, ly);
    });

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
        if (d < Math.max(26, z.r * sc * 0.85) && d < bestD) {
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
      const zLbl = z.zoneType === 'town' ? 'Город' : z.zoneType === 'pvp' ? 'ПвП зона' : 'Обычная зона';
      title.textContent = `${z.id}. ${z.name} [${zLbl}]`;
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

  /* ==================== LIVE RUCOY-STYLE MINIMAP ==================== */
  function drawMinimap() {
    const cv = $('mmoMinimapCanvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const w = cv.width, h = cv.height;
    const cx = w * 0.5, cy = h * 0.5;
    const sc = (w / 150) * minimapZoom;

    ctx.fillStyle = '#075985';
    ctx.fillRect(0, 0, w, h);

    // Landmass circle centered relative to player
    ctx.beginPath();
    ctx.arc(cx - player.x * sc, cy - player.z * sc, W3D.WORLD_RADIUS * sc, 0, Math.PI * 2);
    ctx.fillStyle = '#1E6B3E';
    ctx.fill();

    // River circle around town
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = Math.max(1.5, 4 * sc);
    ctx.beginPath();
    ctx.arc(cx - player.x * sc, cy - player.z * sc, 42 * sc, 0, Math.PI * 2);
    ctx.stroke();

    // Roads & zones
    Data.ZONES_MMO.forEach(z => {
      const zx = cx + (z.cx - player.x) * sc;
      const zy = cy + (z.cz - player.z) * sc;
      if (z.id > 1) {
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.5)';
        ctx.lineWidth = Math.max(1, 2.5 * sc);
        ctx.beginPath();
        ctx.moveTo(cx - player.x * sc, cy - player.z * sc);
        ctx.lineTo(zx, zy);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(zx, zy, Math.max(4, z.r * sc * 0.45), 0, Math.PI * 2);
      const pinCol = z.zoneType === 'town' ? '#38BDF8' : z.zoneType === 'pvp' ? '#EF4444' : '#4ADE80';
      ctx.fillStyle = z.col + '55';
      ctx.fill();
      ctx.strokeStyle = pinCol;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });

    // Nearby mobs
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      if (m.respawnTimer > 0 || m.hp <= 0) continue;
      const mx = cx + (m.x - player.x) * sc;
      const my = cy + (m.z - player.z) * sc;
      if (mx < 0 || mx > w || my < 0 || my > h) continue;
      ctx.beginPath();
      ctx.arc(mx, my, m.isBoss ? 3.2 : 1.9, 0, Math.PI * 2);
      ctx.fillStyle = m.isBoss ? '#FACC15' : '#FB7185';
      ctx.fill();
    }

    // Player arrow at center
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

    const req = Data.xpForLevel(mm.level);
    const zone = detectCurrentZone();
    mm.zoneId = zone.id;

    if ($('mmoHeroName')) $('mmoHeroName').textContent = (st && st.nickname) ? st.nickname : 'Герой';
    if ($('mmoHeroLevel')) $('mmoHeroLevel').textContent = `Ур. ${mm.level} / ${Data.MAX_LEVEL}`;
    if ($('mmoZoneName')) $('mmoZoneName').textContent = `${zone.name} (${zone.minLv}–${zone.maxLv})`;
    if ($('mmoHpText')) $('mmoHpText').textContent = `HP ${fmt(player.hp)} / ${fmt(player.maxHp)}`;
    if ($('mmoHpFill')) $('mmoHpFill').style.width = Math.max(0, Math.min(100, (player.hp / Math.max(1, player.maxHp)) * 100)) + '%';
    if ($('mmoMpText')) $('mmoMpText').textContent = `MP ${fmt(player.mp)} / ${fmt(player.maxMp)}`;
    if ($('mmoMpFill')) $('mmoMpFill').style.width = Math.max(0, Math.min(100, (player.mp / Math.max(1, player.maxMp)) * 100)) + '%';
    if ($('mmoXpFill')) {
      const pct = mm.level >= Data.MAX_LEVEL ? 100 : Math.min(100, (mm.xp / Math.max(1, req)) * 100);
      $('mmoXpFill').style.width = pct + '%';
    }
    if ($('mmoGoldVal')) $('mmoGoldVal').textContent = fmt(mm.gold);
    if ($('mmoAisiki')) $('mmoAisiki').textContent = fmt(hostApi.getAisiki());
    if ($('mmoMountLabel')) $('mmoMountLabel').textContent = mm.mountActive ? 'Слезть' : 'Маунт';
    if ($('mmoPotionCount')) $('mmoPotionCount').textContent = String(mm.potions || 0);
    if ($('mmoManaCount')) $('mmoManaCount').textContent = String(mm.potions || 0);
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
    if ($('btnMmoQuickChat')) $('btnMmoQuickChat').addEventListener('click', () => {
      if (Audio.playClick) Audio.playClick();
      hostApi.openOnlineModal();
    });
    if ($('btnMmoHudSettings')) $('btnMmoHudSettings').addEventListener('click', () => {
      if (Audio.playClick) Audio.playClick();
      if (window.HudEditor) window.HudEditor.openEditor('mmorpg', 'mmorpg');
    });

    if ($('btnMmoSideInv')) $('btnMmoSideInv').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('items'); });
    if ($('btnMmoSideMap')) $('btnMmoSideMap').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); openSubModal('map'); });
    if ($('btnMmoSideRank')) $('btnMmoSideRank').addEventListener('click', () => { if (Audio.playClick) Audio.playClick(); hostApi.openOnlineModal(); });

    if ($('mmoMinimapCanvas')) $('mmoMinimapCanvas').addEventListener('click', () => {
      if (Audio.playClick) Audio.playClick();
      openSubModal('map');
    });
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
      if (e.code === 'Digit1') triggerWhirlwindSkill();
      if (e.code === 'Digit2') triggerMeteorSkill();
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
    drawMinimap();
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

    // 0. Player Nameplate + HP Bar above own Knight Hero (Rucoy style!)
    const pHead = renderer.projectToScreen(player.x, (mm.mountActive ? 4.8 : 3.45), player.z);
    if (pHead && pHead.visible) {
      const pName = (st && st.nickname) ? String(st.nickname).slice(0, 18) : 'Герой';
      ctx.font = 'bold 11px Rubik, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(pName, pHead.x + 1, pHead.y - 7);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillText(pName, pHead.x, pHead.y - 8);
      const bw = 54;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(pHead.x - bw / 2, pHead.y - 4, bw, 5);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(pHead.x - bw / 2 + 1, pHead.y - 3, (bw - 2) * Math.max(0, Math.min(1, player.hp / Math.max(1, player.maxHp))), 3);
    }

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
        const p = renderer.projectToScreen(ri.x, ri.y + 3.2, ri.z);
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

    player.mp = Math.min(stats.maxMp, player.mp + stats.maxMp * 0.08 * dt);
    if (player.inCombatTimer <= 0) {
      player.hp = Math.min(stats.maxHp, player.hp + stats.maxHp * 0.06 * dt);
    }

    if ($('mmoSkill1Cd')) $('mmoSkill1Cd').textContent = player.skill1Cd > 0 ? Math.ceil(player.skill1Cd) + 'с' : 'Вихрь';
    if ($('mmoSkill2Cd')) $('mmoSkill2Cd').textContent = player.skill2Cd > 0 ? Math.ceil(player.skill2Cd) + 'с' : 'Метеор';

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
              if (hostApi) hostApi.showToast('Герой восстановлен в Центральном Городе!', 'violet');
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
    renderer.drawMesh(worldMesh, matWorld);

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

      // 3D Weapon attached directly to right hand
      const wMesh = getWeaponMesh(mm.equippedWeaponTypeId);
      Mat4.fromTRS(matChild, 0.56, 0.96, 0.24, 1.15, 0, 0, 1.05, 1.05, 1.05);
      Mat4.multiply(matWep, matHA, matChild);
      renderer.drawMesh(wMesh, matWep);
    }

    // Glowing Sword Slash Arc FX
    if (player.swingTimer > 0 && mobMeshes && mobMeshes.slashArc) {
      const sc = 0.85 + (1 - player.swingTimer / 0.35) * 0.45;
      Mat4.fromTRS(matTemp, player.x, heroY + 0.1, player.z, 0, player.yaw + player.swingTimer * 5, 0, sc, 1, sc);
      renderer.drawMesh(mobMeshes.slashArc, matTemp, 1, stats.weaponType.color);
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
      const bob = (m.kind === 'slime' || m.kind === 'king_slime') ? Math.abs(Math.sin(timeSec * 3.5 + i)) * 0.25 : 0;
      Mat4.fromTRS(matTemp, m.x, 0.34 + bob, m.z, 0, m.yaw, 0, m.scale, m.scale, m.scale);
      renderer.drawMesh(mesh, matTemp, m.hitFlash > 0 ? 1 : (m.isBoss ? 1 : 0), m.hitFlash > 0 ? '#FFFFFF' : '#E879F9');

      if (m.uid === targetMobUid && mobMeshes.targetRing) {
        Mat4.fromTRS(matTemp, m.x, 0.36, m.z, 0, timeSec * 2.5, 0, m.scale, 1, m.scale);
        renderer.drawMesh(mobMeshes.targetRing, matTemp, 1, '#EF4444');
      }
    }

    // Remote MMORPG Players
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
      const rHero = getMmoHeroRig({
        armorColor: rp.hero_outfit || '#1D4ED8',
        trimColor: '#38BDF8',
        helmColor: null,
        shieldColor: null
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
