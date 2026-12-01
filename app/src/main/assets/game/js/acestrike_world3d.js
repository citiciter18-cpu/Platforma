/* AceStrike 3D — WebGL Tactical Arenas, 3D Soldiers, 23 Weapons, 7 Knives & 4 CS2 Grenades with Grips */
window.AceStrikeWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;
  const Data = window.AceStrikeData;

  /* ==================== TACTICAL MAP BUILDER WITH COLLIDERS ==================== */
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

    const wh = 8.5;
    addSolidBox(0, wh * 0.5, -S - 1, S * 2 + 4, wh, 2, map.wallMain);
    addSolidBox(0, wh * 0.5, S + 1, S * 2 + 4, wh, 2, map.wallMain);
    addSolidBox(-S - 1, wh * 0.5, 0, 2, wh, S * 2 + 4, map.wallMain);
    addSolidBox(S + 1, wh * 0.5, 0, 2, wh, S * 2 + 4, map.wallMain);
    mb.addBox(0, wh + 0.35, -S - 1, S * 2 + 4, 0.7, 2.3, map.wallTrim);
    mb.addBox(0, wh + 0.35, S + 1, S * 2 + 4, 0.7, 2.3, map.wallTrim);
    mb.addBox(-S - 1, wh + 0.35, 0, 2.3, 0.7, S * 2 + 4, map.wallTrim);
    mb.addBox(S + 1, wh + 0.35, 0, 2.3, 0.7, S * 2 + 4, map.wallTrim);

    const towers = [
      [-S - 10, 14, -26, 12, 28, 12],
      [S + 10, 12, -18, 12, 24, 14],
      [-20, 11, -S - 10, 16, 22, 10],
      [22, 15, -S - 12, 14, 30, 12],
      [20, 11, S + 10, 15, 22, 10],
      [-24, 13, S + 12, 14, 26, 12]
    ];
    towers.forEach(t => {
      mb.addBox(t[0], t[1], t[2], t[3], t[4], t[5], map.wallTrim);
      mb.addBox(t[0], t[1] + t[4] * 0.35, t[2], t[3] + 0.5, 1.2, t[5] + 0.5, map.accentColor, mapId === 'cyber_arena' ? 0.85 : 0.25);
    });

    const addCrate = (cx, yBot, cz, size) => {
      const s = size || 2.4;
      addSolidBox(cx, yBot + s * 0.5, cz, s, s, s, map.crateColor, 0, 0, 'crate');
      mb.addBox(cx, yBot + s - 0.12, cz, s + 0.08, 0.22, s + 0.08, map.wallTrim);
      mb.addBox(cx, yBot + 0.12, cz, s + 0.08, 0.22, s + 0.08, map.wallTrim);
    };

    const addContainer = (cx, cz, sx, sz, col) => {
      const h = 3.6;
      addSolidBox(cx, h * 0.5, cz, sx, h, sz, col || map.containerColor, 0, 0, 'container');
      mb.addBox(cx, h + 0.15, cz, sx + 0.1, 0.25, sz + 0.1, map.accentColor, mapId === 'cyber_arena' ? 0.9 : 0.25);
    };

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

    addSolidBox(0, 1.8, -34, 12, 3.6, 2.0, map.wallTrim);
    addSolidBox(0, 1.8, 34, 12, 3.6, 2.0, map.wallTrim);
    mb.addBox(0, 3.7, -34, 11.5, 0.32, 2.2, '#38BDF8', 0.9);
    mb.addBox(0, 3.7, 34, 11.5, 0.32, 2.2, '#EF4444', 0.9);

    addCrate(-36, 0, -32, 2.6);
    addCrate(-33.2, 0, -32, 2.4);
    addCrate(36, 0, 32, 2.6);
    addCrate(33.2, 0, 32, 2.4);

    if (mapId === 'cyber_arena') {
      mb.addBox(0, 0.04, 0, 0.5, 0.06, S * 1.9, '#22D3EE', 0.95);
      mb.addBox(0, 0.04, 0, S * 1.9, 0.06, 0.5, '#D946EF', 0.95);
    }

    const blueSpawns = [
      { x: 0, z: -40 }, { x: -12, z: -39 }, { x: 12, z: -39 }, { x: -24, z: -36 }, { x: 24, z: -36 }
    ];
    const redSpawns = [
      { x: 0, z: 40 }, { x: -12, z: 39 }, { x: 12, z: 39 }, { x: -24, z: 36 }, { x: 24, z: 36 }
    ];
    const waypoints = [
      { x: 0, z: -26 }, { x: -18, z: -20 }, { x: 18, z: -20 },
      { x: -32, z: 0 }, { x: -8, z: -7 }, { x: 8, z: 7 }, { x: 32, z: 0 },
      { x: -18, z: 20 }, { x: 18, z: 20 }, { x: 0, z: 26 },
      { x: 0, z: 0 }, { x: -22, z: -8 }, { x: 22, z: 8 }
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

  /* ==================== HELPER: FIRST-PERSON TACTICAL GLOVE HAND ==================== */
  function addGlovedForearmRight(mb, glv, glvEm, hx, hy, hz) {
    mb.addCapsule(hx + 0.14, hy - 0.19, hz + 0.34, hx + 0.02, hy - 0.03, hz + 0.03, 0.056, 0.048, 8, glv.main);
    // Tactical cuff stripe
    mb.addBox(hx + 0.07, hy - 0.10, hz + 0.18, 0.104, 0.034, 0.05, glv.accent, glvEm);
    // Palm & knuckles
    mb.addBox(hx, hy, hz, 0.088, 0.082, 0.105, glv.trim);
    mb.addBox(hx, hy + 0.015, hz - 0.01, 0.094, 0.024, 0.058, glv.accent, glvEm);
  }

  /* ==================== 7 DETAILED 3D FIRST-PERSON KNIVES ==================== */
  function buildKnifeViewmodel(renderer, knifeId, finishId, gloveId) {
    const mb = new MeshBuilder();
    const glv = Data.getGloveById(gloveId);
    const glvEm = glv.neon ? 0.7 : 0.1;
    const knf = Data.getKnifeById(knifeId);
    const fin = Data.getKnifeFinishById(finishId || knf.defaultFinish);
    const em = fin.neon ? 0.95 : 0.22;
    const ne = fin.rainbow ? 1 : 0;

    // Right tactical gloved hand holding knife cleanly in foreground
    addGlovedForearmRight(mb, glv, glvEm, 0.22, -0.22, -0.46);
    // Curled fingers around hilt
    mb.addBox(0.185, -0.19, -0.50, 0.038, 0.072, 0.082, glv.main);
    mb.addBox(0.255, -0.18, -0.48, 0.032, 0.048, 0.065, glv.trim);

    if (knf.id === 'knf_butterfly') {
      // Twin skeletonized balisong handles with glowing hole accents + faceted ice-crystal blade
      mb.addBox(0.20, -0.21, -0.52, 0.018, 0.030, 0.18, fin.handle);
      mb.addBox(0.24, -0.21, -0.52, 0.018, 0.030, 0.18, fin.handle);
      mb.addBox(0.20, -0.21, -0.52, 0.021, 0.012, 0.12, fin.edge, em, ne);
      mb.addBox(0.24, -0.21, -0.52, 0.021, 0.012, 0.12, fin.edge, em, ne);
      // Crystalline jagged balisong blade pointing upward-forward
      mb.addBox(0.22, -0.07, -0.60, 0.015, 0.22, 0.055, fin.blade, em * 0.55, ne);
      mb.addBox(0.22, -0.01, -0.63, 0.018, 0.16, 0.036, fin.blade2, em * 0.85, ne);
      mb.addCone(0.22, 0.10, -0.64, 0.024, 0.11, 4, fin.edge, em, ne);
    } else if (knf.id === 'knf_flip') {
      // Sleek curved folding grip + sharp faceted purple/crystalline upswept blade
      mb.addBox(0.22, -0.21, -0.50, 0.032, 0.044, 0.17, fin.handle);
      mb.addCylinder(0.22, -0.16, -0.56, 0.022, 0.022, 0.038, 8, fin.edge, em, ne);
      mb.addBox(0.22, -0.06, -0.63, 0.014, 0.20, 0.052, fin.blade, em * 0.5, ne);
      mb.addBox(0.22, 0.02, -0.67, 0.017, 0.14, 0.034, fin.blade2, em * 0.9, ne);
      mb.addCone(0.22, 0.12, -0.69, 0.022, 0.09, 4, fin.edge, em, ne);
    } else if (knf.id === 'knf_karambit') {
      // Iconic Karambit: glowing finger ring + reverse curved claw crescent blade curving left!
      mb.addTorus(0.22, -0.15, -0.49, 0.036, 0.011, 14, 6, fin.edge, em, ne);
      mb.addBox(0.16, -0.13, -0.54, 0.10, 0.036, 0.042, fin.handle);
      // Curved claw segments sweeping inward/left
      mb.addBox(0.08, -0.11, -0.58, 0.11, 0.038, 0.018, fin.blade, em * 0.65, ne);
      mb.addBox(0.01, -0.15, -0.60, 0.09, 0.032, 0.016, fin.blade2, em * 0.9, ne);
      mb.addBox(-0.04, -0.21, -0.61, 0.055, 0.024, 0.015, fin.edge, em, ne);
      // Glowing outer razor arc
      mb.addBox(0.06, -0.09, -0.59, 0.13, 0.014, 0.020, fin.edge, em, ne);
    } else if (knf.id === 'knf_kitchen') {
      // Sleek broad tapered steel kitchen/combat blade
      mb.addBox(0.22, -0.20, -0.49, 0.032, 0.042, 0.15, fin.handle);
      mb.addBox(0.22, -0.12, -0.66, 0.012, 0.078, 0.24, fin.blade, em * 0.25, ne);
      mb.addBox(0.22, -0.09, -0.78, 0.014, 0.046, 0.14, fin.blade2, em * 0.45, ne);
      mb.addBox(0.22, -0.155, -0.68, 0.015, 0.012, 0.28, fin.edge, em, ne);
    } else if (knf.id === 'knf_kukri') {
      // Heavy forward-bent Kukri machete with wide gold-accented belly
      mb.addBox(0.22, -0.21, -0.49, 0.034, 0.046, 0.16, fin.handle);
      mb.addBox(0.22, -0.14, -0.62, 0.016, 0.064, 0.16, fin.blade, em * 0.4, ne);
      mb.addBox(0.20, -0.09, -0.76, 0.018, 0.088, 0.17, fin.blade2, em * 0.75, ne);
      mb.addBox(0.18, -0.05, -0.87, 0.016, 0.052, 0.10, fin.edge, em, ne);
      mb.addBox(0.20, -0.135, -0.74, 0.020, 0.014, 0.24, fin.edge, em, ne);
    } else if (knf.id === 'knf_mantis') {
      // Futuristic split twin-prong cyber balisong (Mantis)
      mb.addBox(0.195, -0.21, -0.51, 0.018, 0.032, 0.18, fin.handle);
      mb.addBox(0.245, -0.21, -0.51, 0.018, 0.032, 0.18, fin.handle);
      mb.addCylinder(0.22, -0.15, -0.56, 0.022, 0.022, 0.035, 8, fin.edge, em, ne);
      // Twin split neon prongs with glowing center channel!
      mb.addBox(0.195, -0.01, -0.66, 0.016, 0.28, 0.028, fin.blade2, em * 0.9, ne);
      mb.addBox(0.245, 0.01, -0.66, 0.016, 0.28, 0.028, fin.blade2, em * 0.9, ne);
      mb.addCone(0.195, 0.15, -0.66, 0.016, 0.09, 4, fin.edge, em, ne);
      mb.addCone(0.245, 0.17, -0.66, 0.016, 0.09, 4, fin.edge, em, ne);
    } else {
      // knf_kunai: ninja diamond blade + wrapped hilt + pommel finger ring
      mb.addTorus(0.22, -0.27, -0.43, 0.032, 0.009, 14, 6, fin.edge, em, ne);
      mb.addCylinder(0.22, -0.19, -0.49, 0.018, 0.020, 0.14, 8, fin.handle);
      mb.addOctahedron(0.22, 0.01, -0.64, 0.048, 0.18, 0.022, fin.blade, em * 0.6, ne);
      mb.addOctahedron(0.22, 0.02, -0.645, 0.022, 0.16, 0.028, fin.edge, em, ne);
    }

    return { mesh: mb.build(renderer), rainbow: !!fin.rainbow, accent: fin.edge, animType: knf.animType };
  }

  /* ==================== 4 DETAILED CS2-STYLE 3D GRENADES WITH REALISTIC HAND GRIPS ==================== */
  function buildGrenadeViewmodel(renderer, grenadeId, gSkinId, gloveId) {
    const mb = new MeshBuilder();
    const glv = Data.getGloveById(gloveId);
    const glvEm = glv.neon ? 0.7 : 0.1;
    const g = Data.getGrenadeById(grenadeId);
    const s = Data.getGrenadeSkinById(gSkinId || 'grd_cs2');
    const em = s.neon ? 0.9 : 0.16;
    const ne = s.rainbow ? 1 : 0;

    if (g.id === 'he') {
      // --- ХАЕШКА (HE): Full-palm grip from below, thumb pressing safety lever, pin ring aimed left toward screen center ---
      addGlovedForearmRight(mb, glv, glvEm, 0.21, -0.27, -0.44);
      // Fingers tightly hugging lower half of rounded HE body
      mb.addBox(0.165, -0.23, -0.47, 0.035, 0.072, 0.088, glv.main);
      mb.addBox(0.255, -0.21, -0.46, 0.032, 0.068, 0.065, glv.trim); // Thumb pressing lever on right side!
      // Rounded dark-green/skinned HE grenade body
      mb.addSphere(0.205, -0.165, -0.48, 0.072, 0.092, 0.072, 10, 12, s.heBody, em * 0.25, ne);
      // Bright yellow center identification band
      mb.addCylinder(0.205, -0.165, -0.48, 0.074, 0.074, 0.028, 12, s.heBand, Math.max(0.55, em), ne);
      // Chunky top metallic fuse block
      mb.addBox(0.205, -0.068, -0.48, 0.044, 0.042, 0.044, '#475569');
      mb.addCylinder(0.205, -0.09, -0.48, 0.032, 0.034, 0.024, 8, '#334155');
      // Safety lever/spoon curving down right side under thumb
      mb.addBox(0.252, -0.125, -0.48, 0.016, 0.105, 0.028, '#64748B');
      // Silver pull-pin ring aimed LEFT toward screen center for off-hand pull!
      mb.addTorus(0.145, -0.068, -0.48, 0.028, 0.0065, 14, 6, '#F1F5F9', 0.55);
      return { mesh: mb.build(renderer), rainbow: !!s.rainbow, accent: s.heBand, grenadeType: 'he' };
    }

    if (g.id === 'flash') {
      // --- ФЛЕШКА (Flashbang): Narrow cylindrical finger grip around middle, upper fuse + long lever completely open ---
      addGlovedForearmRight(mb, glv, glvEm, 0.22, -0.25, -0.44);
      // Narrow mid-cylinder wrap fingers (top stays fully exposed!)
      mb.addBox(0.165, -0.18, -0.47, 0.032, 0.056, 0.078, glv.main);
      mb.addBox(0.25, -0.18, -0.46, 0.028, 0.048, 0.068, glv.trim);
      // Compact metallic cylinder
      mb.addCylinder(0.205, -0.16, -0.48, 0.052, 0.052, 0.19, 12, s.flBody, em * 0.25, ne);
      // Bright blue identification stripe around center
      mb.addCylinder(0.205, -0.16, -0.48, 0.055, 0.055, 0.038, 12, s.flBand, Math.max(0.65, em), ne);
      // Circular dark vent ports along top & bottom metallic collar
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        const vx = 0.205 + Math.cos(ang) * 0.052;
        const vz = -0.48 + Math.sin(ang) * 0.052;
        mb.addBox(vx, -0.105, vz, 0.015, 0.015, 0.015, '#090D16');
        mb.addBox(vx, -0.215, vz, 0.015, 0.015, 0.015, '#090D16');
      }
      // Fully open top fuse head + long spoon lever + pin ring
      mb.addBox(0.205, -0.048, -0.48, 0.042, 0.044, 0.042, '#334155');
      mb.addBox(0.252, -0.115, -0.48, 0.015, 0.14, 0.024, '#CBD5E1');
      mb.addTorus(0.155, -0.045, -0.48, 0.026, 0.006, 14, 6, '#F8FAFC', 0.6);
      return { mesh: mb.build(renderer), rainbow: !!s.rainbow, accent: s.flBand, grenadeType: 'flash' };
    }

    if (g.id === 'smoke') {
      // --- ДЫМОВАЯ (Smoke): Tall vertical grey metal canister held at middle, thumb over index finger, pin ring facing player ---
      addGlovedForearmRight(mb, glv, glvEm, 0.22, -0.25, -0.44);
      // Vertical middle grip with thumb neatly tucked over index finger
      mb.addBox(0.162, -0.18, -0.47, 0.032, 0.068, 0.082, glv.main);
      mb.addBox(0.205, -0.155, -0.42, 0.055, 0.028, 0.032, glv.trim); // Thumb resting over index
      // Tall metallic grey cylinder
      mb.addCylinder(0.205, -0.155, -0.48, 0.050, 0.050, 0.24, 12, s.smBody, em * 0.25, ne);
      // White / silver upper & lower stencil markings
      mb.addCylinder(0.205, -0.09, -0.48, 0.053, 0.053, 0.022, 12, s.smBand, Math.max(0.45, em), ne);
      mb.addCylinder(0.205, -0.22, -0.48, 0.053, 0.053, 0.018, 12, s.smBand, Math.max(0.4, em), ne);
      // Flat top cap + compact striker fuse
      mb.addCylinder(0.205, -0.028, -0.48, 0.052, 0.052, 0.016, 12, '#475569');
      mb.addBox(0.205, -0.008, -0.48, 0.032, 0.028, 0.032, '#334155');
      // Pull-pin ring facing straight back toward the player (+Z)!
      mb.addTorus(0.205, -0.022, -0.435, 0.026, 0.006, 14, 6, '#FFFFFF', 0.65);
      return { mesh: mb.build(renderer), rainbow: !!s.rainbow, accent: s.smBand, grenadeType: 'smoke' };
    }

    // --- МОЛИК (Molotov): Tilted green glass bottle in right hand + LEFT HAND holding open lighter with flickering flame at wick! ---
    // Right hand holding mid/lower bottle at a slight tilt
    addGlovedForearmRight(mb, glv, glvEm, 0.23, -0.28, -0.45);
    mb.addBox(0.18, -0.22, -0.47, 0.032, 0.068, 0.075, glv.main);
    // Green glass bottle lower body + inner amber liquid + worn label
    mb.addCylinder(0.21, -0.20, -0.49, 0.055, 0.057, 0.155, 12, s.molGlass, em * 0.35, ne);
    mb.addCylinder(0.21, -0.23, -0.49, 0.050, 0.051, 0.088, 10, s.molLiquid, 0.65, ne);
    mb.addCylinder(0.21, -0.175, -0.49, 0.059, 0.059, 0.054, 12, s.molLabel);
    // Tapered bottle shoulder & narrow glass neck
    mb.addCylinder(0.20, -0.105, -0.495, 0.026, 0.055, 0.052, 10, s.molGlass, em * 0.35, ne);
    mb.addCylinder(0.19, -0.048, -0.50, 0.024, 0.026, 0.075, 10, s.molGlass, em * 0.35, ne);
    // Stuffed cloth rag wick emerging from neck
    mb.addCapsule(0.19, -0.015, -0.50, 0.165, 0.048, -0.505, 0.022, 0.015, 7, '#E2E8F0');
    // Glowing blazing fire on the cloth wick!
    mb.addOctahedron(0.16, 0.078, -0.505, 0.036, 0.062, 0.036, s.molFlame, 1.0, ne);
    mb.addOctahedron(0.16, 0.072, -0.505, 0.020, 0.038, 0.020, '#FEF08A', 1.0);

    // LEFT HAND IN FRAME holding open Zippo-style metal lighter right beside the wick!
    mb.addCapsule(-0.22, -0.34, -0.16, -0.05, -0.12, -0.48, 0.054, 0.044, 7, glv.main);
    mb.addBox(-0.04, -0.10, -0.50, 0.082, 0.075, 0.088, glv.trim);
    mb.addBox(-0.04, -0.09, -0.50, 0.086, 0.022, 0.052, glv.accent, glvEm);
    // Open metallic lighter body + flipped lid + bright lighter flame!
    mb.addBox(0.028, -0.055, -0.505, 0.038, 0.062, 0.024, '#CBD5E1', 0.25);
    mb.addBox(0.002, -0.005, -0.505, 0.028, 0.034, 0.022, '#94A3B8'); // Flipped-open lid
    mb.addBox(0.034, -0.015, -0.505, 0.018, 0.022, 0.018, '#F59E0B', 0.5); // Chimney guard
    mb.addOctahedron(0.052, 0.026, -0.505, 0.022, 0.044, 0.022, s.molFlame, 1.0);
    mb.addOctahedron(0.052, 0.022, -0.505, 0.012, 0.024, 0.012, '#FFFFFF', 1.0);

    return { mesh: mb.build(renderer), rainbow: !!s.rainbow, accent: s.molFlame, grenadeType: 'molotov' };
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
    const glvEm = glv.neon ? 0.7 : 0.1;
    const w = Data.getWeaponById(weaponId);
    const sk = Data.getSkinById(skinId || w.defaultSkin);
    const em = sk.neon ? 0.95 : 0.14;
    const ne = sk.rainbow ? 1 : 0;

    // Right gloved hand gripping pistol grip
    addGlovedForearmRight(mb, glv, glvEm, 0.23, -0.25, -0.42);

    // --- 7 PISTOLS ---
    if (w.type === 'pistol') {
      if (w.id === 'revolver') {
        mb.addBox(0.22, -0.24, -0.43, 0.044, 0.13, 0.068, '#1E293B');
        mb.addCapsule(0.22, -0.16, -0.47, 0.22, -0.16, -0.57, 0.042, 0.042, 10, '#CBD5E1');
        mb.addBox(0.22, -0.15, -0.70, 0.042, 0.056, 0.28, sk.body);
        mb.addBox(0.22, -0.125, -0.70, 0.046, 0.020, 0.24, sk.accent, em, ne);
        return { mesh: mb.build(renderer), rainbow: !!sk.rainbow, accent: sk.accent };
      }
      if (w.id === 'tec9') {
        mb.addBox(0.22, -0.165, -0.58, 0.058, 0.070, 0.36, sk.body);
        mb.addBox(0.22, -0.155, -0.58, 0.062, 0.028, 0.30, sk.accent, em, ne);
        mb.addCapsule(0.22, -0.16, -0.72, 0.22, -0.16, -0.90, 0.024, 0.024, 8, sk.trim);
        mb.addBox(0.22, -0.29, -0.60, 0.036, 0.22, 0.052, '#0F172A');
        mb.addBox(0.22, -0.24, -0.43, 0.044, 0.13, 0.065, sk.trim);
        return { mesh: mb.build(renderer), rainbow: !!sk.rainbow, accent: sk.accent };
      }
      const isUsp = w.id === 'usps';
      const isDeagle = w.id === 'deagle';
      mb.addBox(0.22, -0.17, -0.54, isDeagle ? 0.062 : 0.054, isDeagle ? 0.084 : 0.072, isDeagle ? 0.38 : 0.32, sk.body);
      mb.addBox(0.22, -0.15, -0.55, isDeagle ? 0.066 : 0.058, 0.030, isDeagle ? 0.32 : 0.26, sk.accent, em, ne);
      mb.addBox(0.22, -0.25, -0.43, 0.046, 0.14, 0.07, sk.trim);
      if (isUsp) {
        mb.addCapsule(0.22, -0.16, -0.69, 0.22, -0.16, -0.98, 0.024, 0.024, 8, '#1E293B');
        mb.addBox(0.22, -0.16, -0.88, 0.054, 0.016, 0.04, sk.accent, em, ne);
      }
      mb.addBox(0.20, -0.125, -0.39, 0.012, 0.018, 0.02, '#FFFFFF', 0.8);
      mb.addBox(0.24, -0.125, -0.39, 0.012, 0.018, 0.02, '#FFFFFF', 0.8);
      mb.addBox(0.22, -0.125, -0.69, 0.012, 0.02, 0.02, '#38BDF8', 0.9);
      return { mesh: mb.build(renderer), rainbow: !!sk.rainbow, accent: sk.accent };
    }

    // Left support arm holding handguard
    mb.addCapsule(-0.12, -0.48, -0.18, 0.16, -0.26, -0.64, 0.056, 0.046, 7, glv.main);
    mb.addBox(0.19, -0.23, -0.66, 0.085, 0.07, 0.11, glv.trim);
    mb.addBox(0.19, -0.23, -0.66, 0.09, 0.022, 0.06, glv.accent, glvEm);

    // --- RPG-7 ---
    if (w.id === 'rpg7') {
      mb.addCapsule(0.23, -0.14, -0.14, 0.23, -0.14, -1.06, 0.048, 0.048, 10, sk.body);
      mb.addCapsule(0.23, -0.14, -0.46, 0.23, -0.14, -0.80, 0.062, 0.062, 10, '#9A4E24');
      mb.addBox(0.23, -0.14, -0.62, 0.132, 0.025, 0.24, sk.accent, em, ne);
      // Giant olive/skinned warhead protruding straight forward (-Z)!
      mb.addCapsule(0.23, -0.14, -1.06, 0.23, -0.14, -1.24, 0.052, 0.092, 10, '#4D7C0F', em * 0.25, ne);
      mb.addCapsule(0.23, -0.14, -1.24, 0.23, -0.14, -1.48, 0.092, 0.012, 10, '#4D7C0F', em * 0.25, ne);
      mb.addCapsule(0.23, -0.14, -1.22, 0.23, -0.14, -1.26, 0.098, 0.098, 10, sk.accent, em, ne);
      return { mesh: mb.build(renderer), rainbow: !!sk.rainbow, accent: sk.accent };
    }

    // --- GRENADE LAUNCHER (6-Chamber Drum) ---
    if (w.id === 'glauncher') {
      mb.addBox(0.22, -0.18, -0.48, 0.076, 0.10, 0.28, sk.body);
      mb.addCapsule(0.22, -0.19, -0.58, 0.22, -0.19, -0.78, 0.090, 0.090, 12, sk.trim);
      mb.addCapsule(0.22, -0.19, -0.66, 0.22, -0.19, -0.70, 0.096, 0.096, 12, sk.accent, em, ne);
      mb.addCapsule(0.22, -0.15, -0.76, 0.22, -0.15, -1.14, 0.044, 0.044, 10, '#1E293B');
      mb.addBox(0.22, -0.10, -0.64, 0.05, 0.04, 0.14, '#0F172A');
      return { mesh: mb.build(renderer), rainbow: !!sk.rainbow, accent: sk.accent };
    }

    // --- XM1014 SHOTGUN ---
    if (w.id === 'xm1014') {
      mb.addBox(0.22, -0.18, -0.56, 0.072, 0.092, 0.44, sk.body);
      mb.addBox(0.184, -0.17, -0.56, 0.016, 0.042, 0.32, sk.accent, em, ne);
      mb.addCapsule(0.22, -0.155, -0.72, 0.22, -0.155, -1.26, 0.022, 0.022, 8, '#94A3B8');
      mb.addCapsule(0.22, -0.205, -0.72, 0.22, -0.205, -1.18, 0.020, 0.020, 8, '#475569');
      mb.addBox(0.22, -0.205, -0.84, 0.068, 0.062, 0.22, sk.trim);
      return { mesh: mb.build(renderer), rainbow: !!sk.rainbow, accent: sk.accent };
    }

    // --- M249 HEAVY LMG ---
    if (w.id === 'm249') {
      mb.addBox(0.22, -0.17, -0.62, 0.095, 0.125, 0.58, sk.body);
      mb.addBox(0.17, -0.16, -0.64, 0.018, 0.055, 0.44, sk.accent, em, ne);
      mb.addBox(0.22, -0.31, -0.68, 0.115, 0.16, 0.15, '#3F6212'); // 100-rd Ammo Box!
      mb.addBox(0.22, -0.31, -0.68, 0.12, 0.028, 0.12, sk.accent, em, ne);
      mb.addCapsule(0.22, -0.16, -0.86, 0.22, -0.16, -1.28, 0.024, 0.024, 8, '#64748B');
      mb.addBox(0.22, -0.09, -0.64, 0.06, 0.04, 0.26, '#0F172A');
      return { mesh: mb.build(renderer), rainbow: !!sk.rainbow, accent: sk.accent };
    }

    // --- RIFLES, SNIPERS & SMGS ---
    const isSniper = w.type === 'sniper';
    const isSilenced = w.id === 'm4a1s' || w.id === 'mp5';
    const isP90 = w.id === 'p90';
    const hasScope = isSniper || w.id === 'aug' || w.id === 'sg553';

    mb.addBox(0.22, -0.18, -0.58, 0.075, 0.105, isSniper ? 0.62 : 0.48, sk.body);
    mb.addBox(0.22, -0.175, -0.82, 0.068, 0.088, isP90 ? 0.24 : 0.34, sk.trim);
    mb.addBox(0.18, -0.17, -0.58, 0.016, 0.055, 0.36, sk.accent, em, ne);
    mb.addBox(0.22, -0.125, -0.60, 0.05, 0.016, 0.46, sk.accent, em, ne);
    mb.addBox(0.184, -0.17, -0.82, 0.016, 0.036, 0.26, sk.accent, em, ne);

    const barLen = isSniper ? 0.56 : isSilenced ? 0.42 : 0.30;
    const barRad = isSilenced ? 0.028 : 0.018;
    mb.addBox(0.22, -0.165, -0.96 - barLen * 0.45, barRad * 2, barRad * 2, barLen, isSilenced ? '#1E293B' : '#94A3B8');
    if (isSilenced) {
      mb.addBox(0.22, -0.165, -1.16, 0.062, 0.018, 0.04, sk.accent, em, ne);
    }
    if (!isP90) {
      mb.addBox(0.22, -0.30, -0.66, 0.046, 0.18, 0.075, '#0F172A');
      mb.addBox(0.22, -0.34, -0.66, 0.05, 0.03, 0.08, sk.accent, em * 0.7, ne);
    } else {
      mb.addBox(0.22, -0.115, -0.66, 0.06, 0.03, 0.34, sk.accent, em, ne);
    }
    if (hasScope) {
      mb.addBox(0.22, -0.08, -0.56, 0.056, 0.056, isSniper ? 0.34 : 0.22, '#0F172A');
      mb.addBox(0.22, -0.08, isSniper ? -0.73 : -0.67, 0.068, 0.068, 0.06, sk.accent, em, ne);
    } else {
      mb.addBox(0.22, -0.10, -0.54, 0.052, 0.052, 0.15, '#0F172A');
      mb.addBox(0.22, -0.095, -0.54, 0.02, 0.02, 0.02, '#38BDF8', 1.0);
    }

    return { mesh: mb.build(renderer), rainbow: !!sk.rainbow, accent: sk.accent };
  }

  /* ==================== SHARED 3D PROJECTILES & EFFECTS (GRENADES, ROCKETS, SMOKE, FIRE) ==================== */
  function buildCommonProps(renderer) {
    const flashMb = new MeshBuilder();
    flashMb.addOctahedron(0, 0, 0, 0.16, 0.16, 0.24, '#FEF08A', 1.0);
    flashMb.addOctahedron(0, 0, 0, 0.09, 0.09, 0.14, '#FFFFFF', 1.0);

    const tracerMb = new MeshBuilder();
    tracerMb.addBox(0, 0, 0, 0.045, 0.045, 1.0, '#FEF08A', 1.0);

    // 4 distinct 3D thrown grenade meshes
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

    // RPG-7 Rocket Projectile (pointing forward along +Z)
    const rktMb = new MeshBuilder();
    rktMb.addCapsule(0, 0, -0.52, 0, 0, 0.06, 0.06, 0.06, 8, '#475569');
    rktMb.addCapsule(0, 0, 0.06, 0, 0, 0.46, 0.14, 0.015, 8, '#4D7C0F');
    rktMb.addOctahedron(0, 0, -0.62, 0.14, 0.14, 0.26, '#F97316', 1.0);

    // Grenade Launcher 40mm Shell
    const glMb = new MeshBuilder();
    glMb.addCapsule(0, 0, -0.13, 0, 0, 0.13, 0.09, 0.09, 8, '#FACC15', 0.7);
    glMb.addSphere(0, 0, 0.13, 0.09, 0.09, 0.11, 6, 8, '#EF4444', 0.8);

    // Dense 3D Smoke Cloud Volume
    const smokeCloudMb = new MeshBuilder();
    const puffs = [
      [0, 1.5, 0, 2.3], [-1.7, 1.2, 0.8, 1.8], [1.7, 1.3, -0.7, 1.9],
      [0.6, 1.1, 1.6, 1.7], [-0.8, 1.2, -1.6, 1.7], [0.2, 2.7, 0.3, 1.9],
      [-1.1, 2.3, -0.6, 1.5], [1.2, 2.4, 0.8, 1.5]
    ];
    puffs.forEach((p, idx) => {
      smokeCloudMb.addSphere(p[0], p[1], p[2], p[3], p[3] * 0.85, p[3], 7, 10, idx % 2 === 0 ? '#E2E8F0' : '#CBD5E1', 0.18);
    });

    // Molotov 3D Blazing Fire Pool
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
