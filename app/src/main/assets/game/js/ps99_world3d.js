/* Pet Simulator 99 3D — Seamless 50-Location Connected World, Pre-Location 50-Egg Pedestal Plaza, Energy Barriers, 6 Sculpted 3D Hoverboards & HUGE / TITANIC / MEGA TITANIC 3D Pet Rigs */
window.PS99World3D = (function () {
  const { MeshBuilder } = window.Engine3D;

  /* ==================== SEAMLESS WORLD COORDINATE SYSTEM ==================== */
  // Egg Plaza (Pre-Location): z = +6 .. +118 (Hero spawns at z = +10 facing the Egg Plaza or Zone 1!)
  // Zone 1..50 continuous corridor along -Z: each zone is 36 units deep!
  // Zone 1: z = +6 .. -30 (center -12)
  // Zone 2: z = -30 .. -66 (center -48) ... Zone N: center = -(N - 1) * 36 - 12
  const ZONE_LEN = 36;
  const ZONE_HALF_W = 19;

  function getZoneCenterZ(zoneId) {
    return -(zoneId - 1) * ZONE_LEN - 12;
  }

  function getZoneBorderZ(zoneId) {
    // North border between Zone `zoneId` and Zone `zoneId + 1`
    return 6 - zoneId * ZONE_LEN;
  }

  function getZoneIdAtZ(z) {
    if (z > 6) return 0; // 0 = Pre-Location Egg Plaza!
    const zid = Math.floor((6 - z) / ZONE_LEN) + 1;
    return Math.max(1, Math.min(50, zid));
  }

  // Exact 3D world positions of all 50 Eggs on Pedestals in the Pre-Location Egg Plaza!
  const EGG_PEDESTALS = [];
  for (let i = 0; i < 50; i++) {
    const row = Math.floor(i / 2);
    const side = (i % 2 === 0) ? -1 : 1; // Odd eggs on left, even eggs on right
    EGG_PEDESTALS.push({
      zoneId: i + 1,
      x: side * 10.6,
      z: 14.5 + row * 4.1,
      side
    });
  }

  /* ==================== BIOME-SPECIFIC SCULPTED 3D PROPS ==================== */
  function addOakTree(mb, x, y, z, s) {
    mb.addCylinder(x, y + 1.9 * s, z, 0.34 * s, 0.56 * s, 3.8 * s, 7, '#784421');
    mb.addSphere(x, y + 4.4 * s, z, 2.15 * s, 1.85 * s, 2.15 * s, 5, 8, '#22C55E');
    mb.addSphere(x + 1.15 * s, y + 3.85 * s, z + 0.7 * s, 1.35 * s, 1.2 * s, 1.35 * s, 4, 7, '#4ADE80');
  }

  function addDesertPyramid(mb, x, y, z, s) {
    mb.addCylinder(x, y + 2.4 * s, z, 0.05, 3.2 * s, 4.8 * s, 4, '#F59E0B');
    mb.addCylinder(x + 2.4 * s, y + 1.4 * s, z + 1.2 * s, 0.32 * s, 0.38 * s, 2.8 * s, 6, '#16A34A');
  }

  function addCandyLollipop(mb, x, y, z, s) {
    mb.addCylinder(x, y + 2.4 * s, z, 0.24 * s, 0.26 * s, 4.8 * s, 7, '#FFF1F2');
    mb.addCylinder(x, y + 5.2 * s, z, 1.8 * s, 1.8 * s, 0.65 * s, 10, '#F472B6', 0.25);
    mb.addTorus(x, y + 5.2 * s, z, 1.25 * s, 0.25 * s, 10, 5, '#FFF1F2', 0.35);
  }

  function addPalmTree(mb, x, y, z, s) {
    mb.addCapsule(x, y, z, x + 0.8 * s, y + 4.4 * s, z + 0.4 * s, 0.52 * s, 0.28 * s, 7, '#92400E');
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      mb.addCapsule(x + 0.8 * s, y + 4.4 * s, z + 0.4 * s, x + 0.8 * s + Math.cos(a) * 2.5 * s, y + 3.8 * s, z + 0.4 * s + Math.sin(a) * 2.5 * s, 0.32 * s, 0.08 * s, 5, '#10B981');
    }
  }

  function addCrystalCluster(mb, x, y, z, s, mainCol, glowCol) {
    mb.addCylinder(x, y + 0.35 * s, z, 1.3 * s, 1.6 * s, 0.7 * s, 7, '#1E293B');
    mb.addOctahedron(x, y + 2.4 * s, z, 0.85 * s, 2.3 * s, 0.85 * s, mainCol, 0.55);
    mb.addOctahedron(x + 0.85 * s, y + 1.55 * s, z + 0.45 * s, 0.55 * s, 1.45 * s, 0.55 * s, glowCol, 0.78);
  }

  function addVolcanoSpire(mb, x, y, z, s) {
    mb.addCylinder(x, y + 2.8 * s, z, 1.2 * s, 3.4 * s, 5.6 * s, 8, '#292524');
    mb.addCylinder(x, y + 5.55 * s, z, 1.0 * s, 1.15 * s, 0.35 * s, 8, '#F97316', 0.95);
  }

  function addCoralReef(mb, x, y, z, s) {
    mb.addCylinder(x, y + 1.8 * s, z, 0.6 * s, 1.2 * s, 3.6 * s, 7, '#EC4899', 0.35);
    mb.addSphere(x, y + 3.8 * s, z, 1.4 * s, 1.0 * s, 1.4 * s, 5, 7, '#22D3EE', 0.5);
  }

  function addCyberTower(mb, x, y, z, s) {
    mb.addBox(x, y + 3.4 * s, z, 2.2 * s, 6.8 * s, 2.2 * s, '#1E1B4B', 0.15);
    mb.addBox(x, y + 2.4 * s, z, 2.4 * s, 0.45 * s, 2.4 * s, '#00F5FF', 0.9);
    mb.addBox(x, y + 4.6 * s, z, 2.4 * s, 0.45 * s, 2.4 * s, '#E879F9', 0.9);
  }

  function addSpaceObelisk(mb, x, y, z, s) {
    mb.addCylinder(x, y + 3.0 * s, z, 0.52 * s, 0.95 * s, 4.8 * s, 6, '#4C1D95');
    mb.addOctahedron(x, y + 6.2 * s, z, 0.65 * s, 1.0 * s, 0.65 * s, '#E879F9', 0.92);
    mb.addTorus(x, y + 6.2 * s, z, 1.35 * s, 0.12 * s, 10, 5, '#38BDF8', 0.85);
  }

  function addHeavenPillar(mb, x, y, z, s) {
    mb.addCylinder(x, y + 3.2 * s, z, 0.75 * s, 0.9 * s, 5.2 * s, 8, '#FFFFFF', 0.25);
    mb.addTorus(x, y + 6.2 * s, z, 1.15 * s, 0.16 * s, 10, 5, '#FDE047', 0.95);
    mb.addOctahedron(x, y + 7.3 * s, z, 0.6 * s, 0.95 * s, 0.6 * s, '#FEF08A', 0.98);
  }

  function addArchGateFrame(mb, x, y, z, pillarCol, archCol, glowCol, isGoldenHeaven) {
    mb.addCylinder(x - 10.5, y + 4.4, z, 0.92, 1.15, 8.2, 8, pillarCol, isGoldenHeaven ? 0.45 : 0.1);
    mb.addCylinder(x + 10.5, y + 4.4, z, 0.92, 1.15, 8.2, 8, pillarCol, isGoldenHeaven ? 0.45 : 0.1);
    mb.addBox(x, y + 8.6, z, 23.0, 1.4, 1.8, archCol, isGoldenHeaven ? 0.55 : 0.1);
    mb.addBox(x, y + 9.6, z, 19.0, 0.7, 1.4, glowCol, 0.82);
    mb.addOctahedron(x, y + 11.1, z, 1.1, 1.45, 1.1, '#FDE047', 0.95);
    if (isGoldenHeaven) {
      mb.addTorus(x, y + 11.1, z, 2.2, 0.2, 12, 5, '#FEF08A', 0.95);
    }
  }

  /* ==================== PRE-LOCATION: 50-EGG PEDESTAL PLAZA (LIKE ORIGINAL PS99!) ==================== */
  function buildEggPlazaWorld(renderer, zones) {
    if (renderer && renderer.setAtmosphere) renderer.setAtmosphere({
      skyTop: '#3D8BFF', skyMid: '#7CC4FF', skyBot: '#E3F7FF', fogColor: '#CFEFFF',
      sunDir: [0.45, 0.85, 0.3], sunColor: '#FFF3C9', sunI: 1.2,
      fogNear: 95, fogFar: 340, fogMax: 0.62, cloudColor: '#FFFFFF', cloudAmt: 0.42,
      stars: 0.0, exposure: 1.02, saturation: 1.18, detail: 0.45
    });
    const mb = new MeshBuilder();
    // Grand Plaza Deck (z = 6 .. 120, center z = 63, depth 114)
    mb.addBox(0, -1.8, 63, 38.0, 3.6, 116.0, '#1E293B');
    // Royal checkerboard & glowing golden center boulevard carpet!
    for (let iz = 0; iz < 19; iz++) {
      const cz = 9 + iz * 6;
      const isA = iz % 2 === 0;
      mb.addBox(-12.5, 0.05, cz, 12.8, 0.35, 5.9, isA ? '#312E81' : '#1E1B4B', 0.08);
      mb.addBox(12.5, 0.05, cz, 12.8, 0.35, 5.9, isA ? '#312E81' : '#1E1B4B', 0.08);
      mb.addBox(0, 0.10, cz, 11.8, 0.36, 5.9, isA ? '#FACC15' : '#F59E0B', 0.22);
    }
    // Side Glowing Curbs & Back Wall (z = 120)
    mb.addBox(-18.6, 0.7, 63, 1.2, 1.4, 115.0, '#38BDF8', 0.35);
    mb.addBox(18.6, 0.7, 63, 1.2, 1.4, 115.0, '#38BDF8', 0.35);
    mb.addBox(0, 1.2, 120.5, 38.4, 2.4, 1.6, '#FACC15', 0.45);

    // Grand Archway at Entrance from Egg Plaza into Zone 1 (z = +6)
    addArchGateFrame(mb, 0, 0.2, 6.2, '#7C3AED', '#A855F7', '#FDE047', false);

    // All 50 Unique 3D Eggs standing physically on 50 Glowing Pedestals!
    for (let i = 0; i < Math.min(50, zones.length); i++) {
      const zObj = zones[i];
      const ped = EGG_PEDESTALS[i];
      const [c1, c2, c3] = zObj.eggColors;
      // Pedestal base + glowing rim
      mb.addCylinder(ped.x, 0.45, ped.z, 1.45, 1.68, 0.9, 8, '#0F172A');
      mb.addCylinder(ped.x, 0.98, ped.z, 1.28, 1.35, 0.24, 8, c3, 0.55);
      mb.addTorus(ped.x, 1.08, ped.z, 1.35, 0.11, 10, 4, zObj.mapCol || c1, 0.72);
      // Giant Sculpted 3D Egg on top of the Pedestal!
      mb.addSphere(ped.x, 2.45, ped.z, 1.02, 1.42, 1.02, 6, 9, c1, 0.22);
      mb.addTorus(ped.x, 2.35, ped.z, 1.03, 0.14, 10, 4, c3, 0.65);
      mb.addOctahedron(ped.x, 4.18, ped.z, 0.28, 0.38, 0.28, c2, 0.92);
    }

    // Flanking Decorative Royal Pillars along the Grand Egg Hall
    for (let rz = 16; rz <= 116; rz += 20) {
      [-17.2, 17.2].forEach(px => {
        mb.addCylinder(px, 3.8, rz, 0.7, 0.85, 7.0, 7, '#4C1D95');
        mb.addOctahedron(px, 8.0, rz, 0.8, 1.15, 0.8, '#00F5FF', 0.9);
      });
    }

    return mb.build(renderer);
  }

  /* ==================== 10 BIOME 3D THEMES COVERING ALL 50 SEAMLESS LOCATIONS ==================== */
  const BIOME_THEMES = {
    meadow:  { sea: '#0284C7', cliff: '#78716C', tileA: '#4ADE80', tileB: '#22C55E', curb: '#F8FAFC', path: '#FDE68A', ring: '#FACC15', gateP: '#2563EB', gateA: '#38BDF8', gateG: '#FDE047' },
    desert:  { sea: '#0EA5E9', cliff: '#92400E', tileA: '#FDE68A', tileB: '#F59E0B', curb: '#FEF3C7', path: '#FACC15', ring: '#D97706', gateP: '#B45309', gateA: '#F59E0B', gateG: '#FEF08A' },
    candy:   { sea: '#4C1D95', cliff: '#9D174D', tileA: '#FBCFE8', tileB: '#F472B6', curb: '#FFF1F2', path: '#FDE047', ring: '#EC4899', gateP: '#BE185D', gateA: '#EC4899', gateG: '#FDA4AF' },
    jungle:  { sea: '#0D9488', cliff: '#3F6212', tileA: '#34D399', tileB: '#059669', curb: '#DCFCE7', path: '#FACC15', ring: '#10B981', gateP: '#065F46', gateA: '#10B981', gateG: '#FDE047' },
    glacier: { sea: '#0F172A', cliff: '#1E3A8A', tileA: '#E0F2FE', tileB: '#7DD3FC', curb: '#FFFFFF', path: '#38BDF8', ring: '#00F5FF', gateP: '#0369A1', gateA: '#38BDF8', gateG: '#67E8F9' },
    volcano: { sea: '#7F1D1D', cliff: '#1C1917', tileA: '#44403C', tileB: '#292524', curb: '#F97316', path: '#EA580C', ring: '#FACC15', gateP: '#7F1D1D', gateA: '#DC2626', gateG: '#FB923C' },
    reef:    { sea: '#0C4A6E', cliff: '#155E75', tileA: '#22D3EE', tileB: '#0284C7', curb: '#CFFAFE', path: '#F472B6', ring: '#67E8F9', gateP: '#0E7490', gateA: '#06B6D4', gateG: '#F472B6' },
    cyber:   { sea: '#020617', cliff: '#1E1B4B', tileA: '#312E81', tileB: '#1E1B4B', curb: '#00F5FF', path: '#6366F1', ring: '#E879F9', gateP: '#1E1B4B', gateA: '#6366F1', gateG: '#00F5FF' },
    galaxy:  { sea: '#090720', cliff: '#2E1065', tileA: '#6D28D9', tileB: '#4C1D95', curb: '#E879F9', path: '#38BDF8', ring: '#00F5FF', gateP: '#581C87', gateA: '#9333EA', gateG: '#E879F9' },
    heaven:  { sea: '#38BDF8', cliff: '#FDE68A', tileA: '#FEF9C3', tileB: '#FDE047', curb: '#FFFFFF', path: '#FACC15', ring: '#FFFFFF', gateP: '#F59E0B', gateA: '#FACC15', gateG: '#FEF08A' }
  };

  function buildZoneWorld(renderer, zone) {
    if (renderer && renderer.setAtmosphere) renderer.setAtmosphere({
      skyTop: '#3D8BFF', skyMid: '#7CC4FF', skyBot: '#E3F7FF', fogColor: '#CFEFFF',
      sunDir: [0.45, 0.85, 0.3], sunColor: '#FFF3C9', sunI: 1.2,
      fogNear: 95, fogFar: 340, fogMax: 0.62, cloudColor: '#FFFFFF', cloudAmt: 0.42,
      stars: 0.0, exposure: 1.02, saturation: 1.18, detail: 0.45
    });
    const mb = new MeshBuilder();
    const bKey = zone.biomeKey || 'meadow';
    const th = BIOME_THEMES[bKey] || BIOME_THEMES.meadow;
    const glowingFloor = bKey === 'cyber' || bKey === 'galaxy' || bKey === 'heaven';

    // Seamless corridor segment: width 38, depth 36 (local z = -18 .. +18)
    mb.addBox(0, -2.0, 0, 42.0, 3.8, ZONE_LEN + 0.4, th.cliff);

    const cols = 8, rows = 8, cellW = 4.6, cellD = ZONE_LEN / rows;
    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const cx = (ix - (cols - 1) * 0.5) * cellW;
        const cz = (iz - (rows - 1) * 0.5) * cellD;
        const isA = (ix + iz) % 2 === 0;
        mb.addBox(cx, 0.05, cz, cellW - 0.06, 0.35, cellD - 0.06, isA ? th.tileA : th.tileB, glowingFloor && isA ? 0.16 : 0);
      }
    }

    // Left & Right side curbs (North & South remain OPEN for seamless walking!)
    mb.addBox(-18.8, 0.55, 0, 1.2, 1.1, ZONE_LEN + 0.2, th.curb, glowingFloor ? 0.3 : 0.05);
    mb.addBox(18.8, 0.55, 0, 1.2, 1.1, ZONE_LEN + 0.2, th.curb, glowingFloor ? 0.3 : 0.05);

    // Center Boss Ring
    mb.addTorus(0, 0.32, 0, 5.2, 0.22, 18, 5, th.ring, 0.55);
    mb.addCylinder(0, 0.2, 0, 4.9, 5.1, 0.16, 14, th.path, 0.18);

    // Open Portal Archway on North Border (-18) leading seamlessly into the next zone!
    addArchGateFrame(mb, 0, 0.2, -ZONE_LEN * 0.5, th.gateP, th.gateA, th.gateG, bKey === 'heaven');

    // Final Golden Heaven Gate Walls at North end of Zone 50!
    if (zone.id === 50) {
      for (let gx = -9.0; gx <= 9.0; gx += 1.8) {
        mb.addCylinder(gx, 4.4, -ZONE_LEN * 0.5, 0.18, 0.18, 8.2, 6, '#FACC15', 0.85);
      }
    }

    function addBiomeProp(dx, dy, dz, sc) {
      if (bKey === 'meadow') addOakTree(mb, dx, dy, dz, sc);
      else if (bKey === 'desert') addDesertPyramid(mb, dx, dy, dz, sc);
      else if (bKey === 'candy') addCandyLollipop(mb, dx, dy, dz, sc);
      else if (bKey === 'jungle') addPalmTree(mb, dx, dy, dz, sc);
      else if (bKey === 'glacier') addCrystalCluster(mb, dx, dy, dz, sc * 1.1, '#38BDF8', '#E0F2FE');
      else if (bKey === 'volcano') addVolcanoSpire(mb, dx, dy, dz, sc);
      else if (bKey === 'reef') addCoralReef(mb, dx, dy, dz, sc);
      else if (bKey === 'cyber') addCyberTower(mb, dx, dy, dz, sc);
      else if (bKey === 'galaxy') addSpaceObelisk(mb, dx, dy, dz, sc);
      else addHeavenPillar(mb, dx, dy, dz, sc);
    }

    // Scenic Biome Props lining Left & Right cliffs outside the arena
    [[-23.5, -10, 1.15], [-23.5, 10, 1.05], [23.5, -10, 1.15], [23.5, 10, 1.05]].forEach(([dx, dz, sc]) => {
      addBiomeProp(dx, 0.1, dz, sc);
    });

    return mb.build(renderer);
  }

  /* ==================== GLOWING 3D ZONE LOCK BARRIER ==================== */
  function buildBarrierMesh(renderer) {
    const mb = new MeshBuilder();
    // Side Energy Pylons
    mb.addCylinder(-17.8, 3.8, 0, 1.0, 1.2, 7.6, 8, '#0F172A');
    mb.addCylinder(17.8, 3.8, 0, 1.0, 1.2, 7.6, 8, '#0F172A');
    mb.addOctahedron(-17.8, 8.4, 0, 0.9, 1.3, 0.9, '#FACC15', 0.98);
    mb.addOctahedron(17.8, 8.4, 0, 0.9, 1.3, 0.9, '#FACC15', 0.98);
    // Horizontal Energy Laser Beams blocking passage
    for (let y = 1.2; y <= 6.8; y += 1.4) {
      mb.addBox(0, y, 0, 35.6, 0.28, 0.28, '#00F5FF', 0.95, 1);
    }
    // Glowing translucent-look vertical forcefield bars
    for (let x = -14; x <= 14; x += 3.5) {
      mb.addBox(x, 3.8, 0, 0.18, 6.8, 0.18, '#FACC15', 0.85, 1);
    }
    // Center Giant Lock Emblem
    mb.addBox(0, 3.8, 0.25, 3.2, 2.8, 0.65, '#F59E0B', 0.72);
    mb.addTorus(0, 5.5, 0.25, 1.1, 0.28, 12, 5, '#FEF08A', 0.92);
    mb.addOctahedron(0, 3.8, 0.68, 0.45, 0.65, 0.25, '#0F172A');
    return mb.build(renderer);
  }

  /* ==================== SCULPTED 3D HOVERBOARD MESHES ==================== */
  function buildHoverboardMesh(renderer, hb) {
    const mb = new MeshBuilder();
    const neonFlag = hb.neonMode === 2 ? 1 : 0;
    // Sleek futuristic deck
    mb.addBox(0, 0.42, 0, 1.55, 0.20, 3.15, hb.color, 0.45, neonFlag);
    mb.addSphere(0, 0.42, 1.52, 0.78, 0.13, 0.65, 5, 8, hb.accent, 0.72, 1);
    mb.addSphere(0, 0.42, -1.52, 0.78, 0.13, 0.65, 5, 8, hb.accent, 0.72, 1);
    // Neon Side Rails
    mb.addBox(-0.82, 0.44, 0, 0.14, 0.16, 2.75, hb.accent, 0.92, 1);
    mb.addBox(0.82, 0.44, 0, 0.14, 0.16, 2.75, hb.accent, 0.92, 1);
    // Rear Twin Thrusters
    mb.addCylinder(-0.45, 0.40, -1.78, 0.22, 0.18, 0.45, 8, '#0F172A');
    mb.addCylinder(0.45, 0.40, -1.78, 0.22, 0.18, 0.45, 8, '#0F172A');
    mb.addSphere(-0.45, 0.40, -2.02, 0.22, 0.22, 0.28, 4, 6, '#00F5FF', 0.98, 1);
    mb.addSphere(0.45, 0.40, -2.02, 0.22, 0.22, 0.28, 4, 6, '#00F5FF', 0.98, 1);
    // Underneath Hover Energy Ring
    mb.addTorus(0, 0.20, 0, 1.15, 0.08, 14, 4, hb.accent, 0.95, 1);
    if (hb.id === 'hb_cosmic') {
      mb.addTorus(0, 0.55, 0, 1.65, 0.07, 14, 4, '#FDE047', 0.98, 1);
    }
    return mb.build(renderer);
  }

  /* ==================== SCULPTED 3D BREAKABLES & LOOT ==================== */
  function buildBreakableMeshes(renderer) {
    const mbCoins = new MeshBuilder();
    [[-0.55, 0.25, 0.35], [0.58, 0.25, 0.3], [0.0, 0.25, -0.52], [-0.25, 0.72, 0.05], [0.32, 0.72, -0.05], [0.02, 1.18, 0.0]].forEach(([cx, cy, cz]) => {
      mbCoins.addCylinder(cx, cy, cz, 0.62, 0.65, 0.24, 10, '#FACC15', 0.22);
      mbCoins.addCylinder(cx, cy + 0.13, cz, 0.42, 0.42, 0.05, 10, '#FEF08A', 0.45);
    });
    mbCoins.addOctahedron(0, 1.95, 0, 0.34, 0.46, 0.34, '#FEF08A', 0.92);

    const mbDiams = new MeshBuilder();
    mbDiams.addCylinder(0, 0.18, 0, 1.05, 1.25, 0.36, 8, '#0E7490');
    mbDiams.addOctahedron(0, 1.35, 0, 0.78, 1.32, 0.78, '#22D3EE', 0.65);
    mbDiams.addOctahedron(-0.68, 0.88, 0.42, 0.46, 0.86, 0.46, '#67E8F9', 0.78);
    mbDiams.addOctahedron(0.72, 0.92, -0.32, 0.48, 0.92, 0.48, '#38BDF8', 0.72);

    const mbChest = new MeshBuilder();
    mbChest.addBox(0, 0.72, 0, 2.15, 1.25, 1.52, '#92400E');
    mbChest.addBox(0, 0.72, 0, 2.26, 0.22, 1.62, '#F59E0B', 0.25);
    mbChest.addSphere(0, 1.38, 0, 1.08, 0.62, 0.78, 6, 10, '#B45309');
    mbChest.addBox(0, 1.18, 0.82, 0.48, 0.56, 0.22, '#FDE047', 0.65);

    const mbSafe = new MeshBuilder();
    mbSafe.addBox(0, 1.18, 0, 2.2, 2.15, 2.0, '#334155');
    mbSafe.addBox(0, 1.18, 0.12, 1.85, 1.82, 1.92, '#475569');
    mbSafe.addCylinder(0, 1.18, 1.08, 0.58, 0.58, 0.16, 10, '#F59E0B', 0.35);
    mbSafe.addSphere(0.68, 1.88, 1.06, 0.14, 0.14, 0.14, 4, 6, '#4ADE80', 0.95);

    const mbBarrel = new MeshBuilder();
    mbBarrel.addCylinder(0, 0.95, 0, 0.96, 1.04, 1.85, 10, '#92400E');
    mbBarrel.addCylinder(0, 0.50, 0, 1.07, 1.07, 0.18, 10, '#334155');
    mbBarrel.addCylinder(0, 1.38, 0, 1.04, 1.04, 0.18, 10, '#334155');
    mbBarrel.addCylinder(0, 1.92, 0, 0.84, 0.84, 0.16, 10, '#FACC15', 0.48);
    mbBarrel.addOctahedron(0.22, 2.24, 0.1, 0.30, 0.36, 0.30, '#FEF08A', 0.85);

    const mbBoss = new MeshBuilder();
    mbBoss.addCylinder(0, 0.22, 0, 3.6, 3.9, 0.44, 14, '#1E1B4B');
    mbBoss.addBox(0, 1.65, 0, 4.4, 2.55, 3.15, '#6B21A8');
    mbBoss.addBox(0, 1.65, 0, 4.65, 0.42, 3.35, '#FACC15', 0.38);
    mbBoss.addBox(-1.65, 1.70, 0, 0.46, 2.68, 3.35, '#FACC15', 0.38);
    mbBoss.addBox(1.65, 1.70, 0, 0.46, 2.68, 3.35, '#FACC15', 0.38);
    mbBoss.addSphere(0, 2.95, 0, 2.25, 1.18, 1.62, 7, 12, '#9333EA', 0.22);
    mbBoss.addBox(0, 2.55, 1.68, 1.05, 1.15, 0.42, '#FDE047', 0.62);
    mbBoss.addOctahedron(0, 2.55, 1.98, 0.38, 0.48, 0.32, '#00F5FF', 0.95);
    mbBoss.addCylinder(0, 4.35, 0, 1.15, 0.92, 0.65, 10, '#FACC15', 0.55);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      mbBoss.addOctahedron(Math.cos(a) * 0.98, 4.95, Math.sin(a) * 0.98, 0.26, 0.48, 0.26, '#FEF08A', 0.85);
    }
    mbBoss.addTorus(0, 2.2, 0, 3.55, 0.14, 16, 5, '#E879F9', 0.9, 1);

    const mbLootCoin = new MeshBuilder();
    mbLootCoin.addCylinder(0, 0, 0, 0.42, 0.42, 0.16, 8, '#FACC15', 0.65);

    const mbLootDiam = new MeshBuilder();
    mbLootDiam.addOctahedron(0, 0, 0, 0.36, 0.52, 0.36, '#22D3EE', 0.9);

    const mbTargetRing = new MeshBuilder();
    mbTargetRing.addTorus(0, 0.18, 0, 2.25, 0.14, 16, 5, '#FDE047', 0.95);

    const mbSkySea = new MeshBuilder();
    mbSkySea.addBox(0, -6.5, 0, 480, 1.0, 480, '#0284C7', 0.12);

    return {
      coins: mbCoins.build(renderer),
      diamonds: mbDiams.build(renderer),
      barrel: mbBarrel.build(renderer),
      chest: mbChest.build(renderer),
      safe: mbSafe.build(renderer),
      boss: mbBoss.build(renderer),
      lootCoin: mbLootCoin.build(renderer),
      lootDiam: mbLootDiam.build(renderer),
      targetRing: mbTargetRing.build(renderer),
      skySea: mbSkySea.build(renderer),
      barrier: buildBarrierMesh(renderer)
    };
  }

  /* ==================== SCULPTED 3D PET RIGS (NORMAL, GOLD, RAINBOW, DARK MATTER, HUGE, TITANIC, MEGA TITANIC) ==================== */
  function buildPetRig(renderer, def, variant) {
    const isGold = variant === 1;
    const isRain = variant === 2;
    const isDM = variant === 3;
    const cMain = isDM ? '#3B0764' : isGold ? '#FACC15' : def.color;
    const cAcc = isDM ? '#E879F9' : isGold ? '#FEF08A' : def.acc;
    const cBelly = isDM ? '#6D28D9' : isGold ? '#FDE68A' : '#FFF7ED';
    const neonFlag = (isRain || isDM) ? 1 : 0;
    const emBase = isDM ? 0.52 : isGold ? 0.32 : 0.08;
    const body = new MeshBuilder();
    let wingL = null, wingR = null;

    body.addBox(0, 0.92, 0, 1.32, 1.18, 1.32, cMain, emBase, neonFlag);
    body.addSphere(0, 0.92, 0, 0.82, 0.74, 0.82, 6, 10, cMain, emBase, neonFlag);
    body.addSphere(0, 0.72, 0.44, 0.56, 0.46, 0.42, 5, 8, cBelly, emBase * 0.5, isRain ? 1 : 0);
    body.addSphere(-0.46, 0.78, 0.62, 0.22, 0.16, 0.18, 4, 6, '#FDA4AF', 0.15);
    body.addSphere(0.46, 0.78, 0.62, 0.22, 0.16, 0.18, 4, 6, '#FDA4AF', 0.15);

    [-0.34, 0.34].forEach(ex => {
      body.addSphere(ex, 1.05, 0.67, 0.18, 0.21, 0.12, 5, 7, isDM ? '#00F5FF' : '#0F172A', isDM ? 0.95 : 0);
      body.addSphere(ex - 0.05, 1.12, 0.76, 0.068, 0.068, 0.05, 4, 5, '#FFFFFF', 0.95);
    });
    body.addSphere(0, 0.84, 0.76, 0.22, 0.15, 0.16, 4, 6, cBelly, emBase * 0.4);
    body.addSphere(0, 0.90, 0.89, 0.095, 0.075, 0.08, 4, 5, '#1E1B4B');

    [[-0.44, 0.44], [0.44, 0.44], [-0.44, -0.44], [0.44, -0.44]].forEach(([fx, fz]) => {
      body.addCapsule(fx, 0.44, fz, fx, 0.14, fz, 0.21, 0.19, 6, cAcc, emBase, neonFlag);
    });

    const b = def.body;
    if (b === 'cat') {
      body.addCylinder(-0.48, 1.66, 0.08, 0.04, 0.28, 0.52, 6, cMain, emBase, neonFlag);
      body.addCylinder(0.48, 1.66, 0.08, 0.04, 0.28, 0.52, 6, cMain, emBase, neonFlag);
      body.addCapsule(0, 0.65, -0.68, 0, 1.38, -1.18, 0.14, 0.11, 6, cAcc, emBase, neonFlag);
    } else if (b === 'dog') {
      body.addCapsule(-0.74, 1.32, 0.12, -0.88, 0.72, 0.24, 0.20, 0.24, 6, cAcc, emBase, neonFlag);
      body.addCapsule(0.74, 1.32, 0.12, 0.88, 0.72, 0.24, 0.20, 0.24, 6, cAcc, emBase, neonFlag);
      body.addCapsule(0, 0.78, -0.68, 0, 1.25, -1.06, 0.16, 0.12, 6, cAcc, emBase, neonFlag);
    } else if (b === 'bunny') {
      body.addCapsule(-0.36, 1.56, 0.05, -0.44, 2.38, -0.05, 0.18, 0.15, 6, cMain, emBase, neonFlag);
      body.addCapsule(0.36, 1.56, 0.05, 0.44, 2.38, -0.05, 0.18, 0.15, 6, cMain, emBase, neonFlag);
      body.addSphere(0, 0.65, -0.82, 0.28, 0.28, 0.28, 5, 7, '#FFFFFF', 0.25);
    } else if (b === 'fox') {
      body.addCylinder(-0.52, 1.72, 0.06, 0.04, 0.30, 0.62, 6, cMain, emBase, neonFlag);
      body.addCylinder(0.52, 1.72, 0.06, 0.04, 0.30, 0.62, 6, cMain, emBase, neonFlag);
      const tailAngles = (def.isHuge || def.isTitanic) ? [-0.65, -0.32, 0, 0.32, 0.65] : [-0.35, 0, 0.35];
      tailAngles.forEach(ang => {
        const tx = Math.sin(ang) * 0.95, tz = -0.72 - Math.cos(ang) * 0.72;
        body.addCapsule(0, 0.72, -0.66, tx, 1.38, tz, 0.18, 0.22, 6, cMain, emBase, neonFlag);
        body.addSphere(tx, 1.44, tz - 0.1, 0.22, 0.22, 0.22, 4, 6, cAcc, 0.65, 1);
      });
    } else if (b === 'mushroom') {
      body.addSphere(0, 1.62, 0, 1.25, 0.68, 1.25, 6, 10, cMain, emBase, neonFlag);
      body.addSphere(0.6, 1.98, 0.45, 0.22, 0.16, 0.22, 4, 6, '#FFF1F2', 0.45);
      body.addSphere(-0.62, 1.95, 0.4, 0.22, 0.16, 0.22, 4, 6, '#FFF1F2', 0.45);
    } else if (b === 'panda') {
      body.addSphere(-0.56, 1.62, 0.05, 0.28, 0.28, 0.24, 5, 7, cAcc, emBase, neonFlag);
      body.addSphere(0.56, 1.62, 0.05, 0.28, 0.28, 0.24, 5, 7, cAcc, emBase, neonFlag);
    } else if (b === 'stag') {
      [-1, 1].forEach(side => {
        body.addCapsule(side * 0.35, 1.56, 0.05, side * 0.72, 2.25, -0.1, 0.10, 0.07, 5, cAcc, 0.55, 1);
        body.addCapsule(side * 0.58, 1.92, -0.02, side * 1.05, 2.18, 0.18, 0.08, 0.05, 5, cAcc, 0.55, 1);
      });
    } else if (b === 'jellyfish') {
      body.addSphere(0, 1.48, 0, 1.05, 0.65, 1.05, 6, 9, cAcc, 0.62, 1);
    } else if (b === 'crab') {
      [-1, 1].forEach(side => {
        body.addCapsule(side * 0.72, 0.92, 0.38, side * 1.25, 1.28, 0.72, 0.14, 0.16, 5, cMain, emBase, neonFlag);
        body.addSphere(side * 1.32, 1.38, 0.85, 0.32, 0.28, 0.34, 5, 7, cAcc, 0.35, 1);
      });
    } else if (b === 'axolotl') {
      [-1, 1].forEach(side => {
        [1.36, 1.08, 0.82].forEach((gy, gi) => {
          body.addCapsule(side * 0.74, gy, 0.14, side * (1.28 + gi * 0.05), gy + 0.14, 0.04, 0.11, 0.08, 5, cAcc, 0.68, 1);
        });
      });
    } else if (b === 'narwhal' || b === 'unicorn') {
      body.addCapsule(0, 1.52, 0.48, 0, 2.38, 0.98, 0.16, 0.02, 6, '#FEF08A', 0.85, 1);
      body.addSphere(0, 1.64, 0.0, 0.34, 0.34, 0.58, 5, 7, cAcc, 0.55, 1);
    } else if (b === 'shark') {
      body.addCapsule(0, 1.52, 0.02, 0, 2.25, -0.30, 0.18, 0.05, 6, cMain, emBase, neonFlag);
      body.addCapsule(0, 0.85, -0.72, 0, 1.28, -1.42, 0.22, 0.08, 6, cAcc, 0.4, 1);
    } else if (b === 'spider') {
      [-1, 1].forEach(side => {
        [-0.4, 0, 0.4].forEach(lz => {
          body.addCapsule(side * 0.72, 0.85, lz, side * 1.38, 1.15, lz * 1.4, 0.09, 0.07, 5, '#1E1B4B');
          body.addCapsule(side * 1.38, 1.15, lz * 1.4, side * 1.58, 0.14, lz * 1.7, 0.07, 0.05, 5, cAcc, 0.45, 1);
        });
      });
    } else if (b === 'golem') {
      body.addOctahedron(0, 0.95, 0.78, 0.28, 0.36, 0.18, '#FACC15', 0.95, 1);
      body.addBox(-1.05, 1.15, 0.0, 0.56, 0.72, 0.68, cAcc, 0.45, 1);
      body.addBox(1.05, 1.15, 0.0, 0.56, 0.72, 0.68, cAcc, 0.45, 1);
    } else if (b === 'starfish') {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
        body.addCapsule(0, 0.95, -0.2, Math.cos(a) * 1.35, 0.95 + Math.sin(a) * 1.35, -0.25, 0.24, 0.06, 5, cMain, 0.48, 1);
      }
      body.addTorus(0, 1.98, 0, 0.62, 0.10, 10, 5, cAcc, 0.9, 1);
    } else if (b === 'dragon' || b === 'bird' || b === 'butterfly') {
      if (b === 'dragon') {
        body.addCapsule(-0.36, 1.56, -0.05, -0.62, 2.28, -0.45, 0.14, 0.04, 5, cAcc, 0.65, 1);
        body.addCapsule(0.36, 1.56, -0.05, 0.62, 2.28, -0.45, 0.14, 0.04, 5, cAcc, 0.65, 1);
        body.addCapsule(0, 0.68, -0.72, 0, 0.85, -1.62, 0.22, 0.07, 6, cMain, emBase, neonFlag);
      } else if (b === 'bird') {
        body.addOctahedron(0, 0.88, 0.92, 0.18, 0.15, 0.28, '#FACC15', 0.55);
      }
    }

    const hasWings = b === 'dragon' || b === 'bird' || b === 'butterfly' || def.isTitanic || def.isMegaTitanic;
    if (hasWings) {
      const mbWL = new MeshBuilder();
      const mbWR = new MeshBuilder();
      const wCol = isGold ? '#FEF08A' : cAcc;
      const wSpan = def.isMegaTitanic ? 1.85 : def.isTitanic ? 1.6 : 1.35;
      mbWL.addDoubleQuad([0, 0, 0.28], [-wSpan, 0.62, 0.38], [-wSpan * 1.15, -0.18, -0.58], [0, -0.12, -0.42], wCol, 0.68, 1);
      mbWL.addCapsule(0, 0, 0.28, -wSpan, 0.62, 0.38, 0.10, 0.06, 5, cMain, emBase, neonFlag);
      mbWR.addDoubleQuad([0, 0, 0.28], [wSpan, 0.62, 0.38], [wSpan * 1.15, -0.18, -0.58], [0, -0.12, -0.42], wCol, 0.68, 1);
      mbWR.addCapsule(0, 0, 0.28, wSpan, 0.62, 0.38, 0.10, 0.06, 5, cMain, emBase, neonFlag);
      wingL = mbWL.build(renderer);
      wingR = mbWR.build(renderer);
    }

    if (def.isHuge || def.isTitanic || def.isMegaTitanic) {
      body.addCylinder(0, 1.88, 0, 0.52, 0.42, 0.32, 8, '#FACC15', 0.78);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        body.addOctahedron(Math.cos(a) * 0.44, 2.18, Math.sin(a) * 0.44, 0.13, 0.22, 0.13, '#FEF08A', 0.92);
      }
      body.addTorus(0, 0.85, 0, 1.32, 0.09, 14, 5, def.isMegaTitanic ? '#E879F9' : '#FDE047', 0.92, 1);
    }
    if (def.isTitanic || def.isMegaTitanic) {
      body.addTorus(0, 2.45, 0, 0.95, 0.08, 14, 5, '#00F5FF', 0.95, 1);
    }
    if (def.isMegaTitanic) {
      body.addTorus(0, 1.45, 0, 1.72, 0.11, 16, 5, '#FDE047', 0.96, 1);
    }

    const scale = def.isMegaTitanic ? 4.15 : def.isTitanic ? 2.35 : def.isHuge ? 1.58 : 0.90;
    const neonMode = (isRain || def.isMegaTitanic) ? 2 : (isDM || isGold || def.isHuge || def.isTitanic) ? 1 : 0;
    const neonColor = isDM ? '#E879F9' : isGold ? '#FACC15' : def.acc;

    return { body: body.build(renderer), wingL, wingR, scale, neonMode, neonColor };
  }

  return {
    ZONE_LEN,
    ZONE_HALF_W,
    EGG_PEDESTALS,
    getZoneCenterZ,
    getZoneBorderZ,
    getZoneIdAtZ,
    buildEggPlazaWorld,
    buildZoneWorld,
    buildBreakableMeshes,
    buildHoverboardMesh,
    buildPetRig
  };
})();
