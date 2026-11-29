/* Gorilla 3D (Горилла 3D) — Huge Scenic Multi-Zone 3D Map, Climbable Walls/Trees/Canyon/Crystals, Sky Islands & Sculpted 3D Gorilla Rigs */
window.GorillaWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;

  const SKINS = [
    { id: 'classic', name: 'Лесная Горилла', fur: '#3B2F2F', belly: '#6B544A', face: '#8D6E63', accent: '#4ADE80', cost: 0, neonMode: 0, neonCol: '#4ADE80', rarity: 'Обычный' },
    { id: 'emerald', name: 'Изумрудный Страж', fur: '#15803D', belly: '#4ADE80', face: '#86EFAC', accent: '#FEF08A', cost: 180, neonMode: 0, neonCol: '#4ADE80', rarity: 'Редкий' },
    { id: 'yeti', name: 'Снежный Йети', fur: '#E2E8F0', belly: '#FFFFFF', face: '#BAE6FD', accent: '#38BDF8', cost: 350, neonMode: 0, neonCol: '#7DD3FC', rarity: 'Редкий' },
    { id: 'sakura', name: 'Дух Сакуры', fur: '#EC4899', belly: '#FBCFE8', face: '#FCE7F3', accent: '#FDE047', cost: 520, neonMode: 0, neonCol: '#F472B6', rarity: 'Эпический' },
    { id: 'ninja', name: 'Тёмный Ниндзя', fur: '#1E1B4B', belly: '#312E81', face: '#475569', accent: '#EF4444', cost: 750, neonMode: 0, neonCol: '#EF4444', rarity: 'Эпический' },
    { id: 'cyber', name: 'Кибер-Неон', fur: '#0284C7', belly: '#38BDF8', face: '#E0F2FE', accent: '#00F5FF', cost: 1100, neonMode: 1, neonCol: '#00F5FF', rarity: 'Легендарный' },
    { id: 'magma', name: 'Магмовый Титан', fur: '#9A3412', belly: '#F97316', face: '#FDE047', accent: '#FF4500', cost: 1500, neonMode: 1, neonCol: '#FF5500', rarity: 'Легендарный' },
    { id: 'gold', name: 'Золотой Конг', fur: '#D97706', belly: '#FACC15', face: '#FEF08A', accent: '#FFFFFF', cost: 2200, neonMode: 1, neonCol: '#FACC15', rarity: 'Мифический' },
    { id: 'astral', name: 'Космо-Астрал', fur: '#6D28D9', belly: '#C084FC', face: '#F5D0FE', accent: '#E879F9', cost: 3200, neonMode: 1, neonCol: '#E879F9', rarity: 'Мифический' },
    { id: 'rainbow', name: 'Мега-Радуга', fur: '#FF3B8D', belly: '#00F5FF', face: '#FEF08A', accent: '#FFFFFF', cost: 5000, neonMode: 2, neonCol: '#FF3B8D', rarity: 'СЕКРЕТНЫЙ' }
  ];

  const HATS = [
    { id: 'none', name: 'Без шапки', cost: 0, color: '#64748B' },
    { id: 'bandana', name: 'Повязка Ниндзя', cost: 150, color: '#EF4444' },
    { id: 'tophat', name: 'Цилиндр Джентльмена', cost: 320, color: '#1E293B' },
    { id: 'cowboy', name: 'Шляпа Ковбоя', cost: 480, color: '#B45309' },
    { id: 'horns', name: 'Рожки Демона', cost: 680, color: '#DC2626' },
    { id: 'halo', name: 'Нимб Ангела', cost: 950, color: '#FDE047' },
    { id: 'astro', name: 'Шлем Космонавта', cost: 1400, color: '#38BDF8' },
    { id: 'crown', name: 'Корона Короля', cost: 2000, color: '#FACC15' }
  ];

  /* ==================== HUGE SCENIC 3D GORILLA WORLD ==================== */
  function buildWorld(renderer) {
    const mb = new MeshBuilder();
    const colliders = []; // { type:'box', minX,maxX,minY,maxY,minZ,maxZ, climbable, bounce } | { type:'cyl', x,z,r,minY,maxY, climbable }
    const bouncePads = [];
    const bananaSpawns = [];

    function addSolidBox(x, y, z, sx, sy, sz, col, glow, climbable, bounce) {
      mb.addBox(x, y, z, sx, sy, sz, col, glow || 0);
      colliders.push({
        type: 'box',
        minX: x - sx * 0.5, maxX: x + sx * 0.5,
        minY: y - sy * 0.5, maxY: y + sy * 0.5,
        minZ: z - sz * 0.5, maxZ: z + sz * 0.5,
        climbable: climbable !== false,
        bounce: bounce || 0
      });
    }

    function addSolidCyl(x, yCenter, z, rTop, rBot, h, segs, col, glow, climbable) {
      mb.addCylinder(x, yCenter, z, rTop, rBot, h, segs, col, glow || 0);
      colliders.push({
        type: 'cyl',
        x, z,
        r: Math.max(rTop, rBot) * 0.96,
        minY: yCenter - h * 0.5,
        maxY: yCenter + h * 0.5,
        climbable: climbable !== false
      });
    }

    function addBouncePad(x, y, z, power) {
      mb.addCylinder(x, y + 0.18, z, 2.3, 2.6, 0.36, 8, '#1E293B');
      mb.addCylinder(x, y + 0.42, z, 1.9, 2.0, 0.24, 8, '#00F5FF', 0.85);
      mb.addTorus(x, y + 0.54, z, 2.0, 0.18, 10, 5, '#FDE047', 0.9);
      bouncePads.push({ x, y: y + 0.4, z, r: 2.35, power: power || 22.5 });
    }

    // 1. LUSH MULTI-TONE TERRAIN BASE (220 x 220 huge arena!)
    mb.addBox(0, -1.2, 0, 224, 2.4, 224, '#15803D');
    // Vibrant dappled sunlit grass meadow tiles
    const gridN = 9;
    const tileSz = 22;
    for (let gx = -4; gx <= 4; gx++) {
      for (let gz = -4; gz <= 4; gz++) {
        const cx = gx * tileSz;
        const cz = gz * tileSz;
        let col = (gx + gz) % 2 === 0 ? '#22C55E' : '#16A34A';
        if (cx > 26) col = (gx + gz) % 2 === 0 ? '#D97706' : '#B45309';       // East Red-Rock Canyon
        else if (cx < -28) col = (gx + gz) % 2 === 0 ? '#1E3A5F' : '#172554'; // West Crystal Cavern
        else if (cz < -34) col = (gx + gz) % 2 === 0 ? '#34D399' : '#10B981'; // North Waterfall Glade
        mb.addBox(cx, 0.04, cz, tileSz - 0.5, 0.12, tileSz - 0.5, col);
      }
    }

    // Sparkling Turquoise River & Waterfall Pond (North-West to South-East decorative stream)
    mb.addBox(-8, 0.09, -46, 26, 0.1, 20, '#0EA5E9', 0.35);
    mb.addBox(-8, 0.12, -46, 20, 0.08, 14, '#38BDF8', 0.55);
    mb.addTorus(-8, 0.25, -46, 7.5, 0.22, 12, 5, '#E0F2FE', 0.65);
    // Cascading Waterfall Cliff at North edge (z = -62)
    addSolidBox(-8, 11.0, -64, 24, 22, 10, '#475569', 0, true);
    mb.addBox(-8, 11.2, -58.7, 9.5, 21.5, 0.8, '#38BDF8', 0.72);
    mb.addBox(-8, 11.2, -58.4, 5.2, 21.5, 0.6, '#E0F2FE', 0.88);
    // Waterfall foam clouds
    mb.addSphere(-11, 1.1, -57.5, 2.2, 1.4, 2.0, 4, 6, '#E0F2FE', 0.75);
    mb.addSphere(-5, 1.2, -57.2, 2.4, 1.5, 2.1, 4, 6, '#BAE6FD', 0.75);
    mb.addSphere(-8, 1.5, -56.4, 2.6, 1.6, 2.2, 4, 6, '#FFFFFF', 0.82);

    // 2. CENTRAL GIANT STUMP & TREEHOUSE HUB (Iconic Gorilla Tag Spawn Landmark!)
    addSolidCyl(0, 4.5, 0, 7.2, 8.6, 9.0, 10, '#78350F', 0, true);
    mb.addTorus(0, 9.1, 0, 7.4, 0.48, 12, 5, '#92400E');
    // Wooden roof deck on top of the Giant Stump (y = 9.0)
    addSolidCyl(0, 9.25, 0, 8.2, 7.8, 0.55, 10, '#B45309', 0, true);
    // Treehouse Gazebo Pillars + Canopy Roof (climbable pillars up to y = 16.5!)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * 6.4;
      const pz = Math.sin(a) * 6.4;
      addSolidCyl(px, 12.6, pz, 0.52, 0.62, 6.6, 6, '#92400E', 0, true);
    }
    // Second Story Canopy Deck (y = 16.0)
    addSolidCyl(0, 16.1, 0, 9.0, 8.4, 0.7, 10, '#16A34A', 0, true);
    mb.addSphere(0, 18.8, 0, 8.8, 3.6, 8.8, 5, 8, '#22C55E');
    mb.addSphere(3.8, 17.6, 3.0, 4.8, 2.6, 4.8, 4, 6, '#4ADE80');
    mb.addSphere(-4.0, 17.8, -2.8, 4.8, 2.6, 4.8, 4, 6, '#15803D');
    // Wide Wooden Spiral Ramp & Climbing Steps up the Stump
    addSolidBox(0, 1.4, 10.2, 5.2, 0.7, 4.2, '#A16207', 0, true);
    addSolidBox(4.8, 3.4, 8.4, 4.6, 0.7, 4.2, '#A16207', 0, true);
    addSolidBox(8.6, 5.6, 4.2, 4.2, 0.7, 4.8, '#A16207', 0, true);
    addSolidBox(8.8, 7.6, -1.6, 4.2, 0.7, 4.8, '#A16207', 0, true);
    // Glowing Welcome Arch & Lanterns
    mb.addOctahedron(0, 22.8, 0, 1.4, 2.1, 1.4, '#FDE047', 0.92);
    mb.addTorus(0, 22.8, 0, 2.4, 0.2, 10, 5, '#38BDF8', 0.85);
    addBouncePad(-10.5, 0.1, 7.5, 22);
    bananaSpawns.push([0, 10.6, 0], [0, 17.4, 0]);

    // 3. GIANT CLIMBABLE REDWOOD FOREST + BRANCH PARKOUR + BRIDGES (14 Trees!)
    function addClimbableTree(x, z, h, trunkR, canopyCol1, canopyCol2, branchDirs) {
      // Thick climbable trunk!
      addSolidCyl(x, h * 0.5, z, trunkR * 0.76, trunkR * 1.08, h, 8, '#6B3A1E', 0, true);
      // Root buttresses
      for (let k = 0; k < 4; k++) {
        const ra = k * Math.PI * 0.5 + 0.4;
        mb.addCapsule(x + Math.cos(ra) * trunkR * 0.5, 1.4, z + Math.sin(ra) * trunkR * 0.5,
          x + Math.cos(ra) * trunkR * 1.85, 0.1, z + Math.sin(ra) * trunkR * 1.85,
          trunkR * 0.42, trunkR * 0.58, 5, '#5A2E14');
      }
      // Walkable + climbable side branches at multiple heights
      (branchDirs || [0, 2.1, 4.2]).forEach((ang, idx) => {
        const by = Math.min(h - 2.2, 4.6 + idx * 3.6);
        const len = 4.6 + (idx % 2) * 1.6;
        const bx = x + Math.cos(ang) * (trunkR + len * 0.45);
        const bz = z + Math.sin(ang) * (trunkR + len * 0.45);
        const sx = Math.abs(Math.cos(ang)) * len + 1.8;
        const sz = Math.abs(Math.sin(ang)) * len + 1.8;
        addSolidBox(bx, by, bz, Math.max(2.2, sx), 0.9, Math.max(2.2, sz), '#854D0E', 0, true);
        if (idx === 1) bananaSpawns.push([bx, by + 1.6, bz]);
      });
      // Walkable Treetop Platform + Lush Multi-Sphere Foliage Crown
      addSolidCyl(x, h + 0.3, z, trunkR * 2.5, trunkR * 2.0, 0.8, 8, canopyCol1, 0, true);
      mb.addSphere(x, h + 2.4, z, trunkR * 3.1, 2.5, trunkR * 3.1, 4, 7, canopyCol1);
      mb.addSphere(x + trunkR * 1.7, h + 1.6, z + trunkR * 1.1, trunkR * 2.1, 1.9, trunkR * 2.1, 4, 6, canopyCol2);
      mb.addSphere(x - trunkR * 1.6, h + 1.8, z - trunkR * 1.2, trunkR * 2.0, 1.8, trunkR * 2.0, 4, 6, canopyCol2);
      bananaSpawns.push([x, h + 1.8, z]);
    }

    const forestTrees = [
      [-18, 20, 14, 1.85, '#22C55E', '#4ADE80', [0.3, 2.5, 4.8]],
      [18, 22, 15, 1.95, '#16A34A', '#4ADE80', [1.1, 3.2, 5.2]],
      [-24, -4, 16, 2.05, '#22C55E', '#86EFAC', [0.0, 2.2, 4.4]],
      [22, -12, 15, 1.9, '#15803D', '#4ADE80', [0.6, 2.9, 5.1]],
      [-14, -26, 17, 2.1, '#10B981', '#34D399', [1.4, 3.6, 5.5]],
      [14, -30, 14, 1.8, '#22C55E', '#4ADE80', [0.2, 2.4, 4.6]],
      [-4, 36, 16, 2.0, '#16A34A', '#4ADE80', [0.8, 3.0, 5.0]],
      [-28, 36, 15, 1.85, '#22C55E', '#86EFAC', [1.2, 3.4]],
      [28, 38, 14, 1.85, '#F472B6', '#FBCFE8', [0.4, 2.8]], // Sakura accent tree!
      [2, -40, 15, 1.9, '#F472B6', '#FCE7F3', [0.9, 3.1]],   // Sakura accent tree!
      [-36, 18, 14, 1.75, '#10B981', '#6EE7B7', [0.5, 3.1]],
      [34, 14, 13, 1.7, '#22C55E', '#4ADE80', [1.7, 4.2]]
    ];
    forestTrees.forEach(t => addClimbableTree(t[0], t[1], t[2], t[3], t[4], t[5], t[6]));

    // Elevated Wooden Suspension Bridges connecting Stump <-> Trees!
    addSolidBox(-9, 9.0, 10, 12, 0.55, 2.8, '#B45309', 0, true);
    addSolidBox(9, 9.2, 11, 12, 0.55, 2.8, '#B45309', 0, true);
    addSolidBox(-12, 9.0, -3, 14, 0.55, 2.6, '#B45309', 0, true);
    addSolidBox(11, 9.1, -6, 14, 0.55, 2.6, '#B45309', 0, true);
    // Warm glowing lanterns on bridge corners
    [[-14, 10.2, 10], [14, 10.4, 11], [-17, 10.2, -3], [16, 10.3, -6]].forEach(([lx, ly, lz]) => {
      mb.addCylinder(lx, ly - 0.5, lz, 0.14, 0.18, 1.4, 6, '#78350F');
      mb.addOctahedron(lx, ly + 0.35, lz, 0.36, 0.45, 0.36, '#FEF08A', 0.95);
    });

    // 4. EAST ZONE: RED-ROCK CLIMBING CANYON & PINCH-CLIMB CHIMNEY WALLS (x: +38 .. +78)
    // Twin Pinch-Climb Walls (climb straight up either wall or wall-bounce between them!)
    addSolidBox(48, 11.0, -4, 3.2, 22.0, 18.0, '#C2410C', 0, true);
    addSolidBox(58, 11.0, -4, 3.2, 22.0, 18.0, '#EA580C', 0, true);
    // Glowing climbing grip ledges along both canyon walls
    for (let h = 3; h <= 18; h += 3.5) {
      mb.addBox(49.7, h, -4, 0.5, 0.45, 14, '#FDBA74', 0.35);
      mb.addBox(56.3, h + 1.5, -4, 0.5, 0.45, 14, '#FDBA74', 0.35);
    }
    // Summit Bridge across top of Twin Pinch Walls (y = 22.2!)
    addSolidBox(53, 22.2, -4, 13.5, 0.9, 8.5, '#F59E0B', 0.2, true);
    bananaSpawns.push([53, 23.8, -4]);

    // Stepped Sandstone Mesas & Tall Climbing Spire
    addSolidBox(44, 4.5, 24, 12, 9.0, 12, '#B45309', 0, true);
    addSolidBox(56, 8.0, 26, 12, 16.0, 12, '#C2410C', 0, true);
    addSolidBox(66, 11.5, 16, 11, 23.0, 11, '#9A3412', 0, true);
    addSolidBox(52, 6.5, -28, 14, 13.0, 11, '#D97706', 0, true);
    addSolidBox(66, 9.5, -24, 11, 19.0, 11, '#B45309', 0, true);
    addBouncePad(39, 0.1, 14, 24);
    addBouncePad(56, 16.0, 26, 23);
    bananaSpawns.push([44, 10.3, 24], [66, 24.3, 16], [52, 14.3, -28]);

    // 5. WEST ZONE: LUMINOUS CRYSTAL CAVERN & CLIMBABLE AMETHYST PILLARS (x: -40 .. -76)
    const crystalPillars = [
      [-46, -18, 14, 2.4, '#38BDF8', '#00F5FF'],
      [-58, -6, 19, 2.8, '#A855F7', '#E879F9'],
      [-48, 10, 15, 2.5, '#22D3EE', '#7DD3FC'],
      [-64, 14, 21, 3.0, '#7C3AED', '#F0ABFC'],
      [-56, -32, 17, 2.6, '#0EA5E9', '#38BDF8'],
      [-66, -20, 22, 2.9, '#C026D3', '#F5D0FE']
    ];
    crystalPillars.forEach(([cx, cz, ch, cr, cMain, cGlow]) => {
      addSolidCyl(cx, ch * 0.5, cz, cr * 0.88, cr * 1.12, ch, 6, cMain, 0.35, true);
      mb.addOctahedron(cx, ch + 1.9, cz, cr * 0.9, 2.4, cr * 0.9, cGlow, 0.88);
      mb.addTorus(cx, ch * 0.55, cz, cr * 1.25, 0.18, 9, 5, cGlow, 0.78);
      bananaSpawns.push([cx, ch + 1.2, cz]);
    });
    // Crystal Bridges & Glowing Cavern Floor Pool
    addSolidBox(-52, 12.0, -12, 15, 0.8, 3.6, '#38BDF8', 0.45, true);
    addSolidBox(-56, 16.0, 4, 16, 0.8, 3.6, '#C084FC', 0.45, true);
    mb.addCylinder(-54, 0.15, -4, 9.5, 10.2, 0.25, 10, '#0284C7', 0.65);
    addBouncePad(-42, 0.1, -4, 24);
    addBouncePad(-58, 19.0, -6, 22);

    // 6. HIGH-ALTITUDE FLOATING SKY ISLANDS (y: 22 .. 30!)
    const skyIslands = [
      [0, 24.5, -24, 9.5, '#4ADE80', '#FDE047'],
      [26, 26.5, 8, 8.5, '#38BDF8', '#E879F9'],
      [-26, 25.5, 14, 8.5, '#F472B6', '#FDE047'],
      [0, 29.0, 26, 10.0, '#A855F7', '#00F5FF'],
      [34, 27.5, -24, 8.0, '#FBBF24', '#FFFFFF']
    ];
    skyIslands.forEach(([sx, sy, sz, sr, topCol, ringCol]) => {
      addSolidCyl(sx, sy, sz, sr, sr * 0.82, 1.6, 9, topCol, 0.18, true);
      mb.addCylinder(sx, sy - 2.6, sz, sr * 0.76, 1.2, 3.8, 7, '#475569');
      mb.addTorus(sx, sy + 0.85, sz, sr * 0.96, 0.24, 10, 5, ringCol, 0.85);
      // Mini decorative crystal or tree on island edge
      mb.addOctahedron(sx + sr * 0.55, sy + 2.4, sz, 0.8, 1.8, 0.8, ringCol, 0.85);
      bananaSpawns.push([sx, sy + 2.2, sz]);
    });
    // Sky-Bridge linking central sky islands
    addSolidBox(13, 25.2, -8, 16, 0.6, 2.8, '#FDE047', 0.45, true);
    addSolidBox(-13, 24.8, -5, 16, 0.6, 2.8, '#38BDF8', 0.45, true);

    // 7. PERIMETER CLIMBABLE CANYON CLIFF WALLS (Keeps huge 172x172 play area enclosed & climbable!)
    const wallR = 86;
    const wallH = 26;
    addSolidBox(0, wallH * 0.5, -wallR, wallR * 2 + 8, wallH, 6, '#334155', 0, true);
    addSolidBox(0, wallH * 0.5, wallR, wallR * 2 + 8, wallH, 6, '#334155', 0, true);
    addSolidBox(-wallR, wallH * 0.5, 0, 6, wallH, wallR * 2 + 8, '#1E293B', 0, true);
    addSolidBox(wallR, wallH * 0.5, 0, 6, wallH, wallR * 2 + 8, '#7C2D12', 0, true);
    // Mossy cliff top rims + scenic cliff boulders
    mb.addBox(0, wallH + 0.6, -wallR, wallR * 2 + 8, 1.4, 7.2, '#16A34A');
    mb.addBox(0, wallH + 0.6, wallR, wallR * 2 + 8, 1.4, 7.2, '#16A34A');
    mb.addBox(-wallR, wallH + 0.6, 0, 7.2, 1.4, wallR * 2 + 8, '#38BDF8', 0.35);
    mb.addBox(wallR, wallH + 0.6, 0, 7.2, 1.4, wallR * 2 + 8, '#EA580C');

    // Ground Scenic Boulders, Glowing Mushrooms & Flowers for rich detail
    const boulders = [
      [-14, 10, 2.2], [16, 8, 2.5], [26, -24, 2.8], [-28, -22, 2.4],
      [10, 44, 3.0], [-22, 48, 2.6], [36, 46, 2.8], [-38, -42, 3.1]
    ];
    boulders.forEach(([bx, bz, br]) => {
      addSolidCyl(bx, br * 0.7, bz, br * 0.85, br * 1.1, br * 1.4, 6, '#64748B', 0, true);
      mb.addSphere(bx, br * 1.35, bz, br * 0.9, br * 0.35, br * 0.9, 4, 6, '#22C55E');
    });

    // 8. SKY BEAUTY: Radiant Golden Sun + Fluffy 3D Clouds
    mb.addSphere(68, 72, -74, 11, 11, 11, 6, 9, '#FEF08A', 0.98);
    mb.addTorus(68, 72, -74, 14.5, 0.9, 12, 5, '#FBBF24', 0.75);
    const clouds = [
      [-45, 48, -42, 1.4], [24, 52, -48, 1.3], [-54, 46, 28, 1.2],
      [48, 50, 34, 1.5], [0, 56, 46, 1.35], [-18, 54, -12, 1.1]
    ];
    clouds.forEach(([cx, cy, cz, cs]) => {
      mb.addSphere(cx, cy, cz, 7.2 * cs, 2.8 * cs, 4.5 * cs, 4, 6, '#FFFFFF', 0.45);
      mb.addSphere(cx + 4.8 * cs, cy - 0.5 * cs, cz + 1.0 * cs, 5.2 * cs, 2.2 * cs, 3.8 * cs, 4, 6, '#F1F5F9', 0.4);
      mb.addSphere(cx - 4.6 * cs, cy - 0.4 * cs, cz - 0.8 * cs, 4.8 * cs, 2.1 * cs, 3.5 * cs, 4, 6, '#E0F2FE', 0.4);
    });

    return {
      mesh: mb.build(renderer),
      colliders,
      bouncePads,
      bananaSpawns
    };
  }

  /* ==================== HIGH-DETAIL SCULPTED 3D GORILLA CHARACTER RIG ==================== */
  function buildGorillaRig(renderer, skinObj, hatId, isLava) {
    const skin = skinObj || SKINS[0];
    const furCol = isLava ? '#FF4500' : skin.fur;
    const bellyCol = isLava ? '#FACC15' : skin.belly;
    const faceCol = isLava ? '#FEF08A' : skin.face;
    const accentCol = isLava ? '#FFFFFF' : skin.accent;
    const glow = isLava ? 0.62 : (skin.neonMode > 0 ? 0.45 : 0.06);

    // 1. Torso + Head + Hat Mesh
    const mbBody = new MeshBuilder();
    // Iconic Gorilla Tag legless muscular upper body + lower pelvis taper
    mbBody.addSphere(0, 1.05, 0, 0.74, 0.72, 0.62, 8, 12, furCol, glow * 0.5);
    mbBody.addSphere(0, 0.52, -0.04, 0.56, 0.42, 0.48, 7, 10, furCol, glow * 0.4);
    // Broad sculpted chest / belly pad
    mbBody.addSphere(0, 1.08, 0.34, 0.54, 0.48, 0.34, 7, 10, bellyCol, glow * 0.7);
    // Shoulder muscles
    mbBody.addSphere(-0.74, 1.32, 0.02, 0.34, 0.32, 0.32, 6, 8, furCol, glow * 0.5);
    mbBody.addSphere(0.74, 1.32, 0.02, 0.34, 0.32, 0.32, 6, 8, furCol, glow * 0.5);
    // Back fur ridge
    mbBody.addSphere(0, 1.24, -0.44, 0.48, 0.46, 0.3, 6, 8, furCol, glow * 0.3);

    // Sculpted Gorilla Head (y = 1.92)
    mbBody.addSphere(0, 1.92, 0.08, 0.54, 0.52, 0.52, 8, 12, furCol, glow * 0.55);
    // Crown crest on head
    mbBody.addSphere(0, 2.24, -0.02, 0.36, 0.28, 0.38, 6, 8, furCol, glow * 0.5);
    // Prominent brow ridge
    mbBody.addBox(0, 2.04, 0.46, 0.66, 0.16, 0.24, furCol, glow * 0.5);
    // Sculpted Gorilla Face & Muzzle
    mbBody.addSphere(0, 1.82, 0.44, 0.42, 0.32, 0.30, 7, 10, faceCol, glow * 0.35);
    mbBody.addSphere(0, 1.72, 0.60, 0.32, 0.20, 0.22, 6, 8, faceCol, glow * 0.35);
    // Nostrils & Grin
    mbBody.addSphere(-0.10, 1.80, 0.74, 0.055, 0.045, 0.04, 4, 6, '#1E1B4B');
    mbBody.addSphere(0.10, 1.80, 0.74, 0.055, 0.045, 0.04, 4, 6, '#1E1B4B');
    mbBody.addBox(0, 1.66, 0.76, 0.28, 0.05, 0.06, '#1E1B4B');
    // Expressive Glossy Eyes
    const eyeCol = isLava ? '#FFFFFF' : '#0F172A';
    const irisCol = isLava ? '#FDE047' : accentCol;
    mbBody.addSphere(-0.19, 1.96, 0.54, 0.10, 0.10, 0.08, 6, 8, '#FFFFFF', 0.4);
    mbBody.addSphere(0.19, 1.96, 0.54, 0.10, 0.10, 0.08, 6, 8, '#FFFFFF', 0.4);
    mbBody.addSphere(-0.19, 1.96, 0.60, 0.062, 0.062, 0.05, 5, 7, eyeCol, isLava ? 0.9 : 0);
    mbBody.addSphere(0.19, 1.96, 0.60, 0.062, 0.062, 0.05, 5, 7, eyeCol, isLava ? 0.9 : 0);
    mbBody.addSphere(-0.17, 1.98, 0.63, 0.025, 0.025, 0.025, 4, 6, irisCol, 0.9);
    mbBody.addSphere(0.21, 1.98, 0.63, 0.025, 0.025, 0.025, 4, 6, irisCol, 0.9);
    // Rounded Gorilla Ears
    mbBody.addSphere(-0.54, 1.94, 0.06, 0.14, 0.18, 0.12, 5, 7, faceCol);
    mbBody.addSphere(0.54, 1.94, 0.06, 0.14, 0.18, 0.12, 5, 7, faceCol);

    // 3D Cosmetics / Hats mounted directly on head!
    if (hatId === 'crown') {
      mbBody.addCylinder(0, 2.52, 0.05, 0.36, 0.32, 0.24, 10, '#FACC15', 0.78);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        mbBody.addOctahedron(Math.cos(a) * 0.31, 2.74, 0.05 + Math.sin(a) * 0.31, 0.09, 0.17, 0.09, '#FEF08A', 0.92);
      }
    } else if (hatId === 'tophat') {
      mbBody.addCylinder(0, 2.44, 0.05, 0.56, 0.56, 0.09, 12, '#0F172A');
      mbBody.addCylinder(0, 2.78, 0.05, 0.38, 0.36, 0.62, 12, '#1E293B');
      mbBody.addCylinder(0, 2.56, 0.05, 0.39, 0.39, 0.12, 12, '#EF4444', 0.35);
    } else if (hatId === 'cowboy') {
      mbBody.addCylinder(0, 2.42, 0.05, 0.68, 0.64, 0.08, 12, '#B45309');
      mbBody.addSphere(0, 2.64, 0.05, 0.38, 0.28, 0.42, 6, 9, '#92400E');
      mbBody.addCylinder(0, 2.49, 0.05, 0.40, 0.40, 0.08, 10, '#FDE047', 0.4);
    } else if (hatId === 'bandana') {
      mbBody.addTorus(0, 2.12, 0.08, 0.52, 0.09, 14, 6, '#EF4444', 0.45);
      mbBody.addBox(-0.14, 2.02, -0.56, 0.14, 0.46, 0.08, '#DC2626', 0.35);
      mbBody.addBox(0.14, 1.98, -0.58, 0.14, 0.52, 0.08, '#EF4444', 0.35);
    } else if (hatId === 'horns') {
      mbBody.addCapsule(-0.34, 2.34, 0.08, -0.56, 2.86, 0.22, 0.12, 0.03, 7, '#DC2626', 0.72);
      mbBody.addCapsule(0.34, 2.34, 0.08, 0.56, 2.86, 0.22, 0.12, 0.03, 7, '#DC2626', 0.72);
    } else if (hatId === 'halo') {
      mbBody.addTorus(0, 2.74, 0.05, 0.46, 0.075, 16, 6, '#FEF08A', 0.96);
    } else if (hatId === 'astro') {
      mbBody.addTorus(0, 1.54, 0.08, 0.54, 0.09, 14, 6, '#E2E8F0', 0.3);
      mbBody.addSphere(0, 1.98, 0.14, 0.64, 0.60, 0.58, 7, 10, '#38BDF8', 0.32);
    }

    // 2. Left & Right Long Muscular Gorilla Arms (pivoted at shoulders y=1.32, x=+-0.76!)
    function buildArm(side) {
      const mbArm = new MeshBuilder();
      // Upper arm extending down & slightly forward
      mbArm.addCapsule(0, 0, 0, side * 0.18, -0.66, 0.14, 0.22, 0.20, 7, furCol, glow * 0.5);
      // Muscular forearm extending down to ground knuckles
      mbArm.addCapsule(side * 0.18, -0.66, 0.14, side * 0.12, -1.32, 0.26, 0.21, 0.22, 7, furCol, glow * 0.55);
      // Big Gripping Gorilla Hand / Knuckles + Thumb
      mbArm.addSphere(side * 0.12, -1.40, 0.30, 0.24, 0.21, 0.26, 6, 8, faceCol, glow * 0.4);
      mbArm.addSphere(-side * 0.06, -1.36, 0.42, 0.11, 0.09, 0.13, 4, 6, faceCol, glow * 0.4);
      // Glowing wristband accent
      mbArm.addTorus(side * 0.14, -1.16, 0.23, 0.22, 0.055, 10, 5, accentCol, 0.72);
      return mbArm.build(renderer);
    }

    // 3. Dedicated 1st-Person View-Model Gorilla Forearms & Hands (bold, sculpted, clearly visible!)
    function buildFpHand(side) {
      const mbFp = new MeshBuilder();
      const fpGlow = Math.max(0.16, glow * 0.65);
      const palmGlow = Math.max(0.22, glow * 0.55);
      // Thick muscular furred forearm angling cleanly from outer lower corner into wrist
      mbFp.addCapsule(-side * 0.24, -0.26, -0.52, 0, -0.02, 0.24, 0.17, 0.14, 7, furCol, fpGlow);
      // Upper fur tuft near wrist for organic gorilla look
      mbFp.addSphere(-side * 0.05, -0.04, 0.14, 0.145, 0.125, 0.16, 5, 7, furCol, fpGlow);
      // Bright glowing wristband cuff right at the wrist (supports neon & rainbow skins!)
      mbFp.addTorus(0, -0.01, 0.24, 0.15, 0.042, 10, 5, accentCol, 0.92, 1);
      // Broad sculpted Gorilla palm & back-of-hand
      mbFp.addSphere(0, 0.02, 0.42, 0.165, 0.12, 0.19, 6, 8, faceCol, palmGlow);
      mbFp.addSphere(0, 0.06, 0.39, 0.15, 0.075, 0.15, 5, 7, furCol, fpGlow);
      // Four sculpted gripping Gorilla fingers across the front
      const fingerXs = [-0.11, -0.038, 0.038, 0.11];
      for (let i = 0; i < fingerXs.length; i++) {
        const fx = fingerXs[i];
        const flen = (i === 1 || i === 2) ? 0.19 : 0.16;
        mbFp.addCapsule(fx, 0.02, 0.54, fx * 1.05, -0.04, 0.54 + flen, 0.042, 0.036, 5, faceCol, palmGlow);
      }
      // Prominent inner thumb pointing inward toward center of view
      mbFp.addCapsule(side * 0.12, 0.02, 0.40, side * 0.24, 0.06, 0.55, 0.058, 0.046, 5, faceCol, palmGlow);
      return mbFp.build(renderer);
    }

    return {
      body: mbBody.build(renderer),
      armL: buildArm(-1),
      armR: buildArm(1),
      fpHandL: buildFpHand(-1),
      fpHandR: buildFpHand(1),
      neonMode: isLava ? 1 : skin.neonMode,
      neonColor: isLava ? '#FF4500' : skin.neonCol
    };
  }

  /* ==================== COLLECTIBLE 3D GOLDEN BANANA ==================== */
  function buildBananaMesh(renderer) {
    const mb = new MeshBuilder();
    mb.addCapsule(-0.34, 0.24, 0, 0, -0.14, 0, 0.16, 0.22, 7, '#FACC15', 0.72);
    mb.addCapsule(0, -0.14, 0, 0.42, 0.30, 0, 0.22, 0.14, 7, '#FEF08A', 0.78);
    mb.addSphere(-0.38, 0.30, 0, 0.10, 0.12, 0.10, 5, 6, '#78350F');
    mb.addSphere(0.46, 0.35, 0, 0.08, 0.08, 0.08, 5, 6, '#78350F');
    mb.addTorus(0, 0.1, 0, 0.68, 0.055, 14, 5, '#FEF08A', 0.9);
    return mb.build(renderer);
  }

  return {
    SKINS,
    HATS,
    buildWorld,
    buildGorillaRig,
    buildBananaMesh
  };
})();
