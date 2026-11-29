/* Gorilla 3D (Горилла 3D) — Wall-Climbing Parkour, Tag/Infection Gameplay, Skins & Hats, 30s Online Wait -> Spawn Smart Climbing Bots, Live Supabase Multiplayer */
window.GorillaGame = (function () {
  const { Mat4, hexToRgb } = window.Engine3D;
  const GW = window.GorillaWorld3D;
  const $ = id => document.getElementById(id);

  const BOT_PROFILES = [
    { id: 'bot_1', name: 'Банан_Про', skinId: 'emerald', hatId: 'bandana' },
    { id: 'bot_2', name: 'Скалолаз', skinId: 'yeti', hatId: 'cowboy' },
    { id: 'bot_3', name: 'НеонКонг', skinId: 'cyber', hatId: 'crown' },
    { id: 'bot_4', name: 'СакураКинг', skinId: 'sakura', hatId: 'halo' },
    { id: 'bot_5', name: 'Тень_99', skinId: 'ninja', hatId: 'horns' }
  ];

  function createDefaultGorillaState() {
    return {
      skinId: 'classic',
      hatId: 'none',
      ownedSkins: ['classic'],
      ownedHats: ['none'],
      bananas: 0,
      tags: 0,
      wins: 0,
      invertCam: false
    };
  }

  let hostApi = null;
  let active = false;
  let worldData = null;
  let bananaMesh = null;
  const rigCache = {};
  const remoteInterp = {};

  // Player Gorilla physics & climbing state
  const me = {
    x: 0, y: 1.5, z: 16,
    vx: 0, vy: 0, vz: 0,
    yaw: Math.PI,
    grounded: false,
    wallActive: false,
    wallNx: 0, wallNz: 0,
    climbing: false,
    armCycle: 0,
    boostCd: 0,
    isLava: false,
    tagImmune: 0,
    firstPerson: true
  };

  let camYaw = Math.PI;
  let camPitch = 0.04;
  let inputsBound = false;
  const joy = { active: false, id: null, dx: 0, dy: 0 };
  const keys = {};
  const camDrag = { active: false, id: null, lx: 0, ly: 0 };
  let holdClimbBtn = false;
  let holdJumpBtn = false;

  // Matchmaking (30s wait for real online players -> unlock "Подобрать ботов"!)
  let waitTimer = 30.0;
  let botsEnabled = false;
  let bots = [];
  let bananas = [];
  let particles = [];
  let survivalTick = 0;
  let hudSyncTimer = 0;
  let subModalOpen = false;
  let subModalTab = 'skins';

  const matWorld = Mat4.create();
  const matTemp = Mat4.create();
  const matChild = Mat4.create();

  function getGState() {
    const st = hostApi.getState();
    if (!st.gorilla || typeof st.gorilla !== 'object') {
      st.gorilla = createDefaultGorillaState();
    } else {
      const def = createDefaultGorillaState();
      st.gorilla = Object.assign({}, def, st.gorilla);
      if (!Array.isArray(st.gorilla.ownedSkins) || !st.gorilla.ownedSkins.includes('classic')) {
        st.gorilla.ownedSkins = ['classic'];
      }
      if (!Array.isArray(st.gorilla.ownedHats) || !st.gorilla.ownedHats.includes('none')) {
        st.gorilla.ownedHats = ['none'];
      }
    }
    return st.gorilla;
  }

  function getSkinById(id) {
    return GW.SKINS.find(s => s.id === id) || GW.SKINS[0];
  }

  function getRig(skinId, hatId, isLava) {
    const renderer = hostApi.getRenderer();
    const key = skinId + '|' + (hatId || 'none') + '|' + (isLava ? 'L' : 'N');
    if (!rigCache[key]) {
      const keysArr = Object.keys(rigCache);
      if (keysArr.length > 36) delete rigCache[keysArr[0]];
      rigCache[key] = GW.buildGorillaRig(renderer, getSkinById(skinId), hatId || 'none', !!isLava);
    }
    return rigCache[key];
  }

  function ensureMeshes() {
    const renderer = hostApi.getRenderer();
    if (!renderer) return false;
    if (!worldData) {
      worldData = GW.buildWorld(renderer);
      bananaMesh = GW.buildBananaMesh(renderer);
      bananas = worldData.bananaSpawns.map((pos, idx) => ({
        id: idx, x: pos[0], y: pos[1], z: pos[2], cooldown: 0
      }));
    }
    return true;
  }

  function spawnParticles(x, y, z, colorHex, count) {
    const rgb = hexToRgb(colorHex);
    for (let i = 0; i < count; i++) {
      if (particles.length > 220) particles.shift();
      particles.push({
        x: x + (Math.random() - 0.5) * 1.1,
        y: y + Math.random() * 0.9,
        z: z + (Math.random() - 0.5) * 1.1,
        vx: (Math.random() - 0.5) * 5.2,
        vy: 1.6 + Math.random() * 4.8,
        vz: (Math.random() - 0.5) * 5.2,
        r: rgb[0], g: rgb[1], b: rgb[2],
        size: 16 + Math.random() * 18,
        life: 0.55 + Math.random() * 0.45
      });
    }
  }

  /* ==================== COLLISION & WALL-CLIMB PHYSICS ENGINE ==================== */
  function resolveEntityPhysics(ent, dt, radius, height, wantsClimb) {
    ent.grounded = false;
    ent.wallActive = false;
    ent.wallNx = 0;
    ent.wallNz = 0;

    // 1. Move X & Z first, check side walls & collect climb normal
    ent.x += ent.vx * dt;
    ent.z += ent.vz * dt;

    // Arena outer safety clamp
    const lim = 82.0;
    if (ent.x < -lim) { ent.x = -lim; ent.wallActive = true; ent.wallNx = 1; ent.wallNz = 0; }
    if (ent.x > lim) { ent.x = lim; ent.wallActive = true; ent.wallNx = -1; ent.wallNz = 0; }
    if (ent.z < -lim) { ent.z = -lim; ent.wallActive = true; ent.wallNx = 0; ent.wallNz = 1; }
    if (ent.z > lim) { ent.z = lim; ent.wallActive = true; ent.wallNx = 0; ent.wallNz = -1; }

    const cols = worldData ? worldData.colliders : [];
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      // Vertical overlap check for side wall collision (allow stepping up 0.65m lips)
      if (ent.y + height <= c.minY + 0.1 || ent.y >= c.maxY - 0.65) continue;

      if (c.type === 'box') {
        const closestX = Math.max(c.minX, Math.min(ent.x, c.maxX));
        const closestZ = Math.max(c.minZ, Math.min(ent.z, c.maxZ));
        const dx = ent.x - closestX;
        const dz = ent.z - closestZ;
        const distSq = dx * dx + dz * dz;
        const touchR = radius + 0.28; // slightly wider detection for crisp wall-climb feel!
        if (distSq < touchR * touchR) {
          let nx = 0, nz = 0;
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            nx = dx / dist;
            nz = dz / dist;
          } else {
            const penL = Math.abs(ent.x - c.minX);
            const penR = Math.abs(c.maxX - ent.x);
            const penB = Math.abs(ent.z - c.minZ);
            const penF = Math.abs(c.maxZ - ent.z);
            const m = Math.min(penL, penR, penB, penF);
            if (m === penL) nx = -1;
            else if (m === penR) nx = 1;
            else if (m === penB) nz = -1;
            else nz = 1;
          }
          if (dist < radius) {
            ent.x = closestX + nx * radius;
            ent.z = closestZ + nz * radius;
          }
          if (c.climbable) {
            ent.wallActive = true;
            ent.wallNx = nx;
            ent.wallNz = nz;
          }
        }
      } else if (c.type === 'cyl') {
        const dx = ent.x - c.x;
        const dz = ent.z - c.z;
        const dist = Math.hypot(dx, dz) || 0.001;
        const minD = c.r + radius;
        const touchD = minD + 0.30;
        if (dist < touchD) {
          const nx = dx / dist;
          const nz = dz / dist;
          if (dist < minD) {
            ent.x = c.x + nx * minD;
            ent.z = c.z + nz * minD;
          }
          if (c.climbable) {
            ent.wallActive = true;
            ent.wallNx = nx;
            ent.wallNz = nz;
          }
        }
      }
    }

    // 2. Wall Climbing vs Gravity
    ent.climbing = !!(ent.wallActive && wantsClimb);
    if (ent.climbing) {
      ent.vy = 11.8; // Smooth upward Gorilla wall-climb!
    } else if (ent.wallActive && ent.vy < -3.5) {
      ent.vy = Math.max(ent.vy, -3.5); // Gentle wall-slide friction!
    } else {
      ent.vy -= 28.5 * dt;
    }

    // 3. Move Y & resolve solid floors / tops of trees, bridges, sky islands & cliffs
    const prevY = ent.y;
    ent.y += ent.vy * dt;

    if (ent.y <= 0.12) {
      ent.y = 0.12;
      ent.vy = 0;
      ent.grounded = true;
    }

    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      let insideXZ = false;
      if (c.type === 'box') {
        insideXZ = ent.x >= c.minX - radius * 0.65 && ent.x <= c.maxX + radius * 0.65 &&
                   ent.z >= c.minZ - radius * 0.65 && ent.z <= c.maxZ + radius * 0.65;
      } else if (c.type === 'cyl') {
        insideXZ = Math.hypot(ent.x - c.x, ent.z - c.z) <= c.r + radius * 0.65;
      }
      if (!insideXZ) continue;

      // Landing on top surface
      if (ent.vy <= 0 && prevY >= c.maxY - 0.75 && ent.y <= c.maxY) {
        ent.y = c.maxY;
        ent.vy = 0;
        ent.grounded = true;
      }
    }

    // 4. Bounce Pads!
    if (worldData && worldData.bouncePads) {
      for (const bp of worldData.bouncePads) {
        if (Math.hypot(ent.x - bp.x, ent.z - bp.z) < bp.r && Math.abs(ent.y - bp.y) < 1.2) {
          ent.vy = bp.power;
          ent.grounded = false;
          if (ent === me) {
            window.GameAudio.playMount();
            spawnParticles(bp.x, bp.y + 0.5, bp.z, '#00F5FF', 16);
          }
        }
      }
    }
  }

  /* ==================== SMART CLIMBING GORILLA BOTS ==================== */
  function spawnBots() {
    botsEnabled = true;
    bots = BOT_PROFILES.map((bp, idx) => {
      const a = (idx / BOT_PROFILES.length) * Math.PI * 2;
      return {
        id: bp.id,
        name: bp.name,
        skinId: bp.skinId,
        hatId: bp.hatId,
        x: Math.cos(a) * 24,
        y: 1.5,
        z: Math.sin(a) * 24,
        vx: 0, vy: 0, vz: 0,
        yaw: a + Math.PI,
        grounded: false,
        wallActive: false,
        wallNx: 0, wallNz: 0,
        climbing: false,
        armCycle: Math.random() * 6,
        isLava: idx === 0, // First bot starts as Lava Monkey (Водящий)!
        tagImmune: 1.2,
        targetX: 0, targetZ: 0,
        wanderTimer: 0.5 + Math.random() * 2.5,
        jumpCd: 0
      };
    });
    me.isLava = false;
    me.tagImmune = 2.0;
    window.GameAudio.playHatch();
    hostApi.showToast('Подобрано 5 ботов-горилл! Убегай по стенам и деревьям от Лавы!', 'gold');
    updateHud();
  }

  function updateBots(dt, timeSec) {
    if (!botsEnabled || bots.length === 0) return;

    // Collect all participants (player + bots) for smart tag chasing/fleeing
    const allEnts = [{ ref: me, isMe: true }, ...bots.map(b => ({ ref: b, isMe: false }))];

    for (const b of bots) {
      if (b.tagImmune > 0) b.tagImmune -= dt;
      if (b.jumpCd > 0) b.jumpCd -= dt;

      let goalX = b.targetX;
      let goalZ = b.targetZ;
      let wantsClimb = false;

      if (b.isLava) {
        // Chase nearest non-Lava gorilla!
        let bestD = 9999;
        let prey = null;
        for (const e of allEnts) {
          if (e.ref === b || e.ref.isLava) continue;
          const d = Math.hypot(e.ref.x - b.x, e.ref.z - b.z) + Math.abs(e.ref.y - b.y) * 0.7;
          if (d < bestD) { bestD = d; prey = e.ref; }
        }
        if (prey) {
          goalX = prey.x;
          goalZ = prey.z;
          if (prey.y > b.y + 1.8 && b.wallActive) wantsClimb = true;
        }
      } else {
        // Flee from nearest Lava gorilla OR parkour toward high trees/canyon!
        let nearestLava = null;
        let bestLavaD = 9999;
        for (const e of allEnts) {
          if (!e.ref.isLava) continue;
          const d = Math.hypot(e.ref.x - b.x, e.ref.z - b.z);
          if (d < bestLavaD) { bestLavaD = d; nearestLava = e.ref; }
        }
        if (nearestLava && bestLavaD < 26) {
          const fx = b.x - nearestLava.x;
          const fz = b.z - nearestLava.z;
          const fd = Math.hypot(fx, fz) || 1;
          goalX = b.x + (fx / fd) * 20;
          goalZ = b.z + (fz / fd) * 20;
          if (b.wallActive) wantsClimb = true; // Smartly climbs walls to escape!
        } else {
          b.wanderTimer -= dt;
          if (b.wanderTimer <= 0) {
            b.wanderTimer = 2.6 + Math.random() * 3.5;
            const spots = [
              [0, 0], [-18, 20], [18, 22], [52, -4], [-52, -10],
              [44, 24], [-48, 10], [22, -12], [-24, -4], [0, 34]
            ];
            const pick = spots[Math.floor(Math.random() * spots.length)];
            b.targetX = pick[0] + (Math.random() - 0.5) * 10;
            b.targetZ = pick[1] + (Math.random() - 0.5) * 10;
          }
          goalX = b.targetX;
          goalZ = b.targetZ;
          if (b.wallActive && Math.random() < 0.7) wantsClimb = true;
        }
      }

      const dx = goalX - b.x;
      const dz = goalZ - b.z;
      const dist = Math.hypot(dx, dz) || 1;
      const spd = b.isLava ? 13.8 : 12.2;
      b.vx += ((dx / dist) * spd - b.vx) * Math.min(1, dt * 7);
      b.vz += ((dz / dist) * spd - b.vz) * Math.min(1, dt * 7);
      b.yaw = Math.atan2(b.vx, b.vz);

      if (b.grounded && b.jumpCd <= 0 && (Math.random() < dt * 1.4 || b.wallActive)) {
        b.vy = 13.5;
        b.jumpCd = 0.75;
      }

      resolveEntityPhysics(b, dt, 0.85, 2.2, wantsClimb);
      b.armCycle += dt * (b.climbing ? 14 : (Math.hypot(b.vx, b.vz) > 1.5 ? 11 : 2.5));

      if (b.isLava && Math.random() < dt * 6) {
        spawnParticles(b.x, b.y + 1.1, b.z, '#FF5500', 1);
      }
    }

    // Tagging check between Player & Bots!
    for (const b of bots) {
      const d = Math.hypot(b.x - me.x, b.y - me.y, b.z - me.z);
      if (d < 2.25) {
        if (b.isLava && !me.isLava && me.tagImmune <= 0) {
          // Bot tagged player -> Player becomes Lava!
          b.isLava = false;
          b.tagImmune = 3.0;
          me.isLava = true;
          me.tagImmune = 2.0;
          window.GameAudio.playMount();
          spawnParticles(me.x, me.y + 1.4, me.z, '#FF4500', 24);
          hostApi.showToast(b.name + ' осалил тебя! Теперь ТЫ — Лава! Догоняй!', 'violet');
          updateHud();
        } else if (me.isLava && !b.isLava && b.tagImmune <= 0) {
          // Player tagged bot -> Reward coins & switch Lava!
          me.isLava = false;
          me.tagImmune = 2.8;
          b.isLava = true;
          b.tagImmune = 3.0;
          const gs = getGState();
          gs.tags = (gs.tags || 0) + 1;
          hostApi.addBonusCoins(60);
          hostApi.scheduleSave();
          window.GameAudio.playCoin();
          spawnParticles(b.x, b.y + 1.4, b.z, '#FACC15', 26);
          hostApi.showToast('Ты осалил ' + b.name + '! +60 монет!', 'gold');
          updateHud();
        }
      }
    }

    // Bot-to-Bot tag check
    for (let i = 0; i < bots.length; i++) {
      for (let j = i + 1; j < bots.length; j++) {
        const a = bots[i], b = bots[j];
        if (a.isLava === b.isLava) continue;
        if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 2.1) {
          if (a.isLava && b.tagImmune <= 0) {
            a.isLava = false; a.tagImmune = 3.0;
            b.isLava = true; b.tagImmune = 2.5;
            spawnParticles(b.x, b.y + 1.3, b.z, '#FF5500', 14);
          } else if (b.isLava && a.tagImmune <= 0) {
            b.isLava = false; b.tagImmune = 3.0;
            a.isLava = true; a.tagImmune = 2.5;
            spawnParticles(a.x, a.y + 1.3, a.z, '#FF5500', 14);
          }
        }
      }
    }
  }

  /* ==================== ONLINE SUPABASE PLAYERS IN GORILLA 3D ==================== */
  function getRemoteGorillas() {
    const Online = window.SupabaseOnline;
    if (!Online) return [];
    const myId = hostApi.getState().playerId;
    return Online.getRemotePlayers(myId).filter(p =>
      (p.pet_id && String(p.pet_id).startsWith('gorilla_tag:')) || Number(p.ps99_zone) === 9
    );
  }

  function getOnlineSyncPayload() {
    const gs = getGState();
    return {
      x: me.x,
      y: me.y,
      z: me.z,
      yaw: me.yaw,
      petId: 'gorilla_tag:' + (gs.skinId || 'classic'),
      petNeon: me.isLava ? 1 : 0,
      heroOutfit: getSkinById(gs.skinId).fur,
      heroHat: gs.hatId || 'none',
      ps99Zone: 9
    };
  }

  /* ==================== PLAYER ACTIONS: JUMP / WALL-BOUNCE / SLAP BOOST ==================== */
  function triggerJumpOrWallBounce() {
    if (!active) return;
    if (me.wallActive && !me.grounded) {
      // Authentic Gorilla Tag Wall-Bounce! Launches UP + AWAY from the wall
      me.vy = 16.5;
      me.vx = me.wallNx * 14.5 + Math.sin(camYaw) * 4.5;
      me.vz = me.wallNz * 14.5 + Math.cos(camYaw) * 4.5;
      window.GameAudio.playMount();
      spawnParticles(me.x, me.y + 1.0, me.z, '#4ADE80', 10);
    } else if (me.grounded) {
      me.vy = 15.8;
      me.grounded = false;
      window.GameAudio.playMount();
      spawnParticles(me.x, me.y + 0.2, me.z, '#BAE6FD', 8);
    }
  }

  function triggerGorillaLeap() {
    if (!active || me.boostCd > 0) return;
    me.boostCd = 2.6;
    const fx = Math.sin(camYaw);
    const fz = Math.cos(camYaw);
    me.vx = fx * 24.0;
    me.vz = fz * 24.0;
    me.vy = Math.max(me.vy, 11.5);
    me.grounded = false;
    window.GameAudio.playBoost();
    spawnParticles(me.x, me.y + 0.8, me.z, '#FDE047', 16);
  }

  /* ==================== MAIN 3D FRAME UPDATE & RENDER ==================== */
  function updateAndRender(dt, timeSec) {
    if (!active || !hostApi) return;
    if (!ensureMeshes()) return;
    const renderer = hostApi.getRenderer();

    // 1. Check real online players & 30-second countdown for "Подобрать ботов"
    const remoteGorillas = getRemoteGorillas();
    if (remoteGorillas.length === 0 && !botsEnabled && waitTimer > 0) {
      waitTimer = Math.max(0, waitTimer - dt);
    }

    // 2. Player movement input (Joystick + WASD)
    let mx = joy.dx;
    let my = joy.dy;
    if (keys['KeyW'] || keys['ArrowUp']) my -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) my += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) mx += 1;
    const mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }

    const fwdX = Math.sin(camYaw);
    const fwdZ = Math.cos(camYaw);
    const rightX = -Math.cos(camYaw);
    const rightZ = Math.sin(camYaw);
    const moveX = rightX * mx - fwdX * my;
    const moveZ = rightZ * mx - fwdZ * my;

    const topSpeed = me.isLava ? 16.5 : 15.0;
    const accel = me.grounded ? 11.0 : 5.2;
    if (mag > 0.05) {
      me.vx += (moveX * topSpeed - me.vx) * Math.min(1, dt * accel);
      me.vz += (moveZ * topSpeed - me.vz) * Math.min(1, dt * accel);
      me.yaw = me.firstPerson ? camYaw : Math.atan2(moveX, moveZ);
    } else if (me.grounded) {
      me.vx *= Math.max(0, 1 - dt * 9.0);
      me.vz *= Math.max(0, 1 - dt * 9.0);
      if (me.firstPerson) me.yaw = camYaw;
    } else if (me.firstPerson) {
      me.yaw = camYaw;
    }

    if (me.boostCd > 0) me.boostCd = Math.max(0, me.boostCd - dt);
    if (me.tagImmune > 0) me.tagImmune = Math.max(0, me.tagImmune - dt);

    // Wall climbing triggers when holding Climb button, Shift, Jump near wall, OR pushing forward into a wall while airborne!
    const pushingForward = my < -0.45;
    const wantsClimb = holdClimbBtn || !!keys['ShiftLeft'] || !!keys['ShiftRight'] ||
      ((holdJumpBtn || !!keys['Space']) && me.wallActive) ||
      (pushingForward && me.wallActive && !me.grounded);

    resolveEntityPhysics(me, dt, 0.85, 2.2, wantsClimb);

    const horizSpeed = Math.hypot(me.vx, me.vz);
    if (me.climbing) {
      me.armCycle += dt * 16.5;
      if (Math.random() < dt * 10) spawnParticles(me.x, me.y + 1.2, me.z, '#4ADE80', 1);
    } else if (horizSpeed > 1.2 && me.grounded) {
      me.armCycle += dt * (8 + horizSpeed * 0.55);
    } else {
      me.armCycle += dt * 2.2;
    }

    if (me.isLava && Math.random() < dt * 8) {
      spawnParticles(me.x, me.y + 1.1, me.z, '#FF5500', 1);
    }

    // 3. Survival reward ticks when playing against bots or online players
    if ((botsEnabled || remoteGorillas.length > 0) && !me.isLava) {
      survivalTick += dt;
      if (survivalTick >= 15.0) {
        survivalTick = 0;
        const gs = getGState();
        gs.wins = (gs.wins || 0) + 1;
        hostApi.addBonusCoins(35);
        hostApi.scheduleSave();
        hostApi.showToast('Выживание +15с! +35 монет', 'gold');
      }
    }

    // 4. Collectible 3D Golden Bananas
    for (const ban of bananas) {
      if (ban.cooldown > 0) { ban.cooldown -= dt; continue; }
      if (Math.hypot(me.x - ban.x, (me.y + 1.1) - ban.y, me.z - ban.z) < 2.2) {
        ban.cooldown = 18.0;
        const gs = getGState();
        gs.bananas = (gs.bananas || 0) + 1;
        hostApi.addBonusCoins(25);
        hostApi.scheduleSave();
        window.GameAudio.playCoin();
        spawnParticles(ban.x, ban.y, ban.z, '#FACC15', 18);
        hostApi.showToast('Золотой банан! +25 монет', 'gold');
        updateHud();
      }
    }

    // 5. Update smart climbing bots
    updateBots(dt, timeSec);

    // 6. Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt;
      pt.vy -= 6.5 * dt; pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    // 7. 3D CAMERA (Immersive Gorilla Tag 1st-Person by default, optional 3rd-Person toggle!)
    let eyeX, eyeY, eyeZ, lookX, lookY, lookZ;
    const cp = Math.cos(camPitch), sp = Math.sin(camPitch);
    const sy = Math.sin(camYaw), cy = Math.cos(camYaw);
    if (me.firstPerson) {
      const bobY = me.climbing
        ? Math.sin(me.armCycle * 1.1) * 0.08
        : (horizSpeed > 1.2 && me.grounded ? Math.abs(Math.sin(me.armCycle)) * 0.11 : Math.sin(timeSec * 2.2) * 0.025);
      eyeX = me.x + sy * 0.22;
      eyeY = me.y + 1.92 + bobY;
      eyeZ = me.z + cy * 0.22;
      lookX = eyeX + sy * cp * 12;
      lookY = eyeY - sp * 12;
      lookZ = eyeZ + cy * cp * 12;
    } else {
      const dist = 10.5;
      eyeX = me.x - sy * cp * dist;
      eyeY = Math.max(1.2, me.y + 3.2 + sp * dist);
      eyeZ = me.z - cy * cp * dist;
      lookX = me.x + sy * 2.5;
      lookY = me.y + 1.8;
      lookZ = me.z + cy * 2.5;
    }

    renderer.beginFrame([eyeX, eyeY, eyeZ], [lookX, lookY, lookZ], timeSec);

    // Draw huge scenic 3D world
    Mat4.fromTRS(matWorld, 0, 0, 0, 0, 0, 0, 1, 1, 1);
    renderer.drawMesh(worldData.mesh, matWorld);

    // Draw spinning 3D Golden Bananas
    for (const ban of bananas) {
      if (ban.cooldown > 0) continue;
      const bob = Math.sin(timeSec * 3.4 + ban.id) * 0.32;
      Mat4.fromTRS(matTemp, ban.x, ban.y + bob, ban.z, 0.25, timeSec * 2.2 + ban.id, 0, 1.1, 1.1, 1.1);
      renderer.drawMesh(bananaMesh, matTemp, 1, '#FACC15');
    }

    // Helper: Render articulated 3D Gorilla (Body + Animated Swinging/Climbing Arms!)
    const shadowMesh = hostApi.getShadowMesh();
    function drawGorilla(ent, skinId, hatId, isLava) {
      const rig = getRig(skinId, hatId, isLava);
      const climbPitch = ent.climbing ? -0.25 : 0;
      const armSwingL = ent.climbing ? (-2.1 + Math.sin(ent.armCycle) * 0.75) : (Math.sin(ent.armCycle) * 0.85 - 0.15);
      const armSwingR = ent.climbing ? (-2.1 - Math.sin(ent.armCycle) * 0.75) : (-Math.sin(ent.armCycle) * 0.85 - 0.15);

      if (shadowMesh && ent.y < 32) {
        Mat4.fromTRS(matTemp, ent.x, 0.16, ent.z, 0, 0, 0, 1.05, 1, 1.05);
        renderer.drawMesh(shadowMesh, matTemp);
      }

      Mat4.fromTRS(matTemp, ent.x, ent.y, ent.z, climbPitch, ent.yaw, 0, 1.0, 1.0, 1.0);
      renderer.drawMesh(rig.body, matTemp, rig.neonMode, rig.neonColor);

      const mAL = Mat4.create();
      Mat4.fromTRS(matChild, -0.76, 1.32, 0.04, armSwingL, 0, 0.12, 1, 1, 1);
      Mat4.multiply(mAL, matTemp, matChild);
      renderer.drawMesh(rig.armL, mAL, rig.neonMode, rig.neonColor);

      const mAR = Mat4.create();
      Mat4.fromTRS(matChild, 0.76, 1.32, 0.04, armSwingR, 0, -0.12, 1, 1, 1);
      Mat4.multiply(mAR, matTemp, matChild);
      renderer.drawMesh(rig.armR, mAR, rig.neonMode, rig.neonColor);
    }

    // Helper: Authentic, Bold, Depth-Cleared 1st-Person Gorilla Hands/Forearms!
    function drawFirstPersonHands(skinId, hatId, isLava) {
      const rig = getRig(skinId, hatId, isLava);
      if (!rig || !rig.fpHandL || !rig.fpHandR) return;
      // Clear depth buffer so 1st-person Gorilla hands NEVER clip into walls, trees, or cliffs!
      if (typeof renderer.clearDepth === 'function') renderer.clearDepth();

      // Camera forward, right, and up orthonormal basis
      const fx = sy * cp, fy = -sp, fz = cy * cp;
      const rx = -cy, ry = 0, rz = sy;
      const ux = ry * fz - rz * fy;
      const uy = rz * fx - rx * fz;
      const uz = rx * fy - ry * fx;

      // Adapt horizontal placement to viewport aspect so both hands stay clearly visible in landscape & portrait
      const cssW = window.innerWidth || 800;
      const cssH = Math.max(1, window.innerHeight || 450);
      const aspect = Math.max(0.5, Math.min(2.25, cssW / cssH));
      const baseSide = Math.min(0.62, 0.29 * aspect);
      const handScale = aspect < 0.85 ? 0.64 : 1.05;

      const isMoving = horizSpeed > 1.2;
      const cyc = me.armCycle;
      const lWave = Math.sin(cyc);
      const rWave = -Math.sin(cyc);

      function drawSideHand(side, wave, mesh) {
        let fwdOff = 1.08;
        let sideOff = side * baseSide;
        let upOff = -0.25;
        let handPitch = camPitch - 0.14;
        let handYaw = camYaw + side * 0.16;
        let handRoll = side * 0.14;

        if (me.climbing) {
          // Energetic alternating Gorilla hand-over-hand wall climb right in front of view!
          fwdOff = 1.06 + Math.max(0, wave) * 0.22;
          sideOff = side * (baseSide * 0.84);
          upOff = -0.04 + wave * 0.24;
          handPitch = camPitch - 0.48 - wave * 0.28;
          handYaw = camYaw + side * 0.22;
        } else if (!me.grounded) {
          // Airborne Gorilla leap pose — both big hands reaching forward & upward!
          fwdOff = 1.14;
          sideOff = side * (baseSide * 0.94);
          upOff = -0.14 + Math.min(0.16, Math.max(-0.14, me.vy * 0.012));
          handPitch = camPitch - 0.30;
        } else if (isMoving) {
          // Authentic Gorilla knuckle-run alternating pump!
          fwdOff = 1.06 + wave * 0.24;
          upOff = -0.24 + Math.abs(wave) * 0.12;
          handPitch = camPitch - 0.12 + wave * 0.22;
          handRoll = side * (0.14 + wave * 0.08);
        } else {
          // Clear, unmistakable idle Gorilla stance with gentle breathing sway
          upOff = -0.25 + Math.sin(timeSec * 2.4 + side) * 0.025;
          fwdOff = 1.06 + Math.cos(timeSec * 2.4 + side) * 0.02;
        }

        const hx = eyeX + fx * fwdOff + rx * sideOff + ux * upOff;
        const hy = eyeY + fy * fwdOff + ry * sideOff + uy * upOff;
        const hz = eyeZ + fz * fwdOff + rz * sideOff + uz * upOff;
        Mat4.fromTRS(matTemp, hx, hy, hz, handPitch, handYaw, handRoll, handScale, handScale, handScale);
        const neonMode = me.climbing ? Math.max(1, rig.neonMode) : rig.neonMode;
        const neonCol = me.climbing && rig.neonMode === 0 ? '#4ADE80' : rig.neonColor;
        renderer.drawMesh(mesh, matTemp, neonMode, neonCol);
      }

      drawSideHand(-1, lWave, rig.fpHandL);
      drawSideHand(1, rWave, rig.fpHandR);
    }

    // Draw Player Gorilla in 3rd-person before bots/remotes
    const gs = getGState();
    if (!me.firstPerson) {
      drawGorilla(me, gs.skinId, gs.hatId, me.isLava);
    }

    // Draw Smart Climbing Bots
    for (const b of bots) {
      drawGorilla(b, b.skinId, b.hatId, b.isLava);
    }

    // Draw Live Remote Online Players in Gorilla 3D!
    const renderedRemotes = [];
    for (const rp of remoteGorillas) {
      const id = rp.player_id;
      const tx = Math.max(-84, Math.min(84, Number(rp.x) || 0));
      const ty = Math.max(0.12, Math.min(55, Number(rp.y) || 0.25));
      const tz = Math.max(-84, Math.min(84, Number(rp.z) || 0));
      const tyaw = Number(rp.yaw) || 0;
      if (!remoteInterp[id]) {
        remoteInterp[id] = { x: tx, y: ty, z: tz, yaw: tyaw, armCycle: 0 };
      } else {
        const ri = remoteInterp[id];
        const moveD = Math.hypot(tx - ri.x, tz - ri.z);
        ri.x += (tx - ri.x) * 0.16;
        ri.y += (ty - ri.y) * 0.16;
        ri.z += (tz - ri.z) * 0.16;
        ri.yaw += (tyaw - ri.yaw) * 0.18;
        ri.armCycle += dt * (moveD > 0.15 ? 11 : 2.5);
      }
      const ri = remoteInterp[id];
      const skinId = String(rp.pet_id || '').startsWith('gorilla_tag:')
        ? String(rp.pet_id).slice('gorilla_tag:'.length)
        : 'classic';
      const isLava = Number(rp.pet_neon) === 1;
      drawGorilla(ri, skinId, rp.hero_hat || 'none', isLava, false);
      renderedRemotes.push({ name: rp.nickname || 'Игрок', x: ri.x, y: ri.y, z: ri.z, isLava });
    }

    renderer.drawParticles(particles);

    // Draw 1st-Person Gorilla Hands LAST in depth-cleared viewmodel pass so they are always sharp & visible!
    if (me.firstPerson) {
      drawFirstPersonHands(gs.skinId, gs.hatId, me.isLava);
    }

    renderer.endFrame();

    // 8. Draw 3D-projected Nameplates & Wall-Climb Indicator on transparent overlay canvas
    drawOverlay(renderer, renderedRemotes);

    hudSyncTimer -= dt;
    if (hudSyncTimer <= 0) {
      hudSyncTimer = 0.25;
      updateHud(remoteGorillas.length);
    }
  }

  function drawOverlay(renderer, renderedRemotes) {
    const ov = $('gorillaOverlayCanvas');
    if (!ov) return;
    const w = window.innerWidth || 640;
    const h = window.innerHeight || 360;
    if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; }
    const ctx = ov.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    if (subModalOpen) return;

    function drawTag(x, y, z, label, isLava, isBot) {
      const p = renderer.projectToScreen(x, y + 2.95, z);
      if (!p.visible) return;
      ctx.font = '700 12px "Russo One", sans-serif';
      const text = isLava ? ('ЛАВА • ' + label) : label;
      const tw = ctx.measureText(text).width + 18;
      ctx.fillStyle = isLava ? 'rgba(154, 24, 12, 0.88)' : (isBot ? 'rgba(15, 28, 66, 0.82)' : 'rgba(14, 74, 48, 0.85)');
      ctx.strokeStyle = isLava ? '#FACC15' : (isBot ? '#7DD3FC' : '#4ADE80');
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(p.x - tw * 0.5, p.y - 12, tw, 22, 8);
      else ctx.rect(p.x - tw * 0.5, p.y - 12, tw, 22);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isLava ? '#FEF08A' : '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, p.x, p.y - 1);
    }

    for (const b of bots) drawTag(b.x, b.y, b.z, b.name, b.isLava, true);
    for (const r of renderedRemotes) drawTag(r.x, r.y, r.z, r.name, r.isLava, false);

    // Sleek 1st-Person Crosshair & Wall-Grip Reticle
    if (me.firstPerson) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      ctx.save();
      ctx.strokeStyle = me.climbing ? '#4ADE80' : (me.wallActive ? '#FACC15' : 'rgba(255,255,255,0.72)');
      ctx.fillStyle = me.climbing ? '#4ADE80' : (me.wallActive ? '#FACC15' : 'rgba(255,255,255,0.9)');
      ctx.lineWidth = me.wallActive ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, me.climbing ? 4.5 : 3.0, 0, Math.PI * 2);
      ctx.fill();
      if (me.wallActive) {
        const rr = me.climbing ? 15 : 12;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, -0.7, 0.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, rr, Math.PI - 0.7, Math.PI + 0.7);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /* ==================== HUD & 30-SECOND BOT MATCHMAKING UI ==================== */
  function updateHud(remoteCount) {
    if (!hostApi) return;
    const st = hostApi.getState();
    const gs = getGState();
    const remotes = typeof remoteCount === 'number' ? remoteCount : getRemoteGorillas().length;

    const coinsEl = $('gorillaCoins');
    if (coinsEl) coinsEl.textContent = Math.floor(st.coins || 0).toLocaleString('ru-RU');
    const banEl = $('gorillaBananas');
    if (banEl) banEl.textContent = String(gs.bananas || 0);

    const roleEl = $('gorillaRoleBadge');
    if (roleEl) {
      roleEl.textContent = me.isLava ? 'ТЫ: ЛАВА (ДОГОНЯЙ!)' : 'ТЫ: ВЫЖИВШИЙ';
      roleEl.classList.toggle('is-lava', me.isLava);
    }

    const climbHint = $('gorillaWallHint');
    if (climbHint) {
      climbHint.classList.toggle('hidden', !me.wallActive);
      climbHint.textContent = me.climbing ? 'ЛАЗАНИЕ ПО СТЕНЕ!' : 'СТЕНА! Зажми ЛАЗАТЬ или ПРЫЖОК';
    }

    const matchLabel = $('gorillaMatchStatus');
    const botBtn = $('btnGorillaSpawnBots');
    if (matchLabel && botBtn) {
      if (remotes > 0) {
        matchLabel.textContent = 'Онлайн: ' + (remotes + 1) + ' игроков в комнате';
        botBtn.classList.add('hidden');
      } else if (botsEnabled) {
        matchLabel.textContent = 'Матч с ботами (5 Горилл)';
        botBtn.classList.add('hidden');
      } else if (waitTimer > 0) {
        const secs = Math.ceil(waitTimer);
        matchLabel.textContent = 'Ждём игроков: ' + secs + 'с...';
        botBtn.classList.remove('hidden', 'bots-ready');
        botBtn.disabled = true;
        botBtn.textContent = 'Боты через ' + secs + 'с';
      } else {
        matchLabel.textContent = 'Игроки не зашли за 30с';
        botBtn.classList.remove('hidden');
        botBtn.classList.add('bots-ready');
        botBtn.disabled = false;
        botBtn.textContent = 'Подобрать ботов (5)';
      }
    }

    const boostBtn = $('btnGorillaBoost');
    if (boostBtn) {
      boostBtn.classList.toggle('on-cd', me.boostCd > 0);
    }
  }

  /* ==================== SKINS & HATS WARDROBE MODAL ==================== */
  function openSkinsModal(tab) {
    subModalOpen = true;
    subModalTab = tab || 'skins';
    $('gorillaSubBackdrop').classList.remove('hidden');
    renderSkinsModal();
  }

  function closeSkinsModal() {
    subModalOpen = false;
    $('gorillaSubBackdrop').classList.add('hidden');
  }

  function renderSkinsModal() {
    const st = hostApi.getState();
    const gs = getGState();
    const body = $('gorillaSubBody');
    body.replaceChildren();

    // Tabs row
    const tabs = document.createElement('div');
    tabs.className = 'boutique-tabs';
    const tSkins = document.createElement('button');
    tSkins.className = 'boutique-tab' + (subModalTab === 'skins' ? ' active' : '');
    tSkins.textContent = 'Скины Гориллы (' + gs.ownedSkins.length + '/' + GW.SKINS.length + ')';
    tSkins.addEventListener('click', () => { window.GameAudio.playClick(); subModalTab = 'skins'; renderSkinsModal(); });

    const tHats = document.createElement('button');
    tHats.className = 'boutique-tab' + (subModalTab === 'hats' ? ' active' : '');
    tHats.textContent = '3D Шапки (' + gs.ownedHats.length + '/' + GW.HATS.length + ')';
    tHats.addEventListener('click', () => { window.GameAudio.playClick(); subModalTab = 'hats'; renderSkinsModal(); });

    tabs.appendChild(tSkins);
    tabs.appendChild(tHats);
    body.appendChild(tabs);

    const grid = document.createElement('div');
    grid.className = 'gorilla-skins-grid';

    if (subModalTab === 'skins') {
      GW.SKINS.forEach(sk => {
        const owned = gs.ownedSkins.includes(sk.id);
        const equipped = gs.skinId === sk.id;
        const card = document.createElement('div');
        card.className = 'gorilla-skin-card' + (equipped ? ' equipped' : '');

        const swatch = document.createElement('div');
        swatch.className = 'gorilla-skin-swatch';
        swatch.style.background = sk.neonMode === 2
          ? 'linear-gradient(135deg, #FF3B8D, #FFE600, #00F5FF, #A855F7)'
          : ('radial-gradient(circle at 35% 30%, ' + sk.belly + ', ' + sk.fur + ')');
        swatch.style.borderColor = sk.accent;

        const name = document.createElement('div');
        name.className = 'gorilla-skin-name';
        name.textContent = sk.name;

        const rar = document.createElement('div');
        rar.className = 'gorilla-skin-rar';
        rar.textContent = sk.rarity;

        const btn = document.createElement('button');
        btn.className = 'btn-game ' + (equipped ? 'btn-green' : (owned ? 'btn-blue' : 'btn-gold'));
        btn.textContent = equipped ? 'Надето' : (owned ? 'Надеть' : (sk.cost + ' монет'));
        btn.addEventListener('click', () => {
          window.GameAudio.playClick();
          if (owned) {
            gs.skinId = sk.id;
            hostApi.scheduleSave();
            hostApi.showToast('Скин надет: ' + sk.name, 'gold');
          } else if ((st.coins || 0) >= sk.cost) {
            st.coins -= sk.cost;
            gs.ownedSkins.push(sk.id);
            gs.skinId = sk.id;
            hostApi.scheduleSave();
            window.GameAudio.playHatch();
            hostApi.showToast('Куплен скин: ' + sk.name + '!', 'gold');
          } else {
            hostApi.showToast('Не хватает монет! Собирай бананы и саль игроков!', 'violet');
          }
          renderSkinsModal();
          updateHud();
        });

        card.appendChild(swatch);
        card.appendChild(name);
        card.appendChild(rar);
        card.appendChild(btn);
        grid.appendChild(card);
      });
    } else {
      GW.HATS.forEach(hat => {
        const owned = gs.ownedHats.includes(hat.id);
        const equipped = gs.hatId === hat.id;
        const card = document.createElement('div');
        card.className = 'gorilla-skin-card' + (equipped ? ' equipped' : '');

        const swatch = document.createElement('div');
        swatch.className = 'gorilla-skin-swatch';
        swatch.style.background = hat.color;

        const name = document.createElement('div');
        name.className = 'gorilla-skin-name';
        name.textContent = hat.name;

        const btn = document.createElement('button');
        btn.className = 'btn-game ' + (equipped ? 'btn-green' : (owned ? 'btn-blue' : 'btn-gold'));
        btn.textContent = equipped ? 'Надето' : (owned ? 'Надеть' : (hat.cost + ' монет'));
        btn.addEventListener('click', () => {
          window.GameAudio.playClick();
          if (owned) {
            gs.hatId = hat.id;
            hostApi.scheduleSave();
            hostApi.showToast('Шапка надета: ' + hat.name, 'gold');
          } else if ((st.coins || 0) >= hat.cost) {
            st.coins -= hat.cost;
            gs.ownedHats.push(hat.id);
            gs.hatId = hat.id;
            hostApi.scheduleSave();
            window.GameAudio.playHatch();
            hostApi.showToast('Куплена шапка: ' + hat.name + '!', 'gold');
          } else {
            hostApi.showToast('Нужно ' + hat.cost + ' монет!', 'violet');
          }
          renderSkinsModal();
          updateHud();
        });

        card.appendChild(swatch);
        card.appendChild(name);
        card.appendChild(btn);
        grid.appendChild(card);
      });
    }

    body.appendChild(grid);
  }

  /* ==================== INPUT BINDING ==================== */
  function bindInputsOnce() {
    if (inputsBound) return;
    inputsBound = true;

    $('btnGorillaBack').addEventListener('click', () => {
      window.GameAudio.playClick();
      stop();
      hostApi.returnToHub();
    });
    $('btnGorillaOpenOnline').addEventListener('click', () => {
      window.GameAudio.playClick();
      hostApi.openOnlineModal();
    });
    $('btnGorillaSkins').addEventListener('click', () => {
      window.GameAudio.playClick();
      openSkinsModal('skins');
    });
    $('btnGorillaSubClose').addEventListener('click', () => {
      window.GameAudio.playClick();
      closeSkinsModal();
    });
    $('btnGorillaCamToggle').addEventListener('click', () => {
      window.GameAudio.playClick();
      me.firstPerson = !me.firstPerson;
      $('btnGorillaCamToggle').textContent = me.firstPerson ? '1-е лицо' : '3-е лицо';
    });
    const invBtn = $('btnGorillaInvertCam');
    if (invBtn) {
      invBtn.addEventListener('click', () => {
        window.GameAudio.playClick();
        const gs = getGState();
        gs.invertCam = !gs.invertCam;
        invBtn.textContent = gs.invertCam ? 'Камера: Инверт.' : 'Камера: Обычн.';
        invBtn.classList.toggle('active-toggle', !!gs.invertCam);
        hostApi.scheduleSave();
      });
    }
    $('btnGorillaSpawnBots').addEventListener('click', () => {
      if (waitTimer > 0 || botsEnabled) return;
      window.GameAudio.playClick();
      spawnBots();
    });

    // Action buttons (Jump/Wall-Bounce, Hold Climb, Gorilla Leap) — isolated multi-touch pointerIds
    const btnJump = $('btnGorillaJump');
    let jumpPtrId = null;
    btnJump.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      jumpPtrId = e.pointerId;
      holdJumpBtn = true;
      if (btnJump.setPointerCapture) try { btnJump.setPointerCapture(e.pointerId); } catch (_) {}
      triggerJumpOrWallBounce();
    });
    const endJump = e => {
      if (jumpPtrId !== null && e && e.pointerId !== jumpPtrId) return;
      jumpPtrId = null;
      holdJumpBtn = false;
    };
    btnJump.addEventListener('pointerup', endJump);
    btnJump.addEventListener('pointercancel', endJump);

    const btnClimb = $('btnGorillaClimb');
    let climbPtrId = null;
    btnClimb.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      climbPtrId = e.pointerId;
      holdClimbBtn = true;
      btnClimb.classList.add('active-state');
      if (btnClimb.setPointerCapture) try { btnClimb.setPointerCapture(e.pointerId); } catch (_) {}
    });
    const endClimb = e => {
      if (climbPtrId !== null && e && e.pointerId !== climbPtrId) return;
      climbPtrId = null;
      holdClimbBtn = false;
      btnClimb.classList.remove('active-state');
    };
    btnClimb.addEventListener('pointerup', endClimb);
    btnClimb.addEventListener('pointercancel', endClimb);

    $('btnGorillaBoost').addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      triggerGorillaLeap();
    });

    // Multi-touch safe Camera Look touch layer (window-tracked so drags never drop!)
    const touchLayer = $('gorillaTouchLayer');
    touchLayer.addEventListener('pointerdown', e => {
      if (!active || subModalOpen) return;
      if (joy.active && e.pointerId === joy.id) return;
      e.preventDefault();
      camDrag.active = true;
      camDrag.id = e.pointerId;
      camDrag.lx = e.clientX;
      camDrag.ly = e.clientY;
      if (touchLayer.setPointerCapture) try { touchLayer.setPointerCapture(e.pointerId); } catch (_) {}
    });
    window.addEventListener('pointermove', e => {
      if (!active || !camDrag.active || e.pointerId !== camDrag.id) return;
      const rawDx = e.clientX - camDrag.lx;
      const rawDy = e.clientY - camDrag.ly;
      camDrag.lx = e.clientX;
      camDrag.ly = e.clientY;
      const dx = Math.max(-70, Math.min(70, rawDx));
      const dy = Math.max(-70, Math.min(70, rawDy));
      const gs = hostApi ? getGState() : null;
      const dir = gs && gs.invertCam ? -1 : 1;
      camYaw -= dx * 0.0056 * dir;
      const minPitch = me.firstPerson ? -1.12 : -0.45;
      const maxPitch = me.firstPerson ? 1.05 : 0.88;
      camPitch = Math.max(minPitch, Math.min(maxPitch, camPitch + dy * 0.0046 * dir));
    });
    const endCam = e => {
      if (camDrag.active && e.pointerId === camDrag.id) {
        camDrag.active = false;
        camDrag.id = null;
      }
    };
    window.addEventListener('pointerup', endCam);
    window.addEventListener('pointercancel', endCam);

    // Multi-touch safe Joystick movement (window-tracked by pointerId so thumb can glide freely!)
    const jz = $('gorillaJoystickZone');
    const jk = $('gorillaJoystickKnob');
    const updateJoy = (cx, cy) => {
      const r = jz.getBoundingClientRect();
      const maxR = Math.max(24, r.width * 0.38);
      let dx = cx - (r.left + r.width * 0.5);
      let dy = cy - (r.top + r.height * 0.5);
      const d = Math.hypot(dx, dy);
      if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
      const dead = 4;
      joy.dx = d < dead ? 0 : (dx / maxR);
      joy.dy = d < dead ? 0 : (dy / maxR);
      jk.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
    };
    jz.addEventListener('pointerdown', e => {
      if (!active || subModalOpen) return;
      e.preventDefault(); e.stopPropagation();
      joy.active = true; joy.id = e.pointerId;
      if (jz.setPointerCapture) try { jz.setPointerCapture(e.pointerId); } catch (_) {}
      updateJoy(e.clientX, e.clientY);
    });
    window.addEventListener('pointermove', e => {
      if (!active || !joy.active || e.pointerId !== joy.id) return;
      updateJoy(e.clientX, e.clientY);
    });
    const endJoy = e => {
      if (!joy.active || e.pointerId !== joy.id) return;
      joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0;
      jk.style.transform = 'translate(0px, 0px)';
    };
    window.addEventListener('pointerup', endJoy);
    window.addEventListener('pointercancel', endJoy);

    // Desktop keyboard support
    window.addEventListener('keydown', e => {
      if (!active) return;
      keys[e.code] = true;
      if (e.code === 'Space') triggerJumpOrWallBounce();
      if (e.code === 'KeyE') triggerGorillaLeap();
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
  }

  /* ==================== LIFECYCLE ==================== */
  function init(api) {
    hostApi = api;
    bindInputsOnce();
  }

  function start() {
    try {
      active = true;
      subModalOpen = false;
      waitTimer = 30.0;
      botsEnabled = false;
      bots = [];
      survivalTick = 0;
      camDrag.active = false; camDrag.id = null;
      joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0;
      holdClimbBtn = false; holdJumpBtn = false;
      me.x = 0; me.y = 1.5; me.z = 16;
      me.vx = 0; me.vy = 0; me.vz = 0;
      me.yaw = Math.PI;
      me.isLava = false;
      me.firstPerson = true;
      camYaw = Math.PI;
      camPitch = 0.04;
      const camBtn = $('btnGorillaCamToggle');
      if (camBtn) camBtn.textContent = '1-е лицо';
      const invBtn = $('btnGorillaInvertCam');
      const gs = getGState();
      if (invBtn) {
        invBtn.textContent = gs.invertCam ? 'Камера: Инверт.' : 'Камера: Обычн.';
        invBtn.classList.toggle('active-toggle', !!gs.invertCam);
      }
      $('gorillaScreen').classList.remove('hidden');
      $('gorillaSubBackdrop').classList.add('hidden');
      ensureMeshes();
      updateHud();
      if (window.SupabaseOnline) window.SupabaseOnline.syncNow();
    } catch (e) {
      console.error('Gorilla start error:', e);
      if (hostApi && hostApi.showToast) {
        hostApi.showToast('Ошибка запуска Горилла 3D: ' + (e && e.message ? e.message : e), 'violet');
      }
    }
  }

  function stop() {
    active = false;
    subModalOpen = false;
    camDrag.active = false; camDrag.id = null;
    joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0;
    holdClimbBtn = false; holdJumpBtn = false;
    $('gorillaScreen').classList.add('hidden');
    $('gorillaSubBackdrop').classList.add('hidden');
  }

  function handleBack() {
    if (subModalOpen) {
      closeSkinsModal();
      return true;
    }
    return false;
  }

  return {
    createDefaultGorillaState,
    init,
    start,
    stop,
    updateAndRender,
    handleBack,
    getOnlineSyncPayload
  };
})();
