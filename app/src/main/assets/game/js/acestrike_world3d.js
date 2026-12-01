/* AceStrike 3D — WebGL Tactical Arenas, Articulated 3D Soldiers & First-Person Weapon Viewmodels */
window.AceStrikeWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;
  const Data = window.AceStrikeData;

  /* ==================== TACTICAL MAP BUILDER WITH COLLIDERS ==================== */
  function buildMap(renderer, mapId) {
    const map = Data.getMapById(mapId);
    const mb = new MeshBuilder();
    const colliders = []; // { minX, maxX, minY, maxY, minZ, maxZ, type }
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

    // Checkerboard tactical floor tiles for crisp depth & speed perception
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

    // Perimeter Fortress Walls
    const wh = 8.5;
    addSolidBox(0, wh * 0.5, -S - 1, S * 2 + 4, wh, 2, map.wallMain);
    addSolidBox(0, wh * 0.5, S + 1, S * 2 + 4, wh, 2, map.wallMain);
    addSolidBox(-S - 1, wh * 0.5, 0, 2, wh, S * 2 + 4, map.wallMain);
    addSolidBox(S + 1, wh * 0.5, 0, 2, wh, S * 2 + 4, map.wallMain);
    // Wall parapet trim
    mb.addBox(0, wh + 0.35, -S - 1, S * 2 + 4, 0.7, 2.3, map.wallTrim);
    mb.addBox(0, wh + 0.35, S + 1, S * 2 + 4, 0.7, 2.3, map.wallTrim);
    mb.addBox(-S - 1, wh + 0.35, 0, 2.3, 0.7, S * 2 + 4, map.wallTrim);
    mb.addBox(S + 1, wh + 0.35, 0, 2.3, 0.7, S * 2 + 4, map.wallTrim);

    // Distant skyline towers (visual atmosphere like Dust / Tactical Citadel)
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

    // Helper: Wooden Tactical Crate Stack (Dust-style crates from screenshot)
    const addCrate = (cx, yBot, cz, size) => {
      const s = size || 2.4;
      addSolidBox(cx, yBot + s * 0.5, cz, s, s, s, map.crateColor, 0, 0, 'crate');
      // Subtle timber trim frame
      mb.addBox(cx, yBot + s - 0.12, cz, s + 0.08, 0.22, s + 0.08, map.wallTrim);
      mb.addBox(cx, yBot + 0.12, cz, s + 0.08, 0.22, s + 0.08, map.wallTrim);
    };

    // Helper: Blue/Accent Shipping Container
    const addContainer = (cx, cz, sx, sz, col) => {
      const h = 3.6;
      addSolidBox(cx, h * 0.5, cz, sx, h, sz, col || map.containerColor, 0, 0, 'container');
      mb.addBox(cx, h + 0.15, cz, sx + 0.1, 0.25, sz + 0.1, map.accentColor, mapId === 'cyber_arena' ? 0.9 : 0.25);
    };

    // Map-specific tactical lanes (3-lane symmetrical competitive FPS layout!)
    // Center Mid-Site Crate Fortress (directly echoes the screenshot's central courtyard!)
    addCrate(-3.2, 0, -1.6, 2.5);
    addCrate(-0.5, 0, -2.0, 2.5);
    addCrate(-1.8, 2.5, -1.8, 2.3);
    addCrate(3.4, 0, 1.6, 2.5);
    addCrate(0.8, 0, 2.1, 2.5);
    addCrate(2.1, 2.5, 1.8, 2.3);

    // Side Mid Cover Walls with Archway Passages
    addSolidBox(-15, 3.2, 0, 2.6, 6.4, 14, map.wallMain);
    addSolidBox(15, 3.2, 0, 2.6, 6.4, 14, map.wallMain);
    // Arch bridge lintels
    mb.addBox(-15, 6.0, -11.5, 3.0, 1.5, 9.0, map.wallTrim);
    mb.addBox(15, 6.0, 11.5, 3.0, 1.5, 9.0, map.wallTrim);

    // Blue & Red Team Forward Shipping Containers
    addContainer(-27, -14, 4.2, 9.5, map.containerColor);
    addContainer(27, 14, 4.2, 9.5, map.containerColor);
    addContainer(27, -14, 4.2, 9.5, mapId === 'dust_citadel' ? '#9A3412' : '#DC2626');
    addContainer(-27, 14, 4.2, 9.5, mapId === 'dust_citadel' ? '#9A3412' : '#DC2626');

    // Tactical Courtyard Divider Walls (creates flanking alleys & sniper angles)
    addSolidBox(-12, 2.6, -22, 16, 5.2, 2.4, map.wallMain);
    addSolidBox(12, 2.6, 22, 16, 5.2, 2.4, map.wallMain);
    addSolidBox(14, 2.6, -24, 12, 5.2, 2.4, map.wallMain);
    addSolidBox(-14, 2.6, 24, 12, 5.2, 2.4, map.wallMain);

    // Tactical Head-Glitch / Jump Crates along lanes
    addCrate(-22, 0, 0, 2.4);
    addCrate(22, 0, 0, 2.4);
    addCrate(-8, 0, -14, 2.2);
    addCrate(8, 0, 14, 2.2);
    addCrate(8, 0, -12, 2.2);
    addCrate(-8, 0, 12, 2.2);

    // Spawn Protection Barriers (Blue at -Z, Red at +Z)
    addSolidBox(0, 1.8, -34, 12, 3.6, 2.0, map.wallTrim);
    addSolidBox(0, 1.8, 34, 12, 3.6, 2.0, map.wallTrim);
    // Glowing team base trim bars
    mb.addBox(0, 3.7, -34, 11.5, 0.32, 2.2, '#38BDF8', 0.9);
    mb.addBox(0, 3.7, 34, 11.5, 0.32, 2.2, '#EF4444', 0.9);

    // Corner crates
    addCrate(-36, 0, -32, 2.6);
    addCrate(-33.2, 0, -32, 2.4);
    addCrate(36, 0, 32, 2.6);
    addCrate(33.2, 0, 32, 2.4);

    if (mapId === 'cyber_arena') {
      // Extra neon floor lane strips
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

    return {
      mesh: mb.build(renderer),
      colliders,
      size: S,
      blueSpawns,
      redSpawns,
      waypoints,
      map
    };
  }

  /* ==================== 3D LOBBY STAGE (DUST COURTYARD BACKDROP) ==================== */
  function buildLobbyStage(renderer) {
    const mb = new MeshBuilder();
    // Sandstone plaza floor
    for (let ix = -4; ix <= 4; ix++) {
      for (let iz = -5; iz <= 3; iz++) {
        const col = (ix + iz) % 2 === 0 ? '#C9AD82' : '#B6996E';
        mb.addQuad([ix * 4, 0, (iz + 1) * 4], [(ix + 1) * 4, 0, (iz + 1) * 4], [(ix + 1) * 4, 0, iz * 4], [ix * 4, 0, iz * 4], col);
      }
    }
    // Glowing tactical floor pedestal ring beneath hero
    mb.addCylinder(0, 0.04, 0, 1.5, 1.65, 0.08, 20, '#0F172A');
    mb.addTorus(0, 0.09, 0, 1.55, 0.06, 24, 8, '#38BDF8', 0.95);

    // Background sandstone walls & towers
    mb.addBox(-9.5, 4.5, -8.5, 7, 9, 5, '#D2BD9B');
    mb.addBox(-9.5, 9.2, -8.5, 7.3, 0.7, 5.3, '#A78A65');
    mb.addBox(9.5, 5.5, -9.5, 8, 11, 5, '#CBB492');
    mb.addBox(0, 3.8, -14.5, 22, 7.6, 2.5, '#C6AE8C');
    // Distant mosque/tower silhouettes
    mb.addBox(-4.5, 7.5, -15.5, 5, 15, 4, '#B9A07D');
    mb.addBox(5.5, 8.5, -16.5, 5.5, 17, 4.5, '#AE9572');
    // Blue tactical shipping container on right (just like screenshot!)
    mb.addBox(5.4, 1.5, -3.5, 3.6, 3.0, 5.5, '#1D4ED8');
    mb.addBox(5.4, 3.05, -3.5, 3.7, 0.2, 5.6, '#38BDF8', 0.5);
    // Wooden crates on left
    mb.addBox(-4.8, 0.9, -3.2, 1.8, 1.8, 1.8, '#B98A4E');
    mb.addBox(-3.0, 0.7, -4.4, 1.4, 1.4, 1.4, '#A4753E');
    mb.addBox(-4.6, 2.4, -3.4, 1.2, 1.2, 1.2, '#C6975C');

    return mb.build(renderer);
  }

  /* ==================== 3D ARTICULATED SOLDIER RIG (ALL 8 SKINS + TEAM BOTS) ==================== */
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

    // Torso + Head + Pauldrons + Arms + Weapon
    const bodyMb = new MeshBuilder();
    // Pelvis & Belt
    bodyMb.addBox(0, 0.96, 0, 0.56, 0.22, 0.34, armor);
    bodyMb.addBox(0, 1.04, 0, 0.59, 0.08, 0.37, accent, neonVisor ? 0.5 : 0.1);
    // Tactical Chest Vest
    bodyMb.addBox(0, 1.38, 0, 0.64, 0.64, 0.40, suit);
    bodyMb.addBox(0, 1.40, 0.03, 0.54, 0.52, 0.42, armor);
    // Glowing armor accent ribs
    bodyMb.addBox(0, 1.52, 0.24, 0.38, 0.08, 0.05, accent, neonVisor ? 0.9 : 0.2);
    bodyMb.addBox(0, 1.36, 0.24, 0.32, 0.06, 0.05, accent, neonVisor ? 0.7 : 0.15);
    // Tactical Shoulder Pauldrons
    bodyMb.addBox(-0.42, 1.58, 0, 0.24, 0.26, 0.32, accent, neonVisor ? 0.55 : 0.15);
    bodyMb.addBox(0.42, 1.58, 0, 0.24, 0.26, 0.32, accent, neonVisor ? 0.55 : 0.15);
    // Backpack
    bodyMb.addBox(0, 1.42, -0.26, 0.44, 0.48, 0.18, armor);

    // Head by character headType
    if (headType === 'pumpkin') {
      bodyMb.addSphere(0, 1.96, 0, 0.27, 0.24, 0.27, 8, 12, '#F97316');
      bodyMb.addCylinder(0, 2.22, 0, 0.03, 0.05, 0.12, 6, '#15803D');
      bodyMb.addBox(-0.09, 2.00, 0.24, 0.08, 0.06, 0.05, '#FEF08A', 1.0);
      bodyMb.addBox(0.09, 2.00, 0.24, 0.08, 0.06, 0.05, '#FEF08A', 1.0);
      bodyMb.addBox(0, 1.88, 0.25, 0.18, 0.05, 0.04, '#FEF08A', 1.0);
    } else if (headType === 'crown') {
      bodyMb.addSphere(0, 1.94, 0, 0.22, 0.24, 0.22, 8, 10, '#FDE1C3');
      bodyMb.addBox(0, 1.83, 0.16, 0.24, 0.14, 0.12, '#B45309'); // Beard
      bodyMb.addCylinder(0, 2.18, 0, 0.22, 0.19, 0.16, 10, '#FACC15', 0.45);
      bodyMb.addBox(0, 2.28, 0.18, 0.08, 0.1, 0.06, '#EF4444', 0.7);
    } else if (headType === 'hood') {
      bodyMb.addSphere(0, 1.95, -0.02, 0.27, 0.28, 0.28, 8, 10, suit);
      bodyMb.addBox(0, 1.96, 0.19, 0.30, 0.12, 0.12, '#090D16');
      bodyMb.addBox(0, 1.97, 0.25, 0.24, 0.06, 0.04, visor, 1.0);
    } else {
      // Tactical Spec-Ops / Cyber Helmet
      bodyMb.addSphere(0, 1.95, 0, 0.24, 0.25, 0.25, 8, 12, armor);
      bodyMb.addBox(0, 2.06, 0.02, 0.46, 0.14, 0.46, suit);
      // Glowing Tactical Goggles / Visor
      bodyMb.addBox(0, 1.97, 0.22, 0.34, 0.12, 0.09, visor, neonVisor ? 0.95 : 0.3);
      // Respirator mask
      bodyMb.addBox(0, 1.82, 0.20, 0.24, 0.12, 0.10, '#0F172A');
      if (headType === 'cyber') {
        bodyMb.addBox(0, 2.15, 0.0, 0.08, 0.10, 0.44, '#22D3EE', 1.0);
      }
    }

    // Arms holding weapon across chest/aiming forward
    bodyMb.addCapsule(-0.42, 1.48, 0.04, -0.22, 1.24, 0.36, 0.11, 0.09, 7, suit);
    bodyMb.addCapsule(-0.22, 1.24, 0.36, 0.02, 1.32, 0.62, 0.09, 0.08, 7, armor);
    bodyMb.addCapsule(0.42, 1.48, 0.04, 0.28, 1.26, 0.32, 0.11, 0.09, 7, suit);
    bodyMb.addCapsule(0.28, 1.26, 0.32, 0.16, 1.30, 0.50, 0.09, 0.08, 7, armor);

    // Attached 3D Weapon in Soldier's Hands
    const wDef = Data.getWeaponById(weaponId || 'm4a1');
    const sk = Data.getSkinById(weaponSkinId || wDef.defaultSkin);
    const wEm = sk.neon ? 0.95 : 0.12;
    const wNeonFlag = sk.rainbow ? 1 : 0;
    const isSniper = wDef.type === 'sniper';
    const isPistol = wDef.type === 'pistol';
    const len = isSniper ? 1.35 : isPistol ? 0.46 : 0.92;
    // Receiver
    bodyMb.addBox(0.10, 1.34, 0.62, 0.10, 0.14, len * 0.62, sk.body);
    // Glowing Skin Stripe
    bodyMb.addBox(0.10, 1.36, 0.66, 0.11, 0.05, len * 0.46, sk.accent, wEm, wNeonFlag);
    // Barrel
    bodyMb.addCylinder(0.10, 1.36, 0.62 + len * 0.52, 0.024, 0.024, len * 0.46, 6, '#94A3B8');
    // Stock & Magazine
    if (!isPistol) {
      bodyMb.addBox(0.10, 1.32, 0.30, 0.08, 0.12, 0.28, sk.trim);
      bodyMb.addBox(0.10, 1.18, 0.68, 0.06, 0.22, 0.09, '#0F172A');
      // Scope / Sight
      bodyMb.addBox(0.10, 1.45, 0.62, 0.06, 0.07, isSniper ? 0.36 : 0.18, '#0F172A');
      bodyMb.addBox(0.10, 1.45, 0.62, 0.07, 0.03, isSniper ? 0.28 : 0.10, sk.accent, wEm, wNeonFlag);
    }

    // Left & Right Legs (separate meshes for walking swing animation!)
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

  /* ==================== 3D FIRST-PERSON WEAPON VIEWMODEL ==================== */
  function buildFirstPersonViewmodel(renderer, slotKind, weaponId, skinId, gloveId, knifeId) {
    const mb = new MeshBuilder();
    const glv = Data.getGloveById(gloveId);
    const glvEm = glv.neon ? 0.7 : 0.1;

    if (slotKind === 'knife') {
      const knf = Data.getKnifeById(knifeId);
      const em = knf.neon ? 0.95 : 0.2;
      // Right hand + forearm
      mb.addCapsule(0.32, -0.36, -0.15, 0.24, -0.22, -0.45, 0.055, 0.048, 7, glv.main);
      mb.addBox(0.23, -0.21, -0.48, 0.09, 0.08, 0.11, glv.trim);
      mb.addBox(0.23, -0.21, -0.47, 0.095, 0.025, 0.06, glv.accent, glvEm);
      // Tactical Knife Handle + Curved Blade
      mb.addBox(0.22, -0.18, -0.52, 0.035, 0.04, 0.14, knf.handle);
      mb.addBox(0.22, -0.15, -0.72, 0.014, 0.055, 0.28, knf.blade, em * 0.4);
      mb.addBox(0.22, -0.125, -0.74, 0.018, 0.018, 0.26, knf.edge, em);
      return { mesh: mb.build(renderer), rainbow: false, accent: knf.edge };
    }

    const w = Data.getWeaponById(weaponId);
    const sk = Data.getSkinById(skinId || w.defaultSkin);
    const em = sk.neon ? 0.95 : 0.12;
    const ne = sk.rainbow ? 1 : 0;

    // Right hand gripping pistol grip
    mb.addCapsule(0.36, -0.44, -0.10, 0.24, -0.28, -0.38, 0.058, 0.048, 7, glv.main);
    mb.addBox(0.23, -0.25, -0.42, 0.085, 0.085, 0.10, glv.trim);
    mb.addBox(0.23, -0.24, -0.42, 0.09, 0.024, 0.06, glv.accent, glvEm);

    if (w.type === 'pistol') {
      // Pistol Slide & Frame
      mb.addBox(0.22, -0.17, -0.54, 0.055, 0.075, 0.34, sk.body);
      mb.addBox(0.22, -0.15, -0.55, 0.06, 0.032, 0.28, sk.accent, em, ne);
      mb.addBox(0.22, -0.25, -0.43, 0.046, 0.14, 0.07, sk.trim);
      // Iron sights
      mb.addBox(0.20, -0.125, -0.39, 0.012, 0.018, 0.02, '#FFFFFF', 0.8);
      mb.addBox(0.24, -0.125, -0.39, 0.012, 0.018, 0.02, '#FFFFFF', 0.8);
      mb.addBox(0.22, -0.125, -0.69, 0.012, 0.02, 0.02, '#38BDF8', 0.9);
      return { mesh: mb.build(renderer), rainbow: !!sk.rainbow, accent: sk.accent };
    }

    // Left support arm holding handguard
    mb.addCapsule(-0.12, -0.48, -0.18, 0.16, -0.26, -0.64, 0.056, 0.046, 7, glv.main);
    mb.addBox(0.19, -0.23, -0.66, 0.085, 0.07, 0.11, glv.trim);
    mb.addBox(0.19, -0.23, -0.66, 0.09, 0.022, 0.06, glv.accent, glvEm);

    const isSniper = w.type === 'sniper';
    const isSilenced = w.id === 'm4a1s';
    const isP90 = w.id === 'p90';

    // Main Receiver Body (sleek first-person proportions matching screenshot!)
    mb.addBox(0.22, -0.18, -0.58, 0.075, 0.105, isSniper ? 0.62 : 0.48, sk.body);
    // Detailed Handguard + Rail
    mb.addBox(0.22, -0.175, -0.82, 0.068, 0.088, isP90 ? 0.24 : 0.34, sk.trim);
    // Signature Glowing Neon Skin Markings along Receiver & Handguard (like screenshot M4A1!)
    mb.addBox(0.18, -0.17, -0.58, 0.016, 0.055, 0.36, sk.accent, em, ne);
    mb.addBox(0.22, -0.125, -0.60, 0.05, 0.016, 0.46, sk.accent, em, ne);
    mb.addBox(0.184, -0.17, -0.82, 0.016, 0.036, 0.26, sk.accent, em, ne);
    // Barrel / Suppressor
    const barLen = isSniper ? 0.56 : isSilenced ? 0.42 : 0.30;
    const barRad = isSilenced ? 0.028 : 0.018;
    mb.addBox(0.22, -0.165, -0.96 - barLen * 0.45, barRad * 2, barRad * 2, barLen, isSilenced ? '#1E293B' : '#94A3B8');
    if (isSilenced) {
      mb.addBox(0.22, -0.165, -1.16, 0.062, 0.018, 0.04, sk.accent, em, ne);
    }
    // Magazine
    if (!isP90) {
      mb.addBox(0.22, -0.30, -0.66, 0.046, 0.18, 0.075, '#0F172A');
      mb.addBox(0.22, -0.34, -0.66, 0.05, 0.03, 0.08, sk.accent, em * 0.7, ne);
    } else {
      mb.addBox(0.22, -0.115, -0.66, 0.06, 0.03, 0.34, sk.accent, em, ne);
    }
    // Optic / Tactical Scope
    if (isSniper) {
      mb.addBox(0.22, -0.08, -0.56, 0.056, 0.056, 0.32, '#0F172A');
      mb.addBox(0.22, -0.08, -0.73, 0.068, 0.068, 0.06, sk.accent, em, ne);
    } else {
      mb.addBox(0.22, -0.10, -0.54, 0.052, 0.052, 0.15, '#0F172A');
      mb.addBox(0.22, -0.095, -0.54, 0.02, 0.02, 0.02, '#38BDF8', 1.0);
    }

    return { mesh: mb.build(renderer), rainbow: !!sk.rainbow, accent: sk.accent };
  }

  /* ==================== SHARED VFX MESHES (TRACERS, MUZZLE, GRENADE) ==================== */
  function buildCommonProps(renderer) {
    const flashMb = new MeshBuilder();
    flashMb.addOctahedron(0, 0, 0, 0.16, 0.16, 0.24, '#FEF08A', 1.0);
    flashMb.addOctahedron(0, 0, 0, 0.09, 0.09, 0.14, '#FFFFFF', 1.0);

    const tracerMb = new MeshBuilder();
    tracerMb.addBox(0, 0, 0, 0.045, 0.045, 1.0, '#FEF08A', 1.0);

    const grenMb = new MeshBuilder();
    grenMb.addSphere(0, 0, 0, 0.16, 0.20, 0.16, 6, 8, '#334155');
    grenMb.addBox(0, 0.20, 0, 0.10, 0.08, 0.10, '#FACC15', 0.8);

    const ringMb = new MeshBuilder();
    ringMb.addCylinder(0, 0.04, 0, 0.55, 0.55, 0.05, 14, '#0F172A');

    return {
      muzzleFlash: flashMb.build(renderer),
      tracer: tracerMb.build(renderer),
      grenade: grenMb.build(renderer),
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
