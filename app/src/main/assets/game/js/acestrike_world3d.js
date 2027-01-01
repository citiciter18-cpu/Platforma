/* AceStrike 3D — 7 Tactical Arenas, Extended 3D Gloved Arms, Articulated 7 Knives, 23 Weapons & 4 CS2 Grenades */
window.AceStrikeWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;
  const Data = window.AceStrikeData;

  /* ==================== 7 DISTINCT 3D TACTICAL MAPS ==================== */
  function buildMap(renderer, mapId) {
    if (renderer && renderer.setAtmosphere) renderer.setAtmosphere({
      skyTop: '#4A7FB5', skyMid: '#9DB8C4', skyBot: '#F2C894', fogColor: '#EBCB9E',
      sunDir: [0.75, 0.5, 0.25], sunColor: '#FFD9A0', sunI: 1.25,
      fogNear: 60, fogFar: 300, fogMax: 0.66, cloudColor: '#FBEED3', cloudAmt: 0.16,
      stars: 0.0, exposure: 1.02, saturation: 1.06, detail: 0.6
    });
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

    // === BOMB SITES A & B (CLEAR OPEN TACTICAL ZONES FOR DEFUSE MODE ON ALL 7 MAPS) ===
    const SITE_COORDS = {
      arctic_bunker: { A: { x: -33, z: 12, radius: 5.8 }, B: { x: 33, z: -12, radius: 5.8 } },
      sky_office:    { A: { x: -32, z: 17, radius: 5.8 }, B: { x: 32, z: -17, radius: 5.8 } },
      jungle_temple: { A: { x: -33, z: -10, radius: 5.8 }, B: { x: 33, z: 10, radius: 5.8 } },
      volcano_fort:  { A: { x: -36, z: 0, radius: 5.8 },  B: { x: 36, z: 0, radius: 5.8 } },
      cargo_port:    { A: { x: -34, z: -18, radius: 5.8 }, B: { x: 34, z: 18, radius: 5.8 } },
      dust_citadel:  { A: { x: -36, z: 0, radius: 5.8 },  B: { x: 36, z: 0, radius: 5.8 } },
      cyber_arena:   { A: { x: -36, z: 0, radius: 5.8 },  B: { x: 36, z: 0, radius: 5.8 } }
    };
    const sites = SITE_COORDS[mapId] || SITE_COORDS.dust_citadel;

    const addBombSite = (cx, cz, letter) => {
      const col = letter === 'A' ? '#F97316' : '#38BDF8';
      const darkPad = '#1E293B';
      const r = 4.6;
      // Ground tactical pad + glowing perimeter border
      mb.addBox(cx, 0.04, cz, r * 2, 0.06, r * 2, darkPad);
      mb.addBox(cx, 0.08, cz - r, r * 2 + 0.3, 0.08, 0.34, col, 0.95);
      mb.addBox(cx, 0.08, cz + r, r * 2 + 0.3, 0.08, 0.34, col, 0.95);
      mb.addBox(cx - r, 0.08, cz, 0.34, 0.08, r * 2 + 0.3, col, 0.95);
      mb.addBox(cx + r, 0.08, cz, 0.34, 0.08, r * 2 + 0.3, col, 0.95);
      // 4 low tactical corner bollards (pure visual markers, zero movement snag)
      [[-r, -r], [r, -r], [-r, r], [r, r]].forEach(c => {
        mb.addCylinder(cx + c[0], 0.45, cz + c[1], 0.16, 0.20, 0.9, 6, '#334155');
        mb.addSphere(cx + c[0], 0.96, cz + c[1], 0.18, 0.18, 0.18, 6, 6, col, 1.0);
      });
      // Giant crisp floor letter A or B + overhead glowing marker beacon
      if (letter === 'A') {
        mb.addBox(cx - 1.0, 0.09, cz, 0.55, 0.06, 3.6, col, 0.95);
        mb.addBox(cx + 1.0, 0.09, cz, 0.55, 0.06, 3.6, col, 0.95);
        mb.addBox(cx, 0.09, cz - 1.55, 2.5, 0.06, 0.55, col, 0.95);
        mb.addBox(cx, 0.09, cz + 0.15, 2.1, 0.06, 0.5, col, 0.95);
      } else {
        mb.addBox(cx - 1.0, 0.09, cz, 0.55, 0.06, 3.6, col, 0.95);
        mb.addBox(cx + 0.85, 0.09, cz - 0.8, 0.52, 0.06, 1.55, col, 0.95);
        mb.addBox(cx + 0.95, 0.09, cz + 0.85, 0.52, 0.06, 1.65, col, 0.95);
        mb.addBox(cx, 0.09, cz - 1.55, 2.3, 0.06, 0.52, col, 0.95);
        mb.addBox(cx, 0.09, cz, 2.2, 0.06, 0.48, col, 0.95);
        mb.addBox(cx, 0.09, cz + 1.55, 2.4, 0.06, 0.52, col, 0.95);
      }
      // Floating overhead holo diamond beacon visible from across the map
      mb.addOctahedron(cx, 6.2, cz, 0.72, 1.15, 0.72, col, 1.0);
      mb.addTorus(cx, 6.2, cz, 1.25, 0.12, 16, 6, col, 0.95);
    };

    addBombSite(sites.A.x, sites.A.z, 'A');
    addBombSite(sites.B.x, sites.B.z, 'B');

    const spZ = S - 6;
    const blueSpawns = [
      { x: 0, z: -spZ }, { x: -12, z: -spZ + 1 }, { x: 12, z: -spZ + 1 }, { x: -24, z: -spZ + 4 }, { x: 24, z: -spZ + 4 }
    ];
    const redSpawns = [
      { x: 0, z: spZ }, { x: -12, z: spZ - 1 }, { x: 12, z: spZ - 1 }, { x: -24, z: spZ - 4 }, { x: 24, z: spZ - 4 }
    ];
    const waypoints = [
      { x: 0, z: -26 }, { x: -18, z: -20 }, { x: 18, z: -20 },
      { x: sites.A.x, z: sites.A.z }, { x: -9, z: -9 }, { x: 9, z: 9 }, { x: sites.B.x, z: sites.B.z },
      { x: -18, z: 20 }, { x: 18, z: 20 }, { x: 0, z: 26 },
      { x: -22, z: -8 }, { x: 22, z: 8 }, { x: 0, z: -14 }, { x: 0, z: 14 }
    ];

    return { mesh: mb.build(renderer), colliders, size: S, blueSpawns, redSpawns, waypoints, sites, map };
  }

  /* ==================== 3D LOBBY STAGE ==================== */
  function buildLobbyStage(renderer) {
    if (renderer && renderer.setAtmosphere) renderer.setAtmosphere({
      skyTop: '#4A7FB5', skyMid: '#9DB8C4', skyBot: '#F2C894', fogColor: '#EBCB9E',
      sunDir: [0.75, 0.5, 0.25], sunColor: '#FFD9A0', sunI: 1.25,
      fogNear: 70, fogFar: 320, fogMax: 0.6, cloudColor: '#FBEED3', cloudAmt: 0.16,
      stars: 0.0, exposure: 1.02, saturation: 1.06, detail: 0.6
    });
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

  /* ==================== CLASSIC WEAPON DETAIL PASSES (FP + soldier rigs) ==================== */
  function addFpWeaponDetails(mb, w, sk, em, ne) {
    const dk = '#0B0F16', dk2 = '#151A21', st = '#8A93A0';
    const acc = sk.accent || '#C9A45C', trim = sk.trim || '#3E454B';
    function seg(x1, y1, z1, x2, y2, z2, r, c, e) { mb.addCapsule(x1, y1, z1, x2, y2, z2, r, r, 6, c, e || 0, ne); }
    function pin(x, y, z, r) { mb.addSphere(x, y, z, r || 0.006, r || 0.006, 0.006, 5, 6, acc, Math.max(em, 0.35), ne); }
    function addGrip(gz) {
      seg(0.20, -0.222, gz, 0.20, -0.345, gz + 0.038, 0.027, trim, 0);
      for (let i = 0; i < 3; i++) mb.addBox(0.20, -0.272 - i * 0.030, gz + 0.010 + i * 0.009, 0.056, 0.010, 0.052, dk);
      pin(0.232, -0.265, gz + 0.012, 0.005); pin(0.168, -0.265, gz + 0.012, 0.005);
    }
    function addTrigger() {
      seg(0.20, -0.232, -0.498, 0.20, -0.272, -0.548, 0.007, trim, 0);
      seg(0.20, -0.272, -0.548, 0.20, -0.232, -0.568, 0.007, trim, 0);
      mb.addBox(0.20, -0.245, -0.535, 0.012, 0.036, 0.010, dk);
    }
    function addStockRear() {
      mb.addBox(0.20, -0.192, -0.328, 0.056, 0.082, 0.150, trim);
      mb.addBox(0.20, -0.192, -0.250, 0.062, 0.104, 0.020, dk2);
      mb.addBox(0.20, -0.143, -0.330, 0.052, 0.018, 0.105, acc, em * 0.6, ne);
      mb.addBox(0.20, -0.232, -0.300, 0.050, 0.014, 0.070, dk);
    }

    if (w.type === 'pistol') {
      const cx = 0.20;
      [-0.029, 0.029].forEach(dx => mb.addBox(cx + dx, -0.265, -0.46, 0.007, 0.098, 0.054, trim));
      for (let i = 0; i < 3; i++) mb.addBox(cx, -0.235 - i * 0.028, -0.498, 0.053, 0.009, 0.010, dk);
      mb.addBox(cx, -0.326, -0.46, 0.053, 0.014, 0.070, dk2);
      [-0.032, 0.032].forEach(dx => { pin(cx + dx, -0.205, -0.50); pin(cx + dx, -0.200, -0.60, 0.005); pin(cx + dx, -0.278, -0.47, 0.005); });
      seg(cx, -0.225, -0.495, cx, -0.255, -0.548, 0.006, trim, 0);
      seg(cx, -0.255, -0.548, cx, -0.225, -0.562, 0.006, trim, 0);
      mb.addBox(cx, -0.240, -0.532, 0.012, 0.034, 0.010, dk);
      for (let i = 0; i < 3; i++) mb.addBox(cx, -0.220, -0.615 - i * 0.045, 0.037, 0.013, 0.020, dk2);
      seg(cx, -0.163, -0.712, cx, -0.163, -0.756, 0.025, trim, 0);
      mb.addBox(cx, -0.163, w.id === 'usps' ? -0.760 : -0.758, 0.020, 0.020, 0.008, dk);
      mb.addBox(cx, -0.130, -0.432, 0.020, 0.028, 0.022, trim);
      for (let i = 0; i < 4; i++) mb.addBox(cx, -0.118, -0.445 - i * 0.020, 0.058, 0.010, 0.009, dk);
      mb.addBox(cx + 0.020, -0.122, -0.500, 0.014, 0.010, 0.045, acc, em, ne);
      if (w.id === 'revolver') {
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          seg(cx + Math.cos(a) * 0.030, -0.16 + Math.sin(a) * 0.030, -0.52, cx + Math.cos(a) * 0.030, -0.16 + Math.sin(a) * 0.030, -0.58, 0.004, dk, 0);
        }
        mb.addBox(cx, -0.110, -0.55, 0.030, 0.012, 0.13, trim);
        seg(cx, -0.195, -0.62, cx, -0.195, -0.72, 0.007, st, 0);
      }
      if (w.id === 'tec9') {
        [-0.79, -0.85, -0.91].forEach(z => [-0.025, 0.025].forEach(dx => mb.addSphere(cx + dx, -0.16, z, 0.006, 0.006, 0.006, 5, 6, dk)));
        mb.addSphere(cx, -0.112, -0.50, 0.013, 0.013, 0.013, 6, 8, acc, em, ne);
        for (let i = 0; i < 4; i++) mb.addBox(cx, -0.235 - i * 0.045, -0.63, 0.045, 0.012, 0.058, dk2);
      }
      if (w.id === 'usps') {
        [-0.83, -0.92, -1.00].forEach(z => seg(cx, -0.16, z, cx, -0.16, z + 0.035, 0.029, dk2, 0));
        mb.addBox(cx, -0.16, -1.015, 0.022, 0.022, 0.008, dk);
      }
      if (w.id === 'deagle') {
        [-0.036, 0.036].forEach(dx => [-0.62, -0.68].forEach(z => mb.addBox(cx + dx, -0.170, z, 0.007, 0.032, 0.020, dk)));
        mb.addBox(cx, -0.110, -0.62, 0.020, 0.012, 0.30, trim);
      }
      return;
    }

    if (w.id === 'rpg7') {
      const x = 0.22;
      [-0.34, -0.52, -0.70, -0.88].forEach(z => seg(x, -0.14, z, x, -0.14, z + 0.035, 0.053, dk2, 0));
      [-0.42, -0.62].forEach(z => {
        mb.addBox(x, -0.208, z, 0.052, 0.052, 0.036, trim);
        mb.addBox(x, -0.238, z, 0.056, 0.010, 0.038, dk);
      });
      seg(x, -0.092, -0.98, x, -0.068, -0.98, 0.006, dk, 0);
      mb.addBox(x, -0.098, -0.30, 0.032, 0.038, 0.050, dk2);
      [-0.058, 0.058].forEach(dx => { mb.addSphere(x + dx, -0.14, -0.55, 0.009, 0.009, 0.009, 5, 6, acc, em, ne); mb.addSphere(x + dx, -0.14, -0.95, 0.009, 0.009, 0.009, 5, 6, acc, em, ne); });
      seg(x, -0.14, -1.16, x, -0.14, -1.205, 0.101, trim, 0);
      seg(x, -0.14, -1.29, x, -0.14, -1.335, 0.087, dk2, 0);
      return;
    }

    if (w.id === 'glauncher') {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        seg(0.20 + Math.cos(a) * 0.092, -0.19 + Math.sin(a) * 0.092, -0.66, 0.20 + Math.cos(a) * 0.092, -0.19 + Math.sin(a) * 0.092, -0.78, 0.008, trim, 0);
      }
      mb.addSphere(0.20, -0.19, -1.185, 0.070, 0.070, 0.012, 8, 10, dk);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        mb.addSphere(0.20 + Math.cos(a) * 0.045, -0.19 + Math.sin(a) * 0.045, -1.192, 0.010, 0.010, 0.008, 5, 6, '#05070A');
      }
      seg(0.20, -0.095, -0.82, 0.20, -0.062, -0.95, 0.006, dk, 0);
      pin(0.242, -0.180, -0.66); pin(0.242, -0.180, -0.46, 0.005); pin(0.158, -0.180, -0.66);
      addGrip(-0.445); addStockRear();
      return;
    }

    if (w.id === 'xm1014') {
      for (let i = 0; i < 5; i++) [-0.037, 0.037].forEach(dx => mb.addBox(0.20 + dx, -0.155, -0.82 - i * 0.09, 0.007, 0.020, 0.035, dk));
      mb.addSphere(0.20, -0.120, -1.28, 0.009, 0.009, 0.009, 6, 8, acc, Math.max(em, 0.5), ne);
      pin(0.242, -0.180, -0.62); pin(0.242, -0.180, -0.46, 0.005); pin(0.158, -0.180, -0.62);
      mb.addBox(0.20, -0.240, -0.55, 0.042, 0.012, 0.12, dk);
      for (let i = 0; i < 3; i++) mb.addBox(0.20, -0.205, -0.815 - i * 0.055, 0.074, 0.068, 0.012, dk2);
      addGrip(-0.44); addTrigger(); addStockRear();
      return;
    }

    if (w.id === 'm249') {
      for (let i = 0; i < 6; i++) mb.addBox(0.20, -0.220, -0.56 - i * 0.05, 0.078, 0.016, 0.028, i % 2 ? trim : acc, i % 2 ? 0 : em, ne);
      pin(0.252, -0.285, -0.66); pin(0.252, -0.285, -0.78, 0.005); pin(0.148, -0.285, -0.72);
      for (let i = 0; i < 4; i++) mb.addBox(0.20, -0.042, -0.55 - i * 0.07, 0.062, 0.014, 0.022, dk);
      for (let i = 0; i < 4; i++) [-0.050, 0.050].forEach(dx => mb.addBox(0.20 + dx, -0.165, -0.96 - i * 0.07, 0.007, 0.026, 0.034, dk));
      seg(0.20, -0.205, -0.92, 0.20, -0.205, -1.16, 0.016, st, 0);
      seg(0.20, -0.200, -1.05, 0.115, -0.335, -1.15, 0.008, trim, 0);
      seg(0.20, -0.200, -1.05, 0.285, -0.335, -1.15, 0.008, trim, 0);
      addGrip(-0.46); addStockRear();
      return;
    }

    // Rifles, snipers, SMGs, P90
    const isSniper = w.type === 'sniper';
    const isSil = w.id === 'm4a1s' || w.id === 'mp5';
    const hasScope = isSniper || w.id === 'aug' || w.id === 'sg553';
    mb.addBox(0.20, -0.104, -0.66, 0.058, 0.012, 0.66, dk2);
    for (let i = 0; i < 8; i++) mb.addBox(0.20, -0.096, -0.40 - i * 0.075, 0.060, 0.006, 0.020, dk);
    [-0.041, 0.041].forEach(dx => mb.addBox(0.20 + dx, -0.175, -0.87, 0.008, 0.024, 0.32, trim));
    for (let i = 0; i < 5; i++) [-0.038, 0.038].forEach(dx => mb.addBox(0.20 + dx, -0.160, -0.74 - i * 0.06, 0.006, 0.018, 0.032, dk));
    [-0.0415, 0.0415].forEach(dx => { pin(0.20 + dx, -0.170, -0.48); pin(0.20 + dx, -0.170, -0.52, 0.005); pin(0.20 + dx, -0.175, -0.72); });
    mb.addBox(0.239, -0.175, -0.60, 0.008, 0.045, 0.13, dk);
    mb.addBox(0.244, -0.175, -0.545, 0.006, 0.018, 0.035, acc, em, ne);
    mb.addBox(0.20, -0.152, -0.368, 0.064, 0.018, 0.028, trim);
    mb.addSphere(0.235, -0.152, -0.368, 0.009, 0.009, 0.009, 5, 6, dk2);
    mb.addSphere(0.165, -0.152, -0.368, 0.009, 0.009, 0.009, 5, 6, dk2);
    addGrip(-0.445); addTrigger(); addStockRear();
    if (w.id !== 'p90') {
      mb.addBox(0.20, -0.398, -0.70, 0.054, 0.018, 0.084, dk2);
      mb.addBox(0.225, -0.315, -0.70, 0.007, 0.055, 0.040, acc, em * 0.7, ne);
    }
    const mz = isSil ? -1.36 : isSniper ? -1.49 : -1.25;
    const brad = isSil ? 0.033 : 0.023;
    mb.addBox(0.20, -0.145, -1.08, 0.040, 0.040, 0.060, dk2);
    if (!isSil && w.id !== 'p90') {
      seg(0.20, -0.132, -1.10, 0.20, -0.098, -1.10, 0.006, trim, 0);
      [-0.028, 0.028].forEach(dx => mb.addBox(0.20 + dx, -0.115, -1.10, 0.008, 0.030, 0.012, trim));
    }
    [-0.02, -0.065, -0.11].forEach(dzo => seg(0.20, -0.165, mz + dzo + 0.030, 0.20, -0.165, mz + dzo - 0.010, brad, trim, 0));
    mb.addBox(0.20, -0.165, mz - 0.135, 0.020, 0.020, 0.008, dk);
    if (isSil) {
      [-1.08, -1.20, -1.32].forEach(z => seg(0.20, -0.165, z, 0.20, -0.165, z + 0.040, 0.032, dk2, 0));
      mb.addBox(0.20, -0.165, -1.398, 0.024, 0.024, 0.008, dk);
    }
    if (isSniper) {
      seg(0.20, -0.190, -1.32, 0.110, -0.330, -1.41, 0.007, trim, 0);
      seg(0.20, -0.190, -1.32, 0.290, -0.330, -1.41, 0.007, trim, 0);
      seg(0.235, -0.165, -0.52, 0.268, -0.142, -0.50, 0.009, st, 0);
      mb.addSphere(0.272, -0.140, -0.498, 0.013, 0.013, 0.013, 6, 8, dk2);
      [-0.013, 0.013].forEach(dx => seg(0.20 + dx, -0.145, -1.05, 0.20 + dx, -0.145, -1.42, 0.004, dk, 0));
    }
    if (hasScope) {
      const fz = isSniper ? -0.78 : -0.69;
      seg(0.20, -0.080, fz, 0.20, -0.080, fz + 0.045, 0.037, dk2, 0);
      seg(0.20, -0.080, -0.495, 0.20, -0.080, -0.45, 0.037, dk2, 0);
      seg(0.20, -0.045, -0.60, 0.20, -0.018, -0.60, 0.016, trim, 0);
      mb.addSphere(0.248, -0.080, -0.60, 0.015, 0.015, 0.015, 6, 8, trim);
      mb.addSphere(0.20, -0.080, fz - 0.004, 0.042, 0.042, 0.010, 8, 10, acc, em, ne);
      mb.addSphere(0.20, -0.080, -0.446, 0.034, 0.034, 0.010, 8, 10, dk);
    } else if (w.id !== 'p90') {
      [-0.034, 0.034].forEach(dx => mb.addBox(0.20 + dx, -0.075, -0.58, 0.010, 0.052, 0.032, dk2));
      mb.addBox(0.20, -0.078, -0.652, 0.040, 0.034, 0.010, acc, em, ne);
    }
    if (w.id === 'p90') {
      for (let i = 0; i < 4; i++) [-0.045, 0.045].forEach(dx => mb.addBox(0.20 + dx, -0.150, -0.60 - i * 0.09, 0.007, 0.024, 0.040, dk));
      seg(0.20, -0.220, -0.48, 0.20, -0.330, -0.45, 0.024, trim, 0);
      mb.addBox(0.20, -0.104, -0.68, 0.045, 0.010, 0.10, dk);
    }
    if (w.id === 'aug' || w.id === 'sg553') {
      seg(0.20, -0.220, -0.88, 0.20, -0.288, -0.905, 0.020, trim, 0);
      for (let i = 0; i < 3; i++) mb.addBox(0.20, -0.245 - i * 0.018, -0.89 - i * 0.004, 0.044, 0.008, 0.038, dk);
    }
  }

  function addSoldierWeaponDetails(mb, wDef, sk, wEm, wNeonFlag, len) {
    const dk = '#0B0F16', dk2 = '#151A21';
    const acc = sk.accent, trim = sk.trim;
    function seg(z1, z2, r, y, c) { mb.addCapsule(0.10, y || 1.36, z1, 0.10, y || 1.36, z2, r, r, 6, c, 0, wNeonFlag); }
    mb.addBox(0.10, 1.425, 0.62, 0.065, 0.018, len * 0.50, dk2);
    for (let i = 0; i < 5; i++) mb.addBox(0.10, 1.438, 0.42 + i * 0.09, 0.067, 0.008, 0.025, dk);
    [-0.057, 0.057].forEach(dx => {
      mb.addBox(0.10 + dx, 1.34, 0.60, 0.008, 0.070, len * 0.42, trim);
      mb.addSphere(0.10 + dx * 1.08, 1.34, 0.50, 0.010, 0.010, 0.010, 5, 6, acc, wEm, wNeonFlag);
    });
    for (let i = 0; i < 4; i++) [-0.030, 0.030].forEach(dx => mb.addBox(0.10 + dx, 1.36, 0.92 + i * 0.09, 0.010, 0.025, 0.035, dk));
    const bz = 0.62 + len * 0.78;
    seg(bz - 0.05, bz + 0.01, 0.030, 1.36, trim);
    mb.addBox(0.10, 1.36, bz + 0.015, 0.025, 0.025, 0.012, dk);
    if (wDef.type === 'pistol') {
      for (let i = 0; i < 3; i++) [-0.056, 0.056].forEach(dx => mb.addBox(0.10 + dx, 1.34, 0.52 + i * 0.045, 0.008, 0.072, 0.015, dk));
      for (let i = 0; i < 3; i++) mb.addBox(0.10, 1.20 - i * 0.035, 0.50, 0.090, 0.010, 0.060, dk);
    } else {
      mb.addBox(0.10, 1.32, 0.285, 0.095, 0.150, 0.020, dk);
      mb.addBox(0.10, 1.062, 0.68, 0.072, 0.020, 0.100, dk2);
      mb.addBox(0.10, 1.24, 0.86, 0.055, 0.060, 0.045, trim);
    }
    if (wDef.type === 'sniper') {
      seg(0.48, 0.525, 0.038, 1.48, dk2); seg(0.75, 0.795, 0.038, 1.48, dk2);
      mb.addBox(0.10, 1.545, 0.62, 0.045, 0.045, 0.060, trim);
      mb.addCapsule(0.10, 1.30, 1.25, 0.00, 1.02, 1.38, 0.012, 0.012, 6, trim);
      mb.addCapsule(0.10, 1.30, 1.25, 0.20, 1.02, 1.38, 0.012, 0.012, 6, trim);
    }
    if (wDef.id === 'm4a1s' || wDef.id === 'mp5') [0.95, 1.08, 1.21].forEach(z => seg(z, z + 0.045, 0.035, 1.36, dk2));
    if (wDef.id === 'rpg7') { seg(1.28, 1.33, 0.100, 1.36, trim); seg(1.42, 1.47, 0.070, 1.36, dk2); [0.55, 0.75, 0.95].forEach(z => seg(z, z + 0.035, 0.056, 1.36, dk2)); }
    if (wDef.id === 'm249') for (let i = 0; i < 5; i++) mb.addBox(0.10, 1.425, 0.50 + i * 0.07, 0.080, 0.016, 0.030, i % 2 ? trim : acc, i % 2 ? 0 : wEm, wNeonFlag);
    if (wDef.id === 'xm1014') {
      mb.addSphere(0.10, 1.425, bz - 0.02, 0.012, 0.012, 0.012, 6, 8, acc, wEm, wNeonFlag);
      [0.85, 0.95, 1.05].forEach(z => mb.addBox(0.10, 1.36, z, 0.115, 0.095, 0.020, dk));
    }
  }

  function buildSoldierRig(renderer, charSkinOrTeam, weaponId, weaponSkinId) {
    let suit, armor, accent, visor, headType, neonVisor;
    if (charSkinOrTeam === 'blue_bot') {
      suit = '#232E3A'; armor = '#17181A'; accent = '#5D7F9E'; visor = '#7FA8B8'; headType = 'helmet'; neonVisor = false;
    } else if (charSkinOrTeam === 'red_bot') {
      suit = '#2E1410'; armor = '#4A1E18'; accent = '#B8523A'; visor = '#D9A08A'; headType = 'helmet'; neonVisor = false;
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
    for (let pzI = -1; pzI <= 1; pzI++) {
      bodyMb.addBox(pzI * 0.17, 1.30, 0.245, 0.13, 0.20, 0.07, armor);
      bodyMb.addBox(pzI * 0.17, 1.30, 0.285, 0.13, 0.05, 0.02, accent, neonVisor ? 0.6 : 0.15);
    }
    bodyMb.addBox(0.42, 1.74, 0, 0.20, 0.05, 0.26, accent, neonVisor ? 1.1 : 0.25);
    bodyMb.addBox(0, 1.58, -0.38, 0.34, 0.30, 0.10, suit);
    bodyMb.addCapsule(0.16, 1.66, -0.30, 0.20, 2.18, -0.36, 0.012, 0.008, 5, '#0F172A');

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
      bodyMb.addBox(0, 1.97, 0.25, 0.24, 0.06, 0.04, visor, neonVisor ? 0.9 : 0.3);
    } else {
      bodyMb.addSphere(0, 1.95, 0, 0.24, 0.25, 0.25, 8, 12, armor);
      bodyMb.addBox(0, 2.06, 0.02, 0.46, 0.14, 0.46, suit);
      bodyMb.addBox(0, 1.97, 0.22, 0.34, 0.12, 0.09, visor, neonVisor ? 0.95 : 0.3);
      bodyMb.addBox(0, 1.82, 0.20, 0.24, 0.12, 0.10, '#0F172A');
      bodyMb.addBox(-0.20, 1.98, 0.16, 0.10, 0.08, 0.16, suit);
      bodyMb.addBox(0.20, 1.98, 0.16, 0.10, 0.08, 0.16, suit);
      bodyMb.addBox(0, 2.02, -0.22, 0.22, 0.14, 0.10, '#0F172A');
      bodyMb.addBox(0, 2.14, 0.05, 0.30, 0.05, 0.30, armor);
      if (headType === 'cyber') bodyMb.addBox(0, 2.15, 0.0, 0.08, 0.10, 0.44, visor, neonVisor ? 0.9 : 0.25);
    }

    bodyMb.addCapsule(-0.42, 1.48, 0.04, -0.22, 1.24, 0.36, 0.11, 0.09, 7, suit);
    bodyMb.addCapsule(-0.22, 1.24, 0.36, 0.02, 1.32, 0.62, 0.09, 0.08, 7, armor);
    bodyMb.addCapsule(0.42, 1.48, 0.04, 0.28, 1.26, 0.32, 0.11, 0.09, 7, suit);
    bodyMb.addCapsule(0.28, 1.26, 0.32, 0.16, 1.30, 0.50, 0.09, 0.08, 7, armor);

    const wDef = Data.getWeaponById(weaponId || 'm4a1');
    const sk = Data.getResolvedWeaponPalette(wDef.id, weaponSkinId || wDef.defaultSkin);
    const wEm = sk.neon ? 0.95 : (sk.isClassic ? 0.06 : 0.14);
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

    addSoldierWeaponDetails(bodyMb, wDef, sk, wEm, wNeonFlag, len);

    const legLMb = new MeshBuilder();
    legLMb.addCapsule(-0.18, 0.88, 0, -0.18, 0.44, 0.02, 0.12, 0.10, 7, suit);
    legLMb.addCapsule(-0.18, 0.44, 0.02, -0.18, 0.10, 0, 0.10, 0.09, 7, armor);
    legLMb.addBox(-0.18, 0.08, 0.06, 0.17, 0.14, 0.28, '#0F172A');
    legLMb.addBox(-0.18, 0.44, 0.13, 0.16, 0.18, 0.08, armor);

    const legRMb = new MeshBuilder();
    legRMb.addCapsule(0.18, 0.88, 0, 0.18, 0.44, 0.02, 0.12, 0.10, 7, suit);
    legRMb.addCapsule(0.18, 0.44, 0.02, 0.18, 0.10, 0, 0.10, 0.09, 7, armor);
    legRMb.addBox(0.18, 0.08, 0.06, 0.17, 0.14, 0.28, '#0F172A');
    legRMb.addBox(0.18, 0.44, 0.13, 0.16, 0.18, 0.08, armor);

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
    // Long extended tactical forearm flowing cleanly from lower-right into wrist
    const shX = hx + 0.30, shY = hy - 0.28, shZ = hz + 0.68;
    const wrX = hx + 0.036, wrY = hy - 0.044, wrZ = hz + 0.095;
    mb.addCapsule(shX, shY, shZ, wrX, wrY, wrZ, 0.062, 0.044, 10, sleeve);
    // Double glowing tactical cuff straps around forearm & wrist
    const lerpPt = (t) => [shX + (wrX - shX) * t, shY + (wrY - shY) * t, shZ + (wrZ - shZ) * t];
    const c1a = lerpPt(0.58), c1b = lerpPt(0.65);
    const c2a = lerpPt(0.76), c2b = lerpPt(0.84);
    mb.addCapsule(c1a[0], c1a[1], c1a[2], c1b[0], c1b[1], c1b[2], 0.052, 0.050, 10, glv.accent, glvEm, glvNe);
    mb.addCapsule(c2a[0], c2a[1], c2a[2], c2b[0], c2b[1], c2b[2], 0.048, 0.046, 10, glv.trim, glvEm * 0.4, glvNe);
    // Мышца предплечья: мягкие эллипсоиды вместо идеальной трубы + третья полоса манжеты
    const mA = lerpPt(0.30), mB = lerpPt(0.52);
    mb.addSphere(mA[0], mA[1], mA[2], 0.068, 0.068, 0.068, 8, 10, sleeve);
    mb.addSphere(mB[0], mB[1], mB[2], 0.056, 0.056, 0.056, 8, 10, sleeve);
    const c3a = lerpPt(0.85), c3b = lerpPt(0.89);
    mb.addCapsule(c3a[0], c3a[1], c3a[2], c3b[0], c3b[1], c3b[2], 0.0465, 0.0455, 10, glv.accent, glvEm, glvNe);
    // Smooth glove wrist transition into palm
    mb.addCapsule(wrX, wrY, wrZ, hx + 0.012, hy - 0.012, hz + 0.036, 0.044, 0.039, 9, glv.main);

    // Sleek Sculpted Armored Tactical Glove Palm & Knuckle Guard
    mb.addBox(hx + 0.008, hy - 0.008, hz + 0.010, 0.066, 0.072, 0.080, glv.main);
    // Armored knuckle shell neatly seated on back of hand
    mb.addBox(hx + 0.014, hy + 0.002, hz - 0.018, 0.056, 0.060, 0.024, glv.trim, glvEm * 0.35, glvNe);
    // 4 neatly aligned raised armored knuckle studs matching finger spacing
    for (let k = 0; k < 4; k++) {
      mb.addSphere(hx + 0.012, hy + 0.026 - k * 0.018, hz - 0.030, 0.009, 0.009, 0.009, 6, 6, glv.accent, glvEm, glvNe);
      // Бронепластина на каждой костяшке под шипом
      mb.addBox(hx + 0.013, hy + 0.026 - k * 0.018, hz - 0.029, 0.021, 0.0145, 0.011, glv.trim, glvEm * 0.30, glvNe);
    }
    // Скульптурная ладонь: эллипсоид тыльной стороны поверх бокса + холм большого пальца + холмы пальцев
    mb.addSphere(hx + 0.010, hy - 0.004, hz - 0.010, 0.037, 0.041, 0.043, 9, 11, glv.main);
    mb.addSphere(hx - 0.020, hy + 0.004, hz + 0.018, 0.023, 0.029, 0.027, 8, 10, glv.trim);
    for (let k = 0; k < 4; k++) {
      mb.addSphere(hx + 0.004, hy + 0.026 - k * 0.018, hz - 0.018, 0.017, 0.0155, 0.017, 7, 9, glv.main);
    }

    // 5 Individually Sculpted Gloved Fingers aligned snugly to grip pose!
    if (gripMode === 'karambit') {
      // Index finger threaded straight through vertical Karambit finger ring at [hx-0.022, hy+0.036, hz-0.026]!
      const rx = hx - 0.022, ry = hy + 0.036, rz = hz - 0.026;
      mb.addCapsule(hx + 0.008, hy + 0.026, hz - 0.012, rx, ry, rz + 0.012, 0.013, 0.0115, 7, glv.main);
      mb.addCapsule(rx, ry, rz + 0.012, rx - 0.006, ry - 0.006, rz - 0.020, 0.0115, 0.010, 7, glv.trim);
      // Lower 3 fingers curled cleanly along the curved karambit handle
      for (let f = 1; f < 4; f++) {
        const fy = hy + 0.026 - f * 0.018;
        mb.addCapsule(hx + 0.008, fy, hz - 0.024, hx - 0.032, fy - 0.002, hz - 0.032, 0.012, 0.0105, 6, glv.main);
        mb.addCapsule(hx - 0.032, fy - 0.002, hz - 0.032, hx - 0.020, fy - 0.008, hz - 0.002, 0.0105, 0.009, 6, glv.trim);
      }
      // Кончики согнутых пальцев и сустава указательного у кольца
      for (let f = 1; f < 4; f++) {
        const fy = hy + 0.026 - f * 0.018;
        mb.addSphere(hx - 0.020, fy - 0.008, hz - 0.002, 0.0105, 0.010, 0.0105, 6, 8, glv.trim);
        mb.addSphere(hx - 0.032, fy - 0.002, hz - 0.032, 0.012, 0.011, 0.012, 6, 8, glv.main);
      }
      mb.addSphere(hx - 0.006, ry - 0.006, rz - 0.020, 0.011, 0.0105, 0.011, 6, 8, glv.trim);
      // Thumb bracing upper-left curve of the handle
      mb.addCapsule(hx - 0.016, hy + 0.016, hz + 0.018, hx - 0.038, hy + 0.034, hz - 0.016, 0.0135, 0.011, 6, glv.trim);
    } else if (gripMode === 'knife') {
      // Tight, realistic 4-finger wrap directly around the knife handle at (hx - 0.018, hy, hz - 0.012)!
      for (let f = 0; f < 4; f++) {
        const fy = hy + 0.026 - f * 0.018;
        mb.addCapsule(hx + 0.010, fy, hz - 0.024, hx - 0.034, fy + 0.002, hz - 0.026, 0.0125, 0.011, 7, glv.main);
        mb.addCapsule(hx - 0.034, fy + 0.002, hz - 0.026, hx - 0.022, fy - 0.003, hz + 0.004, 0.011, 0.0095, 7, glv.trim);
      }
      // Кончики и суставы пальцев — округлые торцы вместо плоских срезов капсул
      for (let f = 0; f < 4; f++) {
        const fy = hy + 0.026 - f * 0.018;
        mb.addSphere(hx - 0.022, fy - 0.003, hz + 0.004, 0.011, 0.0105, 0.011, 6, 8, glv.trim);
        mb.addSphere(hx - 0.034, fy + 0.002, hz - 0.026, 0.0125, 0.0115, 0.0125, 6, 8, glv.main);
      }
      mb.addSphere(hx - 0.032, hy + 0.040, hz - 0.014, 0.0115, 0.0105, 0.0115, 6, 8, glv.trim);
      // Thumb resting firmly along the bolster/upper handle side
      mb.addCapsule(hx - 0.014, hy + 0.018, hz + 0.022, hx - 0.032, hy + 0.040, hz - 0.014, 0.0135, 0.011, 7, glv.trim);
    } else if (gripMode === 'he' || gripMode === 'flash' || gripMode === 'smoke' || gripMode === 'molotov') {
      // Realistic CS2 grenade canister wrap
      const span = gripMode === 'he' ? 0.044 : gripMode === 'flash' ? 0.036 : 0.040;
      for (let f = 0; f < 4; f++) {
        const fy = hy + 0.026 - f * 0.018;
        mb.addCapsule(hx + 0.012, fy, hz - 0.024, hx - span, fy + 0.003, hz - 0.038, 0.0125, 0.011, 6, glv.main);
        mb.addCapsule(hx - span, fy + 0.003, hz - 0.038, hx - span * 0.52, fy - 0.006, hz - 0.010, 0.011, 0.0095, 6, glv.trim);
      }
      if (gripMode === 'he') {
        mb.addCapsule(hx + 0.030, hy + 0.014, hz + 0.010, hx + 0.042, hy + 0.054, hz - 0.026, 0.014, 0.012, 6, glv.accent, glvEm * 0.5, glvNe);
      } else if (gripMode === 'smoke') {
        mb.addCapsule(hx - 0.004, hy + 0.024, hz + 0.018, hx - 0.044, hy + 0.034, hz - 0.010, 0.014, 0.0115, 6, glv.trim);
      } else {
        mb.addCapsule(hx - 0.014, hy + 0.022, hz + 0.018, hx - 0.042, hy + 0.038, hz - 0.018, 0.014, 0.0115, 6, glv.trim);
      }
    } else {
      // Gun pistol-grip fingers + extended trigger finger
      mb.addCapsule(hx - 0.006, hy + 0.022, hz - 0.028, hx - 0.010, hy + 0.026, hz - 0.084, 0.012, 0.010, 6, glv.trim);
      for (let f = 1; f < 4; f++) {
        const fy = hy + 0.024 - f * 0.018;
        mb.addCapsule(hx + 0.010, fy, hz - 0.026, hx - 0.032, fy, hz - 0.040, 0.012, 0.0105, 6, glv.main);
      }
      mb.addCapsule(hx - 0.022, hy + 0.020, hz + 0.006, hx - 0.030, hy + 0.032, hz - 0.032, 0.0135, 0.011, 6, glv.trim);
    }
  }

  function addExtendedLeftArm(mb, glv, glvEm, glvNe, hx, hy, hz, pose) {
    const sleeve = glv.sleeve || glv.main;
    const shX = hx - 0.30, shY = hy - 0.28, shZ = hz + 0.66;
    const wrX = hx - 0.038, wrY = hy - 0.042, wrZ = hz + 0.092;
    mb.addCapsule(shX, shY, shZ, wrX, wrY, wrZ, 0.060, 0.043, 10, sleeve);
    const lerpPt = (t) => [shX + (wrX - shX) * t, shY + (wrY - shY) * t, shZ + (wrZ - shZ) * t];
    const c1a = lerpPt(0.58), c1b = lerpPt(0.65);
    const c2a = lerpPt(0.76), c2b = lerpPt(0.84);
    mb.addCapsule(c1a[0], c1a[1], c1a[2], c1b[0], c1b[1], c1b[2], 0.051, 0.049, 10, glv.accent, glvEm, glvNe);
    mb.addCapsule(c2a[0], c2a[1], c2a[2], c2b[0], c2b[1], c2b[2], 0.047, 0.045, 10, glv.trim, glvEm * 0.4, glvNe);
    // Мышца предплечья и третья полоса манжеты
    const lmA = lerpPt(0.32), lmB = lerpPt(0.54);
    mb.addSphere(lmA[0], lmA[1], lmA[2], 0.066, 0.066, 0.066, 8, 10, sleeve);
    mb.addSphere(lmB[0], lmB[1], lmB[2], 0.055, 0.055, 0.055, 8, 10, sleeve);
    const lc3a = lerpPt(0.85), lc3b = lerpPt(0.89);
    mb.addCapsule(lc3a[0], lc3a[1], lc3a[2], lc3b[0], lc3b[1], lc3b[2], 0.0455, 0.0445, 10, glv.accent, glvEm, glvNe);
    mb.addCapsule(wrX, wrY, wrZ, hx - 0.010, hy - 0.010, hz + 0.034, 0.043, 0.038, 9, glv.main);

    // Gloved left palm & neatly aligned armored knuckle plate
    mb.addBox(hx - 0.006, hy - 0.006, hz + 0.010, 0.064, 0.068, 0.078, glv.main);
    mb.addBox(hx - 0.012, hy + 0.002, hz - 0.016, 0.054, 0.056, 0.022, glv.trim, glvEm * 0.35, glvNe);
    for (let k = 0; k < 4; k++) {
      mb.addSphere(hx - 0.010, hy + 0.024 - k * 0.017, hz - 0.028, 0.0085, 0.0085, 0.0085, 6, 6, glv.accent, glvEm, glvNe);
      mb.addBox(hx - 0.011, hy + 0.024 - k * 0.017, hz - 0.027, 0.020, 0.0135, 0.010, glv.trim, glvEm * 0.30, glvNe);
    }
    // Скульптурная тыльная сторона ладони и холм большого пальца
    mb.addSphere(hx - 0.008, hy - 0.002, hz - 0.008, 0.035, 0.039, 0.041, 9, 11, glv.main);
    mb.addSphere(hx + 0.018, hy + 0.004, hz + 0.016, 0.021, 0.027, 0.025, 8, 10, glv.trim);

    if (pose === 'lighter') {
      // Fingers cupping open metal lighter
      for (let f = 0; f < 3; f++) {
        const fy = hy + 0.014 - f * 0.017;
        mb.addCapsule(hx + 0.008, fy, hz - 0.020, hx + 0.040, fy + 0.003, hz - 0.024, 0.0115, 0.0095, 6, glv.main);
      }
      mb.addCapsule(hx + 0.012, hy + 0.028, hz + 0.010, hx + 0.044, hy + 0.048, hz - 0.012, 0.013, 0.011, 6, glv.trim);
    } else if (pose === 'guard') {
      // Clean relaxed tactical balance off-hand (CS2/Standoff stance)
      for (let f = 0; f < 4; f++) {
        const fy = hy + 0.022 - f * 0.016;
        mb.addCapsule(hx + 0.006, fy, hz - 0.026, hx + 0.036, fy + 0.006, hz - 0.060, 0.0115, 0.0095, 6, glv.main);
        mb.addCapsule(hx + 0.036, fy + 0.006, hz - 0.060, hx + 0.046, fy - 0.004, hz - 0.078, 0.0095, 0.008, 6, glv.trim);
      }
      // Кончики пальцев «страховки» и их суставы — округлые торцы
      for (let f = 0; f < 4; f++) {
        const fy = hy + 0.022 - f * 0.016;
        mb.addSphere(hx + 0.046, fy - 0.004, hz - 0.078, 0.0095, 0.009, 0.0095, 6, 8, glv.trim);
        mb.addSphere(hx + 0.036, fy + 0.006, hz - 0.060, 0.011, 0.010, 0.011, 6, 8, glv.main);
      }
      mb.addCapsule(hx + 0.022, hy + 0.020, hz - 0.010, hx + 0.046, hy + 0.036, hz - 0.042, 0.013, 0.0105, 6, glv.trim);
    } else {
      // Supporting rifle handguard from underneath
      for (let f = 0; f < 4; f++) {
        const fz = hz - 0.010 - f * 0.019;
        mb.addCapsule(hx - 0.018, hy - 0.012, fz, hx + 0.030, hy + 0.012, fz - 0.006, 0.012, 0.010, 6, glv.main);
      }
      mb.addCapsule(hx - 0.028, hy + 0.018, hz + 0.005, hx - 0.022, hy + 0.042, hz - 0.032, 0.013, 0.011, 6, glv.trim);
    }
  }

  /* ==================== TRUE-NORMAL FACETED 3D BLADE & VERTICAL RING HELPERS ==================== */
  // Builds a crisp vertical 3D ring in the XY plane (facing the camera along Z) for Karambit/Kunai/Mantis!
  function addRingXY(mb, cx, cy, cz, majorR, minorR, segs, colorHex, emissive, neon) {
    const n = segs || 14;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      mb.addCapsule(
        cx + Math.cos(a0) * majorR, cy + Math.sin(a0) * majorR, cz,
        cx + Math.cos(a1) * majorR, cy + Math.sin(a1) * majorR, cz,
        minorR, minorR, 6, colorHex, emissive, neon
      );
    }
  }

  // Builds a symmetrical diamond-cross-section beveled 3D blade segment using the TRUE face normal!
  function addBladeSegment(mb, b0Spine, b0Edge, b1Spine, b1Edge, thick0, thick1, colFaceA, colFaceB, colEdge, em, ne) {
    const mid0 = [(b0Spine[0] + b0Edge[0]) * 0.5, (b0Spine[1] + b0Edge[1]) * 0.5, (b0Spine[2] + b0Edge[2]) * 0.5];
    const mid1 = [(b1Spine[0] + b1Edge[0]) * 0.5, (b1Spine[1] + b1Edge[1]) * 0.5, (b1Spine[2] + b1Edge[2]) * 0.5];

    // True blade axis & chord to compute exact perpendicular face normal (works for ANY blade plane, including XY Karambit!)
    const ax = mid1[0] - mid0[0], ay = mid1[1] - mid0[1], az = mid1[2] - mid0[2];
    let wx = b0Edge[0] - b0Spine[0], wy = b0Edge[1] - b0Spine[1], wz = b0Edge[2] - b0Spine[2];
    if (Math.hypot(wx, wy, wz) < 0.002) {
      wx = b1Edge[0] - b1Spine[0]; wy = b1Edge[1] - b1Spine[1]; wz = b1Edge[2] - b1Spine[2];
    }
    let nx = ay * wz - az * wy;
    let ny = az * wx - ax * wz;
    let nz = ax * wy - ay * wx;
    const nLen = Math.hypot(nx, ny, nz);
    if (nLen > 0.0001) { nx /= nLen; ny /= nLen; nz /= nLen; }
    else { nx = 1; ny = 0; nz = 0; }

    const rA0 = [mid0[0] + nx * thick0, mid0[1] + ny * thick0, mid0[2] + nz * thick0];
    const rB0 = [mid0[0] - nx * thick0, mid0[1] - ny * thick0, mid0[2] - nz * thick0];
    const rA1 = [mid1[0] + nx * thick1, mid1[1] + ny * thick1, mid1[2] + nz * thick1];
    const rB1 = [mid1[0] - nx * thick1, mid1[1] - ny * thick1, mid1[2] - nz * thick1];

    // Double-sided crisp beveled facets so every angle & spin looks razor-sharp with zero backface holes!
    mb.addDoubleQuad(b0Spine, rA0, rA1, b1Spine, colFaceA, em * 0.48, ne);
    mb.addDoubleQuad(rA0, b0Edge, b1Edge, rA1, colFaceB, em * 0.92, ne);
    mb.addDoubleQuad(rB0, b0Spine, b1Spine, rB1, colFaceA, em * 0.48, ne);
    mb.addDoubleQuad(b0Edge, rB0, rB1, b1Edge, colFaceB, em * 0.92, ne);
    // Razor-sharp gleaming cutting edge highlight
    mb.addCapsule(b0Edge[0], b0Edge[1], b0Edge[2], b1Edge[0], b1Edge[1], b1Edge[2], 0.0028, 0.0022, 5, colEdge, Math.max(0.75, em), ne);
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

    // Clean foreground pivot placement so arms, gloves & blades align squarely in camera frame!
    const pivot = knf.id === 'knf_karambit' ? [0.17, -0.12, -0.52] : [0.18, -0.14, -0.53];
    const handMb = new MeshBuilder();
    const offHandMb = new MeshBuilder();
    const bladeMb = new MeshBuilder();
    let handle2Mb = null;

    // Left extended tactical off-hand framing bottom-left cleanly without blocking center view
    addExtendedLeftArm(offHandMb, glv, glvEm, glvNe, -0.27, -0.25, -0.53, 'guard');

    if (knf.id === 'knf_butterfly') {
      // --- 1. БАБОЧКА ПРЕМИУМ: канальные рукояти со вставками, шайбы пивотов, защёлка + клип-поинт клинок с фуллером ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.018, pivot[1] - 0.056, pivot[2] + 0.012, 'knife');
      const hCx = pivot[0] - 0.008, hTop = pivot[1] - 0.012, hBot = pivot[1] - 0.150;
      // Safe handle: наружная оболочка + тёмный канал + стальные вставки-плашки по бокам
      handMb.addBox(hCx, pivot[1] - 0.081, pivot[2] + 0.004, 0.017, 0.166, 0.025, fin.handle);
      handMb.addBox(hCx, pivot[1] - 0.081, pivot[2] + 0.011, 0.010, 0.150, 0.014, '#0B0F16');
      [-0.010, 0.010].forEach(dx => {
        handMb.addCapsule(hCx + dx, hTop, pivot[2] + 0.014, hCx + dx, hBot, pivot[2] + 0.014, 0.0042, 0.0042, 6, fin.edge, Math.max(0.45, em), ne);
      });
      // Винты накладок со шлицами
      [-0.045, -0.085, -0.125].forEach(dy => {
        handMb.addSphere(hCx, pivot[1] + dy, pivot[2] + 0.018, 0.0052, 0.0052, 0.0035, 5, 6, '#C7CCD1', 0.5);
        handMb.addBox(hCx, pivot[1] + dy, pivot[2] + 0.0215, 0.0062, 0.0014, 0.0012, '#0B0F16');
      });
      // Торцевая крышка + рычаг защёлки с ручкой-шариком
      handMb.addBox(hCx, pivot[1] - 0.167, pivot[2] + 0.004, 0.019, 0.015, 0.028, fin.edge, em, ne);
      handMb.addCapsule(hCx + 0.006, pivot[1] - 0.148, pivot[2] + 0.013, hCx + 0.021, pivot[1] - 0.179, pivot[2] + 0.015, 0.004, 0.0035, 6, '#8A93A0', 0.4);
      handMb.addSphere(hCx + 0.022, pivot[1] - 0.181, pivot[2] + 0.015, 0.0062, 0.0062, 0.0062, 6, 8, fin.edge, Math.max(0.5, em), ne);
      // Пивот: шайба + центральный винт + зен-пин
      handMb.addSphere(hCx, pivot[1], pivot[2] + 0.015, 0.0125, 0.0125, 0.006, 8, 10, fin.edge, Math.max(0.5, em), ne);
      handMb.addSphere(hCx, pivot[1], pivot[2] + 0.020, 0.006, 0.006, 0.004, 6, 8, '#111827');
      handMb.addSphere(hCx + 0.009, pivot[1] - 0.021, pivot[2] + 0.015, 0.0042, 0.0042, 0.005, 5, 6, '#C7CCD1', 0.5);

      // Клинок: 5 сегментов клип-поинт, профиль сужается к острию
      const bS = [[0, 0.008, 0.014], [-0.010, 0.070, 0.010], [-0.022, 0.135, 0.002], [-0.034, 0.198, -0.008], [-0.046, 0.250, -0.018], [-0.054, 0.285, -0.026]];
      const bE = [[0, 0.008, -0.020], [-0.012, 0.070, -0.028], [-0.024, 0.133, -0.040], [-0.036, 0.194, -0.050], [-0.050, 0.242, -0.052], [-0.054, 0.285, -0.026]];
      for (let i = 0; i < 5; i++) {
        const th0 = 0.010 * (1 - i * 0.13), th1 = 0.010 * (1 - (i + 1) * 0.13);
        addBladeSegment(bladeMb, bS[i], bE[i], bS[i + 1], bE[i + 1], th0, Math.max(0.002, th1), i % 2 ? fin.blade2 : fin.blade, i % 2 ? fin.blade : fin.blade2, fin.edge, em, ne);
        bladeMb.addCapsule(bS[i][0], bS[i][1], bS[i][2], bS[i + 1][0], bS[i + 1][1], bS[i + 1][2], 0.0035, 0.0026, 6, fin.edge, Math.max(0.45, em), ne);
      }
      // Фуллер и линия подводки
      bladeMb.addCapsule(-0.007, 0.045, -0.006, -0.040, 0.225, -0.030, 0.0030, 0.0020, 5, '#111827', em * 0.15, ne);
      bladeMb.addCapsule(-0.009, 0.060, -0.001, -0.044, 0.240, -0.023, 0.0024, 0.0018, 5, fin.blade2, Math.max(0.4, em * 0.7), ne);
      // Насечки на спинке у основания
      for (let jf = 0; jf < 6; jf++) {
        const jt = jf / 5;
        bladeMb.addBox(-0.003 - jt * 0.008, 0.022 + jt * 0.040, 0.012 - jt * 0.003, 0.004, 0.0045, 0.009, fin.edge, Math.max(0.5, em), ne);
      }
      // Рикассо-выемка, танг-пины у основания и клеймо-кристалл
      bladeMb.addSphere(-0.004, 0.030, -0.024, 0.006, 0.006, 0.006, 6, 8, '#111827');
      bladeMb.addSphere(0.001, 0.010, 0.013, 0.005, 0.005, 0.005, 5, 6, '#C7CCD1', 0.5);
      bladeMb.addSphere(-0.001, 0.016, -0.016, 0.005, 0.005, 0.005, 5, 6, '#C7CCD1', 0.5);
      bladeMb.addOctahedron(-0.026, 0.160, -0.018, 0.006, 0.010, 0.005, fin.edge, Math.max(0.5, em), ne);

      // Articulated 2nd Bite Handle: та же канальная конструкция, своя шайба и торцевая заглушка
      handle2Mb = new MeshBuilder();
      handle2Mb.addBox(0.010, -0.081, -0.012, 0.017, 0.166, 0.025, fin.handle);
      handle2Mb.addBox(0.010, -0.081, -0.006, 0.010, 0.150, 0.014, '#0B0F16');
      [-0.010, 0.010].forEach(dx => {
        handle2Mb.addCapsule(0.010 + dx, -0.012, -0.004, 0.010 + dx, -0.150, -0.004, 0.0042, 0.0042, 6, fin.edge, Math.max(0.45, em), ne);
      });
      [-0.045, -0.085, -0.125].forEach(dy => {
        handle2Mb.addSphere(0.010, dy, 0.002, 0.0052, 0.0052, 0.0035, 5, 6, '#111827');
      });
      handle2Mb.addBox(0.010, -0.167, -0.012, 0.019, 0.015, 0.028, fin.edge, em, ne);
      handle2Mb.addSphere(0.010, 0, 0.001, 0.0115, 0.0115, 0.006, 8, 10, fin.edge, Math.max(0.5, em), ne);
      handle2Mb.addSphere(0.010, 0, 0.006, 0.0055, 0.0055, 0.004, 6, 8, '#111827');
    } else if (knf.id === 'knf_flip') {
      // --- 2. ФЛИП: Contoured folding bolster grip + Clean upswept Persian drop-point blade! ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.018, pivot[1] - 0.056, pivot[2] + 0.012, 'knife');
      // Sculpted folding handle squarely inside fist
      handMb.addCapsule(pivot[0] + 0.006, pivot[1] - 0.145, pivot[2] + 0.018, pivot[0], pivot[1] - 0.006, pivot[2], 0.019, 0.021, 8, fin.handle);
      handMb.addBox(pivot[0], pivot[1] - 0.018, pivot[2], 0.024, 0.038, 0.032, '#334155');
      handMb.addSphere(pivot[0] - 0.010, pivot[1] - 0.006, pivot[2], 0.009, 0.009, 0.009, 6, 8, fin.edge, em, ne);
      handMb.addSphere(pivot[0] - 0.008, pivot[1] - 0.116, pivot[2] + 0.014, 0.007, 0.007, 0.007, 5, 6, fin.edge, em, ne);

      // Articulated Upswept Faceted Flip Blade
      addBladeSegment(bladeMb, [0, 0.006, 0.014], [0, 0.006, -0.018], [-0.018, 0.098, 0.002], [-0.020, 0.096, -0.038], 0.009, 0.010, fin.blade, fin.blade2, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.018, 0.098, 0.002], [-0.020, 0.096, -0.038], [-0.042, 0.198, -0.016], [-0.044, 0.194, -0.054], 0.010, 0.0075, fin.blade2, fin.blade, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.042, 0.198, -0.016], [-0.044, 0.194, -0.054], [-0.072, 0.282, -0.052], [-0.072, 0.282, -0.052], 0.0075, 0.002, fin.blade2, fin.edge, fin.edge, em, ne);
      bladeMb.addSphere(-0.014, 0.048, -0.006, 0.0075, 0.0075, 0.0075, 6, 6, '#F8FAFC', 0.6);
      bladeMb.addCapsule(-0.006, 0.018, 0.004, -0.062, 0.256, -0.044, 0.0035, 0.002, 6, fin.edge, Math.max(0.55, em), ne);
      bladeMb.addCapsule(-0.006, 0.035, -0.008, -0.056, 0.235, -0.040, 0.0032, 0.0020, 5, '#111827', em * 0.15, ne);
      for (let jf2 = 0; jf2 < 5; jf2++) { const jt2 = jf2 / 4; bladeMb.addBox(-0.004 - jt2 * 0.014, 0.028 + jt2 * 0.052, -0.002, 0.004, 0.005, 0.010, fin.edge, Math.max(0.5, em), ne); }
      bladeMb.addSphere(-0.030, 0.135, -0.026, 0.006, 0.006, 0.006, 5, 6, '#E2E8F0', 0.5);
      handMb.addCapsule(pivot[0] + 0.024, pivot[1] - 0.035, pivot[2] - 0.012, pivot[0] + 0.024, pivot[1] - 0.122, pivot[2] - 0.004, 0.0035, 0.0035, 6, '#8A93A0', 0.3);
      handMb.addBox(pivot[0] - 0.014, pivot[1] - 0.045, pivot[2] + 0.012, 0.008, 0.050, 0.014, '#475569');
    } else if (knf.id === 'knf_karambit') {
      // --- 3. КЕРАМБИТ: Накатанное кольцо под палец + скульптурная рукоять + параметрический коготь-кристалл ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.022, pivot[1] - 0.036, pivot[2] + 0.026, 'karambit');

      // Кольцо под указательный палец: стальная шина + яркая фаска + тёмный вкладыш + насечки-бугорки
      addRingXY(bladeMb, 0, 0, -0.002, 0.030, 0.0082, 18, fin.handle);
      addRingXY(bladeMb, 0, 0, -0.006, 0.0285, 0.0042, 18, fin.edge, em, ne);
      addRingXY(bladeMb, 0, 0, -0.001, 0.024, 0.0032, 16, '#0B0F16');
      for (let kn = 0; kn < 14; kn++) {
        const ka = (kn / 14) * Math.PI * 2;
        bladeMb.addSphere(Math.cos(ka) * 0.0315, Math.sin(ka) * 0.0315, -0.002, 0.0034, 0.0034, 0.0034, 4, 5, '#1F2937');
      }
      // Палец-стопор кольца у основания рукояти
      bladeMb.addSphere(-0.018, 0.014, -0.004, 0.0075, 0.0075, 0.0075, 6, 8, fin.edge, em, ne);

      // Скульптурная трёхпальцевая рукоять: цепочка сужающихся капсул + стальная инкрустация
      const gPts = [
        [0.002, 0.004, -0.002], [-0.030, 0.022, -0.007], [-0.062, 0.034, -0.013],
        [-0.094, 0.039, -0.019], [-0.118, 0.038, -0.023]
      ];
      for (let gi = 0; gi < gPts.length - 1; gi++) {
        const gr0 = 0.0175 - gi * 0.0012, gr1 = 0.0175 - (gi + 1) * 0.0012;
        bladeMb.addCapsule(gPts[gi][0], gPts[gi][1], gPts[gi][2], gPts[gi + 1][0], gPts[gi + 1][1], gPts[gi + 1][2], gr0, gr1, 8, fin.handle);
        bladeMb.addCapsule(gPts[gi][0], gPts[gi][1] + 0.004, gPts[gi][2] + 0.011, gPts[gi + 1][0], gPts[gi + 1][1] + 0.004, gPts[gi + 1][2] + 0.011, gr0 * 0.42, gr1 * 0.42, 6, fin.edge, em * 0.55, ne);
      }
      // Пальцевые выемки-разделители
      for (const [gx, gy, gz] of [[-0.040, 0.027, -0.010], [-0.070, 0.036, -0.015], [-0.098, 0.039, -0.020]]) {
        bladeMb.addSphere(gx, gy, gz, 0.006, 0.0175, 0.0175, 7, 9, '#0B0F16');
      }
      // Винты рукояти со шлицами
      for (const [scx, scy, scz] of [[-0.046, 0.030, 0.006], [-0.086, 0.039, -0.002]]) {
        bladeMb.addSphere(scx, scy, scz, 0.0052, 0.0052, 0.0032, 6, 8, fin.edge, Math.max(0.6, em), ne);
        bladeMb.addBox(scx, scy, scz + 0.0032, 0.0068, 0.0016, 0.0012, '#0B0F16');
      }
      // Карманная клипса вдоль спинки рукояти
      bladeMb.addCapsule(-0.028, 0.014, -0.020, -0.092, 0.028, -0.030, 0.0032, 0.0032, 6, fin.edge, Math.max(0.55, em), ne);
      bladeMb.addCapsule(-0.092, 0.028, -0.030, -0.114, 0.036, -0.024, 0.0032, 0.0024, 6, fin.edge, Math.max(0.55, em), ne);
      bladeMb.addSphere(-0.030, 0.015, -0.019, 0.0048, 0.0048, 0.0048, 5, 7, fin.edge, em, ne);

      // Коготь-кристалл: 8 сегментов с плавной дугой, брюшком у основания и игольным остриём
      const S = [
        [-0.108, 0.052, -0.026], [-0.138, 0.048, -0.030], [-0.166, 0.036, -0.034],
        [-0.188, 0.016, -0.038], [-0.202, -0.012, -0.042], [-0.210, -0.044, -0.045],
        [-0.212, -0.076, -0.048], [-0.206, -0.104, -0.050], [-0.193, -0.121, -0.051]
      ];
      const E = [
        [-0.104, 0.020, -0.026], [-0.124, 0.013, -0.030], [-0.146, -0.001, -0.034],
        [-0.164, -0.021, -0.038], [-0.176, -0.045, -0.042], [-0.182, -0.069, -0.045],
        [-0.181, -0.093, -0.048], [-0.177, -0.111, -0.050], [-0.193, -0.121, -0.051]
      ];
      for (let i = 0; i < S.length - 1; i++) {
        const t0 = Math.max(0.0016, 0.0105 * (1 - i * 0.11));
        const t1 = Math.max(0.0016, 0.0105 * (1 - (i + 1) * 0.11));
        const even = i % 2 === 0;
        addBladeSegment(bladeMb, S[i], E[i], S[i + 1], E[i + 1], t0, t1, even ? fin.blade : fin.blade2, even ? fin.blade2 : fin.blade, fin.edge, em, ne);
        // Светящаяся кромка спинки по дуге
        bladeMb.addCapsule(S[i][0], S[i][1], S[i][2], S[i + 1][0], S[i + 1][1], S[i + 1][2], Math.max(0.0018, 0.0042 - i * 0.0003), Math.max(0.0018, 0.0042 - (i + 1) * 0.0003), 6, fin.edge, Math.max(0.9, em), ne);
        // Тёмный дол (fuller) вдоль полотна
        const fAx = S[i][0] + (E[i][0] - S[i][0]) * 0.38, fAy = S[i][1] + (E[i][1] - S[i][1]) * 0.38;
        const fBx = S[i + 1][0] + (E[i + 1][0] - S[i + 1][0]) * 0.38, fBy = S[i + 1][1] + (E[i + 1][1] - S[i + 1][1]) * 0.38;
        bladeMb.addCapsule(fAx, fAy, S[i][2] + t0 * 0.9, fBx, fBy, S[i + 1][2] + t1 * 0.9, 0.0021, 0.0021, 5, '#111827', em * 0.12, ne);
      }
      // Кованые вмятины на плоской стороне клинка
      for (const [hx2, hy2, hz2] of [[-0.150, 0.018, -0.023], [-0.172, -0.004, -0.030], [-0.188, -0.030, -0.034], [-0.196, -0.056, -0.037]]) {
        bladeMb.addSphere(hx2, hy2, hz2, 0.0095, 0.0065, 0.0022, 6, 8, fin.blade2, em * 0.35, ne);
      }
      // Насечки на спинке у рукояти (шимка под большой палец)
      for (let ji = 0; ji < 5; ji++) {
        const jt = ji / 4;
        bladeMb.addBox(-0.110 - jt * 0.026, 0.052 - jt * 0.005, -0.026, 0.0035, 0.005, 0.011, fin.edge, Math.max(0.5, em), ne);
      }
      // Серрейтор у основания режущей кромки
      for (let si2 = 0; si2 < 4; si2++) {
        const st2 = si2 / 3;
        bladeMb.addBox(-0.108 - st2 * 0.034, 0.014 - st2 * 0.030, -0.031, 0.0042, 0.0042, 0.005, fin.edge, Math.max(0.7, em), ne);
      }
      // Воротник-гарда на стыке клинка и рукояти
      bladeMb.addBox(-0.110, 0.034, -0.026, 0.016, 0.040, 0.014, fin.edge, em * 0.7, ne);
    } else if (knf.id === 'knf_kitchen') {
      // --- 4. КУХОННЫЙ: Straight full-tang grip + Broad gleaming steel chef/tactical blade ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.018, pivot[1] - 0.056, pivot[2] + 0.012, 'knife');
      handMb.addCapsule(pivot[0] + 0.008, pivot[1] - 0.135, pivot[2] + 0.018, pivot[0], pivot[1] - 0.006, pivot[2], 0.018, 0.019, 8, fin.handle);
      handMb.addBox(pivot[0], pivot[1] - 0.004, pivot[2] - 0.004, 0.022, 0.026, 0.042, '#CBD5E1', 0.25);

      // Broad straight-spined gleaming kitchen blade angling cleanly upward-left
      addBladeSegment(bladeMb, [0, 0.010, 0.014], [0, 0.010, -0.042], [-0.030, 0.095, -0.018], [-0.032, 0.086, -0.076], 0.0075, 0.0075, fin.blade, fin.blade2, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.030, 0.095, -0.018], [-0.032, 0.086, -0.076], [-0.062, 0.180, -0.054], [-0.064, 0.168, -0.104], 0.0075, 0.0055, fin.blade2, fin.blade, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.062, 0.180, -0.054], [-0.064, 0.168, -0.104], [-0.092, 0.252, -0.098], [-0.092, 0.252, -0.098], 0.0055, 0.002, fin.blade2, fin.edge, fin.edge, em, ne);
      bladeMb.addCapsule(-0.006, 0.035, -0.026, -0.078, 0.215, -0.083, 0.0040, 0.0022, 5, '#111827', em * 0.15, ne);
      for (const [dx3, dy3, dz3] of [[0.009, 0.038, -0.028], [-0.021, 0.096, -0.053], [-0.051, 0.156, -0.073], [-0.076, 0.210, -0.089]]) bladeMb.addSphere(dx3, dy3, dz3, 0.006, 0.011, 0.011, 6, 8, '#1F2937');
      for (let jf3 = 0; jf3 < 5; jf3++) { const jt3 = jf3 / 4; bladeMb.addBox(-0.004 - jt3 * 0.024, 0.030 + jt3 * 0.058, -0.014 - jt3 * 0.028, 0.004, 0.005, 0.010, fin.edge, Math.max(0.5, em), ne); }
      handMb.addSphere(pivot[0] + 0.021, pivot[1] - 0.042, pivot[2] + 0.008, 0.005, 0.005, 0.005, 5, 6, fin.edge, em, ne);
      handMb.addSphere(pivot[0] + 0.021, pivot[1] - 0.082, pivot[2] + 0.010, 0.005, 0.005, 0.005, 5, 6, fin.edge, em, ne);
      handMb.addSphere(pivot[0] + 0.021, pivot[1] - 0.118, pivot[2] + 0.014, 0.005, 0.005, 0.005, 5, 6, fin.edge, em, ne);
      handMb.addBox(pivot[0], pivot[1] - 0.014, pivot[2] + 0.002, 0.046, 0.008, 0.044, '#111827');
      handMb.addBox(pivot[0] + 0.002, pivot[1] - 0.128, pivot[2] + 0.016, 0.044, 0.008, 0.042, '#111827');
    } else if (knf.id === 'knf_kukri') {
      // --- 5. КУКРИ: Heavy contoured hilt w/ gold guard + Sweeping forward-weighted recurve machete blade! ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.018, pivot[1] - 0.056, pivot[2] + 0.012, 'knife');
      handMb.addCapsule(pivot[0] + 0.008, pivot[1] - 0.148, pivot[2] + 0.018, pivot[0], pivot[1] - 0.006, pivot[2], 0.020, 0.022, 8, fin.handle);
      handMb.addBox(pivot[0], pivot[1] - 0.004, pivot[2], 0.028, 0.024, 0.044, fin.edge, em, ne);
      handMb.addSphere(pivot[0] + 0.008, pivot[1] - 0.154, pivot[2] + 0.020, 0.022, 0.018, 0.022, 6, 8, fin.edge, em, ne);

      // Smooth forward-heavy Kukri recurve curve
      const kS = [[0, 0.008, 0.014], [-0.022, 0.090, -0.004], [-0.062, 0.166, -0.036], [-0.114, 0.218, -0.076], [-0.166, 0.228, -0.112]];
      const kE = [[0, 0.008, -0.022], [-0.026, 0.082, -0.046], [-0.074, 0.146, -0.096], [-0.128, 0.192, -0.124], [-0.166, 0.228, -0.112]];
      for (let i = 0; i < 4; i++) {
        addBladeSegment(bladeMb, kS[i], kE[i], kS[i + 1], kE[i + 1], 0.010 * (1 - i * 0.15), Math.max(0.002, 0.010 * (1 - (i + 1) * 0.2)), fin.blade, fin.blade2, fin.edge, em, ne);
        bladeMb.addCapsule(kS[i][0], kS[i][1], kS[i][2], kS[i + 1][0], kS[i + 1][1], kS[i + 1][2], 0.005, 0.0038, 6, fin.edge, Math.max(0.75, em), ne);
        bladeMb.addCapsule((kS[i][0] + kE[i][0]) / 2, (kS[i][1] + kE[i][1]) / 2, (kS[i][2] + kE[i][2]) / 2 + 0.007, (kS[i + 1][0] + kE[i + 1][0]) / 2, (kS[i + 1][1] + kE[i + 1][1]) / 2, (kS[i + 1][2] + kE[i + 1][2]) / 2 + 0.007, 0.0035, 0.0030, 5, '#111827', em * 0.15, ne);
      }
      bladeMb.addSphere(-0.018, 0.052, -0.040, 0.008, 0.008, 0.008, 6, 8, '#111827');
      handMb.addBox(pivot[0], pivot[1] - 0.002, pivot[2], 0.036, 0.006, 0.052, '#111827');
      handMb.addBox(pivot[0], pivot[1] - 0.150, pivot[2] + 0.018, 0.044, 0.008, 0.042, '#111827');
      handMb.addSphere(pivot[0] + 0.024, pivot[1] - 0.055, pivot[2] + 0.010, 0.005, 0.005, 0.005, 5, 6, fin.edge, em, ne);
      handMb.addSphere(pivot[0] + 0.024, pivot[1] - 0.100, pivot[2] + 0.014, 0.005, 0.005, 0.005, 5, 6, fin.edge, em, ne);
      handMb.addSphere(pivot[0] + 0.024, pivot[1] - 0.140, pivot[2] + 0.018, 0.005, 0.005, 0.005, 5, 6, fin.edge, em, ne);
    } else if (knf.id === 'knf_mantis') {
      // --- 6. МАНТИС: Futuristic split twin-prong cyber balisong + Vertical glowing pivot + 2nd cyber handle! ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.018, pivot[1] - 0.056, pivot[2] + 0.012, 'knife');
      handMb.addBox(pivot[0] - 0.010, pivot[1] - 0.078, pivot[2] + 0.006, 0.016, 0.166, 0.024, fin.handle);
      handMb.addBox(pivot[0] - 0.010, pivot[1] - 0.078, pivot[2] + 0.006, 0.019, 0.138, 0.010, fin.edge, Math.max(0.4, em), ne);
      addRingXY(handMb, pivot[0], pivot[1], pivot[2], 0.018, 0.005, 12, fin.edge, Math.max(0.4, em), ne);

      // Symmetrical twin neon plasma prongs rising cleanly at 16° up-left
      // Upper-left plasma prong
      addBladeSegment(bladeMb, [-0.010, 0.012, 0.010], [-0.010, 0.012, -0.012], [-0.044, 0.145, -0.008], [-0.044, 0.145, -0.032], 0.008, 0.007, fin.blade, fin.blade2, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.044, 0.145, -0.008], [-0.044, 0.145, -0.032], [-0.082, 0.275, -0.032], [-0.082, 0.275, -0.032], 0.007, 0.002, fin.blade2, fin.edge, fin.edge, Math.max(0.4, em), ne);
      // Lower-right plasma fang
      addBladeSegment(bladeMb, [0.010, 0.012, -0.008], [0.010, 0.012, -0.028], [-0.018, 0.136, -0.030], [-0.018, 0.136, -0.052], 0.008, 0.007, fin.blade2, fin.blade, fin.edge, em, ne);
      addBladeSegment(bladeMb, [-0.018, 0.136, -0.030], [-0.018, 0.136, -0.052], [-0.050, 0.258, -0.060], [-0.050, 0.258, -0.060], 0.007, 0.002, fin.edge, fin.blade2, fin.edge, Math.max(0.4, em), ne);
      // Glowing plasma core conduit between prongs
      bladeMb.addCapsule(0, 0.018, -0.008, -0.040, 0.158, -0.034, 0.004, 0.0022, 6, fin.edge, Math.max(0.4, em), ne);
      bladeMb.addCapsule(-0.010, 0.014, 0.012, -0.078, 0.258, -0.028, 0.0035, 0.0020, 5, '#141519', em * 0.1, ne);
      bladeMb.addCapsule(0.010, 0.014, -0.006, -0.046, 0.242, -0.054, 0.0035, 0.0020, 5, '#141519', em * 0.1, ne);
      bladeMb.addSphere(-0.012, 0.030, -0.002, 0.010, 0.010, 0.010, 6, 8, fin.handle);
      bladeMb.addSphere(0.008, 0.030, -0.018, 0.010, 0.010, 0.010, 6, 8, fin.handle);
      handMb.addSphere(pivot[0] + 0.002, pivot[1] - 0.045, pivot[2] + 0.018, 0.006, 0.006, 0.006, 5, 6, '#111827');
      handMb.addSphere(pivot[0] + 0.002, pivot[1] - 0.110, pivot[2] + 0.018, 0.006, 0.006, 0.006, 5, 6, '#111827');

      // Articulated 2nd cyber handle neatly paired beside safe handle
      handle2Mb = new MeshBuilder();
      handle2Mb.addBox(0.012, -0.080, -0.014, 0.016, 0.166, 0.024, fin.handle);
      handle2Mb.addBox(0.012, -0.080, -0.014, 0.019, 0.138, 0.010, fin.edge, Math.max(0.4, em), ne);
    } else if (knf.id === 'knf_m9') {
      // --- 8. M9 БАЙОНЕТ: клип-поинт клинок с пилой на обухе, гарда с крюком, ребристая рукоять ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.018, pivot[1] - 0.056, pivot[2] + 0.012, 'knife');
      // Весь нож в bladeMb: на осмотре в Мастерской он крутится вокруг пивота
      bladeMb.addCapsule(0.002, -0.140, 0.004, 0, 0.004, 0, 0.016, 0.018, 8, fin.handle);
      bladeMb.addCapsule(0.003, -0.125, 0.016, 0.001, -0.010, 0.013, 0.007, 0.008, 7, fin.blade2, Math.max(0.4, em * 0.7), ne);
      for (let rb = 0; rb < 5; rb++)
        bladeMb.addTorus(0.002 - rb * 0.0005, -0.122 + rb * 0.026, 0.0035 - rb * 0.0008, 0.0175, 0.0045, 10, 5, rb % 2 ? '#2A313C' : '#454F5E');
      // Навершие: стакан, торцевая крышка, кнопка-защёлка, отверстие темляка
      bladeMb.addSphere(0.002, -0.148, 0.004, 0.019, 0.014, 0.019, 7, 9, '#39414C');
      bladeMb.addSphere(0.002, -0.158, 0.004, 0.013, 0.008, 0.013, 6, 8, '#6B7686', 0.35);
      bladeMb.addSphere(0.014, -0.150, 0.010, 0.007, 0.007, 0.007, 5, 6, fin.edge, Math.max(0.5, em), ne);
      bladeMb.addSphere(-0.010, -0.150, 0.002, 0.005, 0.005, 0.005, 5, 6, '#0B0F16');
      // Гарда с крюком и воротник клинка
      bladeMb.addBox(0, 0.004, 0, 0.085, 0.016, 0.030, '#3A4353', 0.30);
      bladeMb.addCapsule(-0.040, 0.002, 0, -0.052, -0.030, 0.002, 0.007, 0.005, 6, '#3A4353', 0.30);
      bladeMb.addCapsule(0.040, 0.002, 0, 0.044, -0.016, 0, 0.007, 0.005, 6, fin.edge, Math.max(0.5, em), ne);
      bladeMb.addCapsule(0, 0.008, 0.002, 0, 0.026, 0.002, 0.013, 0.014, 8, fin.blade2, Math.max(0.4, em * 0.7), ne);
      // Клинок ПРЯМОЙ: обух и кромка строго по оси рукояти, загибается только клип-поинт у острия
      const mS = [[0.004, 0.018, 0.012], [0.002, 0.090, 0.010], [0.002, 0.160, 0.008], [0.000, 0.220, 0.004], [-0.010, 0.262, -0.002], [-0.020, 0.290, -0.006]];
      const mE = [[0.004, 0.018, -0.014], [0.002, 0.090, -0.016], [0.002, 0.160, -0.018], [0.000, 0.220, -0.018], [-0.006, 0.262, -0.014], [-0.020, 0.290, -0.006]];
      for (let mi2 = 0; mi2 < 5; mi2++) {
        const th0 = 0.011 * (1 - mi2 * 0.15), th1 = Math.max(0.002, 0.011 * (1 - (mi2 + 1) * 0.16));
        addBladeSegment(bladeMb, mS[mi2], mE[mi2], mS[mi2 + 1], mE[mi2 + 1], th0, th1, mi2 % 2 ? fin.blade2 : fin.blade, mi2 % 2 ? fin.blade : fin.blade2, fin.edge, em, ne);
        bladeMb.addCapsule(mE[mi2][0], mE[mi2][1], mE[mi2][2], mE[mi2 + 1][0], mE[mi2 + 1][1], mE[mi2 + 1][2], 0.0038 - mi2 * 0.0004, 0.0034 - mi2 * 0.0004, 6, fin.edge, Math.max(0.55, em), ne);
      }
      // Пила на обухе в последней трети клинка
      for (let st = 0; st < 7; st++) {
        const sy2 = 0.172 + st * 0.013, sx2 = 0.001 - st * 0.0018;
        bladeMb.addOctahedron(sx2, sy2 + 0.005, 0.010 - st * 0.0016, 0.004, 0.010, 0.006, '#8A93A0', 0.35);
      }
      // Дол и клеймо у основания
      bladeMb.addCapsule(0.001, 0.040, -0.002, 0.000, 0.190, -0.004, 0.0032, 0.0022, 5, '#0B1220', em * 0.2, ne);
      bladeMb.addOctahedron(-0.001, 0.060, 0.006, 0.007, 0.012, 0.004, fin.edge, Math.max(0.6, em), ne);
    } else {
      // --- 7. КУНАЙ ПРЕМИУМ: стальной сердечник, шнуровая обмотка крест-накрест, гарда, алмазный клинок с гребнем и двумя фуллерами ---
      addExtendedRightArm(handMb, glv, glvEm, glvNe, pivot[0] + 0.018, pivot[1] - 0.056, pivot[2] + 0.012, 'knife');

      // Entire Kunai in bladeMb so it tosses & spins 360° cleanly in midair!
      bladeMb.addCapsule(0.004, -0.132, 0.006, 0, 0.018, 0, 0.013, 0.015, 8, fin.handle);
      bladeMb.addCapsule(0.005, -0.120, 0.017, 0.001, 0.004, 0.013, 0.006, 0.007, 7, fin.blade2, Math.max(0.4, em * 0.7), ne);
      // Шнуровая обмотка: 6 колец по рукояти
      for (let wb = 0; wb < 6; wb++) {
        bladeMb.addTorus(0.0035 - wb * 0.0007, -0.118 + wb * 0.024, 0.0055 - wb * 0.0011, 0.0155, 0.0042, 10, 5, wb % 2 ? '#39414C' : '#5B6572');
      }
      // Диагональные перекрёсты шнура на передней грани
      for (let dc = 0; dc < 5; dc++) {
        const cy1 = -0.106 + dc * 0.024;
        bladeMb.addCapsule(-0.013, cy1, 0.018, 0.014, cy1 - 0.020, 0.018, 0.0028, 0.0028, 5, '#8A93A0', 0.15);
      }
      // Навершие: воротник, торцевая крышка и обмотка у кольца
      bladeMb.addTorus(0.004, -0.132, 0.006, 0.016, 0.005, 10, 5, fin.edge, Math.max(0.45, em), ne);
      bladeMb.addSphere(0.004, -0.141, 0.006, 0.013, 0.010, 0.013, 7, 9, fin.handle);
      [-0.012, 0, 0.012].forEach(dx => bladeMb.addSphere(0.006 + dx, -0.145, 0.008, 0.005, 0.006, 0.005, 5, 6, '#111827'));
      // Кольцо с тёмным вкладышем
      addRingXY(bladeMb, 0.006, -0.166, 0.008, 0.026, 0.0065, 16, fin.edge, Math.max(0.45, em), ne);
      addRingXY(bladeMb, 0.006, -0.166, 0.006, 0.020, 0.0032, 14, '#111827');
      // Гарда-диск и воротник клинка
      bladeMb.addTorus(0, 0.016, 0, 0.020, 0.005, 12, 6, fin.edge, Math.max(0.45, em), ne);
      bladeMb.addCapsule(0, 0.010, 0.006, 0, 0.030, 0.004, 0.011, 0.012, 8, fin.handle);

      // Алмазный листовидный клинок: 5 станций, ширина растёт к середине
      const kC = [[0, 0.020, 0], [-0.006, 0.078, 0.010], [-0.016, 0.136, 0.004], [-0.028, 0.196, -0.006], [-0.040, 0.246, -0.013], [-0.050, 0.284, -0.020]];
      const kHW = [0.005, 0.025, 0.034, 0.030, 0.018, 0.0012];
      const kS = kC.map((p, i) => [p[0], p[1], p[2] + kHW[i]]);
      const kE = kC.map((p, i) => [p[0], p[1], p[2] - kHW[i]]);
      for (let i = 0; i < 5; i++) {
        const th0 = 0.013 * (1 - i * 0.16), th1 = Math.max(0.002, 0.013 * (1 - (i + 1) * 0.16));
        addBladeSegment(bladeMb, kS[i], kE[i], kS[i + 1], kE[i + 1], th0, th1, i % 2 ? fin.blade2 : fin.blade, i % 2 ? fin.blade : fin.blade2, fin.edge, em, ne);
        bladeMb.addCapsule(kC[i][0], kC[i][1], kC[i][2], kC[i + 1][0], kC[i + 1][1], kC[i + 1][2], 0.0042 - i * 0.0005, 0.0037 - i * 0.0005, 6, fin.edge, Math.max(0.5, em), ne);
        bladeMb.addCapsule(kE[i][0], kE[i][1], kE[i][2], kE[i + 1][0], kE[i + 1][1], kE[i + 1][2], 0.0030, 0.0024, 6, fin.edge, Math.max(0.45, em * 0.8), ne);
        bladeMb.addCapsule(kC[i][0], kC[i][1], kC[i][2] + kHW[i] * 0.45, kC[i + 1][0], kC[i + 1][1], kC[i + 1][2] + kHW[i + 1] * 0.45, 0.0025, 0.0022, 5, '#111827', em * 0.15, ne);
        bladeMb.addCapsule(kC[i][0], kC[i][1], kC[i][2] - kHW[i] * 0.45, kC[i + 1][0], kC[i + 1][1], kC[i + 1][2] - kHW[i + 1] * 0.45, 0.0025, 0.0022, 5, '#111827', em * 0.15, ne);
      }
      // Гравированное кольцо у основания и кристаллы-грани по гребню
      addRingXY(bladeMb, -0.002, 0.052, 0.008, 0.010, 0.0028, 10, '#111827');
      bladeMb.addOctahedron(kC[2][0], kC[2][1], kC[2][2], 0.008, 0.014, 0.008, fin.edge, Math.max(0.5, em), ne);
      bladeMb.addOctahedron(kC[3][0], kC[3][1], kC[3][2], 0.006, 0.011, 0.006, fin.edge, Math.max(0.5, em), ne);
      bladeMb.addSphere(0, 0.028, -0.008, 0.0055, 0.0055, 0.0055, 5, 6, '#111827');

    }

    return {
      // Swoosh trail arc (blade-local): crescent ribbon lagging behind the swing
      trailMesh: (() => {
        const trailMb = new MeshBuilder();
        const tsegs = 9;
        let tprev = null;
        for (let ti = 0; ti <= tsegs; ti++) {
          const ta = -1.5 + (2.4 * ti) / tsegs;
          const tR = 0.20 + 0.12 * Math.sin((ti / tsegs) * Math.PI);
          const tpx = -Math.sin(ta) * tR, tpy = Math.cos(ta) * tR;
          if (tprev) {
            const tf = ti / tsegs;
            const tr1 = 0.004 + 0.014 * Math.sin(Math.min(1, tf * 1.15) * Math.PI);
            const tr0 = 0.004 + 0.014 * Math.sin(Math.min(1, (tf - 1 / tsegs) * 1.15) * Math.PI);
            trailMb.addCapsule(tprev[0], tprev[1], -0.006, tpx, tpy, -0.006, tr0, tr1, 5, fin.edge, 1.3, 1);
          }
          tprev = [tpx, tpy];
        }
        return trailMb.build(renderer);
      })(),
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

  /* ==================== 3D FIRST-PERSON C4 BOMB VIEWMODEL ==================== */
  function buildC4Viewmodel(renderer, gloveId) {
    const mb = new MeshBuilder();
    const glv = Data.getGloveById(gloveId);
    const glvEm = glv.neon ? 0.78 : 0.14;
    const glvNe = glv.rainbow ? 1 : 0;

    // Both extended gloved hands holding the tactical C4 brick squarely in frame
    addExtendedRightArm(mb, glv, glvEm, glvNe, 0.16, -0.22, -0.49, 'he');
    addExtendedLeftArm(mb, glv, glvEm, glvNe, -0.14, -0.22, -0.49, 'guard');

    // Tan olive C4 explosive block + straps
    mb.addBox(0.01, -0.17, -0.52, 0.22, 0.11, 0.14, '#78716C');
    mb.addBox(0.01, -0.17, -0.52, 0.23, 0.025, 0.15, '#1E293B');
    mb.addBox(-0.06, -0.17, -0.52, 0.024, 0.116, 0.15, '#1E293B');
    mb.addBox(0.08, -0.17, -0.52, 0.024, 0.116, 0.15, '#1E293B');
    // Digital LCD screen + red armed LED + keypad buttons
    mb.addBox(0.01, -0.112, -0.51, 0.12, 0.014, 0.052, '#0F172A');
    mb.addBox(0.01, -0.104, -0.525, 0.086, 0.008, 0.024, '#22C55E', 0.95);
    mb.addSphere(0.072, -0.104, -0.535, 0.012, 0.012, 0.012, 6, 6, '#EF4444', 1.0);
    // Keypad 3x3
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        mb.addBox(-0.028 + c * 0.024, -0.105, -0.485 + r * 0.016, 0.016, 0.008, 0.011, '#CBD5E1', 0.25);
      }
    }
    // Red & yellow detonator wires
    mb.addCapsule(-0.06, -0.11, -0.54, 0.06, -0.105, -0.56, 0.006, 0.006, 6, '#EF4444', 0.55);
    mb.addCapsule(-0.04, -0.11, -0.55, 0.05, -0.11, -0.51, 0.005, 0.005, 6, '#FACC15', 0.55);

    return { mesh: mb.build(renderer), rainbow: !!glv.rainbow, accent: '#EF4444', isBomb: true };
  }

  /* ==================== 3D FIRST-PERSON VIEWMODEL ROUTER (23 WEAPONS + 7 KNIVES + 4 GRENADES + C4) ==================== */
  function buildFirstPersonViewmodel(renderer, slotKind, weaponId, skinId, gloveId, knifeId, knifeFinishId, grenadeId, grenadeSkinId) {
    if (slotKind === 'knife') {
      return buildKnifeViewmodel(renderer, knifeId, knifeFinishId, gloveId);
    }
    if (slotKind === 'grenade') {
      return buildGrenadeViewmodel(renderer, grenadeId, grenadeSkinId, gloveId);
    }
    if (slotKind === 'bomb') {
      return buildC4Viewmodel(renderer, gloveId);
    }

    const mb = new MeshBuilder();
    const glv = Data.getGloveById(gloveId);
    const glvEm = glv.neon ? 0.78 : 0.14;
    const glvNe = glv.rainbow ? 1 : 0;
    const w = Data.getWeaponById(weaponId);
    const sk = Data.getResolvedWeaponPalette(w.id, skinId || w.defaultSkin);
    const em = sk.neon ? 0.95 : (sk.isClassic ? 0.07 : 0.18);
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
        addFpWeaponDetails(mb, w, sk, em, ne); return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
      }
      if (w.id === 'tec9') {
        mb.addBox(0.20, -0.165, -0.61, 0.058, 0.070, 0.36, sk.body);
        mb.addBox(0.20, -0.155, -0.61, 0.062, 0.028, 0.30, sk.accent, em, ne);
        mb.addCapsule(0.20, -0.16, -0.75, 0.20, -0.16, -0.93, 0.024, 0.024, 8, sk.trim);
        mb.addBox(0.20, -0.29, -0.63, 0.036, 0.22, 0.052, '#0F172A');
        mb.addBox(0.20, -0.24, -0.46, 0.044, 0.13, 0.065, sk.trim);
        addFpWeaponDetails(mb, w, sk, em, ne); return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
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
      for (let ss = 0; ss < 4; ss++) {
        mb.addBox(0.20, -0.175, -0.47 - ss * 0.035, (isDeagle ? 0.062 : 0.054) + 0.004, 0.05, 0.014, '#0F172A');
      }
      mb.addBox(0.20, -0.27, -0.54, 0.02, 0.05, 0.03, '#0F172A');
      addFpWeaponDetails(mb, w, sk, em, ne); return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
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
      addFpWeaponDetails(mb, w, sk, em, ne); return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
    }

    // --- GRENADE LAUNCHER ---
    if (w.id === 'glauncher') {
      mb.addBox(0.20, -0.18, -0.52, 0.076, 0.10, 0.28, sk.body);
      mb.addCapsule(0.20, -0.19, -0.62, 0.20, -0.19, -0.82, 0.090, 0.090, 12, sk.trim);
      mb.addCapsule(0.20, -0.19, -0.70, 0.20, -0.19, -0.74, 0.096, 0.096, 12, sk.accent, em, ne);
      mb.addCapsule(0.20, -0.15, -0.80, 0.20, -0.15, -1.18, 0.044, 0.044, 10, '#1E293B');
      mb.addBox(0.20, -0.10, -0.68, 0.05, 0.04, 0.14, '#0F172A');
      addFpWeaponDetails(mb, w, sk, em, ne); return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
    }

    // --- XM1014 SHOTGUN ---
    if (w.id === 'xm1014') {
      mb.addBox(0.20, -0.18, -0.60, 0.072, 0.092, 0.44, sk.body);
      mb.addBox(0.164, -0.17, -0.60, 0.016, 0.042, 0.32, sk.accent, em, ne);
      mb.addCapsule(0.20, -0.155, -0.76, 0.20, -0.155, -1.30, 0.022, 0.022, 8, '#94A3B8');
      mb.addCapsule(0.20, -0.205, -0.76, 0.20, -0.205, -1.22, 0.020, 0.020, 8, '#475569');
      mb.addBox(0.20, -0.205, -0.88, 0.068, 0.062, 0.22, sk.trim);
      for (let pr = 0; pr < 3; pr++) {
        mb.addBox(0.20, -0.205, -0.81 - pr * 0.07, 0.074, 0.068, 0.02, '#0F172A');
      }
      addFpWeaponDetails(mb, w, sk, em, ne); return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
    }

    // --- M249 HEAVY LMG ---
    if (w.id === 'm249') {
      mb.addBox(0.20, -0.17, -0.66, 0.095, 0.125, 0.58, sk.body);
      mb.addBox(0.15, -0.16, -0.68, 0.018, 0.055, 0.44, sk.accent, em, ne);
      mb.addBox(0.20, -0.31, -0.72, 0.115, 0.16, 0.15, '#3F6212');
      mb.addBox(0.20, -0.31, -0.72, 0.12, 0.028, 0.12, sk.accent, em, ne);
      mb.addCapsule(0.20, -0.16, -0.90, 0.20, -0.16, -1.32, 0.024, 0.024, 8, '#64748B');
      mb.addBox(0.20, -0.09, -0.68, 0.06, 0.04, 0.26, '#0F172A');
      mb.addBox(0.20, -0.055, -0.58, 0.03, 0.05, 0.03, sk.trim);
      mb.addBox(0.20, -0.055, -0.78, 0.03, 0.05, 0.03, sk.trim);
      mb.addBox(0.20, -0.03, -0.68, 0.035, 0.025, 0.24, sk.trim);
      addFpWeaponDetails(mb, w, sk, em, ne); return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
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

    // --- Detail pass: rail notches, ejection port, mag ribs, charging handle, muzzle brake slots ---
    for (let rn = 0; rn < 6; rn++) {
      mb.addBox(0.20, -0.108, -0.48 - rn * 0.07, 0.056, 0.016, 0.03, '#0F172A');
    }
    mb.addBox(0.148, -0.175, -0.62, 0.014, 0.045, 0.14, '#0F172A');
    if (!isP90) {
      for (let mr = 0; mr < 3; mr++) {
        mb.addBox(0.20, -0.27 - mr * 0.05, -0.70, 0.052, 0.018, 0.082, sk.trim);
      }
      mb.addBox(0.20, -0.15, -0.38, 0.05, 0.025, 0.06, '#0F172A');
      mb.addBox(0.20, -0.165, -1.00 - barLen * 0.45 - barLen * 0.42, barRad * 2 + 0.012, 0.03, 0.035, '#0F172A');
      mb.addBox(0.20, -0.165, -1.00 - barLen * 0.45 - barLen * 0.30, barRad * 2 + 0.012, 0.03, 0.035, '#0F172A');
    }

    // 🐉 DRAGON LORE: золотой дракон гравировкой вдоль левой стороны ствольной коробки AWP
    if (sk.id === 'awp_dragon_lore' && w.id === 'awp') {
      const BRONZE = '#4A3517', GOLDL = '#E8C86A', VERD = '#2F6B5E';
      const dPts = [[0.156, -0.185, -0.38], [0.154, -0.165, -0.50], [0.156, -0.195, -0.62], [0.154, -0.160, -0.74], [0.156, -0.180, -0.86]];
      for (let di = 0; di < dPts.length - 1; di++) {
        const A = dPts[di], B = dPts[di + 1];
        mb.addCapsule(A[0], A[1], A[2], B[0], B[1], B[2], 0.011, 0.011, 6, BRONZE, 0.18);
        mb.addCapsule(A[0], A[1] + 0.007, A[2], B[0], B[1] + 0.007, B[2], 0.0045, 0.0045, 5, GOLDL, Math.max(0.45, em), ne);
        mb.addSphere((A[0] + B[0]) / 2, (A[1] + B[1]) / 2 - 0.006, (A[2] + B[2]) / 2, 0.0075, 0.009, 0.0075, 5, 6, di % 2 ? GOLDL : BRONZE, Math.max(0.35, em), ne);
      }
      // Крыло дракона с патиной посредине
      mb.addOctahedron(0.154, -0.150, -0.62, 0.007, 0.042, 0.085, VERD, 0.30);
      mb.addOctahedron(0.152, -0.143, -0.60, 0.006, 0.030, 0.060, GOLDL, Math.max(0.45, em), ne);
      // Голова дракона у переднего цевья: морда, рога, светящийся глаз
      mb.addOctahedron(0.156, -0.175, -0.905, 0.007, 0.020, 0.032, GOLDL, Math.max(0.45, em), ne);
      mb.addOctahedron(0.156, -0.172, -0.940, 0.005, 0.013, 0.022, BRONZE, 0.18);
      mb.addCone(0.156, -0.148, -0.892, 0.006, 0.028, 6, GOLDL, Math.max(0.45, em), ne);
      mb.addCone(0.156, -0.150, -0.918, 0.005, 0.022, 6, GOLDL, Math.max(0.45, em), ne);
      mb.addSphere(0.150, -0.170, -0.908, 0.005, 0.005, 0.005, 5, 6, '#4ADE80', 1.2);
      // Закрученный хвост с шипом у приклада
      mb.addCapsule(0.156, -0.195, -0.40, 0.154, -0.222, -0.44, 0.010, 0.009, 6, BRONZE, 0.18);
      mb.addCapsule(0.154, -0.222, -0.44, 0.156, -0.212, -0.48, 0.009, 0.007, 6, BRONZE, 0.18);
      mb.addOctahedron(0.156, -0.198, -0.50, 0.006, 0.020, 0.014, GOLDL, Math.max(0.45, em), ne);
      // Золотые кольца на стволе и заднее кольцо прицела
      for (const bz of [-1.08, -1.22, -1.36]) mb.addBox(0.20, -0.165, bz, 0.050, 0.050, 0.018, GOLDL, Math.max(0.40, em), ne);
      mb.addBox(0.20, -0.08, -0.45, 0.066, 0.066, 0.025, GOLDL, Math.max(0.40, em), ne);
      // Накладка на приклад
      mb.addBox(0.20, -0.122, -0.36, 0.080, 0.018, 0.16, BRONZE, 0.18);
    }

    addFpWeaponDetails(mb, w, sk, em, ne); return { mesh: mb.build(renderer), rainbow: !!(sk.rainbow || glv.rainbow), accent: sk.accent };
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

    // Dropped C4 (Golden pickup halo) & Planted C4 (Armed red blinking beacon)
    const c4DropMb = new MeshBuilder();
    c4DropMb.addBox(0, 0.14, 0, 0.56, 0.24, 0.36, '#78716C');
    c4DropMb.addBox(0, 0.15, 0, 0.58, 0.07, 0.38, '#1E293B');
    c4DropMb.addBox(0, 0.27, 0, 0.28, 0.04, 0.14, '#0F172A');
    c4DropMb.addSphere(0.14, 0.29, -0.05, 0.05, 0.05, 0.05, 6, 6, '#FACC15', 1.0);
    c4DropMb.addTorus(0, 0.08, 0, 0.72, 0.06, 16, 6, '#FACC15', 1.0);

    const c4PlantMb = new MeshBuilder();
    c4PlantMb.addBox(0, 0.14, 0, 0.56, 0.24, 0.36, '#57534E');
    c4PlantMb.addBox(0, 0.15, 0, 0.58, 0.07, 0.38, '#0F172A');
    c4PlantMb.addBox(0, 0.27, 0, 0.28, 0.04, 0.14, '#0F172A');
    c4PlantMb.addBox(0, 0.30, 0, 0.18, 0.02, 0.08, '#EF4444', 1.0);
    c4PlantMb.addSphere(0, 0.42, 0, 0.11, 0.11, 0.11, 8, 8, '#EF4444', 1.0);
    c4PlantMb.addTorus(0, 0.09, 0, 0.85, 0.07, 18, 6, '#EF4444', 1.0);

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
      shadow: ringMb.build(renderer),
      c4Dropped: c4DropMb.build(renderer),
      c4Planted: c4PlantMb.build(renderer)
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
