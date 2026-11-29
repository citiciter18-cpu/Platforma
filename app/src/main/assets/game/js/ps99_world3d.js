/* Pet Simulator 99 3D — High-Detail Sculpted 3D Zones, Breakables (Coins, Gems, Chests, Safes, Crown Boss Chest) & Articulated 3D Roblox-Style Pets */
window.PS99World3D = (function () {
  const { MeshBuilder } = window.Engine3D;

  /* ==================== HELPER: SCULPTED TREES, CRYSTALS & PROPS ==================== */
  function addOakTree(mb, x, y, z, s) {
    mb.addCylinder(x, y + 1.9 * s, z, 0.34 * s, 0.56 * s, 3.8 * s, 8, '#784421');
    mb.addSphere(x, y + 4.4 * s, z, 2.15 * s, 1.85 * s, 2.15 * s, 6, 9, '#22C55E');
    mb.addSphere(x + 1.15 * s, y + 3.85 * s, z + 0.7 * s, 1.35 * s, 1.2 * s, 1.35 * s, 5, 8, '#4ADE80');
    mb.addSphere(x - 1.1 * s, y + 4.0 * s, z - 0.65 * s, 1.3 * s, 1.15 * s, 1.3 * s, 5, 8, '#16A34A');
    mb.addSphere(x + 0.6 * s, y + 3.4 * s, z + 1.5 * s, 0.34 * s, 0.34 * s, 0.34 * s, 4, 6, '#EF4444');
    mb.addSphere(x - 0.8 * s, y + 4.5 * s, z + 1.2 * s, 0.32 * s, 0.32 * s, 0.32 * s, 4, 6, '#EF4444');
  }

  function addSakuraTree(mb, x, y, z, s) {
    mb.addCylinder(x, y + 1.9 * s, z, 0.32 * s, 0.54 * s, 3.8 * s, 8, '#5C3A2E');
    mb.addCapsule(x, y + 3.2 * s, z, x + 1.2 * s, y + 4.4 * s, z + 0.4 * s, 0.22 * s, 0.14 * s, 6, '#5C3A2E');
    mb.addCapsule(x, y + 3.2 * s, z, x - 1.1 * s, y + 4.3 * s, z - 0.5 * s, 0.22 * s, 0.14 * s, 6, '#5C3A2E');
    mb.addSphere(x, y + 4.6 * s, z, 2.3 * s, 1.65 * s, 2.3 * s, 6, 9, '#F9A8D4');
    mb.addSphere(x + 1.3 * s, y + 4.2 * s, z + 0.5 * s, 1.5 * s, 1.25 * s, 1.5 * s, 5, 8, '#F472B6');
    mb.addSphere(x - 1.2 * s, y + 4.4 * s, z - 0.6 * s, 1.45 * s, 1.2 * s, 1.45 * s, 5, 8, '#FCE7F3');
  }

  function addCrystalCluster(mb, x, y, z, s, mainCol, glowCol) {
    mb.addCylinder(x, y + 0.35 * s, z, 1.3 * s, 1.6 * s, 0.7 * s, 7, '#1E293B');
    mb.addOctahedron(x, y + 2.4 * s, z, 0.85 * s, 2.3 * s, 0.85 * s, mainCol, 0.55);
    mb.addOctahedron(x + 0.85 * s, y + 1.55 * s, z + 0.45 * s, 0.55 * s, 1.45 * s, 0.55 * s, glowCol, 0.78);
    mb.addOctahedron(x - 0.78 * s, y + 1.35 * s, z - 0.42 * s, 0.52 * s, 1.3 * s, 0.52 * s, glowCol, 0.72);
    mb.addOctahedron(x + 0.2 * s, y + 1.15 * s, z - 0.88 * s, 0.42 * s, 1.05 * s, 0.42 * s, '#E0F2FE', 0.85);
  }

  function addVolcanoSpire(mb, x, y, z, s) {
    mb.addCylinder(x, y + 2.8 * s, z, 1.2 * s, 3.6 * s, 5.6 * s, 10, '#292524');
    mb.addCylinder(x, y + 5.55 * s, z, 1.0 * s, 1.15 * s, 0.35 * s, 10, '#F97316', 0.95);
    mb.addSphere(x, y + 5.7 * s, z, 0.85 * s, 0.35 * s, 0.85 * s, 5, 8, '#FACC15', 0.95);
    mb.addCapsule(x + 1.1 * s, y + 5.3 * s, z + 0.3 * s, x + 2.5 * s, y + 0.6 * s, z + 0.8 * s, 0.26 * s, 0.48 * s, 6, '#EA580C', 0.88);
  }

  function addSpaceObelisk(mb, x, y, z, s) {
    mb.addCylinder(x, y + 0.5 * s, z, 1.3 * s, 1.6 * s, 1.0 * s, 6, '#1E1B4B');
    mb.addCylinder(x, y + 3.2 * s, z, 0.52 * s, 0.95 * s, 4.8 * s, 6, '#312E81');
    mb.addOctahedron(x, y + 6.4 * s, z, 0.65 * s, 1.0 * s, 0.65 * s, '#E879F9', 0.92);
    mb.addTorus(x, y + 6.4 * s, z, 1.35 * s, 0.12 * s, 14, 6, '#38BDF8', 0.85);
  }

  function addEggStand(mb, x, y, z, c1, c2, c3) {
    // Ornate 3D Hatching Pedestal beside the arena
    mb.addCylinder(x, y + 0.4, z, 2.8, 3.2, 0.8, 12, '#1E293B');
    mb.addCylinder(x, y + 0.9, z, 2.3, 2.5, 0.35, 12, c3, 0.45);
    mb.addTorus(x, y + 1.05, z, 2.45, 0.18, 16, 6, '#FDE047', 0.65);
    // 3 Giant Sculpted Eggs on the stand!
    const offsets = [[0, 0, 1.15], [-1.35, -0.45, 0.82], [1.35, -0.45, 0.82]];
    offsets.forEach(([ox, oz, sc]) => {
      mb.addSphere(x + ox, y + 1.0 + 1.35 * sc, z + oz, 0.95 * sc, 1.32 * sc, 0.95 * sc, 8, 12, c1, 0.18);
      mb.addTorus(x + ox, y + 1.0 + 1.25 * sc, z + oz, 0.96 * sc, 0.14 * sc, 14, 6, c3, 0.55);
      mb.addSphere(x + ox + 0.42 * sc, y + 1.0 + 1.75 * sc, z + oz + 0.55 * sc, 0.24 * sc, 0.24 * sc, 0.24 * sc, 5, 7, c2, 0.35);
      mb.addSphere(x + ox - 0.46 * sc, y + 1.0 + 1.05 * sc, z + oz + 0.62 * sc, 0.22 * sc, 0.22 * sc, 0.22 * sc, 5, 7, c2, 0.35);
    });
  }

  function addZoneGate(mb, x, y, z, pillarCol, archCol, glowCol) {
    // Grand Roblox PS99 Zone Portal Gate at the back of the arena
    mb.addCylinder(x - 6.2, y + 0.6, z, 1.4, 1.7, 1.2, 8, '#1E293B');
    mb.addCylinder(x + 6.2, y + 0.6, z, 1.4, 1.7, 1.2, 8, '#1E293B');
    mb.addCylinder(x - 6.2, y + 4.4, z, 0.92, 1.15, 6.8, 10, pillarCol);
    mb.addCylinder(x + 6.2, y + 4.4, z, 0.92, 1.15, 6.8, 10, pillarCol);
    mb.addBox(x, y + 8.1, z, 14.8, 1.5, 1.9, archCol);
    mb.addBox(x, y + 9.2, z, 12.2, 0.85, 1.5, glowCol, 0.65);
    mb.addOctahedron(x, y + 10.6, z, 1.0, 1.3, 1.0, '#FDE047', 0.9);
    mb.addSphere(x - 6.2, y + 8.6, z, 1.1, 1.1, 1.1, 6, 8, glowCol, 0.78);
    mb.addSphere(x + 6.2, y + 8.6, z, 1.1, 1.1, 1.1, 6, 8, glowCol, 0.78);
    // Shimmering portal barrier plane
    mb.addQuad([x - 5.2, y + 0.4, z], [x + 5.2, y + 0.4, z], [x + 5.2, y + 7.3, z], [x - 5.2, y + 7.3, z], glowCol, 0.42);
  }

  /* ==================== 5 DISTINCT SCULPTED 3D ZONE WORLDS ==================== */
  function buildZoneWorld(renderer, zone) {
    const mb = new MeshBuilder();
    const zid = zone.id;

    // Theme palettes per zone
    const themes = {
      1: {
        sea: '#0284C7', cliff: '#78716C', tileA: '#4ADE80', tileB: '#22C55E',
        curb: '#F8FAFC', path: '#FDE68A', ring: '#FACC15',
        gateP: '#2563EB', gateA: '#38BDF8', gateG: '#FDE047'
      },
      2: {
        sea: '#4C1D95', cliff: '#7C2D12', tileA: '#FBCFE8', tileB: '#F472B6',
        curb: '#FFF1F2', path: '#FDE047', ring: '#EC4899',
        gateP: '#BE123C', gateA: '#E11D48', gateG: '#FDA4AF'
      },
      3: {
        sea: '#0F172A', cliff: '#1E3A8A', tileA: '#38BDF8', tileB: '#0284C7',
        curb: '#E0F2FE', path: '#67E8F9', ring: '#22D3EE',
        gateP: '#1D4ED8', gateA: '#0EA5E9', gateG: '#67E8F9'
      },
      4: {
        sea: '#7F1D1D', cliff: '#1C1917', tileA: '#44403C', tileB: '#292524',
        curb: '#F97316', path: '#EA580C', ring: '#FACC15',
        gateP: '#7F1D1D', gateA: '#B91C1C', gateG: '#FB923C'
      },
      5: {
        sea: '#090720', cliff: '#1E1B4B', tileA: '#6D28D9', tileB: '#4C1D95',
        curb: '#E879F9', path: '#38BDF8', ring: '#00F5FF',
        gateP: '#581C87', gateA: '#9333EA', gateG: '#38BDF8'
      }
    };
    const th = themes[zid] || themes[1];

    // 1. Surrounding dramatic ocean / lava / nebula void
    mb.addCylinder(0, -6.5, 0, 260, 260, 1.0, 28, th.sea, zid >= 4 ? 0.35 : 0.08);

    // 2. Sculpted floating island plateau under the Roblox PS99 Arena
    mb.addCylinder(0, -4.6, 0, 38, 25, 8.2, 24, th.cliff);
    mb.addCylinder(0, -0.45, 0, 39.5, 39.0, 1.1, 24, th.tileB);

    // 3. Checkered Roblox-Style 3D Arena Floor (width 36 x depth 28, x in [-18,18], z in [-14,14])
    const cols = 9, rows = 7;
    const cellW = 4.0, cellD = 4.0;
    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const cx = (ix - (cols - 1) * 0.5) * cellW;
        const cz = (iz - (rows - 1) * 0.5) * cellD;
        const isA = (ix + iz) % 2 === 0;
        mb.addBox(cx, 0.05, cz, cellW - 0.06, 0.35, cellD - 0.06, isA ? th.tileA : th.tileB, zid === 5 && isA ? 0.14 : 0);
      }
    }

    // 4. Ornate Arena Borders + Glowing Corner Pillars
    mb.addBox(0, 0.45, -14.5, 37.6, 0.9, 1.1, th.curb, zid >= 3 ? 0.2 : 0);
    mb.addBox(0, 0.45, 14.5, 37.6, 0.9, 1.1, th.curb, zid >= 3 ? 0.2 : 0);
    mb.addBox(-18.5, 0.45, 0, 1.1, 0.9, 29.8, th.curb, zid >= 3 ? 0.2 : 0);
    mb.addBox(18.5, 0.45, 0, 1.1, 0.9, 29.8, th.curb, zid >= 3 ? 0.2 : 0);

    [[-18.5, -14.5], [18.5, -14.5], [-18.5, 14.5], [18.5, 14.5]].forEach(([px, pz]) => {
      mb.addCylinder(px, 1.4, pz, 0.85, 1.05, 2.4, 8, th.gateP);
      mb.addSphere(px, 2.95, pz, 0.72, 0.72, 0.72, 6, 8, th.gateG, 0.82);
    });

    // 5. Center Boss Chest Arena Pedestal Ring!
    mb.addTorus(0, 0.32, 0, 5.4, 0.24, 24, 6, th.ring, 0.55);
    mb.addCylinder(0, 0.2, 0, 5.1, 5.3, 0.16, 20, th.path, 0.18);

    // 6. Grand Zone Portal Gate at Back (z = -16.5) + Egg Hatching Stand at Left-Front (-22.5, 4)
    addZoneGate(mb, 0, 0.2, -16.2, th.gateP, th.gateA, th.gateG);
    addEggStand(mb, -23.0, 0.2, 3.5, zone.eggColors[0], zone.eggColors[1], zone.eggColors[2]);

    // Golden/Rainbow Fusion Machine Shrine at Right-Front (+23.0, 3.5)
    {
      const mx = 23.0, mz = 3.5;
      mb.addCylinder(mx, 0.6, mz, 2.8, 3.2, 0.9, 12, '#1E293B');
      mb.addCylinder(mx, 2.4, mz, 1.65, 1.9, 2.9, 12, '#FACC15', 0.28);
      mb.addTorus(mx, 2.6, mz, 2.25, 0.2, 16, 6, '#E879F9', 0.82);
      mb.addTorus(mx, 3.6, mz, 1.85, 0.16, 16, 6, '#00F5FF', 0.85);
      mb.addOctahedron(mx, 5.1, mz, 0.85, 1.2, 0.85, '#FDE047', 0.92);
    }

    // 7. Rich Biome Scenery Ring around the Arena!
    const decorSpots = [
      [-24, -12, 1.15], [-26, -3, 1.0], [-24, 12, 1.1],
      [24, -12, 1.2], [26, -3, 1.05], [24, 12, 1.15],
      [-14, -22, 1.25], [14, -22, 1.25], [-21, -19, 0.95], [21, -19, 0.95]
    ];
    decorSpots.forEach(([dx, dz, sc]) => {
      if (zid === 1) {
        addOakTree(mb, dx, 0.1, dz, sc);
      } else if (zid === 2) {
        addSakuraTree(mb, dx, 0.1, dz, sc);
      } else if (zid === 3) {
        addCrystalCluster(mb, dx, 0.1, dz, sc * 1.15, '#38BDF8', '#67E8F9');
      } else if (zid === 4) {
        addVolcanoSpire(mb, dx, 0.1, dz, sc);
      } else {
        addSpaceObelisk(mb, dx, 0.1, dz, sc);
      }
    });

    // 8. Distant Floating Islands in the Sky for true Roblox Simulator depth!
    [[-56, 18, -52, 11], [58, 22, -48, 12], [0, 28, -76, 14]].forEach(([fx, fy, fz, fr]) => {
      mb.addCylinder(fx, fy - 3.0, fz, fr * 0.9, fr * 0.2, 6.0, 10, th.cliff);
      mb.addCylinder(fx, fy + 0.4, fz, fr, fr * 0.95, 1.0, 12, th.tileA);
      if (zid === 1) addOakTree(mb, fx, fy + 0.8, fz, 1.3);
      else if (zid === 2) addSakuraTree(mb, fx, fy + 0.8, fz, 1.3);
      else if (zid === 3) addCrystalCluster(mb, fx, fy + 0.8, fz, 1.5, '#38BDF8', '#E0F2FE');
      else if (zid === 4) addVolcanoSpire(mb, fx, fy + 0.8, fz, 1.25);
      else addSpaceObelisk(mb, fx, fy + 0.8, fz, 1.35);
    });

    return mb.build(renderer);
  }

  /* ==================== 100x BETTER SCULPTED 3D BREAKABLES & LOOT ==================== */
  function buildBreakableMeshes(renderer) {
    // 1. Golden Coin Stack (thick beveled stacked coins + shining star emblem)
    const mbCoins = new MeshBuilder();
    const coinPos = [[-0.55, 0.25, 0.35], [0.58, 0.25, 0.3], [0.0, 0.25, -0.52], [-0.25, 0.72, 0.05], [0.32, 0.72, -0.05], [0.02, 1.18, 0.0]];
    coinPos.forEach(([cx, cy, cz]) => {
      mbCoins.addCylinder(cx, cy, cz, 0.62, 0.65, 0.24, 14, '#FACC15', 0.22);
      mbCoins.addTorus(cx, cy, cz, 0.62, 0.08, 14, 6, '#F59E0B', 0.28);
      mbCoins.addCylinder(cx, cy + 0.13, cz, 0.42, 0.42, 0.05, 12, '#FEF08A', 0.45);
    });
    mbCoins.addOctahedron(0, 1.95, 0, 0.34, 0.46, 0.34, '#FEF08A', 0.92);

    // 2. Faceted Diamond Crystal Cluster
    const mbDiams = new MeshBuilder();
    mbDiams.addCylinder(0, 0.18, 0, 1.05, 1.25, 0.36, 8, '#0E7490');
    mbDiams.addOctahedron(0, 1.35, 0, 0.78, 1.32, 0.78, '#22D3EE', 0.65);
    mbDiams.addOctahedron(-0.68, 0.88, 0.42, 0.46, 0.86, 0.46, '#67E8F9', 0.78);
    mbDiams.addOctahedron(0.72, 0.92, -0.32, 0.48, 0.92, 0.48, '#38BDF8', 0.72);
    mbDiams.addOctahedron(0.18, 0.78, 0.72, 0.36, 0.72, 0.36, '#E0F2FE', 0.88);

    // 3. Ornate Treasure Chest (curved lid, iron straps, golden lock & overflowing gold!)
    const mbChest = new MeshBuilder();
    mbChest.addBox(0, 0.72, 0, 2.15, 1.25, 1.52, '#92400E');
    mbChest.addBox(0, 0.72, 0, 2.26, 0.22, 1.62, '#F59E0B', 0.25);
    mbChest.addBox(-0.82, 0.75, 0, 0.24, 1.32, 1.60, '#FACC15', 0.25);
    mbChest.addBox(0.82, 0.75, 0, 0.24, 1.32, 1.60, '#FACC15', 0.25);
    // Curved chest dome lid
    mbChest.addSphere(0, 1.38, 0, 1.08, 0.62, 0.78, 7, 12, '#B45309');
    mbChest.addTorus(0, 1.42, 0, 0.92, 0.12, 14, 6, '#FACC15', 0.38);
    // Golden front lock clasp
    mbChest.addBox(0, 1.18, 0.82, 0.48, 0.56, 0.22, '#FDE047', 0.65);
    mbChest.addSphere(0, 1.16, 0.94, 0.12, 0.12, 0.12, 5, 6, '#1E1B4B');

    // 4. Heavy Armored Vault Safe (steel body, beveled frame, golden combination wheel)
    const mbSafe = new MeshBuilder();
    mbSafe.addBox(0, 1.18, 0, 2.2, 2.15, 2.0, '#334155');
    mbSafe.addBox(0, 1.18, 0.12, 1.85, 1.82, 1.92, '#475569');
    mbSafe.addBox(0, 2.30, 0, 2.32, 0.22, 2.12, '#64748B');
    // Corner bolts
    [[-0.95, 2.05], [0.95, 2.05], [-0.95, 0.35], [0.95, 0.35]].forEach(([bx, by]) => {
      mbSafe.addSphere(bx, by, 1.04, 0.14, 0.14, 0.14, 4, 6, '#CBD5E1');
    });
    // Combination Dial Wheel on front
    mbSafe.addCylinder(0, 1.18, 1.08, 0.58, 0.58, 0.16, 12, '#F59E0B', 0.35);
    mbSafe.addSphere(0, 1.18, 1.18, 0.22, 0.22, 0.22, 5, 7, '#FEF08A', 0.6);
    mbSafe.addBox(0, 1.18, 1.16, 0.92, 0.14, 0.1, '#FDE047', 0.4);
    mbSafe.addBox(0, 1.18, 1.16, 0.14, 0.92, 0.1, '#FDE047', 0.4);
    // Glowing green vault indicator
    mbSafe.addSphere(0.68, 1.88, 1.06, 0.14, 0.14, 0.14, 5, 6, '#4ADE80', 0.95);

    // 5. MASSIVE ROYAL BOSS CHEST (Crown + Neon Runes + Halo!)
    const mbBoss = new MeshBuilder();
    mbBoss.addCylinder(0, 0.22, 0, 3.6, 3.9, 0.44, 16, '#1E1B4B');
    mbBoss.addBox(0, 1.65, 0, 4.4, 2.55, 3.15, '#6B21A8');
    // Heavy 24k Gold Trim Straps
    mbBoss.addBox(0, 1.65, 0, 4.65, 0.42, 3.35, '#FACC15', 0.38);
    mbBoss.addBox(-1.65, 1.70, 0, 0.46, 2.68, 3.35, '#FACC15', 0.38);
    mbBoss.addBox(1.65, 1.70, 0, 0.46, 2.68, 3.35, '#FACC15', 0.38);
    // Sculpted Royal Purple Vaulted Lid
    mbBoss.addSphere(0, 2.95, 0, 2.25, 1.18, 1.62, 8, 14, '#9333EA', 0.22);
    // Giant Glowing Diamond Clasp
    mbBoss.addBox(0, 2.55, 1.68, 1.05, 1.15, 0.42, '#FDE047', 0.62);
    mbBoss.addOctahedron(0, 2.55, 1.98, 0.38, 0.48, 0.32, '#00F5FF', 0.95);
    // Sculpted Golden Royal Crown perched on top of the Boss Chest!
    mbBoss.addCylinder(0, 4.35, 0, 1.15, 0.92, 0.65, 12, '#FACC15', 0.55);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      mbBoss.addOctahedron(Math.cos(a) * 0.98, 4.95, Math.sin(a) * 0.98, 0.26, 0.48, 0.26, '#FEF08A', 0.85);
    }
    mbBoss.addOctahedron(0, 5.1, 0, 0.42, 0.58, 0.42, '#E879F9', 0.95);
    // Floating Neon Energy Halo around Boss Chest
    mbBoss.addTorus(0, 2.2, 0, 3.55, 0.14, 20, 6, '#E879F9', 0.9, 1);

    // 6. Spinning 3D Loot Orbs (Gold Coin & Cyan Diamond)
    const mbLootCoin = new MeshBuilder();
    mbLootCoin.addCylinder(0, 0, 0, 0.42, 0.42, 0.16, 10, '#FACC15', 0.65);
    mbLootCoin.addTorus(0, 0, 0, 0.42, 0.06, 10, 5, '#FEF08A', 0.8);

    const mbLootDiam = new MeshBuilder();
    mbLootDiam.addOctahedron(0, 0, 0, 0.36, 0.52, 0.36, '#22D3EE', 0.9);

    // 7. Ground Target Ring (highlights whichever 3D breakable the player tapped!)
    const mbTargetRing = new MeshBuilder();
    mbTargetRing.addTorus(0, 0.18, 0, 2.25, 0.14, 18, 6, '#FDE047', 0.95);

    return {
      coins: mbCoins.build(renderer),
      diamonds: mbDiams.build(renderer),
      chest: mbChest.build(renderer),
      safe: mbSafe.build(renderer),
      boss: mbBoss.build(renderer),
      lootCoin: mbLootCoin.build(renderer),
      lootDiam: mbLootDiam.build(renderer),
      targetRing: mbTargetRing.build(renderer)
    };
  }

  /* ==================== 100x BETTER SCULPTED 3D PS99 PET MODELS ==================== */
  function buildPetRig(renderer, def, variant) {
    const isGold = variant === 1;
    const isRain = variant === 2;
    const cMain = isGold ? '#FACC15' : def.color;
    const cAcc = isGold ? '#FEF08A' : def.acc;
    const cBelly = isGold ? '#FDE68A' : '#FFF7ED';
    const neonFlag = isRain ? 1 : 0; // Rainbow pets glow with full GPU rainbow wave!
    const emBase = isGold ? 0.32 : 0.08;
    const body = new MeshBuilder();
    let wingL = null, wingR = null;

    // 1. Chunky Rounded Sculpted Roblox PS99 Core (Beveled Cube-Sphere Hybrid — looks WAY richer than flat box!)
    body.addBox(0, 0.92, 0, 1.32, 1.18, 1.32, cMain, emBase, neonFlag);
    body.addSphere(0, 0.92, 0, 0.82, 0.74, 0.82, 7, 11, cMain, emBase, neonFlag);
    // Cute soft belly & cheeks
    body.addSphere(0, 0.72, 0.44, 0.56, 0.46, 0.42, 6, 9, cBelly, emBase * 0.5, isRain ? 1 : 0);
    body.addSphere(-0.46, 0.78, 0.62, 0.22, 0.16, 0.18, 5, 7, '#FDA4AF', 0.15);
    body.addSphere(0.46, 0.78, 0.62, 0.22, 0.16, 0.18, 5, 7, '#FDA4AF', 0.15);

    // 2. Super Expressive Layered Glossy Eyes + Specular Catchlights
    [-0.34, 0.34].forEach(ex => {
      body.addSphere(ex, 1.05, 0.67, 0.18, 0.21, 0.12, 6, 8, '#0F172A');
      body.addSphere(ex - 0.05, 1.12, 0.76, 0.068, 0.068, 0.05, 4, 6, '#FFFFFF', 0.95);
      body.addSphere(ex + 0.06, 0.98, 0.76, 0.038, 0.038, 0.04, 4, 5, '#E0F2FE', 0.9);
    });
    // Cute sculpted snout / nose
    body.addSphere(0, 0.84, 0.76, 0.22, 0.15, 0.16, 5, 7, cBelly, emBase * 0.4);
    body.addSphere(0, 0.90, 0.89, 0.095, 0.075, 0.08, 5, 6, '#1E1B4B');

    // 3. Four Cute Stubby Sculpted Feet
    [[-0.44, 0.44], [0.44, 0.44], [-0.44, -0.44], [0.44, -0.44]].forEach(([fx, fz]) => {
      body.addCapsule(fx, 0.44, fz, fx, 0.14, fz, 0.21, 0.19, 7, cAcc, emBase, neonFlag);
    });

    // 4. Species-Specific Sculpted 3D Anatomy!
    const b = def.body;
    if (b === 'cat') {
      // Pointy sculpted cat ears + inner pink + whiskers + curled tail
      body.addCylinder(-0.48, 1.66, 0.08, 0.04, 0.28, 0.52, 6, cMain, emBase, neonFlag);
      body.addCylinder(0.48, 1.66, 0.08, 0.04, 0.28, 0.52, 6, cMain, emBase, neonFlag);
      body.addCylinder(-0.48, 1.62, 0.16, 0.02, 0.16, 0.34, 5, '#F472B6', 0.2);
      body.addCylinder(0.48, 1.62, 0.16, 0.02, 0.16, 0.34, 5, '#F472B6', 0.2);
      body.addCapsule(0, 0.65, -0.68, 0, 1.38, -1.18, 0.14, 0.11, 7, cAcc, emBase, neonFlag);
    } else if (b === 'dog') {
      // Floppy sculpted puppy ears + wagging tail
      body.addCapsule(-0.74, 1.32, 0.12, -0.88, 0.72, 0.24, 0.20, 0.24, 7, cAcc, emBase, neonFlag);
      body.addCapsule(0.74, 1.32, 0.12, 0.88, 0.72, 0.24, 0.20, 0.24, 7, cAcc, emBase, neonFlag);
      body.addCapsule(0, 0.78, -0.68, 0, 1.25, -1.06, 0.16, 0.12, 7, cAcc, emBase, neonFlag);
    } else if (b === 'bunny') {
      // Tall expressive bunny ears + fluffy cotton puff tail
      body.addCapsule(-0.36, 1.56, 0.05, -0.44, 2.38, -0.05, 0.18, 0.15, 7, cMain, emBase, neonFlag);
      body.addCapsule(0.36, 1.56, 0.05, 0.44, 2.38, -0.05, 0.18, 0.15, 7, cMain, emBase, neonFlag);
      body.addCapsule(-0.36, 1.62, 0.15, -0.43, 2.26, 0.06, 0.09, 0.07, 6, cAcc, 0.25);
      body.addCapsule(0.36, 1.62, 0.15, 0.43, 2.26, 0.06, 0.09, 0.07, 6, cAcc, 0.25);
      body.addSphere(0, 0.65, -0.82, 0.28, 0.28, 0.28, 6, 8, '#FFFFFF', 0.25);
    } else if (b === 'fox') {
      // Large fox ears + magnificent multi-tail Kitsune fan!
      body.addCylinder(-0.52, 1.72, 0.06, 0.04, 0.30, 0.62, 6, cMain, emBase, neonFlag);
      body.addCylinder(0.52, 1.72, 0.06, 0.04, 0.30, 0.62, 6, cMain, emBase, neonFlag);
      const tailAngles = def.isHuge ? [-0.65, -0.32, 0, 0.32, 0.65] : [-0.35, 0, 0.35];
      tailAngles.forEach(ang => {
        const tx = Math.sin(ang) * 0.95;
        const tz = -0.72 - Math.cos(ang) * 0.72;
        body.addCapsule(0, 0.72, -0.66, tx, 1.38, tz, 0.18, 0.22, 7, cMain, emBase, neonFlag);
        body.addSphere(tx, 1.44, tz - 0.1, 0.22, 0.22, 0.22, 5, 7, cAcc, 0.65, 1);
      });
    } else if (b === 'mushroom') {
      // Big spotted fantasy mushroom cap on top!
      body.addSphere(0, 1.62, 0, 1.25, 0.68, 1.25, 7, 12, cMain, emBase, neonFlag);
      [[0.65, 1.98, 0.5], [-0.68, 1.95, 0.42], [0.05, 2.22, -0.35], [-0.4, 1.96, -0.65], [0.55, 1.9, -0.5]].forEach(([sx, sy, sz]) => {
        body.addSphere(sx, sy, sz, 0.22, 0.16, 0.22, 5, 7, '#FFF1F2', 0.45);
      });
    } else if (b === 'panda') {
      // Round panda ears + iconic dark eye patches
      body.addSphere(-0.56, 1.62, 0.05, 0.28, 0.28, 0.24, 6, 8, cAcc, emBase, neonFlag);
      body.addSphere(0.56, 1.62, 0.05, 0.28, 0.28, 0.24, 6, 8, cAcc, emBase, neonFlag);
      body.addSphere(-0.34, 1.04, 0.62, 0.25, 0.28, 0.12, 6, 8, cAcc);
      body.addSphere(0.34, 1.04, 0.62, 0.25, 0.28, 0.12, 6, 8, cAcc);
    } else if (b === 'stag') {
      // Branching golden glowing antlers!
      [-1, 1].forEach(side => {
        body.addCapsule(side * 0.35, 1.56, 0.05, side * 0.72, 2.25, -0.1, 0.10, 0.07, 6, cAcc, 0.55, 1);
        body.addCapsule(side * 0.58, 1.92, -0.02, side * 1.05, 2.18, 0.18, 0.08, 0.05, 5, cAcc, 0.55, 1);
        body.addCapsule(side * 0.68, 2.15, -0.08, side * 0.88, 2.62, -0.22, 0.07, 0.04, 5, '#FEF08A', 0.75, 1);
      });
    } else if (b === 'jellyfish') {
      // Luminous crystal dome bell + 6 glowing tendrils
      body.addSphere(0, 1.48, 0, 1.05, 0.65, 1.05, 7, 11, cAcc, 0.62, 1);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        body.addCapsule(Math.cos(a) * 0.52, 0.42, Math.sin(a) * 0.52, Math.cos(a) * 0.62, -0.15, Math.sin(a) * 0.62, 0.09, 0.05, 5, cAcc, 0.75, 1);
      }
    } else if (b === 'crab') {
      // Twin sculpted pincer claws + stalk eyes
      [-1, 1].forEach(side => {
        body.addCapsule(side * 0.72, 0.92, 0.38, side * 1.25, 1.28, 0.72, 0.14, 0.16, 6, cMain, emBase, neonFlag);
        body.addSphere(side * 1.32, 1.38, 0.85, 0.32, 0.28, 0.34, 6, 8, cAcc, 0.35, 1);
        body.addCapsule(side * 0.34, 1.54, 0.34, side * 0.38, 1.88, 0.38, 0.07, 0.07, 5, cMain);
        body.addSphere(side * 0.38, 1.92, 0.38, 0.14, 0.14, 0.14, 5, 7, '#0F172A');
      });
    } else if (b === 'axolotl') {
      // 6 feathery glowing axolotl gill fronds + fin tail
      [-1, 1].forEach(side => {
        [1.36, 1.08, 0.82].forEach((gy, gi) => {
          body.addCapsule(side * 0.74, gy, 0.14, side * (1.28 + gi * 0.05), gy + 0.14, 0.04, 0.11, 0.08, 6, cAcc, 0.68, 1);
        });
      });
      body.addCapsule(0, 0.68, -0.72, 0, 0.82, -1.45, 0.20, 0.08, 6, cAcc, 0.45, 1);
    } else if (b === 'narwhal' || b === 'unicorn') {
      // Tall spiral glowing horn + mane/fin
      body.addCapsule(0, 1.52, 0.48, 0, 2.38, 0.98, 0.16, 0.02, 7, '#FEF08A', 0.85, 1);
      if (b === 'narwhal') {
        body.addBox(0, 0.65, -1.15, 0.98, 0.16, 0.56, cAcc, 0.35, neonFlag);
      } else {
        body.addSphere(0, 1.64, 0.0, 0.34, 0.34, 0.58, 6, 8, cAcc, 0.55, 1);
        body.addCapsule(0, 0.85, -0.72, 0, 1.25, -1.25, 0.22, 0.14, 6, cAcc, 0.55, 1);
      }
    } else if (b === 'shark') {
      // Iconic dorsal fin + side pectoral fins + shark tail!
      body.addTri([0, 1.52, 0.24], [0, 1.52, -0.45], [0, 2.38, -0.35], cMain, emBase, neonFlag);
      body.addTri([0, 1.52, -0.45], [0, 1.52, 0.24], [0, 2.38, -0.35], cMain, emBase, neonFlag);
      body.addCapsule(0, 1.52, 0.02, 0, 2.25, -0.30, 0.16, 0.05, 6, cMain, emBase, neonFlag);
      body.addCapsule(0, 0.85, -0.72, 0, 1.28, -1.42, 0.22, 0.08, 6, cAcc, 0.4, 1);
    } else if (b === 'spider') {
      // 8 dramatic spider legs + extra glowing red eyes!
      [-1, 1].forEach(side => {
        [-0.45, -0.15, 0.15, 0.45].forEach(lz => {
          body.addCapsule(side * 0.72, 0.85, lz, side * 1.38, 1.15, lz * 1.4, 0.09, 0.07, 5, '#1E1B4B');
          body.addCapsule(side * 1.38, 1.15, lz * 1.4, side * 1.58, 0.14, lz * 1.7, 0.07, 0.05, 5, cAcc, 0.45, 1);
        });
      });
      body.addSphere(-0.18, 1.28, 0.70, 0.09, 0.09, 0.08, 4, 6, '#FACC15', 0.92);
      body.addSphere(0.18, 1.28, 0.70, 0.09, 0.09, 0.08, 4, 6, '#FACC15', 0.92);
    } else if (b === 'golem') {
      // Massive floating armored magma shoulders + glowing core crystal!
      body.addOctahedron(0, 0.95, 0.78, 0.28, 0.36, 0.18, '#FACC15', 0.95, 1);
      body.addBox(-1.05, 1.15, 0.0, 0.56, 0.72, 0.68, cAcc, 0.45, 1);
      body.addBox(1.05, 1.15, 0.0, 0.56, 0.72, 0.68, cAcc, 0.45, 1);
      body.addOctahedron(0, 1.88, -0.1, 0.45, 0.55, 0.45, '#F97316', 0.82, 1);
    } else if (b === 'starfish') {
      // 5-Pointed Celestial Star Crown Halo!
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
        body.addCapsule(0, 0.95, -0.2, Math.cos(a) * 1.35, 0.95 + Math.sin(a) * 1.35, -0.25, 0.24, 0.06, 6, cMain, 0.48, 1);
      }
      body.addTorus(0, 1.98, 0, 0.62, 0.10, 14, 6, cAcc, 0.9, 1);
    } else if (b === 'dragon' || b === 'bird' || b === 'butterfly') {
      // Horns / Crest + Articulated Flapping 3D Wings!
      if (b === 'dragon') {
        body.addCapsule(-0.36, 1.56, -0.05, -0.62, 2.28, -0.45, 0.14, 0.04, 6, cAcc, 0.65, 1);
        body.addCapsule(0.36, 1.56, -0.05, 0.62, 2.28, -0.45, 0.14, 0.04, 6, cAcc, 0.65, 1);
        body.addCapsule(0, 0.68, -0.72, 0, 0.85, -1.62, 0.22, 0.07, 7, cMain, emBase, neonFlag);
        body.addOctahedron(0, 0.88, -1.72, 0.24, 0.18, 0.34, cAcc, 0.85, 1);
      } else if (b === 'bird') {
        body.addOctahedron(0, 0.88, 0.92, 0.18, 0.15, 0.28, '#FACC15', 0.55);
        body.addCapsule(0, 1.56, 0.1, 0, 2.15, -0.35, 0.18, 0.05, 6, cAcc, 0.78, 1);
      } else {
        body.addCapsule(-0.22, 1.56, 0.24, -0.42, 2.18, 0.46, 0.05, 0.04, 5, cAcc, 0.8, 1);
        body.addCapsule(0.22, 1.56, 0.24, 0.42, 2.18, 0.46, 0.05, 0.04, 5, cAcc, 0.8, 1);
      }

      // Separate Left & Right Flapping Wings!
      const mbWL = new MeshBuilder();
      const mbWR = new MeshBuilder();
      const wCol = isGold ? '#FEF08A' : cAcc;
      mbWL.addDoubleQuad([0, 0, 0.28], [-1.35, 0.52, 0.38], [-1.52, -0.18, -0.58], [0, -0.12, -0.42], wCol, 0.58, 1);
      mbWL.addCapsule(0, 0, 0.28, -1.35, 0.52, 0.38, 0.09, 0.06, 5, cMain, emBase, neonFlag);
      mbWR.addDoubleQuad([0, 0, 0.28], [1.35, 0.52, 0.38], [1.52, -0.18, -0.58], [0, -0.12, -0.42], wCol, 0.58, 1);
      mbWR.addCapsule(0, 0, 0.28, 1.35, 0.52, 0.38, 0.09, 0.06, 5, cMain, emBase, neonFlag);
      wingL = mbWL.build(renderer);
      wingR = mbWR.build(renderer);
    }

    // 5. HUGE / TITANIC Crown & Orbiting Energy Ring!
    if (def.isHuge) {
      body.addCylinder(0, 1.88, 0, 0.52, 0.42, 0.32, 10, '#FACC15', 0.75);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        body.addOctahedron(Math.cos(a) * 0.44, 2.18, Math.sin(a) * 0.44, 0.13, 0.22, 0.13, '#FEF08A', 0.92);
      }
      body.addTorus(0, 0.85, 0, 1.28, 0.09, 18, 6, '#FDE047', 0.9, 1);
    }

    return {
      body: body.build(renderer),
      wingL,
      wingR,
      scale: def.isHuge ? 1.48 : 0.88,
      neonMode: isRain ? 2 : isGold ? 1 : (def.isHuge ? 1 : 0),
      neonColor: isGold ? '#FACC15' : def.acc
    };
  }

  return { buildZoneWorld, buildBreakableMeshes, buildPetRig };
})();
