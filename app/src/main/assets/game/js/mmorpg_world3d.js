/* MMORPG 3D World Builder — Huge 10-Biome Continent, 23 3D Weapons, 15 3D Mounts, Monsters & Bosses */
window.MMORPGWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;
  const Data = window.MMORPGData;

  const WORLD_RADIUS = 285;

  function buildLargeMap(renderer) {
    const mb = new MeshBuilder();

    // Vast ocean & continent floor (layered heights: Ocean -0.4 < Sand 0.10 < Continent 0.25 < Biomes 0.30 < Roads 0.32)
    mb.addCylinder(0, -1.5, 0, 560, 560, 2.2, 32, '#073B6B');
    mb.addCylinder(0, -0.6, 0, WORLD_RADIUS + 18, WORLD_RADIUS + 26, 1.4, 36, '#D97706');
    mb.addCylinder(0, -0.05, 0, WORLD_RADIUS, WORLD_RADIUS + 4, 0.6, 36, '#1E5B3A');

    // Biome regions across the huge 3D continent
    Data.ZONES_MMO.forEach(z => {
      mb.addCylinder(z.cx, 0.12, z.cz, z.r, z.r + 3, 0.36, 22, z.col);
      // Glowing Teleport / Region Portal Arch at each zone center
      if (z.id > 1) {
        mb.addCylinder(z.cx, 0.42, z.cz, 5.2, 5.8, 0.45, 14, '#1E293B');
        mb.addCapsule(z.cx - 3.0, 0.4, z.cz, z.cx - 3.0, 6.2, z.cz, 0.45, 0.35, 7, '#CBD5E1');
        mb.addCapsule(z.cx + 3.0, 0.4, z.cz, z.cx + 3.0, 6.2, z.cz, 0.45, 0.35, 7, '#CBD5E1');
        mb.addCapsule(z.cx - 3.0, 6.2, z.cz, z.cx + 3.0, 6.2, z.cz, 0.4, 0.4, 7, z.accent, 0.5);
        mb.addOctahedron(z.cx, 3.8, z.cz, 1.2, 2.0, 0.4, z.accent, 0.85, 1);
      }

      // Roads connecting Citadel (0,0) to each outer zone
      if (z.id > 1) {
        const len = Math.hypot(z.cx, z.cz);
        const steps = Math.max(4, Math.floor(len / 14));
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          const px = z.cx * t;
          const pz = z.cz * t;
          mb.addCylinder(px, 0.17, pz, 3.6, 3.9, 0.30, 8, '#78716C');
        }
      }

      // Region-specific 3D landmarks
      for (let k = 0; k < 9; k++) {
        const ang = (k / 9) * Math.PI * 2 + z.id * 0.7;
        const rad = z.r * (0.48 + (k % 3) * 0.16);
        const lx = z.cx + Math.cos(ang) * rad;
        const lz = z.cz + Math.sin(ang) * rad;
        if (z.id === 1 || z.id === 2) {
          // Fantasy trees
          mb.addCylinder(lx, 2.2, lz, 0.55, 0.85, 4.4, 7, '#78350F');
          mb.addSphere(lx, 5.4, lz, 2.7, 2.4, 2.7, 6, 8, z.id === 1 ? '#22C55E' : '#15803D');
        } else if (z.id === 3 || z.id === 8) {
          // Ruin / Sky pillars
          const h = 5 + (k % 3) * 2.5;
          mb.addBox(lx, h * 0.5, lz, 2.2, h, 2.2, z.id === 8 ? '#FEF08A' : '#94A3B8');
          mb.addOctahedron(lx, h + 1.1, lz, 1.0, 1.2, 1.0, z.accent, 0.6);
        } else if (z.id === 4) {
          // Swamp crystal monoliths
          mb.addCylinder(lx, 2.5, lz, 0.4, 1.6, 5.0, 6, '#365314');
          mb.addSphere(lx, 5.2, lz, 1.2, 1.2, 1.2, 5, 7, '#A855F7', 0.65);
        } else if (z.id === 5 || z.id === 7) {
          // Frost / Crystal spires
          mb.addOctahedron(lx, 3.8, lz, 1.7, 4.2, 1.7, z.accent, 0.55);
          mb.addOctahedron(lx + 1.4, 2.1, lz + 0.9, 1.0, 2.4, 1.0, z.col, 0.45);
        } else if (z.id === 6 || z.id === 9 || z.id === 10) {
          // Volcanic / Abyss / Astral obelisks
          mb.addCylinder(lx, 3.4, lz, 0.7, 1.8, 6.8, 6, '#1E1B4B');
          mb.addOctahedron(lx, 7.6, lz, 1.1, 1.5, 1.1, z.accent, 0.85, 1);
        }
      }
    });

    // Central Citadel Courtyard & Castle Keep at (0,0)
    mb.addCylinder(0, 0.18, 0, 20, 22, 0.36, 18, '#CBD5E1');
    mb.addCylinder(0, 0.22, 0, 11, 12, 0.34, 16, '#38BDF8', 0.25);
    // 4 Corner Citadel Towers
    [[-16, -16], [16, -16], [-16, 16], [16, 16]].forEach(([tx, tz]) => {
      mb.addCylinder(tx, 6.0, tz, 2.8, 3.4, 12.0, 10, '#E2E8F0');
      mb.addCylinder(tx, 14.0, tz, 0.1, 3.7, 4.5, 10, '#2563EB');
      mb.addOctahedron(tx, 16.8, tz, 0.7, 1.1, 0.7, '#FACC15', 0.75);
    });
    // Central Fountain Orb
    mb.addCylinder(0, 1.6, -10, 2.8, 3.4, 2.2, 12, '#94A3B8');
    mb.addSphere(0, 4.2, -10, 1.4, 1.4, 1.4, 7, 10, '#22D3EE', 0.85, 1);

    return mb.build(renderer);
  }

  /* ==================== 23 DISTINCT 3D WEAPON MESHES ==================== */
  function buildWeaponMesh(renderer, wDef) {
    const mb = new MeshBuilder();
    const c = wDef.color || '#CBD5E1';
    const a = wDef.accent || '#FACC15';
    const k = wDef.modelKind || 'sword';

    if (k === 'sword' || k === 'katana' || k === 'rapier' || k === 'runeblade') {
      const len = k === 'katana' ? 1.85 : k === 'rapier' ? 1.75 : 1.55;
      const w = k === 'rapier' ? 0.08 : k === 'runeblade' ? 0.22 : 0.14;
      mb.addBox(0, 0.0, 0, 0.12, 0.42, 0.12, '#451A03');
      mb.addBox(0, 0.24, 0, 0.48, 0.1, 0.18, a, 0.3);
      mb.addBox(0, 0.24 + len * 0.5, 0, w, len, 0.06, c, k === 'runeblade' ? 0.65 : 0.2, k === 'runeblade' ? 1 : 0);
      mb.addOctahedron(0, 0.24 + len + 0.12, 0, w * 0.6, 0.2, 0.06, a, 0.5);
    } else if (k === 'greatsword') {
      mb.addBox(0, 0.0, 0, 0.14, 0.55, 0.14, '#451A03');
      mb.addBox(0, 0.30, 0, 0.72, 0.14, 0.22, a, 0.4);
      mb.addBox(0, 1.45, 0, 0.30, 2.15, 0.09, c, 0.35);
      mb.addOctahedron(0, 2.68, 0, 0.2, 0.28, 0.09, a, 0.6);
    } else if (k === 'dagger' || k === 'twin') {
      mb.addBox(0, 0.0, 0, 0.1, 0.32, 0.1, '#1E293B');
      mb.addBox(0, 0.18, 0, 0.34, 0.08, 0.12, a, 0.4);
      mb.addBox(0, 0.62, 0, 0.12, 0.82, 0.05, c, 0.45);
      if (k === 'twin') {
        mb.addBox(-0.85, 0.55, 0.1, 0.11, 0.85, 0.05, c, 0.5);
      }
    } else if (k === 'axe' || k === 'battleaxe') {
      const big = k === 'battleaxe';
      mb.addCapsule(0, -0.1, 0, 0, big ? 1.85 : 1.45, 0, 0.07, 0.07, 6, '#78350F');
      mb.addBox(0.28, big ? 1.45 : 1.15, 0, 0.52, big ? 0.62 : 0.48, 0.12, c, 0.3);
      if (big) mb.addBox(-0.28, 1.45, 0, 0.52, 0.62, 0.12, c, 0.3);
      mb.addOctahedron(0, big ? 1.9 : 1.5, 0, 0.16, 0.22, 0.16, a, 0.5);
    } else if (k === 'hammer' || k === 'mace' || k === 'flail') {
      mb.addCapsule(0, -0.1, 0, 0, 1.5, 0, 0.07, 0.07, 6, '#78350F');
      if (k === 'hammer') {
        mb.addBox(0, 1.45, 0, 0.78, 0.46, 0.46, c, 0.25);
        mb.addBox(0, 1.45, 0, 0.84, 0.22, 0.22, a, 0.6);
      } else if (k === 'mace') {
        mb.addOctahedron(0, 1.48, 0, 0.34, 0.38, 0.34, c, 0.35);
        mb.addSphere(0, 1.48, 0, 0.26, 0.26, 0.26, 5, 7, a, 0.4);
      } else {
        mb.addCapsule(0, 1.4, 0, 0.32, 1.1, 0.2, 0.04, 0.04, 5, '#CBD5E1');
        mb.addOctahedron(0.32, 0.96, 0.2, 0.28, 0.28, 0.28, a, 0.55);
      }
    } else if (k === 'spear' || k === 'halberd' || k === 'trident') {
      mb.addCapsule(0, -0.25, 0, 0, 2.0, 0, 0.06, 0.06, 6, '#78350F');
      if (k === 'trident') {
        mb.addBox(0, 1.98, 0, 0.56, 0.1, 0.1, a, 0.4);
        mb.addBox(0, 2.28, 0, 0.08, 0.55, 0.08, c, 0.65);
        mb.addBox(-0.24, 2.22, 0, 0.07, 0.42, 0.07, c, 0.65);
        mb.addBox(0.24, 2.22, 0, 0.07, 0.42, 0.07, c, 0.65);
      } else if (k === 'halberd') {
        mb.addBox(0.24, 1.72, 0, 0.44, 0.52, 0.08, c, 0.3);
        mb.addOctahedron(0, 2.24, 0, 0.14, 0.36, 0.1, a, 0.5);
      } else {
        mb.addOctahedron(0, 2.18, 0, 0.16, 0.42, 0.12, c, 0.55);
      }
    } else if (k === 'bow' || k === 'crossbow') {
      if (k === 'bow') {
        mb.addCapsule(0, 0.1, 0.1, 0, 0.8, 0.45, 0.06, 0.05, 6, c);
        mb.addCapsule(0, 0.1, 0.1, 0, -0.6, 0.45, 0.06, 0.05, 6, c);
        mb.addCapsule(0, 0.8, 0.45, 0, -0.6, 0.45, 0.02, 0.02, 4, a, 0.7);
      } else {
        mb.addBox(0, 0.25, 0.3, 0.14, 0.16, 0.95, c);
        mb.addBox(0, 0.28, 0.7, 0.92, 0.1, 0.14, a, 0.45);
      }
    } else if (k === 'staff' || k === 'wand') {
      const h = k === 'staff' ? 2.05 : 1.2;
      mb.addCapsule(0, -0.15, 0, 0, h, 0, 0.06, 0.07, 6, '#581C87');
      mb.addTorus(0, h + 0.18, 0, 0.24, 0.06, 8, 5, c, 0.4);
      mb.addOctahedron(0, h + 0.18, 0, 0.16, 0.24, 0.16, a, 0.9, 1);
    } else if (k === 'book') {
      mb.addBox(0, 0.45, 0.25, 0.56, 0.12, 0.72, c, 0.35);
      mb.addBox(0, 0.52, 0.25, 0.48, 0.08, 0.62, '#FEF3C7', 0.45);
      mb.addOctahedron(0, 0.92, 0.25, 0.18, 0.22, 0.18, a, 0.9, 1);
    } else if (k === 'scythe') {
      mb.addCapsule(0, -0.2, 0, 0, 2.0, 0, 0.07, 0.07, 6, '#1E1B4B');
      mb.addCapsule(0, 1.95, 0, 0.85, 1.68, 0.1, 0.16, 0.04, 6, a, 0.7, 1);
      mb.addBox(0.35, 1.88, 0, 0.75, 0.26, 0.06, c, 0.5);
    } else if (k === 'chakram') {
      mb.addTorus(0, 0.55, 0.22, 0.46, 0.08, 14, 6, c, 0.65);
      mb.addOctahedron(0, 0.55, 0.22, 0.16, 0.16, 0.16, a, 0.9, 1);
    } else if (k === 'claws') {
      [-0.12, 0, 0.12].forEach(ox => {
        mb.addBox(ox, 0.35, 0.28, 0.05, 0.12, 0.62, a, 0.65);
      });
      mb.addBox(0, 0.32, 0.02, 0.32, 0.22, 0.22, c);
    }

    return mb.build(renderer);
  }

  /* ==================== 15 DISTINCT 3D MOUNT RIGS ==================== */
  function buildMountRig(renderer, mountDef) {
    const mb = new MeshBuilder();
    const c = mountDef.color || '#B45309';
    const a = mountDef.accent || '#FDE68A';
    const bt = mountDef.bodyType || 'horse';
    const glow = mountDef.glow || 0;
    const em = glow >= 2 ? 0.55 : glow === 1 ? 0.28 : 0.06;

    // Body
    const isSpider = bt === 'spider';
    const isDragon = bt === 'dragon' || bt === 'wyvern' || bt === 'phoenix';
    mb.addSphere(0, 1.35, 0, isSpider ? 1.1 : 0.88, isSpider ? 0.65 : 0.78, isDragon ? 1.55 : 1.35, 7, 10, c, em * 0.5);
    // Saddle
    mb.addBox(0, 2.02, 0.05, 0.92, 0.24, 0.95, a, 0.2);

    // Legs (6 for spider, 4 for quadrupeds, 2 talons for phoenix/wyvern)
    if (isSpider) {
      [[-0.9, -0.7], [0.9, -0.7], [-1.05, 0], [1.05, 0], [-0.9, 0.7], [0.9, 0.7]].forEach(([lx, lz]) => {
        mb.addCapsule(lx * 0.6, 1.3, lz, lx * 1.45, 0.2, lz * 1.2, 0.14, 0.08, 6, a, em);
      });
    } else if (bt === 'phoenix') {
      mb.addCapsule(-0.42, 1.0, 0, -0.46, 0.15, 0.1, 0.16, 0.1, 6, '#F59E0B', 0.4);
      mb.addCapsule(0.42, 1.0, 0, 0.46, 0.15, 0.1, 0.16, 0.1, 6, '#F59E0B', 0.4);
    } else {
      [[-0.5, -0.85], [0.5, -0.85], [-0.5, 0.85], [0.5, 0.85]].forEach(([lx, lz]) => {
        mb.addCapsule(lx, 1.15, lz, lx, 0.15, lz, 0.2, 0.14, 6, c, em * 0.3);
      });
    }

    // Neck + Head + Unique Feature
    mb.addCapsule(0, 1.55, 0.95, 0, 2.35, 1.45, 0.42, 0.34, 7, c, em * 0.4);
    mb.addSphere(0, 2.52, 1.72, 0.46, 0.42, 0.58, 6, 9, c, em * 0.4);
    mb.addSphere(-0.22, 2.62, 2.08, 0.09, 0.09, 0.09, 4, 6, '#FFFFFF', 0.9);
    mb.addSphere(0.22, 2.62, 2.08, 0.09, 0.09, 0.09, 4, 6, '#FFFFFF', 0.9);

    if (bt === 'unicorn' || bt === 'phantom') {
      mb.addCapsule(0, 2.82, 1.85, 0, 3.65, 2.25, 0.12, 0.02, 6, a, 0.9, 1);
    } else if (bt === 'stag') {
      mb.addCapsule(-0.18, 2.85, 1.65, -0.75, 3.7, 1.45, 0.08, 0.03, 5, a, 0.7);
      mb.addCapsule(0.18, 2.85, 1.65, 0.75, 3.7, 1.45, 0.08, 0.03, 5, a, 0.7);
    } else if (bt === 'boar' || bt === 'tiger') {
      mb.addCapsule(-0.22, 2.32, 2.15, -0.34, 2.68, 2.45, 0.07, 0.02, 5, '#FEF9C3', 0.3);
      mb.addCapsule(0.22, 2.32, 2.15, 0.34, 2.68, 2.45, 0.07, 0.02, 5, '#FEF9C3', 0.3);
    } else if (bt === 'lion' || bt === 'gryphon') {
      mb.addSphere(0, 2.35, 1.42, 0.68, 0.68, 0.55, 6, 8, a, 0.45);
    } else if (bt === 'wolf') {
      mb.addCapsule(-0.22, 2.85, 1.65, -0.32, 3.28, 1.6, 0.1, 0.02, 5, a, 0.45);
      mb.addCapsule(0.22, 2.85, 1.65, 0.32, 3.28, 1.6, 0.1, 0.02, 5, a, 0.45);
    } else if (bt === 'bear') {
      mb.addSphere(-0.3, 2.88, 1.68, 0.15, 0.15, 0.12, 5, 7, a, 0.3);
      mb.addSphere(0.3, 2.88, 1.68, 0.15, 0.15, 0.12, 5, 7, a, 0.3);
    } else if (bt === 'lizard') {
      mb.addOctahedron(0, 2.28, 0.5, 0.18, 0.36, 0.22, a, 0.65);
      mb.addOctahedron(0, 2.22, -0.45, 0.18, 0.36, 0.22, a, 0.65);
      mb.addOctahedron(0, 2.02, -1.1, 0.15, 0.3, 0.2, a, 0.65);
    } else if (isDragon) {
      mb.addCapsule(-0.2, 2.8, 1.55, -0.5, 3.45, 1.1, 0.1, 0.03, 5, a, 0.8);
      mb.addCapsule(0.2, 2.8, 1.55, 0.5, 3.45, 1.1, 0.1, 0.03, 5, a, 0.8);
    }

    // Tail
    mb.addCapsule(0, 1.45, -1.25, 0, 1.85, -2.35, 0.24, 0.08, 6, a, em);

    let wingL = null, wingR = null;
    if (isDragon || bt === 'gryphon') {
      const wL = new MeshBuilder();
      wL.addDoubleQuad([0, 0, 0.4], [-2.5, 1.1, 0.2], [-2.2, 0.6, -1.1], [0, -0.1, -0.6], a, 0.65, glow >= 2 ? 1 : 0);
      wingL = wL.build(renderer);
      const wR = new MeshBuilder();
      wR.addDoubleQuad([0, 0, 0.4], [2.5, 1.1, 0.2], [2.2, 0.6, -1.1], [0, -0.1, -0.6], a, 0.65, glow >= 2 ? 1 : 0);
      wingR = wR.build(renderer);
    }

    return {
      body: mb.build(renderer),
      wingL,
      wingR,
      neonMode: glow >= 2 ? 2 : glow === 1 ? 1 : 0,
      neonColor: a,
      riderY: 2.15
    };
  }

  /* ==================== 3D MOB & BOSS MESHES ==================== */
  function buildMobMeshes(renderer) {
    const map = {};

    const makeSlime = (col, acc) => {
      const mb = new MeshBuilder();
      mb.addSphere(0, 1.0, 0, 1.25, 1.05, 1.25, 7, 10, col, 0.3);
      mb.addSphere(-0.42, 1.15, 1.05, 0.16, 0.2, 0.12, 4, 6, '#FFFFFF', 0.9);
      mb.addSphere(0.42, 1.15, 1.05, 0.16, 0.2, 0.12, 4, 6, '#FFFFFF', 0.9);
      mb.addOctahedron(0, 2.2, 0, 0.35, 0.35, 0.35, acc, 0.6);
      return mb.build(renderer);
    };

    const makeWolf = () => {
      const mb = new MeshBuilder();
      mb.addSphere(0, 1.1, 0, 0.65, 0.6, 1.15, 6, 9, '#16A34A');
      mb.addSphere(0, 1.55, 1.05, 0.45, 0.42, 0.52, 6, 8, '#22C55E');
      mb.addSphere(-0.2, 1.65, 1.48, 0.09, 0.09, 0.09, 4, 6, '#FEF08A', 0.9);
      mb.addSphere(0.2, 1.65, 1.48, 0.09, 0.09, 0.09, 4, 6, '#FEF08A', 0.9);
      [[-0.36, -0.7], [0.36, -0.7], [-0.36, 0.7], [0.36, 0.7]].forEach(([x, z]) => {
        mb.addCapsule(x, 0.9, z, x, 0.15, z, 0.14, 0.1, 5, '#15803D');
      });
      return mb.build(renderer);
    };

    const makeSkeleton = () => {
      const mb = new MeshBuilder();
      mb.addBox(0, 1.35, 0, 0.78, 0.95, 0.45, '#E2E8F0');
      mb.addSphere(0, 2.2, 0, 0.44, 0.46, 0.44, 6, 8, '#F8FAFC');
      mb.addSphere(-0.16, 2.24, 0.38, 0.09, 0.09, 0.09, 4, 5, '#EF4444', 0.9);
      mb.addSphere(0.16, 2.24, 0.38, 0.09, 0.09, 0.09, 4, 5, '#EF4444', 0.9);
      mb.addBox(-0.24, 0.45, 0, 0.22, 0.9, 0.22, '#CBD5E1');
      mb.addBox(0.24, 0.45, 0, 0.22, 0.9, 0.22, '#CBD5E1');
      mb.addBox(0.65, 1.45, 0.35, 0.14, 1.15, 0.14, '#FACC15', 0.4);
      return mb.build(renderer);
    };

    const makeGolem = () => {
      const mb = new MeshBuilder();
      mb.addBox(0, 1.7, 0, 1.55, 1.5, 1.05, '#0EA5E9', 0.25);
      mb.addBox(0, 2.8, 0, 0.78, 0.72, 0.72, '#BAE6FD', 0.45);
      mb.addBox(-1.1, 1.45, 0, 0.48, 1.4, 0.52, '#0284C7', 0.25);
      mb.addBox(1.1, 1.45, 0, 0.48, 1.4, 0.52, '#0284C7', 0.25);
      mb.addBox(-0.45, 0.55, 0, 0.52, 1.1, 0.55, '#0369A1');
      mb.addBox(0.45, 0.55, 0, 0.52, 1.1, 0.55, '#0369A1');
      return mb.build(renderer);
    };

    const makeDemon = () => {
      const mb = new MeshBuilder();
      mb.addBox(0, 1.55, 0, 1.25, 1.35, 0.85, '#991B1B', 0.35);
      mb.addSphere(0, 2.55, 0, 0.48, 0.5, 0.48, 6, 8, '#DC2626', 0.4);
      mb.addCapsule(-0.25, 2.9, 0, -0.65, 3.6, -0.2, 0.12, 0.03, 5, '#FACC15', 0.7);
      mb.addCapsule(0.25, 2.9, 0, 0.65, 3.6, -0.2, 0.12, 0.03, 5, '#FACC15', 0.7);
      mb.addBox(-0.4, 0.5, 0, 0.36, 1.0, 0.38, '#7F1D1D');
      mb.addBox(0.4, 0.5, 0, 0.36, 1.0, 0.38, '#7F1D1D');
      return mb.build(renderer);
    };

    const makeDragonBoss = () => {
      const mb = new MeshBuilder();
      mb.addSphere(0, 2.2, 0, 1.55, 1.35, 2.35, 7, 10, '#6D28D9', 0.5);
      mb.addCapsule(0, 2.5, 1.6, 0, 3.9, 2.8, 0.65, 0.45, 7, '#7C3AED', 0.5);
      mb.addSphere(0, 4.15, 3.25, 0.78, 0.68, 0.92, 6, 9, '#22D3EE', 0.65);
      mb.addCapsule(-0.32, 4.6, 2.9, -0.85, 5.6, 2.2, 0.16, 0.04, 6, '#FACC15', 0.85);
      mb.addCapsule(0.32, 4.6, 2.9, 0.85, 5.6, 2.2, 0.16, 0.04, 6, '#FACC15', 0.85);
      mb.addDoubleQuad([-1.2, 2.8, 0.8], [-4.5, 4.5, 0.4], [-3.8, 3.2, -1.6], [-1.0, 2.2, -0.8], '#E879F9', 0.75, 1);
      mb.addDoubleQuad([1.2, 2.8, 0.8], [4.5, 4.5, 0.4], [3.8, 3.2, -1.6], [1.0, 2.2, -0.8], '#E879F9', 0.75, 1);
      mb.addCapsule(0, 2.0, -2.1, 0, 2.8, -4.4, 0.42, 0.1, 6, '#22D3EE', 0.7);
      return mb.build(renderer);
    };

    map.slime = makeSlime('#4ADE80', '#FEF08A');
    map.wolf = makeWolf();
    map.skeleton = makeSkeleton();
    map.golem = makeGolem();
    map.demon = makeDemon();
    map.dragon_boss = makeDragonBoss();

    // Target Ring & Slash Effect
    const rMb = new MeshBuilder();
    rMb.addTorus(0, 0.25, 0, 1.6, 0.14, 16, 6, '#EF4444', 0.9, 1);
    map.targetRing = rMb.build(renderer);

    const sMb = new MeshBuilder();
    sMb.addTorus(0, 1.2, 0, 3.2, 0.22, 18, 6, '#38BDF8', 0.95, 1);
    map.aoeRing = sMb.build(renderer);

    return map;
  }

  return {
    WORLD_RADIUS,
    buildLargeMap,
    buildWeaponMesh,
    buildMountRig,
    buildMobMeshes
  };
})();
