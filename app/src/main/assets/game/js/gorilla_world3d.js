/* Gorilla 3D (Горилла 3D) — 4 Huge Scenic 3D Maps (Forest, Mountains, Neon City, Volcano Temple), Climbable Structures (Non-Climbable Map Boundaries!) & Sculpted 3D Gorilla Rigs */
window.GorillaWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;

  const MAPS = [
    { id: 'forest', name: 'Лес и Каньон', desc: 'Гигантский пень, секвойи, каньон, пещера кристаллов и небесные острова', badge: 'Классика', color: '#22C55E', spawn: [0, 1.5, 16] },
    { id: 'mountains', name: 'Ледяные Горы', desc: 'Снежные пики, ледяные башни, трамплины, замёрзшие сосны и гейзеры', badge: 'Снег', color: '#38BDF8', spawn: [0, 1.5, 18] },
    { id: 'city', name: 'Неон Сити', desc: 'Кибер-небоскрёбы, неоновые мосты, паркур по крышам и башня-голограмма', badge: 'Кибер', color: '#E879F9', spawn: [0, 1.5, 18] },
    { id: 'volcano', name: 'Вулкан Храм', desc: 'Обсидиановая пирамида, базальтовые колонны, лавовые каналы и алтарь', badge: 'Лава', color: '#F97316', spawn: [0, 1.5, 20] }
  ];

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
    { id: 'none', name: 'Без украшения', cost: 0, color: '#64748B', desc: 'Классический вид гориллы' },
    { id: 'bandana', name: 'Повязка Ниндзя', cost: 150, color: '#EF4444', desc: 'Алая повязка на лоб и наручи' },
    { id: 'tophat', name: 'Цилиндр Джентльмена', cost: 320, color: '#1E293B', desc: 'Элегантный цилиндр и запонки' },
    { id: 'cowboy', name: 'Шляпа Ковбоя', cost: 480, color: '#B45309', desc: 'Ковбойская шляпа и золотая пряжка' },
    { id: 'horns', name: 'Рожки Демона', cost: 680, color: '#DC2626', desc: 'Пылающие рожки и шипы на руках' },
    { id: 'halo', name: 'Нимб Ангела', cost: 950, color: '#FDE047', desc: 'Сияющий нимб и кольца света' },
    { id: 'astro', name: 'Шлем Космонавта', cost: 1400, color: '#38BDF8', desc: 'Открытый космо-шлем и визор' },
    { id: 'crown', name: 'Корона Короля', cost: 2000, color: '#FACC15', desc: 'Золотая корона с рубином и наручами' }
  ];

  /* ==================== SHARED BUILDER HELPERS ==================== */
  function createWorldCtx() {
    const mb = new MeshBuilder();
    const colliders = [];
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

    function addBouncePad(x, y, z, power, padCol) {
      mb.addCylinder(x, y + 0.18, z, 2.3, 2.6, 0.36, 8, '#1E293B');
      mb.addCylinder(x, y + 0.42, z, 1.9, 2.0, 0.24, 8, padCol || '#00F5FF', 0.85);
      mb.addTorus(x, y + 0.54, z, 2.0, 0.18, 10, 5, '#FDE047', 0.9);
      bouncePads.push({ x, y: y + 0.4, z, r: 2.35, power: power || 22.5 });
    }

    // NON-CLIMBABLE Smooth Perimeter Boundary Walls (по границам карты нельзя лазить!)
    function addNonClimbableBoundary(wallColN, wallColS, wallColW, wallColE, rimN, rimW, rimE, wallH) {
      const wallR = 86;
      const h = wallH || 28;
      // CRITICAL: climbable = false on all 4 outer map borders!
      addSolidBox(0, h * 0.5, -wallR, wallR * 2 + 8, h, 6, wallColN, 0, false);
      addSolidBox(0, h * 0.5, wallR, wallR * 2 + 8, h, 6, wallColS, 0, false);
      addSolidBox(-wallR, h * 0.5, 0, 6, h, wallR * 2 + 8, wallColW, 0, false);
      addSolidBox(wallR, h * 0.5, 0, 6, h, wallR * 2 + 8, wallColE, 0, false);
      // Decorative smooth border rims + glowing barrier stripes showing border cannot be climbed
      mb.addBox(0, h + 0.6, -wallR, wallR * 2 + 8, 1.4, 7.2, rimN);
      mb.addBox(0, h + 0.6, wallR, wallR * 2 + 8, 1.4, 7.2, rimN);
      mb.addBox(-wallR, h + 0.6, 0, 7.2, 1.4, wallR * 2 + 8, rimW, 0.3);
      mb.addBox(wallR, h + 0.6, 0, 7.2, 1.4, wallR * 2 + 8, rimE);
    }

    function addSkyClouds(sunCol, ringCol, cloudCol) {
      mb.addSphere(68, 72, -74, 11, 11, 11, 6, 9, sunCol || '#FEF08A', 0.98);
      mb.addTorus(68, 72, -74, 14.5, 0.9, 12, 5, ringCol || '#FBBF24', 0.75);
      const clouds = [
        [-45, 48, -42, 1.4], [24, 52, -48, 1.3], [-54, 46, 28, 1.2],
        [48, 50, 34, 1.5], [0, 56, 46, 1.35], [-18, 54, -12, 1.1]
      ];
      clouds.forEach(([cx, cy, cz, cs]) => {
        mb.addSphere(cx, cy, cz, 7.2 * cs, 2.8 * cs, 4.5 * cs, 4, 6, cloudCol || '#FFFFFF', 0.45);
        mb.addSphere(cx + 4.8 * cs, cy - 0.5 * cs, cz + 1.0 * cs, 5.2 * cs, 2.2 * cs, 3.8 * cs, 4, 6, '#F1F5F9', 0.4);
      });
    }

    return { mb, colliders, bouncePads, bananaSpawns, addSolidBox, addSolidCyl, addBouncePad, addNonClimbableBoundary, addSkyClouds };
  }

  /* ==================== MAP 1: FOREST & CANYON ==================== */
  function buildForestMap(renderer) {
    const ctx = createWorldCtx();
    const { mb, bananaSpawns, addSolidBox, addSolidCyl, addBouncePad, addNonClimbableBoundary, addSkyClouds } = ctx;

    mb.addBox(0, -1.2, 0, 224, 2.4, 224, '#15803D');
    const tileSz = 22;
    for (let gx = -4; gx <= 4; gx++) {
      for (let gz = -4; gz <= 4; gz++) {
        const cx = gx * tileSz, cz = gz * tileSz;
        let col = (gx + gz) % 2 === 0 ? '#22C55E' : '#16A34A';
        if (cx > 26) col = (gx + gz) % 2 === 0 ? '#D97706' : '#B45309';
        else if (cx < -28) col = (gx + gz) % 2 === 0 ? '#1E3A5F' : '#172554';
        else if (cz < -34) col = (gx + gz) % 2 === 0 ? '#34D399' : '#10B981';
        mb.addBox(cx, 0.04, cz, tileSz - 0.5, 0.12, tileSz - 0.5, col);
      }
    }

    // Waterfall Pond & Cliff
    mb.addBox(-8, 0.09, -46, 26, 0.1, 20, '#0EA5E9', 0.35);
    mb.addBox(-8, 0.12, -46, 20, 0.08, 14, '#38BDF8', 0.55);
    addSolidBox(-8, 11.0, -64, 24, 22, 10, '#475569', 0, true);
    mb.addBox(-8, 11.2, -58.7, 9.5, 21.5, 0.8, '#38BDF8', 0.72);
    mb.addBox(-8, 11.2, -58.4, 5.2, 21.5, 0.6, '#E0F2FE', 0.88);
    mb.addSphere(-8, 1.5, -56.4, 2.6, 1.6, 2.2, 4, 6, '#FFFFFF', 0.82);

    // Central Giant Stump Hub
    addSolidCyl(0, 4.5, 0, 7.2, 8.6, 9.0, 10, '#78350F', 0, true);
    mb.addTorus(0, 9.1, 0, 7.4, 0.48, 12, 5, '#92400E');
    addSolidCyl(0, 9.25, 0, 8.2, 7.8, 0.55, 10, '#B45309', 0, true);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addSolidCyl(Math.cos(a) * 6.4, 12.6, Math.sin(a) * 6.4, 0.52, 0.62, 6.6, 6, '#92400E', 0, true);
    }
    addSolidCyl(0, 16.1, 0, 9.0, 8.4, 0.7, 10, '#16A34A', 0, true);
    mb.addSphere(0, 18.8, 0, 8.8, 3.6, 8.8, 5, 8, '#22C55E');
    addSolidBox(0, 1.4, 10.2, 5.2, 0.7, 4.2, '#A16207', 0, true);
    addSolidBox(4.8, 3.4, 8.4, 4.6, 0.7, 4.2, '#A16207', 0, true);
    addSolidBox(8.6, 5.6, 4.2, 4.2, 0.7, 4.8, '#A16207', 0, true);
    addSolidBox(8.8, 7.6, -1.6, 4.2, 0.7, 4.8, '#A16207', 0, true);
    mb.addOctahedron(0, 22.8, 0, 1.4, 2.1, 1.4, '#FDE047', 0.92);
    addBouncePad(-10.5, 0.1, 7.5, 22);
    bananaSpawns.push([0, 10.6, 0], [0, 17.4, 0]);

    // Climbable Redwood & Sakura Trees
    function addClimbableTree(x, z, h, trunkR, canopyCol1, canopyCol2, branchDirs) {
      addSolidCyl(x, h * 0.5, z, trunkR * 0.76, trunkR * 1.08, h, 8, '#6B3A1E', 0, true);
      (branchDirs || [0, 2.1, 4.2]).forEach((ang, idx) => {
        const by = Math.min(h - 2.2, 4.6 + idx * 3.6);
        const len = 4.6 + (idx % 2) * 1.6;
        const bx = x + Math.cos(ang) * (trunkR + len * 0.45);
        const bz = z + Math.sin(ang) * (trunkR + len * 0.45);
        addSolidBox(bx, by, bz, Math.max(2.2, Math.abs(Math.cos(ang)) * len + 1.8), 0.9, Math.max(2.2, Math.abs(Math.sin(ang)) * len + 1.8), '#854D0E', 0, true);
        if (idx === 1) bananaSpawns.push([bx, by + 1.6, bz]);
      });
      addSolidCyl(x, h + 0.3, z, trunkR * 2.5, trunkR * 2.0, 0.8, 8, canopyCol1, 0, true);
      mb.addSphere(x, h + 2.4, z, trunkR * 3.1, 2.5, trunkR * 3.1, 4, 7, canopyCol1);
      mb.addSphere(x + trunkR * 1.6, h + 1.6, z + trunkR * 1.1, trunkR * 2.0, 1.8, trunkR * 2.0, 4, 6, canopyCol2);
      bananaSpawns.push([x, h + 1.8, z]);
    }
    [
      [-18, 20, 14, 1.85, '#22C55E', '#4ADE80', [0.3, 2.5, 4.8]],
      [18, 22, 15, 1.95, '#16A34A', '#4ADE80', [1.1, 3.2, 5.2]],
      [-24, -4, 16, 2.05, '#22C55E', '#86EFAC', [0.0, 2.2, 4.4]],
      [22, -12, 15, 1.9, '#15803D', '#4ADE80', [0.6, 2.9, 5.1]],
      [-14, -26, 17, 2.1, '#10B981', '#34D399', [1.4, 3.6, 5.5]],
      [14, -30, 14, 1.8, '#22C55E', '#4ADE80', [0.2, 2.4, 4.6]],
      [-4, 36, 16, 2.0, '#16A34A', '#4ADE80', [0.8, 3.0, 5.0]],
      [-28, 36, 15, 1.85, '#22C55E', '#86EFAC', [1.2, 3.4]],
      [28, 38, 14, 1.85, '#F472B6', '#FBCFE8', [0.4, 2.8]],
      [2, -40, 15, 1.9, '#F472B6', '#FCE7F3', [0.9, 3.1]],
      [-36, 18, 14, 1.75, '#10B981', '#6EE7B7', [0.5, 3.1]],
      [34, 14, 13, 1.7, '#22C55E', '#4ADE80', [1.7, 4.2]]
    ].forEach(t => addClimbableTree(t[0], t[1], t[2], t[3], t[4], t[5], t[6]));

    // Suspension Bridges
    addSolidBox(-9, 9.0, 10, 12, 0.55, 2.8, '#B45309', 0, true);
    addSolidBox(9, 9.2, 11, 12, 0.55, 2.8, '#B45309', 0, true);
    addSolidBox(-12, 9.0, -3, 14, 0.55, 2.6, '#B45309', 0, true);
    addSolidBox(11, 9.1, -6, 14, 0.55, 2.6, '#B45309', 0, true);

    // East Red-Rock Canyon Pinch Walls & Mesas
    addSolidBox(48, 11.0, -4, 3.2, 22.0, 18.0, '#C2410C', 0, true);
    addSolidBox(58, 11.0, -4, 3.2, 22.0, 18.0, '#EA580C', 0, true);
    addSolidBox(53, 22.2, -4, 13.5, 0.9, 8.5, '#F59E0B', 0.2, true);
    bananaSpawns.push([53, 23.8, -4]);
    addSolidBox(44, 4.5, 24, 12, 9.0, 12, '#B45309', 0, true);
    addSolidBox(56, 8.0, 26, 12, 16.0, 12, '#C2410C', 0, true);
    addSolidBox(66, 11.5, 16, 11, 23.0, 11, '#9A3412', 0, true);
    addSolidBox(52, 6.5, -28, 14, 13.0, 11, '#D97706', 0, true);
    addBouncePad(39, 0.1, 14, 24);
    addBouncePad(56, 16.0, 26, 23);
    bananaSpawns.push([44, 10.3, 24], [66, 24.3, 16], [52, 14.3, -28]);

    // West Crystal Cavern Pillars
    [
      [-46, -18, 14, 2.4, '#38BDF8', '#00F5FF'],
      [-58, -6, 19, 2.8, '#A855F7', '#E879F9'],
      [-48, 10, 15, 2.5, '#22D3EE', '#7DD3FC'],
      [-64, 14, 21, 3.0, '#7C3AED', '#F0ABFC'],
      [-56, -32, 17, 2.6, '#0EA5E9', '#38BDF8']
    ].forEach(([cx, cz, ch, cr, cMain, cGlow]) => {
      addSolidCyl(cx, ch * 0.5, cz, cr * 0.88, cr * 1.12, ch, 6, cMain, 0.35, true);
      mb.addOctahedron(cx, ch + 1.9, cz, cr * 0.9, 2.4, cr * 0.9, cGlow, 0.88);
      bananaSpawns.push([cx, ch + 1.2, cz]);
    });
    addSolidBox(-52, 12.0, -12, 15, 0.8, 3.6, '#38BDF8', 0.45, true);
    addSolidBox(-56, 16.0, 4, 16, 0.8, 3.6, '#C084FC', 0.45, true);
    addBouncePad(-42, 0.1, -4, 24);

    // Floating Sky Islands
    [
      [0, 24.5, -24, 9.5, '#4ADE80', '#FDE047'],
      [26, 26.5, 8, 8.5, '#38BDF8', '#E879F9'],
      [-26, 25.5, 14, 8.5, '#F472B6', '#FDE047'],
      [0, 29.0, 26, 10.0, '#A855F7', '#00F5FF']
    ].forEach(([sx, sy, sz, sr, topCol, ringCol]) => {
      addSolidCyl(sx, sy, sz, sr, sr * 0.82, 1.6, 9, topCol, 0.18, true);
      mb.addTorus(sx, sy + 0.85, sz, sr * 0.96, 0.24, 10, 5, ringCol, 0.85);
      bananaSpawns.push([sx, sy + 2.2, sz]);
    });
    addSolidBox(13, 25.2, -8, 16, 0.6, 2.8, '#FDE047', 0.45, true);
    addSolidBox(-13, 24.8, -5, 16, 0.6, 2.8, '#38BDF8', 0.45, true);

    addNonClimbableBoundary('#334155', '#334155', '#1E293B', '#7C2D12', '#16A34A', '#38BDF8', '#EA580C', 28);
    addSkyClouds('#FEF08A', '#FBBF24', '#FFFFFF');
    return { id: 'forest', mesh: mb.build(renderer), colliders: ctx.colliders, bouncePads: ctx.bouncePads, bananaSpawns };
  }

  /* ==================== MAP 2: ICE MOUNTAINS (ЛЕДЯНЫЕ ГОРЫ) ==================== */
  function buildMountainsMap(renderer) {
    const ctx = createWorldCtx();
    const { mb, bananaSpawns, addSolidBox, addSolidCyl, addBouncePad, addNonClimbableBoundary, addSkyClouds } = ctx;

    // Snowy Glacier Valley Floor
    mb.addBox(0, -1.2, 0, 224, 2.4, 224, '#CBD5E1');
    const tileSz = 22;
    for (let gx = -4; gx <= 4; gx++) {
      for (let gz = -4; gz <= 4; gz++) {
        const isIce = Math.abs(gx) <= 1 && Math.abs(gz) <= 2;
        const col = isIce ? ((gx + gz) % 2 === 0 ? '#7DD3FC' : '#38BDF8') : ((gx + gz) % 2 === 0 ? '#F8FAFC' : '#E2E8F0');
        mb.addBox(gx * tileSz, 0.04, gz * tileSz, tileSz - 0.5, 0.12, tileSz - 0.5, col, isIce ? 0.18 : 0);
      }
    }

    // Central Giant Glacier Spire & Ski-Lodge Tower
    addSolidCyl(0, 6.0, 0, 6.2, 9.5, 12.0, 8, '#38BDF8', 0.22, true);
    addSolidCyl(0, 12.4, 0, 7.8, 7.2, 0.9, 8, '#F8FAFC', 0.1, true);
    addSolidCyl(0, 17.5, 0, 3.8, 5.2, 9.5, 8, '#0EA5E9', 0.35, true);
    addSolidCyl(0, 22.6, 0, 6.5, 5.8, 0.9, 8, '#E0F2FE', 0.25, true);
    mb.addOctahedron(0, 26.8, 0, 2.1, 3.4, 2.1, '#67E8F9', 0.95);
    mb.addTorus(0, 26.5, 0, 4.2, 0.26, 12, 5, '#A855F7', 0.9);
    bananaSpawns.push([0, 13.8, 0], [0, 24.0, 0]);

    // Twin Stepped Ice Ski Ramps & Glacier Walls
    for (let s = 0; s < 5; s++) {
      addSolidBox(-18 - s * 7.5, 2.2 + s * 3.4, -12, 7.2, 4.4 + s * 6.8, 12, s % 2 === 0 ? '#E0F2FE' : '#BAE6FD', 0.12, true);
      addSolidBox(18 + s * 7.5, 2.2 + s * 3.4, -12, 7.2, 4.4 + s * 6.8, 12, s % 2 === 0 ? '#7DD3FC' : '#38BDF8', 0.18, true);
      if (s >= 2) {
        bananaSpawns.push([-18 - s * 7.5, 5.6 + s * 6.8, -12]);
        bananaSpawns.push([18 + s * 7.5, 5.6 + s * 6.8, -12]);
      }
    }

    // Ice Pinch-Climb Chimney Towers (South-East & South-West)
    addSolidBox(34, 12.0, 26, 3.6, 24.0, 16.0, '#0284C7', 0.25, true);
    addSolidBox(44, 12.0, 26, 3.6, 24.0, 16.0, '#38BDF8', 0.3, true);
    addSolidBox(39, 24.3, 26, 14.0, 1.0, 9.0, '#E0F2FE', 0.2, true);
    bananaSpawns.push([39, 26.0, 26]);

    addSolidBox(-34, 11.0, 24, 3.6, 22.0, 16.0, '#0369A1', 0.25, true);
    addSolidBox(-44, 11.0, 24, 3.6, 22.0, 16.0, '#7DD3FC', 0.3, true);
    addSolidBox(-39, 22.3, 24, 14.0, 1.0, 9.0, '#F8FAFC', 0.2, true);
    bananaSpawns.push([-39, 24.0, 24]);

    // Climbable Snow-Covered Pine Trees
    [
      [-20, 16, 15], [20, 16, 16], [-16, -34, 17], [16, -34, 16],
      [-52, -2, 18], [52, -2, 17], [0, 42, 16], [-28, 48, 15],
      [28, 48, 15], [0, -48, 19], [-46, -42, 16], [46, -42, 16]
    ].forEach(([tx, tz, th]) => {
      addSolidCyl(tx, th * 0.5, tz, 1.4, 1.9, th, 7, '#475569', 0, true);
      addSolidCyl(tx, th * 0.45, tz, 3.4, 4.6, 1.2, 7, '#0F766E', 0, true);
      addSolidCyl(tx, th * 0.72, tz, 2.8, 3.8, 1.2, 7, '#14B8A6', 0, true);
      addSolidCyl(tx, th + 0.3, tz, 2.6, 3.4, 1.1, 7, '#F8FAFC', 0.15, true);
      mb.addCylinder(tx, th + 2.8, tz, 0.1, 3.0, 4.2, 7, '#E0F2FE', 0.18);
      bananaSpawns.push([tx, th + 2.0, tz]);
    });

    // Frozen Bridges & High Aurora Sky-Peaks
    addSolidBox(0, 12.2, 14, 3.4, 0.8, 22, '#BAE6FD', 0.25, true);
    addSolidBox(-20, 12.2, 0, 26, 0.8, 3.4, '#7DD3FC', 0.3, true);
    addSolidBox(20, 12.2, 0, 26, 0.8, 3.4, '#7DD3FC', 0.3, true);

    [[-24, 26.0, -32, 9.0], [24, 27.0, -32, 9.0], [0, 29.0, 28, 10.0]].forEach(([sx, sy, sz, sr]) => {
      addSolidCyl(sx, sy, sz, sr, sr * 0.75, 1.8, 8, '#E0F2FE', 0.25, true);
      mb.addTorus(sx, sy + 1.0, sz, sr * 0.92, 0.22, 10, 5, '#67E8F9', 0.9);
      bananaSpawns.push([sx, sy + 2.4, sz]);
    });

    // Geyser Bounce Pads
    addBouncePad(-12, 0.1, 12, 25, '#67E8F9');
    addBouncePad(12, 0.1, 12, 25, '#67E8F9');
    addBouncePad(0, 0.1, -24, 26, '#A855F7');
    addBouncePad(46, 0.1, 8, 25, '#38BDF8');
    addBouncePad(-46, 0.1, 8, 25, '#38BDF8');

    addNonClimbableBoundary('#1E3A8A', '#1E3A8A', '#0F172A', '#0F172A', '#E0F2FE', '#67E8F9', '#67E8F9', 30);
    addSkyClouds('#E0F2FE', '#67E8F9', '#F8FAFC');
    return { id: 'mountains', mesh: mb.build(renderer), colliders: ctx.colliders, bouncePads: ctx.bouncePads, bananaSpawns };
  }

  /* ==================== MAP 3: NEON CYBER CITY (НЕОН СИТИ) ==================== */
  function buildCityMap(renderer) {
    const ctx = createWorldCtx();
    const { mb, bananaSpawns, addSolidBox, addSolidCyl, addBouncePad, addNonClimbableBoundary, addSkyClouds } = ctx;

    // Futuristic Cyber Street Grid
    mb.addBox(0, -1.2, 0, 224, 2.4, 224, '#0F172A');
    const tileSz = 22;
    for (let gx = -4; gx <= 4; gx++) {
      for (let gz = -4; gz <= 4; gz++) {
        const road = gx === 0 || gz === 0;
        const col = road ? '#1E293B' : ((gx + gz) % 2 === 0 ? '#1E1B4B' : '#312E81');
        mb.addBox(gx * tileSz, 0.04, gz * tileSz, tileSz - 0.8, 0.12, tileSz - 0.8, col, road ? 0.05 : 0.12);
      }
    }
    // Glowing Neon Road Stripes
    mb.addBox(0, 0.12, 0, 1.4, 0.06, 164, '#00F5FF', 0.85);
    mb.addBox(0, 0.12, 0, 164, 0.06, 1.4, '#E879F9', 0.85);

    // Central Holographic Spire Tower (Climbable to y = 26!)
    addSolidCyl(0, 13.0, 0, 5.2, 6.4, 26.0, 8, '#1E1B4B', 0.15, true);
    for (let h = 4; h <= 24; h += 5) {
      mb.addTorus(0, h, 0, 6.2, 0.24, 12, 5, h % 10 === 4 ? '#00F5FF' : '#E879F9', 0.92);
    }
    addSolidCyl(0, 26.4, 0, 7.6, 6.6, 0.9, 8, '#38BDF8', 0.45, true);
    mb.addOctahedron(0, 30.8, 0, 2.2, 3.2, 2.2, '#FDE047', 0.96);
    bananaSpawns.push([0, 28.0, 0]);

    // 10 Climbable Neon Skyscrapers with Glowing Windows & Rooftop Platforms
    const towers = [
      [-24, -22, 12, 18, 12, '#0284C7', '#00F5FF'],
      [24, -22, 12, 21, 12, '#7C3AED', '#E879F9'],
      [-24, 24, 12, 16, 12, '#0F766E', '#4ADE80'],
      [24, 24, 12, 19, 12, '#BE185D', '#F472B6'],
      [-52, -16, 14, 24, 14, '#1D4ED8', '#38BDF8'],
      [52, -16, 14, 22, 14, '#9333EA', '#FDE047'],
      [-52, 22, 14, 20, 14, '#0E7490', '#22D3EE'],
      [52, 22, 14, 25, 14, '#A21CAF', '#F0ABFC'],
      [0, -48, 16, 22, 12, '#312E81', '#00F5FF'],
      [0, 48, 16, 18, 12, '#3B0764', '#E879F9']
    ];
    towers.forEach(([x, z, sx, sy, sz, baseCol, neonCol]) => {
      addSolidBox(x, sy * 0.5, z, sx, sy, sz, baseCol, 0.12, true);
      // Glowing rooftop rim + window bands
      mb.addBox(x, sy + 0.35, z, sx + 0.6, 0.7, sz + 0.6, neonCol, 0.82);
      for (let wy = 4; wy < sy - 2; wy += 4.5) {
        mb.addBox(x, wy, z, sx + 0.3, 0.65, sz + 0.3, neonCol, 0.75);
      }
      bananaSpawns.push([x, sy + 1.9, z]);
    });

    // High-Altitude Neon Skywalks & Rooftop Bridges!
    addSolidBox(0, 18.0, -22, 38, 0.8, 3.6, '#00F5FF', 0.55, true);
    addSolidBox(0, 16.0, 24, 38, 0.8, 3.6, '#E879F9', 0.55, true);
    addSolidBox(-24, 16.0, 0, 3.6, 0.8, 38, '#4ADE80', 0.55, true);
    addSolidBox(24, 19.0, 0, 3.6, 0.8, 38, '#FDE047', 0.55, true);
    addSolidBox(-38, 20.0, 22, 18, 0.8, 3.4, '#38BDF8', 0.5, true);
    addSolidBox(38, 22.0, -16, 18, 0.8, 3.4, '#F472B6', 0.5, true);

    // Street-level Cyber Bounce Pads
    addBouncePad(-12, 0.1, 12, 25, '#00F5FF');
    addBouncePad(12, 0.1, 12, 25, '#E879F9');
    addBouncePad(-12, 0.1, -12, 25, '#4ADE80');
    addBouncePad(12, 0.1, -12, 25, '#FDE047');
    addBouncePad(-38, 0.1, 0, 26, '#00F5FF');
    addBouncePad(38, 0.1, 0, 26, '#E879F9');

    addNonClimbableBoundary('#0F172A', '#0F172A', '#1E1B4B', '#1E1B4B', '#00F5FF', '#E879F9', '#E879F9', 30);
    addSkyClouds('#E879F9', '#00F5FF', '#C4B5FD');
    return { id: 'city', mesh: mb.build(renderer), colliders: ctx.colliders, bouncePads: ctx.bouncePads, bananaSpawns };
  }

  /* ==================== MAP 4: VOLCANO TEMPLE (ВУЛКАН ХРАМ) ==================== */
  function buildVolcanoMap(renderer) {
    const ctx = createWorldCtx();
    const { mb, bananaSpawns, addSolidBox, addSolidCyl, addBouncePad, addNonClimbableBoundary, addSkyClouds } = ctx;

    // Dark Obsidian Floor + Glowing Magma River Channels
    mb.addBox(0, -1.2, 0, 224, 2.4, 224, '#1C1917');
    const tileSz = 22;
    for (let gx = -4; gx <= 4; gx++) {
      for (let gz = -4; gz <= 4; gz++) {
        const isLavaStrip = Math.abs(gx) === 2 || Math.abs(gz) === 2;
        const col = isLavaStrip ? '#EA580C' : ((gx + gz) % 2 === 0 ? '#292524' : '#44403C');
        mb.addBox(gx * tileSz, 0.04, gz * tileSz, tileSz - 0.6, 0.12, tileSz - 0.6, col, isLavaStrip ? 0.62 : 0);
      }
    }

    // Central Stepped Obsidian Temple Pyramid (Climbable up to Golden Altar y=20!)
    addSolidBox(0, 2.5, 0, 24, 5.0, 24, '#292524', 0, true);
    addSolidBox(0, 7.5, 0, 17, 5.0, 17, '#44403C', 0, true);
    addSolidBox(0, 12.5, 0, 11, 5.0, 11, '#7C2D12', 0.15, true);
    addSolidBox(0, 17.5, 0, 6.5, 5.0, 6.5, '#B45309', 0.25, true);
    mb.addTorus(0, 20.6, 0, 4.4, 0.3, 12, 5, '#FACC15', 0.92);
    mb.addOctahedron(0, 23.5, 0, 1.8, 2.6, 1.8, '#F97316', 0.96);
    bananaSpawns.push([0, 21.6, 0], [9, 6.4, 9], [-9, 6.4, -9]);

    // 8 Tall Climbable Basalt & Magma Spires
    const spires = [
      [-30, -28, 20, 3.2], [30, -28, 22, 3.2], [-30, 28, 19, 3.0], [30, 28, 21, 3.0],
      [-56, 0, 24, 3.6], [56, 0, 24, 3.6], [0, -56, 25, 3.8], [0, 54, 21, 3.4]
    ];
    spires.forEach(([x, z, h, r]) => {
      addSolidCyl(x, h * 0.5, z, r * 0.78, r * 1.15, h, 6, '#292524', 0, true);
      mb.addTorus(x, h * 0.55, z, r * 1.08, 0.24, 10, 5, '#F97316', 0.88);
      addSolidCyl(x, h + 0.4, z, r * 1.25, r * 0.95, 0.9, 6, '#F59E0B', 0.35, true);
      bananaSpawns.push([x, h + 2.0, z]);
    });

    // Twin Volcanic Pinch-Climb Walls
    addSolidBox(-42, 11.5, -18, 3.4, 23.0, 16.0, '#7F1D1D', 0.18, true);
    addSolidBox(-32, 11.5, -18, 3.4, 23.0, 16.0, '#991B1B', 0.18, true);
    addSolidBox(-37, 23.2, -18, 14.0, 0.9, 8.0, '#F59E0B', 0.35, true);
    bananaSpawns.push([-37, 24.8, -18]);

    addSolidBox(42, 11.5, 18, 3.4, 23.0, 16.0, '#7F1D1D', 0.18, true);
    addSolidBox(32, 11.5, 18, 3.4, 23.0, 16.0, '#991B1B', 0.18, true);
    addSolidBox(37, 23.2, 18, 14.0, 0.9, 8.0, '#FACC15', 0.35, true);
    bananaSpawns.push([37, 24.8, 18]);

    // Suspended Ancient Stone Bridges
    addSolidBox(0, 15.2, -28, 54, 0.85, 3.4, '#78350F', 0.12, true);
    addSolidBox(0, 15.2, 28, 54, 0.85, 3.4, '#78350F', 0.12, true);
    addSolidBox(-28, 15.2, 0, 3.4, 0.85, 50, '#92400E', 0.12, true);
    addSolidBox(28, 15.2, 0, 3.4, 0.85, 50, '#92400E', 0.12, true);

    // Magma Vent Bounce Pads
    addBouncePad(-16, 0.1, 16, 25, '#F97316');
    addBouncePad(16, 0.1, 16, 25, '#F97316');
    addBouncePad(-16, 0.1, -16, 25, '#FACC15');
    addBouncePad(16, 0.1, -16, 25, '#FACC15');

    addNonClimbableBoundary('#1C1917', '#1C1917', '#450A0A', '#450A0A', '#EA580C', '#F97316', '#F97316', 30);
    addSkyClouds('#F97316', '#FACC15', '#FED7AA');
    return { id: 'volcano', mesh: mb.build(renderer), colliders: ctx.colliders, bouncePads: ctx.bouncePads, bananaSpawns };
  }

  function buildWorld(renderer, mapId) {
    if (renderer && renderer.setAtmosphere) {
      if (mapId === 'mountains') {
        renderer.setAtmosphere({
          skyTop: '#2563EB', skyMid: '#7DD3FC', skyBot: '#E0F2FE', fogColor: '#D6ECFA',
          sunDir: [0.5, 0.8, 0.3], sunColor: '#FFF3C9', sunI: 1.18,
          fogNear: 130, fogFar: 560, fogMax: 0.7, cloudColor: '#FFFFFF', cloudAmt: 0.5,
          stars: 0.0, exposure: 1.0, saturation: 1.1, detail: 0.5
        });
      } else if (mapId === 'city') {
        renderer.setAtmosphere({
          skyTop: '#312E81', skyMid: '#7C5CBF', skyBot: '#FFB36B', fogColor: '#C99B8A',
          sunDir: [0.72, 0.34, 0.3], sunColor: '#FFB37A', sunI: 1.05,
          fogNear: 80, fogFar: 360, fogMax: 0.72, cloudColor: '#E8C8E8', cloudAmt: 0.3,
          stars: 0.25, exposure: 1.0, saturation: 1.14, detail: 0.55
        });
      } else if (mapId === 'volcano') {
        renderer.setAtmosphere({
          skyTop: '#3B1D2E', skyMid: '#7A2E3F', skyBot: '#FF8C4A', fogColor: '#8A4A3A',
          sunDir: [0.6, 0.45, 0.35], sunColor: '#FFB37A', sunI: 0.85,
          fogNear: 50, fogFar: 260, fogMax: 0.78, cloudColor: '#9A6A5E', cloudAmt: 0.12,
          stars: 0.35, exposure: 0.98, saturation: 1.08, detail: 0.6
        });
      } else {
        renderer.setAtmosphere({
          skyTop: '#2E7DE0', skyMid: '#6FC3FF', skyBot: '#D8F3DC', fogColor: '#BFE8D8',
          sunDir: [0.5, 0.82, 0.3], sunColor: '#FFF1C4', sunI: 1.15,
          fogNear: 110, fogFar: 440, fogMax: 0.7, cloudColor: '#FFFFFF', cloudAmt: 0.52,
          stars: 0.0, exposure: 1.01, saturation: 1.13, detail: 0.5
        });
      }
    }
    if (mapId === 'mountains') return buildMountainsMap(renderer);
    if (mapId === 'city') return buildCityMap(renderer);
    if (mapId === 'volcano') return buildVolcanoMap(renderer);
    return buildForestMap(renderer);
  }

  /* ==================== HIGH-DETAIL SCULPTED 3D GORILLA CHARACTER RIG ==================== */
  function buildGorillaRig(renderer, skinObj, hatId, isLava) {
    const skin = skinObj || SKINS[0];
    const furCol = isLava ? '#FF4500' : skin.fur;
    const bellyCol = isLava ? '#FACC15' : skin.belly;
    const faceCol = isLava ? '#FEF08A' : skin.face;
    const accentCol = isLava ? '#FFFFFF' : skin.accent;
    const glow = isLava ? 0.62 : (skin.neonMode > 0 ? 0.45 : 0.06);
    const furNeon = (isLava || skin.neonMode === 2) ? 1 : 0;
    const accentNeon = (isLava || skin.neonMode > 0) ? 1 : 0;

    const mbBody = new MeshBuilder();
    mbBody.addSphere(0, 1.05, 0, 0.74, 0.72, 0.62, 8, 12, furCol, glow * 0.5, furNeon);
    mbBody.addSphere(0, 0.52, -0.04, 0.56, 0.42, 0.48, 7, 10, furCol, glow * 0.4, furNeon);
    mbBody.addSphere(0, 1.08, 0.34, 0.54, 0.48, 0.34, 7, 10, bellyCol, glow * 0.75, accentNeon);
    // Back & shoulder markings so skin colors/glow are unmistakable from 3rd-person rear view
    mbBody.addSphere(0, 1.24, -0.44, 0.48, 0.46, 0.30, 6, 8, furCol, glow * 0.3, furNeon);
    mbBody.addBox(0, 1.18, -0.58, 0.30, 0.62, 0.16, bellyCol, Math.max(0.18, glow * 0.8), accentNeon);
    mbBody.addBox(0, 1.20, -0.63, 0.14, 0.54, 0.10, accentCol, 0.78, accentNeon);
    mbBody.addSphere(-0.74, 1.32, 0.02, 0.35, 0.33, 0.33, 6, 8, furCol, glow * 0.5, furNeon);
    mbBody.addSphere(0.74, 1.32, 0.02, 0.35, 0.33, 0.33, 6, 8, furCol, glow * 0.5, furNeon);
    mbBody.addTorus(-0.74, 1.34, 0.02, 0.30, 0.06, 10, 5, accentCol, 0.75, accentNeon);
    mbBody.addTorus(0.74, 1.34, 0.02, 0.30, 0.06, 10, 5, accentCol, 0.75, accentNeon);
    if (skin.neonMode > 0 || isLava) {
      mbBody.addTorus(0, 1.32, 0, 0.68, 0.07, 14, 5, accentCol, 0.88, 1);
    }

    mbBody.addSphere(0, 1.92, 0.08, 0.54, 0.52, 0.52, 8, 12, furCol, glow * 0.55, furNeon);
    mbBody.addSphere(0, 2.24, -0.02, 0.36, 0.28, 0.38, 6, 8, furCol, glow * 0.5, furNeon);
    mbBody.addBox(0, 2.04, 0.46, 0.66, 0.16, 0.24, furCol, glow * 0.5, furNeon);
    mbBody.addSphere(0, 1.82, 0.44, 0.42, 0.32, 0.30, 7, 10, faceCol, glow * 0.35, furNeon);
    mbBody.addSphere(0, 1.72, 0.60, 0.32, 0.20, 0.22, 6, 8, faceCol, glow * 0.35, furNeon);
    mbBody.addSphere(-0.10, 1.80, 0.74, 0.055, 0.045, 0.04, 4, 6, '#1E1B4B');
    mbBody.addSphere(0.10, 1.80, 0.74, 0.055, 0.045, 0.04, 4, 6, '#1E1B4B');
    mbBody.addBox(0, 1.66, 0.76, 0.28, 0.05, 0.06, '#1E1B4B');

    const eyeCol = isLava ? '#FFFFFF' : '#0F172A';
    const irisCol = isLava ? '#FDE047' : accentCol;
    mbBody.addSphere(-0.19, 1.96, 0.54, 0.10, 0.10, 0.08, 6, 8, '#FFFFFF', 0.4);
    mbBody.addSphere(0.19, 1.96, 0.54, 0.10, 0.10, 0.08, 6, 8, '#FFFFFF', 0.4);
    mbBody.addSphere(-0.19, 1.96, 0.60, 0.062, 0.062, 0.05, 5, 7, eyeCol, isLava ? 0.9 : 0);
    mbBody.addSphere(0.19, 1.96, 0.60, 0.062, 0.062, 0.05, 5, 7, eyeCol, isLava ? 0.9 : 0);
    mbBody.addSphere(-0.17, 1.98, 0.63, 0.025, 0.025, 0.025, 4, 6, irisCol, 0.9, accentNeon);
    mbBody.addSphere(0.21, 1.98, 0.63, 0.025, 0.025, 0.025, 4, 6, irisCol, 0.9, accentNeon);
    mbBody.addSphere(-0.54, 1.94, 0.06, 0.14, 0.18, 0.12, 5, 7, faceCol, glow * 0.2);
    mbBody.addSphere(0.54, 1.94, 0.06, 0.14, 0.18, 0.12, 5, 7, faceCol, glow * 0.2);

    // 3D Hats & Decorations (boldly sculpted for 360-degree 3rd-person visibility)
    if (hatId === 'crown') {
      mbBody.addCylinder(0, 2.60, 0.03, 0.44, 0.37, 0.28, 12, '#FACC15', 0.82);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        mbBody.addOctahedron(Math.cos(a) * 0.36, 2.90, 0.03 + Math.sin(a) * 0.36, 0.11, 0.22, 0.11, '#FEF08A', 0.95);
      }
      mbBody.addOctahedron(0, 2.60, 0.44, 0.09, 0.12, 0.09, '#EF4444', 0.92);
      mbBody.addOctahedron(0, 2.60, -0.39, 0.09, 0.12, 0.09, '#EF4444', 0.92);
    } else if (hatId === 'tophat') {
      mbBody.addCylinder(0, 2.52, 0.02, 0.66, 0.66, 0.10, 12, '#0F172A', 0.18);
      mbBody.addCylinder(0, 2.92, 0.02, 0.42, 0.39, 0.72, 12, '#1E293B', 0.20);
      mbBody.addCylinder(0, 2.65, 0.02, 0.43, 0.43, 0.15, 12, '#EF4444', 0.55);
    } else if (hatId === 'cowboy') {
      mbBody.addCylinder(0, 2.50, 0.03, 0.80, 0.76, 0.09, 14, '#B45309', 0.20);
      mbBody.addSphere(0, 2.74, 0.03, 0.42, 0.31, 0.46, 7, 10, '#92400E', 0.16);
      mbBody.addCylinder(0, 2.58, 0.03, 0.45, 0.45, 0.10, 12, '#FDE047', 0.60);
    } else if (hatId === 'bandana') {
      mbBody.addTorus(0, 2.18, 0.06, 0.58, 0.105, 16, 6, '#EF4444', 0.62);
      mbBody.addBox(0, 2.18, 0.63, 0.30, 0.16, 0.07, '#E2E8F0', 0.50);
      mbBody.addSphere(0, 2.15, -0.58, 0.16, 0.14, 0.14, 5, 7, '#DC2626', 0.55);
      mbBody.addBox(-0.18, 1.98, -0.66, 0.17, 0.66, 0.10, '#DC2626', 0.55);
      mbBody.addBox(0.18, 1.92, -0.68, 0.17, 0.72, 0.10, '#EF4444', 0.55);
    } else if (hatId === 'horns') {
      mbBody.addCapsule(-0.34, 2.34, 0.10, -0.68, 3.06, -0.05, 0.16, 0.035, 8, '#DC2626', 0.85);
      mbBody.addCapsule(0.34, 2.34, 0.10, 0.68, 3.06, -0.05, 0.16, 0.035, 8, '#DC2626', 0.85);
    } else if (hatId === 'halo') {
      mbBody.addTorus(0, 2.94, 0.02, 0.56, 0.10, 18, 7, '#FEF08A', 0.98);
    } else if (hatId === 'astro') {
      // Open-face helmet shell + glowing visor rim + antenna + back jetpack tank (visible 360°)
      mbBody.addTorus(0, 1.52, 0.06, 0.60, 0.11, 14, 6, '#E2E8F0', 0.40);
      mbBody.addSphere(0, 2.04, -0.14, 0.64, 0.62, 0.56, 7, 10, '#F8FAFC', 0.30);
      mbBody.addSphere(-0.58, 1.98, 0.08, 0.17, 0.24, 0.24, 6, 8, '#38BDF8', 0.82);
      mbBody.addSphere(0.58, 1.98, 0.08, 0.17, 0.24, 0.24, 6, 8, '#38BDF8', 0.82);
      mbBody.addTorus(0, 2.24, 0.12, 0.56, 0.08, 14, 6, '#38BDF8', 0.90);
      mbBody.addCapsule(0.44, 2.48, -0.10, 0.50, 3.04, -0.12, 0.04, 0.03, 5, '#CBD5E1', 0.35);
      mbBody.addSphere(0.50, 3.08, -0.12, 0.095, 0.095, 0.095, 5, 7, '#00F5FF', 0.98);
      mbBody.addBox(0, 1.24, -0.68, 0.66, 0.72, 0.32, '#E2E8F0', 0.30);
      mbBody.addCylinder(-0.18, 0.96, -0.74, 0.13, 0.15, 0.42, 8, '#38BDF8', 0.90);
      mbBody.addCylinder(0.18, 0.96, -0.74, 0.13, 0.15, 0.42, 8, '#38BDF8', 0.90);
    }

    function buildArm(side) {
      const mbArm = new MeshBuilder();
      mbArm.addCapsule(0, 0, 0, side * 0.18, -0.66, 0.14, 0.22, 0.20, 7, furCol, glow * 0.5, furNeon);
      mbArm.addCapsule(side * 0.18, -0.66, 0.14, side * 0.12, -1.32, 0.26, 0.21, 0.22, 7, furCol, glow * 0.55, furNeon);
      mbArm.addSphere(side * 0.12, -1.40, 0.30, 0.24, 0.21, 0.26, 6, 8, faceCol, glow * 0.4, furNeon);
      mbArm.addSphere(-side * 0.06, -1.36, 0.42, 0.11, 0.09, 0.13, 4, 6, faceCol, glow * 0.4, furNeon);
      mbArm.addTorus(side * 0.14, -1.16, 0.23, 0.23, 0.065, 10, 5, accentCol, 0.85, accentNeon);
      return mbArm.build(renderer);
    }

    function buildFpHand(side) {
      const mbFp = new MeshBuilder();
      const fpGlow = Math.max(0.20, glow * 0.70);
      const palmGlow = Math.max(0.24, glow * 0.60);
      mbFp.addCapsule(-side * 0.24, -0.26, -0.52, 0, -0.01, 0.24, 0.18, 0.15, 7, furCol, fpGlow, furNeon);
      mbFp.addSphere(-side * 0.05, -0.03, 0.14, 0.155, 0.135, 0.17, 5, 7, furCol, fpGlow, furNeon);
      mbFp.addTorus(0, 0.0, 0.24, 0.16, 0.048, 12, 5, accentCol, 0.94, 1);
      mbFp.addSphere(0, 0.02, 0.42, 0.17, 0.12, 0.19, 6, 8, faceCol, palmGlow, furNeon);
      // Distinct fur + belly-stripe knuckle guard on back of hand so every skin stands out in 1st person
      mbFp.addSphere(0, 0.075, 0.38, 0.165, 0.085, 0.16, 6, 8, furCol, fpGlow, furNeon);
      mbFp.addBox(0, 0.11, 0.36, 0.16, 0.045, 0.18, bellyCol, Math.max(0.28, fpGlow), accentNeon);
      const fingerXs = [-0.115, -0.038, 0.038, 0.115];
      for (let i = 0; i < fingerXs.length; i++) {
        const fx = fingerXs[i];
        const flen = (i === 1 || i === 2) ? 0.20 : 0.17;
        mbFp.addCapsule(fx, 0.02, 0.54, fx * 1.06, -0.04, 0.54 + flen, 0.044, 0.038, 5, faceCol, palmGlow, accentNeon);
      }
      mbFp.addCapsule(side * 0.12, 0.02, 0.40, side * 0.24, 0.06, 0.55, 0.060, 0.048, 5, faceCol, palmGlow, accentNeon);

      // Bold 1st-Person Hand/Wrist Decorations matching equipped hatId (outward side is -side)
      if (hatId === 'crown') {
        mbFp.addTorus(0, 0.01, 0.22, 0.185, 0.056, 12, 5, '#FACC15', 0.90);
        mbFp.addOctahedron(0, 0.18, 0.34, 0.070, 0.095, 0.070, '#EF4444', 0.95);
        mbFp.addOctahedron(-0.085, 0.16, 0.26, 0.045, 0.085, 0.045, '#FEF08A', 0.94);
        mbFp.addOctahedron(0.085, 0.16, 0.26, 0.045, 0.085, 0.045, '#FEF08A', 0.94);
      } else if (hatId === 'bandana') {
        mbFp.addTorus(0, 0.01, 0.21, 0.185, 0.058, 12, 5, '#EF4444', 0.72);
        mbFp.addBox(-side * 0.15, 0.02, 0.12, 0.07, 0.10, 0.26, '#DC2626', 0.58);
        mbFp.addBox(0, 0.15, 0.35, 0.15, 0.05, 0.09, '#E2E8F0', 0.58);
      } else if (hatId === 'tophat') {
        mbFp.addTorus(0, 0.01, 0.20, 0.182, 0.054, 12, 5, '#1E293B', 0.30);
        mbFp.addTorus(0, 0.01, 0.27, 0.178, 0.036, 12, 5, '#EF4444', 0.65);
        mbFp.addCylinder(0, 0.19, 0.28, 0.09, 0.085, 0.13, 10, '#1E293B', 0.25);
        mbFp.addCylinder(0, 0.13, 0.28, 0.135, 0.135, 0.03, 10, '#0F172A', 0.25);
        mbFp.addSphere(-side * 0.17, 0.05, 0.24, 0.048, 0.048, 0.048, 5, 6, '#FACC15', 0.90);
      } else if (hatId === 'cowboy') {
        mbFp.addTorus(0, 0.01, 0.21, 0.185, 0.056, 12, 5, '#B45309', 0.35);
        mbFp.addCylinder(0, 0.14, 0.33, 0.11, 0.11, 0.04, 10, '#B45309', 0.30);
        mbFp.addOctahedron(0, 0.17, 0.33, 0.075, 0.050, 0.075, '#FDE047', 0.90);
      } else if (hatId === 'horns') {
        mbFp.addTorus(0, 0.01, 0.22, 0.185, 0.056, 12, 5, '#991B1B', 0.68);
        mbFp.addCapsule(-side * 0.12, 0.08, 0.26, -side * 0.21, 0.26, 0.34, 0.055, 0.014, 6, '#EF4444', 0.90);
        mbFp.addCapsule(-side * 0.10, 0.09, 0.15, -side * 0.19, 0.24, 0.18, 0.048, 0.014, 6, '#DC2626', 0.88);
      } else if (hatId === 'halo') {
        mbFp.addTorus(0, 0.13, 0.30, 0.22, 0.038, 16, 6, '#FEF08A', 0.98);
        mbFp.addSphere(0, 0.16, 0.36, 0.06, 0.042, 0.065, 5, 6, '#FFFFFF', 0.92);
      } else if (hatId === 'astro') {
        mbFp.addTorus(0, 0.01, 0.21, 0.19, 0.062, 12, 5, '#F8FAFC', 0.50);
        mbFp.addBox(0, 0.15, 0.32, 0.17, 0.055, 0.15, '#38BDF8', 0.94);
        mbFp.addSphere(-side * 0.17, 0.05, 0.24, 0.048, 0.048, 0.048, 5, 6, '#00F5FF', 0.98);
      }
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

  /* ==================== COLLECTIBLE 3D GOLDEN BANANA & LAVA FLOOR PLANE ==================== */
  function buildBananaMesh(renderer) {
    const mb = new MeshBuilder();
    mb.addCapsule(-0.34, 0.24, 0, 0, -0.14, 0, 0.16, 0.22, 7, '#FACC15', 0.72);
    mb.addCapsule(0, -0.14, 0, 0.42, 0.30, 0, 0.22, 0.14, 7, '#FEF08A', 0.78);
    mb.addSphere(-0.38, 0.30, 0, 0.10, 0.12, 0.10, 5, 6, '#78350F');
    mb.addSphere(0.46, 0.35, 0, 0.08, 0.08, 0.08, 5, 6, '#78350F');
    mb.addTorus(0, 0.1, 0, 0.68, 0.055, 14, 5, '#FEF08A', 0.9);
    return mb.build(renderer);
  }

  function buildLavaPlaneMesh(renderer) {
    const mb = new MeshBuilder();
    mb.addBox(0, 0, 0, 174, 0.22, 174, '#FF4500', 0.92);
    return mb.build(renderer);
  }

  return {
    MAPS,
    SKINS,
    HATS,
    buildWorld,
    buildGorillaRig,
    buildBananaMesh,
    buildLavaPlaneMesh
  };
})();
