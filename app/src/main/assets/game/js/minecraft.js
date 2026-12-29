/* Майнкрафт 3D — Full Voxel Sandbox Controller (Mining, Building, Crafting, Smelting, Combat, Mobs, Creative/Survival, Big 1024x1024 World) */
window.MinecraftGame = (function () {
  const Data = window.MinecraftData;
  const World = window.MinecraftWorld3D;
  const { Mat4, hexToRgb } = window.Engine3D;

  let hostApi = null;
  let active = false;
  let voxelWorld = null;
  let commonProps = null;
  let mobRigCache = {};
  let heldMeshCache = {};
  let activeModal = null; // null | 'inventory' | 'craft' | 'smelt' | 'creative' | 'world'
  let invSubTab = 'bag';  // 'bag' | 'craft' | 'smelt' | 'creative' | 'armor'
  let creativeCat = 'all';
  let craftCat = 'all';
  let searchQuery = '';

  // Player 3D state
  const pl = {
    x: 4.5, y: 20, z: 4.5,
    vx: 0, vy: 0, vz: 0,
    yaw: 0.4, pitch: -0.1,
    onGround: false,
    inWater: false,
    flying: false,
    crouch: false,
    bobCycle: 0,
    swingAnim: 0,
    swingDur: 0.26,
    hurtFlash: 0,
    attackCd: 0,
    useCd: 0,
    speedBuff: 0,
    strengthBuff: 0,
    regenBuff: 0,
    jumpBuff: 0,
    fireResBuff: 0
  };

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Block mining state
  let targetHit = null; // { x, y, z, nx, ny, nz, blockId, dist }
  let miningState = { active: false, x: 0, y: 0, z: 0, progress: 0, needed: 1 };
  let mineHold = false;
  let placeHold = false;
  let jumpHold = false;
  let downHold = false;
  let lastJumpTapTs = 0;

  // Dynamic entities
  const mobs = [];
  const projectiles = []; // arrows, pearls, tridents
  const particles = [];
  let mobSpawnTimer = 1.5;
  let hudSyncTimer = 0;
  let savePosTimer = 0;

  // Controls
  const joy = { active: false, id: null, dx: 0, dy: 0 };
  const lookDrag = { active: false, id: null, lastX: 0, lastY: 0 };
  const keys = {};

  // Reusable Mat4 scratch buffers
  const matIdentity = Mat4.create();
  const matTemp = Mat4.create();
  const matChild = Mat4.create();
  const matLeg = Mat4.create();
  const matFp = Mat4.create();
  const matFpRot = Mat4.create();

  function $(id) { return document.getElementById(id); }

  function getMcState() {
    if (!hostApi) return Data.createDefaultState();
    const st = hostApi.getState();
    if (!st.minecraft || typeof st.minecraft !== 'object') {
      st.minecraft = Data.createDefaultState();
    }
    const mc = st.minecraft;
    // Migrate untouched old saves that previously spawned with starter items -> strictly empty start!
    if ((mc.starterVersion || 0) < 2) {
      const untouched = (mc.blocksBroken || 0) === 0 && (mc.blocksPlaced || 0) === 0 && (mc.mobsDefeated || 0) === 0;
      if (untouched) {
        mc.hotbar = [null, null, null, null, null, null, null, null, null];
        mc.bag = [];
        mc.armor = { helmet: null, chestplate: null, leggings: null, boots: null };
      }
      mc.starterVersion = 2;
    }
    if (!Array.isArray(mc.hotbar) || mc.hotbar.length !== 9) {
      mc.hotbar = [null, null, null, null, null, null, null, null, null];
    }
    if (!Array.isArray(mc.bag)) mc.bag = [];
    if (!mc.armor || typeof mc.armor !== 'object') mc.armor = { helmet: null, chestplate: null, leggings: null, boots: null };
    if (!mc.edits || typeof mc.edits !== 'object') mc.edits = {};
    if (typeof mc.hp !== 'number') mc.hp = 20;
    if (typeof mc.hunger !== 'number') mc.hunger = 20;
    if (typeof mc.selectedSlot !== 'number') mc.selectedSlot = 0;
    return mc;
  }

  function getHeldEntry() {
    const mc = getMcState();
    return mc.hotbar[mc.selectedSlot] || null;
  }

  function getHeldItemDef() {
    const e = getHeldEntry();
    return e && e.id ? Data.getItemById(e.id) : null;
  }

  function getArmorDefense() {
    const mc = getMcState();
    let total = 0;
    ['helmet', 'chestplate', 'leggings', 'boots'].forEach(slot => {
      const id = mc.armor[slot];
      const def = id ? Data.getItemById(id) : null;
      if (def && def.defense) total += def.defense;
    });
    return Math.min(30, total);
  }

  function hasArmorPerk(perk) {
    const mc = getMcState();
    return ['helmet', 'chestplate', 'leggings', 'boots'].some(slot => {
      const id = mc.armor[slot];
      const def = id ? Data.getItemById(id) : null;
      return !!(def && def.perk === perk);
    });
  }

  /* ==================== INVENTORY HELPERS ==================== */
  function countItem(itemId) {
    const mc = getMcState();
    let total = 0;
    for (let i = 0; i < mc.hotbar.length; i++) {
      if (mc.hotbar[i] && mc.hotbar[i].id === itemId) total += mc.hotbar[i].count;
    }
    for (let i = 0; i < mc.bag.length; i++) {
      if (mc.bag[i] && mc.bag[i].id === itemId) total += mc.bag[i].count;
    }
    return total;
  }

  function addItem(itemId, qty) {
    const def = Data.getItemById(itemId);
    if (!def || qty <= 0) return false;
    const mc = getMcState();
    let left = qty;
    const maxS = def.stack || 64;

    // 1. Fill existing stacks in hotbar & bag
    const allSlots = [mc.hotbar, mc.bag];
    for (let g = 0; g < allSlots.length && left > 0; g++) {
      const arr = allSlots[g];
      for (let i = 0; i < arr.length && left > 0; i++) {
        if (arr[i] && arr[i].id === itemId && arr[i].count < maxS) {
          const take = Math.min(left, maxS - arr[i].count);
          arr[i].count += take;
          left -= take;
        }
      }
    }
    // 2. Empty hotbar slot
    for (let i = 0; i < mc.hotbar.length && left > 0; i++) {
      if (!mc.hotbar[i]) {
        const take = Math.min(left, maxS);
        mc.hotbar[i] = { id: itemId, count: take };
        left -= take;
      }
    }
    // 3. Push to bag
    while (left > 0) {
      const take = Math.min(left, maxS);
      mc.bag.push({ id: itemId, count: take });
      left -= take;
    }
    renderHotbar();
    if (hostApi) hostApi.scheduleSave();
    return true;
  }

  function consumeItem(itemId, qty) {
    const mc = getMcState();
    if (mc.gameMode === 'creative') return true;
    if (countItem(itemId) < qty) return false;
    let left = qty;
    // Consume from bag first, then hotbar
    for (let i = mc.bag.length - 1; i >= 0 && left > 0; i--) {
      if (mc.bag[i] && mc.bag[i].id === itemId) {
        const take = Math.min(left, mc.bag[i].count);
        mc.bag[i].count -= take;
        left -= take;
        if (mc.bag[i].count <= 0) mc.bag.splice(i, 1);
      }
    }
    for (let i = 0; i < mc.hotbar.length && left > 0; i++) {
      if (mc.hotbar[i] && mc.hotbar[i].id === itemId) {
        const take = Math.min(left, mc.hotbar[i].count);
        mc.hotbar[i].count -= take;
        left -= take;
        if (mc.hotbar[i].count <= 0) mc.hotbar[i] = null;
      }
    }
    renderHotbar();
    if (hostApi) hostApi.scheduleSave();
    return true;
  }

  function consumeHeldOne() {
    const mc = getMcState();
    if (mc.gameMode === 'creative') return true;
    const entry = mc.hotbar[mc.selectedSlot];
    if (!entry) return false;
    entry.count -= 1;
    if (entry.count <= 0) mc.hotbar[mc.selectedSlot] = null;
    renderHotbar();
    if (hostApi) hostApi.scheduleSave();
    return true;
  }

  /* ==================== PARTICLES & AUDIO ==================== */
  function spawnBlockParticles(x, y, z, colorHex, count) {
    const rgb = hexToRgb(colorHex || '#CBD5E1');
    for (let i = 0; i < (count || 10); i++) {
      if (particles.length > 200) particles.shift();
      particles.push({
        x: x + 0.5 + (Math.random() - 0.5) * 0.7,
        y: y + 0.5 + (Math.random() - 0.5) * 0.7,
        z: z + 0.5 + (Math.random() - 0.5) * 0.7,
        vx: (Math.random() - 0.5) * 4.5,
        vy: 1.5 + Math.random() * 3.8,
        vz: (Math.random() - 0.5) * 4.5,
        r: rgb[0], g: rgb[1], b: rgb[2],
        size: 14 + Math.random() * 14,
        life: 0.45 + Math.random() * 0.35
      });
    }
  }

  /* ==================== VOXEL RAYCAST (FAST 3D DDA) ==================== */
  function getForwardVec(yaw, pitch) {
    const cp = Math.cos(pitch);
    return [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
  }

  function getEyePos() {
    return [pl.x, pl.y + (pl.crouch ? 1.32 : 1.62), pl.z];
  }

  function raycastVoxel(maxDist) {
    if (!voxelWorld) return null;
    const eye = getEyePos();
    const dir = getForwardVec(pl.yaw, pl.pitch);
    const step = 0.08;
    let prevX = Math.floor(eye[0]);
    let prevY = Math.floor(eye[1]);
    let prevZ = Math.floor(eye[2]);

    for (let d = 0.25; d <= maxDist; d += step) {
      const wx = eye[0] + dir[0] * d;
      const wy = eye[1] + dir[1] * d;
      const wz = eye[2] + dir[2] * d;
      const bx = Math.floor(wx), by = Math.floor(wy), bz = Math.floor(wz);
      if (bx === prevX && by === prevY && bz === prevZ) continue;
      const id = voxelWorld.getBlock(bx, by, bz);
      if (id !== 0) {
        const blk = Data.getBlockById(id);
        if (!blk.liquid) {
          return {
            x: bx, y: by, z: bz,
            nx: prevX - bx, ny: prevY - by, nz: prevZ - bz,
            blockId: id, dist: d
          };
        }
      }
      prevX = bx; prevY = by; prevZ = bz;
    }
    return null;
  }

  /* ==================== PLAYER AABB COLLISION WITH VOXEL GRID ==================== */
  function collidesPlayer(px, py, pz) {
    const r = 0.30;
    const h = pl.crouch ? 1.48 : 1.78;
    const minX = Math.floor(px - r), maxX = Math.floor(px + r);
    const minY = Math.floor(py + 0.02), maxY = Math.floor(py + h);
    const minZ = Math.floor(pz - r), maxZ = Math.floor(pz + r);
    for (let y = minY; y <= maxY; y++) {
      for (let z = minZ; z <= maxZ; z++) {
        for (let x = minX; x <= maxX; x++) {
          if (voxelWorld.isSolid(x, y, z)) return true;
        }
      }
    }
    return false;
  }

  function movePlayerPhysics(dt) {
    const mc = getMcState();
    let inX = joy.active ? joy.dx : 0;
    let inY = joy.active ? joy.dy : 0;
    if (keys['KeyW'] || keys['ArrowUp']) inY -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) inY += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) inX -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) inX += 1;
    const mag = Math.hypot(inX, inY);
    if (mag > 1) { inX /= mag; inY /= mag; }

    const feetBlk = voxelWorld.getBlock(pl.x, pl.y + 0.3, pl.z);
    pl.inWater = feetBlk === Data.BLOCK_ID_BY_KEY.water;
    const inLava = feetBlk === Data.BLOCK_ID_BY_KEY.lava;
    if (inLava && mc.gameMode !== 'creative' && pl.hurtFlash <= 0 && pl.fireResBuff <= 0) {
      damagePlayer(3, 'Лава');
    }

    const hasGlide = hasArmorPerk('glide');
    const hasJumpBoost = hasArmorPerk('jump') || pl.jumpBuff > 0;
    const isGliding = !pl.flying && !pl.onGround && !pl.inWater && hasGlide && (jumpHold || keys['Space']) && pl.vy < -0.5;
    const speedMul = (pl.speedBuff > 0 ? 1.45 : 1.0) * (pl.flying ? 1.85 : isGliding ? 1.65 : pl.crouch ? 0.55 : pl.inWater ? 0.65 : 1.0);
    const baseSpeed = 5.4 * speedMul;
    const fwdX = -Math.sin(pl.yaw), fwdZ = -Math.cos(pl.yaw);
    const rgtX = Math.cos(pl.yaw), rgtZ = -Math.sin(pl.yaw);
    const dx = (fwdX * (-inY) + rgtX * inX) * baseSpeed * dt;
    const dz = (fwdZ * (-inY) + rgtZ * inX) * baseSpeed * dt;

    // X axis + Auto-step 1-block climb when walking smoothly!
    if (Math.abs(dx) > 0.0001) {
      const nx = Math.max(-World.WORLD_HALF + 3, Math.min(World.WORLD_HALF - 3, pl.x + dx));
      if (!collidesPlayer(nx, pl.y, pl.z)) {
        pl.x = nx;
      } else if (pl.onGround && !pl.crouch && !collidesPlayer(nx, pl.y + 1.05, pl.z)) {
        pl.x = nx;
        pl.y = Math.floor(pl.y) + 1.01;
      }
    }
    // Z axis
    if (Math.abs(dz) > 0.0001) {
      const nz = Math.max(-World.WORLD_HALF + 3, Math.min(World.WORLD_HALF - 3, pl.z + dz));
      if (!collidesPlayer(pl.x, pl.y, nz)) {
        pl.z = nz;
      } else if (pl.onGround && !pl.crouch && !collidesPlayer(pl.x, pl.y + 1.05, nz)) {
        pl.z = nz;
        pl.y = Math.floor(pl.y) + 1.01;
      }
    }

    if (mag > 0.08 && (pl.onGround || pl.flying)) {
      pl.bobCycle += dt * (pl.flying ? 5.5 : pl.crouch ? 5.2 : 9.4) * mag;
    }

    // Vertical physics (Gravity / Swimming / Elytra Glide / Creative Flight)
    const wantUp = jumpHold || keys['Space'];
    const wantDown = downHold || keys['ShiftLeft'] || keys['KeyC'];

    if (pl.flying) {
      const targetVy = wantUp ? 8.5 : wantDown ? -8.5 : 0;
      pl.vy += (targetVy - pl.vy) * Math.min(1, dt * 12);
      const ny = pl.y + pl.vy * dt;
      if (!collidesPlayer(pl.x, ny, pl.z)) {
        pl.y = Math.max(1.2, Math.min(World.WORLD_HEIGHT + 18, ny));
        pl.onGround = false;
      } else {
        if (pl.vy < 0) pl.onGround = true;
        pl.vy = 0;
      }
    } else {
      if (pl.inWater) {
        pl.vy = wantUp ? 4.4 : Math.max(-2.8, pl.vy - 9.0 * dt);
      } else {
        if (wantUp && pl.onGround) {
          pl.vy = hasJumpBoost ? 11.2 : 8.4;
          pl.onGround = false;
        }
        if (hasGlide && wantUp && !pl.onGround && pl.vy < -1.8) {
          pl.vy = Math.max(-2.2, pl.vy - 4.5 * dt);
        } else {
          pl.vy = Math.max(-28, pl.vy - 23.0 * dt);
        }
      }

      const ny = pl.y + pl.vy * dt;
      if (!collidesPlayer(pl.x, ny, pl.z)) {
        pl.y = ny;
        pl.onGround = false;
      } else {
        if (pl.vy < -14 && !pl.inWater && !hasGlide && mc.gameMode !== 'creative') {
          const fallScale = hasJumpBoost ? 0.35 : 0.7;
          const fallDmg = Math.floor((-pl.vy - 13) * fallScale);
          if (fallDmg > 0) damagePlayer(fallDmg, 'Падение');
        }
        if (pl.vy < 0) {
          pl.y = Math.floor(pl.y + 0.05);
          pl.onGround = true;
        }
        pl.vy = 0;
      }
    }

    // Safety floor clamp
    if (pl.y < 1.0) {
      pl.y = voxelWorld.getHighestSolidY(pl.x, pl.z) + 1.2;
      pl.vy = 0;
    }
  }

  /* ==================== EXPLOSIONS (TNT & CREEPER) ==================== */
  function triggerExplosion(cx, cy, cz, radius) {
    if (window.GameAudio && window.GameAudio.playExplosion) window.GameAudio.playExplosion();
    spawnBlockParticles(cx, cy, cz, '#F97316', 28);
    spawnBlockParticles(cx, cy, cz, '#FEF08A', 16);
    const r = radius || 3;
    for (let dx = -r; dx <= r; dx++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dz = -r; dz <= r; dz++) {
          if (dx * dx + dy * dy + dz * dz > r * r + 0.6) continue;
          const bx = Math.floor(cx) + dx, by = Math.floor(cy) + dy, bz = Math.floor(cz) + dz;
          const id = voxelWorld.getBlock(bx, by, bz);
          if (id !== 0 && id !== Data.BLOCK_ID_BY_KEY.bedrock && id !== Data.BLOCK_ID_BY_KEY.obsidian) {
            voxelWorld.setBlock(bx, by, bz, 0);
          }
        }
      }
    }
    // Damage nearby mobs & player
    const pd = Math.hypot(pl.x - cx, pl.y - cy, pl.z - cz);
    if (pd < r + 2.2) {
      damagePlayer(Math.max(2, Math.round((r + 2.2 - pd) * 2.5)), 'Взрыв');
    }
    for (let i = mobs.length - 1; i >= 0; i--) {
      const m = mobs[i];
      const md = Math.hypot(m.x - cx, m.y - cy, m.z - cz);
      if (md < r + 2.5) damageMob(m, 18, m.x - cx, m.z - cz);
    }
  }

  /* ==================== MINING, PLACING, EATING & SHOOTING ==================== */
  function computeBreakTime(blockId) {
    const mc = getMcState();
    if (mc.gameMode === 'creative') return 0.08;
    const blk = Data.getBlockById(blockId);
    if (!blk || blk.hardness >= 999) return 9999;
    const held = getHeldItemDef();
    let speed = 1.0;
    if (held && held.toolType && held.toolType === blk.tool) {
      speed = held.mineSpeed || 2.5;
    } else if (held && held.kind === 'sword' && blk.key.includes('leaves')) {
      speed = 3.0;
    }
    return Math.max(0.14, blk.hardness / speed);
  }

  function finishBreakBlock(bx, by, bz, blockId) {
    const mc = getMcState();
    const blk = Data.getBlockById(blockId);
    if (!blk || blk.hardness >= 999) return;
    voxelWorld.setBlock(bx, by, bz, 0);
    spawnBlockParticles(bx, by, bz, blk.top || '#94A3B8', 12);
    if (window.GameAudio) window.GameAudio.playClick();

    if (mc.gameMode !== 'creative' && blk.drop) {
      // Check tool tier for rare ores (still generous: drops if pickaxe or iron+)
      const held = getHeldItemDef();
      const tier = (held && held.tierLevel) || 0;
      const needTier = blk.minTier || 0;
      if (needTier <= 0 || tier >= needTier) {
        addItem(blk.drop, blk.dropCount || 1);
      } else if (hostApi) {
        hostApi.showToast(`Для «${blk.name}» нужна кирка получше!`, 'violet');
      }
      // Bonus apple drop from oak leaves
      if (blk.key === 'oak_leaves' && Math.random() < 0.14) addItem('apple', 1);
    }

    mc.blocksBroken = (mc.blocksBroken || 0) + 1;
    mc.xp = (mc.xp || 0) + (blk.oreColor ? 4 : 1);
    if (mc.xp >= mc.level * 20) {
      mc.xp -= mc.level * 20;
      mc.level += 1;
      if (hostApi) hostApi.showToast(`Уровень опыта ${mc.level}!`, 'gold');
    }
    if (hostApi) hostApi.scheduleSave();
  }

  function findTargetedMob(maxDist) {
    const eye = getEyePos();
    const fwd = getForwardVec(pl.yaw, pl.pitch);
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      const def = Data.MOB_TYPES[m.type];
      const dx = m.x - eye[0], dy = (m.y + def.h * 0.55) - eye[1], dz = m.z - eye[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist > bestD || dist < 0.2) continue;
      const dot = (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / dist;
      if (dot > 0.86) {
        bestD = dist;
        best = m;
      }
    }
    return best;
  }

  function performPrimaryAttackOrMine() {
    pl.swingAnim = pl.swingDur;
    // 1. Check mob hit first!
    if (pl.attackCd <= 0) {
      const held = getHeldItemDef();
      const reach = 4.2 + ((held && held.reachBonus) || 0);
      const mob = findTargetedMob(reach);
      if (mob) {
        const baseDmg = (held && held.damage) ? held.damage : 2.5;
        const mightMul = hasArmorPerk('might') ? 1.18 : 1.0;
        const dmg = baseDmg * (pl.strengthBuff > 0 ? 1.55 : 1.0) * mightMul;
        pl.attackCd = (held && held.fastAttack) ? 0.19 : 0.34;
        const fwd = getForwardVec(pl.yaw, 0);
        damageMob(mob, dmg, fwd[0], fwd[2]);
        if (window.GameAudio) window.GameAudio.playHitmarker(dmg >= 10);
        return true;
      }
    }
    return false;
  }

  function performSecondaryAction() {
    if (pl.useCd > 0) return;
    pl.useCd = 0.24;
    const mc = getMcState();
    const held = getHeldItemDef();

    // 1. Interact with Crafting Table / Furnace / TNT / Bed if looking at one (unless crouching)
    if (targetHit && !pl.crouch) {
      const blk = Data.getBlockById(targetHit.blockId);
      if (blk.interact === 'craft') { openModal('craft'); return; }
      if (blk.interact === 'smelt') { openModal('smelt'); return; }
      if (blk.interact === 'chest') { openModal('inventory'); return; }
      if (blk.interact === 'tnt') {
        voxelWorld.setBlock(targetHit.x, targetHit.y, targetHit.z, 0);
        triggerExplosion(targetHit.x + 0.5, targetHit.y + 0.5, targetHit.z + 0.5, 3);
        return;
      }
      if (blk.interact === 'bed') {
        mc.timeOfDay = 0.22;
        mc.hp = 20;
        if (hostApi) hostApi.showToast('Вы поспали! Наступило утро и HP восстановлено.', 'gold');
        updateHud();
        return;
      }
    }

    if (!held) return;

    // 2. Eat Food / Drink Potion / Chorus Fruit
    if (held.kind === 'food' || held.kind === 'potion' || held.kind === 'chorus') {
      if (held.heal) mc.hp = Math.min(20, mc.hp + held.heal);
      if (held.hunger) mc.hunger = Math.min(20, mc.hunger + held.hunger);
      if (held.buff === 'speed') pl.speedBuff = 25;
      if (held.buff === 'strength') pl.strengthBuff = 25;
      if (held.buff === 'regen') pl.regenBuff = 15;
      if (held.buff === 'jump') pl.jumpBuff = 30;
      if (held.buff === 'fire_res') pl.fireResBuff = 40;
      if (held.buff === 'elixir') {
        mc.hp = 20;
        pl.regenBuff = 25;
        pl.strengthBuff = 35;
        pl.speedBuff = 35;
        pl.jumpBuff = 25;
        pl.fireResBuff = 35;
      }
      if (held.kind === 'chorus') {
        const ang = Math.random() * Math.PI * 2;
        const dist = 6 + Math.random() * 8;
        pl.x = Math.max(-World.WORLD_HALF + 8, Math.min(World.WORLD_HALF - 8, pl.x + Math.cos(ang) * dist));
        pl.z = Math.max(-World.WORLD_HALF + 8, Math.min(World.WORLD_HALF - 8, pl.z + Math.sin(ang) * dist));
        pl.y = voxelWorld.getHighestSolidY(pl.x, pl.z) + 1.2;
        pl.vy = 0;
        spawnBlockParticles(pl.x, pl.y + 0.8, pl.z, '#C084FC', 20);
      }
      consumeHeldOne();
      pl.swingAnim = pl.swingDur;
      if (window.GameAudio) window.GameAudio.playPotion();
      if (hostApi) hostApi.showToast(`Использовано: ${held.name}`, 'gold');
      updateHud();
      return;
    }

    // 3. Hoe / Scythe -> Till Grass/Dirt into Farmland!
    if ((held.kind === 'hoe' || held.kind === 'scythe') && targetHit) {
      const k = Data.getBlockById(targetHit.blockId).key;
      if (k === 'grass' || k === 'dirt') {
        voxelWorld.setBlock(targetHit.x, targetHit.y, targetHit.z, Data.BLOCK_ID_BY_KEY.farmland);
        pl.swingAnim = pl.swingDur;
        if (window.GameAudio) window.GameAudio.playClick();
        return;
      }
    }

    // 4. Bow / Crossbow / Trident / Magic Staves / Throwables / Ender Pearl!
    if (held.kind === 'bow' || held.kind === 'crossbow') {
      let bonusDmg = 0;
      let projKind = 'arrow';
      if (mc.gameMode !== 'creative') {
        if (consumeItem('fire_arrow', 1)) { bonusDmg = 5; projKind = 'fireball'; }
        else if (consumeItem('spectral_arrow', 1)) { bonusDmg = 4; }
        else if (!consumeItem('arrow', 1)) {
          if (hostApi) hostApi.showToast('Нужны стрелы!', 'violet');
          return;
        }
      }
      const eye = getEyePos();
      const fwd = getForwardVec(pl.yaw, pl.pitch);
      const spd = held.kind === 'crossbow' ? 30 : 24;
      projectiles.push({
        kind: projKind, dmg: (held.damage || 10) + bonusDmg,
        x: eye[0] + fwd[0] * 0.7, y: eye[1] + fwd[1] * 0.7, z: eye[2] + fwd[2] * 0.7,
        vx: fwd[0] * spd, vy: fwd[1] * spd + 1.5, vz: fwd[2] * spd,
        life: 3.5
      });
      pl.swingAnim = pl.swingDur;
      if (window.GameAudio) window.GameAudio.playGunshot('knife');
      return;
    }

    if (held.kind === 'staff_fire' || held.kind === 'fire_charge') {
      if (held.kind === 'fire_charge' && !consumeHeldOne()) return;
      if (held.kind === 'staff_fire') pl.useCd = 0.45;
      const eye = getEyePos();
      const fwd = getForwardVec(pl.yaw, pl.pitch);
      projectiles.push({
        kind: 'fireball', dmg: held.damage || 15, explodeRadius: 2,
        x: eye[0] + fwd[0] * 0.8, y: eye[1] + fwd[1] * 0.8, z: eye[2] + fwd[2] * 0.8,
        vx: fwd[0] * 24, vy: fwd[1] * 24 + 0.6, vz: fwd[2] * 24,
        life: 3.2
      });
      pl.swingAnim = pl.swingDur;
      if (window.GameAudio) window.GameAudio.playBoost();
      return;
    }

    if (held.kind === 'staff_ice' || held.kind === 'snowball') {
      if (held.kind === 'snowball' && !consumeHeldOne()) return;
      if (held.kind === 'staff_ice') pl.useCd = 0.35;
      const eye = getEyePos();
      const fwd = getForwardVec(pl.yaw, pl.pitch);
      projectiles.push({
        kind: 'iceball', dmg: held.damage || 6,
        x: eye[0] + fwd[0] * 0.8, y: eye[1] + fwd[1] * 0.8, z: eye[2] + fwd[2] * 0.8,
        vx: fwd[0] * 27, vy: fwd[1] * 27 + 1.2, vz: fwd[2] * 27,
        life: 3.0
      });
      pl.swingAnim = pl.swingDur;
      if (window.GameAudio) window.GameAudio.playGunshot('knife');
      return;
    }

    if (held.kind === 'staff_bolt') {
      pl.useCd = 0.5;
      const eye = getEyePos();
      const fwd = getForwardVec(pl.yaw, pl.pitch);
      projectiles.push({
        kind: 'bolt', dmg: held.damage || 20,
        x: eye[0] + fwd[0] * 0.9, y: eye[1] + fwd[1] * 0.9, z: eye[2] + fwd[2] * 0.9,
        vx: fwd[0] * 38, vy: fwd[1] * 38, vz: fwd[2] * 38,
        life: 2.2
      });
      pl.swingAnim = pl.swingDur;
      if (window.GameAudio) window.GameAudio.playBoost();
      return;
    }

    if (held.kind === 'trident') {
      const eye = getEyePos();
      const fwd = getForwardVec(pl.yaw, pl.pitch);
      projectiles.push({
        kind: 'trident', dmg: held.damage || 13,
        x: eye[0] + fwd[0] * 0.8, y: eye[1] + fwd[1] * 0.8, z: eye[2] + fwd[2] * 0.8,
        vx: fwd[0] * 26, vy: fwd[1] * 26 + 1.8, vz: fwd[2] * 26,
        life: 3.0
      });
      pl.swingAnim = pl.swingDur;
      if (window.GameAudio) window.GameAudio.playBoost();
      return;
    }

    if (held.kind === 'pearl') {
      if (!consumeHeldOne()) return;
      const eye = getEyePos();
      const fwd = getForwardVec(pl.yaw, pl.pitch);
      projectiles.push({
        kind: 'pearl', dmg: 0,
        x: eye[0] + fwd[0] * 0.7, y: eye[1] + fwd[1] * 0.7, z: eye[2] + fwd[2] * 0.7,
        vx: fwd[0] * 21, vy: fwd[1] * 21 + 2.8, vz: fwd[2] * 21,
        life: 4.0
      });
      pl.swingAnim = pl.swingDur;
      if (window.GameAudio) window.GameAudio.playMount();
      return;
    }

    // 5. Utility items: Compass, Clock, World Map, Wind Charge/Firework, XP Bottle, Enchanted Book!
    if (held.kind === 'compass') {
      pl.x = 4.5; pl.z = 4.5;
      pl.y = voxelWorld.getHighestSolidY(pl.x, pl.z) + 1.2;
      pl.vy = 0;
      if (window.GameAudio) window.GameAudio.playRing();
      if (hostApi) hostApi.showToast('Телепорт в Стартовую деревню!', 'blue');
      return;
    }

    if (held.kind === 'clock') {
      const isNight = mc.timeOfDay > 0.56 || mc.timeOfDay < 0.08;
      mc.timeOfDay = isNight ? 0.22 : 0.72;
      if (window.GameAudio) window.GameAudio.playClick();
      if (hostApi) hostApi.showToast(isNight ? 'Часы: наступил День!' : 'Часы: наступила Ночь!', 'gold');
      return;
    }

    if (held.kind === 'world_map') {
      openModal('world');
      return;
    }

    if (held.kind === 'wind_charge') {
      if (!consumeHeldOne()) return;
      pl.vy = 13.8;
      pl.onGround = false;
      spawnBlockParticles(pl.x, pl.y + 0.3, pl.z, '#BAE6FD', 20);
      if (window.GameAudio) window.GameAudio.playBoost();
      return;
    }

    if (held.kind === 'xp_bottle') {
      if (!consumeHeldOne()) return;
      mc.xp = (mc.xp || 0) + 25;
      while (mc.xp >= mc.level * 20) {
        mc.xp -= mc.level * 20;
        mc.level += 1;
      }
      spawnBlockParticles(pl.x, pl.y + 1.1, pl.z, '#A3E635', 16);
      if (window.GameAudio) window.GameAudio.playCoin();
      if (hostApi) hostApi.showToast(`+25 опыта! Уровень ${mc.level}`, 'gold');
      return;
    }

    if (held.kind === 'enchant_book') {
      if (!consumeHeldOne()) return;
      pl.strengthBuff = 40;
      pl.speedBuff = 40;
      spawnBlockParticles(pl.x, pl.y + 1.0, pl.z, '#C084FC', 22);
      if (window.GameAudio) window.GameAudio.playHatch(true);
      if (hostApi) hostApi.showToast('Зачарование активировано: Сила + Скорость!', 'gold');
      return;
    }

    // 6. Water / Lava / Snow Buckets
    if ((held.kind === 'bucket_water' || held.kind === 'bucket_lava' || held.kind === 'bucket_snow') && targetHit) {
      const px = targetHit.x + targetHit.nx;
      const py = targetHit.y + targetHit.ny;
      const pz = targetHit.z + targetHit.nz;
      const liqId = held.kind === 'bucket_water'
        ? Data.BLOCK_ID_BY_KEY.water
        : held.kind === 'bucket_lava'
          ? Data.BLOCK_ID_BY_KEY.lava
          : Data.BLOCK_ID_BY_KEY.snow;
      voxelWorld.setBlock(px, py, pz, liqId);
      pl.swingAnim = pl.swingDur;
      if (window.GameAudio) window.GameAudio.playClick();
      return;
    }

    // 7. Flint & Steel -> Ignite targeted TNT or spawn fire spark!
    if (held.kind === 'flint' && targetHit) {
      if (targetHit.blockId === Data.BLOCK_ID_BY_KEY.tnt) {
        voxelWorld.setBlock(targetHit.x, targetHit.y, targetHit.z, 0);
        triggerExplosion(targetHit.x + 0.5, targetHit.y + 0.5, targetHit.z + 0.5, 4);
      } else {
        spawnBlockParticles(targetHit.x + targetHit.nx, targetHit.y + targetHit.ny, targetHit.z + targetHit.nz, '#F97316', 12);
      }
      pl.swingAnim = pl.swingDur;
      return;
    }

    // 8. Equip armor directly if holding an armor piece
    if (held.kind === 'armor' && held.armorSlot) {
      const prev = mc.armor[held.armorSlot];
      mc.armor[held.armorSlot] = held.id;
      consumeHeldOne();
      if (prev && mc.gameMode !== 'creative') addItem(prev, 1);
      if (window.GameAudio) window.GameAudio.playMount();
      if (hostApi) hostApi.showToast(`Надето: ${held.name}`, 'gold');
      updateHud();
      return;
    }

    // 9. Place Block!
    if (held.kind === 'block' && targetHit) {
      const px = targetHit.x + targetHit.nx;
      const py = targetHit.y + targetHit.ny;
      const pz = targetHit.z + targetHit.nz;
      if (py <= 0 || py >= World.WORLD_HEIGHT - 1) return;

      // Prevent placing solid block directly inside player's own hitbox
      const blkDef = Data.getBlockById(held.blockId);
      if (blkDef.solid) {
        const dx = Math.abs(pl.x - (px + 0.5));
        const dz = Math.abs(pl.z - (pz + 0.5));
        const dyOverlap = py >= Math.floor(pl.y) && py <= Math.floor(pl.y + 1.7);
        if (dx < 0.72 && dz < 0.72 && dyOverlap) return;
      }

      if (voxelWorld.setBlock(px, py, pz, held.blockId)) {
        consumeHeldOne();
        pl.swingAnim = pl.swingDur;
        mc.blocksPlaced = (mc.blocksPlaced || 0) + 1;
        if (window.GameAudio) window.GameAudio.playMount();
      }
    }
  }

  /* ==================== DAMAGE, MOBS & PROJECTILES ==================== */
  function damagePlayer(amount, sourceName) {
    const mc = getMcState();
    if (mc.gameMode === 'creative') return;
    const def = getArmorDefense();
    const shieldBonus = (getHeldItemDef() && getHeldItemDef().kind === 'shield') ? 0.55 : 1.0;
    const reduction = Math.min(0.82, def * 0.027);
    const reduced = Math.max(1, Math.round(amount * (1 - reduction) * shieldBonus));
    mc.hp = Math.max(0, mc.hp - reduced);
    pl.hurtFlash = 0.42;
    if (window.GameAudio) window.GameAudio.playHitmarker(false);

    if (mc.hp <= 0) {
      // Auto-trigger Totem of Undying if player carries one!
      if (countItem('totem') > 0) {
        consumeItem('totem', 1);
        mc.hp = 16;
        pl.regenBuff = 12;
        spawnBlockParticles(pl.x, pl.y + 1, pl.z, '#FACC15', 30);
        if (window.GameAudio) window.GameAudio.playHatch(true);
        if (hostApi) hostApi.showToast('Тотем бессмертия спас тебя!', 'gold');
      } else {
        mc.hp = 20;
        mc.hunger = 20;
        pl.x = 4.5; pl.z = 4.5;
        pl.y = voxelWorld.getHighestSolidY(pl.x, pl.z) + 1.2;
        pl.vy = 0;
        if (hostApi) hostApi.showToast(`Поражение (${sourceName}) — возрождение в деревне!`, 'violet');
      }
    }
    updateHud();
  }

  function damageMob(m, dmg, kx, kz) {
    m.hp -= dmg;
    m.hurtFlash = 0.25;
    m.vx = (kx || 0) * 6.5;
    m.vz = (kz || 0) * 6.5;
    m.vy = 3.8;
    spawnBlockParticles(m.x, m.y + 0.9, m.z, '#EF4444', 8);
    if (m.hp <= 0) {
      const idx = mobs.indexOf(m);
      if (idx >= 0) mobs.splice(idx, 1);
      const def = Data.MOB_TYPES[m.type];
      const mc = getMcState();
      mc.mobsDefeated = (mc.mobsDefeated || 0) + 1;
      mc.xp = (mc.xp || 0) + (def.hostile ? 8 : 3);
      if (def.drop) addItem(def.drop, def.dropQty || 1);
      if (def.drop2) addItem(def.drop2, 1);
      spawnBlockParticles(m.x, m.y + 0.9, m.z, '#F8FAFC', 14);
      if (window.GameAudio) window.GameAudio.playCoin();
      if (hostApi) hostApi.showToast(`Побеждён ${def.name}! +${Data.getItemById(def.drop).name}`, 'gold');
    }
  }

  function spawnNearbyMob() {
    if (mobs.length >= 12 || !voxelWorld) return;
    const mc = getMcState();
    const isNight = mc.timeOfDay > 0.56 || mc.timeOfDay < 0.08;
    const angle = Math.random() * Math.PI * 2;
    const dist = 12 + Math.random() * 18;
    const mx = pl.x + Math.cos(angle) * dist;
    const mz = pl.z + Math.sin(angle) * dist;
    if (Math.abs(mx) > World.WORLD_HALF - 16 || Math.abs(mz) > World.WORLD_HALF - 16) return;
    const sy = voxelWorld.getHighestSolidY(mx, mz);
    const surfBlk = voxelWorld.getBlock(mx, sy, mz);
    if (surfBlk === Data.BLOCK_ID_BY_KEY.water || surfBlk === Data.BLOCK_ID_BY_KEY.lava) return;

    const pool = isNight
      ? ['zombie', 'skeleton', 'creeper', 'enderman', 'zombie', 'pig']
      : ['pig', 'cow', 'sheep', 'pig', 'cow', 'zombie', 'creeper'];
    const type = pool[Math.floor(Math.random() * pool.length)];
    const def = Data.MOB_TYPES[type];
    mobs.push({
      type,
      x: mx, y: sy + 1.05, z: mz,
      vx: 0, vy: 0, vz: 0,
      yaw: Math.random() * Math.PI * 2,
      hp: def.hp,
      walkCycle: 0,
      aiTimer: 1 + Math.random() * 2,
      attackCd: 0,
      hurtFlash: 0,
      fuseTimer: 0
    });
  }

  function updateMobsAndProjectiles(dt) {
    const mc = getMcState();
    mobSpawnTimer -= dt;
    if (mobSpawnTimer <= 0) {
      mobSpawnTimer = 2.6;
      spawnNearbyMob();
    }

    for (let i = mobs.length - 1; i >= 0; i--) {
      const m = mobs[i];
      const def = Data.MOB_TYPES[m.type];
      const dx = pl.x - m.x, dz = pl.z - m.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 44) { mobs.splice(i, 1); continue; }
      if (m.hurtFlash > 0) m.hurtFlash = Math.max(0, m.hurtFlash - dt);
      if (m.attackCd > 0) m.attackCd -= dt;

      let moveX = 0, moveZ = 0;
      if (def.hostile && mc.gameMode !== 'creative' && dist < 18) {
        m.yaw = Math.atan2(dx, dz);
        if (dist > 1.55) {
          moveX = (dx / dist) * def.speed;
          moveZ = (dz / dist) * def.speed;
        }
        if (def.explodes && dist < 2.6) {
          m.fuseTimer += dt;
          if (m.fuseTimer > 1.2) {
            mobs.splice(i, 1);
            triggerExplosion(m.x, m.y + 0.8, m.z, 3);
            continue;
          }
        } else if (dist < 2.0 && m.attackCd <= 0) {
          m.attackCd = 1.15;
          damagePlayer(def.dmg, def.name);
        }
      } else {
        m.aiTimer -= dt;
        if (m.aiTimer <= 0) {
          m.aiTimer = 1.8 + Math.random() * 2.5;
          m.yaw = Math.random() * Math.PI * 2;
          m.wandering = Math.random() < 0.65;
        }
        if (m.wandering) {
          moveX = Math.sin(m.yaw) * def.speed * 0.55;
          moveZ = Math.cos(m.yaw) * def.speed * 0.55;
        }
      }

      // Apply knockback + movement
      m.vx *= Math.max(0, 1 - dt * 6);
      m.vz *= Math.max(0, 1 - dt * 6);
      const stepX = (moveX + m.vx) * dt;
      const stepZ = (moveZ + m.vz) * dt;
      const nx = m.x + stepX, nz = m.z + stepZ;
      if (!voxelWorld.isSolid(nx, m.y + 0.2, m.z) && !voxelWorld.isSolid(nx, m.y + 1.1, m.z)) {
        m.x = nx;
      } else if (m.vy === 0 && !voxelWorld.isSolid(nx, m.y + 1.3, m.z)) {
        m.vy = 6.8;
      }
      if (!voxelWorld.isSolid(m.x, m.y + 0.2, nz) && !voxelWorld.isSolid(m.x, m.y + 1.1, nz)) {
        m.z = nz;
      }
      if (Math.hypot(moveX, moveZ) > 0.2) m.walkCycle += dt * 7.5;

      m.vy = Math.max(-20, m.vy - 20 * dt);
      const ny = m.y + m.vy * dt;
      if (!voxelWorld.isSolid(m.x, ny, m.z)) {
        m.y = ny;
      } else {
        if (m.vy < 0) m.y = Math.floor(m.y + 0.1);
        m.vy = 0;
      }
      if (m.y < 1) mobs.splice(i, 1);
    }

    // Update Arrows, Tridents, Ender Pearls
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      p.vy -= 14.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      let hit = false;
      for (let j = mobs.length - 1; j >= 0; j--) {
        const m = mobs[j];
        const def = Data.MOB_TYPES[m.type];
        if (Math.hypot(m.x - p.x, m.z - p.z) < 0.9 && p.y >= m.y && p.y <= m.y + def.h + 0.2) {
          if (p.dmg > 0) {
            damageMob(m, p.dmg, p.vx * 0.08, p.vz * 0.08);
            if (window.GameAudio) window.GameAudio.playHitmarker(true);
          }
          hit = true;
          break;
        }
      }
      if (!hit && voxelWorld.isSolid(p.x, p.y, p.z)) hit = true;

      if (hit || p.life <= 0) {
        if (p.kind === 'pearl' && hit) {
          pl.x = p.x - p.vx * 0.04;
          pl.z = p.z - p.vz * 0.04;
          pl.y = Math.max(p.y + 0.2, voxelWorld.getHighestSolidY(pl.x, pl.z) + 1.1);
          pl.vy = 0;
          spawnBlockParticles(pl.x, pl.y + 0.8, pl.z, '#14B8A6', 18);
          if (window.GameAudio) window.GameAudio.playRing();
        } else if (p.kind === 'fireball' && hit) {
          triggerExplosion(p.x, p.y, p.z, p.explodeRadius || 2);
        } else if (p.kind === 'iceball' && hit) {
          spawnBlockParticles(p.x, p.y, p.z, '#38BDF8', 14);
        } else if (p.kind === 'bolt' && hit) {
          spawnBlockParticles(p.x, p.y, p.z, '#FACC15', 18);
          spawnBlockParticles(p.x, p.y, p.z, '#C084FC', 12);
        } else if (hit) {
          spawnBlockParticles(p.x, p.y, p.z, '#FEF08A', 6);
        }
        projectiles.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { particles.splice(i, 1); continue; }
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt;
      pt.vy -= 11 * dt;
    }
  }

  /* ==================== MAIN UPDATE & RENDER ==================== */
  function ensureAssets(renderer) {
    if (!commonProps) commonProps = World.buildCommonProps(renderer);
    if (!voxelWorld) {
      const mc = getMcState();
      voxelWorld = new World.VoxelWorld(mc.seed || 202607, mc.edits);
      // Pre-load 3x3 chunks right around spawn immediately so first frame has full solid ground!
      const pcx = Math.floor(pl.x / World.CHUNK_SIZE);
      const pcz = Math.floor(pl.z / World.CHUNK_SIZE);
      for (let dz = -2; dz <= 2; dz++) {
        for (let dx = -2; dx <= 2; dx++) {
          const ch = voxelWorld.ensureChunk(pcx + dx, pcz + dz);
          if (Math.abs(dx) <= 1 && Math.abs(dz) <= 1) voxelWorld.buildChunkMesh(renderer, ch);
        }
      }
      // Make sure player isn't stuck inside ground
      const safeY = voxelWorld.getHighestSolidY(pl.x, pl.z) + 1.15;
      if (pl.y < safeY || collidesPlayer(pl.x, pl.y, pl.z)) pl.y = safeY;
    }
  }

  function getHeldMesh(renderer, itemId) {
    const key = itemId || '__hand';
    if (!heldMeshCache[key]) {
      heldMeshCache[key] = World.buildHeldItemMesh(renderer, itemId);
    }
    return heldMeshCache[key];
  }

  function getMobRig(renderer, type) {
    if (!mobRigCache[type]) mobRigCache[type] = World.buildMobRig(renderer, type);
    return mobRigCache[type];
  }

  function updateAndRender(dt, timeSec) {
    if (!active || !hostApi) return;
    const renderer = hostApi.getRenderer();
    if (!renderer) return;
    ensureAssets(renderer);

    const mc = getMcState();

    // Stream chunks dynamically across the 1024x1024 big world!
    voxelWorld.updateChunks(renderer, pl.x, pl.z, renderer.highQuality ? 3 : 2);

    if (!activeModal) {
      // Day/Night clock (1 full cycle ~ 4 minutes)
      mc.timeOfDay = ((mc.timeOfDay || 0.22) + dt / 240) % 1;

      if (pl.swingAnim > 0) pl.swingAnim = Math.max(0, pl.swingAnim - dt);
      if (pl.hurtFlash > 0) pl.hurtFlash = Math.max(0, pl.hurtFlash - dt);
      if (pl.attackCd > 0) pl.attackCd = Math.max(0, pl.attackCd - dt);
      if (pl.useCd > 0) pl.useCd = Math.max(0, pl.useCd - dt);
      if (pl.speedBuff > 0) pl.speedBuff = Math.max(0, pl.speedBuff - dt);
      if (pl.strengthBuff > 0) pl.strengthBuff = Math.max(0, pl.strengthBuff - dt);
      if (pl.jumpBuff > 0) pl.jumpBuff = Math.max(0, pl.jumpBuff - dt);
      if (pl.fireResBuff > 0) pl.fireResBuff = Math.max(0, pl.fireResBuff - dt);
      if (pl.regenBuff > 0) {
        pl.regenBuff = Math.max(0, pl.regenBuff - dt);
        mc.hp = Math.min(20, mc.hp + dt * 1.4);
      } else if (hasArmorPerk('regen') && mc.hp < 20) {
        mc.hp = Math.min(20, mc.hp + dt * 0.35);
      }

      movePlayerPhysics(dt);
      targetHit = raycastVoxel(6.0);

      // Continuous block mining while holding Mine button
      if (mineHold) {
        if (pl.swingAnim <= 0.04) pl.swingAnim = pl.swingDur;
        const hitMob = performPrimaryAttackOrMine();
        if (!hitMob && targetHit) {
          if (!miningState.active || miningState.x !== targetHit.x || miningState.y !== targetHit.y || miningState.z !== targetHit.z) {
            miningState.active = true;
            miningState.x = targetHit.x;
            miningState.y = targetHit.y;
            miningState.z = targetHit.z;
            miningState.progress = 0;
            miningState.needed = computeBreakTime(targetHit.blockId);
          }
          miningState.progress += dt;
          if (Math.random() < dt * 10) {
            const bDef = Data.getBlockById(targetHit.blockId);
            spawnBlockParticles(targetHit.x, targetHit.y, targetHit.z, bDef.side || bDef.top, 2);
          }
          if (miningState.progress >= miningState.needed) {
            finishBreakBlock(targetHit.x, targetHit.y, targetHit.z, targetHit.blockId);
            miningState.active = false;
            miningState.progress = 0;
          }
        } else {
          miningState.active = false;
          miningState.progress = 0;
        }
      } else {
        miningState.active = false;
        miningState.progress = 0;
      }

      if (placeHold && pl.useCd <= 0) {
        performSecondaryAction();
      }

      updateMobsAndProjectiles(dt);

      // Periodic lightweight HUD + save position sync
      hudSyncTimer -= dt;
      if (hudSyncTimer <= 0) {
        hudSyncTimer = 0.2;
        updateLiveStatusHud();
      }
      savePosTimer -= dt;
      if (savePosTimer <= 0) {
        savePosTimer = 2.0;
        mc.pos = { x: +pl.x.toFixed(2), y: +pl.y.toFixed(2), z: +pl.z.toFixed(2), yaw: +pl.yaw.toFixed(3), pitch: +pl.pitch.toFixed(3) };
        mc.edits = voxelWorld.edits;
      }
    }

    // ==================== 3D WEBGL RENDER ====================
    const eye = getEyePos();
    const fwd = getForwardVec(pl.yaw, pl.pitch);
    const target = [eye[0] + fwd[0] * 10, eye[1] + fwd[1] * 10, eye[2] + fwd[2] * 10];
    const sunAng = (mc.timeOfDay || 0.22) * Math.PI * 2;

    /* Dynamic day/night atmosphere synced to the orbiting sun & moon meshes */
    if (renderer.setAtmosphere) {
      const sunEl = Math.sin(sunAng);
      const dayF = Math.min(1, Math.max(0, (sunEl + 0.06) / 0.42));
      const duskF = Math.min(1, Math.max(0, 1 - Math.abs(sunEl) * 3.2 - 0.12)) * (sunEl > -0.22 ? 1 : 0.3);
      const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      let skyTop = lerp3([0.02, 0.04, 0.15], [0.16, 0.44, 0.92], dayF);
      let skyMid = lerp3([0.06, 0.10, 0.27], [0.40, 0.71, 1.0], dayF);
      let skyBot = lerp3([0.13, 0.18, 0.40], [0.85, 0.95, 1.0], dayF);
      let fogC = lerp3([0.10, 0.15, 0.30], [0.69, 0.87, 0.97], dayF);
      skyTop = lerp3(skyTop, [0.24, 0.16, 0.39], duskF * 0.72);
      skyMid = lerp3(skyMid, [0.71, 0.29, 0.48], duskF * 0.72);
      skyBot = lerp3(skyBot, [1.0, 0.70, 0.42], duskF * 0.8);
      fogC = lerp3(fogC, [0.94, 0.64, 0.42], duskF * 0.7);
      renderer.setAtmosphere({
        skyTop, skyMid, skyBot, fogColor: fogC,
        sunDir: [Math.cos(sunAng) * 0.72, Math.sin(sunAng), -0.3],
        sunColor: duskF > 0.35 ? [1.0, 0.62, 0.32] : [1.0, 0.95, 0.77],
        sunI: 0.22 + dayF * 0.95 + duskF * 0.25,
        fogNear: 85, fogFar: 380, fogMax: 0.72,
        cloudColor: lerp3([0.16, 0.20, 0.38], [1, 1, 1], dayF),
        cloudAmt: 0.25 + dayF * 0.3,
        stars: (1 - dayF) * (1 - duskF * 0.55),
        exposure: 0.88 + dayF * 0.14,
        saturation: 1.1, detail: 0.16
      });
    }
    renderer.beginFrame(eye, target, timeSec, 68, 0.1);

    // 1. Sun & Moon orbiting overhead
    Mat4.fromTRS(matTemp, eye[0] + Math.cos(sunAng) * 180, eye[1] + Math.sin(sunAng) * 180, eye[2] - 40, 0, 0, 0, 1, 1, 1);
    renderer.drawMesh(commonProps.sun, matTemp);
    Mat4.fromTRS(matTemp, eye[0] - Math.cos(sunAng) * 180, eye[1] - Math.sin(sunAng) * 180, eye[2] - 40, 0, 0, 0, 1, 1, 1);
    renderer.drawMesh(commonProps.moon, matTemp);

    // 2. All Visible Streamed Voxel Chunks!
    Mat4.identity(matIdentity);
    for (const ch of voxelWorld.chunks.values()) {
      if (ch.mesh && ch.mesh.count > 0) {
        renderer.drawMesh(ch.mesh, matIdentity);
      }
    }

    // 3. Crisp 3D Selection Wireframe around targeted block
    if (targetHit && !activeModal) {
      Mat4.fromTRS(matTemp, targetHit.x, targetHit.y, targetHit.z, 0, 0, 0, 1, 1, 1);
      renderer.drawMesh(commonProps.selectionBox, matTemp, miningState.active ? 1 : 0, '#FEF08A');
    }

    // 4. Living 3D Voxel Mobs
    for (let i = 0; i < mobs.length; i++) {
      const m = mobs[i];
      const rig = getMobRig(renderer, m.type);
      Mat4.fromTRS(matTemp, m.x, m.y + 0.02, m.z, 0, 0, 0, 1, 1, 1);
      renderer.drawMesh(commonProps.shadow, matTemp);

      const swing = Math.sin(m.walkCycle) * 0.48;
      const flashMode = m.hurtFlash > 0 || (m.fuseTimer > 0 && Math.floor(timeSec * 14) % 2 === 0) ? 1 : 0;
      const flashCol = m.fuseTimer > 0 ? '#FFFFFF' : '#EF4444';
      Mat4.fromTRS(matTemp, m.x, m.y, m.z, 0, m.yaw, 0, 1, 1, 1);
      renderer.drawMesh(rig.body, matTemp, flashMode, flashCol);

      Mat4.fromTRS(matChild, 0, 0.45, 0, swing, 0, 0, 1, 1, 1);
      Mat4.multiply(matLeg, matTemp, matChild);
      Mat4.fromTRS(matChild, 0, -0.45, 0, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(matLeg, matLeg, matChild);
      renderer.drawMesh(rig.legL, matLeg, flashMode, flashCol);

      Mat4.fromTRS(matChild, 0, 0.45, 0, -swing, 0, 0, 1, 1, 1);
      Mat4.multiply(matLeg, matTemp, matChild);
      Mat4.fromTRS(matChild, 0, -0.45, 0, 0, 0, 0, 1, 1, 1);
      Mat4.multiply(matLeg, matLeg, matChild);
      renderer.drawMesh(rig.legR, matLeg, flashMode, flashCol);
    }

    // 5. Flying Projectiles (Arrows, Tridents, Ender Pearls, Magic Orbs)
    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      const mesh = p.kind === 'pearl'
        ? commonProps.pearl
        : p.kind === 'trident'
          ? commonProps.trident
          : p.kind === 'fireball'
            ? commonProps.fireball
            : p.kind === 'iceball'
              ? commonProps.iceball
              : p.kind === 'bolt'
                ? commonProps.bolt
                : commonProps.arrow;
      const pyaw = Math.atan2(p.vx, p.vz);
      const spd = Math.max(0.1, Math.hypot(p.vx, p.vy, p.vz));
      const ppitch = -Math.asin(Math.max(-1, Math.min(1, p.vy / spd)));
      Mat4.fromTRS(matTemp, p.x, p.y, p.z, ppitch, pyaw, 0, 1, 1, 1);
      renderer.drawMesh(mesh, matTemp);
    }

    // 6. Block & Combat Particles
    renderer.drawParticles(particles);

    // 7. First-Person 3D Held Tool / Sword / Block Viewmodel
    renderer.clearDepth();
    const heldEntry = getHeldEntry();
    const heldObj = getHeldMesh(renderer, heldEntry ? heldEntry.id : null);
    const bobX = Math.cos(pl.bobCycle) * 0.018;
    const bobY = Math.abs(Math.sin(pl.bobCycle)) * 0.022;
    let swX = 0, swY = 0, swZ = 0, swRx = 0, swRy = 0, swRz = 0;
    if (pl.swingAnim > 0) {
      const u = 1 - pl.swingAnim / pl.swingDur;
      const p = Math.sin(u * Math.PI);
      swX = -p * 0.14;
      swY = p * 0.06;
      swZ = -p * 0.14;
      swRx = -p * 0.95;
      swRy = p * 0.35;
      swRz = p * 0.45;
    }

    Mat4.fromTRS(matFp, eye[0], eye[1], eye[2], 0, pl.yaw, 0, 1, 1, 1);
    Mat4.fromTRS(matFpRot, 0, 0, 0, pl.pitch, 0, 0, 1, 1, 1);
    Mat4.multiply(matFp, matFp, matFpRot);
    Mat4.fromTRS(matChild, bobX + swX, -bobY + swY, swZ, swRx, swRy, swRz, 1, 1, 1);
    Mat4.multiply(matTemp, matFp, matChild);
    renderer.drawMesh(heldObj.mesh, matTemp, heldObj.glow ? 1 : 0, heldObj.color);

    renderer.endFrame();
  }

  /* ==================== HUD & MODALS ==================== */
  function updateLiveStatusHud() {
    const mc = getMcState();
    const biomeId = World.getBiomeAt(Math.floor(pl.x), Math.floor(pl.z), mc.seed || 202607);
    const bDef = Data.BIOMES[biomeId] || Data.BIOMES.plains;
    const isNight = mc.timeOfDay > 0.56 || mc.timeOfDay < 0.08;

    const coordsEl = $('mcCoordsLine');
    if (coordsEl) {
      coordsEl.textContent = `X:${Math.floor(pl.x)} Y:${Math.floor(pl.y)} Z:${Math.floor(pl.z)} • ${bDef.name} • ${isNight ? 'Ночь' : 'День'}`;
    }

    // Mining progress ring / bar
    const progWrap = $('mcMineProgWrap');
    const progFill = $('mcMineProgFill');
    if (progWrap && progFill) {
      if (miningState.active && miningState.needed > 0.12 && miningState.needed < 500) {
        progWrap.classList.remove('hidden');
        const pct = Math.min(100, Math.round((miningState.progress / miningState.needed) * 100));
        progFill.style.width = pct + '%';
      } else {
        progWrap.classList.add('hidden');
      }
    }

    // Target block tooltip
    const tgtEl = $('mcTargetLabel');
    if (tgtEl) {
      if (targetHit) {
        const blk = Data.getBlockById(targetHit.blockId);
        tgtEl.textContent = blk.name;
        tgtEl.classList.remove('hidden');
      } else {
        tgtEl.classList.add('hidden');
      }
    }

    // Hurt red vignette
    const hurtEl = $('mcHurtOverlay');
    if (hurtEl) hurtEl.style.opacity = pl.hurtFlash > 0 ? String(Math.min(0.7, pl.hurtFlash * 1.8)) : '0';
  }

  function updateHud() {
    const mc = getMcState();
    const isCreative = mc.gameMode === 'creative';
    if ($('mcHpVal')) $('mcHpVal').textContent = isCreative ? '∞' : `${Math.ceil(mc.hp)}/20`;
    if ($('mcHpFill')) $('mcHpFill').style.width = (isCreative ? 100 : (mc.hp / 20) * 100) + '%';
    if ($('mcArmorVal')) $('mcArmorVal').textContent = `${getArmorDefense()}/30`;
    if ($('mcArmorFill')) $('mcArmorFill').style.width = (getArmorDefense() / 30) * 100 + '%';
    if ($('mcModeBtn')) $('mcModeBtn').textContent = isCreative ? 'Креатив' : 'Выживание';
    if ($('mcFlyBtn')) {
      $('mcFlyBtn').classList.toggle('hidden', !isCreative);
      $('mcFlyBtn').classList.toggle('active', pl.flying);
      $('mcFlyBtn').textContent = pl.flying ? 'Полёт: ВКЛ' : 'Полёт: ВЫКЛ';
    }
    if ($('btnMcDown')) $('btnMcDown').classList.toggle('active', pl.crouch);
    renderHotbar();
    updateLiveStatusHud();
  }

  function renderHotbar() {
    const bar = $('mcHotbar');
    if (!bar) return;
    const mc = getMcState();
    const isCreative = mc.gameMode === 'creative';
    bar.innerHTML = mc.hotbar.map((entry, idx) => {
      const sel = mc.selectedSlot === idx ? 'active' : '';
      if (!entry) {
        return `<button class="mc-slot ${sel}" data-mc-slot="${idx}"><span class="mc-slot-num">${idx + 1}</span></button>`;
      }
      const def = Data.getItemById(entry.id);
      const qtyTxt = (!isCreative && def && def.stack > 1) ? `<span class="mc-slot-qty">${entry.count}</span>` : '';
      return `<button class="mc-slot ${sel}" data-mc-slot="${idx}" title="${def ? def.name : entry.id}">
        <span class="mc-slot-num">${idx + 1}</span>
        <div class="mc-slot-ic">${Data.getItemSvg(entry.id)}</div>
        ${qtyTxt}
      </button>`;
    }).join('');

    const held = getHeldItemDef();
    if ($('mcHeldName')) $('mcHeldName').textContent = held ? held.name : 'Рука';

    bar.querySelectorAll('[data-mc-slot]').forEach(btn => {
      btn.addEventListener('click', () => {
        mc.selectedSlot = parseInt(btn.dataset.mcSlot, 10) || 0;
        if (window.GameAudio) window.GameAudio.playClick();
        renderHotbar();
      });
    });
  }

  /* ==================== INVENTORY / CRAFTING / SMELTING / CREATIVE CATALOG / WORLD MAP ==================== */
  function openModal(kind) {
    activeModal = kind;
    mineHold = false;
    placeHold = false;
    if (kind === 'craft') invSubTab = 'craft';
    else if (kind === 'smelt') invSubTab = 'smelt';
    else if (kind === 'creative') invSubTab = 'creative';
    else if (kind === 'inventory') invSubTab = 'bag';
    const bd = $('mcSubBackdrop');
    if (bd) bd.classList.remove('hidden');
    renderModal();
  }

  function closeModal() {
    activeModal = null;
    const bd = $('mcSubBackdrop');
    if (bd) bd.classList.add('hidden');
    updateHud();
  }

  function renderModal() {
    const body = $('mcModalBody');
    const title = $('mcModalTitle');
    if (!body) return;
    const mc = getMcState();

    if (activeModal === 'world') {
      if (title) title.textContent = 'Большой мир 3D • Биомы и телепорт';
      const curBiome = World.getBiomeAt(Math.floor(pl.x), Math.floor(pl.z), mc.seed || 202607);
      const presets = [
        { name: 'Стартовая деревня (Равнины)', x: 4.5, z: 4.5, desc: 'Уютный дом с верстаком, печью и сундуком' },
        { name: 'Дубовый лес', x: 85, z: 60, desc: 'Деревья, дуб, берёза, ресурсы для старта' },
        { name: 'Пустынные дюны', x: 185, z: -140, desc: 'Песок, песчаник и кактусы' },
        { name: 'Снежные горы', x: -165, z: 155, desc: 'Высокие вершины, ели, лёд и снег' },
        { name: 'Джунгли', x: -120, z: -175, desc: 'Тропические деревья и арбузы' },
        { name: 'Каньон Меса', x: 240, z: 210, desc: 'Терракотовые плато и пещеры' }
      ];
      body.innerHTML = `<div class="mc-world-panel">
        <div class="mc-world-stats">
          <div><small>Мир</small><strong>1024 × 1024 × 48</strong></div>
          <div><small>Текущий биом</small><strong>${(Data.BIOMES[curBiome] || Data.BIOMES.plains).name}</strong></div>
          <div><small>Сломано блоков</small><strong>${mc.blocksBroken || 0}</strong></div>
          <div><small>Поставлено</small><strong>${mc.blocksPlaced || 0}</strong></div>
        </div>
        <div class="mc-world-actions">
          <button id="btnMcToggleDay" class="mc-btn mc-btn-gold">Сменить День / Ночь</button>
          <button id="btnMcToggleModeIn" class="mc-btn mc-btn-blue">Режим: ${mc.gameMode === 'creative' ? 'Креатив' : 'Выживание'}</button>
          <button id="btnMcNewSeed" class="mc-btn mc-btn-danger">Новый мир (сброс)</button>
        </div>
        <div class="mc-tp-title">Быстрый телепорт по большому миру:</div>
        <div class="mc-tp-grid">${presets.map((p, idx) => `
          <button class="mc-tp-card" data-mc-tp="${idx}">
            <strong>${p.name}</strong>
            <small>${p.desc} (X:${Math.round(p.x)} Z:${Math.round(p.z)})</small>
          </button>`).join('')}
        </div>
      </div>`;

      $('btnMcToggleDay').addEventListener('click', () => {
        const isNight = mc.timeOfDay > 0.56 || mc.timeOfDay < 0.08;
        mc.timeOfDay = isNight ? 0.22 : 0.72;
        if (window.GameAudio) window.GameAudio.playClick();
        if (hostApi) hostApi.showToast(isNight ? 'Наступил день!' : 'Наступила ночь!', 'blue');
        renderModal();
      });
      $('btnMcToggleModeIn').addEventListener('click', () => {
        toggleGameMode();
        renderModal();
      });
      $('btnMcNewSeed').addEventListener('click', () => {
        mc.seed = Math.floor(100000 + Math.random() * 899999);
        mc.edits = {};
        mc.hotbar = [null, null, null, null, null, null, null, null, null];
        mc.bag = [];
        mc.armor = { helmet: null, chestplate: null, leggings: null, boots: null };
        mc.hp = 20;
        mc.hunger = 20;
        mc.xp = 0;
        mc.level = 1;
        mc.blocksBroken = 0;
        mc.blocksPlaced = 0;
        mc.mobsDefeated = 0;
        mc.starterVersion = 2;
        if (voxelWorld && hostApi.getRenderer()) voxelWorld.disposeAll(hostApi.getRenderer());
        voxelWorld = null;
        pl.x = 4.5; pl.z = 4.5; pl.y = 22;
        mobs.length = 0;
        if (hostApi) { hostApi.saveNow(); hostApi.showToast('Создан новый чистый мир (инвентарь пуст)!', 'gold'); }
        closeModal();
      });
      body.querySelectorAll('[data-mc-tp]').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = presets[parseInt(btn.dataset.mcTp, 10)];
          if (!p) return;
          pl.x = p.x; pl.z = p.z;
          pl.y = voxelWorld.getHighestSolidY(p.x, p.z) + 1.3;
          pl.vy = 0;
          if (window.GameAudio) window.GameAudio.playRing();
          if (hostApi) hostApi.showToast(`Телепорт: ${p.name}`, 'blue');
          closeModal();
        });
      });
      return;
    }

    if (title) title.textContent = 'Майнкрафт 3D • Инвентарь, Верстак и Все Вещи';
    const tabsHtml = `<div class="mc-tabs-row">
      <button class="mc-tab-btn ${invSubTab === 'bag' ? 'active' : ''}" data-mc-tab="bag">Рюкзак</button>
      <button class="mc-tab-btn ${invSubTab === 'craft' ? 'active' : ''}" data-mc-tab="craft">Верстак</button>
      <button class="mc-tab-btn ${invSubTab === 'smelt' ? 'active' : ''}" data-mc-tab="smelt">Печь</button>
      <button class="mc-tab-btn ${invSubTab === 'armor' ? 'active' : ''}" data-mc-tab="armor">Броня</button>
      <button class="mc-tab-btn ${invSubTab === 'creative' ? 'active' : ''}" data-mc-tab="creative">Все вещи (${Data.ITEM_ORDER.length})</button>
    </div>`;

    let innerHtml = '';
    const qNorm = searchQuery.trim().toLowerCase();

    if (invSubTab === 'bag') {
      innerHtml = `<div class="mc-section-lbl">Нажми на предмет в рюкзаке, чтобы поместить в активный слот #${mc.selectedSlot + 1} (или надеть броню):</div>
        <div class="mc-bag-grid">${mc.bag.length === 0
          ? '<div class="mc-empty">Рюкзак пуст — добывай дерево, камень и руды в мире, чтобы скрафтить снаряжение!</div>'
          : mc.bag.map((entry, idx) => {
            const def = Data.getItemById(entry.id);
            if (!def) return '';
            return `<button class="mc-item-card" data-mc-bag="${idx}">
              <div class="mc-item-art">${Data.getItemSvg(entry.id)}</div>
              <div class="mc-item-name">${escapeHtml(def.name)}</div>
              <span class="mc-item-cnt">${entry.count}</span>
            </button>`;
          }).join('')}
        </div>`;
    } else if (invSubTab === 'armor') {
      const slots = [
        { k: 'helmet', lbl: 'Шлем' },
        { k: 'chestplate', lbl: 'Нагрудник' },
        { k: 'leggings', lbl: 'Поножи' },
        { k: 'boots', lbl: 'Ботинки' }
      ];
      const perks = [];
      if (hasArmorPerk('glide')) perks.push('Элитры: полёт/планирование (удерживай Прыжок)');
      if (hasArmorPerk('jump')) perks.push('Слизневые ботинки: супер-прыжок');
      if (hasArmorPerk('regen')) perks.push('Корона: регенерация HP');
      if (hasArmorPerk('might')) perks.push('Боевой бонус: +18% урона');
      const armorItems = Data.ITEM_ORDER.map(id => Data.getItemById(id)).filter(it => it && it.kind === 'armor');
      innerHtml = `<div class="mc-armor-equipped">
        ${slots.map(s => {
          const eqId = mc.armor[s.k];
          const eqDef = eqId ? Data.getItemById(eqId) : null;
          return `<div class="mc-armor-slot ${eqId ? 'clickable' : ''}" data-mc-unequip="${s.k}" title="${eqId ? 'Нажми, чтобы снять' : ''}">
            <small>${s.lbl}</small>
            <div class="mc-item-art">${eqId ? Data.getItemSvg(eqId) : ''}</div>
            <strong>${eqDef ? escapeHtml(eqDef.name) : 'Пусто'}</strong>
          </div>`;
        }).join('')}
      </div>
      <div class="mc-perk-row">
        <span class="mc-perk-pill">Защита: ${getArmorDefense()}/30</span>
        ${perks.map(p => `<span class="mc-perk-pill">${escapeHtml(p)}</span>`).join('')}
      </div>
      <div class="mc-section-lbl">Нажми на броню (из инвентаря или в Креативе), чтобы надеть • Нажми на слот сверху, чтобы снять:</div>
      <div class="mc-bag-grid">${armorItems.map(it => {
        const has = mc.gameMode === 'creative' || countItem(it.id) > 0 || mc.armor[it.armorSlot] === it.id;
        const isEq = mc.armor[it.armorSlot] === it.id;
        return `<button class="mc-item-card ${isEq ? 'is-equipped' : !has ? 'is-dim' : ''}" data-mc-equip-armor="${it.id}">
          <div class="mc-item-art">${Data.getItemSvg(it.id)}</div>
          <div class="mc-item-name">${escapeHtml(it.name)}</div>
          <span class="mc-item-cnt">+${it.defense}</span>
        </button>`;
      }).join('')}</div>`;
    } else if (invSubTab === 'craft' || invSubTab === 'smelt') {
      const isSmelt = invSubTab === 'smelt';
      const cats = [
        { id: 'all', lbl: 'Все' },
        { id: 'weapons', lbl: 'Мечи и оружие' },
        { id: 'tools', lbl: 'Инструменты' },
        { id: 'armor', lbl: 'Броня' },
        { id: 'basics', lbl: 'Базовые' },
        { id: 'food', lbl: 'Еда и зелья' },
        { id: 'blocks', lbl: 'Блоки' }
      ];
      const list = Data.RECIPES.filter(r => {
        if (isSmelt) {
          if (!r.furnace && r.cat !== 'smelt') return false;
        } else {
          if (r.furnace) return false;
          if (craftCat !== 'all' && r.cat !== craftCat) return false;
        }
        if (qNorm) {
          const outDef = Data.getItemById(r.out);
          if (!outDef || !outDef.name.toLowerCase().includes(qNorm)) return false;
        }
        return true;
      });
      innerHtml = `${!isSmelt ? `<div class="mc-cat-row">${cats.map(c => `<button class="mc-cat-pill ${craftCat === c.id ? 'active' : ''}" data-mc-ccat="${c.id}">${c.lbl}</button>`).join('')}</div>` : ''}
      <div class="mc-search-row">
        <input id="mcItemSearch" class="mc-search-input" type="search" placeholder="Поиск рецепта (${list.length})..." value="${escapeHtml(searchQuery)}" />
      </div>
      <div class="mc-recipe-list">${list.length === 0 ? '<div class="mc-empty">Рецепты не найдены</div>' : list.map(r => {
        const outDef = Data.getItemById(r.out);
        if (!outDef) return '';
        let canCraft = true;
        const ings = Object.entries(r.ing).map(([k, req]) => {
          const have = countItem(k);
          if (have < req && mc.gameMode !== 'creative') canCraft = false;
          const idf = Data.getItemById(k);
          return `<span class="mc-ing ${have >= req || mc.gameMode === 'creative' ? 'ok' : 'no'}">${escapeHtml(idf ? idf.name : k)} ${have}/${req}</span>`;
        }).join('');
        return `<div class="mc-recipe-row">
          <div class="mc-item-art">${Data.getItemSvg(r.out)}</div>
          <div class="mc-recipe-info">
            <strong>${escapeHtml(outDef.name)} ${r.qty > 1 ? '×' + r.qty : ''}</strong>
            <div class="mc-ing-list">${ings}</div>
          </div>
          <button class="mc-craft-btn ${canCraft ? '' : 'disabled'}" data-mc-craft="${r.id}">${isSmelt ? 'Переплавить' : 'Скрафтить'}</button>
        </div>`;
      }).join('')}</div>`;
    } else {
      // ALL ITEMS CATALOG (380+ Items: 12 Tiers of Tools/Weapons, 15 Armor Sets + Special Gear, Magic Staves, Food, Potions, 98 Blocks!)
      const cats = [
        { id: 'all', lbl: 'Все' },
        { id: 'weapons', lbl: 'Мечи и оружие' },
        { id: 'tools', lbl: 'Инструменты' },
        { id: 'armor', lbl: 'Броня' },
        { id: 'blocks', lbl: 'Блоки' },
        { id: 'food', lbl: 'Еда и зелья' },
        { id: 'materials', lbl: 'Ресурсы' }
      ];
      const items = Data.ITEM_ORDER.map(id => Data.getItemById(id)).filter(it => {
        if (!it) return false;
        if (creativeCat !== 'all' && it.cat !== creativeCat) return false;
        if (qNorm && !it.name.toLowerCase().includes(qNorm)) return false;
        return true;
      });
      const isCreative = mc.gameMode === 'creative';
      innerHtml = `<div class="mc-cat-row">${cats.map(c => `<button class="mc-cat-pill ${creativeCat === c.id ? 'active' : ''}" data-mc-kcat="${c.id}">${c.lbl}</button>`).join('')}</div>
      <div class="mc-search-row">
        <input id="mcItemSearch" class="mc-search-input" type="search" placeholder="Поиск по ${Data.ITEM_ORDER.length} предметам..." value="${escapeHtml(searchQuery)}" />
      </div>
      ${!isCreative ? `<div class="mc-creative-gate">
        <span>Сейчас Выживание — крафти вещи в Верстаке или включи Креатив, чтобы брать любые вещи сразу:</span>
        <button id="btnMcEnableCreative" class="mc-btn mc-btn-gold">Включить Креатив</button>
      </div>` : `<div class="mc-section-lbl">Креатив: нажми на любой предмет (${items.length}), чтобы взять в слот #${mc.selectedSlot + 1} (или надеть броню):</div>`}
      <div class="mc-bag-grid">${items.length === 0 ? '<div class="mc-empty">Ничего не найдено</div>' : items.map(it => `
        <button class="mc-item-card ${!isCreative ? 'is-dim' : ''}" data-mc-give="${it.id}">
          <div class="mc-item-art">${Data.getItemSvg(it.id)}</div>
          <div class="mc-item-name">${escapeHtml(it.name)}</div>
          ${it.defense ? `<span class="mc-item-cnt">+${it.defense}</span>` : it.damage ? `<span class="mc-item-cnt">${it.damage}⚔</span>` : ''}
        </button>`).join('')}
      </div>`;
    }

    body.innerHTML = tabsHtml + innerHtml;

    const searchInp = $('mcItemSearch');
    if (searchInp) {
      searchInp.addEventListener('input', e => {
        const pos = e.target.selectionStart || e.target.value.length;
        searchQuery = e.target.value;
        renderModal();
        const nextInp = $('mcItemSearch');
        if (nextInp) {
          nextInp.focus();
          try { nextInp.setSelectionRange(pos, pos); } catch (_) {}
        }
      });
    }
    const btnEnCre = $('btnMcEnableCreative');
    if (btnEnCre) {
      btnEnCre.addEventListener('click', () => {
        toggleGameMode();
        renderModal();
      });
    }
    body.querySelectorAll('[data-mc-tab]').forEach(b => b.addEventListener('click', () => {
      invSubTab = b.dataset.mcTab;
      searchQuery = '';
      if (window.GameAudio) window.GameAudio.playClick();
      renderModal();
    }));
    body.querySelectorAll('[data-mc-kcat]').forEach(b => b.addEventListener('click', () => {
      creativeCat = b.dataset.mcKcat;
      renderModal();
    }));
    body.querySelectorAll('[data-mc-ccat]').forEach(b => b.addEventListener('click', () => {
      craftCat = b.dataset.mcCcat;
      renderModal();
    }));
    body.querySelectorAll('[data-mc-bag]').forEach(b => b.addEventListener('click', () => {
      const idx = parseInt(b.dataset.mcBag, 10);
      const item = mc.bag[idx];
      if (!item) return;
      const def = Data.getItemById(item.id);
      if (def && def.kind === 'armor') {
        const old = mc.armor[def.armorSlot];
        mc.armor[def.armorSlot] = item.id;
        mc.bag.splice(idx, 1);
        if (old) addItem(old, 1);
      } else {
        const prev = mc.hotbar[mc.selectedSlot];
        mc.hotbar[mc.selectedSlot] = item;
        mc.bag.splice(idx, 1);
        if (prev) mc.bag.push(prev);
      }
      if (window.GameAudio) window.GameAudio.playMount();
      if (hostApi) hostApi.scheduleSave();
      renderHotbar();
      renderModal();
    }));
    body.querySelectorAll('[data-mc-unequip]').forEach(el => el.addEventListener('click', () => {
      const slot = el.dataset.mcUnequip;
      const eqId = mc.armor[slot];
      if (!eqId) return;
      mc.armor[slot] = null;
      if (mc.gameMode !== 'creative') addItem(eqId, 1);
      if (window.GameAudio) window.GameAudio.playClick();
      if (hostApi) hostApi.scheduleSave();
      updateHud();
      renderModal();
    }));
    body.querySelectorAll('[data-mc-equip-armor]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.mcEquipArmor;
      const def = Data.getItemById(id);
      if (!def) return;
      if (mc.gameMode !== 'creative' && countItem(id) <= 0 && mc.armor[def.armorSlot] !== id) {
        if (hostApi) hostApi.showToast('Скрафти эту броню в Верстаке или включи Креатив!', 'violet');
        return;
      }
      if (mc.armor[def.armorSlot] !== id) {
        const prev = mc.armor[def.armorSlot];
        if (mc.gameMode !== 'creative') consumeItem(id, 1);
        mc.armor[def.armorSlot] = id;
        if (prev && mc.gameMode !== 'creative') addItem(prev, 1);
      }
      if (window.GameAudio) window.GameAudio.playMount();
      if (hostApi) hostApi.scheduleSave();
      updateHud();
      renderModal();
    }));
    body.querySelectorAll('[data-mc-craft]').forEach(b => b.addEventListener('click', () => {
      const r = Data.RECIPES.find(x => x.id === b.dataset.mcCraft);
      if (!r) return;
      if (mc.gameMode !== 'creative') {
        for (const [k, req] of Object.entries(r.ing)) {
          if (countItem(k) < req) {
            if (hostApi) hostApi.showToast('Недостаточно ресурсов для крафта!', 'violet');
            return;
          }
        }
        for (const [k, req] of Object.entries(r.ing)) consumeItem(k, req);
      }
      addItem(r.out, r.qty || 1);
      if (window.GameAudio) window.GameAudio.playCoin();
      if (hostApi) hostApi.showToast(`Создано: ${Data.getItemById(r.out).name} ×${r.qty}`, 'gold');
      renderModal();
    }));
    body.querySelectorAll('[data-mc-give]').forEach(b => b.addEventListener('click', () => {
      if (mc.gameMode !== 'creative') {
        if (hostApi) hostApi.showToast('В Выживании вещи нужно добывать и крафтить! Нажми «Включить Креатив» сверху.', 'violet');
        return;
      }
      const id = b.dataset.mcGive;
      const def = Data.getItemById(id);
      if (!def) return;
      if (def.kind === 'armor') {
        mc.armor[def.armorSlot] = id;
        if (hostApi) hostApi.showToast(`Надето: ${def.name}`, 'gold');
      } else {
        const prev = mc.hotbar[mc.selectedSlot];
        if (prev && prev.id !== id) mc.bag.push(prev);
        mc.hotbar[mc.selectedSlot] = { id, count: def.stack > 1 ? 64 : 1 };
        if (hostApi) hostApi.showToast(`Взято: ${def.name}`, 'gold');
      }
      if (window.GameAudio) window.GameAudio.playMount();
      if (hostApi) hostApi.scheduleSave();
      renderHotbar();
      updateHud();
    }));
  }

  function toggleGameMode() {
    const mc = getMcState();
    mc.gameMode = mc.gameMode === 'creative' ? 'survival' : 'creative';
    if (mc.gameMode === 'survival') pl.flying = false;
    else { mc.hp = 20; mc.hunger = 20; }
    if (window.GameAudio) window.GameAudio.playClick();
    if (hostApi) {
      hostApi.scheduleSave();
      hostApi.showToast(mc.gameMode === 'creative' ? 'Режим Креатив: полёт и все предметы!' : 'Режим Выживание!', 'gold');
    }
    updateHud();
  }

  /* ==================== INPUT BINDINGS ==================== */
  let inputsBound = false;
  function bindInputs() {
    if (inputsBound) return;
    inputsBound = true;

    const btnBack = $('btnMcBack');
    if (btnBack) btnBack.addEventListener('click', () => { if (window.GameAudio) window.GameAudio.playClick(); stop(); hostApi.returnToHub(); });
    const btnInv = $('btnMcInv');
    if (btnInv) btnInv.addEventListener('click', () => { if (window.GameAudio) window.GameAudio.playClick(); openModal('inventory'); });
    const btnAll = $('btnMcAllItems');
    if (btnAll) btnAll.addEventListener('click', () => { if (window.GameAudio) window.GameAudio.playClick(); openModal('creative'); });
    const btnWorld = $('btnMcWorldMap');
    if (btnWorld) btnWorld.addEventListener('click', () => { if (window.GameAudio) window.GameAudio.playClick(); openModal('world'); });
    const btnMode = $('mcModeBtn');
    if (btnMode) btnMode.addEventListener('click', toggleGameMode);
    const btnFly = $('mcFlyBtn');
    if (btnFly) btnFly.addEventListener('click', () => {
      if (getMcState().gameMode !== 'creative') return;
      pl.flying = !pl.flying;
      pl.vy = 0;
      if (window.GameAudio) window.GameAudio.playClick();
      updateHud();
    });
    const btnClose = $('btnMcSubClose');
    if (btnClose) btnClose.addEventListener('click', () => { if (window.GameAudio) window.GameAudio.playClick(); closeModal(); });

    // Virtual Joystick
    const joyZone = $('mcJoystickZone');
    const joyKnob = $('mcJoystickKnob');
    if (joyZone && joyKnob) {
      const updateJoy = (cx, cy) => {
        const rect = joyZone.getBoundingClientRect();
        const ox = rect.left + rect.width * 0.5, oy = rect.top + rect.height * 0.5;
        const maxR = rect.width * 0.38;
        let dx = cx - ox, dy = cy - oy;
        const d = Math.hypot(dx, dy);
        if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
        joy.dx = dx / maxR;
        joy.dy = dy / maxR;
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      };
      joyZone.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (window.GameAudio) window.GameAudio.unlock();
        joy.active = true; joy.id = e.pointerId;
        joyZone.setPointerCapture(e.pointerId);
        updateJoy(e.clientX, e.clientY);
      });
      joyZone.addEventListener('pointermove', e => { if (joy.active && e.pointerId === joy.id) updateJoy(e.clientX, e.clientY); });
      const endJoy = e => {
        if (e.pointerId !== joy.id) return;
        joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0;
        joyKnob.style.transform = 'translate(0px, 0px)';
      };
      joyZone.addEventListener('pointerup', endJoy);
      joyZone.addEventListener('pointercancel', endJoy);
    }

    // Touch Camera Look
    const touchLayer = $('mcTouchLayer');
    if (touchLayer) {
      touchLayer.addEventListener('pointerdown', e => {
        if (activeModal) return;
        if (window.GameAudio) window.GameAudio.unlock();
        lookDrag.active = true; lookDrag.id = e.pointerId;
        lookDrag.lastX = e.clientX; lookDrag.lastY = e.clientY;
        touchLayer.setPointerCapture(e.pointerId);
      });
      touchLayer.addEventListener('pointermove', e => {
        if (!lookDrag.active || e.pointerId !== lookDrag.id) return;
        const dx = e.clientX - lookDrag.lastX, dy = e.clientY - lookDrag.lastY;
        lookDrag.lastX = e.clientX; lookDrag.lastY = e.clientY;
        pl.yaw -= dx * 0.0055;
        pl.pitch = Math.max(-1.42, Math.min(1.42, pl.pitch - dy * 0.0048));
      });
      const endLook = e => { if (e.pointerId === lookDrag.id) lookDrag.active = false; };
      touchLayer.addEventListener('pointerup', endLook);
      touchLayer.addEventListener('pointercancel', endLook);
    }

    // Action buttons: Mine/Attack, Place/Use, Jump, Crouch/Down
    const btnMine = $('btnMcMine');
    if (btnMine) {
      btnMine.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (window.GameAudio) window.GameAudio.unlock();
        mineHold = true;
        performPrimaryAttackOrMine();
      });
      const stopMine = () => { mineHold = false; };
      btnMine.addEventListener('pointerup', stopMine);
      btnMine.addEventListener('pointercancel', stopMine);
      btnMine.addEventListener('pointerleave', stopMine);
    }

    const btnPlace = $('btnMcPlace');
    if (btnPlace) {
      btnPlace.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (window.GameAudio) window.GameAudio.unlock();
        placeHold = true;
        performSecondaryAction();
      });
      const stopPlace = () => { placeHold = false; };
      btnPlace.addEventListener('pointerup', stopPlace);
      btnPlace.addEventListener('pointercancel', stopPlace);
      btnPlace.addEventListener('pointerleave', stopPlace);
    }

    const btnJump = $('btnMcJump');
    if (btnJump) {
      btnJump.addEventListener('pointerdown', e => {
        e.preventDefault();
        jumpHold = true;
        const now = Date.now();
        if (getMcState().gameMode === 'creative' && now - lastJumpTapTs < 300) {
          pl.flying = !pl.flying;
          pl.vy = 0;
          updateHud();
        }
        lastJumpTapTs = now;
      });
      const stopJ = () => { jumpHold = false; };
      btnJump.addEventListener('pointerup', stopJ);
      btnJump.addEventListener('pointercancel', stopJ);
      btnJump.addEventListener('pointerleave', stopJ);
    }

    const btnDown = $('btnMcDown');
    if (btnDown) {
      btnDown.addEventListener('pointerdown', e => {
        e.preventDefault();
        if (pl.flying) { downHold = true; }
        else { pl.crouch = !pl.crouch; updateHud(); }
      });
      const stopD = () => { downHold = false; };
      btnDown.addEventListener('pointerup', stopD);
      btnDown.addEventListener('pointercancel', stopD);
      btnDown.addEventListener('pointerleave', stopD);
    }

    // Desktop keyboard & mouse convenience
    window.addEventListener('keydown', e => {
      if (!active) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      keys[e.code] = true;
      if (e.code === 'KeyE') {
        if (activeModal) closeModal(); else openModal('inventory');
      } else if (e.code === 'KeyM') {
        if (activeModal === 'world') closeModal(); else openModal('world');
      } else if (e.code === 'KeyF' && getMcState().gameMode === 'creative') {
        pl.flying = !pl.flying; updateHud();
      } else if (e.code.startsWith('Digit')) {
        const n = parseInt(e.code.slice(5), 10);
        if (n >= 1 && n <= 9) {
          getMcState().selectedSlot = n - 1;
          renderHotbar();
        }
      }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
  }

  /* ==================== PUBLIC LIFECYCLE ==================== */
  function init(api) {
    hostApi = api;
    bindInputs();
  }

  function start() {
    active = true;
    activeModal = null;
    const mc = getMcState();
    if (mc.pos) {
      pl.x = Number(mc.pos.x) || 4.5;
      pl.y = Number(mc.pos.y) || 20;
      pl.z = Number(mc.pos.z) || 4.5;
      pl.yaw = Number(mc.pos.yaw) || 0.4;
      pl.pitch = Number(mc.pos.pitch) || -0.1;
    }
    const screen = $('minecraftScreen');
    if (screen) screen.classList.remove('hidden');
    updateHud();
  }

  function stop() {
    active = false;
    mineHold = false;
    placeHold = false;
    jumpHold = false;
    downHold = false;
    closeModal();
    if (hostApi && voxelWorld) {
      const mc = getMcState();
      mc.pos = { x: +pl.x.toFixed(2), y: +pl.y.toFixed(2), z: +pl.z.toFixed(2), yaw: +pl.yaw.toFixed(3), pitch: +pl.pitch.toFixed(3) };
      mc.edits = voxelWorld.edits;
      hostApi.saveNow();
    }
    const screen = $('minecraftScreen');
    if (screen) screen.classList.add('hidden');
  }

  function handleBack() {
    if (activeModal) {
      closeModal();
      return true;
    }
    return false;
  }

  return {
    init,
    start,
    stop,
    updateAndRender,
    updateHud,
    handleBack,
    createDefaultState: Data.createDefaultState
  };
})();
