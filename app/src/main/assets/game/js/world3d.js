/* Dragon Realm Adopt 3D — Huge 165-Radius Open World + Sculpted High-Detail 3D Buildings, Hero & 11 Pet Species with Neon/Mega Zones */
window.World3D = (function () {
  const { MeshBuilder } = window.Engine3D;

  const WORLD_RADIUS = 165;

  /* 8 Major Stations Scattered FAR Across the Entire Huge Map */
  const STATIONS = [
    {
      id: 'nursery', name: 'Питомник (5 Яиц)', short: 'Питомник', district: 'Центральная площадь',
      x: 0, y: 0.2, z: 0, radius: 13.5, modal: 'eggs', color: '#38BDF8', mapColor: '#38BDF8',
      needIds: []
    },
    {
      id: 'home', name: 'Уютный Дом (Сон и Ванна)', short: 'Дом', district: 'Восточный квартал',
      x: 86, y: 0.2, z: -52, radius: 13.0, modal: null, color: '#F59E0B', mapColor: '#F59E0B',
      needIds: ['sleep', 'bath']
    },
    {
      id: 'school', name: 'Академия Питомцев', short: 'Школа', district: 'Западный холм',
      x: -90, y: 0.2, z: -44, radius: 13.5, modal: null, color: '#6366F1', mapColor: '#818CF8',
      needIds: ['school']
    },
    {
      id: 'cafe', name: 'Пляжное Кафе (Еда и Вода)', short: 'Кафе', district: 'Юго-Западный берег',
      x: -78, y: 0.2, z: 78, radius: 13.0, modal: null, color: '#FB7185', mapColor: '#FB7185',
      needIds: ['food', 'water']
    },
    {
      id: 'park', name: 'Лесной Парк и Площадка', short: 'Парк', district: 'Юго-Восточная роща',
      x: 84, y: 0.2, z: 74, radius: 14.0, modal: null, color: '#22C55E', mapColor: '#4ADE80',
      needIds: ['park']
    },
    {
      id: 'hospital', name: 'Северная Клиника', short: 'Клиника', district: 'Северо-Западный склон',
      x: -48, y: 0.2, z: -108, radius: 13.0, modal: null, color: '#EF4444', mapColor: '#F87171',
      needIds: ['hospital']
    },
    {
      id: 'potions', name: 'Башня Зелий (R и F)', short: 'Зелья', district: 'Северо-Восточный утёс',
      x: 60, y: 0.2, z: -108, radius: 12.5, modal: 'potions', color: '#C084FC', mapColor: '#C084FC',
      needIds: []
    },
    {
      id: 'neoncave', name: 'Неоновая Пещера (Слияние)', short: 'Неон Пещера', district: 'Северные Кристаллы',
      x: 0, y: 0.2, z: -124, radius: 14.5, modal: 'neon', color: '#22D3EE', mapColor: '#00F5FF',
      needIds: []
    },
    {
      id: 'boutique', name: 'Бутик Стиля (Образ и Украшения)', short: 'Бутик Стиля', district: 'Модный квартал',
      x: 46, y: 0.2, z: -16, radius: 13.0, modal: 'boutique', color: '#EC4899', mapColor: '#F472B6',
      needIds: []
    }
  ];

  function getStationById(id) {
    return STATIONS.find(s => s.id === id) || STATIONS[0];
  }

  /* Helper: Road segment between two world points */
  function addRoad(mb, x1, z1, x2, z2, width, y, col, edgeCol) {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.5) return;
    const nx = (-dz / len) * (width * 0.5);
    const nz = (dx / len) * (width * 0.5);
    const ex = (-dz / len) * (width * 0.5 + 0.7);
    const ez = (dx / len) * (width * 0.5 + 0.7);
    mb.addQuad([x1 - ex, y - 0.04, z1 - ez], [x1 + ex, y - 0.04, z1 + ez], [x2 + ex, y - 0.04, z2 + ez], [x2 - ex, y - 0.04, z2 - ez], edgeCol);
    mb.addQuad([x1 - nx, y, z1 - nz], [x1 + nx, y, z1 + nz], [x2 + nx, y, z2 + nz], [x2 - nx, y, z2 - nz], col);
  }

  /* Helper: Sculpted Arched Bridge */
  function addBridge(mb, cx, cz, rotY, len, width) {
    const cos = Math.cos(rotY), sin = Math.sin(rotY);
    const tx = (lx, lz) => cx + lx * cos - lz * sin;
    const tz = (lx, lz) => cz + lx * sin + lz * cos;
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps - 0.5, t1 = (i + 1) / steps - 0.5;
      const z0 = t0 * len, z1 = t1 * len;
      const y0 = 0.25 + Math.cos(t0 * Math.PI) * 2.1;
      const y1 = 0.25 + Math.cos(t1 * Math.PI) * 2.1;
      const hw = width * 0.5;
      mb.addQuad(
        [tx(-hw, z0), y0, tz(-hw, z0)], [tx(hw, z0), y0, tz(hw, z0)],
        [tx(hw, z1), y1, tz(hw, z1)], [tx(-hw, z1), y1, tz(-hw, z1)],
        i % 2 === 0 ? '#D99B58' : '#C68642'
      );
      // Railings
      mb.addCapsule(tx(-hw + 0.2, z0), y0 + 1.1, tz(-hw + 0.2, z0), tx(-hw + 0.2, z1), y1 + 1.1, tz(-hw + 0.2, z1), 0.16, 0.16, 6, '#92400E');
      mb.addCapsule(tx(hw - 0.2, z0), y0 + 1.1, tz(hw - 0.2, z0), tx(hw - 0.2, z1), y1 + 1.1, tz(hw - 0.2, z1), 0.16, 0.16, 6, '#92400E');
      mb.addCylinder(tx(-hw + 0.2, z0), y0 + 0.55, tz(-hw + 0.2, z0), 0.15, 0.18, 1.2, 6, '#78350F');
      mb.addCylinder(tx(hw - 0.2, z0), y0 + 0.55, tz(hw - 0.2, z0), 0.15, 0.18, 1.2, 6, '#78350F');
    }
  }

  /* Helper: Lush Sculpted Broadleaf or Pine Tree */
  function addTree(mb, x, y, z, scale, variant) {
    mb.addCylinder(x, y + 1.7 * scale, z, 0.34 * scale, 0.56 * scale, 3.5 * scale, 7, '#6D4325');
    if (variant === 0) {
      // Sculpted layered pine
      mb.addCylinder(x, y + 3.8 * scale, z, 0.35 * scale, 2.5 * scale, 2.8 * scale, 8, '#15803D');
      mb.addCylinder(x, y + 5.6 * scale, z, 0.22 * scale, 1.9 * scale, 2.5 * scale, 8, '#16A34A');
      mb.addCylinder(x, y + 7.2 * scale, z, 0.04 * scale, 1.3 * scale, 2.1 * scale, 8, '#22C55E');
    } else if (variant === 1) {
      // Organic multi-sphere oak canopy
      mb.addSphere(x, y + 4.4 * scale, z, 2.1 * scale, 1.8 * scale, 2.1 * scale, 4, 6, '#22C55E');
      mb.addSphere(x + 1.1 * scale, y + 3.9 * scale, z + 0.7 * scale, 1.35 * scale, 1.2 * scale, 1.35 * scale, 4, 6, '#4ADE80');
      mb.addSphere(x - 1.0 * scale, y + 4.1 * scale, z - 0.6 * scale, 1.3 * scale, 1.15 * scale, 1.3 * scale, 4, 6, '#16A34A');
    } else {
      // Cherry blossom fantasy tree
      mb.addSphere(x, y + 4.3 * scale, z, 2.0 * scale, 1.7 * scale, 2.0 * scale, 4, 6, '#F9A8D4');
      mb.addSphere(x - 0.9 * scale, y + 3.8 * scale, z + 0.8 * scale, 1.25 * scale, 1.1 * scale, 1.25 * scale, 4, 6, '#F472B6');
      mb.addSphere(x + 0.9 * scale, y + 4.7 * scale, z - 0.5 * scale, 1.1 * scale, 1.0 * scale, 1.1 * scale, 4, 6, '#FCE7F3');
    }
  }

  /* Helper: Streetlamp with glowing lantern orb */
  function addLamp(mb, x, y, z, glowCol) {
    mb.addCylinder(x, y + 0.25, z, 0.35, 0.45, 0.5, 6, '#334155');
    mb.addCylinder(x, y + 2.4, z, 0.12, 0.16, 4.2, 6, '#475569');
    mb.addSphere(x, y + 4.6, z, 0.46, 0.48, 0.46, 6, 8, glowCol || '#FEF08A', 0.92);
  }

  /* Build the Huge Open World Static Mesh */
  function buildWorld(renderer) {
    if (renderer && renderer.setAtmosphere) renderer.setAtmosphere({
      skyTop: '#2B6FE0', skyMid: '#63B3FF', skyBot: '#DFF6FF', fogColor: '#C4E6F8',
      sunDir: [0.48, 0.82, 0.34], sunColor: '#FFF1C4', sunI: 1.12,
      fogNear: 165, fogFar: 520, fogMax: 0.72, cloudColor: '#FFFFFF', cloudAmt: 0.55,
      stars: 0.04, exposure: 1.0, saturation: 1.12, detail: 0.5
    });
    const mb = new MeshBuilder();

    // 1. Infinite shimmering tropical sea surrounding the island
    mb.addCylinder(0, -3.2, 0, 390, 390, 1.0, 28, '#0284C7');
    mb.addCylinder(0, -2.5, 0, 212, 224, 0.5, 28, '#22D3EE', 0.16);

    // 2. Massive main sculpted island base (radius 168) + tiered rocky cliff underneath
    mb.addCylinder(0, -6.5, 0, 166, 134, 10.0, 32, '#64748B');
    mb.addCylinder(0, -0.6, 0, 168, 169, 1.4, 32, '#3BA84D');
    mb.addCylinder(0, -0.1, 0, 152, 158, 0.5, 32, '#4ADE80');

    // Biome accent grounds so each district looks genuinely distinct!
    // South-West Sandy Beach (Cafe)
    mb.addCylinder(-78, 0.08, 78, 36, 40, 0.3, 18, '#FDE68A');
    mb.addCylinder(-98, -0.8, 98, 28, 30, 0.3, 16, '#38BDF8', 0.18);
    // South-East Lush Forest Meadow (Park)
    mb.addCylinder(84, 0.08, 74, 38, 42, 0.3, 18, '#22C55E');
    // North Mystic Crystal Plateau (Neon Cave + Hospital + Potions)
    mb.addCylinder(0, 0.06, -116, 44, 48, 0.35, 18, '#312E81');
    mb.addCylinder(60, 0.06, -108, 28, 32, 0.35, 16, '#581C87');
    mb.addCylinder(-48, 0.06, -108, 28, 32, 0.35, 16, '#A7F3D0');

    // Scenic Turquoise Winding River cutting across the island (South-West to East-North)
    const riverPts = [
      [-150, 30], [-105, 22], [-56, 32], [-18, 44], [24, 36], [62, 18], [108, 12], [156, 20]
    ];
    for (let i = 0; i < riverPts.length - 1; i++) {
      const a = riverPts[i], b = riverPts[i + 1];
      addRoad(mb, a[0], a[1], b[0], b[1], 11.5, 0.02, '#06B6D4', '#E2C98A');
    }
    // Second northern stream flowing from Neon Cave waterfall
    addRoad(mb, 0, -124, 0, -56, 7.5, 0.02, '#22D3EE', '#6366F1');
    // Sparkling central plaza roundabout
    mb.addCylinder(0, 0.14, 0, 26, 27, 0.22, 24, '#CBD5E1');
    mb.addCylinder(0, 0.18, 0, 22.5, 23, 0.22, 24, '#F1F5F9');

    // 3. Cobblestone Highway Network connecting Central Plaza to ALL 7 far-flung districts!
    STATIONS.forEach(st => {
      if (st.id === 'nursery') return;
      addRoad(mb, 0, 0, st.x, st.z, 7.2, 0.16, '#E2E8F0', '#94A3B8');
      mb.addCylinder(st.x, 0.15, st.z, 15.5, 16.5, 0.22, 18, '#E2E8F0');
    });
    // Outer scenic ring road linking the far districts
    addRoad(mb, -90, -44, -48, -108, 5.4, 0.14, '#CBD5E1', '#94A3B8');
    addRoad(mb, -48, -108, 0, -124, 5.4, 0.14, '#CBD5E1', '#94A3B8');
    addRoad(mb, 0, -124, 60, -108, 5.4, 0.14, '#CBD5E1', '#94A3B8');
    addRoad(mb, 60, -108, 86, -52, 5.4, 0.14, '#CBD5E1', '#94A3B8');
    addRoad(mb, 86, -52, 84, 74, 5.4, 0.14, '#CBD5E1', '#94A3B8');
    addRoad(mb, 84, 74, -78, 78, 5.4, 0.14, '#CBD5E1', '#94A3B8');
    addRoad(mb, -78, 78, -90, -44, 5.4, 0.14, '#CBD5E1', '#94A3B8');

    // 4 Arched Wooden Bridges crossing the river!
    addBridge(mb, -37, 37, 0.72, 16, 8.2);
    addBridge(mb, 44, 27, -0.78, 16, 8.2);
    addBridge(mb, -84, 26, 0.15, 16, 7.2);
    addBridge(mb, 85, 15, -0.1, 16, 7.2);

    // =========================================================================
    // 4. HIGH-DETAIL SCULPTED BUILDINGS AT ALL 8 SCATTERED STATIONS
    // =========================================================================

    // [A] CENTRAL NURSERY (0, 0) — Ornate Rotunda + Giant Sculpted Egg Monument + Fountain
    {
      const nx = 0, nz = -9;
      // Stepped marble platform
      mb.addCylinder(nx, 0.5, nz, 10.5, 11.4, 0.8, 16, '#E2E8F0');
      // Main domed rotunda walls
      mb.addCylinder(nx, 4.2, nz, 8.4, 8.8, 6.8, 16, '#FFF7ED');
      // Decorative cyan & gold trim bands
      mb.addTorus(nx, 7.6, nz, 8.6, 0.42, 18, 7, '#38BDF8', 0.22);
      mb.addTorus(nx, 1.1, nz, 8.9, 0.35, 18, 6, '#F59E0B');
      // Smooth sculpted royal blue dome roof
      mb.addSphere(nx, 7.6, nz, 8.5, 5.2, 8.5, 8, 14, '#2563EB');
      // Classical entrance portico + 4 pillars
      mb.addBox(nx, 3.6, nz + 8.8, 6.4, 5.8, 3.4, '#F8FAFC');
      mb.addBox(nx, 2.6, nz + 10.55, 3.4, 4.2, 0.35, '#1E1B4B', 0.2);
      mb.addBox(nx, 6.9, nz + 8.8, 7.2, 0.9, 4.2, '#1D4ED8');
      for (const px of [-2.8, -1.6, 1.6, 2.8]) {
        mb.addCylinder(nx + px, 3.6, nz + 10.3, 0.32, 0.38, 5.8, 8, '#E0F2FE');
      }
      // Glowing side arched windows
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.52;
        if (Math.sin(a) > 0.72) continue;
        mb.addSphere(nx + Math.cos(a) * 8.4, 4.4, nz + Math.sin(a) * 8.4, 1.1, 1.6, 1.1, 5, 7, '#FEF08A', 0.65);
      }
      // Giant Sculpted Golden-Violet Egg Monument perched atop the dome!
      mb.addCylinder(nx, 13.0, nz, 2.8, 3.4, 1.0, 12, '#FBBF24');
      mb.addSphere(nx, 16.4, nz, 2.7, 3.6, 2.7, 8, 12, '#C084FC', 0.35);
      mb.addTorus(nx, 16.2, nz, 3.2, 0.28, 16, 6, '#FDE047', 0.7);
      mb.addOctahedron(nx, 20.6, nz, 1.0, 1.3, 1.0, '#38BDF8', 0.85);

      // Glowing Central Plaza Fountain in front of Nursery (0, 0, 11)
      mb.addCylinder(0, 0.6, 11, 5.4, 6.0, 1.0, 16, '#E2E8F0');
      mb.addCylinder(0, 1.0, 11, 4.7, 4.7, 0.3, 16, '#22D3EE', 0.5);
      mb.addCylinder(0, 2.4, 11, 0.9, 1.3, 2.6, 10, '#CBD5E1');
      mb.addCylinder(0, 3.7, 11, 2.4, 1.4, 0.6, 12, '#E2E8F0');
      mb.addSphere(0, 4.8, 11, 1.1, 1.4, 1.1, 6, 8, '#38BDF8', 0.75);
    }

    // [B] EAST COZY VILLA HOME (86, -52)
    {
      const hx = 86, hz = -52;
      // Stone foundation + yard deck
      mb.addBox(hx, 0.5, hz, 14.5, 0.9, 12.5, '#94A3B8');
      // Main two-tone cottage walls
      mb.addBox(hx, 3.8, hz, 12.4, 5.8, 9.8, '#FFF7ED');
      mb.addBox(hx, 6.9, hz, 12.8, 0.6, 10.2, '#D97706');
      // Pitched triangular gable roof (layered slopes)
      for (let i = 0; i < 6; i++) {
        const w = 13.8 - i * 2.0;
        mb.addBox(hx, 7.6 + i * 0.75, hz, w, 0.8, 11.0, i % 2 === 0 ? '#EA580C' : '#C2410C');
      }
      // Cozy brick chimney + puff of smoke
      mb.addBox(hx + 3.8, 10.2, hz - 2.4, 1.8, 4.4, 1.8, '#9A3412');
      mb.addSphere(hx + 3.8, 13.4, hz - 2.4, 1.0, 0.8, 1.0, 5, 7, '#F1F5F9', 0.2);
      mb.addSphere(hx + 4.4, 14.8, hz - 2.6, 1.3, 1.0, 1.3, 5, 7, '#FFFFFF', 0.15);
      // Porch + door + glowing warm windows
      mb.addBox(hx, 2.5, hz + 5.1, 2.6, 4.0, 0.4, '#78350F');
      mb.addCylinder(hx - 2.4, 3.0, hz + 6.0, 0.26, 0.3, 4.8, 8, '#F8FAFC');
      mb.addCylinder(hx + 2.4, 3.0, hz + 6.0, 0.26, 0.3, 4.8, 8, '#F8FAFC');
      mb.addBox(hx, 5.6, hz + 5.6, 6.0, 0.5, 2.2, '#EA580C');
      for (const wx of [-4.1, 4.1]) {
        mb.addBox(hx + wx, 3.8, hz + 5.05, 2.3, 2.3, 0.3, '#FEF08A', 0.72);
        mb.addBox(hx + wx, 3.8, hz + 5.18, 2.5, 0.22, 0.2, '#92400E');
        mb.addBox(hx + wx, 3.8, hz + 5.18, 0.22, 2.5, 0.2, '#92400E');
      }
      // Cute white picket fence corners
      for (let fx = -7.5; fx <= 7.5; fx += 2.2) {
        if (Math.abs(fx) < 2.8) continue;
        mb.addBox(hx + fx, 1.1, hz + 8.0, 0.35, 1.5, 0.25, '#FFFFFF');
      }
    }

    // [C] WEST ACADEMY SCHOOL (-90, -44)
    {
      const sx = -90, sz = -44;
      mb.addBox(sx, 0.6, sz, 18.0, 1.0, 13.0, '#CBD5E1');
      // Main grand red-brick academy wings
      mb.addBox(sx, 4.4, sz, 16.4, 6.8, 10.6, '#B91C1C');
      mb.addBox(sx, 8.0, sz, 17.2, 0.8, 11.4, '#F8FAFC');
      mb.addBox(sx, 9.2, sz, 15.0, 1.6, 9.2, '#312E81');
      // Grand central Clock Tower + Belfry Spire
      mb.addBox(sx, 12.2, sz + 1.2, 5.2, 6.8, 5.2, '#DC2626');
      mb.addBox(sx, 15.8, sz + 1.2, 5.8, 0.7, 5.8, '#F8FAFC');
      mb.addCylinder(sx, 18.6, sz + 1.2, 0.25, 3.6, 5.2, 4, '#4338CA');
      mb.addSphere(sx, 21.4, sz + 1.2, 0.6, 0.6, 0.6, 6, 8, '#FBBF24', 0.8);
      // Giant Clock Face
      mb.addCylinder(sx, 13.2, sz + 3.9, 1.7, 1.7, 0.25, 12, '#FFFBEB', 0.6);
      // Entrance steps & 4 columns
      for (const cx of [-3.6, -1.6, 1.6, 3.6]) {
        mb.addCylinder(sx + cx, 4.4, sz + 5.8, 0.38, 0.44, 6.6, 8, '#F8FAFC');
      }
      mb.addBox(sx, 2.8, sz + 5.4, 2.8, 4.4, 0.4, '#1E1B4B');
      for (const wx of [-6.0, -3.2, 3.2, 6.0]) {
        mb.addBox(sx + wx, 4.6, sz + 5.38, 1.9, 2.4, 0.25, '#BAE6FD', 0.55);
      }
    }

    // [D] SOUTHWEST BEACH CAFE (-78, 78)
    {
      const cx = -78, cz = 78;
      mb.addCylinder(cx, 0.5, cz, 10.0, 10.6, 0.9, 16, '#FEF3C7');
      mb.addCylinder(cx, 3.8, cz, 8.2, 8.5, 5.8, 16, '#FFF1F2');
      // Striped pastel dome roof
      mb.addSphere(cx, 6.8, cz, 8.6, 4.2, 8.6, 8, 14, '#FB7185');
      mb.addTorus(cx, 6.8, cz, 8.7, 0.48, 18, 7, '#FEF08A', 0.35);
      // Awning stripes around entrance
      for (let i = -3; i <= 3; i++) {
        mb.addBox(cx + i * 1.4, 5.0, cz + 8.6, 1.35, 0.45, 2.4, i % 2 === 0 ? '#F43F5E' : '#FFFFFF');
      }
      mb.addBox(cx, 2.6, cz + 8.4, 3.2, 4.2, 0.4, '#38BDF8', 0.4);
      // Giant Sculpted Double-Scoop Ice Cream Cone Monument on Roof!
      mb.addCylinder(cx, 12.2, cz, 1.6, 0.12, 3.6, 10, '#F59E0B');
      mb.addSphere(cx, 14.6, cz, 1.9, 1.7, 1.9, 7, 10, '#F9A8D4', 0.25);
      mb.addSphere(cx, 16.6, cz, 1.5, 1.4, 1.5, 7, 10, '#67E8F9', 0.35);
      mb.addSphere(cx, 18.0, cz, 0.5, 0.5, 0.5, 6, 8, '#EF4444', 0.6);
      // Wooden Beach Pier extending into the water
      mb.addBox(cx - 16, 0.45, cz + 14, 14, 0.4, 4.4, '#B45309');
      // Colorful beach umbrellas
      for (const [ux, uz, uc] of [[cx + 11, cz + 8, '#38BDF8'], [cx - 10, cz + 12, '#FACC15']]) {
        mb.addCylinder(ux, 1.8, uz, 0.12, 0.14, 3.4, 6, '#F8FAFC');
        mb.addCylinder(ux, 3.6, uz, 0.2, 2.5, 1.0, 10, uc);
      }
    }

    // [E] SOUTHEAST FOREST PARK & PLAYGROUND (84, 74)
    {
      const px = 84, pz = 74;
      // Round Carousel Gazebo Pavilion
      mb.addCylinder(px, 0.5, pz, 7.2, 7.8, 0.9, 14, '#E2E8F0');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        mb.addCylinder(px + Math.cos(a) * 6.0, 3.6, pz + Math.sin(a) * 6.0, 0.28, 0.34, 5.6, 7, '#FFFFFF');
      }
      mb.addCylinder(px, 7.6, pz, 0.5, 8.2, 3.2, 12, '#16A34A');
      mb.addSphere(px, 9.6, pz, 0.8, 0.8, 0.8, 6, 8, '#FACC15', 0.75);
      // Colorful Sculpted Playground Slide
      mb.addBox(px - 11, 2.4, pz + 4, 2.6, 4.6, 2.6, '#3B82F6');
      mb.addCylinder(px - 11, 5.6, pz + 4, 0.2, 2.4, 2.2, 4, '#F59E0B');
      mb.addCapsule(px - 9.8, 4.0, pz + 4, px - 5.2, 0.7, pz + 8.2, 0.85, 0.95, 8, '#FACC15');
      // Swing Set A-Frame
      mb.addCapsule(px + 9, 0.2, pz + 7, px + 9, 4.8, pz + 9, 0.2, 0.2, 6, '#EF4444');
      mb.addCapsule(px + 9, 0.2, pz + 11, px + 9, 4.8, pz + 9, 0.2, 0.2, 6, '#EF4444');
      mb.addCapsule(px + 15, 0.2, pz + 7, px + 15, 4.8, pz + 9, 0.2, 0.2, 6, '#EF4444');
      mb.addCapsule(px + 15, 0.2, pz + 11, px + 15, 4.8, pz + 9, 0.2, 0.2, 6, '#EF4444');
      mb.addCapsule(px + 9, 4.8, pz + 9, px + 15, 4.8, pz + 9, 0.22, 0.22, 6, '#F59E0B');
      // Sparkling Duck Pond
      mb.addCylinder(px + 11, 0.12, pz - 9, 7.2, 7.6, 0.25, 16, '#38BDF8', 0.3);
    }

    // [F] NORTH HILLTOP CLINIC (-48, -108)
    {
      const cx = -48, cz = -108;
      mb.addBox(cx, 0.6, cz, 16.0, 1.0, 12.0, '#CBD5E1');
      mb.addBox(cx, 4.5, cz, 14.0, 7.0, 9.6, '#F8FAFC');
      mb.addBox(cx, 8.2, cz, 14.8, 0.7, 10.4, '#EF4444');
      // Curved glass atrium
      mb.addCylinder(cx, 4.4, cz + 4.8, 4.2, 4.2, 6.8, 12, '#38BDF8', 0.4);
      // Giant Glowing Red Cross Sign on Roof!
      mb.addCylinder(cx, 9.4, cz, 3.6, 3.8, 1.2, 12, '#FFFFFF');
      mb.addBox(cx, 12.2, cz, 1.5, 4.6, 1.2, '#EF4444', 0.72);
      mb.addBox(cx, 12.2, cz, 4.6, 1.5, 1.2, '#EF4444', 0.72);
    }

    // [G] NORTHEAST CRYSTAL CLIFF POTION TOWER (60, -108)
    {
      const tx = 60, tz = -108;
      mb.addCylinder(tx, 0.6, tz, 8.8, 9.6, 1.1, 14, '#4C1D95');
      // Tall wizard spire
      mb.addCylinder(tx, 6.0, tz, 5.4, 6.4, 10.2, 12, '#6D28D9');
      mb.addTorus(tx, 11.2, tz, 5.9, 0.5, 16, 7, '#FBBF24', 0.45);
      // Pointed conical wizard roof
      mb.addCylinder(tx, 15.8, tz, 0.25, 6.6, 9.0, 12, '#1E1B4B');
      mb.addOctahedron(tx, 21.6, tz, 1.2, 2.0, 1.2, '#E879F9', 0.92);
      // Giant Bubbling Cauldron out front
      mb.addSphere(tx, 2.0, tz + 7.2, 2.3, 1.8, 2.3, 7, 10, '#1E293B');
      mb.addCylinder(tx, 3.3, tz + 7.2, 1.8, 1.8, 0.35, 12, '#4ADE80', 0.85);
      mb.addSphere(tx - 0.5, 4.2, tz + 7.2, 0.45, 0.45, 0.45, 5, 6, '#86EFAC', 0.9);
      mb.addSphere(tx + 0.6, 4.7, tz + 7.0, 0.35, 0.35, 0.35, 5, 6, '#E879F9', 0.9);
      // Floating glowing crystals around the tower
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        mb.addOctahedron(tx + Math.cos(a) * 8.6, 5.8 + (i % 2) * 2.2, tz + Math.sin(a) * 8.6, 0.9, 2.0, 0.9, i % 2 === 0 ? '#22D3EE' : '#F472B6', 0.9);
      }
    }

    // [H] FAR NORTH NEON CAVE (0, -124) — Crystal Fusion Cavern + 4 Glowing Pedestals!
    {
      const nx = 0, nz = -124;
      // Glowing runic stone fusion floor
      mb.addCylinder(nx, 0.55, nz, 12.8, 13.8, 0.9, 18, '#1E1B4B');
      mb.addTorus(nx, 1.02, nz, 11.2, 0.32, 24, 6, '#00F5FF', 0.95);
      // Dramatic sculpted rocky crystal mountain arch curving behind & over the cave
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI;
        const ax = nx + Math.cos(a) * 12.2;
        const ay = 1.5 + Math.sin(a) * 13.5;
        mb.addSphere(ax, ay, nz - 4.5, 3.8, 3.6, 5.2, 6, 8, i % 2 === 0 ? '#312E81' : '#1E1B4B');
      }
      // Massive glowing rainbow crystal spires bursting from the cavern rock
      const crystalCols = ['#FF3B8D', '#FFE600', '#00FF88', '#00F5FF', '#B93BFF', '#FF7A1A'];
      for (let i = 0; i < 6; i++) {
        const a = (i / 5) * Math.PI;
        const cx = nx + Math.cos(a) * 13.4;
        const cy = 4.2 + Math.sin(a) * 12.8;
        mb.addOctahedron(cx, cy, nz - 2.2, 1.4, 4.2, 1.4, crystalCols[i], 0.95);
      }
      // 4 Neon Fusion Pedestals inside the cavern + central Mega Pillar
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
        const px = nx + Math.cos(a) * 5.6;
        const pz = nz + Math.sin(a) * 5.6;
        mb.addCylinder(px, 1.4, pz, 1.5, 1.9, 1.4, 10, '#334155');
        mb.addCylinder(px, 2.2, pz, 1.25, 1.25, 0.2, 10, crystalCols[i], 0.92);
      }
      mb.addOctahedron(nx, 5.2, nz, 1.3, 2.8, 1.3, '#00F5FF', 0.98);
    }

    // [I] FASHION & PET ACCESSORY BOUTIQUE (46, -16) — Enterable Style Shop!
    {
      const bx = 46, bz = -16;
      mb.addCylinder(bx, 0.5, bz, 9.8, 10.6, 0.9, 16, '#F5D0FE');
      mb.addCylinder(bx, 4.1, bz, 7.8, 8.2, 6.4, 16, '#FDF2F8');
      mb.addTorus(bx, 7.3, bz, 8.1, 0.44, 18, 7, '#EC4899', 0.45);
      mb.addSphere(bx, 7.4, bz, 8.0, 4.5, 8.0, 7, 12, '#9333EA');
      // Boutique showcase glass window + pink striped canopy
      mb.addBox(bx, 3.0, bz + 8.0, 5.4, 4.8, 1.8, '#38BDF8', 0.42);
      mb.addBox(bx, 5.8, bz + 8.3, 6.4, 0.65, 2.6, '#EC4899');
      mb.addCylinder(bx - 2.9, 3.1, bz + 8.6, 0.24, 0.28, 5.2, 8, '#FBBF24');
      mb.addCylinder(bx + 2.9, 3.1, bz + 8.6, 0.24, 0.28, 5.2, 8, '#FBBF24');
      // Giant Glowing Golden Crown + Ribbon Bow Rooftop Sign!
      mb.addTorus(bx, 13.0, bz, 2.6, 0.42, 16, 6, '#FBBF24', 0.8);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        mb.addCapsule(bx + Math.cos(a) * 2.5, 13.2, bz + Math.sin(a) * 2.5, bx + Math.cos(a) * 2.9, 15.6, bz + Math.sin(a) * 2.9, 0.34, 0.08, 6, '#FDE047', 0.85);
      }
      mb.addSphere(bx, 15.2, bz, 1.1, 1.1, 1.1, 6, 8, '#F472B6', 0.8);
    }

    // 5. Grand Distant Sky Castle crowning the northern horizon behind Neon Cave (0, 22, -162)
    {
      const cx = 0, cy = 14, cz = -162;
      mb.addCylinder(cx, cy - 6, cz, 26, 12, 14, 14, '#475569');
      mb.addCylinder(cx, cy + 1.5, cz, 27, 25, 2.0, 14, '#38BDF8', 0.22);
      mb.addBox(cx, cy + 9, cz, 18, 15, 14, '#CBD5E1');
      mb.addCylinder(cx, cy + 23, cz, 5.2, 5.8, 18, 12, '#E2E8F0');
      mb.addCylinder(cx, cy + 36, cz, 0.2, 6.4, 10, 12, '#4F46E5');
      mb.addOctahedron(cx, cy + 43, cz, 1.6, 2.6, 1.6, '#38BDF8', 0.95);
      for (const [dx, dz] of [[-11, 7], [11, 7], [-11, -7], [11, -7]]) {
        mb.addCylinder(cx + dx, cy + 13, cz + dz, 3.0, 3.4, 22, 10, '#E2E8F0');
        mb.addCylinder(cx + dx, cy + 27, cz + dz, 0.2, 3.9, 7.5, 10, '#7C3AED');
      }
    }

    // 6. Floating Sky Islands scattered high above the huge map!
    const skyIsles = [
      { x: -115, y: 34, z: -90, r: 12 },
      { x: 118, y: 38, z: -85, r: 13 },
      { x: -125, y: 32, z: 32, r: 11 },
      { x: 128, y: 36, z: 42, r: 12 },
      { x: 0, y: 46, z: 125, r: 14 }
    ];
    skyIsles.forEach((isl, idx) => {
      mb.addCylinder(isl.x, isl.y - 3.6, isl.z, isl.r * 0.95, 2.2, 7.5, 10, '#64748B');
      mb.addCylinder(isl.x, isl.y + 0.5, isl.z, isl.r, isl.r * 0.95, 1.4, 10, '#4ADE80');
      addTree(mb, isl.x - 2.5, isl.y + 1.0, isl.z + 1.5, 1.15, idx % 3);
      mb.addOctahedron(isl.x + 2.8, isl.y + 4.4, isl.z - 1.2, 1.1, 2.6, 1.1, idx % 2 === 0 ? '#38BDF8' : '#E879F9', 0.92);
    });

    // 7. Streetlamps along major avenues & 75+ Lush Trees placed safely away from stations & roads
    const lampAngles = [0, 0.78, 1.57, 2.35, 3.14, 3.92, 4.71, 5.5];
    lampAngles.forEach(a => {
      addLamp(mb, Math.cos(a) * 24, 0.2, Math.sin(a) * 24, '#FEF08A');
      addLamp(mb, Math.cos(a) * 62, 0.2, Math.sin(a) * 62, '#7DD3FC');
    });

    const isClearForTree = (tx, tz) => {
      const dist0 = Math.hypot(tx, tz);
      if (dist0 < 30 || dist0 > 152) return false;
      for (const st of STATIONS) {
        if (Math.hypot(tx - st.x, tz - st.z) < 22) return false;
      }
      // Avoid river band around z ~ 14..44
      if (tz > 10 && tz < 46 && Math.abs(tx) < 130) return false;
      if (Math.abs(tx) < 12 && tz < 0) return false;
      return true;
    };

    let seed = 7919;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    let placedTrees = 0;
    for (let attempt = 0; attempt < 260 && placedTrees < 78; attempt++) {
      const ang = rand() * Math.PI * 2;
      const rad = 34 + rand() * 116;
      const tx = Math.cos(ang) * rad;
      const tz = Math.sin(ang) * rad;
      if (!isClearForTree(tx, tz)) continue;
      const sc = 0.95 + rand() * 0.75;
      const variant = (tz > 30 && tx > 20) ? 0 : Math.floor(rand() * 3);
      addTree(mb, tx, 0.15, tz, sc, variant);
      placedTrees++;
    }

    // 8. Fluffy Multi-Sphere Sky Clouds drifting overhead
    const clouds = [
      [-90, 62, -65], [85, 68, -75], [-105, 58, 70], [100, 64, 80],
      [0, 74, -40], [-40, 70, 110], [55, 66, 10], [-55, 66, -15]
    ];
    clouds.forEach(([cx, cy, cz]) => {
      mb.addSphere(cx, cy, cz, 8.5, 3.6, 5.2, 5, 7, '#FFFFFF', 0.26);
      mb.addSphere(cx + 6.5, cy - 0.6, cz + 1.5, 5.8, 2.8, 4.2, 5, 7, '#F1F5F9', 0.22);
      mb.addSphere(cx - 6.2, cy - 0.8, cz - 1.0, 5.4, 2.6, 3.8, 5, 7, '#F8FAFC', 0.22);
    });

    const staticMesh = mb.build(renderer);

    // 9. Sky Flight Rings high above the huge map
    const skyRings = [
      { id: 0, x: 0, y: 26, z: -48, rotY: 0, cooldown: 0 },
      { id: 1, x: 56, y: 30, z: -30, rotY: 0.7, cooldown: 0 },
      { id: 2, x: -62, y: 29, z: -26, rotY: -0.7, cooldown: 0 },
      { id: 3, x: 54, y: 28, z: 54, rotY: 2.3, cooldown: 0 },
      { id: 4, x: -54, y: 28, z: 54, rotY: -2.3, cooldown: 0 },
      { id: 5, x: 0, y: 36, z: -102, rotY: 0, cooldown: 0 }
    ];

    return { staticMesh, stations: STATIONS, skyRings, worldRadius: WORLD_RADIUS };
  }

  /* ============================================================================
   * CUSTOMIZABLE 3D HERO BUILDER (Skin, Hair, Outfit & 3D Hats/Wings!)
   * ============================================================================ */
  function buildHeroRig(renderer, heroStyle) {
    const st = heroStyle || { skin: '#FDE1C3', hair: '#171429', outfit: '#38BDF8', hat: 'none' };
    const skin = st.skin || '#FDE1C3';
    const hair = st.hair || '#171429';
    const outfit = st.outfit || '#38BDF8';
    const hat = st.hat || 'none';

    const heroMb = new MeshBuilder();
    // Hoodie torso + styled front accent
    heroMb.addSphere(0, 1.48, 0, 0.44, 0.56, 0.34, 7, 10, '#1E293B');
    heroMb.addBox(0, 1.46, 0.22, 0.48, 0.56, 0.16, outfit, 0.22);
    // Cute adventure backpack
    heroMb.addSphere(0, 1.48, -0.34, 0.32, 0.38, 0.22, 6, 8, '#7C3AED');
    heroMb.addBox(0, 1.58, -0.48, 0.36, 0.14, 0.1, '#FBBF24', 0.3);
    // Neck + Rounded Head
    heroMb.addCylinder(0, 2.02, 0, 0.14, 0.16, 0.22, 7, skin);
    heroMb.addSphere(0, 2.38, 0, 0.42, 0.42, 0.40, 8, 12, skin);
    // Stylized Hair Crown + Spikes
    heroMb.addSphere(0, 2.52, -0.06, 0.45, 0.36, 0.44, 7, 10, hair);
    heroMb.addCapsule(-0.18, 2.68, 0.18, -0.26, 2.86, 0.38, 0.14, 0.03, 6, hair);
    heroMb.addCapsule(0.04, 2.74, 0.20, 0.08, 2.94, 0.40, 0.15, 0.03, 6, hair);
    heroMb.addCapsule(0.24, 2.66, 0.16, 0.32, 2.84, 0.34, 0.13, 0.03, 6, hair);
    // Expressive eyes
    heroMb.addSphere(-0.15, 2.38, 0.35, 0.085, 0.095, 0.05, 5, 7, '#FFFFFF', 0.2);
    heroMb.addSphere(0.15, 2.38, 0.35, 0.085, 0.095, 0.05, 5, 7, '#FFFFFF', 0.2);
    heroMb.addSphere(-0.15, 2.38, 0.39, 0.05, 0.06, 0.03, 5, 6, '#1E1B4B');
    heroMb.addSphere(0.15, 2.38, 0.39, 0.05, 0.06, 0.03, 5, 6, '#1E1B4B');
    // Cute blush cheeks
    heroMb.addSphere(-0.26, 2.26, 0.31, 0.07, 0.045, 0.04, 4, 6, '#FCA5A5');
    heroMb.addSphere(0.26, 2.26, 0.31, 0.07, 0.045, 0.04, 4, 6, '#FCA5A5');

    // Equippable 3D Hero Hat / Wings!
    if (hat === 'cap') {
      heroMb.addSphere(0, 2.68, -0.02, 0.46, 0.26, 0.46, 7, 10, '#2563EB');
      heroMb.addBox(0, 2.58, 0.44, 0.56, 0.08, 0.36, '#38BDF8', 0.2);
    } else if (hat === 'glasses') {
      heroMb.addBox(-0.18, 2.40, 0.44, 0.26, 0.15, 0.08, '#22D3EE', 0.9);
      heroMb.addBox(0.18, 2.40, 0.44, 0.26, 0.15, 0.08, '#22D3EE', 0.9);
      heroMb.addBox(0, 2.42, 0.44, 0.14, 0.05, 0.06, '#E0F2FE', 0.7);
    } else if (hat === 'wizard') {
      heroMb.addCylinder(0, 2.74, 0, 0.72, 0.76, 0.10, 12, '#6D28D9');
      heroMb.addCylinder(0, 3.24, -0.04, 0.06, 0.44, 0.95, 10, '#7C3AED');
      heroMb.addTorus(0, 2.84, 0, 0.44, 0.06, 12, 6, '#FBBF24', 0.85);
    } else if (hat === 'crown') {
      heroMb.addTorus(0, 2.80, 0, 0.36, 0.08, 12, 6, '#FBBF24', 0.82);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        heroMb.addCapsule(Math.cos(a) * 0.34, 2.82, Math.sin(a) * 0.34, Math.cos(a) * 0.38, 3.12, Math.sin(a) * 0.38, 0.07, 0.02, 5, '#FDE047', 0.9);
      }
      heroMb.addOctahedron(0, 3.04, 0.36, 0.08, 0.11, 0.08, '#EF4444', 0.9);
    } else if (hat === 'wings') {
      heroMb.addDoubleQuad([-0.15, 1.72, -0.45], [-1.35, 2.35, -0.85], [-1.10, 1.25, -0.95], [-0.15, 1.25, -0.45], '#F0ABFC', 0.78);
      heroMb.addDoubleQuad([0.15, 1.72, -0.45], [1.35, 2.35, -0.85], [1.10, 1.25, -0.95], [0.15, 1.25, -0.45], '#F0ABFC', 0.78);
    }

    const heroMesh = heroMb.build(renderer);

    const legLMb = new MeshBuilder();
    legLMb.addCapsule(-0.18, 0.96, 0, -0.18, 0.22, 0, 0.14, 0.12, 7, '#1D4ED8');
    legLMb.addSphere(-0.18, 0.14, 0.08, 0.15, 0.12, 0.22, 6, 8, '#F8FAFC');
    legLMb.addCapsule(0.50, 1.72, 0, 0.56, 1.12, 0.04, 0.12, 0.10, 7, outfit);
    legLMb.addSphere(0.56, 1.06, 0.05, 0.11, 0.11, 0.11, 5, 7, skin);
    const heroLimbsA = legLMb.build(renderer);

    const legRMb = new MeshBuilder();
    legRMb.addCapsule(0.18, 0.96, 0, 0.18, 0.22, 0, 0.14, 0.12, 7, '#1D4ED8');
    legRMb.addSphere(0.18, 0.14, 0.08, 0.15, 0.12, 0.22, 6, 8, '#F8FAFC');
    legRMb.addCapsule(-0.50, 1.72, 0, -0.56, 1.12, 0.04, 0.12, 0.10, 7, outfit);
    legRMb.addSphere(-0.56, 1.06, 0.05, 0.11, 0.11, 0.11, 5, 7, skin);
    const heroLimbsB = legRMb.build(renderer);

    return { heroMesh, heroLimbsA, heroLimbsB };
  }

  /* ============================================================================
   * LIVE 3D PET ACCESSORIES (Bow, Glasses, Tophat, Halo, Crown, Cape)
   * ============================================================================ */
  function buildPetAccessoryMeshes(renderer) {
    const out = {};
    // 1. Red Ribbon Bow
    {
      const mb = new MeshBuilder();
      mb.addSphere(0, 0.12, 0, 0.15, 0.14, 0.14, 6, 8, '#F43F5E', 0.35);
      mb.addSphere(-0.28, 0.16, 0, 0.24, 0.18, 0.10, 6, 8, '#FB7185', 0.35);
      mb.addSphere(0.28, 0.16, 0, 0.24, 0.18, 0.10, 6, 8, '#FB7185', 0.35);
      out.bow = mb.build(renderer);
    }
    // 2. Cool Pet Sunglasses
    {
      const mb = new MeshBuilder();
      mb.addBox(-0.26, -0.36, 0.56, 0.32, 0.18, 0.09, '#0F172A', 0.2);
      mb.addBox(0.26, -0.36, 0.56, 0.32, 0.18, 0.09, '#0F172A', 0.2);
      mb.addBox(-0.26, -0.36, 0.61, 0.26, 0.12, 0.03, '#38BDF8', 0.85);
      mb.addBox(0.26, -0.36, 0.61, 0.26, 0.12, 0.03, '#38BDF8', 0.85);
      mb.addBox(0, -0.34, 0.56, 0.18, 0.06, 0.07, '#FDE047', 0.6);
      out.glasses = mb.build(renderer);
    }
    // 3. Gentleman Top Hat
    {
      const mb = new MeshBuilder();
      mb.addCylinder(0, 0.06, 0, 0.56, 0.58, 0.09, 12, '#1E293B');
      mb.addCylinder(0, 0.42, 0, 0.38, 0.34, 0.68, 12, '#0F172A');
      mb.addTorus(0, 0.18, 0, 0.36, 0.06, 12, 6, '#EC4899', 0.65);
      out.tophat = mb.build(renderer);
    }
    // 4. Floating Golden Halo
    {
      const mb = new MeshBuilder();
      mb.addTorus(0, 0.48, 0, 0.46, 0.08, 16, 6, '#FDE047', 0.96);
      out.halo = mb.build(renderer);
    }
    // 5. Royal Pet Crown
    {
      const mb = new MeshBuilder();
      mb.addTorus(0, 0.14, 0, 0.36, 0.08, 12, 6, '#FBBF24', 0.82);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        mb.addCapsule(Math.cos(a) * 0.34, 0.16, Math.sin(a) * 0.34, Math.cos(a) * 0.40, 0.46, Math.sin(a) * 0.40, 0.08, 0.02, 5, '#FDE047', 0.9);
      }
      mb.addOctahedron(0, 0.36, 0.36, 0.09, 0.12, 0.09, '#E879F9', 0.92);
      out.crown = mb.build(renderer);
    }
    // 6. Starry Hero Cape
    {
      const mb = new MeshBuilder();
      mb.addDoubleQuad([-0.46, -0.58, -0.35], [0.46, -0.58, -0.35], [0.64, -1.05, -1.55], [-0.64, -1.05, -1.55], '#9333EA', 0.48);
      mb.addOctahedron(0, -0.78, -0.95, 0.18, 0.08, 0.24, '#FDE047', 0.95);
      out.wings_cape = mb.build(renderer);
    }
    return out;
  }

  function buildPropMeshes(renderer, heroStyle) {
    const heroRig = buildHeroRig(renderer, heroStyle);
    const petAccessories = buildPetAccessoryMeshes(renderer);

    const ringMb = new MeshBuilder();
    ringMb.addTorus(0, 0, 0, 4.4, 0.42, 20, 8, '#FBBF24', 0.85);
    ringMb.addTorus(0, 0, 0, 3.6, 0.18, 20, 6, '#38BDF8', 0.95);
    const skyRingMesh = ringMb.build(renderer);

    const beaconMb = new MeshBuilder();
    beaconMb.addTorus(0, 0.35, 0, 7.6, 0.34, 24, 6, '#FDE047', 0.95);
    beaconMb.addCylinder(0, 26, 0, 0.35, 1.35, 52, 8, '#FDE047', 0.88);
    beaconMb.addOctahedron(0, 19, 0, 1.9, 3.0, 1.9, '#F59E0B', 0.96);
    const taskBeaconMesh = beaconMb.build(renderer);

    const wpMb = new MeshBuilder();
    wpMb.addTorus(0, 0.35, 0, 7.2, 0.3, 24, 6, '#22D3EE', 0.95);
    wpMb.addCylinder(0, 22, 0, 0.28, 1.1, 44, 8, '#22D3EE', 0.85);
    wpMb.addOctahedron(0, 17, 0, 1.6, 2.6, 1.6, '#38BDF8', 0.96);
    const waypointBeaconMesh = wpMb.build(renderer);

    const arrowMb = new MeshBuilder();
    arrowMb.addCapsule(0, 0, -0.7, 0, 0, 0.4, 0.14, 0.14, 6, '#FDE047', 0.92);
    arrowMb.addTri([0, 0.1, 1.1], [-0.48, 0.1, 0.25], [0.48, 0.1, 0.25], '#FDE047', 0.98);
    arrowMb.addTri([0, -0.1, 1.1], [0.48, -0.1, 0.25], [-0.48, -0.1, 0.25], '#F59E0B', 0.92);
    const navArrowMesh = arrowMb.build(renderer);

    const shadMb = new MeshBuilder();
    shadMb.addCylinder(0, 0.04, 0, 1.5, 1.5, 0.04, 14, '#0F172A');
    const shadowMesh = shadMb.build(renderer);

    return {
      heroMesh: heroRig.heroMesh,
      heroLimbsA: heroRig.heroLimbsA,
      heroLimbsB: heroRig.heroLimbsB,
      petAccessories,
      skyRingMesh, taskBeaconMesh, waypointBeaconMesh, navArrowMesh, shadowMesh
    };
  }

  /* ============================================================================
   * 1000x BETTER SCULPTED 3D PET MODELS (11 Species + Neon/Mega Neon Vertex Zones)
   * ============================================================================ */
  function addCuteEyes(mb, xOff, y, z, irisCol, isGlowing, isNeonEye) {
    // White sclera
    mb.addSphere(-xOff, y, z, 0.15, 0.17, 0.10, 6, 8, '#FFFFFF', 0.25);
    mb.addSphere(xOff, y, z, 0.15, 0.17, 0.10, 6, 8, '#FFFFFF', 0.25);
    // Colored iris / pupil
    mb.addSphere(-xOff, y, z + 0.075, 0.105, 0.125, 0.06, 5, 7, irisCol, isGlowing ? 0.9 : 0.1, isNeonEye ? 1 : 0);
    mb.addSphere(xOff, y, z + 0.075, 0.105, 0.125, 0.06, 5, 7, irisCol, isGlowing ? 0.9 : 0.1, isNeonEye ? 1 : 0);
    // Sparkling eye shine dot
    mb.addSphere(-xOff + 0.04, y + 0.05, z + 0.12, 0.038, 0.038, 0.03, 4, 5, '#FFFFFF', 0.95);
    mb.addSphere(xOff + 0.04, y + 0.05, z + 0.12, 0.038, 0.038, 0.03, 4, 5, '#FFFFFF', 0.95);
  }

  function addQuadrupedLegs(legsA, legsB, xOff, zFront, zBack, legTopY, col, pawCol) {
    // Pair A: Front-Left & Back-Right (trot gait!)
    legsA.addCapsule(-xOff, legTopY, zFront, -xOff, 0.20, zFront + 0.05, 0.20, 0.16, 7, col);
    legsA.addSphere(-xOff, 0.15, zFront + 0.10, 0.20, 0.13, 0.24, 6, 8, pawCol, 0.12, 1); // NEON PAW!
    legsA.addCapsule(xOff, legTopY, zBack, xOff, 0.20, zBack - 0.05, 0.22, 0.16, 7, col);
    legsA.addSphere(xOff, 0.15, zBack + 0.04, 0.20, 0.13, 0.24, 6, 8, pawCol, 0.12, 1);

    // Pair B: Front-Right & Back-Left
    legsB.addCapsule(xOff, legTopY, zFront, xOff, 0.20, zFront + 0.05, 0.20, 0.16, 7, col);
    legsB.addSphere(xOff, 0.15, zFront + 0.10, 0.20, 0.13, 0.24, 6, 8, pawCol, 0.12, 1);
    legsB.addCapsule(-xOff, legTopY, zBack, -xOff, 0.20, zBack - 0.05, 0.22, 0.16, 7, col);
    legsB.addSphere(-xOff, 0.15, zBack + 0.04, 0.20, 0.13, 0.24, 6, 8, pawCol, 0.12, 1);
  }

  function buildPetRig(renderer, pet) {
    const body = new MeshBuilder();
    const legsA = new MeshBuilder();
    const legsB = new MeshBuilder();
    const wingL = new MeshBuilder();
    const wingR = new MeshBuilder();
    const tail = new MeshBuilder();

    const p = pet.primary;
    const s = pet.secondary;
    const g = pet.glow;
    const w = pet.wing;
    const t = pet.bodyType;

    let hasNaturalWings = false;

    if (t === 'dragon') {
      hasNaturalWings = true;
      // Sculpted organic dragon torso, chest & armored belly (belly & spikes glow Neon!)
      body.addSphere(0, 1.25, 0.0, 0.78, 0.68, 1.38, 8, 12, p);
      body.addSphere(0, 1.05, 0.15, 0.56, 0.44, 1.15, 7, 10, s, 0.2, 1);
      // Curved muscular neck
      body.addCapsule(0, 1.55, 0.95, 0, 2.25, 1.55, 0.42, 0.34, 8, p);
      // Sculpted dragon head + jaw + snout
      body.addSphere(0, 2.38, 1.72, 0.54, 0.46, 0.62, 8, 12, p);
      body.addSphere(0, 2.24, 2.22, 0.38, 0.26, 0.44, 7, 10, p);
      body.addSphere(0, 2.12, 2.18, 0.30, 0.14, 0.38, 6, 8, s, 0.2, 1);
      // Glowing dragon eyes
      addCuteEyes(body, 0.32, 2.46, 2.16, g, true, true);
      // Swept sculpted horns (NEON!)
      body.addCapsule(-0.30, 2.68, 1.58, -0.58, 3.22, 1.06, 0.13, 0.03, 7, g, 0.55, 1);
      body.addCapsule(0.30, 2.68, 1.58, 0.58, 3.22, 1.06, 0.13, 0.03, 7, g, 0.55, 1);
      // Dorsal glowing spine crystals along back (NEON!)
      for (let i = 0; i < 4; i++) {
        body.addOctahedron(0, 1.95 - i * 0.06, 0.7 - i * 0.55, 0.14, 0.34, 0.20, g, 0.65, 1);
      }
      // Crown for Mythic/Secret dragons
      if (pet.rarity === 'mythic' || pet.rarity === 'secret') {
        body.addTorus(0, 2.82, 1.66, 0.32, 0.07, 12, 6, '#FBBF24', 0.75);
        body.addOctahedron(0, 3.06, 1.85, 0.11, 0.24, 0.11, '#FDE047', 0.9);
      }
      addQuadrupedLegs(legsA, legsB, 0.58, 0.78, -0.82, 0.95, p, g);

      // Sweeping Articulated Dragon Wings with Glowing Membranes (NEON!)
      wingL.addCapsule(0, 0, 0, -2.0, 0.9, -0.25, 0.12, 0.07, 6, p);
      wingL.addCapsule(-2.0, 0.9, -0.25, -3.9, 0.2, -0.6, 0.07, 0.03, 6, p);
      wingL.addDoubleQuad([0, 0, 0.2], [-2.0, 0.9, -0.2], [-1.9, -0.1, -1.5], [0, -0.2, -0.9], w, 0.45, 1);
      wingL.addDoubleQuad([-2.0, 0.9, -0.2], [-3.9, 0.2, -0.6], [-2.9, -0.4, -1.7], [-1.9, -0.1, -1.5], g, 0.55, 1);

      wingR.addCapsule(0, 0, 0, 2.0, 0.9, -0.25, 0.12, 0.07, 6, p);
      wingR.addCapsule(2.0, 0.9, -0.25, 3.9, 0.2, -0.6, 0.07, 0.03, 6, p);
      wingR.addDoubleQuad([0, 0, 0.2], [2.0, 0.9, -0.2], [1.9, -0.1, -1.5], [0, -0.2, -0.9], w, 0.45, 1);
      wingR.addDoubleQuad([2.0, 0.9, -0.2], [3.9, 0.2, -0.6], [2.9, -0.4, -1.7], [1.9, -0.1, -1.5], g, 0.55, 1);

      // Articulated Dragon Tail + Glowing Spade Tip (NEON!)
      tail.addCapsule(0, 0, 0, 0, -0.15, -1.2, 0.30, 0.20, 7, p);
      tail.addCapsule(0, -0.15, -1.2, 0, 0.05, -2.3, 0.20, 0.09, 7, p);
      tail.addOctahedron(0, 0.12, -2.55, 0.34, 0.16, 0.42, g, 0.72, 1);
    } else if (t === 'bird') {
      hasNaturalWings = true;
      // Plump sculpted owl/penguin/phoenix body
      body.addSphere(0, 1.38, 0, 0.78, 0.92, 0.72, 8, 12, p);
      body.addSphere(0, 1.32, 0.24, 0.58, 0.68, 0.54, 7, 10, s, 0.1, 1); // Neon belly!
      body.addSphere(0, 2.34, 0.08, 0.62, 0.56, 0.58, 8, 12, p);
      addCuteEyes(body, 0.26, 2.40, 0.56, '#1E1B4B', false, false);
      // Sculpted beak
      body.addCapsule(0, 2.24, 0.60, 0, 2.12, 0.92, 0.15, 0.03, 7, '#F59E0B', 0.2, 1);
      // Crown / Phoenix crest feathers (NEON!)
      body.addCapsule(0, 2.80, 0.06, 0, 3.22, -0.18, 0.14, 0.04, 6, g, 0.45, 1);
      body.addCapsule(-0.18, 2.76, 0.02, -0.32, 3.12, -0.14, 0.11, 0.03, 6, w, 0.4, 1);
      body.addCapsule(0.18, 2.76, 0.02, 0.32, 3.12, -0.14, 0.11, 0.03, 6, w, 0.4, 1);
      // Bird feet
      legsA.addCapsule(-0.26, 0.64, 0.0, -0.26, 0.16, 0.06, 0.10, 0.09, 6, '#F59E0B');
      legsA.addSphere(-0.26, 0.10, 0.18, 0.18, 0.08, 0.24, 5, 7, '#F59E0B', 0.15, 1);
      legsB.addCapsule(0.26, 0.64, 0.0, 0.26, 0.16, 0.06, 0.10, 0.09, 6, '#F59E0B');
      legsB.addSphere(0.26, 0.10, 0.18, 0.18, 0.08, 0.24, 5, 7, '#F59E0B', 0.15, 1);
      // Sculpted feathered wings (NEON tips!)
      wingL.addSphere(-0.78, 0, -0.05, 0.85, 0.16, 0.52, 6, 8, p);
      wingL.addSphere(-1.45, 0.02, -0.12, 0.58, 0.12, 0.38, 6, 8, w, 0.35, 1);
      wingR.addSphere(0.78, 0, -0.05, 0.85, 0.16, 0.52, 6, 8, p);
      wingR.addSphere(1.45, 0.02, -0.12, 0.58, 0.12, 0.38, 6, 8, w, 0.35, 1);
      // Tail feathers (NEON!)
      tail.addSphere(0, 0.05, -0.58, 0.44, 0.14, 0.65, 6, 8, w, 0.35, 1);
    } else if (t === 'shark' || t === 'turtle' || t === 'axolotl') {
      // Aquatic smooth torpedo / shelled / adorable axolotl body!
      body.addSphere(0, 1.12, 0.0, 0.84, 0.66, 1.24, 8, 12, p);
      body.addSphere(0, 0.90, 0.08, 0.68, 0.44, 1.05, 7, 10, s, 0.12, 1); // Neon belly!
      body.addSphere(0, 1.46, 0.98, 0.66, 0.56, 0.68, 8, 12, p);
      addCuteEyes(body, 0.34, 1.54, 1.54, '#0F172A', false, false);
      if (t === 'shark') {
        // Iconic Dorsal Fin + Cheek Fins (NEON!)
        body.addCapsule(0, 1.72, -0.05, 0, 2.55, -0.45, 0.26, 0.05, 6, s, 0.25, 1);
        wingL.addCapsule(0, 0, 0, -1.15, -0.22, -0.25, 0.22, 0.06, 6, s, 0.2, 1);
        wingR.addCapsule(0, 0, 0, 1.15, -0.22, -0.25, 0.22, 0.06, 6, s, 0.2, 1);
      } else if (t === 'turtle') {
        // Sculpted domed turtle shell with rim (NEON!)
        body.addSphere(0, 1.48, -0.05, 0.98, 0.64, 1.18, 8, 12, '#065F46');
        body.addTorus(0, 1.22, -0.05, 0.95, 0.16, 16, 6, s, 0.3, 1);
      } else if (t === 'axolotl') {
        // Iconic Frilly Axolotl Gills (6 sculpted glowing fronds — NEON!)
        for (const side of [-1, 1]) {
          body.addCapsule(side * 0.56, 1.68, 0.95, side * 1.18, 2.02, 0.88, 0.11, 0.06, 6, s, 0.45, 1);
          body.addCapsule(side * 0.60, 1.48, 0.95, side * 1.26, 1.54, 0.90, 0.11, 0.06, 6, s, 0.45, 1);
          body.addCapsule(side * 0.56, 1.28, 0.95, side * 1.16, 1.10, 0.92, 0.11, 0.06, 6, s, 0.45, 1);
        }
      }
      addQuadrupedLegs(legsA, legsB, 0.62, 0.62, -0.68, 0.82, p, s);
      // Swimming tail fin (NEON!)
      tail.addCapsule(0, 0, 0, 0, 0.04, -1.15, 0.34, 0.12, 7, p);
      tail.addSphere(0, 0.08, -1.45, 0.14, 0.48, 0.46, 6, 8, s, 0.35, 1);
    } else if (t === 'slime') {
      // Smooth translucent-looking bouncy slime dome with glowing core (NEON!)
      body.addSphere(0, 0.95, 0, 1.08, 0.92, 1.08, 10, 14, p);
      body.addSphere(0, 1.05, 0, 0.62, 0.54, 0.62, 7, 10, s, 0.55, 1);
      body.addSphere(0, 1.85, 0, 0.24, 0.20, 0.24, 6, 8, g, 0.6, 1);
      addCuteEyes(body, 0.36, 1.14, 0.98, '#052E16', false, false);
    } else if (t === 'golem') {
      // Chunky sculpted obsidian & magma golem with glowing lava runes (NEON!)
      body.addSphere(0, 1.56, 0, 0.96, 0.86, 0.78, 7, 10, p);
      body.addOctahedron(0, 1.62, 0.74, 0.36, 0.42, 0.18, g, 0.85, 1);
      body.addSphere(0, 2.52, 0.12, 0.56, 0.52, 0.54, 7, 10, p);
      addCuteEyes(body, 0.24, 2.56, 0.58, g, true, true);
      // Massive rocky arms & legs with glowing joints (NEON!)
      legsA.addCapsule(-0.98, 1.95, 0.1, -1.12, 0.72, 0.25, 0.34, 0.30, 7, p);
      legsA.addSphere(-1.12, 0.68, 0.25, 0.34, 0.30, 0.34, 6, 8, g, 0.7, 1);
      legsA.addCapsule(0.44, 0.95, 0, 0.46, 0.20, 0, 0.28, 0.26, 7, p);
      legsB.addCapsule(0.98, 1.95, 0.1, 1.12, 0.72, 0.25, 0.34, 0.30, 7, p);
      legsB.addSphere(1.12, 0.68, 0.25, 0.34, 0.30, 0.34, 6, 8, g, 0.7, 1);
      legsB.addCapsule(-0.44, 0.95, 0, -0.46, 0.20, 0, 0.28, 0.26, 7, p);
    } else if (t === 'mushroom') {
      // ORIGINAL CREATURE 1: Walking Spotted Mushroom Spirit!
      body.addCylinder(0, 0.98, 0, 0.56, 0.68, 1.16, 10, s);
      body.addSphere(0, 1.78, 0, 1.24, 0.72, 1.24, 8, 12, p);
      // Glowing Neon Spots on Cap!
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        body.addSphere(Math.cos(a) * 0.88, 1.98, Math.sin(a) * 0.88, 0.22, 0.16, 0.22, 5, 6, g, 0.55, 1);
      }
      body.addSphere(0, 2.48, 0, 0.24, 0.14, 0.24, 5, 6, g, 0.65, 1);
      addCuteEyes(body, 0.26, 1.06, 0.62, '#1E1B4B', false, false);
      legsA.addSphere(-0.28, 0.22, 0.08, 0.22, 0.18, 0.28, 6, 8, p, 0.1, 1);
      legsB.addSphere(0.28, 0.22, 0.08, 0.22, 0.18, 0.28, 6, 8, p, 0.1, 1);
    } else if (t === 'butterfly') {
      // ORIGINAL CREATURE 2: Giant Glowing Fairy / Cosmic Moth!
      hasNaturalWings = true;
      body.addSphere(0, 1.48, 0, 0.42, 0.44, 1.02, 7, 10, '#1E1B4B');
      body.addSphere(0, 1.72, 0.96, 0.46, 0.44, 0.46, 7, 10, p);
      addCuteEyes(body, 0.22, 1.76, 1.36, g, true, true);
      body.addCapsule(-0.18, 2.12, 1.06, -0.48, 2.75, 1.32, 0.06, 0.03, 6, s, 0.6, 1);
      body.addCapsule(0.18, 2.12, 1.06, 0.48, 2.75, 1.32, 0.06, 0.03, 6, s, 0.6, 1);
      // 4 Big Sculpted Butterfly Wings (NEON!)
      wingL.addSphere(-1.15, 0.35, 0.22, 1.15, 0.12, 0.82, 6, 8, p, 0.35, 1);
      wingL.addSphere(-0.92, -0.10, -0.58, 0.85, 0.10, 0.65, 6, 8, s, 0.55, 1);
      wingR.addSphere(1.15, 0.35, 0.22, 1.15, 0.12, 0.82, 6, 8, p, 0.35, 1);
      wingR.addSphere(0.92, -0.10, -0.58, 0.85, 0.10, 0.65, 6, 8, s, 0.55, 1);
    } else if (t === 'stag') {
      // ORIGINAL CREATURE 3: Mystical Antlered Forest / Astral Stag!
      body.addSphere(0, 1.36, 0, 0.64, 0.56, 1.18, 8, 12, p);
      body.addCapsule(0, 1.56, 0.72, 0, 2.26, 1.04, 0.32, 0.26, 8, p);
      body.addSphere(0, 2.40, 1.10, 0.48, 0.44, 0.54, 8, 10, p);
      body.addSphere(0, 2.28, 1.56, 0.24, 0.18, 0.28, 6, 8, s);
      addCuteEyes(body, 0.26, 2.44, 1.52, g, true, true);
      // Branching Glowing Antlers (NEON!)
      for (const side of [-1, 1]) {
        body.addCapsule(side * 0.22, 2.76, 1.05, side * 0.68, 3.55, 0.95, 0.09, 0.04, 6, g, 0.65, 1);
        body.addCapsule(side * 0.46, 3.16, 1.00, side * 0.94, 3.38, 1.15, 0.06, 0.03, 5, g, 0.65, 1);
        body.addCapsule(side * 0.54, 3.30, 0.98, side * 0.36, 3.74, 1.10, 0.06, 0.03, 5, g, 0.65, 1);
      }
      addQuadrupedLegs(legsA, legsB, 0.42, 0.72, -0.74, 1.08, p, g);
      tail.addSphere(0, 0.18, -0.22, 0.24, 0.24, 0.28, 6, 8, s, 0.35, 1);
    } else if (t === 'crab') {
      // ORIGINAL CREATURE 4: Armored Bubble Crab / Lava Scarab!
      body.addSphere(0, 0.88, 0, 1.12, 0.62, 0.92, 8, 12, p);
      body.addSphere(0, 1.18, 0, 0.82, 0.38, 0.68, 7, 10, s, 0.3, 1);
      // Cute Stalk Eyes
      body.addCapsule(-0.36, 1.36, 0.58, -0.44, 1.76, 0.72, 0.08, 0.08, 6, p);
      body.addCapsule(0.36, 1.36, 0.58, 0.44, 1.76, 0.72, 0.08, 0.08, 6, p);
      addCuteEyes(body, 0.44, 1.80, 0.76, '#0F172A', false, false);
      // Giant Sculpted Pincer Claws (NEON!)
      body.addCapsule(-0.88, 0.96, 0.44, -1.36, 1.18, 1.02, 0.20, 0.30, 7, s, 0.35, 1);
      body.addCapsule(0.88, 0.96, 0.44, 1.36, 1.18, 1.02, 0.20, 0.30, 7, s, 0.35, 1);
      // 6 Scuttling Crab Legs
      for (const lz of [-0.45, 0.0, 0.45]) {
        legsA.addCapsule(-0.96, 0.76, lz, -1.48, 0.16, lz, 0.12, 0.08, 6, p);
        legsB.addCapsule(0.96, 0.76, lz, 1.48, 0.16, lz, 0.12, 0.08, 6, p);
      }
    } else if (t === 'jellyfish') {
      // ORIGINAL CREATURE 5: Floating Luminous Bell Jellyfish!
      body.addSphere(0, 1.98, 0, 1.02, 0.78, 1.02, 9, 12, p, 0.35);
      body.addTorus(0, 1.56, 0, 0.96, 0.14, 16, 6, s, 0.55, 1);
      addCuteEyes(body, 0.34, 2.02, 0.92, '#0F172A', false, false);
      // 6 Glowing Flowing Tentacles (NEON!)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const targetLeg = i % 2 === 0 ? legsA : legsB;
        targetLeg.addCapsule(Math.cos(a) * 0.62, 1.52, Math.sin(a) * 0.62, Math.cos(a) * 0.72, 0.32, Math.sin(a) * 0.72, 0.11, 0.05, 6, s, 0.65, 1);
      }
    } else if (t === 'narwhal') {
      // ORIGINAL CREATURE 6: Plump Sea Narwhal with Glowing Spiral Tusk!
      body.addSphere(0, 1.24, 0, 0.86, 0.74, 1.34, 9, 12, p);
      body.addSphere(0, 0.94, 0.08, 0.70, 0.46, 1.12, 7, 10, s);
      // Iconic Glowing Golden Narwhal Tusk (NEON!)
      body.addCapsule(0, 1.46, 1.22, 0, 1.72, 2.52, 0.14, 0.02, 8, g, 0.72, 1);
      addCuteEyes(body, 0.52, 1.32, 0.96, '#0F172A', false, false);
      legsA.addSphere(-0.92, 0.92, 0.25, 0.42, 0.14, 0.32, 6, 8, s, 0.2, 1);
      legsB.addSphere(0.92, 0.92, 0.25, 0.42, 0.14, 0.32, 6, 8, s, 0.2, 1);
      tail.addSphere(0, 0.04, -0.48, 0.78, 0.14, 0.46, 6, 8, s, 0.35, 1);
    } else if (t === 'spider') {
      // ORIGINAL CREATURE 7: Fluffy Glowing Ember Spider!
      body.addSphere(0, 1.12, -0.12, 0.92, 0.78, 0.98, 8, 12, p);
      body.addSphere(0, 1.24, 0.72, 0.56, 0.48, 0.52, 7, 10, p);
      addCuteEyes(body, 0.24, 1.32, 1.18, g, true, true);
      body.addSphere(0, 1.56, 1.16, 0.12, 0.12, 0.08, 5, 6, g, 0.9, 1);
      for (const lz of [-0.45, 0.05, 0.50]) {
        legsA.addCapsule(-0.78, 1.16, lz, -1.52, 0.22, lz + 0.12, 0.12, 0.08, 6, s, 0.45, 1);
        legsB.addCapsule(0.78, 1.16, lz, 1.52, 0.22, lz + 0.12, 0.12, 0.08, 6, s, 0.45, 1);
      }
    } else if (t === 'starfish') {
      // ORIGINAL CREATURE 8: Floating 5-Point Glowing Cosmic Star Creature!
      body.addSphere(0, 1.52, 0, 0.74, 0.74, 0.44, 8, 10, p, 0.45);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + Math.PI * 0.5;
        body.addCapsule(Math.cos(a) * 0.38, 1.52 + Math.sin(a) * 0.38, 0, Math.cos(a) * 1.35, 1.52 + Math.sin(a) * 1.35, 0, 0.32, 0.08, 7, s, 0.65, 1);
      }
      addCuteEyes(body, 0.26, 1.56, 0.40, '#1E1B4B', false, false);
    } else {
      // =========================================================================
      // ADORABLE SCULPTED QUADRUPED PETS: Cat, Dog, Bunny, Fox, Unicorn, Panda, Lion
      // =========================================================================
      const isLongBody = (t === 'unicorn' || t === 'lion' || t === 'fox');
      const bodyLen = isLongBody ? 1.16 : 0.96;
      const bodyY = t === 'unicorn' ? 1.38 : 1.08;
      const headY = t === 'unicorn' ? 2.38 : 1.88;
      const headZ = isLongBody ? 0.98 : 0.76;

      // Smooth rounded torso + cozy belly patch
      body.addSphere(0, bodyY, 0, 0.66, 0.58, bodyLen, 8, 12, p);
      body.addSphere(0, bodyY - 0.14, 0.08, 0.48, 0.38, bodyLen * 0.84, 7, 10, s);

      // Cute collar with golden heart/bell tag for Cats, Dogs & Bunnies!
      if (t === 'cat' || t === 'dog' || t === 'bunny') {
        body.addTorus(0, bodyY + 0.36, headZ * 0.56, 0.44, 0.09, 14, 6, t === 'dog' ? '#EF4444' : '#38BDF8', 0.2);
        body.addSphere(0, bodyY + 0.22, headZ * 0.98, 0.13, 0.13, 0.10, 6, 7, '#FBBF24', 0.65);
      }

      // Neck for tall species
      if (t === 'unicorn') {
        body.addCapsule(0, 1.56, 0.72, 0, 2.24, 1.06, 0.34, 0.28, 8, p);
      }

      // Big expressive sculpted rounded head + cute cheeks + snout + pink/dark nose!
      const hR = t === 'panda' ? 0.66 : 0.58;
      body.addSphere(0, headY, headZ, hR, hR * 0.92, hR * 0.95, 9, 12, p);
      // Adorable rounded snout muzzle
      body.addSphere(0, headY - 0.14, headZ + hR * 0.84, 0.26, 0.20, 0.24, 7, 10, t === 'panda' ? '#F8FAFC' : '#FEF3C7');
      // Nose button
      body.addSphere(0, headY - 0.06, headZ + hR * 1.18, 0.10, 0.075, 0.08, 5, 7, (t === 'cat' || t === 'bunny') ? '#EC4899' : '#1E1B4B');

      // Expressive layered eyes!
      if (t === 'panda') {
        // Iconic panda eye patches
        body.addSphere(-0.26, headY + 0.05, headZ + 0.48, 0.20, 0.23, 0.12, 6, 8, s);
        body.addSphere(0.26, headY + 0.05, headZ + 0.48, 0.20, 0.23, 0.12, 6, 8, s);
        addCuteEyes(body, 0.26, headY + 0.06, headZ + 0.54, '#0F172A', false, false);
      } else {
        addCuteEyes(body, 0.25, headY + 0.06, headZ + hR * 0.82, '#1E1B4B', false, false);
      }

      // Species-Specific Sculpted Ears / Horns / Manes (Marked with NEON = 1 for Neon & Mega Neon glow!)
      if (t === 'dog') {
        // Floppy sculpted puppy ears (NEON!)
        body.addCapsule(-0.54, headY + 0.18, headZ - 0.04, -0.72, headY - 0.42, headZ + 0.06, 0.19, 0.14, 7, s, 0.12, 1);
        body.addCapsule(0.54, headY + 0.18, headZ - 0.04, 0.72, headY - 0.42, headZ + 0.06, 0.19, 0.14, 7, s, 0.12, 1);
      } else if (t === 'bunny') {
        // Tall sculpted bunny ears + glowing inner ears (NEON!)
        body.addCapsule(-0.24, headY + 0.44, headZ - 0.02, -0.34, headY + 1.38, headZ - 0.08, 0.16, 0.12, 7, p);
        body.addCapsule(0.24, headY + 0.44, headZ - 0.02, 0.34, headY + 1.38, headZ - 0.08, 0.16, 0.12, 7, p);
        body.addCapsule(-0.24, headY + 0.52, headZ + 0.06, -0.32, headY + 1.24, headZ + 0.02, 0.09, 0.06, 6, s, 0.28, 1);
        body.addCapsule(0.24, headY + 0.52, headZ + 0.06, 0.32, headY + 1.24, headZ + 0.02, 0.09, 0.06, 6, s, 0.28, 1);
      } else if (t === 'panda') {
        // Round teddy ears (NEON!)
        body.addSphere(-0.46, headY + 0.46, headZ - 0.04, 0.24, 0.24, 0.18, 6, 8, s, 0.15, 1);
        body.addSphere(0.46, headY + 0.46, headZ - 0.04, 0.24, 0.24, 0.18, 6, 8, s, 0.15, 1);
      } else if (t === 'unicorn') {
        // Pointed ears + Spiral Golden Unicorn Horn + Flowing Mane (NEON!)
        body.addCapsule(-0.34, headY + 0.38, headZ - 0.06, -0.44, headY + 0.78, headZ - 0.08, 0.12, 0.04, 6, p);
        body.addCapsule(0.34, headY + 0.38, headZ - 0.06, 0.44, headY + 0.78, headZ - 0.08, 0.12, 0.04, 6, p);
        body.addCapsule(0, headY + 0.44, headZ + 0.22, 0, headY + 1.26, headZ + 0.46, 0.13, 0.02, 8, '#FBBF24', 0.75, 1);
        // Sculpted flowing mane spheres down the neck (NEON!)
        for (let i = 0; i < 4; i++) {
          body.addSphere(0, headY + 0.18 - i * 0.24, headZ - 0.48 - i * 0.14, 0.22, 0.24, 0.24, 6, 8, s, 0.45, 1);
        }
      } else if (t === 'lion') {
        // Majestic Sculpted Ring of Mane Tufts (NEON!)
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          body.addSphere(Math.cos(a) * 0.62, headY + Math.sin(a) * 0.60, headZ - 0.14, 0.28, 0.28, 0.26, 6, 8, s, 0.22, 1);
        }
        body.addSphere(-0.44, headY + 0.44, headZ + 0.02, 0.18, 0.18, 0.14, 5, 7, p);
        body.addSphere(0.44, headY + 0.44, headZ + 0.02, 0.18, 0.18, 0.14, 5, 7, p);
      } else {
        // Cat & Fox — Alert sculpted triangular ears with glowing inner ears (NEON!)
        const earH = t === 'fox' ? 0.96 : 0.78;
        body.addCapsule(-0.34, headY + 0.34, headZ - 0.02, -0.46, headY + earH, headZ + 0.02, 0.18, 0.03, 6, p);
        body.addCapsule(0.34, headY + 0.34, headZ - 0.02, 0.46, headY + earH, headZ + 0.02, 0.18, 0.03, 6, p);
        body.addCapsule(-0.34, headY + 0.38, headZ + 0.07, -0.44, headY + earH - 0.12, headZ + 0.08, 0.10, 0.02, 5, s, 0.35, 1);
        body.addCapsule(0.34, headY + 0.38, headZ + 0.07, 0.44, headY + earH - 0.12, headZ + 0.08, 0.10, 0.02, 5, s, 0.35, 1);
      }

      // Articulated Trotting Legs with Glowing Neon Paws!
      addQuadrupedLegs(legsA, legsB, 0.42, bodyLen * 0.56, -bodyLen * 0.58, bodyY - 0.25, p, s);

      // Sculpted Animated Tail (with glowing NEON tip!)
      if (t === 'bunny' || t === 'panda') {
        tail.addSphere(0, 0.08, -0.18, 0.30, 0.28, 0.30, 7, 8, s, 0.2, 1);
      } else if (t === 'fox') {
        // Lush multi-fluff Kitsune / Fox tail!
        tail.addCapsule(0, 0, 0, 0, 0.34, -0.95, 0.26, 0.44, 8, p);
        tail.addSphere(0, 0.44, -1.24, 0.40, 0.36, 0.46, 7, 9, s, 0.4, 1);
        if (pet.rarity === 'mythic' || pet.rarity === 'legendary') {
          tail.addCapsule(0, 0, 0, -0.62, 0.42, -0.88, 0.20, 0.32, 7, g, 0.45, 1);
          tail.addCapsule(0, 0, 0, 0.62, 0.42, -0.88, 0.20, 0.32, 7, g, 0.45, 1);
        }
      } else {
        // Expressive curved Cat/Dog/Unicorn/Lion tail!
        tail.addCapsule(0, 0, 0, 0, 0.36, -0.65, 0.14, 0.13, 7, p);
        tail.addCapsule(0, 0.36, -0.65, 0, 0.92, -0.78, 0.13, 0.11, 7, s, 0.35, 1);
      }
    }

    // Magical Ethereal Wings (displayed when Fly Potion F is active on any non-winged pet!)
    if (!hasNaturalWings) {
      wingL.addDoubleQuad([0, 0, 0.2], [-1.7, 0.85, -0.2], [-1.45, -0.12, -1.1], [0, -0.2, -0.6], w, 0.65, 1);
      wingL.addDoubleQuad([-1.7, 0.85, -0.2], [-2.7, 0.25, -0.45], [-2.05, -0.3, -1.15], [-1.45, -0.12, -1.1], g, 0.78, 1);
      wingR.addDoubleQuad([0, 0, 0.2], [1.7, 0.85, -0.2], [1.45, -0.12, -1.1], [0, -0.2, -0.6], w, 0.65, 1);
      wingR.addDoubleQuad([1.7, 0.85, -0.2], [2.7, 0.25, -0.45], [2.05, -0.3, -1.15], [1.45, -0.12, -1.1], g, 0.78, 1);
    }

    const accPos = (function () {
      if (t === 'dragon') return { y: 2.86, z: 1.72 };
      if (t === 'unicorn' || t === 'stag') return { y: 2.94, z: 1.08 };
      if (t === 'bird' || t === 'golem') return { y: 2.96, z: 0.10 };
      if (t === 'mushroom') return { y: 2.52, z: 0.0 };
      if (t === 'jellyfish') return { y: 2.74, z: 0.0 };
      if (t === 'starfish') return { y: 2.84, z: 0.0 };
      if (t === 'shark' || t === 'turtle' || t === 'axolotl') return { y: 2.04, z: 0.98 };
      if (t === 'narwhal') return { y: 2.00, z: 0.25 };
      if (t === 'crab' || t === 'spider') return { y: 1.88, z: 0.45 };
      if (t === 'slime') return { y: 1.92, z: 0.0 };
      if (t === 'butterfly') return { y: 2.20, z: 0.96 };
      return { y: 2.48, z: (t === 'lion' || t === 'fox') ? 0.98 : 0.76 };
    })();

    return {
      body: body.build(renderer),
      legsA: legsA.verts.length ? legsA.build(renderer) : null,
      legsB: legsB.verts.length ? legsB.build(renderer) : null,
      wingL: wingL.verts.length ? wingL.build(renderer) : null,
      wingR: wingR.verts.length ? wingR.build(renderer) : null,
      tail: tail.verts.length ? tail.build(renderer) : null,
      hasNaturalWings,
      wingY: t === 'dragon' ? 1.56 : 1.44,
      wingX: t === 'dragon' ? 0.68 : 0.56,
      tailZ: t === 'dragon' ? -1.25 : -0.96,
      tailY: t === 'dragon' ? 1.16 : 1.10,
      riderY: t === 'dragon' ? 1.72 : ((t === 'unicorn' || t === 'stag') ? 1.78 : 1.50),
      tagY: accPos.y + 0.85,
      accY: accPos.y,
      accZ: accPos.z
    };
  }

  return { STATIONS, WORLD_RADIUS, getStationById, buildWorld, buildHeroRig, buildPropMeshes, buildPetRig };
})();
