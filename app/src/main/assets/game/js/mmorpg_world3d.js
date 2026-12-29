/* Albion 3D World Builder — Walled Medieval Cities, PvE/PvP Zones, 3D Dungeon Arena, Ornate Mounts & Enchanted Gear */
window.MMORPGWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;
  const Data = window.MMORPGData;

  const WORLD_RADIUS = 305;

  /* ==================== MEDIEVAL ARCHITECTURE HELPERS ==================== */
  function addTownHouse(mb, x, z, yaw, w, h, d, roofCol) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const rot = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    const [fx, fz] = rot(0, 0);
    mb.addBox(fx, 0.35, fz, w + 0.6, 0.7, d + 0.6, '#475569');
    mb.addBox(fx, 0.7 + h * 0.5, fz, w, h, d, '#F1F5F9');
    // Timber cross-beams
    mb.addBox(fx, 0.7 + h * 0.52, fz, w + 0.16, 0.28, d + 0.16, '#78350F');
    mb.addBox(fx, 0.7 + h * 0.92, fz, w + 0.16, 0.24, d + 0.16, '#78350F');
    // Steep tiled roof + chimney
    const rTop = 0.7 + h + 2.0;
    mb.addCylinder(fx, rTop - 0.6, fz, 0.2, Math.max(w, d) * 0.80, 2.7, 4, roofCol || '#2563EB', 0.15);
    const [cx, cz] = rot(w * 0.25, -d * 0.2);
    mb.addBox(cx, rTop + 0.2, cz, 0.75, 1.4, 0.75, '#64748B');
    // Arched door + warm glowing windows
    const [dx, dz] = rot(0, d * 0.52);
    mb.addBox(dx, 1.55, dz, 1.2, 1.9, 0.28, '#451A03');
    const [wx1, wz1] = rot(-w * 0.28, d * 0.51);
    const [wx2, wz2] = rot(w * 0.28, d * 0.51);
    mb.addBox(wx1, 2.45, wz1, 0.75, 0.85, 0.2, '#FDE047', 0.8);
    mb.addBox(wx2, 2.45, wz2, 0.75, 0.85, 0.2, '#FDE047', 0.8);
  }

  function addCityWallRing(mb, cx, cz, radius, wallCol, bannerCol) {
    const segs = 12;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      // Leave 4 cardinal road gateways open (N, S, E, W)
      if (Math.abs(Math.cos(a)) > 0.92 || Math.abs(Math.sin(a)) > 0.92) continue;
      const wx = cx + Math.cos(a) * radius;
      const wz = cz + Math.sin(a) * radius;
      mb.addCylinder(wx, 2.8, wz, 2.1, 2.5, 5.6, 8, wallCol || '#CBD5E1');
      mb.addCylinder(wx, 6.1, wz, 2.35, 2.35, 0.9, 8, '#64748B');
      mb.addBox(wx, 5.2, wz, 0.3, 1.6, 3.2, bannerCol || '#2563EB', 0.35);
    }
    // 4 Gatehouses
    [[0, radius], [0, -radius], [radius, 0], [-radius, 0]].forEach(([gx, gz]) => {
      const px = cx + gx, pz = cz + gz;
      const horiz = Math.abs(gx) < 1;
      const o = horiz ? [4.2, 0] : [0, 4.2];
      mb.addCylinder(px - o[0], 4.2, pz - o[1], 1.7, 2.1, 8.4, 8, '#E2E8F0');
      mb.addCylinder(px + o[0], 4.2, pz + o[1], 1.7, 2.1, 8.4, 8, '#E2E8F0');
      mb.addCylinder(px - o[0], 9.2, pz - o[1], 0.15, 2.3, 2.8, 8, bannerCol || '#1D4ED8', 0.2);
      mb.addCylinder(px + o[0], 9.2, pz + o[1], 0.15, 2.3, 2.8, 8, bannerCol || '#1D4ED8', 0.2);
      mb.addCapsule(px - o[0], 7.4, pz - o[1], px + o[0], 7.4, pz + o[1], 0.9, 0.9, 6, '#94A3B8');
      mb.addOctahedron(px, 8.8, pz, 0.65, 0.95, 0.65, '#FACC15', 0.85, 1);
    });
  }

  function addForgeAndMarket(mb, cx, cz) {
    // Glowing Albion Forge Workshop (West Plaza)
    mb.addBox(cx - 12, 1.6, cz + 7, 5.2, 3.2, 4.2, '#475569');
    mb.addCylinder(cx - 12, 4.0, cz + 7, 0.3, 3.6, 2.2, 4, '#B91C1C', 0.2);
    mb.addBox(cx - 9.2, 0.8, cz + 7, 1.4, 1.4, 1.4, '#1E293B');
    mb.addSphere(cx - 9.2, 1.65, cz + 7, 0.65, 0.45, 0.65, 6, 8, '#F97316', 0.95, 1);
    // Anvil
    mb.addBox(cx - 8.0, 0.65, cz + 9.2, 0.9, 0.8, 0.55, '#0F172A');
    mb.addBox(cx - 8.0, 1.15, cz + 9.2, 1.2, 0.28, 0.6, '#CBD5E1');

    // Market Stalls with Striped Awnings (East Plaza)
    mb.addBox(cx + 11.5, 1.0, cz + 6.5, 3.6, 1.2, 2.0, '#92400E');
    mb.addBox(cx + 11.5, 2.6, cz + 6.5, 4.0, 0.32, 2.5, '#0EA5E9', 0.25);
    mb.addBox(cx + 11.5, 1.0, cz - 6.5, 3.6, 1.2, 2.0, '#92400E');
    mb.addBox(cx + 11.5, 2.6, cz - 6.5, 4.0, 0.32, 2.5, '#F59E0B', 0.25);
    // Crates & Barrels
    mb.addBox(cx + 9.2, 0.55, cz + 8.0, 0.9, 0.9, 0.9, '#B45309');
    mb.addCylinder(cx + 13.8, 0.65, cz + 7.8, 0.48, 0.45, 1.1, 8, '#78350F');
  }

  function addLanternPost(mb, x, z, glowCol) {
    mb.addCylinder(x, 1.8, z, 0.12, 0.18, 3.6, 7, '#334155');
    mb.addBox(x, 3.6, z, 0.52, 0.14, 0.52, '#1E293B');
    mb.addOctahedron(x, 3.25, z, 0.24, 0.34, 0.24, glowCol || '#FDE047', 0.9, 1);
  }

  function addLayeredTree(mb, x, z, scale, leafCol1, leafCol2) {
    const s = scale || 1;
    mb.addCapsule(x, 0.2, z, x, 3.2 * s, z, 0.55 * s, 0.32 * s, 7, '#78350F');
    mb.addSphere(x, 4.1 * s, z, 2.1 * s, 1.7 * s, 2.1 * s, 7, 10, leafCol1 || '#16A34A');
    mb.addSphere(x - 0.9 * s, 3.6 * s, z + 0.6 * s, 1.3 * s, 1.15 * s, 1.3 * s, 6, 8, leafCol2 || '#22C55E');
    mb.addSphere(x + 0.95 * s, 3.8 * s, z - 0.5 * s, 1.25 * s, 1.1 * s, 1.25 * s, 6, 8, leafCol2 || '#22C55E');
    mb.addSphere(x, 5.2 * s, z, 1.35 * s, 1.2 * s, 1.35 * s, 6, 8, leafCol2 || '#4ADE80');
  }

  function addNpcGuard(mb, x, z, yaw, armorCol, helmCol) {
    const dx = Math.sin(yaw), dz = Math.cos(yaw);
    mb.addCapsule(x - dz * 0.16, 0.9, z + dx * 0.16, x - dz * 0.16, 0.2, z + dx * 0.16, 0.14, 0.12, 6, '#1E293B');
    mb.addCapsule(x + dz * 0.16, 0.9, z - dx * 0.16, x + dz * 0.16, 0.2, z - dx * 0.16, 0.14, 0.12, 6, '#1E293B');
    mb.addBox(x, 1.4, z, 0.72, 0.85, 0.44, armorCol || '#1D4ED8', 0.15);
    mb.addSphere(x, 2.18, z, 0.36, 0.36, 0.36, 6, 8, '#FDE1C3');
    mb.addSphere(x, 2.34, z, 0.41, 0.28, 0.41, 6, 8, helmCol || '#94A3B8', 0.2);
    mb.addBox(x + dx * 0.3, 2.2, z + dz * 0.3, 0.38, 0.12, 0.14, '#38BDF8', 0.7);
    mb.addCapsule(x + dz * 0.48, 0.2, z - dx * 0.48, x + dz * 0.48, 2.75, z - dx * 0.48, 0.05, 0.05, 6, '#78350F');
    mb.addOctahedron(x + dz * 0.48, 2.95, z - dx * 0.48, 0.12, 0.32, 0.12, '#E2E8F0', 0.5);
  }

  function addDungeonPortalArch(mb, x, z, glowCol) {
    mb.addCylinder(x, 0.35, z, 4.4, 5.0, 0.5, 14, '#1E293B');
    mb.addTorus(x, 0.65, z, 4.0, 0.24, 16, 6, glowCol, 0.85, 1);
    mb.addCapsule(x - 2.6, 0.4, z, x - 2.4, 5.4, z, 0.5, 0.38, 7, '#475569');
    mb.addCapsule(x + 2.6, 0.4, z, x + 2.4, 5.4, z, 0.5, 0.38, 7, '#475569');
    mb.addCapsule(x - 2.4, 5.4, z, x + 2.4, 5.4, z, 0.48, 0.48, 7, glowCol, 0.75);
    mb.addSphere(x, 3.1, z, 1.8, 2.3, 0.35, 8, 10, glowCol, 0.92, 1);
  }

  /* ==================== OVERWORLD BUILDER (CITIES + PVE + PVP + DUNGEON PORTALS) ==================== */
  function buildLargeMap(renderer) {
    if (renderer && renderer.setAtmosphere) renderer.setAtmosphere({
      skyTop: '#1E4FA3', skyMid: '#4E8FE0', skyBot: '#FFE3B3', fogColor: '#F3D9B0',
      sunDir: [0.65, 0.55, 0.3], sunColor: '#FFE9BC', sunI: 1.15,
      fogNear: 120, fogFar: 430, fogMax: 0.7, cloudColor: '#FFF4E0', cloudAmt: 0.5,
      stars: 0.12, exposure: 1.0, saturation: 1.1, detail: 0.5
    });
    const mb = new MeshBuilder();
    const dungeonPortals = [];

    // 1. Ocean, Sandy Shore & Royal Continent
    mb.addCylinder(0, -1.6, 0, 590, 590, 2.2, 36, '#0369A1');
    mb.addTorus(0, -0.35, 0, WORLD_RADIUS + 15, 1.3, 36, 6, '#7DD3FC', 0.35);
    mb.addCylinder(0, -0.65, 0, WORLD_RADIUS + 18, WORLD_RADIUS + 26, 1.4, 40, '#F59E0B');
    mb.addCylinder(0, -0.05, 0, WORLD_RADIUS, WORLD_RADIUS + 4, 0.6, 40, '#1E6B3E');

    // Scenic Azure River Ring around Central City Bridgwater
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const rx = Math.cos(a) * 58;
      const rz = Math.sin(a) * 58;
      if (Math.abs(Math.cos(a)) > 0.92 || Math.abs(Math.sin(a)) > 0.92) continue;
      mb.addCylinder(rx, 0.06, rz, 6.0, 6.4, 0.32, 10, '#0EA5E9', 0.28);
    }

    // 2. Build all 10 Albion Regions
    Data.ZONES_MMO.forEach(z => {
      mb.addCylinder(z.cx, 0.12, z.cz, z.r, z.r + 3, 0.36, 24, z.col);

      // Paved Cobblestone Roads between Bridgwater & regions
      if (z.id > 1) {
        const len = Math.hypot(z.cx, z.cz);
        const steps = Math.max(5, Math.floor(len / 11));
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          const px = z.cx * t;
          const pz = z.cz * t;
          mb.addCylinder(px, 0.19, pz, 3.8, 4.1, 0.30, 8, z.zoneType.startsWith('pvp') ? '#475569' : '#94A3B8');
          if (i % 3 === 0) addLanternPost(mb, px + 3.9, pz, z.accent);
        }
      }

      // CITY ZONES (1, 2, 3) — Grand Walled Fortified Towns with Cathedrals, Forge, Market & Guards
      if (z.zoneType === 'city') {
        const wallR = z.id === 1 ? 30 : 25;
        mb.addCylinder(z.cx, 0.24, z.cz, wallR - 1, wallR + 1, 0.42, 24, '#CBD5E1');
        mb.addCylinder(z.cx, 0.28, z.cz, 15, 16, 0.38, 20, '#94A3B8');
        mb.addTorus(z.cx, 0.45, z.cz, 15.6, 0.25, 24, 6, z.accent, 0.55);
        addCityWallRing(mb, z.cx, z.cz, wallR, '#CBD5E1', z.col);

        // Grand Guild Cathedral Keep (North side of City Square)
        const kZ = z.cz - (z.id === 1 ? 16 : 13);
        mb.addBox(z.cx, 4.6, kZ, 14.5, 8.6, 9.5, '#F1F5F9');
        mb.addBox(z.cx, 9.1, kZ, 15.6, 1.0, 10.6, '#94A3B8');
        mb.addCylinder(z.cx, 12.2, kZ, 0.35, 8.2, 5.8, 4, z.col, 0.22);
        mb.addOctahedron(z.cx, 15.6, kZ, 0.9, 1.45, 0.9, '#FACC15', 0.92, 1);
        // Stained-glass portal window + arched keep door
        mb.addBox(z.cx, 2.2, kZ + 4.9, 3.4, 4.2, 0.45, '#451A03');
        mb.addBox(z.cx, 6.2, kZ + 4.9, 2.2, 2.4, 0.25, '#38BDF8', 0.85);
        mb.addBox(z.cx - 4.0, 3.8, kZ + 4.9, 1.2, 3.2, 0.25, z.col, 0.45);
        mb.addBox(z.cx + 4.0, 3.8, kZ + 4.9, 1.2, 3.2, 0.25, z.col, 0.45);

        // Houses, Forge & Market Stalls
        addTownHouse(mb, z.cx - 15, z.cz - 3, Math.PI * 0.5, 6.2, 4.4, 5.2, z.col);
        addTownHouse(mb, z.cx + 15, z.cz - 3, -Math.PI * 0.5, 6.2, 4.4, 5.2, '#1D4ED8');
        addForgeAndMarket(mb, z.cx, z.cz);

        // Ornate Crystal Fountain (Center-East)
        mb.addCylinder(z.cx + 6.5, 0.85, z.cz - 2.5, 3.1, 3.5, 1.1, 14, '#CBD5E1');
        mb.addCylinder(z.cx + 6.5, 1.38, z.cz - 2.5, 2.7, 2.7, 0.3, 14, '#38BDF8', 0.72);
        mb.addSphere(z.cx + 6.5, 3.35, z.cz - 2.5, 0.82, 0.82, 0.82, 7, 10, z.accent, 0.92, 1);

        // Royal City Guards
        addNpcGuard(mb, z.cx - 2.8, kZ + 6.4, 0, z.col, '#CBD5E1');
        addNpcGuard(mb, z.cx + 2.8, kZ + 6.4, 0, z.col, '#CBD5E1');
        addLanternPost(mb, z.cx - 7, z.cz - 7, '#FDE047');
        addLanternPost(mb, z.cx + 7, z.cz + 8, '#38BDF8');

        // Dungeon Obelisk Portal inside City (easy access to Solo Dungeons!)
        if (z.id === 1) {
          addDungeonPortalArch(mb, z.cx - 10, z.cz - 10, '#4ADE80');
          dungeonPortals.push({ x: z.cx - 10, z: z.cz - 10, dungeonId: 'dg_t3', label: 'Соло-Данж T3' });
        }
      } else {
        // PVE & PVP ZONES: Teleport Obelisk + Dungeon Portal + Scenery
        mb.addCylinder(z.cx, 0.42, z.cz, 5.4, 6.2, 0.45, 16, '#1E293B');
        mb.addTorus(z.cx, 0.62, z.cz, 4.9, 0.22, 18, 6, z.accent, 0.75);
        mb.addOctahedron(z.cx, 3.6, z.cz, 1.1, 1.9, 0.5, z.accent, 0.9, 1);

        // Physical Dungeon Portal in each PvE & PvP Zone matching its Tier!
        const dg = Data.DUNGEONS_6.find(d => d.tier === z.tier) || Data.DUNGEONS_6[0];
        const px = z.cx + 18;
        const pz = z.cz - 12;
        addDungeonPortalArch(mb, px, pz, dg.color);
        dungeonPortals.push({ x: px, z: pz, dungeonId: dg.id, label: `Данж T${dg.tier}` });

        // PvP Red & Black Zone War Pillars + Braziers + Warning Skulls
        if (z.zoneType.startsWith('pvp')) {
          const pCol = z.zoneType === 'pvp_black' ? '#C084FC' : '#EF4444';
          for (let p = 0; p < 10; p++) {
            const pa = (p / 10) * Math.PI * 2;
            const bx = z.cx + Math.cos(pa) * 24;
            const bz = z.cz + Math.sin(pa) * 24;
            mb.addCylinder(bx, 3.0, bz, 0.85, 1.1, 6.0, 8, '#1E293B');
            mb.addOctahedron(bx, 6.8, bz, 0.75, 1.05, 0.75, pCol, 0.95, 1);
          }
        }

        // Biome Trees / Crystals / Ruins
        for (let k = 0; k < 12; k++) {
          const ang = (k / 12) * Math.PI * 2 + z.id * 0.7;
          const rad = z.r * (0.48 + (k % 3) * 0.16);
          const lx = z.cx + Math.cos(ang) * rad;
          const lz = z.cz + Math.sin(ang) * rad;
          if (z.id === 4 || z.id === 5) {
            addLayeredTree(mb, lx, lz, 1.15 + (k % 2) * 0.3, '#15803D', z.id === 4 ? '#4ADE80' : '#16A34A');
          } else if (z.id === 6) {
            const h = 5.0 + (k % 3) * 2.2;
            mb.addBox(lx, h * 0.5, lz, 2.2, h, 2.2, '#D6D3D1');
            mb.addOctahedron(lx, h + 1.2, lz, 0.85, 1.2, 0.85, '#FDE047', 0.8);
          } else if (z.id === 7) {
            mb.addOctahedron(lx, 4.0, lz, 1.8, 4.4, 1.8, '#BAE6FD', 0.65);
          } else {
            mb.addCylinder(lx, 3.5, lz, 0.75, 1.8, 7.0, 7, '#1E1B4B');
            mb.addOctahedron(lx, 7.8, lz, 1.1, 1.55, 1.1, z.accent, 0.9, 1);
          }
        }
      }
    });

    return {
      mesh: mb.build(renderer),
      dungeonPortals
    };
  }

  /* ==================== 3D DUNGEON ARENA BUILDER ==================== */
  function buildDungeonArena(renderer, dungeonDef) {
    if (renderer && renderer.setAtmosphere) renderer.setAtmosphere({
      skyTop: '#241254', skyMid: '#4C2A85', skyBot: '#8B5CF6', fogColor: '#3B2A63',
      sunDir: [0.3, 0.7, 0.4], sunColor: '#C4B5FD', sunI: 0.65,
      fogNear: 42, fogFar: 220, fogMax: 0.8, cloudColor: '#7C6BB0', cloudAmt: 0.15,
      stars: 0.5, exposure: 0.95, saturation: 1.08, detail: 0.55
    });
    const col = (dungeonDef && dungeonDef.color) || '#4ADE80';
    const mb = new MeshBuilder();

    // Stone Crypt Floor & Arena Border
    mb.addBox(0, -0.3, 0, 68, 0.6, 86, '#0F172A');
    mb.addBox(0, 0.05, 0, 58, 0.25, 76, '#1E293B');
    // Glowing center runway carpet
    mb.addBox(0, 0.20, 0, 7.5, 0.12, 66, '#334155');
    mb.addBox(0, 0.24, 0, 1.8, 0.14, 66, col, 0.55);

    // Outer Stone Walls
    mb.addBox(-31, 4.5, 0, 4, 9, 82, '#334155');
    mb.addBox(31, 4.5, 0, 4, 9, 82, '#334155');
    mb.addBox(0, 4.5, -40, 66, 9, 4, '#334155');
    mb.addBox(0, 4.5, 40, 66, 9, 4, '#334155');

    // Towering Crypt Pillars + Burning Torches
    for (let pz = -28; pz <= 28; pz += 14) {
      [-18, 18].forEach(px => {
        mb.addCylinder(px, 4.2, pz, 1.4, 1.7, 8.4, 10, '#475569');
        mb.addTorus(px, 7.8, pz, 1.6, 0.25, 10, 5, col, 0.65);
        mb.addSphere(px > 0 ? px - 1.6 : px + 1.6, 4.2, pz, 0.45, 0.6, 0.45, 6, 8, '#F97316', 0.95, 1);
      });
    }

    // North Boss Altar Platform
    mb.addCylinder(0, 0.45, -24, 11, 12.5, 0.7, 16, '#475569');
    mb.addTorus(0, 0.82, -24, 10.6, 0.25, 20, 6, col, 0.9, 1);

    // South Exit Portal back to Overworld
    addDungeonPortalArch(mb, 0, 32, '#38BDF8');

    // Golden Reward Treasure Chest Mesh (rendered upon Boss defeat)
    const chMb = new MeshBuilder();
    chMb.addBox(0, 0.75, 0, 2.8, 1.4, 1.8, '#92400E');
    chMb.addBox(0, 1.55, 0, 3.0, 0.6, 2.0, '#FACC15', 0.75);
    chMb.addBox(0, 1.05, 0.95, 0.6, 0.7, 0.2, '#FEF08A', 0.95);
    chMb.addTorus(0, 0.25, 0, 2.6, 0.16, 16, 6, '#FDE047', 0.95, 1);

    return {
      mesh: mb.build(renderer),
      chestMesh: chMb.build(renderer)
    };
  }

  /* ==================== ULTRA-DETAILED 3D KNIGHT HERO RIG ==================== */
  function buildMmoHeroRig(renderer, gearConfig) {
    const cfg = gearConfig || {};
    const armorCol = cfg.armorColor || '#1D4ED8';
    const trimCol = cfg.trimColor || '#38BDF8';
    const helmCol = cfg.helmColor || null;
    const shieldCol = cfg.shieldColor || null;
    const capeCol = cfg.capeColor || '#1E3A8A';
    const hairCol = '#0B1120';
    const skinCol = '#FDE1C3';
    const darkSteel = '#0F172A';

    const bodyMb = new MeshBuilder();
    bodyMb.addBox(0, 1.48, 0, 0.78, 0.84, 0.46, darkSteel, 0.08);
    bodyMb.addBox(0, 1.54, 0.06, 0.72, 0.64, 0.42, armorCol, 0.28);
    bodyMb.addOctahedron(0, 1.56, 0.29, 0.15, 0.19, 0.09, trimCol, 0.92, 1);
    bodyMb.addBox(0, 1.06, 0, 0.80, 0.16, 0.50, '#451A03');
    bodyMb.addBox(0, 1.06, 0.26, 0.22, 0.18, 0.08, '#FACC15', 0.65);
    bodyMb.addBox(-0.24, 0.88, 0.16, 0.28, 0.26, 0.20, armorCol, 0.18);
    bodyMb.addBox(0.24, 0.88, 0.16, 0.28, 0.26, 0.20, armorCol, 0.18);

    // Shoulder Pauldrons
    bodyMb.addSphere(-0.54, 1.84, 0, 0.28, 0.22, 0.28, 7, 10, armorCol, 0.28);
    bodyMb.addSphere(0.54, 1.84, 0, 0.28, 0.22, 0.28, 7, 10, armorCol, 0.28);
    bodyMb.addTorus(-0.54, 1.84, 0, 0.25, 0.04, 10, 5, trimCol, 0.75);
    bodyMb.addTorus(0.54, 1.84, 0, 0.25, 0.04, 10, 5, trimCol, 0.75);

    // Albion-Style Flowing Cape
    bodyMb.addDoubleQuad([-0.34, 1.82, -0.25], [0.34, 1.82, -0.25], [0.54, 0.34, -0.66], [-0.54, 0.34, -0.66], capeCol, 0.25);
    bodyMb.addDoubleQuad([-0.22, 1.72, -0.27], [0.22, 1.72, -0.27], [0.36, 0.45, -0.64], [-0.36, 0.45, -0.64], trimCol, 0.4);

    // Neck & Head
    bodyMb.addCylinder(0, 2.02, 0, 0.14, 0.17, 0.22, 8, skinCol);
    bodyMb.addSphere(0, 2.38, 0, 0.40, 0.42, 0.39, 9, 12, skinCol);
    bodyMb.addBox(-0.15, 2.38, 0.36, 0.12, 0.10, 0.05, '#FFFFFF', 0.35);
    bodyMb.addBox(0.15, 2.38, 0.36, 0.12, 0.10, 0.05, '#FFFFFF', 0.35);
    bodyMb.addBox(-0.15, 2.38, 0.39, 0.08, 0.08, 0.04, '#38BDF8', 0.95);
    bodyMb.addBox(0.15, 2.38, 0.39, 0.08, 0.08, 0.04, '#38BDF8', 0.95);

    if (helmCol) {
      bodyMb.addSphere(0, 2.50, -0.02, 0.45, 0.40, 0.45, 8, 12, helmCol, 0.25);
      bodyMb.addBox(0, 2.38, 0.36, 0.32, 0.12, 0.14, '#0F172A');
      bodyMb.addBox(0, 2.68, 0.08, 0.12, 0.28, 0.48, trimCol, 0.85, 1);
      bodyMb.addCapsule(-0.34, 2.56, 0.02, -0.46, 2.98, -0.14, 0.08, 0.02, 6, '#FACC15', 0.7);
      bodyMb.addCapsule(0.34, 2.56, 0.02, 0.46, 2.98, -0.14, 0.08, 0.02, 6, '#FACC15', 0.7);
    } else {
      bodyMb.addSphere(0, 2.54, -0.05, 0.44, 0.36, 0.44, 8, 12, hairCol);
      bodyMb.addCapsule(-0.22, 2.66, 0.18, -0.34, 2.90, 0.36, 0.14, 0.03, 6, hairCol);
      bodyMb.addCapsule(0.0, 2.74, 0.20, 0.03, 3.00, 0.42, 0.16, 0.03, 6, hairCol);
      bodyMb.addCapsule(0.24, 2.66, 0.18, 0.36, 2.88, 0.36, 0.14, 0.03, 6, hairCol);
    }

    const limbAMb = new MeshBuilder();
    limbAMb.addCapsule(-0.18, 0.96, 0, -0.18, 0.22, 0, 0.16, 0.13, 8, darkSteel);
    limbAMb.addBox(-0.18, 0.62, 0.05, 0.24, 0.24, 0.24, armorCol, 0.2);
    limbAMb.addSphere(-0.18, 0.14, 0.09, 0.17, 0.13, 0.25, 6, 8, cfg.bootsColor || armorCol, 0.15);
    limbAMb.addCapsule(0.50, 1.74, 0, 0.56, 1.18, 0.10, 0.13, 0.11, 8, darkSteel);
    limbAMb.addBox(0.55, 1.24, 0.10, 0.22, 0.28, 0.22, armorCol, 0.25);
    limbAMb.addSphere(0.56, 1.04, 0.14, 0.12, 0.12, 0.12, 6, 8, trimCol, 0.35);

    const limbBMb = new MeshBuilder();
    limbBMb.addCapsule(0.18, 0.96, 0, 0.18, 0.22, 0, 0.16, 0.13, 8, darkSteel);
    limbBMb.addBox(0.18, 0.62, 0.05, 0.24, 0.24, 0.24, armorCol, 0.2);
    limbBMb.addSphere(0.18, 0.14, 0.09, 0.17, 0.13, 0.25, 6, 8, cfg.bootsColor || armorCol, 0.15);
    limbBMb.addCapsule(-0.50, 1.74, 0, -0.56, 1.18, 0.10, 0.13, 0.11, 8, darkSteel);
    limbBMb.addBox(-0.55, 1.24, 0.10, 0.22, 0.28, 0.22, armorCol, 0.25);
    limbBMb.addSphere(-0.56, 1.04, 0.14, 0.12, 0.12, 0.12, 6, 8, trimCol, 0.35);
    if (shieldCol) {
      limbBMb.addBox(-0.68, 1.22, 0.22, 0.12, 0.88, 0.68, shieldCol, 0.3);
      limbBMb.addBox(-0.74, 1.22, 0.22, 0.06, 0.94, 0.74, '#FACC15', 0.45);
      limbBMb.addOctahedron(-0.78, 1.22, 0.22, 0.08, 0.22, 0.22, trimCol, 0.9, 1);
    }

    return {
      heroMesh: bodyMb.build(renderer),
      heroLimbsA: limbAMb.build(renderer),
      heroLimbsB: limbBMb.build(renderer)
    };
  }

  /* ==================== 23 SCULPTED 3D WEAPONS (WITH TIER/ENCHANT GLOW) ==================== */
  function buildWeaponMesh(renderer, wDef, glowHex) {
    const mb = new MeshBuilder();
    const c = glowHex || wDef.color || '#38BDF8';
    const a = wDef.accent || '#FACC15';
    const k = wDef.modelKind || 'sword';

    if (k === 'sword' || k === 'katana' || k === 'rapier' || k === 'runeblade') {
      const len = k === 'katana' ? 2.0 : k === 'rapier' ? 1.9 : k === 'runeblade' ? 1.85 : 1.7;
      const w = k === 'rapier' ? 0.08 : k === 'runeblade' ? 0.26 : 0.16;
      mb.addOctahedron(0, -0.22, 0, 0.11, 0.13, 0.11, a, 0.75);
      mb.addCapsule(0, -0.14, 0, 0, 0.24, 0, 0.065, 0.07, 8, '#451A03');
      mb.addBox(0, 0.26, 0, k === 'katana' ? 0.34 : 0.58, 0.11, 0.20, a, 0.45);
      if (k !== 'katana') {
        mb.addOctahedron(-0.32, 0.30, 0, 0.08, 0.12, 0.08, c, 0.8);
        mb.addOctahedron(0.32, 0.30, 0, 0.08, 0.12, 0.08, c, 0.8);
      }
      mb.addBox(0, 0.28 + len * 0.5, 0, w, len, 0.065, c, glowHex ? 0.85 : 0.52, glowHex ? 1 : 0);
      mb.addBox(0, 0.28 + len * 0.45, 0, w * 0.38, len * 0.82, 0.085, '#FFFFFF', 0.8);
      mb.addOctahedron(0, 0.28 + len + 0.14, 0, w * 0.58, 0.24, 0.065, c, 0.8);
    } else if (k === 'greatsword') {
      mb.addOctahedron(0, -0.26, 0, 0.14, 0.16, 0.14, a, 0.75);
      mb.addCapsule(0, -0.18, 0, 0, 0.36, 0, 0.08, 0.08, 8, '#451A03');
      mb.addBox(0, 0.38, 0, 0.86, 0.16, 0.24, a, 0.45);
      mb.addBox(0, 1.62, 0, 0.34, 2.35, 0.09, c, 0.6);
      mb.addBox(0, 1.55, 0, 0.14, 2.0, 0.12, a, 0.85);
      mb.addOctahedron(0, 2.95, 0, 0.22, 0.32, 0.1, a, 0.8);
    } else if (k === 'dagger' || k === 'twin') {
      mb.addCapsule(0, -0.12, 0, 0, 0.20, 0, 0.055, 0.055, 7, '#1E293B');
      mb.addBox(0, 0.20, 0, 0.38, 0.09, 0.14, a, 0.55);
      mb.addBox(0, 0.68, 0, 0.13, 0.92, 0.055, c, 0.65);
      mb.addOctahedron(0, 1.22, 0, 0.09, 0.18, 0.05, '#FFFFFF', 0.85);
      if (k === 'twin') {
        mb.addBox(-0.98, 0.20, 0.1, 0.34, 0.09, 0.12, a, 0.55);
        mb.addBox(-0.98, 0.65, 0.1, 0.12, 0.88, 0.055, c, 0.65);
      }
    } else if (k === 'axe' || k === 'battleaxe') {
      const big = k === 'battleaxe';
      mb.addCapsule(0, -0.18, 0, 0, big ? 2.05 : 1.62, 0, 0.075, 0.075, 8, '#78350F');
      mb.addBox(0.32, big ? 1.58 : 1.26, 0, 0.60, big ? 0.72 : 0.54, 0.12, c, 0.5);
      mb.addBox(0.56, big ? 1.58 : 1.26, 0, 0.16, big ? 0.78 : 0.58, 0.08, a, 0.85);
      if (big) {
        mb.addBox(-0.32, 1.58, 0, 0.60, 0.72, 0.12, c, 0.5);
        mb.addBox(-0.56, 1.58, 0, 0.16, 0.78, 0.08, a, 0.85);
      }
      mb.addOctahedron(0, big ? 2.15 : 1.72, 0, 0.16, 0.26, 0.16, a, 0.8);
    } else if (k === 'hammer' || k === 'mace' || k === 'flail') {
      mb.addCapsule(0, -0.18, 0, 0, 1.62, 0, 0.075, 0.075, 8, '#78350F');
      if (k === 'hammer') {
        mb.addBox(0, 1.55, 0, 0.88, 0.52, 0.52, c, 0.4);
        mb.addBox(0, 1.55, 0, 0.94, 0.24, 0.24, a, 0.85, 1);
      } else if (k === 'mace') {
        mb.addOctahedron(0, 1.55, 0, 0.38, 0.42, 0.38, c, 0.45);
        mb.addSphere(0, 1.55, 0, 0.28, 0.28, 0.28, 6, 8, a, 0.65);
      } else {
        mb.addCapsule(0, 1.48, 0, 0.36, 1.15, 0.22, 0.045, 0.045, 6, '#CBD5E1');
        mb.addSphere(0.36, 0.98, 0.22, 0.26, 0.26, 0.26, 6, 8, c, 0.4);
        mb.addOctahedron(0.36, 0.98, 0.22, 0.34, 0.34, 0.34, a, 0.7);
      }
    } else if (k === 'spear' || k === 'halberd' || k === 'trident') {
      mb.addCapsule(0, -0.32, 0, 0, 2.15, 0, 0.065, 0.065, 8, '#78350F');
      if (k === 'trident') {
        mb.addBox(0, 2.08, 0, 0.66, 0.12, 0.12, a, 0.65);
        mb.addBox(0, 2.42, 0, 0.09, 0.64, 0.09, c, 0.85, 1);
        mb.addBox(-0.28, 2.34, 0, 0.08, 0.48, 0.08, c, 0.85);
        mb.addBox(0.28, 2.34, 0, 0.08, 0.48, 0.08, c, 0.85);
      } else if (k === 'halberd') {
        mb.addBox(0.26, 1.82, 0, 0.48, 0.58, 0.09, c, 0.45);
        mb.addOctahedron(0, 2.38, 0, 0.16, 0.42, 0.12, a, 0.75);
      } else {
        mb.addOctahedron(0, 2.32, 0, 0.18, 0.48, 0.14, c, 0.78);
        mb.addTorus(0, 2.05, 0, 0.14, 0.04, 10, 5, a, 0.8);
      }
    } else if (k === 'bow' || k === 'crossbow') {
      if (k === 'bow') {
        mb.addCapsule(0, 0.12, 0.1, 0, 0.92, 0.52, 0.07, 0.045, 7, c, 0.4);
        mb.addCapsule(0, 0.12, 0.1, 0, -0.68, 0.52, 0.07, 0.045, 7, c, 0.4);
        mb.addCapsule(0, 0.92, 0.52, 0, -0.68, 0.52, 0.025, 0.025, 5, a, 0.85);
        mb.addCapsule(0, 0.12, 0.15, 0, 0.12, 0.95, 0.03, 0.03, 5, '#FFFFFF', 0.9);
      } else {
        mb.addBox(0, 0.25, 0.3, 0.16, 0.18, 1.05, c, 0.25);
        mb.addBox(0, 0.28, 0.76, 1.04, 0.11, 0.15, a, 0.65);
        mb.addCapsule(0, 0.34, 0.35, 0, 0.34, 0.95, 0.03, 0.03, 5, '#38BDF8', 0.9);
      }
    } else if (k === 'staff' || k === 'wand') {
      const h = k === 'staff' ? 2.15 : 1.32;
      mb.addCapsule(0, -0.2, 0, 0, h, 0, 0.065, 0.075, 8, '#581C87');
      mb.addTorus(0, h + 0.22, 0, 0.28, 0.065, 12, 6, c, 0.7);
      mb.addTorus(0, h + 0.22, 0, 0.18, 0.04, 10, 5, '#FFFFFF', 0.85);
      mb.addOctahedron(0, h + 0.22, 0, 0.18, 0.28, 0.18, a, 0.95, 1);
    } else if (k === 'book') {
      mb.addBox(0, 0.45, 0.25, 0.62, 0.14, 0.78, c, 0.45);
      mb.addBox(0, 0.54, 0.25, 0.52, 0.09, 0.68, '#FEF3C7', 0.55);
      mb.addOctahedron(0, 0.98, 0.25, 0.2, 0.26, 0.2, a, 0.95, 1);
    } else if (k === 'scythe') {
      mb.addCapsule(0, -0.25, 0, 0, 2.15, 0, 0.075, 0.075, 8, '#1E1B4B');
      mb.addCapsule(0, 2.1, 0, 0.98, 1.76, 0.1, 0.18, 0.04, 7, a, 0.85, 1);
      mb.addBox(0.42, 2.02, 0, 0.84, 0.28, 0.07, c, 0.65);
    } else if (k === 'chakram') {
      mb.addTorus(0, 0.58, 0.24, 0.52, 0.09, 18, 7, c, 0.75);
      mb.addOctahedron(0, 0.58, 0.24, 0.18, 0.18, 0.18, a, 0.95, 1);
    } else if (k === 'claws') {
      [-0.14, 0, 0.14].forEach(ox => {
        mb.addBox(ox, 0.36, 0.32, 0.055, 0.13, 0.68, a, 0.75);
      });
      mb.addBox(0, 0.32, 0.02, 0.36, 0.24, 0.24, c, 0.35);
    }

    return mb.build(renderer);
  }

  /* ==================== 15 ALBION-INSPIRED ORNATE 3D MOUNTS ==================== */
  function buildMountRig(renderer, mountDef) {
    const mb = new MeshBuilder();
    const c = mountDef.color || '#B45309';
    const a = mountDef.accent || '#FDE68A';
    const bt = mountDef.bodyType || 'horse';
    const glow = mountDef.glow || 0;
    const em = glow >= 2 ? 0.58 : glow === 1 ? 0.28 : 0.08;

    const isMammoth = bt === 'mammoth';
    const isOx = bt === 'ox';
    const isDragon = bt === 'dragon' || bt === 'phoenix';
    const sc = isMammoth ? 1.38 : isOx ? 1.15 : 1.0;

    // 1. Sculpted Muscular Barrel, Chest & Haunches
    mb.addSphere(0, 1.44 * sc, 0.56 * sc, 0.88 * sc, 0.82 * sc, 0.96 * sc, 9, 12, c, em * 0.45);
    mb.addSphere(0, 1.40 * sc, -0.48 * sc, 0.90 * sc, 0.80 * sc, 1.02 * sc, 9, 12, c, em * 0.45);

    // 2. Royal Albion Armored Caparison (Попона) + Saddle + Leather Saddlebags!
    mb.addBox(0, 1.62 * sc, 0.04, 1.65 * sc, 0.44 * sc, 1.55 * sc, a, 0.28);
    mb.addBox(0, 1.52 * sc, 1.32 * sc, 0.82 * sc, 0.52 * sc, 0.36 * sc, a, 0.35);
    mb.addOctahedron(0, 1.56 * sc, 1.52 * sc, 0.16 * sc, 0.20 * sc, 0.10 * sc, '#38BDF8', 0.9, 1);
    // Saddle & Saddlebags
    mb.addBox(0, 2.12 * sc, 0.02, 1.02 * sc, 0.24 * sc, 1.08 * sc, '#451A03');
    mb.addBox(0, 2.30 * sc, -0.45 * sc, 0.90 * sc, 0.30 * sc, 0.24 * sc, '#1E293B', 0.25);
    mb.addBox(-0.88 * sc, 1.58 * sc, -0.55 * sc, 0.32 * sc, 0.52 * sc, 0.62 * sc, '#78350F');
    mb.addBox(0.88 * sc, 1.58 * sc, -0.55 * sc, 0.32 * sc, 0.52 * sc, 0.62 * sc, '#78350F');

    // 3. Articulated Legs + Armored Greaves + Glowing Hooves
    if (bt === 'phoenix') {
      mb.addCapsule(-0.42, 1.05, 0.05, -0.46, 0.16, 0.12, 0.16, 0.09, 6, '#F59E0B', 0.55);
      mb.addCapsule(0.42, 1.05, 0.05, 0.46, 0.16, 0.12, 0.16, 0.09, 6, '#F59E0B', 0.55);
    } else {
      [[-0.54 * sc, -0.88 * sc], [0.54 * sc, -0.88 * sc], [-0.54 * sc, 0.88 * sc], [0.54 * sc, 0.88 * sc]].forEach(([lx, lz]) => {
        mb.addCapsule(lx, 1.24 * sc, lz, lx, 0.65 * sc, lz + 0.06, 0.23 * sc, 0.17 * sc, 7, c, em * 0.35);
        mb.addCapsule(lx, 0.65 * sc, lz + 0.06, lx, 0.15 * sc, lz, 0.16 * sc, 0.14 * sc, 7, a, 0.32);
        mb.addTorus(lx, 0.16 * sc, lz, 0.16 * sc, 0.04 * sc, 10, 5, a, glow >= 1 ? 0.85 : 0.25);
      });
    }

    // 4. Muscular Neck + Head + Bridle + Glowing Eyes
    mb.addCapsule(0, 1.60 * sc, 0.95 * sc, 0, 2.46 * sc, 1.52 * sc, 0.48 * sc, 0.36 * sc, 8, c, em * 0.45);
    mb.addSphere(0, 2.62 * sc, 1.80 * sc, 0.48 * sc, 0.44 * sc, 0.62 * sc, 8, 10, c, em * 0.45);
    mb.addSphere(0, 2.48 * sc, 2.24 * sc, 0.34 * sc, 0.28 * sc, 0.40 * sc, 7, 9, c, em * 0.35);
    // Golden Head Armor / Bridle
    mb.addBox(0, 2.72 * sc, 2.04 * sc, 0.46 * sc, 0.18 * sc, 0.48 * sc, a, 0.45);
    mb.addSphere(-0.26 * sc, 2.70 * sc, 2.18 * sc, 0.10 * sc, 0.10 * sc, 0.10 * sc, 5, 7, '#FFFFFF', 0.95);
    mb.addSphere(0.26 * sc, 2.70 * sc, 2.18 * sc, 0.10 * sc, 0.10 * sc, 0.10 * sc, 5, 7, '#FFFFFF', 0.95);

    // 5. Species-Specific Features (Ox, Mammoth, Ram, Salamander, Wolf, Tiger, Stag, Dragon, Gryphon)
    if (isMammoth) {
      // Long Trunk + Huge Curved Ivory Tusks + War Tower on Back!
      mb.addCapsule(0, 2.45 * sc, 2.38 * sc, 0, 1.55 * sc, 2.95 * sc, 0.22 * sc, 0.11 * sc, 7, c);
      mb.addCapsule(-0.36 * sc, 2.32 * sc, 2.28 * sc, -0.62 * sc, 2.78 * sc, 3.25 * sc, 0.14 * sc, 0.03 * sc, 7, '#FEF9C3', 0.35);
      mb.addCapsule(0.36 * sc, 2.32 * sc, 2.28 * sc, 0.62 * sc, 2.78 * sc, 3.25 * sc, 0.14 * sc, 0.03 * sc, 7, '#FEF9C3', 0.35);
      mb.addBox(-0.75 * sc, 2.75 * sc, -0.6 * sc, 0.16, 1.4, 0.16, '#FACC15');
      mb.addBox(0.75 * sc, 2.75 * sc, -0.6 * sc, 0.16, 1.4, 0.16, '#FACC15');
    } else if (isOx || bt === 'ram') {
      mb.addCapsule(-0.34 * sc, 2.86 * sc, 1.85 * sc, -0.88 * sc, 3.35 * sc, 2.15 * sc, 0.15 * sc, 0.03 * sc, 7, '#FEF3C7', 0.3);
      mb.addCapsule(0.34 * sc, 2.86 * sc, 1.85 * sc, 0.88 * sc, 3.35 * sc, 2.15 * sc, 0.15 * sc, 0.03 * sc, 7, '#FEF3C7', 0.3);
    } else if (bt === 'phantom') {
      mb.addCapsule(0, 2.90, 1.92, 0, 3.82, 2.38, 0.13, 0.02, 7, a, 0.95, 1);
      mb.addBox(0, 2.28, 1.12, 0.20, 0.78, 0.62, a, 0.65);
    } else if (bt === 'stag') {
      mb.addCapsule(-0.18, 2.94, 1.68, -0.86, 3.92, 1.48, 0.085, 0.03, 6, a, 0.85);
      mb.addCapsule(0.18, 2.94, 1.68, 0.86, 3.92, 1.48, 0.085, 0.03, 6, a, 0.85);
      mb.addCapsule(-0.55, 3.45, 1.54, -0.98, 3.72, 1.94, 0.05, 0.02, 5, a, 0.85);
      mb.addCapsule(0.55, 3.45, 1.54, 0.98, 3.72, 1.94, 0.05, 0.02, 5, a, 0.85);
    } else if (bt === 'boar' || bt === 'tiger') {
      mb.addCapsule(-0.24, 2.38, 2.24, -0.40, 2.84, 2.64, 0.08, 0.02, 6, '#FEF9C3', 0.35);
      mb.addCapsule(0.24, 2.38, 2.24, 0.40, 2.84, 2.64, 0.08, 0.02, 6, '#FEF9C3', 0.35);
    } else if (bt === 'gryphon') {
      mb.addSphere(0, 2.46, 1.48, 0.74, 0.72, 0.58, 7, 10, a, 0.5);
    } else if (bt === 'wolf') {
      mb.addCapsule(-0.22, 2.94, 1.70, -0.34, 3.42, 1.64, 0.11, 0.02, 6, a, 0.5);
      mb.addCapsule(0.22, 2.94, 1.70, 0.34, 3.42, 1.64, 0.11, 0.02, 6, a, 0.5);
    } else if (bt === 'bear') {
      mb.addSphere(-0.32, 2.98, 1.74, 0.16, 0.16, 0.13, 5, 7, a, 0.35);
      mb.addSphere(0.32, 2.98, 1.74, 0.16, 0.16, 0.13, 5, 7, a, 0.35);
    } else if (bt === 'lizard' || bt === 'salamander') {
      mb.addOctahedron(0, 2.38, 0.55, 0.2, 0.42, 0.24, a, 0.8);
      mb.addOctahedron(0, 2.30, -0.45, 0.2, 0.42, 0.24, a, 0.8);
      mb.addOctahedron(0, 2.10, -1.15, 0.16, 0.34, 0.22, a, 0.8);
    } else if (isDragon) {
      mb.addCapsule(-0.2, 2.90, 1.62, -0.60, 3.64, 1.12, 0.11, 0.03, 6, a, 0.85);
      mb.addCapsule(0.2, 2.90, 1.62, 0.60, 3.64, 1.12, 0.11, 0.03, 6, a, 0.85);
    } else {
      mb.addBox(0, 2.26, 1.08, 0.20, 0.76, 0.60, a, 0.35);
    }

    // Flowing Multi-Segment Tail
    mb.addCapsule(0, 1.50 * sc, -1.32 * sc, 0, 1.92 * sc, -2.10 * sc, 0.24 * sc, 0.14 * sc, 6, a, em);
    mb.addCapsule(0, 1.92 * sc, -2.10 * sc, 0, 1.48 * sc, -2.72 * sc, 0.14 * sc, 0.04 * sc, 6, a, em);

    let wingL = null, wingR = null;
    if (isDragon || bt === 'gryphon') {
      const wL = new MeshBuilder();
      wL.addCapsule(0, 0, 0.35, -2.7, 1.2, 0.18, 0.09, 0.04, 6, c, em);
      wL.addDoubleQuad([0, 0, 0.35], [-2.7, 1.2, 0.18], [-2.4, 0.55, -1.3], [0, -0.1, -0.65], a, 0.76, glow >= 2 ? 1 : 0);
      wingL = wL.build(renderer);
      const wR = new MeshBuilder();
      wR.addCapsule(0, 0, 0.35, 2.7, 1.2, 0.18, 0.09, 0.04, 6, c, em);
      wR.addDoubleQuad([0, 0, 0.35], [2.7, 1.2, 0.18], [2.4, 0.55, -1.3], [0, -0.1, -0.65], a, 0.76, glow >= 2 ? 1 : 0);
      wingR = wR.build(renderer);
    }

    return {
      body: mb.build(renderer),
      wingL,
      wingR,
      neonMode: glow >= 2 ? 2 : glow === 1 ? 1 : 0,
      neonColor: a,
      riderY: 2.24 * sc
    };
  }

  /* ==================== HIGH-DETAIL 3D MOBS, PVP OUTLAWS & DISTINCT BOSSES ==================== */
  function buildMobMeshes(renderer) {
    const map = {};

    const makeSlime = (col, acc, crowned) => {
      const mb = new MeshBuilder();
      mb.addSphere(0, 1.02, 0, 1.32, 1.08, 1.32, 9, 12, col, 0.32);
      mb.addSphere(0, 0.96, 0, 0.65, 0.55, 0.65, 6, 8, acc, 0.75);
      mb.addSphere(-0.44, 1.18, 1.12, 0.18, 0.22, 0.12, 5, 7, '#FFFFFF', 0.95);
      mb.addSphere(0.44, 1.18, 1.12, 0.18, 0.22, 0.12, 5, 7, '#FFFFFF', 0.95);
      mb.addSphere(-0.44, 1.18, 1.21, 0.09, 0.12, 0.08, 4, 6, '#0F172A');
      mb.addSphere(0.44, 1.18, 1.21, 0.09, 0.12, 0.08, 4, 6, '#0F172A');
      if (crowned) {
        mb.addTorus(0, 2.15, 0, 0.55, 0.1, 14, 6, '#FACC15', 0.85);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          mb.addCapsule(Math.cos(a) * 0.52, 2.2, Math.sin(a) * 0.52, Math.cos(a) * 0.58, 2.65, Math.sin(a) * 0.58, 0.1, 0.03, 5, '#FDE047', 0.9);
        }
      } else {
        mb.addOctahedron(0, 2.22, 0, 0.34, 0.34, 0.34, acc, 0.7);
      }
      return mb.build(renderer);
    };

    const makeWolf = () => {
      const mb = new MeshBuilder();
      mb.addSphere(0, 1.15, 0.2, 0.68, 0.62, 1.05, 7, 10, '#16A34A');
      mb.addSphere(0, 1.10, -0.45, 0.58, 0.54, 0.72, 7, 10, '#15803D');
      mb.addCapsule(0, 1.35, 0.85, 0, 1.65, 1.15, 0.42, 0.34, 7, '#16A34A');
      mb.addSphere(0, 1.72, 1.26, 0.44, 0.40, 0.55, 7, 9, '#22C55E');
      mb.addCapsule(-0.2, 2.02, 1.15, -0.32, 2.42, 1.1, 0.09, 0.02, 5, '#86EFAC', 0.4);
      mb.addCapsule(0.2, 2.02, 1.15, 0.32, 2.42, 1.1, 0.09, 0.02, 5, '#86EFAC', 0.4);
      mb.addSphere(-0.2, 1.80, 1.72, 0.09, 0.09, 0.09, 4, 6, '#FEF08A', 0.95);
      mb.addSphere(0.2, 1.80, 1.72, 0.09, 0.09, 0.09, 4, 6, '#FEF08A', 0.95);
      [[-0.38, -0.72], [0.38, -0.72], [-0.38, 0.72], [0.38, 0.72]].forEach(([x, z]) => {
        mb.addCapsule(x, 0.95, z, x, 0.15, z, 0.15, 0.1, 6, '#14532D');
      });
      mb.addCapsule(0, 1.18, -1.05, 0, 1.48, -1.85, 0.16, 0.05, 6, '#22C55E');
      return mb.build(renderer);
    };

    const makeTreant = () => {
      const mb = new MeshBuilder();
      mb.addCapsule(0, 0.2, 0, 0, 2.6, 0, 0.9, 0.65, 9, '#78350F');
      mb.addSphere(0, 3.2, 0, 1.65, 1.35, 1.65, 7, 10, '#16A34A');
      mb.addSphere(-0.9, 2.8, 0.6, 1.0, 0.9, 1.0, 6, 8, '#22C55E');
      mb.addSphere(0.9, 2.8, -0.6, 1.0, 0.9, 1.0, 6, 8, '#22C55E');
      mb.addSphere(-0.28, 1.9, 0.78, 0.14, 0.14, 0.1, 5, 7, '#FACC15', 0.95);
      mb.addSphere(0.28, 1.9, 0.78, 0.14, 0.14, 0.1, 5, 7, '#FACC15', 0.95);
      mb.addCapsule(-0.7, 2.0, 0, -1.45, 1.2, 0.4, 0.24, 0.16, 6, '#78350F');
      mb.addCapsule(0.7, 2.0, 0, 1.45, 1.2, 0.4, 0.24, 0.16, 6, '#78350F');
      return mb.build(renderer);
    };

    const makeSkeleton = (isLich) => {
      const mb = new MeshBuilder();
      mb.addBox(0, 1.38, 0, 0.82, 0.98, 0.48, isLich ? '#4C1D95' : '#E2E8F0', isLich ? 0.35 : 0.1);
      mb.addBox(0, 1.48, 0.24, 0.62, 0.65, 0.12, isLich ? '#A855F7' : '#94A3B8', 0.4);
      mb.addSphere(0, 2.25, 0, 0.45, 0.48, 0.45, 7, 10, '#F8FAFC');
      mb.addSphere(-0.16, 2.28, 0.40, 0.1, 0.1, 0.08, 4, 6, isLich ? '#22D3EE' : '#EF4444', 0.95);
      mb.addSphere(0.16, 2.28, 0.40, 0.1, 0.1, 0.08, 4, 6, isLich ? '#22D3EE' : '#EF4444', 0.95);
      mb.addBox(-0.24, 0.48, 0, 0.24, 0.92, 0.24, '#CBD5E1');
      mb.addBox(0.24, 0.48, 0, 0.24, 0.92, 0.24, '#CBD5E1');
      mb.addBox(0.68, 1.55, 0.35, 0.14, 1.45, 0.14, isLich ? '#22D3EE' : '#FACC15', 0.7);
      if (isLich) {
        mb.addTorus(0, 2.8, 0, 0.48, 0.08, 12, 6, '#FACC15', 0.9);
        mb.addOctahedron(0.68, 2.45, 0.35, 0.22, 0.32, 0.22, '#E879F9', 0.95, 1);
      }
      return mb.build(renderer);
    };

    const makeHydra = () => {
      const mb = new MeshBuilder();
      mb.addSphere(0, 1.25, 0, 1.35, 1.0, 1.55, 7, 10, '#4D7C0F');
      [[-0.75, 0.65], [0, 0.95], [0.75, 0.65]].forEach(([hx, hz], idx) => {
        mb.addCapsule(hx * 0.4, 1.6, hz * 0.5, hx * 1.15, 2.95 + (idx === 1 ? 0.5 : 0), hz + 0.85, 0.34, 0.24, 7, '#65A30D');
        mb.addSphere(hx * 1.15, 3.15 + (idx === 1 ? 0.5 : 0), hz + 1.05, 0.42, 0.36, 0.54, 6, 8, '#84CC16');
        mb.addSphere(hx * 1.15, 3.25 + (idx === 1 ? 0.5 : 0), hz + 1.52, 0.14, 0.14, 0.14, 4, 6, '#A855F7', 0.95);
      });
      return mb.build(renderer);
    };

    const makeGolem = (isColossus) => {
      const mb = new MeshBuilder();
      const bodyC = isColossus ? '#38BDF8' : '#0EA5E9';
      const coreC = isColossus ? '#F472B6' : '#E0F2FE';
      mb.addBox(0, 1.75, 0, 1.65, 1.55, 1.1, bodyC, 0.3);
      mb.addOctahedron(0, 1.80, 0.58, 0.38, 0.45, 0.25, coreC, 0.95, 1);
      mb.addBox(0, 2.88, 0, 0.82, 0.74, 0.74, '#BAE6FD', 0.5);
      mb.addBox(-1.18, 1.48, 0, 0.52, 1.48, 0.54, '#0284C7', 0.3);
      mb.addBox(1.18, 1.48, 0, 0.52, 1.48, 0.54, '#0284C7', 0.3);
      mb.addBox(-0.48, 0.55, 0, 0.54, 1.1, 0.56, '#0369A1');
      mb.addBox(0.48, 0.55, 0, 0.54, 1.1, 0.56, '#0369A1');
      if (isColossus) mb.addTorus(0, 2.2, 0, 1.85, 0.12, 16, 6, '#E0F2FE', 0.85, 1);
      return mb.build(renderer);
    };

    const makeDemon = (isIfrit) => {
      const mb = new MeshBuilder();
      mb.addBox(0, 1.62, 0, 1.32, 1.42, 0.92, isIfrit ? '#7F1D1D' : '#991B1B', 0.4);
      mb.addOctahedron(0, 1.68, 0.48, 0.26, 0.36, 0.18, '#FACC15', 0.9, 1);
      mb.addSphere(0, 2.62, 0, 0.5, 0.52, 0.5, 7, 9, '#DC2626', 0.45);
      mb.addCapsule(-0.26, 2.98, 0, -0.72, 3.72, -0.22, 0.13, 0.03, 6, '#FACC15', 0.85);
      mb.addCapsule(0.26, 2.98, 0, 0.72, 3.72, -0.22, 0.13, 0.03, 6, '#FACC15', 0.85);
      mb.addBox(-0.42, 0.52, 0, 0.38, 1.05, 0.4, '#7F1D1D');
      mb.addBox(0.42, 0.52, 0, 0.38, 1.05, 0.4, '#7F1D1D');
      if (isIfrit) {
        mb.addDoubleQuad([-0.3, 2.0, -0.45], [-2.2, 3.1, -1.1], [-1.9, 1.2, -1.1], [-0.3, 1.2, -0.45], '#F97316', 0.85, 1);
        mb.addDoubleQuad([0.3, 2.0, -0.45], [2.2, 3.1, -1.1], [1.9, 1.2, -1.1], [0.3, 1.2, -0.45], '#F97316', 0.85, 1);
      }
      return mb.build(renderer);
    };

    const makeArchon = () => {
      const mb = new MeshBuilder();
      mb.addBox(0, 1.68, 0, 1.35, 1.48, 0.85, '#F59E0B', 0.5);
      mb.addSphere(0, 2.72, 0, 0.48, 0.5, 0.48, 7, 9, '#FEF08A', 0.7);
      mb.addTorus(0, 3.35, 0, 0.62, 0.09, 14, 6, '#FFFFFF', 0.95, 1);
      mb.addDoubleQuad([-0.3, 2.1, -0.45], [-2.6, 3.4, -1.0], [-2.2, 1.1, -1.0], [-0.3, 1.2, -0.45], '#E0F2FE', 0.9, 1);
      mb.addDoubleQuad([0.3, 2.1, -0.45], [2.6, 3.4, -1.0], [2.2, 1.1, -1.0], [0.3, 1.2, -0.45], '#E0F2FE', 0.9, 1);
      mb.addBox(-0.42, 0.55, 0, 0.38, 1.1, 0.38, '#D97706');
      mb.addBox(0.42, 0.55, 0, 0.38, 1.1, 0.38, '#D97706');
      mb.addBox(0.88, 1.9, 0.45, 0.18, 2.4, 0.12, '#38BDF8', 0.95, 1);
      return mb.build(renderer);
    };

    const makeOutlawPvP = () => {
      const mb = new MeshBuilder();
      mb.addBox(0, 1.46, 0, 0.86, 0.96, 0.50, '#7F1D1D', 0.35);
      mb.addDoubleQuad([-0.34, 1.82, -0.26], [0.34, 1.82, -0.26], [0.52, 0.32, -0.62], [-0.52, 0.32, -0.62], '#EF4444', 0.4);
      mb.addSphere(0, 2.38, 0, 0.42, 0.42, 0.42, 7, 9, '#0F172A');
      mb.addBox(0, 2.40, 0.38, 0.32, 0.12, 0.12, '#EF4444', 0.95);
      mb.addBox(-0.22, 0.48, 0, 0.26, 0.92, 0.26, '#1E293B');
      mb.addBox(0.22, 0.48, 0, 0.26, 0.92, 0.26, '#1E293B');
      mb.addBox(0.65, 1.55, 0.36, 0.16, 1.6, 0.12, '#FB7185', 0.85, 1);
      return mb.build(renderer);
    };

    const makeDragonBoss = () => {
      const mb = new MeshBuilder();
      mb.addSphere(0, 2.2, 0, 1.62, 1.38, 2.42, 8, 12, '#6D28D9', 0.52);
      mb.addBox(0, 2.15, 1.3, 1.25, 0.95, 0.9, '#38BDF8', 0.45);
      mb.addCapsule(0, 2.55, 1.65, 0, 4.0, 2.85, 0.68, 0.46, 8, '#7C3AED', 0.52);
      mb.addSphere(0, 4.25, 3.32, 0.80, 0.70, 0.95, 7, 10, '#22D3EE', 0.72);
      mb.addCapsule(-0.34, 4.65, 2.9, -0.92, 5.75, 2.2, 0.17, 0.04, 6, '#FACC15', 0.9);
      mb.addCapsule(0.34, 4.65, 2.9, 0.92, 5.75, 2.2, 0.17, 0.04, 6, '#FACC15', 0.9);
      mb.addDoubleQuad([-1.2, 2.85, 0.85], [-4.8, 4.7, 0.45], [-4.0, 3.2, -1.7], [-1.0, 2.2, -0.85], '#E879F9', 0.8, 1);
      mb.addDoubleQuad([1.2, 2.85, 0.85], [4.8, 4.7, 0.45], [4.0, 3.2, -1.7], [1.0, 2.2, -0.85], '#E879F9', 0.8, 1);
      mb.addCapsule(0, 2.0, -2.15, 0, 2.9, -4.65, 0.45, 0.1, 6, '#22D3EE', 0.8);
      return mb.build(renderer);
    };

    map.slime = makeSlime('#4ADE80', '#FEF08A', false);
    map.king_slime = makeSlime('#22C55E', '#38BDF8', true);
    map.wolf = makeWolf();
    map.treant = makeTreant();
    map.skeleton = makeSkeleton(false);
    map.lich = makeSkeleton(true);
    map.hydra = makeHydra();
    map.golem = makeGolem(false);
    map.colossus = makeGolem(true);
    map.demon = makeDemon(false);
    map.ifrit = makeDemon(true);
    map.archon = makeArchon();
    map.outlaw = makeOutlawPvP();
    map.dragon_boss = makeDragonBoss();

    const rMb = new MeshBuilder();
    rMb.addTorus(0, 0.25, 0, 1.7, 0.15, 18, 6, '#EF4444', 0.95, 1);
    map.targetRing = rMb.build(renderer);

    const sMb = new MeshBuilder();
    sMb.addTorus(0, 1.2, 0, 3.4, 0.24, 20, 6, '#38BDF8', 0.95, 1);
    map.aoeRing = sMb.build(renderer);

    const arcMb = new MeshBuilder();
    arcMb.addTorus(0, 1.45, 0.65, 2.35, 0.18, 16, 5, '#38BDF8', 0.98, 1);
    map.slashArc = arcMb.build(renderer);

    return map;
  }

  return {
    WORLD_RADIUS,
    buildLargeMap,
    buildDungeonArena,
    buildMmoHeroRig,
    buildWeaponMesh,
    buildMountRig,
    buildMobMeshes
  };
})();
