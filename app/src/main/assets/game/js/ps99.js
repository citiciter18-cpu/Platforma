/* Pet Simulator 99 3D (Roblox-Style) — Full WebGL 3D Zones, Sculpted 3D Pets & Breakables, Camera Orbit, Tap-to-Target, 3D Loot Magnet, Multi-Hatch x1/x3/x8, Golden/Rainbow & Rebirths */
window.PetSim99 = (function () {
  const { Mat4, hexToRgb } = window.Engine3D;
  const World3D = window.PS99World3D;
  const $ = id => document.getElementById(id);

  const ZONES = [
    {
      id: 1, name: 'Стартовый Луг', unlockCost: 0,
      hpMin: 20, hpMax: 95, bossHp: 420, coinMul: 1, diamMul: 1,
      eggName: 'Луговое Яйцо', eggCost: 120, eggColors: ['#4ADE80', '#16A34A', '#FDE047'],
      pets: [
        { id: 'ps_cat', name: 'Куб-Котик', body: 'cat', color: '#F59E0B', acc: '#FEF3C7', basePower: 4, chance: 42, rarity: 'Обычный' },
        { id: 'ps_dog', name: 'Куб-Щенок', body: 'dog', color: '#C2814C', acc: '#78350F', basePower: 6, chance: 30, rarity: 'Обычный' },
        { id: 'ps_bunny', name: 'Луговой Зайка', body: 'bunny', color: '#F8FAFC', acc: '#F9A8D4', basePower: 10, chance: 18, rarity: 'Редкий' },
        { id: 'ps_fox', name: 'Солнечный Лис', body: 'fox', color: '#EA580C', acc: '#FDE047', basePower: 18, chance: 8.5, rarity: 'Эпический' },
        { id: 'ps_huge_cat', name: 'ОГРОМНЫЙ Кот 99', body: 'cat', color: '#FACC15', acc: '#FFFFFF', basePower: 85, chance: 1.5, rarity: 'HUGE', isHuge: true }
      ]
    },
    {
      id: 2, name: 'Роща Сакуры', unlockCost: 2200,
      hpMin: 180, hpMax: 780, bossHp: 3400, coinMul: 8, diamMul: 3,
      eggName: 'Яйцо Сакуры', eggCost: 1100, eggColors: ['#F472B6', '#BE185D', '#FCE7F3'],
      pets: [
        { id: 'ps_shroom', name: 'Сакура-Гриб', body: 'mushroom', color: '#F43F5E', acc: '#FFE4E6', basePower: 28, chance: 42, rarity: 'Обычный' },
        { id: 'ps_panda', name: 'Розовая Панда', body: 'panda', color: '#FDF2F8', acc: '#9D174D', basePower: 42, chance: 30, rarity: 'Редкий' },
        { id: 'ps_moth', name: 'Мотылёк Цветов', body: 'butterfly', color: '#FB7185', acc: '#FDE047', basePower: 74, chance: 18, rarity: 'Эпический' },
        { id: 'ps_stag', name: 'Олень Сакуры', body: 'stag', color: '#DB2777', acc: '#FBCFE8', basePower: 135, chance: 8.5, rarity: 'Легендарный' },
        { id: 'ps_huge_kitsune', name: 'ОГРОМНАЯ Кицунэ', body: 'fox', color: '#FF4FD8', acc: '#FEF08A', basePower: 520, chance: 1.5, rarity: 'HUGE', isHuge: true }
      ]
    },
    {
      id: 3, name: 'Кристальные Пещеры', unlockCost: 24000,
      hpMin: 1400, hpMax: 6800, bossHp: 28000, coinMul: 65, diamMul: 10,
      eggName: 'Кристальное Яйцо', eggCost: 9500, eggColors: ['#22D3EE', '#1E40AF', '#E0F2FE'],
      pets: [
        { id: 'ps_jelly', name: 'Неон Медуза', body: 'jellyfish', color: '#38BDF8', acc: '#E0F2FE', basePower: 190, chance: 42, rarity: 'Редкий' },
        { id: 'ps_crab', name: 'Сапфир-Краб', body: 'crab', color: '#0284C7', acc: '#67E8F9', basePower: 290, chance: 30, rarity: 'Редкий' },
        { id: 'ps_axolotl', name: 'Алмаз-Аксолотль', body: 'axolotl', color: '#67E8F9', acc: '#2563EB', basePower: 480, chance: 18, rarity: 'Эпический' },
        { id: 'ps_narwhal', name: 'Ледяной Нарвал', body: 'narwhal', color: '#0EA5E9', acc: '#FEF08A', basePower: 860, chance: 8.5, rarity: 'Легендарный' },
        { id: 'ps_huge_shark', name: 'ОГРОМНАЯ Акула', body: 'shark', color: '#00F5FF', acc: '#FFFFFF', basePower: 3400, chance: 1.5, rarity: 'HUGE', isHuge: true }
      ]
    },
    {
      id: 4, name: 'Магмовый Вулкан', unlockCost: 240000,
      hpMin: 14000, hpMax: 62000, bossHp: 260000, coinMul: 520, diamMul: 35,
      eggName: 'Вулканическое Яйцо', eggCost: 85000, eggColors: ['#F97316', '#991B1B', '#FEF08A'],
      pets: [
        { id: 'ps_spider', name: 'Лавовый Паук', body: 'spider', color: '#DC2626', acc: '#FACC15', basePower: 1400, chance: 42, rarity: 'Редкий' },
        { id: 'ps_golem', name: 'Магма-Голем', body: 'golem', color: '#991B1B', acc: '#FB923C', basePower: 2200, chance: 30, rarity: 'Эпический' },
        { id: 'ps_phoenix', name: 'Пиро-Феникс', body: 'bird', color: '#EA580C', acc: '#FEF08A', basePower: 3800, chance: 18, rarity: 'Легендарный' },
        { id: 'ps_volc_dragon', name: 'Вулкан-Дракон', body: 'dragon', color: '#7F1D1D', acc: '#F97316', basePower: 6800, chance: 8.5, rarity: 'Мифический' },
        { id: 'ps_huge_hellrock', name: 'ОГРОМНЫЙ Титан', body: 'dragon', color: '#FF3B3B', acc: '#FFE600', basePower: 26000, chance: 1.5, rarity: 'HUGE', isHuge: true }
      ]
    },
    {
      id: 5, name: 'Космическая Цитадель', unlockCost: 2200000,
      hpMin: 130000, hpMax: 640000, bossHp: 2800000, coinMul: 4500, diamMul: 140,
      eggName: 'Космо-Яйцо 99', eggCost: 750000, eggColors: ['#D946EF', '#4C1D95', '#38BDF8'],
      pets: [
        { id: 'ps_starfish', name: 'Звёздный Дух', body: 'starfish', color: '#FACC15', acc: '#E879F9', basePower: 11000, chance: 42, rarity: 'Эпический' },
        { id: 'ps_unicorn', name: 'Астрал-Единорог', body: 'unicorn', color: '#C084FC', acc: '#38BDF8', basePower: 18500, chance: 30, rarity: 'Легендарный' },
        { id: 'ps_nebula_dragon', name: 'Дракон Туманности', body: 'dragon', color: '#7C3AED', acc: '#00F5FF', basePower: 34000, chance: 18, rarity: 'Мифический' },
        { id: 'ps_astral_king', name: 'Король Галактики', body: 'dragon', color: '#EC4899', acc: '#FDE047', basePower: 64000, chance: 8.5, rarity: 'Секретный' },
        { id: 'ps_huge_titanic', name: 'ТИТАНИК Космо-Кот', body: 'cat', color: '#E879F9', acc: '#00F5FF', basePower: 280000, chance: 1.5, rarity: 'HUGE', isHuge: true }
      ]
    }
  ];

  const ALL_PETS_MAP = {};
  ZONES.forEach(z => z.pets.forEach(p => { ALL_PETS_MAP[p.id] = p; }));

  function createDefaultPs99State() {
    const starterUid = 'ps_pet_start_1';
    return {
      coins: 0,
      diamonds: 25,
      zone: 1,
      maxZone: 1,
      rebirths: 0,
      autoFarm: true,
      upgrades: { equipSlots: 0, tapPower: 0, petSpeed: 0, eggLuck: 0 },
      pets: [{ uid: starterUid, petId: 'ps_cat', variant: 0 }],
      equippedUids: [starterUid]
    };
  }

  let hostApi = null;
  let running = false;
  let activeSubModal = null;
  let uiSyncTimer = 0;

  // 3D WebGL Caches
  const zoneMeshCache = {};
  const petRigCache = {};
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

  const matWorld = Mat4.create();
  const matTemp = Mat4.create();
  const matChild = Mat4.create();

  function fmt(n) {
    const v = Math.floor(n || 0);
    if (v >= 1e9) return (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return (v / 1e6).toFixed(2) + 'M';
    if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K';
    return String(v);
  }

  function getPsState() {
    const st = hostApi.getState();
    if (!st.ps99) st.ps99 = createDefaultPs99State();
    return st.ps99;
  }

  function getZone(id) { return ZONES.find(z => z.id === id) || ZONES[0]; }
  function getMaxEquipSlots(ps) { return Math.min(15, 4 + (ps.upgrades.equipSlots || 0) + (ps.rebirths || 0) * 2); }
  function getPetPower(entry, ps) {
    const def = ALL_PETS_MAP[entry.petId] || ZONES[0].pets[0];
    const varMul = entry.variant === 2 ? 8 : entry.variant === 1 ? 3 : 1;
    return Math.round(def.basePower * varMul * (1 + (ps.rebirths || 0)));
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
    return Math.max(3, Math.round((4 + (ps.upgrades.tapPower || 0) * 6 + getTotalSquadPower() * 0.35) * (1 + (ps.rebirths || 0))));
  }
  function variantLabel(v) { return v === 2 ? 'Радужный' : v === 1 ? 'Золотой' : 'Обычный'; }

  function getZoneMesh(zone) {
    const renderer = hostApi.getRenderer();
    if (!zoneMeshCache[zone.id]) {
      zoneMeshCache[zone.id] = World3D.buildZoneWorld(renderer, zone);
    }
    return zoneMeshCache[zone.id];
  }

  function getPetRig(def, variant) {
    const renderer = hostApi.getRenderer();
    const key = def.id + '_' + (variant || 0);
    if (!petRigCache[key]) {
      petRigCache[key] = World3D.buildPetRig(renderer, def, variant || 0);
    }
    return petRigCache[key];
  }

  function spawnParticles3D(x, y, z, colorHex, count) {
    const rgb = hexToRgb(colorHex);
    for (let i = 0; i < count; i++) {
      if (particles.length > 220) particles.shift();
      particles.push({
        x: x + (Math.random() - 0.5) * 1.4,
        y: y + Math.random() * 1.1,
        z: z + (Math.random() - 0.5) * 1.4,
        vx: (Math.random() - 0.5) * 7.5,
        vy: 3.5 + Math.random() * 6.0,
        vz: (Math.random() - 0.5) * 7.5,
        r: rgb[0], g: rgb[1], b: rgb[2],
        size: 18 + Math.random() * 18,
        life: 0.55 + Math.random() * 0.45
      });
    }
  }

  function getPsPetSvg(def, variant) {
    const c1 = variant === 1 ? '#FACC15' : variant === 2 ? '#E879F9' : def.color;
    const c2 = variant === 1 ? '#FEF08A' : variant === 2 ? '#38BDF8' : def.acc;
    const stroke = variant === 2 ? '#00F5FF' : variant === 1 ? '#B45309' : '#0F172A';
    return `<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="pg_${def.id}_${variant}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      ${def.isHuge ? '<circle cx="40" cy="40" r="36" fill="none" stroke="#FDE047" stroke-width="3" stroke-dasharray="6 4"/>' : ''}
      <rect x="16" y="18" width="48" height="44" rx="14" fill="url(#pg_${def.id}_${variant})" stroke="${stroke}" stroke-width="3"/>
      <polygon points="18,24 25,8 34,20" fill="${c1}" stroke="${stroke}" stroke-width="2.5"/>
      <polygon points="62,24 55,8 46,20" fill="${c1}" stroke="${stroke}" stroke-width="2.5"/>
      <circle cx="30" cy="39" r="5" fill="#0F172A"/><circle cx="28.5" cy="37.5" r="1.8" fill="#FFFFFF"/>
      <circle cx="50" cy="39" r="5" fill="#0F172A"/><circle cx="48.5" cy="37.5" r="1.8" fill="#FFFFFF"/>
      <path d="M35 48 Q40 53 45 48" stroke="#0F172A" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      ${def.isHuge ? '<rect x="18" y="62" width="44" height="13" rx="6" fill="#D97706"/><text x="40" y="72" text-anchor="middle" font-family="Russo One,sans-serif" font-size="9" fill="#FFF">HUGE</text>' : ''}
    </svg>`;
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
    const maxHp = Math.round(baseHp * hpMul);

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
      coinReward: Math.round((kind === 'boss' ? 120 : kind === 'safe' ? 38 : kind === 'chest' ? 26 : 12) * zone.coinMul),
      diamReward: Math.round((kind === 'boss' ? 18 : kind === 'diamonds' ? 8 : kind === 'safe' ? 5 : 1) * zone.diamMul)
    };
  }

  function resetArenaForZone() {
    const zone = getZone(getPsState().zone);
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
      const def = ALL_PETS_MAP[entry.petId] || ZONES[0].pets[0];
      const old = prevByUid[entry.uid];
      const ang = (idx / Math.max(1, equipped.length)) * Math.PI * 2;
      return {
        uid: entry.uid,
        entry,
        def,
        x: old ? old.x : hero.x + Math.cos(ang) * 4.2,
        y: 0.25,
        z: old ? old.z : hero.z - 2.0 + Math.sin(ang) * 3.0,
        yaw: old ? old.yaw : Math.PI,
        targetId: old ? old.targetId : null,
        atkCd: Math.random() * 0.35,
        hopPhase: Math.random() * 6.28,
        lunge: 0
      };
    });
  }

  function damageBreakable(br, dmg, isTap) {
    const ps = getPsState();
    br.hp -= dmg;
    br.shake = 0.22;

    if (floatTexts.length < 26) {
      floatTexts.push({
        x: br.x + (Math.random() - 0.5) * 1.4,
        y: br.barY - 0.4,
        z: br.z + (Math.random() - 0.5) * 1.0,
        vy: 2.8,
        text: '-' + fmt(dmg),
        color: isTap ? '#FDE047' : '#FFFFFF',
        life: 0.72
      });
    }

    if (isTap) {
      spawnParticles3D(br.x, 1.3, br.z, br.kind === 'diamonds' ? '#22D3EE' : '#FDE047', 6);
    }

    if (br.hp <= 0) {
      const rebirthMul = 1 + (ps.rebirths || 0);
      ps.coins += Math.round(br.coinReward * rebirthMul);
      ps.diamonds += Math.round(br.diamReward * rebirthMul);
      hostApi.addBonusCoins(Math.max(5, Math.min(40, br.kind === 'boss' ? 35 : 6)));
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

  /* ==================== 3D SIMULATION + WEBGL RENDER + 3D-PROJECTED OVERLAY ==================== */
  function updateAndRender(dt, timeSec) {
    if (!running || !hostApi) return;
    const renderer = hostApi.getRenderer();
    if (!renderer) return;
    if (!breakableMeshes) breakableMeshes = World3D.buildBreakableMeshes(renderer);

    const ps = getPsState();
    const zone = getZone(ps.zone);
    const speedMul = 1 + (ps.upgrades.petSpeed || 0) * 0.16;

    // 1. Walkable 3D Hero Movement (Joystick or WASD)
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
        const spd = 15.5 * Math.min(1, mag);
        hero.x = Math.max(-17.0, Math.min(17.0, hero.x + (mx / mLen) * spd * dt));
        hero.z = Math.max(-13.0, Math.min(13.0, hero.z + (mz / mLen) * spd * dt));
        hero.speed = spd;
        hero.walkCycle += dt * 11;
        const targetYaw = Math.atan2(mx, mz);
        let diff = targetYaw - hero.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        hero.yaw += diff * Math.min(1, dt * 12);
      } else {
        hero.speed *= Math.max(0, 1 - dt * 10);
      }
    }

    // 2. Breakable Shake Cooldowns
    breakables.forEach(br => { if (br.shake > 0) br.shake = Math.max(0, br.shake - dt); });

    // 3. 3D Pet Squad Rush & Attack AI
    squadActors.forEach((a, idx) => {
      a.hopPhase += dt * (8.5 * speedMul);
      if (a.lunge > 0) a.lunge = Math.max(0, a.lunge - dt * 4.5);

      let target = breakables.find(b => b.id === (tapTargetId || a.targetId));
      if (!target && ps.autoFarm && breakables.length > 0) {
        target = breakables[idx % breakables.length];
        a.targetId = target.id;
      }

      if (target) {
        const orbitAng = (idx * 1.12) + timeSec * 0.55;
        const ringR = target.hitRadius + (a.def.isHuge ? 1.8 : 1.1);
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
            damageBreakable(target, getPetPower(a.entry, ps), false);
          }
        }
      } else {
        // Follow happily in a semi-circle behind the 3D hero!
        const ang = (idx / Math.max(1, squadActors.length)) * Math.PI * 1.4 - Math.PI * 0.7;
        const gx = hero.x + Math.sin(hero.yaw + Math.PI + ang) * 3.8;
        const gz = hero.z + Math.cos(hero.yaw + Math.PI + ang) * 3.8;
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
    for (let i = lootOrbs.length - 1; i >= 0; i--) {
      const o = lootOrbs[i];
      o.age += dt;
      o.rot += dt * 7.5;
      if (o.age < 0.36) {
        o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
        o.vy -= 18 * dt;
        if (o.y < 0.55) { o.y = 0.55; o.vy = Math.abs(o.vy) * 0.35; }
      } else {
        const dx = hero.x - o.x, dy = (hero.y + 1.4) - o.y, dz = hero.z - o.z;
        const d = Math.hypot(dx, dy, dz) || 1;
        const spd = 28 * dt;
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

    // 6. BEGIN 3D WEBGL FRAME (Elevated Roblox Simulator Camera centered nicely on Arena + Hero)
    const focusX = hero.x * 0.32;
    const focusZ = hero.z * 0.25;
    const camDist = 29.5;
    const eye = [
      focusX + Math.sin(camYaw) * Math.cos(camPitch) * camDist,
      Math.max(4.5, 2.5 + Math.sin(camPitch) * camDist),
      focusZ + Math.cos(camYaw) * Math.cos(camPitch) * camDist
    ];
    const targetPt = [focusX, 1.5, focusZ - 1.5];
    renderer.beginFrame(eye, targetPt, timeSec);

    // Draw Sculpted 3D Zone World!
    Mat4.identity(matWorld);
    renderer.drawMesh(getZoneMesh(zone), matWorld);

    // Draw 3D Breakables (Coins, Diamonds, Chests, Safes, Crown Boss Chest!)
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

    // Draw 3D Pet Squad (Sculpted multi-part Roblox Pets with Golden / Rainbow Shaders!)
    squadActors.forEach(a => {
      const rig = getPetRig(a.def, a.entry.variant || 0);
      const hop = Math.abs(Math.sin(a.hopPhase)) * (a.def.isHuge ? 0.55 : 0.48);
      const lungePitch = a.lunge * 0.35;
      const sc = rig.scale;

      if (shadowMesh) {
        Mat4.fromTRS(matTemp, a.x, 0.25, a.z, 0, 0, 0, sc * 0.9, 1, sc * 0.9);
        renderer.drawMesh(shadowMesh, matTemp);
      }

      Mat4.fromTRS(matTemp, a.x, a.y + hop, a.z, lungePitch, a.yaw, 0, sc, sc, sc);
      renderer.drawMesh(rig.body, matTemp, rig.neonMode, rig.neonColor);

      if (rig.wingL && rig.wingR) {
        const flap = Math.sin(timeSec * 10 + a.hopPhase) * 0.62 + 0.14;
        const mWL = Mat4.create();
        Mat4.fromTRS(matChild, -0.68, 1.05, 0, 0, 0, flap, 1, 1, 1);
        Mat4.multiply(mWL, matTemp, matChild);
        renderer.drawMesh(rig.wingL, mWL, rig.neonMode, rig.neonColor);

        const mWR = Mat4.create();
        Mat4.fromTRS(matChild, 0.68, 1.05, 0, 0, 0, -flap, 1, 1, 1);
        Mat4.multiply(mWR, matTemp, matChild);
        renderer.drawMesh(rig.wingR, mWR, rig.neonMode, rig.neonColor);
      }
    });

    // Draw Player's Customized 3D Hero Avatar!
    const heroMeshes = hostApi.getHeroMeshes();
    if (heroMeshes && heroMeshes.heroMesh) {
      const swing = hero.speed > 0.5 ? Math.sin(hero.walkCycle) * 0.55 : 0;
      if (shadowMesh) {
        Mat4.fromTRS(matTemp, hero.x, 0.25, hero.z, 0, 0, 0, 1.0, 1, 1.0);
        renderer.drawMesh(shadowMesh, matTemp);
      }
      Mat4.fromTRS(matTemp, hero.x, hero.y, hero.z, 0, hero.yaw, 0, 1.1, 1.1, 1.1);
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

    // Draw Live Remote Online Players in the Same PS99 Zone!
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

    // Draw 3D Spinning Magnetized Loot Coins & Diamonds!
    lootOrbs.forEach(o => {
      Mat4.fromTRS(matTemp, o.x, o.y, o.z, o.isDiam ? 0 : Math.PI * 0.5, o.rot, 0, 1, 1, 1);
      renderer.drawMesh(o.isDiam ? breakableMeshes.lootDiam : breakableMeshes.lootCoin, matTemp);
    });

    renderer.drawParticles(particles);
    renderer.endFrame();

    // 7. DRAW CRISP 3D-PROJECTED HP BARS & FLOATING DAMAGE NUMBERS ON TRANSPARENT OVERLAY!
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

    // HP Bars above Breakables & Boss Chest
    breakables.forEach(br => {
      if (br.hp >= br.maxHp && br.kind !== 'boss' && br.id !== tapTargetId) return;
      const p = renderer.projectToScreen(br.x, br.barY, br.z);
      if (!p.visible) return;
      const bw = br.kind === 'boss' ? 116 : 62;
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

    // Remote online player nicknames floating above their 3D avatars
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

    // Crisp Floating Damage Numbers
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

  /* ==================== HUD & SUB-MODALS ==================== */
  function updateHud() {
    if (!hostApi) return;
    const ps = getPsState();
    const zone = getZone(ps.zone);
    const maxSlots = getMaxEquipSlots(ps);

    $('ps99Coins').textContent = fmt(ps.coins);
    $('ps99Diamonds').textContent = fmt(ps.diamonds);
    $('ps99Power').textContent = fmt(getTotalSquadPower());
    $('ps99SquadCount').textContent = `${ps.equippedUids.length} / ${maxSlots}`;
    $('ps99ZoneName').textContent = `Зона ${zone.id}: ${zone.name}`;
    $('btnPs99AutoFarm').classList.toggle('active-toggle', !!ps.autoFarm);
    $('btnPs99AutoFarm').textContent = ps.autoFarm ? 'Авто-Фарм: ВКЛ' : 'Авто-Фарм: ВЫКЛ';

    const nextZone = ZONES.find(z => z.id === ps.maxZone + 1);
    const unlockBtn = $('btnPs99UnlockZone');
    if (nextZone) {
      unlockBtn.classList.remove('hidden');
      unlockBtn.textContent = `Открыть Зону ${nextZone.id} (${fmt(nextZone.unlockCost)})`;
    } else {
      unlockBtn.classList.add('hidden');
    }

    const zoneRow = $('ps99ZonePills');
    zoneRow.innerHTML = ZONES.map(z => {
      const unlocked = z.id <= ps.maxZone;
      const active = z.id === ps.zone;
      return `<button class="ps99-zone-pill ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-ps-zone="${z.id}">${z.id}. ${z.name.split(' ')[0]}</button>`;
    }).join('');
    zoneRow.querySelectorAll('[data-ps-zone]').forEach(btn => {
      btn.addEventListener('click', () => {
        const zid = parseInt(btn.dataset.psZone, 10);
        if (zid <= ps.maxZone) {
          window.GameAudio.playClick();
          ps.zone = zid;
          resetArenaForZone();
          updateHud();
          hostApi.scheduleSave();
        } else {
          hostApi.showToast(`Сначала открой Зону ${zid} за ${fmt(getZone(zid).unlockCost)} монет!`, 'violet');
        }
      });
    });
  }

  function openSubModal(kind) {
    activeSubModal = kind;
    $('ps99SubBackdrop').classList.remove('hidden');
    renderSubModal();
  }
  function closeSubModal() {
    activeSubModal = null;
    $('ps99SubBackdrop').classList.add('hidden');
  }

  function hatchPs99Eggs(count) {
    const ps = getPsState();
    const zone = getZone(ps.zone);
    const totalCost = zone.eggCost * count;
    if (ps.coins < totalCost) { hostApi.showToast(`Нужно ${fmt(totalCost)} монет PS99!`, 'violet'); return; }
    if (ps.pets.length + count > 200) { hostApi.showToast('Инвентарь полон (200)! Объединяй в Золотой/Радужный.', 'violet'); return; }
    ps.coins -= totalCost;

    const luckBonus = 1 + (ps.upgrades.eggLuck || 0) * 0.25 + (ps.rebirths || 0) * 0.4;
    const hatched = [];
    for (let i = 0; i < count; i++) {
      const weights = zone.pets.map(p => p.isHuge ? p.chance * luckBonus : p.chance);
      const sum = weights.reduce((a, b) => a + b, 0);
      let roll = Math.random() * sum;
      let picked = zone.pets[0];
      for (let j = 0; j < zone.pets.length; j++) { roll -= weights[j]; if (roll <= 0) { picked = zone.pets[j]; break; } }
      const entry = {
        uid: 'psp_' + Date.now() + '_' + Math.floor(Math.random() * 999999) + '_' + i,
        petId: picked.id,
        variant: Math.random() < (0.04 * luckBonus) ? 1 : 0
      };
      ps.pets.unshift(entry);
      hatched.push({ entry, def: picked });
    }

    autoEquipBest(true);
    const hasHuge = hatched.some(h => h.def.isHuge);
    window.GameAudio.playHatch(hasHuge);
    spawnParticles3D(hero.x, 2.2, hero.z, hasHuge ? '#FACC15' : '#E879F9', hasHuge ? 32 : 16);
    hostApi.scheduleSave();
    updateHud();

    const strip = $('ps99HatchResult');
    if (strip) {
      strip.innerHTML = hatched.map(h => `
        <div class="ps99-hatched-chip ${h.def.isHuge ? 'is-huge' : ''}">
          <div class="ps99-hatched-art">${getPsPetSvg(h.def, h.entry.variant)}</div>
          <strong>${h.entry.variant === 1 ? 'Золотой ' : ''}${h.def.name}</strong>
          <small>Сила: ${fmt(getPetPower(h.entry, ps))}</small>
        </div>`).join('');
    }
    if (hasHuge) hostApi.showToast('ВЫПАЛ ОГРОМНЫЙ HUGE 3D ПИТОМЕЦ!!', 'gold');
  }

  function autoEquipBest(silent) {
    const ps = getPsState();
    const maxSlots = getMaxEquipSlots(ps);
    ps.equippedUids = [...ps.pets].sort((a, b) => getPetPower(b, ps) - getPetPower(a, ps)).slice(0, maxSlots).map(p => p.uid);
    rebuildSquadActors();
    updateHud();
    hostApi.scheduleSave();
    if (!silent) hostApi.showToast(`Надеты лучшие 3D питомцы (${ps.equippedUids.length}/${maxSlots})!`, 'gold');
  }

  function renderSubModal() {
    const body = $('ps99SubBody');
    const title = $('ps99SubTitle');
    const ps = getPsState();
    const zone = getZone(ps.zone);

    if (activeSubModal === 'eggs') {
      title.textContent = `${zone.eggName} (Зона ${zone.id})`;
      body.innerHTML = `
        <div class="ps99-egg-top">
          <div class="ps99-egg-pool">
            ${zone.pets.map(p => `<div class="ps99-pool-tile ${p.isHuge ? 'is-huge' : ''}">
              <div class="ps99-pool-art">${getPsPetSvg(p, 0)}</div>
              <div class="ps99-pool-name">${p.name}</div>
              <div class="ps99-pool-meta">${p.chance}% • Сила ${fmt(p.basePower)}</div>
            </div>`).join('')}
          </div>
          <div class="ps99-hatch-btns">
            <button class="btn-game btn-blue" data-ps-hatch="1">Открыть x1 (${fmt(zone.eggCost)})</button>
            <button class="btn-game btn-purple" data-ps-hatch="3">Открыть x3 (${fmt(zone.eggCost * 3)})</button>
            <button class="btn-game btn-gold" data-ps-hatch="8">Открыть x8 (${fmt(zone.eggCost * 8)})</button>
          </div>
        </div>
        <div id="ps99HatchResult" class="ps99-hatch-result"></div>`;
      body.querySelectorAll('[data-ps-hatch]').forEach(btn => btn.addEventListener('click', () => hatchPs99Eggs(parseInt(btn.dataset.psHatch, 10))));
    } else if (activeSubModal === 'pets') {
      const maxSlots = getMaxEquipSlots(ps);
      title.textContent = `3D Отряд PS99 (${ps.equippedUids.length}/${maxSlots} • Всего ${ps.pets.length})`;
      const eqSet = new Set(ps.equippedUids);
      const sorted = [...ps.pets].sort((a, b) => getPetPower(b, ps) - getPetPower(a, ps));
      body.innerHTML = `
        <div class="ps99-pets-toolbar">
          <button id="btnPsAutoBest" class="btn-game btn-green">Надеть лучших</button>
          <span class="ps99-toolbar-info">Сила 3D отряда: <b>${fmt(getTotalSquadPower())}</b></span>
        </div>
        <div class="ps99-pets-grid">
          ${sorted.map(entry => {
            const def = ALL_PETS_MAP[entry.petId] || ZONES[0].pets[0];
            const eq = eqSet.has(entry.uid);
            return `<button class="ps99-pet-card ${eq ? 'equipped' : ''} ${def.isHuge ? 'is-huge' : ''}" data-ps-toggle="${entry.uid}">
              ${eq ? '<span class="ps99-eq-badge">В бою</span>' : ''}
              <div class="ps99-pet-art">${getPsPetSvg(def, entry.variant)}</div>
              <div class="ps99-pet-name">${entry.variant === 2 ? 'Радуж. ' : entry.variant === 1 ? 'Золот. ' : ''}${def.name}</div>
              <div class="ps99-pet-pow">Сила: ${fmt(getPetPower(entry, ps))}</div>
            </button>`;
          }).join('')}
        </div>`;
      $('btnPsAutoBest').addEventListener('click', () => { window.GameAudio.playClick(); autoEquipBest(false); renderSubModal(); });
      body.querySelectorAll('[data-ps-toggle]').forEach(btn => btn.addEventListener('click', () => {
        window.GameAudio.playClick();
        const uid = btn.dataset.psToggle;
        const idx = ps.equippedUids.indexOf(uid);
        if (idx >= 0) { if (ps.equippedUids.length > 1) ps.equippedUids.splice(idx, 1); }
        else if (ps.equippedUids.length < maxSlots) ps.equippedUids.push(uid);
        else hostApi.showToast(`Максимум ${maxSlots} питомцев! Купи слоты в Улучшениях.`, 'violet');
        rebuildSquadActors(); updateHud(); renderSubModal(); hostApi.scheduleSave();
      }));
    } else if (activeSubModal === 'machine') {
      title.textContent = 'Золотая (x3) и Радужная (x8) 3D Машина';
      const groups = {};
      ps.pets.forEach(p => {
        if ((p.variant || 0) >= 2) return;
        const key = p.petId + '_' + (p.variant || 0);
        if (!groups[key]) groups[key] = { petId: p.petId, variant: p.variant || 0, list: [] };
        groups[key].list.push(p);
      });
      const rows = Object.values(groups).sort((a, b) => b.list.length - a.list.length);
      body.innerHTML = `
        <div class="ps99-machine-note"><b>5 Обычных</b> = <b>Золотой 3D (x3)</b> • <b>5 Золотых</b> = <b>Радужный 3D (x8, переливается!)</b></div>
        <div class="ps99-machine-grid">
          ${rows.map(g => {
            const def = ALL_PETS_MAP[g.petId] || ZONES[0].pets[0];
            const ready = g.list.length >= 5;
            const nv = g.variant + 1;
            return `<div class="ps99-machine-card">
              <div class="ps99-pet-art">${getPsPetSvg(def, nv)}</div>
              <div class="ps99-pet-name">${variantLabel(nv)} ${def.name}</div>
              <div class="ps99-pet-pow">Есть: ${g.list.length} / 5 (${variantLabel(g.variant)})</div>
              <button class="btn-game ${ready ? (nv === 2 ? 'btn-purple' : 'btn-gold') : 'btn-locked'}" data-ps-fuse="${g.petId}" data-ps-var="${g.variant}" ${ready ? '' : 'disabled'}>
                ${ready ? (nv === 2 ? 'Сделать Радужным!' : 'Сделать Золотым!') : 'Нужно 5 шт.'}
              </button>
            </div>`;
          }).join('')}
        </div>`;
      body.querySelectorAll('[data-ps-fuse]').forEach(btn => btn.addEventListener('click', () => {
        const petId = btn.dataset.psFuse, v = parseInt(btn.dataset.psVar, 10);
        const matches = ps.pets.filter(p => p.petId === petId && (p.variant || 0) === v);
        if (matches.length < 5) return;
        const rm = new Set(matches.slice(0, 5).map(x => x.uid));
        ps.pets = ps.pets.filter(p => !rm.has(p.uid));
        ps.pets.unshift({ uid: 'psf_' + Date.now() + '_' + Math.floor(Math.random() * 99999), petId, variant: v + 1 });
        autoEquipBest(true);
        window.GameAudio.playHatch(true);
        hostApi.showToast(`Создан ${variantLabel(v + 1)} 3D питомец!`, 'gold');
        renderSubModal();
      }));
    } else if (activeSubModal === 'upgrades') {
      title.textContent = 'Улучшения (Алмазы) и Перерождение';
      const u = ps.upgrades;
      const items = [
        { key: 'equipSlots', name: '+1 Слот питомца', desc: `Сейчас: ${getMaxEquipSlots(ps)} / 15 активных`, lvl: u.equipSlots, max: 11, cost: Math.round(45 * Math.pow(2.2, u.equipSlots)) },
        { key: 'tapPower', name: 'Сила Тапа', desc: `Урон тапа: ${fmt(getTapDamage(ps))}`, lvl: u.tapPower, max: 20, cost: Math.round(30 * Math.pow(1.8, u.tapPower)) },
        { key: 'petSpeed', name: 'Скорость 3D отряда', desc: `+${u.petSpeed * 16}% скорости`, lvl: u.petSpeed, max: 15, cost: Math.round(35 * Math.pow(1.9, u.petSpeed)) },
        { key: 'eggLuck', name: 'Удача HUGE & Gold', desc: `+${u.eggLuck * 25}% к шансу HUGE`, lvl: u.eggLuck, max: 15, cost: Math.round(60 * Math.pow(2.0, u.eggLuck)) }
      ];
      const rebirthReqZone = Math.min(5, 2 + (ps.rebirths || 0));
      const canRebirth = ps.maxZone >= rebirthReqZone;
      body.innerHTML = `
        <div class="ps99-upg-grid">
          ${items.map(it => {
            const maxed = it.lvl >= it.max;
            return `<div class="ps99-upg-card">
              <div class="ps99-pet-name">${it.name} (Ур. ${it.lvl})</div>
              <div class="ps99-pet-pow">${it.desc}</div>
              <button class="btn-game ${maxed ? 'btn-blue' : 'btn-green'}" data-ps-upg="${it.key}" data-ps-cost="${it.cost}" ${maxed ? 'disabled' : ''}>
                ${maxed ? 'Максимум' : `Купить (${fmt(it.cost)} алм.)`}
              </button>
            </div>`;
          }).join('')}
        </div>
        <div class="ps99-rebirth-card">
          <div>
            <strong>ПЕРЕРОЖДЕНИЕ #${(ps.rebirths || 0) + 1}</strong>
            <p>Навсегда даёт +100% к силе и монетам, +2 слота отряда и +40% к удаче HUGE! Требуется открыть Зону ${rebirthReqZone}.</p>
          </div>
          <button id="btnPsRebirth" class="btn-game ${canRebirth ? 'btn-purple' : 'btn-locked'}" ${canRebirth ? '' : 'disabled'}>
            ${canRebirth ? 'Переродиться!' : `Открой Зону ${rebirthReqZone}`}
          </button>
        </div>`;
      body.querySelectorAll('[data-ps-upg]').forEach(btn => btn.addEventListener('click', () => {
        const key = btn.dataset.psUpg, cost = parseInt(btn.dataset.psCost, 10);
        if (ps.diamonds < cost) { hostApi.showToast(`Нужно ${fmt(cost)} алмазов!`, 'violet'); return; }
        ps.diamonds -= cost; ps.upgrades[key] = (ps.upgrades[key] || 0) + 1;
        window.GameAudio.playCoin();
        if (key === 'equipSlots') autoEquipBest(true);
        hostApi.scheduleSave(); updateHud(); renderSubModal();
      }));
      const rbBtn = $('btnPsRebirth');
      if (rbBtn && canRebirth) {
        rbBtn.addEventListener('click', () => {
          ps.rebirths = (ps.rebirths || 0) + 1; ps.coins = 0; ps.zone = 1; ps.maxZone = 1;
          autoEquipBest(true); resetArenaForZone();
          window.GameAudio.playHatch(true);
          hostApi.showToast(`Перерождение #${ps.rebirths}! Сила и монеты удвоены!`, 'gold');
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
    $('btnPs99UnlockZone').addEventListener('click', () => {
      const ps = getPsState();
      const nextZ = ZONES.find(z => z.id === ps.maxZone + 1);
      if (!nextZ) return;
      if (ps.coins < nextZ.unlockCost) { hostApi.showToast(`Нужно ${fmt(nextZ.unlockCost)} монет PS99!`, 'violet'); return; }
      ps.coins -= nextZ.unlockCost; ps.maxZone = nextZ.id; ps.zone = nextZ.id;
      window.GameAudio.playHatch(true);
      resetArenaForZone(); updateHud();
      hostApi.showToast(`Открыта 3D Зона ${nextZ.id}: ${nextZ.name}!`, 'gold');
      hostApi.scheduleSave();
    });

    $('btnPs99OpenEggs').addEventListener('click', () => { window.GameAudio.playClick(); openSubModal('eggs'); });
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
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      };
      joyZone.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation();
        window.GameAudio.unlock();
        joy.active = true; joy.id = e.pointerId;
        joyZone.setPointerCapture(e.pointerId);
        updJoy(e.clientX, e.clientY);
      });
      joyZone.addEventListener('pointermove', e => { if (joy.active && e.pointerId === joy.id) updJoy(e.clientX, e.clientY); });
      const endJ = e => { if (e.pointerId !== joy.id) return; joy.active = false; joy.id = null; joy.dx = 0; joy.dy = 0; joyKnob.style.transform = 'translate(0,0)'; };
      joyZone.addEventListener('pointerup', endJ);
      joyZone.addEventListener('pointercancel', endJ);
    }

    // 3D Touch Layer: Tap = Attack 3D Breakable, Drag = Orbit 3D Camera!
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
            damageBreakable(hit, getTapDamage(getPsState()), true);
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
    getZoneCount: () => ZONES.length
  };
})();
