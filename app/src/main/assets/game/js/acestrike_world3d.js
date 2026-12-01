/* AceStrike 3D — 7 Tactical Arenas, Extended 3D Gloved Arms, Articulated 7 Knives, 23 Weapons & 4 CS2 Grenades */
window.AceStrikeWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;
  const Data = window.AceStrikeData;

  /* ==================== 7 DISTINCT 3D TACTICAL MAPS ==================== */
  function buildMap(renderer, mapId) {
    const map = Data.getMapById(mapId);
    const mb = new MeshBuilder();
    const colliders = [];
    const S = map.size;

    const addSolidBox = (cx, cy, cz, sx, sy, sz, color, emissive, neon, colType) => {
      mb.addBox(cx, cy, cz, sx, sy, sz, color, emissive || 0, neon || 0);
      colliders.push({
        minX: cx - sx * 0.5, maxX: cx + sx * 0.5,
        minY: cy - sy * 0.5, maxY: cy + sy * 0.5,
        minZ: cz - sz * 0.5, maxZ: cz + sz * 0.5,
        type: colType || 'wall'
      });
    };

    const addCrate = (cx, yBot, cz, size, colOverride) => {
      const s = size || 2.4;
      addSolidBox(cx, yBot + s * 0.5, cz, s, s, s, colOverride || map.crateColor, 0, 0, 'crate');
      mb.addBox(cx, yBot + s - 0.12, cz, s + 0.08, 0.22, s + 0.08, map.wallTrim);
      mb.addBox(cx, yBot + 0.12, cz, s + 0.08, 0.22, s + 0.08, map.wallTrim);
    };

    const addContainer = (cx, cz, sx, sz, col, yBase) => {
      const yb = yBase || 0;
      const h = 3.6;
      addSolidBox(cx, yb + h * 0.5, cz, sx, h, sz, col || map.containerColor, 0, 0, 'container');
      mb.addBox(cx, yb + h + 0.14, cz, sx + 0.12, 0.24, sz + 0.12, map.accentColor, (mapId === 'cyber_arena' || mapId === 'volcano_fort') ? 0.9 : 0.28);
    };

    // Checkerboard floor
    const tile = 7.6;
    const count = Math.ceil((S * 2) / tile);
    for (let ix = 0; ix < count; ix++) {
      for (let iz = 0; iz < count; iz++) {
        const x0 = -S + ix * tile;
        const z0 = -S + iz * tile;
        const col = (ix + iz) % 2 === 0 ? map.groundA : map.groundB;
        mb.addQuad([x0, 0, z0 + tile], [x0 + tile, 0, z0 + tile], [x0 + tile, 0, z0], [x0, 0, z0], col);
      }
    }

    // Perimeter Arena Walls
    const wh = mapId === 'sky_office' ? 3.2 : 8.5;
    addSolidBox(0, wh * 0.5, -S - 1, S * 2 + 4, wh, 2, map.wallMain);
    addSolidBox(0, wh * 0.5, S + 1, S * 2 + 4, wh, 2, map.wallMain);
    addSolidBox(-S - 1, wh * 0.5, 0, 2, wh, S * 2 + 4, map.wallMain);
    addSolidBox(S + 1, wh * 0.5, 0, 2, wh, S * 2 + 4, map.wallMain);
    mb.addBox(0, wh + 0.35, -S - 1, S * 2 + 4, 0.7, 2.3, map.wallTrim);
    mb.addBox(0, wh + 0.35, S + 1, S * 2 + 4, 0.7, 2.3, map.wallTrim);
    mb.addBox(-S - 1, wh + 0.35, 0, 2.3, 0.7, S * 2 + 4, map.wallTrim);
    mb.addBox(S + 1, wh + 0.35, 0, 2.3, 0.7, S * 2 + 4, map.wallTrim);

    // Team Spawn Cover Shields
    addSolidBox(0, 1.8, -S + 11, 12, 3.6, 2.0, map.wallTrim);
    addSolidBox(0, 1.8, S - 11, 12, 3.6, 2.0, map.wallTrim);
    mb.addBox(0, 3.7, -S + 11, 11.5, 0.32, 2.2, '#38BDF8', 0.9);
    mb.addBox(0, 3.7, S - 11, 11.5, 0.32, 2.2, '#EF4444', 0.9);

    // Distant Skyline / Landmark Backdrop
    const towers = [
      [-S - 12, 16, -26, 12, 32, 12],
      [S + 12, 14, -18, 12, 28, 14],
      [-20, 13, -S - 12, 16, 26, 10],
      [22, 18, -S - 14, 14, 36, 12],
      [20, 13, S + 12, 15, 26, 10],
      [-24, 16, S + 14, 14, 32, 12]
    ];
    towers.forEach((t, idx) => {
      const tCol = mapId === 'sky_office' ? (idx % 2 === 0 ? '#1E293B' : '#334155') : map.wallTrim;
      mb.addBox(t[0], t[1], t[2], t[3], t[4], t[5], tCol);
      mb.addBox(t[0], t[1] + t[4] * 0.34, t[2], t[3] + 0.5, 1.3, t[5] + 0.5, map.accentColor,
        (mapId === 'cyber_arena' || mapId === 'sky_office' || mapId === 'volcano_fort') ? 0.92 : 0.3);
      if (mapId === 'sky_office') {
        mb.addBox(t[0], t[1] - t[4] * 0.05, t[2], t[3] + 0.4, 0.9, t[5] + 0.4, '#38BDF8', 0.85);
      }
    });

    // === MAP-SPECIFIC SIGNATURE ARCHITECTURES ===
    if (mapId === 'arctic_bunker') {
      // Central Ice Radar Dome + Twin Armored Shelters + Snow Drifts
      addSolidBox(0, 2.2, 0, 7.2, 4.4, 7.2, '#94A3B8');
      mb.addSphere(0, 4.6, 0, 4.1, 2.8, 4.1, 8, 12, '#E2E8F0');
      mb.addCylinder(0, 7.6, 0, 0.45, 0.55, 2.8, 8, '#334155');
      mb.addTorus(0, 8.7, 0, 1.8, 0.25, 16, 6, '#38BDF8', 0.95);
      // Side armored bunkers
      addSolidBox(-18, 2.8, -10, 8, 5.6, 12, '#CBD5E1');
      addSolidBox(18, 2.8, 10, 8, 5.6, 12, '#CBD5E1');
      mb.addBox(-18, 5.7, -10, 8.3, 0.4, 12.3, '#0EA5E9', 0.85);
      mb.addBox(18, 5.7, 10, 8.3, 0.4, 12.3, '#0EA5E9', 0.85);
      addSolidBox(-16, 2.3, 18, 12, 4.6, 3.0, '#64748B');
      addSolidBox(16, 2.3, -18, 12, 4.6, 3.0, '#64748B');
      // Ice crystal cover clusters
      [[-30, 0], [30, 0], [-10, -24], [10, 24], [-28, -22], [28, 22]].forEach(p => {
        addCrate(p[0], 0, p[1], 2.6, '#7DD3FC');
        mb.addCone(p[0], 3.8, p[1], 1.1, 2.4, 6, '#BAE6FD', 0.55);
      });
    } else if (mapId === 'sky_office') {
      // Giant Rooftop Helipad in Center!
      mb.addCylinder(0, 0.06, 0, 10.5, 10.8, 0.12, 24, '#1E293B');
      mb.addTorus(0, 0.14, 0, 9.6, 0.24, 28, 6, '#FACC15', 0.95);
      mb.addBox(-2.2, 0.14, 0, 1.1, 0.12, 6.4, '#FACC15', 0.95);
      mb.addBox(2.2, 0.14, 0, 1.1, 0.12, 6.4, '#FACC15', 0.95);
      mb.addBox(0, 0.14, 0, 4.8, 0.12, 1.1, '#FACC15', 0.95);
      // Sleek Office Glass & Steel Partitions + HVAC Roof Units
      addSolidBox(-15, 2.6, -12, 2.2, 5.2, 14, '#38BDF8', 0.25);
      addSolidBox(15, 2.6, 12, 2.2, 5.2, 14, '#38BDF8', 0.25);
      addSolidBox(-15, 2.6, 15, 12, 5.2, 2.2, '#CBD5E1');
      addSolidBox(15, 2.6, -15, 12, 5.2, 2.2, '#CBD5E1');
      addContainer(-28, 0, 5.5, 11, '#0F172A');
      addContainer(28, 0, 5.5, 11, '#0F172A');
      [[-8, -22], [8, 22], [8, -10], [-8, 10], [-25, -24], [25, 24]].forEach(p => {
        addCrate(p[0], 0, p[1], 2.5, '#64748B');
      });
    } else if (mapId === 'jungle_temple') {
      // Stepped Ancient Mayan Stone Pyramid in Center!
      addSolidBox(0, 1.2, 0, 11.5, 2.4, 11.5, '#78716C');
      addSolidBox(0, 3.2, 0, 7.6, 2.0, 7.6, '#57534E');
      mb.addBox(0, 4.9, 0, 4.4, 1.6, 4.4, '#44403C');
      mb.addOctahedron(0, 6.8, 0, 1.3, 1.8, 1.3, '#FACC15', 0.95);
      // Ancient Stone Pillars with Burning Golden Braziers!
      [[-14, -14], [14, -14], [-14, 14], [14, 14], [-26, 0], [26, 0]].forEach(p => {
        addSolidBox(p[0], 3.4, p[1], 3.0, 6.8, 3.0, '#78716C');
        mb.addBox(p[0], 7.0, p[1], 3.4, 0.5, 3.4, '#15803D');
        mb.addOctahedron(p[0], 8.0, p[1], 0.9, 1.2, 0.9, '#F97316', 1.0);
      });
      // Mossy Ruin Walls & Timber Crates
      addSolidBox(-22, 2.2, -22, 12, 4.4, 2.6, '#57534E');
      addSolidBox(22, 2.2, 22, 12, 4.4, 2.6, '#57534E');
      addSolidBox(-8, 1.8, -24, 9, 3.6, 2.2, '#78716C');
      addSolidBox(8, 1.8, 24, 9, 3.6, 2.2, '#78716C');
      [[-6, -12], [6, 12], [-28, 16], [28, -16]].forEach(p => addCrate(p[0], 0, p[1], 2.5, '#854D0E'));
    } else if (mapId === 'volcano_fort') {
      // Glowing Lava Channels & Obsidian Fortress Pillars!
      mb.addBox(-11, 0.05, 0, 2.6, 0.06, S * 1.85, '#F97316', 1.0);
      mb.addBox(11, 0.05, 0, 2.6, 0.06, S * 1.85, '#F97316', 1.0);
      mb.addBox(0, 0.05, 0, S * 1.85, 0.06, 2.6, '#EA580C', 1.0);
      // Steel Cross-Bridges over Lava
      [-24, 0, 24].forEach(z => {
        mb.addBox(-11, 0.14, z, 4.8, 0.14, 5.2, '#3F3F46');
        mb.addBox(11, 0.14, z, 4.8, 0.14, 5.2, '#3F3F46');
      });
      // Central Magma Core Spire
      addSolidBox(0, 2.8, 0, 5.6, 5.6, 5.6, '#27272A');
      mb.addBox(0, 2.8, 0, 6.0, 0.6, 6.0, '#F97316', 1.0);
      mb.addOctahedron(0, 7.2, 0, 1.8, 2.4, 1.8, '#EF4444', 1.0);
      // Basalt Bunkers & Armored Containers
      addContainer(-25, -14, 4.8, 10.5, '#450A0A');
      addContainer(25, 14, 4.8, 10.5, '#450A0A');
      addContainer(25, -14, 4.8, 10.5, '#27272A');
      addContainer(-25, 14, 4.8, 10.5, '#27272A');
      addSolidBox(-18, 2.5, 0, 3.2, 5.0, 12, '#3F3F46');
      addSolidBox(18, 2.5, 0, 3.2, 5.0, 12, '#3F3F46');
      [[-6, -18], [6, 18], [6, -18], [-6, 18]].forEach(p => addCrate(p[0], 0, p[1], 2.5, '#991B1B'));
    } else if (mapId === 'cargo_port') {
      // Stacked Colorful Shipping Containers + Port Cranes
      addContainer(-3.5, -2.5, 4.2, 9.6, '#0284C7', 0);
      addContainer(3.5, 2.5, 4.2, 9.6, '#EA580C', 0);
      addContainer(-3.5, -2.5, 4.0, 9.2, '#1E40AF', 3.6);
      addContainer(-20, -14, 4.4, 11, '#DC2626', 0);
      addContainer(20, 14, 4.4, 11, '#0D9488', 0);
      addContainer(20, -14, 4.4, 11, '#D97706', 0);
      addContainer(-20, 14, 4.4, 11, '#0284C7', 0);
      addContainer(-32, 0, 4.4, 12, '#334155', 0);
      addContainer(32, 0, 4.4, 12, '#334155', 0);
      // Overhead Harbor Crane Arch
      mb.addBox(-30, 8.5, 0, 1.4, 17, 1.4, '#F59E0B');
      mb.addBox(30, 8.5, 0, 1.4, 17, 1.4, '#F59E0B');
      mb.addBox(0, 16.5, 0, 62, 1.6, 2.2, '#F59E0B');
      [[-11, -24], [11, 24], [11, -24], [-11, 24]].forEach(p => addCrate(p[0], 0, p[1], 2.5));
    } else {
      // Classic Dust Citadel & Cyber Arena tactical layout
      addCrate(-3.2, 0, -1.6, 2.5);
      addCrate(-0.5, 0, -2.0, 2.5);
      addCrate(-1.8, 2.5, -1.8, 2.3);
      addCrate(3.4, 0, 1.6, 2.5);
      addCrate(0.8, 0, 2.1, 2.5);
      addCrate(2.1, 2.5, 1.8, 2.3);

      addSolidBox(-15, 3.2, 0, 2.6, 6.4, 14, map.wallMain);
      addSolidBox(15, 3.2, 0, 2.6, 6.4, 14, map.wallMain);
      mb.addBox(-15, 6.0, -11.5, 3.0, 1.5, 9.0, map.wallTrim);
      mb.addBox(15, 6.0, 11.5, 3.0, 1.5, 9.0, map.wallTrim);

      addContainer(-27, -14, 4.2, 9.5, map.containerColor);
      addContainer(27, 14, 4.2, 9.5, map.containerColor);
      addContainer(27, -14, 4.2, 9.5, mapId === 'dust_citadel' ? '#9A3412' : '#DC2626');
      addContainer(-27, 14, 4.2, 9.5, mapId === 'dust_citadel' ? '#9A3412' : '#DC2626');

      addSolidBox(-12, 2.6, -22, 16, 5.2, 2.4, map.wallMain);
      addSolidBox(12, 2.6, 22, 16, 5.2, 2.4, map.wallMain);
      addSolidBox(14, 2.6, -24, 12, 5.2, 2.4, map.wallMain);
      addSolidBox(-14, 2.6, 24, 12, 5.2, 2.4, map.wallMain);

      addCrate(-22, 0, 0, 2.4);
      addCrate(22, 0, 0, 2.4);
      addCrate(-8, 0, -14, 2.2);
      addCrate(8, 0, 14, 2.2);
      addCrate(8, 0, -12, 2.2);
      addCrate(-8, 0, 12, 2.2);

      if (mapId === 'cyber_arena') {
        mb.addBox(0, 0.04, 0, 0.6, 0.06, S * 1.9, '#22D3EE', 0.95);
        mb.addBox(0, 0.04, 0, S * 1.9, 0.06, 0.6, '#D946EF', 0.95);
        mb.addTorus(0, 6.2, 0, 4.2, 0.25, 24, 6, '#22D3EE', 1.0);
      }
    }

    const spZ = S - 6;
    const blueSpawns = [
      { x: 0, z: -spZ }, { x: -12, z: -spZ + 1 }, { x: 12, z: -spZ + 1 }, { x: -24, z: -spZ + 4 }, { x: 24, z: -spZ + 4 }
    ];
    const redSpawns = [
      { x: 0, z: spZ }, { x: -12, z: spZ - 1 }, { x: 12, z: spZ - 1 }, { x: -24, z: spZ - 4 }, { x: 24, z: spZ - 4 }
    ];
    const waypoints = [
      { x: 0, z: -26 }, { x: -18, z: -20 }, { x: 18, z: -20 },
      { x: -32, z: 0 }, { x: -9, z: -9 }, { x: 9, z: 9 }, { x: 32, z: 0 },
      { x: -18, z: 20 }, { x: 18, z: 20 }, { x: 0, z: 26 },
      { x: -22, z: -8 }, { x: 22, z: 8 }, { x: 0, z: -14 }, { x: 0, z: 14 }
    ];

    return { mesh: mb.build(renderer), colliders, size: S, blueSpawns, redSpawns, waypoints, map };
  }

  /* ==================== 3D LOBBY STAGE ==================== */
  function buildLobbyStage(renderer) {
    const mb = new MeshBuilder();
    for (let ix = -4; ix <= 4; ix++) {
      for (let iz = -5; iz <= 3; iz++) {
        const col = (ix + iz) % 2 === 0 ? '#C9AD82' : '#B6996E';
        mb.addQuad([ix * 4, 0, (iz + 1) * 4], [(ix + 1) * 4, 0, (iz + 1) * 4], [(ix + 1) * 4, 0, iz * 4], [ix * 4, 0, iz * 4], col);
      }
    }
    mb.addCylinder(0, 0.04, 0, 1.5, 1.65, 0.08, 20, '#0F172A');
    mb.addTorus(0, 0.09, 0, 1.55, 0.06, 24, 8, '#38BDF8', 0.95);

    mb.addBox(-9.5, 4.5, -8.5, 7, 9, 5, '#D2BD9B');
    mb.addBox(-9.5, 9.2, -8.5, 7.3, 0.7, 5.3, '#A78A65');
    mb.addBox(9.5, 5.5, -9.5, 8, 11, 5, '#CBB492');
    mb.addBox(0, 3.8, -14.5, 22, 7.6, 2.5, '#C6AE8C');
    mb.addBox(-4.5, 7.5, -15.5, 5, 15, 4, '#B9A07D');
    mb.addBox(5.5, 8.5, -16.5, 5.5, 17, 4.5, '#AE9572');
    mb.addBox(5.4, 1.5, -3.5, 3.6, 3.0, 5.5, '#1D4ED8');
    mb.addBox(5.4, 3.05, -3.5, 3.7, 0.2, 5.6, '#38BDF8', 0.5);
    mb.addBox(-4.8, 0.9, -3.2, 1.8, 1.8, 1.8, '#B98A4E');
    mb.addBox(-3.0, 0.7, -4.4, 1.4, 1.4, 1.4, '#A4753E');
    mb.addBox(-4.6, 2.4, -3.4, 1.2, 1.2, 1.2, '#C6975C');

    return mb.build(renderer);
  }

  /* ==================== 3D ARTICULATED SOLDIER RIG ==================== */
  function buildSoldierRig(renderer, charSkinOrTeam, weaponId, weaponSkinId) {
    let suit, armor, accent, visor, headType, neonVisor;
    if (charSkinOrTeam === 'blue_bot') {
      suit = '#172554'; armor = '#1E3A8A'; accent = '#38BDF8'; visor = '#38BDF8'; headType = 'helmet'; neonVisor = true;
    } else if (charSkinOrTeam === 'red_bot') {
      suit = '#3B1117'; armor = '#7F1D1D'; accent = '#EF4444'; visor = '#FB7185'; headType = 'helmet'; neonVisor = true;
    } else {
      const c = Data.getCharById(charSkinOrTeam);
      suit = c.suit; armor = c.armor; accent = c.accent; visor = c.visor; headType = c.headType; neonVisor = c.neonVisor;
    }

    const bodyMb = new MeshBuilder();
    bodyMb.addBox(0, 0.96, 0, 0.56, 0.22, 0.34, armor);
    bodyMb.addBox(0, 1.04, 0, 0.59, 0.08, 0.37, accent, neonVisor ? 0.5 : 0.1);
    bodyMb.addBox(0, 1.38, 0, 0.64, 0.64, 0.40, suit);
    bodyMb.addBox(0, 1.40, 0.03, 0.54, 0.52, 0.42, armor);
    bodyMb.addBox(0, 1.52, 0.24, 0.38, 0.08, 0.05, accent, neonVisor ? 0.9 : 0.2);
    bodyMb.addBox(0, 1.36, 0.24, 0.32, 0.06, 0.05, accent, neonVisor ? 0.7 : 0.15);
    bodyMb.addBox(-0.42, 1.58, 0, 0.24, 0.26, 0.32, accent, neonVisor ? 0.55 : 0.15);
    bodyMb.addBox(0.42, 1.58, 0, 0.24, 0.26, 0.32, accent, neonVisor ? 0.55 : 0.15);
    bodyMb.addBox(0, 1.42, -0.26, 0.44, 0.48, 0.18, armor);

    if (headType === 'pumpkin') {
      bodyMb.addSphere(0, 1.96, 0, 0.27, 0.24, 0.27, 8, 12, '#F97316');
      bodyMb.addCylinder(0, 2.22, 0, 0.03, 0.05, 0.12, 6, '#15803D');
      bodyMb.addBox(-0.09, 2.00, 0.24, 0.08, 0.06, 0.05, '#FEF08A', 1.0);
      bodyMb.addBox(0.09, 2.00, 0.24, 0.08, 0.06, 0.05, '#FEF08A', 1.0);
      bodyMb.addBox(0, 1.88, 0.25, 0.18, 0.05, 0.04, '#FEF08A', 1.0);
    } else if (headType === 'crown') {
      bodyMb.addSphere(0, 1.94, 0, 0.22, 0.24, 0.22, 8, 10, '#FDE1C3');
      bodyMb.addBox(0, 1.83, 0.16, 0.24, 0.14, 0.12, '#B45309');
      bodyMb.addCylinder(0, 2.18, 0, 0.22, 0.19, 0.16, 10, '#FACC15', 0.45);
      bodyMb.addBox(0, 2.28, 0.18, 0.08, 0.1, 0.06, '#EF4444', 0.7);
    } else if (headType === 'hood') {
      bodyMb.addSphere(0, 1.95, -0.02, 0.27, 0.28, 0.28, 8, 10, suit);
      bodyMb.addBox(0, 1.96, 0.19, 0.30, 0.12, 0.12, '#090D16');
      bodyMb.addBox(0, 1.97, 0.25, 0.24, 0.06, 0.04, visor, 1.0);
    } else {
      bodyMb.addSphere(0, 1.95, 0, 0.24, 0.25, 0.25, 8, 12, armor);
      bodyMb.addBox(0, 2.06, 0.02, 0.46, 0.14, 0.46, suit);
      bodyMb.addBox(0, 1.97, 0.22, 0.34, 0.12, 0.09, visor, neonVisor ? 0.95 : 0.3);
      bodyMb.addBox(0, 1.82, 0.20, 0.24, 0.12, 0.10, '#0F172A');
      if (headType === 'cyber') bodyMb.addBox(0, 2.15, 0.0, 0.08, 0.10, 0.44, '#22D3EE', 1.0);
    }

    bodyMb.addCapsule(-0.42, 1.48, 0.04, -0.22, 1.24, 0.36, 0.11, 0.09, 7, suit);
    bodyMb.addCapsule(-0.22, 1.24, 0.36, 0.02, 1.32, 0.62, 0.09, 0.08, 7, armor);
    bodyMb.addCapsule(0.42, 1.48, 0.04, 0.28, 1.26, 0.32, 0.11, 0.09, 7, suit);
    bodyMb.addCapsule(0.28, 1.26, 0.32, 0.16, 1.30, 0.50, 0.09, 0.08, 7, armor);

    const wDef = Data.getWeaponById(weaponId || 'm4a1');
    const sk = Data.getSkinById(weaponSkinId || wDef.defaultSkin);
    const wEm = sk.neon ? 0.95 : 0.12;
    const wNeonFlag = sk.rainbow ? 1 : 0;
    const isSniper = wDef.type === 'sniper';
    const isPistol = wDef.type === 'pistol';
    const len = isSniper ? 1.35 : wDef.id === 'rpg7' ? 1.42 : isPistol ? 0.46 : 0.92;
    bodyMb.addBox(0.10, 1.34, 0.62, 0.10, 0.14, len * 0.62, sk.body);
    bodyMb.addBox(0.10, 1.36, 0.66, 0.11, 0.05, len * 0.46, sk.accent, wEm, wNeonFlag);
    bodyMb.addCapsule(0.10, 1.36, 0.62 + len * 0.25, 0.10, 1.36, 0.62 + len * 0.78, 0.024, 0.024, 6, '#94A3B8');
    if (wDef.id === 'rpg7') {
      bodyMb.addCapsule(0.10, 1.36, 1.22, 0.10, 1.36, 1.56, 0.11, 0.015, 8, '#4D7C0F');
    } else if (!isPistol) {
      bodyMb.addBox(0.10, 1.32, 0.30, 0.08, 0.12, 0.28, sk.trim);
      bodyMb.addBox(0.10, 1.18, 0.68, 0.06, 0.22, 0.09, '#0F172A');
      bodyMb.addBox(0.10, 1.45, 0.62, 0.06, 0.07, isSniper ? 0.36 : 0.18, '#0F172A');
      bodyMb.addBox(0.10, 1.45, 0.62, 0.07, 0.03, isSniper ? 0.28 : 0.10, sk.accent, wEm, wNeonFlag);
    }

    const legLMb = new MeshBuilder();
    legLMb.addCapsule(-0.18, 0.88, 0, -0.18, 0.44, 0.02, 0.12, 0.10, 7, suit);
    legLMb.addCapsule(-0.18, 0.44, 0.02, -0.18, 0.10, 0, 0.10, 0.09, 7, armor);
    legLMb.addBox(-0.18, 0.08, 0.06, 0.17, 0.14, 0.28, '#0F172A');

    const legRMb = new MeshBuilder();
    legRMb.addCapsule(0.18, 0.88, 0, 0.18, 0.44, 0.02, 0.12, 0.10, 7, suit);
    legRMb.addCapsule(0.18, 0.44, 0.02, 0.18, 0.10, 0, 0.10, 0.09, 7, armor);
    legRMb.addBox(0.18, 0.08, 0.06, 0.17, 0.14, 0.28, '#0F172A');

    return {
      body: bodyMb.build(renderer),
      legL: legLMb.build(renderer),
      legR: legRMb.build(renderer),
      rainbow: !!sk.rainbow,
      accent: sk.accent
    };
  }

  /* ==================== EXTENDED FIRST-PERSON TACTICAL ARMS & ARMORED 3D GLOVES ==================== */
  function addExtendedRightArm(mb, glv, glvEm, glvNe, hx, hy, hz, gripMode) {
    const sleeve = glv.sleeve || glv.main;
    // Long extended tactical forearm reaching cleanly from lower-right into camera view!
    const shX = hx + 0.34, shY = hy - 0.30, shZ = hz + 0.72;
    const wrX = hx + 0.055, wrY = hy - 0.05, wrZ = hz + 0.115;
    mb.addCapsule(shX, shY, shZ, wrX, wrY, wrZ, 0.066, 0.047, 9, sleeve);
    // Double glowing tactical cuff straps around forearm & wrist (iconic spec-ops look!)
    const lerpPt = (t) => [shX + (wrX - shX) * t, shY + (wrY - shY) * t, shZ + (wrZ - shZ) * t];
    const c1a = lerpPt(0.58), c1b = lerpPt(0.65);
    const c2a = lerpPt(0.76), c2b = lerpPt(0.84);
    mb.addCapsule(c1a[0], c1a[1], c1a[2], c1b[0], c1b[1], c1b[2], 0.056, 0.054, 9, glv.accent, glvEm, glvNe);
    mb.addCapsule(c2a[0], c2a[1], c2a[2], c2b[0], c2b[1], c2b[2], 0.052, 0.050, 9, glv.trim, glvEm * 0.4, glvNe);
    // Wrist glove cuff
    mb.addCapsule(wrX, wrY, wrZ, hx + 0.02, hy - 0.015, hz + 0.04, 0.047, 0.044, 8, glv.main);

    // Sculpted Armored Tactical Glove Palm & Knuckle Guard
    mb.addBox(hx + 0.012, hy - 0.005, hz + 0.01, 0.078, 0.072, 0.095, glv.main);
    // Armored knuckle shell on back of hand
    mb.addBox(hx + 0.022, hy + 0.012, hz - 0.018, 0.068, 0.026, 0.054, glv.trim, glvEm * 0.35, glvNe);
    // 4 raised armored knuckle studs
    for (let k = 0; k < 4; k++) {
      mb.addSphere(hx - 0.004 + k * 0.014, hy + 0.026 - k * 0.012, hz - 0.036, 0.010, 0.010, 0.011, 5, 6, glv.accent, glvEm, glvNe);
    }

    // 5 Individually Sculpted Gloved Fingers matched to grip pose!
    if (gripMode === 'karambit') {
      // Index finger threaded cleanly around karambit ring + curled lower fingers!
      mb.addCapsule(hx + 0.01, hy + 0.028, hz - 0.02, hx - 0.032, hy + 0.038, hz - 0.048, 0.014, 0.012, 6, glv.main);
      mb.addCapsule(hx - 0.032, hy + 0.038, hz - 0.048, hx - 0.015, hy + 0.015, hz - 0.055, 0.012, 0.010, 6, glv.trim);
      for (let f = 1; f < 4; f++) {
        const fy = hy + 0.010 - f * 0.021;
        mb.addCapsule(hx + 0.012, fy, hz - 0.028, hx - 0.040, fy - 0.006, hz - 0.044, 0.013, 0.011, 6, glv.main);
        mb.addCapsule(hx - 0.040, fy - 0.006, hz - 0.044, hx - 0.026, fy - 0.018, hz - 0.020, 0.011, 0.010, 6, glv.trim);
      }
      // Thumb resting firmly along top-side grip spine
      mb.addCapsule(hx - 0.018, hy + 0.022, hz + 0.015, hx - 0.044, hy + 0.036, hz - 0.018, 0.015, 0.012, 6, glv.trim);
    } else if (gripMode === 'knife' || gripMode === 'he' || gripMode === 'flash' || gripMode === 'smoke' || gripMode === 'molotov') {
      // Tight realistic 4-finger wrap around knife hilt / grenade canister
      const span = gripMode === 'he' ? 0.048 : gripMode === 'flash' ? 0.038 : 0.042;
      for (let f = 0; f < 4; f++) {
        const fy = hy + 0.028 - f * 0.021;
        mb.addCapsule(hx + 0.014, fy, hz - 0.025, hx - span, fy + 0.004, hz - 0.044, 0.0135, 0.0115, 6, glv.main);
        mb.addCapsule(hx - span, fy + 0.004, hz - 0.044, hx - span * 0.55, fy - 0.008, hz - 0.014, 0.0115, 0.010, 6, glv.trim);
      }
      // Thumb positioning per grip!
      if (gripMode === 'he') {
        mb.addCapsule(hx + 0.035, hy + 0.015, hz + 0.01, hx + 0.046, hy + 0.056, hz - 0.028, 0.015, 0.013, 6, glv.accent, glvEm * 0.5, glvNe);
      } else if (gripMode === 'smoke') {
        // Thumb laid over index finger
        mb.addCapsule(hx - 0.005, hy + 0.025, hz + 0.02, hx - 0.048, hy + 0.035, hz - 0.01, 0.015, 0.012, 6, glv.trim);
      } else {
        mb.addCapsule(hx - 0.016, hy + 0.024, hz + 0.018, hx - 0.045, hy + 0.040, hz - 0.020, 0.015, 0.012, 6, glv.trim);
      }
    } else {
      // Gun pistol-grip fingers + trigger finger
      mb.addCapsule(hx - 0.006, hy + 0.022, hz - 0.03, hx - 0.010, hy + 0.026, hz - 0.088, 0.013, 0.011, 6, glv.trim);
      for (let f = 1; f < 4; f++) {
        const fy = hy + 0.012 - f * 0.020;
        mb.addCapsule(hx + 0.012, fy, hz - 0.028, hx - 0.034, fy, hz - 0.045, 0.013, 0.011, 6, glv.main);
      }
      mb.addCapsule(hx - 0.024, hy + 0.022, hz + 0.005, hx - 0.032, hy + 0.034, hz - 0.035, 0.015, 0.012, 6, glv.trim);
    }
  }

  function addExtendedLeftArm(mb, glv, glvEm, glvNe, hx, hy, hz, pose) {
    const sleeve = glv.sleeve || glv.main;
    const shX = hx - 0.34, shY = hy - 0.30, shZ = hz + 0.70;
    const wrX = hx - 0.055, wrY = hy - 0.045, wrZ = hz + 0.11;
    mb.addCapsule(shX, shY, shZ, wrX, wrY, wrZ, 0.064, 0.046, 9, sleeve);
    const lerpPt = (t) => [shX + (wrX - shX) * t, shY + (wrY - shY) * t, shZ + (wrZ - shZ) * t];
    const c1a = lerpPt(0.58), c1b = lerpPt(0.65);
    const c2a = lerpPt(0.76), c2b = lerpPt(0.84);
    mb.addCapsule(c1a[0], c1a[1], c1a[2], c1b[0], c1b[1], c1b[2], 0.055, 0.053, 9, glv.accent, glvEm, glvNe);
    mb.addCapsule(c2a[0], c2a[1], c2a[2], c2b[0], c2b[1], c2b[2], 0.051, 0.049, 9, glv.trim, glvEm * 0.4, glvNe);
    mb.addCapsule(wrX, wrY, wrZ, hx - 0.015, hy - 0.012, hz + 0.038, 0.045, 0.042, 8, glv.main);

    // Gloved left palm & armored knuckle plate
    mb.addBox(hx - 0.008, hy - 0.004, hz + 0.01, 0.076, 0.068, 0.092, glv.main);
    mb.addBox(hx - 0.016, hy + 0.012, hz - 0.016, 0.064, 0.024, 0.052, glv.trim, glvEm * 0.35, glvNe);
    for (let k = 0; k < 4; k++) {
      mb.addSphere(hx + 0.008 - k * 0.014, hy + 0.024 - k * 0.010, hz - 0.034, 0.010, 0.010, 0.010, 5, 6, glv.accent, glvEm, glvNe);
    }

    if (pose === 'lighter') {
      // Fingers cupping open metal lighter
      for (let f = 0; f < 3; f++) {
        const fy = hy + 0.012 - f * 0.019;
        mb.addCapsule(hx + 0.01, fy, hz - 0.02, hx + 0.044, fy + 0.004, hz - 0.025, 0.012, 0.010, 6, glv.main);
      }
      mb.addCapsule(hx + 0.015, hy + 0.03, hz + 0.01, hx + 0.048, hy + 0.052, hz - 0.012, 0.014, 0.012, 6, glv.trim);
    } else if (pose === 'guard') {
      // Semi-open tactical balance off-hand (CS2/Standoff knife stance!)
      for (let f = 0; f < 4; f++) {
        const fy = hy + 0.022 - f * 0.017;
        mb.addCapsule(hx + 0.010, fy, hz - 0.028, hx + 0.044, fy + 0.008, hz - 0.068, 0.012, 0.010, 6, glv.main);
      }
      mb.addCapsule(hx + 0.026, hy + 0.022, hz - 0.01, hx + 0.052, hy + 0.038, hz - 0.046, 0.014, 0.011, 6, glv.trim);
    } else {
      // Supporting rifle handguard from underneath
      for (let f = 0; f < 4; f++) {
        const fz = hz - 0.012 - f * 0.020;
        mb.addCapsule(hx - 0.02, hy - 0.012, fz, hx + 0.032, hy + 0.012, fz - 0.006, 0.013, 0.011, 6, glv.main);
      }
      mb.addCapsule(hx - 0.032, hy + 0.02, hz + 0.005, hx - 0.025, hy + 0.044, hz - 0.035, 0.014, 0.012, 6, glv.trim);
    }
  }

  /* ==================== SCULPTURAL FACETED 3D BLADE HELPER ==================== */
  // Builds a true 3D beveled diamond-cross-section blade segment between two spine/edge profiles!
  function addBladeSegment(mb, b0Spine, b0Edge, b1Spine, b1Edge, thick0, thick1, colFaceA, colFaceB, colEdge, em, ne) {
    const mid0 = [(b0Spine[0] + b0Edge[0]) * 0.5, (b0Spine[1] + b0Edge[1]) * 0.5, (b0Spine[2] + b0Edge[2]) * 0.5];
    const mid1 = [(b1Spine[0] + b1Edge[0]) * 0.5, (b1Spine[1] + b1Edge[1]) * 0.5, (b1Spine[2] + b1Edge[2]) * 0.5];
    // Ridge perpendicular along X (left/right blade cheeks)
    const rL0 = [mid0[0] - thick0, mid0[1], mid0[2]];
    const rR0 = [mid0[0] + thick0, mid0[1], mid0[2]];
    const rL1 = [mid1[0] - thick1, mid1[1], mid1[2]];
    const rR1 = [mid1[0] + thick1, mid1[1], mid1[2]];
    // Left bevels (facing camera!)
    mb.addQuad(b0Spine, rL0, rL1, b1Spine, colFaceA, em * 0.45, ne);
    mb.addQuad(rL0, b0Edge, b1Edge, rL1, colFaceB, em * 0.9, ne);
    // Right bevels
    mb.addQuad(rR0, b0Spine, b1Spine, rR1, colFaceA, em * 0.45, ne);
    mb.addQuad(b0Edge, rR0, rR1, b1Edge, colFaceB, em * 0.9, ne);
    // Razor edge glow strip
    mb.addCapsule(b0Edge[0], b0Edge[1], b0Edge[2], b1Edge[0], b1Edge[1], b1Edge[2], 0.0032, 0.0026, 5, colEdge, Math.max(0.75, em), ne);
  }

  /* ==================== 7 ARTICULATED SCULPTURAL 3D KNIVES ==================== */
  function buildKnifeViewmodel(renderer, knifeId, finishId, gloveId) {
    const knf = Data.getKnifeById(knifeId);
    const fin = Data.getKnifeFinishById(finishId || knf.defaultFinish);
    const glv = Data.getGloveById(gloveId);
    const glvEm = glv.neon ? 0.78 : 0.14;
    const glvNe = glv.rainbow ? 1 : 0;
    const em = fin.neon ? 0.96 : 0.25;
    const ne = fin.rainbow ? 1 : 0;

    // Prominent foreground placement so both extended arms & full sculptural blade shine!
    const pivot = knf.id === 'knf_karambit' ? [0.16, -0.11, -0.52] : [0.16, -0.14, -0.54];
    const handMb = new MeshBuilder();
    const offHandMb = new MeshBuilder();
    const bladeMb = new MeshBuilder();
    let handle2Mb = null;

    // Left extended tactical off-hand visible at bottom-left for realistic FPS framing!
    addExtendedLeftArm(offHandMb, glv, glvEm, glvNe, -0.25, -0.24, -0.50, 'guard');

    if (knf.id === 'knf_butterfly') {
      // --- 1. БАБОЧКА: Skeletonized safe handle in hand + Articulated jagged crystal blade + Articulated 2nd bite handle! ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.02, pivot[1] - 0.05, pivot[2] + 0.02, 'knife');
      // Safe handle inside palm (with cutout holes & glowing spine ribs)
      handMb.addBox(pivot[0] - 0.008, pivot[1] - 0.085, pivot[2] + 0.01, 0.016, 0.175, 0.026, fin.handle);
      handMb.addBox(pivot[0] - 0.008, pivot[1] - 0.085, pivot[2] + 0.01, 0.019, 0.145, 0.011, fin.edge, em, ne);
      for (let h = 0; h < 3; h++) {
        handMb.addSphere(pivot[0] - 0.008, pivot[1] - 0.035 - h * 0.042, pivot[2] + 0.01, 0.010, 0.010, 0.015, 5, 6, '#090D16');
      }
      // Pivot screw
      handMb.addSphere(pivot[0], pivot[1], pivot[2], 0.016, 0.016, 0.016, 6, 8, '#E2E8F0', 0.4);

      // Articulated Faceted Jagged Crystal Balisong Blade (local coords around pivot 0,0,0)
      addBladeSegment(bladeMb, [0, 0.01, 0.012], [0, 0.01, -0.022], [-0.012, 0.11, 0.014], [-0.014, 0.11, -0.038], 0.011, 0.012, fin.blade, fin.blade2, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.012, 0.11, 0.014], [-0.014, 0.11, -0.038], [-0.028, 0.21, 0.008], [-0.030, 0.22, -0.048], 0.012, 0.009, fin.blade2, fin.blade, fin.edge, em, ne);
      // Sharp crystalline dagger tip
      addBladeSegment(bladeMb, [-0.028, 0.21, 0.008], [-0.030, 0.22, -0.048], [-0.044, 0.30, -0.022], [-0.044, 0.30, -0.022], 0.009, 0.002, fin.blade2, fin.edge, fin.edge, em, ne);
      // Glowing crystal core facet ridge
      bladeMb.addCapsule(-0.004, 0.03, -0.004, -0.036, 0.25, -0.018, 0.0055, 0.003, 6, fin.edge, 1.0, ne);

      // Articulated 2nd Skeletonized Bite Handle (swings independently around pivot during tricks!)
      handle2Mb = new MeshBuilder();
      handle2Mb.addBox(0.014, -0.088, -0.014, 0.016, 0.175, 0.026, fin.handle);
      handle2Mb.addBox(0.014, -0.088, -0.014, 0.019, 0.145, 0.011, fin.edge, em, ne);
      for (let h = 0; h < 3; h++) {
        handle2Mb.addSphere(0.014, -0.038 - h * 0.042, -0.014, 0.010, 0.010, 0.015, 5, 6, '#090D16');
      }
      handle2Mb.addBox(0.014, -0.180, -0.014, 0.018, 0.020, 0.030, '#CBD5E1', 0.3);
    } else if (knf.id === 'knf_flip') {
      // --- 2. ФЛИП: Curved ergonomic bolster grip + Articulated upswept faceted drop-point folding blade! ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.02, pivot[1] - 0.05, pivot[2] + 0.02, 'knife');
      // Sculpted folding handle with bolster & glowing rivets
      handMb.addCapsule(pivot[0] + 0.01, pivot[1] - 0.16, pivot[2] + 0.035, pivot[0], pivot[1] - 0.005, pivot[2], 0.022, 0.024, 8, fin.handle);
      handMb.addBox(pivot[0], pivot[1] - 0.025, pivot[2] + 0.004, 0.028, 0.046, 0.036, '#334155');
      handMb.addSphere(pivot[0] - 0.012, pivot[1] - 0.010, pivot[2], 0.011, 0.011, 0.011, 6, 8, fin.edge, em, ne);
      handMb.addSphere(pivot[0] - 0.010, pivot[1] - 0.125, pivot[2] + 0.024, 0.008, 0.008, 0.008, 5, 6, fin.edge, em, ne);

      // Articulated Upswept Faceted Flip Blade (pivots right out of hinge!)
      addBladeSegment(bladeMb, [0, 0.005, 0.016], [0, 0.005, -0.020], [-0.018, 0.10, 0.006], [-0.022, 0.10, -0.042], 0.011, 0.012, fin.blade, fin.blade2, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.018, 0.10, 0.006], [-0.022, 0.10, -0.042], [-0.042, 0.21, -0.012], [-0.046, 0.21, -0.056], 0.012, 0.009, fin.blade2, fin.blade, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.042, 0.21, -0.012], [-0.046, 0.21, -0.056], [-0.072, 0.30, -0.052], [-0.072, 0.30, -0.052], 0.009, 0.002, fin.blade2, fin.edge, fin.edge, em, ne);
      // Thumb stud & crystalline spine highlight
      bladeMb.addSphere(-0.016, 0.055, -0.004, 0.009, 0.009, 0.009, 6, 6, '#F8FAFC', 0.6);
      bladeMb.addCapsule(-0.006, 0.02, 0.006, -0.062, 0.27, -0.044, 0.004, 0.0025, 6, fin.edge, 1.0, ne);
    } else if (knf.id === 'knf_karambit') {
      // --- 3. КЕРАМБИТ: Finger-ring grip + Sweeping 6-segment curved crescent sickle claw spinning around finger ring! ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.03, pivot[1] - 0.035, pivot[2] + 0.04, 'karambit');

      // Local [0,0,0] IS the exact center of the Karambit finger ring — so spinning around Z twirls it on the finger!
      bladeMb.addTorus(0, 0, 0, 0.032, 0.0095, 16, 7, fin.handle);
      bladeMb.addTorus(0, 0, -0.004, 0.032, 0.0055, 16, 6, fin.edge, em, ne);
      // Ergonomic curved 3-finger handle sweeping up-left from ring
      bladeMb.addCapsule(-0.022, 0.022, -0.005, -0.075, 0.046, -0.022, 0.018, 0.020, 8, fin.handle);
      bladeMb.addCapsule(-0.075, 0.046, -0.022, -0.125, 0.042, -0.036, 0.020, 0.019, 8, fin.handle);
      bladeMb.addSphere(-0.058, 0.048, -0.018, 0.011, 0.011, 0.011, 6, 6, fin.edge, em, ne);
      // Iconic sweeping crescent claw blade curving dramatically leftward & downward toward crosshair!
      const sPts = [
        [-0.122, 0.056, -0.036],
        [-0.175, 0.042, -0.048],
        [-0.222, 0.004, -0.058],
        [-0.252, -0.050, -0.064],
        [-0.258, -0.112, -0.068]
      ];
      const ePts = [
        [-0.118, 0.018, -0.034],
        [-0.158, 0.004, -0.045],
        [-0.194, -0.024, -0.055],
        [-0.222, -0.064, -0.062],
        [-0.258, -0.112, -0.068]
      ];
      for (let i = 0; i < 4; i++) {
        const t0 = 0.011 * (1 - i * 0.2);
        const t1 = 0.011 * (1 - (i + 1) * 0.22);
        addBladeSegment(bladeMb, sPts[i], ePts[i], sPts[i + 1], ePts[i + 1], t0, Math.max(0.002, t1), fin.blade, fin.blade2, fin.edge, em, ne);
        bladeMb.addCapsule(sPts[i][0], sPts[i][1], sPts[i][2], sPts[i + 1][0], sPts[i + 1][1], sPts[i + 1][2], 0.0055, 0.004, 6, fin.edge, Math.max(0.85, em), ne);
      }
    } else if (knf.id === 'knf_kitchen') {
      // --- 4. КУХОННЫЙ: Riveted full-tang grip + Broad gleaming tapered steel blade ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.02, pivot[1] - 0.04, pivot[2] + 0.02, 'knife');
      handMb.addCapsule(pivot[0] + 0.02, pivot[1] - 0.13, pivot[2] + 0.05, pivot[0], pivot[1] - 0.01, pivot[2], 0.021, 0.022, 8, fin.handle);
      handMb.addBox(pivot[0], pivot[1] - 0.005, pivot[2], 0.028, 0.032, 0.048, '#CBD5E1', 0.25);

      // Broad gleaming tapered steel kitchen blade angling naturally forward-left
      addBladeSegment(bladeMb, [0, 0.012, 0.016], [0, 0.012, -0.048], [-0.036, 0.10, -0.035], [-0.038, 0.088, -0.105], 0.009, 0.009, fin.blade, fin.blade2, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.036, 0.10, -0.035], [-0.038, 0.088, -0.105], [-0.078, 0.185, -0.092], [-0.078, 0.172, -0.148], 0.009, 0.006, fin.blade2, fin.blade, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.078, 0.185, -0.092], [-0.078, 0.172, -0.148], [-0.118, 0.258, -0.152], [-0.118, 0.258, -0.152], 0.006, 0.002, fin.blade2, fin.edge, fin.edge, em, ne);
    } else if (knf.id === 'knf_kukri') {
      // --- 5. КУКРИ: Heavy contoured hilt w/ gold bolster + Wide forward-swept recurve machete blade! ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.02, pivot[1] - 0.05, pivot[2] + 0.02, 'knife');
      handMb.addCapsule(pivot[0] + 0.02, pivot[1] - 0.16, pivot[2] + 0.04, pivot[0], pivot[1] - 0.005, pivot[2], 0.024, 0.025, 8, fin.handle);
      handMb.addBox(pivot[0], pivot[1] - 0.004, pivot[2], 0.032, 0.028, 0.048, fin.edge, em, ne);
      handMb.addSphere(pivot[0] + 0.02, pivot[1] - 0.165, pivot[2] + 0.042, 0.026, 0.022, 0.026, 6, 8, fin.edge, em, ne);

      // Iconic curved forward-heavy Kukri recurve blade (narrow waist -> huge sweeping belly -> lethal beak tip)
      const kS = [[0, 0.010, 0.015], [-0.024, 0.095, -0.008], [-0.068, 0.175, -0.050], [-0.128, 0.232, -0.102], [-0.188, 0.245, -0.148]];
      const kE = [[0, 0.010, -0.026], [-0.028, 0.088, -0.054], [-0.082, 0.155, -0.118], [-0.142, 0.205, -0.155], [-0.188, 0.245, -0.148]];
      for (let i = 0; i < 4; i++) {
        addBladeSegment(bladeMb, kS[i], kE[i], kS[i + 1], kE[i + 1], 0.012 * (1 - i * 0.15), Math.max(0.002, 0.012 * (1 - (i + 1) * 0.2)), fin.blade, fin.blade2, fin.edge, em, ne);
        bladeMb.addCapsule(kS[i][0], kS[i][1], kS[i][2], kS[i + 1][0], kS[i + 1][1], kS[i + 1][2], 0.006, 0.0045, 6, fin.edge, Math.max(0.75, em), ne);
      }
    } else if (knf.id === 'knf_mantis') {
      // --- 6. МАНТИС: Futuristic split twin-prong cyber balisong + Articulated second glowing cyber handle! ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.02, pivot[1] - 0.05, pivot[2] + 0.02, 'knife');
      handMb.addBox(pivot[0] - 0.012, pivot[1] - 0.085, pivot[2] + 0.01, 0.018, 0.18, 0.028, fin.handle);
      handMb.addBox(pivot[0] - 0.012, pivot[1] - 0.085, pivot[2] + 0.01, 0.022, 0.15, 0.012, fin.edge, 1.0, ne);
      handMb.addTorus(pivot[0], pivot[1], pivot[2], 0.020, 0.006, 12, 6, fin.edge, 1.0, ne);

      // Twin futuristic neon plasma prongs splitting upward-left!
      // Prong A (upper-left)
      addBladeSegment(bladeMb, [-0.012, 0.015, 0.010], [-0.012, 0.015, -0.014], [-0.052, 0.155, -0.010], [-0.052, 0.155, -0.036], 0.009, 0.008, fin.blade, fin.blade2, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.052, 0.155, -0.010], [-0.052, 0.155, -0.036], [-0.095, 0.295, -0.035], [-0.095, 0.295, -0.035], 0.008, 0.002, fin.blade2, fin.edge, fin.edge, 1.0, ne);
      // Prong B (lower-right, glowing offset plasma fang!)
      addBladeSegment(bladeMb, [0.012, 0.015, -0.010], [0.012, 0.015, -0.032], [-0.020, 0.145, -0.036], [-0.020, 0.145, -0.060], 0.009, 0.008, fin.blade2, fin.blade, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.020, 0.145, -0.036], [-0.020, 0.145, -0.060], [-0.058, 0.275, -0.068], [-0.058, 0.275, -0.068], 0.008, 0.002, fin.edge, fin.blade2, fin.edge, 1.0, ne);
      // Glowing energy core conduit between prongs
      bladeMb.addCapsule(0, 0.02, -0.012, -0.048, 0.17, -0.038, 0.0045, 0.0025, 6, '#FFFFFF', 1.0, ne);

      // Articulated 2nd cyber handle
      handle2Mb = new MeshBuilder();
      handle2Mb.addBox(0.016, -0.088, -0.016, 0.018, 0.18, 0.028, fin.handle);
      handle2Mb.addBox(0.016, -0.088, -0.016, 0.022, 0.15, 0.012, fin.edge, 1.0, ne);
    } else {
      // --- 7. КУНАЙ: Cord-wrapped ninja grip + Wide diamond-faceted leaf blade + Pommel throwing ring! ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.02, pivot[1] - 0.045, pivot[2] + 0.02, 'knife');

      // Entire Kunai (shaft + pommel ring + wide diamond blade) in bladeMb so it can TOSS & SPIN 360° in midair!
      bladeMb.addCapsule(0, -0.14, 0.02, 0, 0.02, 0, 0.014, 0.016, 8, fin.handle);
      // Cord-wrap bands along hilt
      for (let w = 0; w < 4; w++) {
        bladeMb.addTorus(0, -0.025 - w * 0.028, 0.005 + w * 0.004, 0.016, 0.0045, 10, 5, '#475569');
      }
      // Iconic ninja pommel finger ring
      bladeMb.addTorus(0, -0.168, 0.026, 0.028, 0.0075, 16, 6, fin.edge, em, ne);
      // Wide faceted diamond leaf-blade!
      addBladeSegment(bladeMb, [0, 0.02, 0.002], [0, 0.02, -0.002], [-0.018, 0.095, 0.038], [-0.018, 0.095, -0.048], 0.014, 0.016, fin.blade, fin.blade2, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.018, 0.095, 0.038], [-0.018, 0.095, -0.048], [-0.056, 0.295, -0.018], [-0.056, 0.295, -0.018], 0.016, 0.002, fin.blade2, fin.blade, fin.edge, em, ne);
      // Glowing rune spine along center of Kunai
      bladeMb.addCapsule(0, 0.035, 0, -0.046, 0.25, -0.015, 0.0055, 0.0025, 6, fin.edge, 1.0, ne);
    }

    return {
      isArticulatedKnife: true,
      handMesh: handMb.build(renderer),
      offHandMesh: offHandMb.build(renderer),
      bladeMesh: bladeMb.build(renderer),
      handle2Mesh: handle2Mb ? handle2Mb.build(renderer) : null,
      pivot,
      rainbow: !!fin.rainbow,
      accent: fin.edge,
      glvRainbow: !!glv.rainbow,
      glvAccent: glv.accent,
      animType: knf.animType
    };
  }

  /* ==================== 4 DETAILED CS2-STYLE 3D GRENADES WITH EXTENDED ARMS & GRIPS ==================== */
  function buildGrenadeViewmodel(renderer, grenadeId, gSkinId, gloveId) {
    const mb = new MeshBuilder();
    const glv = Data.getGloveById(gloveId);
    const glvEm = glv.neon ? 0.78 : 0.14;
    const glvNe = glv.rainbow ? 1 : 0;
    const g = Data.getGrenadeById(grenadeId);
    const s = Data.getGrenadeSkinById(gSkinId || 'grd_cs2');
    const em = s.neon ? 0.9 : 0.16;
    const ne = s.rainbow ? 1 : 0;

    if (g.id === 'he') {
      // ХАЕШКА (HE): Full-palm grip from below, thumb on safety lever, pin ring left toward center + left ready hand!
      addExtendedRightArm(mb, glv, glvEm, glvNe, 0.19, -0.23, -0.49, 'he');
      addExtendedLeftArm(mb, glv, glvEm, glvNe, -0.22, -0.22, -0.50, 'guard');
      mb.addSphere(0.18, -0.155, -0.51, 0.072, 0.092, 0.072, 10, 12, s.heBody, em * 0.25, ne);
      mb.addCylinder(0.18, -0.155, -0.51, 0.074, 0.074, 0.028, 12, s.heBand, Math.max(0.55, em), ne);
      mb.addBox(0.18, -0.058, -0.51, 0.044, 0.042, 0.044, '#475569');
      mb.addCylinder(0.18, -0.08, -0.51, 0.032, 0.034, 0.024, 8, '#334155');
      mb.addBox(0.228, -0.115, -0.51, 0.016, 0.105, 0.028, '#64748B');
      mb.addTorus(0.120, -0.058, -0.51, 0.028, 0.0065, 14, 6, '#F1F5F9', 0.55);
      return { mesh: mb.build(renderer), rainbow: !!(s.rainbow || glv.rainbow), accent: s.heBand, grenadeType: 'he' };
    }

    if (g.id === 'flash') {
      // ФЛЕШКА (Flashbang): Narrow cylindrical middle grip, open top fuse/long lever/ring
      addExtendedRightArm(mb, glv, glvEm, glvNe, 0.19, -0.21, -0.49, 'flash');
      addExtendedLeftArm(mb, glv, glvEm, glvNe, -0.22, -0.22, -0.50, 'guard');
      mb.addCylinder(0.18, -0.15, -0.51, 0.052, 0.052, 0.19, 12, s.flBody, em * 0.25, ne);
      mb.addCylinder(0.18, -0.15, -0.51, 0.055, 0.055, 0.038, 12, s.flBand, Math.max(0.65, em), ne);
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        const vx = 0.18 + Math.cos(ang) * 0.052;
        const vz = -0.51 + Math.sin(ang) * 0.052;
        mb.addBox(vx, -0.095, vz, 0.015, 0.015, 0.015, '#090D16');
        mb.addBox(vx, -0.205, vz, 0.015, 0.015, 0.015, '#090D16');
      }
      mb.addBox(0.18, -0.038, -0.51, 0.042, 0.044, 0.042, '#334155');
      mb.addBox(0.228, -0.105, -0.51, 0.015, 0.14, 0.024, '#CBD5E1');
      mb.addTorus(0.130, -0.035, -0.51, 0.026, 0.006, 14, 6, '#F8FAFC', 0.6);
      return { mesh: mb.build(renderer), rainbow: !!(s.rainbow || glv.rainbow), accent: s.flBand, grenadeType: 'flash' };
    }

    if (g.id === 'smoke') {
      // ДЫМОВАЯ (Smoke): Tall vertical grey canister, thumb over index, pin ring facing player!
      addExtendedRightArm(mb, glv, glvEm, glvNe, 0.19, -0.21, -0.49, 'smoke');
      addExtendedLeftArm(mb, glv, glvEm, glvNe, -0.22, -0.22, -0.50, 'guard');
      mb.addCylinder(0.18, -0.145, -0.51, 0.050, 0.050, 0.24, 12, s.smBody, em * 0.25, ne);
      mb.addCylinder(0.18, -0.08, -0.51, 0.053, 0.053, 0.022, 12, s.smBand, Math.max(0.45, em), ne);
      mb.addCylinder(0.18, -0.21, -0.51, 0.053, 0.053, 0.018, 12, s.smBand, Math.max(0.4, em), ne);
      mb.addCylinder(0.18, -0.018, -0.51, 0.052, 0.052, 0.016, 12, '#475569');
      mb.addBox(0.18, 0.002, -0.51, 0.032, 0.028, 0.032, '#334155');
      mb.addTorus(0.18, -0.012, -0.465, 0.026, 0.006, 14, 6, '#FFFFFF', 0.65);
      return { mesh: mb.build(renderer), rainbow: !!(s.rainbow || glv.rainbow), accent: s.smBand, grenadeType: 'smoke' };
    }

    // МОЛИК (Molotov): Tilted green glass bottle in extended right arm + EXTENDED LEFT ARM holding open lighter!
    addExtendedRightArm(mb, glv, glvEm, glvNe, 0.20, -0.24, -0.50, 'molotov');
    mb.addCylinder(0.185, -0.19, -0.52, 0.055, 0.057, 0.155, 12, s.molGlass, em * 0.35, ne);
    mb.addCylinder(0.185, -0.22, -0.52, 0.050, 0.051, 0.088, 10, s.molLiquid, 0.65, ne);
    mb.addCylinder(0.185, -0.165, -0.52, 0.059, 0.059, 0.054, 12, s.molLabel);
    mb.addCylinder(0.175, -0.095, -0.525, 0.026, 0.055, 0.052, 10, s.molGlass, em * 0.35, ne);
    mb.addCylinder(0.165, -0.038, -0.53, 0.024, 0.026, 0.075, 10, s.molGlass, em * 0.35, ne);
    mb.addCapsule(0.165, -0.005, -0.53, 0.140, 0.058, -0.535, 0.022, 0.015, 7, '#E2E8F0');
    mb.addOctahedron(0.135, 0.088, -0.535, 0.036, 0.062, 0.036, s.molFlame, 1.0, ne);
    mb.addOctahedron(0.135, 0.082, -0.535, 0.020, 0.038, 0.020, '#FEF08A', 1.0);

    addExtendedLeftArm(mb, glv, glvEm, glvNe, -0.06, -0.11, -0.52, 'lighter');
    mb.addBox(0.012, -0.055, -0.535, 0.038, 0.062, 0.024, '#CBD5E1', 0.25);
    mb.addBox(-0.014, -0.005, -0.535, 0.028, 0.034, 0.022, '#94A3B8');
    mb.addBox(0.018, -0.015, -0.535, 0.018, 0.022, 0.018, '#F59E0B', 0.5);
    mb.addOctahedron(0.036, 0.028, -0.535, 0.022, 0.044, 0.022, s.molFlame, 1.0);
    mb.addOctahedron(0.036, 0.024, -0.535, 0.012, 0.024, 0.012, '#FFFFFF', 1.0);

    return { mesh: mb.build(renderer), rainbow: !!(s.rainbow || glv.rainbow), accent: s.molFlame, grenadeType: 'molotov' };
  }

  /* ==================== 3D FIRST-PERSON VIEWMODEL ROUTER (23 WEAPONS + 7 KNIVES + 4 GRENADES) ==================== */
  function buildFirstPersonViewmodel(renderer, slotKind, weaponId, skinId, gloveId, knifeId, knifeFinishId, grenadeId, grenadeSkinId) {
    if (slotKind === 'knife') {
      return buildKnifeViewmodel(renderer, knifeId, knifeFinishId, gloveId);
    }
    if (slotKind === 'grenade') {
      return buildGrenadeViewmodel(renderer, grenadeId, grenadeSkinId, gloveId);
    }

    const mb = new MeshBuilder();
    const glv = Data.getGloveById(gloveId);
    const glvEm = glv.neon ? 0.78 : 0.14;
    const glvNe = glv.rainbow ? 1 : 0;
    const w = Data.getWeaponById(weaponId);
    const sk = Data.getSkinById(skinId || w.defaultSkin);
    const em = sk.neon ? 0.95 : 0.14;
    const ne = sk.rainbow ? 1 : 0;

    // Extended right gloved arm clearly visible gripping the weapon!
    addExtendedRightArm(mb, glv, glvEm, glvNe, 0.21, -0.23, -0.46, 'gun');

    // --- 7 PISTOLS (Two-handed tactical stance with extended arms!) ---
    if (w.type === 'pistol') {
      addExtendedLeftArm(mb, glv, glvEm, glvNe, 0.13, -0.25, -0.49, 'rifle');
      if (w.id === 'revolver') {
        mb.addBox(0.20, -0.24, -0.46, 0.044, 0.13, 0.068, '#1E293B');
        mb.addCapsule(0.20, -0.16, -0.50, 0.20, -0.16, -0.60, 0.042, 0.042, 10, '#CBD5E1');
        mb.addBox(0.20, -0.15, -0.73, 0.042, 0.056, 0.28, sk.body);
        mb.addBox(0.20, -0.125, -0.73, 0.046, 0.020, 0.24, sk.accent, em, ne);
        return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
      }
      if (w.id === 'tec9') {
        mb.addBox(0.20, -0.165, -0.61, 0.058, 0.070, 0.36, sk.body);
        mb.addBox(0.20, -0.155, -0.61, 0.062, 0.028, 0.30, sk.accent, em, ne);
        mb.addCapsule(0.20, -0.16, -0.75, 0.20, -0.16, -0.93, 0.024, 0.024, 8, sk.trim);
        mb.addBox(0.20, -0.29, -0.63, 0.036, 0.22, 0.052, '#0F172A');
        mb.addBox(0.20, -0.24, -0.46, 0.044, 0.13, 0.065, sk.trim);
        return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
      }
      const isUsp = w.id === 'usps';
      const isDeagle = w.id === 'deagle';
      mb.addBox(0.20, -0.17, -0.57, isDeagle ? 0.062 : 0.054, isDeagle ? 0.084 : 0.072, isDeagle ? 0.38 : 0.32, sk.body);
      mb.addBox(0.20, -0.15, -0.58, isDeagle ? 0.066 : 0.058, 0.030, isDeagle ? 0.32 : 0.26, sk.accent, em, ne);
      mb.addBox(0.20, -0.25, -0.46, 0.046, 0.14, 0.07, sk.trim);
      if (isUsp) {
        mb.addCapsule(0.20, -0.16, -0.72, 0.20, -0.16, -1.01, 0.024, 0.024, 8, '#1E293B');
        mb.addBox(0.20, -0.16, -0.91, 0.054, 0.016, 0.04, sk.accent, em, ne);
      }
      mb.addBox(0.18, -0.125, -0.42, 0.012, 0.018, 0.02, '#FFFFFF', 0.8);
      mb.addBox(0.22, -0.125, -0.42, 0.012, 0.018, 0.02, '#FFFFFF', 0.8);
      mb.addBox(0.20, -0.125, -0.72, 0.012, 0.02, 0.02, '#38BDF8', 0.9);
      return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
    }

    // Extended left support arm holding rifle handguard cleanly in frame!
    addExtendedLeftArm(mb, glv, glvEm, glvNe, 0.14, -0.23, -0.76, 'rifle');

    // --- RPG-7 ---
    if (w.id === 'rpg7') {
      mb.addCapsule(0.22, -0.14, -0.18, 0.22, -0.14, -1.10, 0.048, 0.048, 10, sk.body);
      mb.addCapsule(0.22, -0.14, -0.50, 0.22, -0.14, -0.84, 0.062, 0.062, 10, '#9A4E24');
      mb.addBox(0.22, -0.14, -0.66, 0.132, 0.025, 0.24, sk.accent, em, ne);
      mb.addCapsule(0.22, -0.14, -1.10, 0.22, -0.14, -1.28, 0.052, 0.092, 10, '#4D7C0F', em * 0.25, ne);
      mb.addCapsule(0.22, -0.14, -1.28, 0.22, -0.14, -1.52, 0.092, 0.012, 10, '#4D7C0F', em * 0.25, ne);
      mb.addCapsule(0.22, -0.14, -1.26, 0.22, -0.14, -1.30, 0.098, 0.098, 10, sk.accent, em, ne);
      return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
    }

    // --- GRENADE LAUNCHER ---
    if (w.id === 'glauncher') {
      mb.addBox(0.20, -0.18, -0.52, 0.076, 0.10, 0.28, sk.body);
      mb.addCapsule(0.20, -0.19, -0.62, 0.20, -0.19, -0.82, 0.090, 0.090, 12, sk.trim);
      mb.addCapsule(0.20, -0.19, -0.70, 0.20, -0.19, -0.74, 0.096, 0.096, 12, sk.accent, em, ne);
      mb.addCapsule(0.20, -0.15, -0.80, 0.20, -0.15, -1.18, 0.044, 0.044, 10, '#1E293B');
      mb.addBox(0.20, -0.10, -0.68, 0.05, 0.04, 0.14, '#0F172A');
      return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
    }

    // --- XM1014 SHOTGUN ---
    if (w.id === 'xm1014') {
      mb.addBox(0.20, -0.18, -0.60, 0.072, 0.092, 0.44, sk.body);
      mb.addBox(0.164, -0.17, -0.60, 0.016, 0.042, 0.32, sk.accent, em, ne);
      mb.addCapsule(0.20, -0.155, -0.76, 0.20, -0.155, -1.30, 0.022, 0.022, 8, '#94A3B8');
      mb.addCapsule(0.20, -0.205, -0.76, 0.20, -0.205, -1.22, 0.020, 0.020, 8, '#475569');
      mb.addBox(0.20, -0.205, -0.88, 0.068, 0.062, 0.22, sk.trim);
      return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
    }

    // --- M249 HEAVY LMG ---
    if (w.id === 'm249') {
      mb.addBox(0.20, -0.17, -0.66, 0.095, 0.125, 0.58, sk.body);
      mb.addBox(0.15, -0.16, -0.68, 0.018, 0.055, 0.44, sk.accent, em, ne);
      mb.addBox(0.20, -0.31, -0.72, 0.115, 0.16, 0.15, '#3F6212');
      mb.addBox(0.20, -0.31, -0.72, 0.12, 0.028, 0.12, sk.accent, em, ne);
      mb.addCapsule(0.20, -0.16, -0.90, 0.20, -0.16, -1.32, 0.024, 0.024, 8, '#64748B');
      mb.addBox(0.20, -0.09, -0.68, 0.06, 0.04, 0.26, '#0F172A');
      return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
    }

    // --- RIFLES, SNIPERS & SMGS ---
    const isSniper = w.type === 'sniper';
    const isSilenced = w.id === 'm4a1s' || w.id === 'mp5';
    const isP90 = w.id === 'p90';
    const hasScope = isSniper || w.id === 'aug' || w.id === 'sg553';

    mb.addBox(0.20, -0.18, -0.62, 0.075, 0.105, isSniper ? 0.62 : 0.48, sk.body);
    mb.addBox(0.20, -0.175, -0.86, 0.068, 0.088, isP90 ? 0.24 : 0.34, sk.trim);
    mb.addBox(0.16, -0.17, -0.62, 0.016, 0.055, 0.36, sk.accent, em, ne);
    mb.addBox(0.20, -0.125, -0.64, 0.05, 0.016, 0.46, sk.accent, em, ne);
    mb.addBox(0.164, -0.17, -0.86, 0.016, 0.036, 0.26, sk.accent, em, ne);

    const barLen = isSniper ? 0.56 : isSilenced ? 0.42 : 0.30;
    const barRad = isSilenced ? 0.028 : 0.018;
    mb.addBox(0.20, -0.165, -1.00 - barLen * 0.45, barRad * 2, barRad * 2, barLen, isSilenced ? '#1E293B' : '#94A3B8');
    if (isSilenced) {
      mb.addBox(0.20, -0.165, -1.20, 0.062, 0.018, 0.04, sk.accent, em, ne);
    }
    if (!isP90) {
      mb.addBox(0.20, -0.30, -0.70, 0.046, 0.18, 0.075, '#0F172A');
      mb.addBox(0.20, -0.34, -0.70, 0.05, 0.03, 0.08, sk.accent, em * 0.7, ne);
    } else {
      mb.addBox(0.20, -0.115, -0.70, 0.06, 0.03, 0.34, sk.accent, em, ne);
    }
    if (hasScope) {
      mb.addBox(0.20, -0.08, -0.60, 0.056, 0.056, isSniper ? 0.34 : 0.22, '#0F172A');
      mb.addBox(0.20, -0.08, isSniper ? -0.77 : -0.71, 0.068, 0.068, 0.06, sk.accent, em, ne);
    } else {
      mb.addBox(0.20, -0.10, -0.58, 0.052, 0.052, 0.15, '#0F172A');
      mb.addBox(0.20, -0.095, -0.58, 0.02, 0.02, 0.02, '#38BDF8', 1.0);
    }

    return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
  }

  /* ==================== SHARED 3D PROJECTILES & EFFECTS ==================== */
  function buildCommonProps(renderer) {
    const flashMb = new MeshBuilder();
    flashMb.addOctahedron(0, 0, 0, 0.16, 0.16, 0.24, '#FEF08A', 1.0);
    flashMb.addOctahedron(0, 0, 0, 0.09, 0.09, 0.14, '#FFFFFF', 1.0);

    const tracerMb = new MeshBuilder();
    tracerMb.addBox(0, 0, 0, 0.045, 0.045, 1.0, '#FEF08A', 1.0);

    const heMb = new MeshBuilder();
    heMb.addSphere(0, 0, 0, 0.16, 0.20, 0.16, 6, 8, '#3B4A38');
    heMb.addCylinder(0, 0, 0, 0.17, 0.17, 0.06, 8, '#FACC15', 0.8);
    heMb.addBox(0, 0.21, 0, 0.09, 0.08, 0.09, '#475569');

    const flMb = new MeshBuilder();
    flMb.addCylinder(0, 0, 0, 0.11, 0.11, 0.34, 8, '#94A3B8');
    flMb.addCylinder(0, 0, 0, 0.12, 0.12, 0.09, 8, '#2563EB', 0.9);
    flMb.addBox(0, 0.20, 0, 0.08, 0.07, 0.08, '#334155');

    const smMb = new MeshBuilder();
    smMb.addCylinder(0, 0, 0, 0.10, 0.10, 0.42, 8, '#64748B');
    smMb.addCylinder(0, 0.10, 0, 0.108, 0.108, 0.05, 8, '#F8FAFC', 0.5);

    const molMb = new MeshBuilder();
    molMb.addCylinder(0, -0.05, 0, 0.12, 0.12, 0.28, 8, '#2F6E49');
    molMb.addCylinder(0, 0.16, 0, 0.05, 0.07, 0.16, 8, '#2F6E49');
    molMb.addOctahedron(0, 0.30, 0, 0.12, 0.18, 0.12, '#FB923C', 1.0);

    const rktMb = new MeshBuilder();
    rktMb.addCapsule(0, 0, -0.52, 0, 0, 0.06, 0.06, 0.06, 8, '#475569');
    rktMb.addCapsule(0, 0, 0.06, 0, 0, 0.46, 0.14, 0.015, 8, '#4D7C0F');
    rktMb.addOctahedron(0, 0, -0.62, 0.14, 0.14, 0.26, '#F97316', 1.0);

    const glMb = new MeshBuilder();
    glMb.addCapsule(0, 0, -0.13, 0, 0, 0.13, 0.09, 0.09, 8, '#FACC15', 0.7);
    glMb.addSphere(0, 0, 0.13, 0.09, 0.09, 0.11, 6, 8, '#EF4444', 0.8);

    const smokeCloudMb = new MeshBuilder();
    const puffs = [
      [0, 1.5, 0, 2.3], [-1.7, 1.2, 0.8, 1.8], [1.7, 1.3, -0.7, 1.9],
      [0.6, 1.1, 1.6, 1.7], [-0.8, 1.2, -1.6, 1.7], [0.2, 2.7, 0.3, 1.9],
      [-1.1, 2.3, -0.6, 1.5], [1.2, 2.4, 0.8, 1.5]
    ];
    puffs.forEach((p, idx) => {
      smokeCloudMb.addSphere(p[0], p[1], p[2], p[3], p[3] * 0.85, p[3], 7, 10, idx % 2 === 0 ? '#E2E8F0' : '#CBD5E1', 0.18);
    });

    const firePoolMb = new MeshBuilder();
    firePoolMb.addCylinder(0, 0.05, 0, 3.3, 3.5, 0.08, 16, '#450A0A', 0.45);
    firePoolMb.addCylinder(0, 0.09, 0, 2.4, 2.6, 0.06, 14, '#EA580C', 0.85);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = i % 3 === 0 ? 0.6 : 1.5 + (i % 2) * 0.85;
      const fx = Math.cos(a) * r;
      const fz = Math.sin(a) * r;
      const fh = 0.75 + (i % 3) * 0.32;
      firePoolMb.addOctahedron(fx, fh * 0.55, fz, 0.32, fh, 0.32, i % 2 === 0 ? '#F97316' : '#FACC15', 1.0);
    }

    const ringMb = new MeshBuilder();
    ringMb.addCylinder(0, 0.04, 0, 0.55, 0.55, 0.05, 14, '#0F172A');

    return {
      muzzleFlash: flashMb.build(renderer),
      tracer: tracerMb.build(renderer),
      grenadeHe: heMb.build(renderer),
      grenadeFlash: flMb.build(renderer),
      grenadeSmoke: smMb.build(renderer),
      grenadeMolotov: molMb.build(renderer),
      rocket: rktMb.build(renderer),
      glShell: glMb.build(renderer),
      smokeCloud: smokeCloudMb.build(renderer),
      firePool: firePoolMb.build(renderer),
      shadow: ringMb.build(renderer)
    };
  }

  return {
    buildMap,
    buildLobbyStage,
    buildSoldierRig,
    buildFirstPersonViewmodel,
    buildCommonProps
  };
})();
