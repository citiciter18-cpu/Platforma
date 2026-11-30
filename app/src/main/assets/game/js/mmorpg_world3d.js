/* MMORPG 3D World Builder — High-Detail 3D Knight Hero, 23 Sculpted Weapons, 15 Anatomical Mounts, Distinct Bosses & Fortified Towns */
window.MMORPGWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;
  const Data = window.MMORPGData;

  const WORLD_RADIUS = 285;

  /* ==================== HELPER: MEDIEVAL TOWN HOUSE & TREE ==================== */
  function addTownHouse(mb, x, z, yaw, w, h, d, roofCol) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const rot = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c];
    // Stone foundation + timber-framed walls
    const [fx, fz] = rot(0, 0);
    mb.addBox(fx, 0.3, fz, w + 0.5, 0.6, d + 0.5, '#64748B');
    mb.addBox(fx, 0.6 + h * 0.5, fz, w, h, d, '#E2E8F0');
    // Timber beams
    mb.addBox(fx, 0.6 + h * 0.5, fz, w + 0.14, 0.28, d + 0.14, '#78350F');
    // Pitched Blue/Royal Roof
    const rTop = 0.6 + h + 1.8;
    mb.addCylinder(fx, rTop - 0.6, fz, 0.25, Math.max(w, d) * 0.78, 2.4, 4, roofCol || '#2563EB', 0.12);
    // Door + warm glowing windows
    const [dx, dz] = rot(0, d * 0.52);
    mb.addBox(dx, 1.45, dz, 1.1, 1.8, 0.25, '#451A03');
    const [wx1, wz1] = rot(-w * 0.28, d * 0.51);
    const [wx2, wz2] = rot(w * 0.28, d * 0.51);
    mb.addBox(wx1, 2.3, wz1, 0.75, 0.75, 0.18, '#FDE047', 0.75);
    mb.addBox(wx2, 2.3, wz2, 0.75, 0.75, 0.18, '#FDE047', 0.75);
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
    // Spear held by guard
    mb.addCapsule(x + dz * 0.48, 0.2, z - dx * 0.48, x + dz * 0.48, 2.75, z - dx * 0.48, 0.05, 0.05, 6, '#78350F');
    mb.addOctahedron(x + dz * 0.48, 2.95, z - dx * 0.48, 0.12, 0.32, 0.12, '#E2E8F0', 0.5);
  }

  function buildLargeMap(renderer) {
    const mb = new MeshBuilder();

    // 1. Ocean, Coastal Rim & Vast Continent
    mb.addCylinder(0, -1.6, 0, 560, 560, 2.2, 36, '#0369A1');
    mb.addTorus(0, -0.35, 0, WORLD_RADIUS + 15, 1.3, 36, 6, '#7DD3FC', 0.35);
    mb.addCylinder(0, -0.65, 0, WORLD_RADIUS + 18, WORLD_RADIUS + 26, 1.4, 40, '#F59E0B');
    mb.addCylinder(0, -0.05, 0, WORLD_RADIUS, WORLD_RADIUS + 4, 0.6, 40, '#1E6B3E');

    // Scenic Azure River Channels around Central Town (Rucoy-style waterways + bridges)
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const rx = Math.cos(a) * 42;
      const rz = Math.sin(a) * 42;
      // Leave bridge crossings at N/S/E/W & diagonals
      if (Math.abs(Math.cos(a)) > 0.93 || Math.abs(Math.sin(a)) > 0.93) continue;
      mb.addCylinder(rx, 0.06, rz, 6.2, 6.5, 0.32, 10, '#0EA5E9', 0.25);
    }

    // 2. Biome Regions, Cobblestone Roads, Bridges, Towns & PvP Arena
    Data.ZONES_MMO.forEach(z => {
      mb.addCylinder(z.cx, 0.12, z.cz, z.r, z.r + 3, 0.36, 24, z.col);

      // Roads connecting Central Town (0,0) to each outer region
      if (z.id > 1) {
        const len = Math.hypot(z.cx, z.cz);
        const steps = Math.max(5, Math.floor(len / 11));
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          const px = z.cx * t;
          const pz = z.cz * t;
          mb.addCylinder(px, 0.19, pz, 3.8, 4.1, 0.30, 8, '#94A3B8');
          if (i % 3 === 0) {
            addLanternPost(mb, px + 3.8, pz, z.accent);
          }
        }
      }

      // Glowing Teleport / Region Portal Arch at outer zones
      if (z.id > 1) {
        mb.addCylinder(z.cx, 0.42, z.cz, 5.8, 6.6, 0.48, 16, '#1E293B');
        mb.addTorus(z.cx, 0.62, z.cz, 5.2, 0.22, 18, 6, z.accent, 0.75);
        mb.addCapsule(z.cx - 3.2, 0.4, z.cz, z.cx - 3.2, 6.5, z.cz, 0.48, 0.36, 8, '#CBD5E1');
        mb.addCapsule(z.cx + 3.2, 0.4, z.cz, z.cx + 3.2, 6.5, z.cz, 0.48, 0.36, 8, '#CBD5E1');
        mb.addCapsule(z.cx - 3.2, 6.5, z.cz, z.cx + 3.2, 6.5, z.cz, 0.45, 0.45, 8, z.accent, 0.65);
        mb.addOctahedron(z.cx, 4.0, z.cz, 1.25, 2.1, 0.55, z.accent, 0.9, 1);
      }

      // Outer Towns (Zones 2, 3, 4, 6) get fortified medieval houses + guards + trees
      if (z.zoneType === 'town' && z.id > 1) {
        addTownHouse(mb, z.cx - 11, z.cz - 9, 0.35, 6.5, 4.5, 5.2, '#2563EB');
        addTownHouse(mb, z.cx + 11, z.cz - 9, -0.35, 6.2, 4.2, 5.0, '#1D4ED8');
        addNpcGuard(mb, z.cx - 4.8, z.cz + 4.5, 0, '#1D4ED8', '#CBD5E1');
        addNpcGuard(mb, z.cx + 4.8, z.cz + 4.5, 0, '#1D4ED8', '#CBD5E1');
      }

      // PvP Zone Colosseum (Zones 8 & 10)
      if (z.zoneType === 'pvp') {
        for (let p = 0; p < 10; p++) {
          const pa = (p / 10) * Math.PI * 2;
          const px = z.cx + Math.cos(pa) * 20;
          const pz = z.cz + Math.sin(pa) * 20;
          mb.addCylinder(px, 3.2, pz, 0.85, 1.1, 6.4, 8, '#334155');
          mb.addOctahedron(px, 7.1, pz, 0.7, 1.0, 0.7, '#EF4444', 0.95, 1);
        }
      }

      // Region-specific 3D landmarks
      for (let k = 0; k < 11; k++) {
        const ang = (k / 11) * Math.PI * 2 + z.id * 0.65;
        const rad = z.r * (0.46 + (k % 3) * 0.16);
        const lx = z.cx + Math.cos(ang) * rad;
        const lz = z.cz + Math.sin(ang) * rad;
        if (z.id === 1 || z.id === 2) {
          addLayeredTree(mb, lx, lz, 1.15 + (k % 2) * 0.28, '#15803D', z.id === 1 ? '#22C55E' : '#16A34A');
        } else if (z.id === 3 || z.id === 8) {
          const h = 5.5 + (k % 3) * 2.5;
          mb.addBox(lx, h * 0.5, lz, 2.3, h, 2.3, z.id === 8 ? '#FEF08A' : '#94A3B8');
          mb.addBox(lx, h + 0.3, lz, 2.8, 0.6, 2.8, z.id === 8 ? '#FACC15' : '#CBD5E1');
          mb.addOctahedron(lx, h + 1.4, lz, 0.9, 1.25, 0.9, z.accent, 0.75);
        } else if (z.id === 4) {
          mb.addCylinder(lx, 2.6, lz, 0.45, 1.7, 5.2, 7, '#365314');
          mb.addSphere(lx, 5.4, lz, 1.4, 1.3, 1.4, 6, 8, '#A855F7', 0.65);
        } else if (z.id === 5 || z.id === 7) {
          mb.addOctahedron(lx, 4.1, lz, 1.8, 4.5, 1.8, z.accent, 0.6);
          mb.addOctahedron(lx + 1.5, 2.2, lz + 1.0, 1.1, 2.6, 1.1, z.col, 0.5);
        } else if (z.id === 6 || z.id === 9 || z.id === 10) {
          mb.addCylinder(lx, 3.6, lz, 0.75, 1.9, 7.2, 7, '#1E1B4B');
          mb.addOctahedron(lx, 8.0, lz, 1.15, 1.6, 1.15, z.accent, 0.9, 1);
        }
      }
    });

    // 3. GRAND CENTRAL CITADEL TOWN (Rucoy-Style Blue-Roofed Keep, Courtyard, Fountain, Stalls & Guards)
    mb.addCylinder(0, 0.22, 0, 25, 27, 0.42, 24, '#CBD5E1');
    mb.addCylinder(0, 0.26, 0, 16, 17, 0.40, 20, '#94A3B8');
    mb.addTorus(0, 0.44, 0, 16.4, 0.24, 24, 6, '#38BDF8', 0.45);

    // Grand Citadel Keep (North side of Central Courtyard, facing south)
    mb.addBox(0, 4.4, -18, 15, 8.2, 9.5, '#E2E8F0');
    mb.addBox(0, 8.8, -18, 16.2, 1.0, 10.6, '#94A3B8');
    mb.addCylinder(0, 11.4, -18, 0.3, 8.2, 4.8, 4, '#2563EB', 0.18);
    mb.addOctahedron(0, 14.3, -18, 0.85, 1.35, 0.85, '#FACC15', 0.88);
    // Keep arched doorway + glowing banners
    mb.addBox(0, 2.2, -13.1, 3.2, 4.0, 0.5, '#451A03');
    mb.addBox(-3.6, 3.8, -13.1, 1.1, 3.2, 0.25, '#2563EB', 0.35);
    mb.addBox(3.6, 3.8, -13.1, 1.1, 3.2, 0.25, '#2563EB', 0.35);

    // 4 Corner Citadel Towers
    [[-19, -19], [19, -19], [-19, 19], [19, 19]].forEach(([tx, tz]) => {
      mb.addCylinder(tx, 6.2, tz, 2.9, 3.6, 12.4, 12, '#E2E8F0');
      mb.addTorus(tx, 12.4, tz, 3.1, 0.35, 12, 6, '#64748B');
      mb.addCylinder(tx, 14.8, tz, 0.15, 3.8, 4.8, 12, '#1D4ED8', 0.18);
      mb.addOctahedron(tx, 17.8, tz, 0.75, 1.2, 0.75, '#FACC15', 0.85);
    });

    // Town Houses & Market Stalls flanking the Plaza
    addTownHouse(mb, -18, -3, Math.PI * 0.5, 6.2, 4.2, 5.2, '#2563EB');
    addTownHouse(mb, 18, -3, -Math.PI * 0.5, 6.2, 4.2, 5.2, '#2563EB');
    // Market Stall with Striped Awning
    mb.addBox(-11, 1.1, 5, 3.4, 1.3, 1.8, '#92400E');
    mb.addBox(-11, 2.7, 5, 3.8, 0.3, 2.4, '#EF4444', 0.2);
    mb.addBox(11, 1.1, 5, 3.4, 1.3, 1.8, '#92400E');
    mb.addBox(11, 2.7, 5, 3.8, 0.3, 2.4, '#38BDF8', 0.2);

    // Central Ornate Stone Fountain (right side like the screenshot!)
    mb.addCylinder(10.5, 0.85, -6.5, 3.4, 3.8, 1.1, 14, '#CBD5E1');
    mb.addCylinder(10.5, 1.38, -6.5, 3.0, 3.0, 0.3, 14, '#38BDF8', 0.65);
    mb.addCylinder(10.5, 2.2, -6.5, 0.65, 1.05, 2.2, 10, '#94A3B8');
    mb.addSphere(10.5, 3.65, -6.5, 0.85, 0.85, 0.85, 7, 10, '#22D3EE', 0.9, 1);

    // Citadel Guards & Lanterns
    addNpcGuard(mb, -2.8, -11.5, 0, '#1D4ED8', '#CBD5E1');
    addNpcGuard(mb, 2.8, -11.5, 0, '#1D4ED8', '#CBD5E1');
    addLanternPost(mb, -7, -7, '#38BDF8');
    addLanternPost(mb, 7, -7, '#38BDF8');
    addLanternPost(mb, -7, 11, '#FDE047');
    addLanternPost(mb, 7, 11, '#FDE047');

    return mb.build(renderer);
  }

  /* ==================== ULTRA-DETAILED 3D MMORPG KNIGHT HERO RIG ==================== */
  function buildMmoHeroRig(renderer, gearConfig) {
    const cfg = gearConfig || {};
    const armorCol = cfg.armorColor || '#1D4ED8';
    const trimCol = cfg.trimColor || '#38BDF8';
    const helmCol = cfg.helmColor || null;
    const shieldCol = cfg.shieldColor || null;
    const hairCol = '#0B1120';
    const skinCol = '#FDE1C3';
    const darkSteel = '#0F172A';

    const bodyMb = new MeshBuilder();
    // Layered Knight Chestplate + Glowing Mana Core Emblem
    bodyMb.addBox(0, 1.48, 0, 0.78, 0.84, 0.46, darkSteel, 0.08);
    bodyMb.addBox(0, 1.54, 0.06, 0.72, 0.64, 0.42, armorCol, 0.25);
    bodyMb.addOctahedron(0, 1.56, 0.29, 0.14, 0.18, 0.08, trimCol, 0.92, 1);
    // Belt & Golden Buckle + Tassets
    bodyMb.addBox(0, 1.06, 0, 0.80, 0.16, 0.50, '#451A03');
    bodyMb.addBox(0, 1.06, 0.26, 0.22, 0.18, 0.08, '#FACC15', 0.65);
    bodyMb.addBox(-0.24, 0.88, 0.16, 0.28, 0.26, 0.20, armorCol, 0.18);
    bodyMb.addBox(0.24, 0.88, 0.16, 0.28, 0.26, 0.20, armorCol, 0.18);

    // Sculpted Shoulder Pauldrons with glowing trim
    bodyMb.addSphere(-0.54, 1.84, 0, 0.28, 0.22, 0.28, 7, 10, armorCol, 0.28);
    bodyMb.addSphere(0.54, 1.84, 0, 0.28, 0.22, 0.28, 7, 10, armorCol, 0.28);
    bodyMb.addTorus(-0.54, 1.84, 0, 0.25, 0.04, 10, 5, trimCol, 0.75);
    bodyMb.addTorus(0.54, 1.84, 0, 0.25, 0.04, 10, 5, trimCol, 0.75);

    // Flowing Hero Cape on back
    bodyMb.addDoubleQuad([-0.34, 1.82, -0.25], [0.34, 1.82, -0.25], [0.54, 0.34, -0.66], [-0.54, 0.34, -0.66], '#1E3A8A', 0.22);
    bodyMb.addDoubleQuad([-0.22, 1.72, -0.27], [0.22, 1.72, -0.27], [0.36, 0.45, -0.64], [-0.36, 0.45, -0.64], trimCol, 0.35);

    // Neck + Expressive Anime-Knight Head
    bodyMb.addCylinder(0, 2.02, 0, 0.14, 0.17, 0.22, 8, skinCol);
    bodyMb.addSphere(0, 2.38, 0, 0.40, 0.42, 0.39, 9, 12, skinCol);
    // Glowing Cyan Hero Eyes
    bodyMb.addBox(-0.15, 2.38, 0.36, 0.12, 0.10, 0.05, '#FFFFFF', 0.35);
    bodyMb.addBox(0.15, 2.38, 0.36, 0.12, 0.10, 0.05, '#FFFFFF', 0.35);
    bodyMb.addBox(-0.15, 2.38, 0.39, 0.08, 0.08, 0.04, '#38BDF8', 0.95);
    bodyMb.addBox(0.15, 2.38, 0.39, 0.08, 0.08, 0.04, '#38BDF8', 0.95);

    if (helmCol) {
      // Equipped Armored Knight Helmet + Glowing Visor Crest
      bodyMb.addSphere(0, 2.50, -0.02, 0.45, 0.40, 0.45, 8, 12, helmCol, 0.25);
      bodyMb.addBox(0, 2.38, 0.36, 0.32, 0.12, 0.14, '#0F172A');
      bodyMb.addBox(0, 2.68, 0.08, 0.12, 0.28, 0.48, trimCol, 0.85, 1);
      bodyMb.addCapsule(-0.34, 2.56, 0.02, -0.46, 2.98, -0.14, 0.08, 0.02, 6, '#FACC15', 0.7);
      bodyMb.addCapsule(0.34, 2.56, 0.02, 0.46, 2.98, -0.14, 0.08, 0.02, 6, '#FACC15', 0.7);
    } else {
      // Stylized Dark Spiky Anime Hair (like Герой_Rucoy in screenshot!)
      bodyMb.addSphere(0, 2.54, -0.05, 0.44, 0.36, 0.44, 8, 12, hairCol);
      bodyMb.addCapsule(-0.22, 2.66, 0.18, -0.34, 2.90, 0.36, 0.14, 0.03, 6, hairCol);
      bodyMb.addCapsule(0.0, 2.74, 0.20, 0.03, 3.00, 0.42, 0.16, 0.03, 6, hairCol);
      bodyMb.addCapsule(0.24, 2.66, 0.18, 0.36, 2.88, 0.36, 0.14, 0.03, 6, hairCol);
      bodyMb.addCapsule(-0.34, 2.52, -0.06, -0.46, 2.76, -0.22, 0.13, 0.03, 6, hairCol);
      bodyMb.addCapsule(0.34, 2.52, -0.06, 0.46, 2.76, -0.22, 0.13, 0.03, 6, hairCol);
    }

    // Right Arm + Left Leg (Limb A - swings forward on attack)
    const limbAMb = new MeshBuilder();
    limbAMb.addCapsule(-0.18, 0.96, 0, -0.18, 0.22, 0, 0.16, 0.13, 8, darkSteel);
    limbAMb.addBox(-0.18, 0.62, 0.05, 0.24, 0.24, 0.24, armorCol, 0.2);
    limbAMb.addSphere(-0.18, 0.14, 0.09, 0.17, 0.13, 0.25, 6, 8, armorCol, 0.15);
    // Right armored arm & gauntlet
    limbAMb.addCapsule(0.50, 1.74, 0, 0.56, 1.18, 0.10, 0.13, 0.11, 8, darkSteel);
    limbAMb.addBox(0.55, 1.24, 0.10, 0.22, 0.28, 0.22, armorCol, 0.25);
    limbAMb.addSphere(0.56, 1.04, 0.14, 0.12, 0.12, 0.12, 6, 8, trimCol, 0.3);

    // Left Arm + Right Leg (Limb B - holds Shield if equipped)
    const limbBMb = new MeshBuilder();
    limbBMb.addCapsule(0.18, 0.96, 0, 0.18, 0.22, 0, 0.16, 0.13, 8, darkSteel);
    limbBMb.addBox(0.18, 0.62, 0.05, 0.24, 0.24, 0.24, armorCol, 0.2);
    limbBMb.addSphere(0.18, 0.14, 0.09, 0.17, 0.13, 0.25, 6, 8, armorCol, 0.15);
    limbBMb.addCapsule(-0.50, 1.74, 0, -0.56, 1.18, 0.10, 0.13, 0.11, 8, darkSteel);
    limbBMb.addBox(-0.55, 1.24, 0.10, 0.22, 0.28, 0.22, armorCol, 0.25);
    limbBMb.addSphere(-0.56, 1.04, 0.14, 0.12, 0.12, 0.12, 6, 8, trimCol, 0.3);
    if (shieldCol) {
      limbBMb.addBox(-0.68, 1.22, 0.22, 0.12, 0.88, 0.68, shieldCol, 0.3);
      limbBMb.addBox(-0.74, 1.22, 0.22, 0.06, 0.94, 0.74, '#FACC15', 0.4);
      limbBMb.addOctahedron(-0.78, 1.22, 0.22, 0.08, 0.22, 0.22, trimCol, 0.9, 1);
    }

    return {
      heroMesh: bodyMb.build(renderer),
      heroLimbsA: limbAMb.build(renderer),
      heroLimbsB: limbBMb.build(renderer)
    };
  }

  /* ==================== 23 SCULPTED 3D FANTASY WEAPONS ==================== */
  function buildWeaponMesh(renderer, wDef) {
    const mb = new MeshBuilder();
    const c = wDef.color || '#38BDF8';
    const a = wDef.accent || '#FACC15';
    const k = wDef.modelKind || 'sword';

    if (k === 'sword' || k === 'katana' || k === 'rapier' || k === 'runeblade') {
      const len = k === 'katana' ? 2.0 : k === 'rapier' ? 1.9 : k === 'runeblade' ? 1.85 : 1.7;
      const w = k === 'rapier' ? 0.08 : k === 'runeblade' ? 0.26 : 0.16;
      // Pommel gem + ribbed hilt
      mb.addOctahedron(0, -0.22, 0, 0.11, 0.13, 0.11, a, 0.75);
      mb.addCapsule(0, -0.14, 0, 0, 0.24, 0, 0.065, 0.07, 8, '#451A03');
      // Ornate winged crossguard
      mb.addBox(0, 0.26, 0, k === 'katana' ? 0.34 : 0.58, 0.11, 0.20, a, 0.45);
      if (k !== 'katana') {
        mb.addOctahedron(-0.32, 0.30, 0, 0.08, 0.12, 0.08, c, 0.8);
        mb.addOctahedron(0.32, 0.30, 0, 0.08, 0.12, 0.08, c, 0.8);
      }
      // Glowing beveled blade + fuller core
      mb.addBox(0, 0.28 + len * 0.5, 0, w, len, 0.065, c, k === 'runeblade' ? 0.85 : 0.5, k === 'runeblade' ? 1 : 0);
      mb.addBox(0, 0.28 + len * 0.45, 0, w * 0.38, len * 0.82, 0.085, '#FFFFFF', 0.78);
      mb.addOctahedron(0, 0.28 + len + 0.14, 0, w * 0.58, 0.24, 0.065, c, 0.75);
    } else if (k === 'greatsword') {
      mb.addOctahedron(0, -0.26, 0, 0.14, 0.16, 0.14, a, 0.75);
      mb.addCapsule(0, -0.18, 0, 0, 0.36, 0, 0.08, 0.08, 8, '#451A03');
      mb.addBox(0, 0.38, 0, 0.86, 0.16, 0.24, a, 0.45);
      mb.addBox(0, 1.62, 0, 0.34, 2.35, 0.09, c, 0.55);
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
      mb.addBox(0.32, big ? 1.58 : 1.26, 0, 0.60, big ? 0.72 : 0.54, 0.12, c, 0.48);
      mb.addBox(0.56, big ? 1.58 : 1.26, 0, 0.16, big ? 0.78 : 0.58, 0.08, a, 0.85);
      if (big) {
        mb.addBox(-0.32, 1.58, 0, 0.60, 0.72, 0.12, c, 0.48);
        mb.addBox(-0.56, 1.58, 0, 0.16, 0.78, 0.08, a, 0.85);
      }
      mb.addOctahedron(0, big ? 2.15 : 1.72, 0, 0.16, 0.26, 0.16, a, 0.8);
    } else if (k === 'hammer' || k === 'mace' || k === 'flail') {
      mb.addCapsule(0, -0.18, 0, 0, 1.62, 0, 0.075, 0.075, 8, '#78350F');
      if (k === 'hammer') {
        mb.addBox(0, 1.55, 0, 0.88, 0.52, 0.52, c, 0.35);
        mb.addBox(0, 1.55, 0, 0.94, 0.24, 0.24, a, 0.8, 1);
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
        mb.addCapsule(0, 0.12, 0.1, 0, 0.92, 0.52, 0.07, 0.045, 7, c, 0.35);
        mb.addCapsule(0, 0.12, 0.1, 0, -0.68, 0.52, 0.07, 0.045, 7, c, 0.35);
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
      mb.addTorus(0, h + 0.22, 0, 0.28, 0.065, 12, 6, c, 0.65);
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

  /* ==================== 15 SCULPTED ANATOMICAL 3D MOUNTS ==================== */
  function buildMountRig(renderer, mountDef) {
    const mb = new MeshBuilder();
    const c = mountDef.color || '#B45309';
    const a = mountDef.accent || '#FDE68A';
    const bt = mountDef.bodyType || 'horse';
    const glow = mountDef.glow || 0;
    const em = glow >= 2 ? 0.55 : glow === 1 ? 0.28 : 0.08;

    const isSpider = bt === 'spider';
    const isDragon = bt === 'dragon' || bt === 'wyvern' || bt === 'phoenix';

    // Sculpted Chest + Barrel + Haunches
    mb.addSphere(0, 1.40, 0.55, isSpider ? 0.98 : 0.84, isSpider ? 0.65 : 0.80, 0.92, 8, 12, c, em * 0.5);
    mb.addSphere(0, 1.36, -0.45, isSpider ? 1.15 : 0.86, isSpider ? 0.72 : 0.78, 0.98, 8, 12, c, em * 0.45);
    // Chest armor breastplate + royal saddle
    mb.addBox(0, 1.48, 1.25, 0.74, 0.48, 0.32, a, 0.35);
    mb.addBox(0, 2.08, 0.02, 0.98, 0.24, 1.05, a, 0.25);
    mb.addBox(0, 2.26, -0.42, 0.88, 0.28, 0.22, '#1E293B', 0.2);

    // Legs (articulated knee/ankle segments)
    if (isSpider) {
      [[-0.9, -0.7], [0.9, -0.7], [-1.05, 0], [1.05, 0], [-0.9, 0.7], [0.9, 0.7]].forEach(([lx, lz]) => {
        mb.addCapsule(lx * 0.55, 1.35, lz, lx * 1.15, 1.45, lz * 1.1, 0.14, 0.11, 6, c, em);
        mb.addCapsule(lx * 1.15, 1.45, lz * 1.1, lx * 1.55, 0.18, lz * 1.25, 0.11, 0.07, 6, a, em);
      });
    } else if (bt === 'phoenix') {
      mb.addCapsule(-0.42, 1.05, 0.05, -0.46, 0.16, 0.12, 0.16, 0.09, 6, '#F59E0B', 0.5);
      mb.addCapsule(0.42, 1.05, 0.05, 0.46, 0.16, 0.12, 0.16, 0.09, 6, '#F59E0B', 0.5);
    } else {
      [[-0.52, -0.86], [0.52, -0.86], [-0.52, 0.86], [0.52, 0.86]].forEach(([lx, lz]) => {
        mb.addCapsule(lx, 1.22, lz, lx, 0.65, lz + 0.06, 0.22, 0.16, 7, c, em * 0.35);
        mb.addCapsule(lx, 0.65, lz + 0.06, lx, 0.14, lz, 0.15, 0.13, 7, a, 0.25);
      });
    }

    // Neck + Sculpted Head + Muzzle + Glowing Eyes
    mb.addCapsule(0, 1.58, 0.92, 0, 2.42, 1.48, 0.46, 0.34, 8, c, em * 0.45);
    mb.addSphere(0, 2.58, 1.76, 0.46, 0.42, 0.60, 7, 10, c, em * 0.45);
    mb.addSphere(0, 2.46, 2.18, 0.32, 0.26, 0.38, 6, 8, c, em * 0.35);
    mb.addSphere(-0.24, 2.68, 2.12, 0.095, 0.095, 0.095, 5, 7, '#FFFFFF', 0.92);
    mb.addSphere(0.24, 2.68, 2.12, 0.095, 0.095, 0.095, 5, 7, '#FFFFFF', 0.92);

    // Mount-Specific Features
    if (bt === 'unicorn' || bt === 'phantom') {
      mb.addCapsule(0, 2.86, 1.88, 0, 3.78, 2.32, 0.13, 0.02, 7, a, 0.95, 1);
      mb.addCapsule(0, 2.75, 1.35, 0, 2.02, 0.85, 0.16, 0.12, 6, a, 0.55);
    } else if (bt === 'stag') {
      mb.addCapsule(-0.18, 2.9, 1.65, -0.82, 3.85, 1.45, 0.085, 0.03, 6, a, 0.8);
      mb.addCapsule(0.18, 2.9, 1.65, 0.82, 3.85, 1.45, 0.085, 0.03, 6, a, 0.8);
      mb.addCapsule(-0.55, 3.4, 1.52, -0.95, 3.65, 1.9, 0.05, 0.02, 5, a, 0.8);
      mb.addCapsule(0.55, 3.4, 1.52, 0.95, 3.65, 1.9, 0.05, 0.02, 5, a, 0.8);
    } else if (bt === 'boar' || bt === 'tiger') {
      mb.addCapsule(-0.24, 2.36, 2.22, -0.38, 2.78, 2.58, 0.075, 0.02, 6, '#FEF9C3', 0.35);
      mb.addCapsule(0.24, 2.36, 2.22, 0.38, 2.78, 2.58, 0.075, 0.02, 6, '#FEF9C3', 0.35);
    } else if (bt === 'lion' || bt === 'gryphon') {
      mb.addSphere(0, 2.42, 1.46, 0.74, 0.72, 0.58, 7, 10, a, 0.5);
    } else if (bt === 'wolf') {
      mb.addCapsule(-0.22, 2.9, 1.68, -0.34, 3.38, 1.62, 0.11, 0.02, 6, a, 0.5);
      mb.addCapsule(0.22, 2.9, 1.68, 0.34, 3.38, 1.62, 0.11, 0.02, 6, a, 0.5);
    } else if (bt === 'bear') {
      mb.addSphere(-0.32, 2.94, 1.72, 0.16, 0.16, 0.13, 5, 7, a, 0.35);
      mb.addSphere(0.32, 2.94, 1.72, 0.16, 0.16, 0.13, 5, 7, a, 0.35);
    } else if (bt === 'lizard') {
      mb.addOctahedron(0, 2.34, 0.55, 0.2, 0.4, 0.24, a, 0.75);
      mb.addOctahedron(0, 2.26, -0.45, 0.2, 0.4, 0.24, a, 0.75);
      mb.addOctahedron(0, 2.06, -1.15, 0.16, 0.34, 0.22, a, 0.75);
    } else if (isDragon) {
      mb.addCapsule(-0.2, 2.86, 1.58, -0.58, 3.58, 1.08, 0.11, 0.03, 6, a, 0.85);
      mb.addCapsule(0.2, 2.86, 1.58, 0.58, 3.58, 1.08, 0.11, 0.03, 6, a, 0.85);
    } else {
      // Horse mane & bridle
      mb.addBox(0, 2.24, 1.06, 0.18, 0.72, 0.56, a, 0.3);
    }

    // Flowing Multi-Segment Tail
    mb.addCapsule(0, 1.48, -1.28, 0, 1.88, -2.05, 0.24, 0.14, 6, a, em);
    mb.addCapsule(0, 1.88, -2.05, 0, 1.45, -2.68, 0.14, 0.04, 6, a, em);

    let wingL = null, wingR = null;
    if (isDragon || bt === 'gryphon') {
      const wL = new MeshBuilder();
      wL.addCapsule(0, 0, 0.35, -2.6, 1.15, 0.18, 0.09, 0.04, 6, c, em);
      wL.addDoubleQuad([0, 0, 0.35], [-2.6, 1.15, 0.18], [-2.3, 0.55, -1.25], [0, -0.1, -0.65], a, 0.72, glow >= 2 ? 1 : 0);
      wingL = wL.build(renderer);
      const wR = new MeshBuilder();
      wR.addCapsule(0, 0, 0.35, 2.6, 1.15, 0.18, 0.09, 0.04, 6, c, em);
      wR.addDoubleQuad([0, 0, 0.35], [2.6, 1.15, 0.18], [2.3, 0.55, -1.25], [0, -0.1, -0.65], a, 0.72, glow >= 2 ? 1 : 0);
      wingR = wR.build(renderer);
    }

    return {
      body: mb.build(renderer),
      wingL,
      wingR,
      neonMode: glow >= 2 ? 2 : glow === 1 ? 1 : 0,
      neonColor: a,
      riderY: 2.20
    };
  }

  /* ==================== HIGH-DETAIL 3D MOBS & DISTINCT BOSSES ==================== */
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
      if (isColossus) {
        mb.addTorus(0, 2.2, 0, 1.85, 0.12, 16, 6, '#E0F2FE', 0.85, 1);
      }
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
    map.dragon_boss = makeDragonBoss();

    // Target Ring, AoE Ring & Glowing Sword Slash Arc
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
    buildMmoHeroRig,
    buildWeaponMesh,
    buildMountRig,
    buildMobMeshes
  };
})();
