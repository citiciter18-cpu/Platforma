/* Mega Drive 3D — Sculpted 3D Cars, Open City & Coastal Circuits, Ramps, Coin Rings & Boost Pads */
window.DriveWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;

  const WORLD_RADIUS = 175;

  const CARS = [
    {
      id: 'street_hatch',
      name: 'Стрит Турбо',
      tag: 'СТАРТ',
      desc: 'Лёгкий городской спорт-хэтчбек с мягким управлением и отзывчивым газом.',
      defaultColor: '#38BDF8',
      accentColor: '#E0F2FE',
      costCoins: 0,
      costAisiki: 0,
      maxSpeed: 155,   // display km/h (world units scaled cleanly)
      accel: 34,
      handling: 2.55,
      driftBonus: 1.0,
      earnMul: 1.0,
      shape: 'hatch',
      neonTier: 0
    },
    {
      id: 'neon_coupe',
      name: 'Неон Купе',
      tag: 'ДРИФТ',
      desc: 'Задний привод, спортивный спойлер и мощный бонус монет за дрифт!',
      defaultColor: '#EC4899',
      accentColor: '#FBCFE8',
      costCoins: 1400,
      costAisiki: 0,
      maxSpeed: 185,
      accel: 40,
      handling: 2.75,
      driftBonus: 1.45,
      earnMul: 1.35,
      shape: 'coupe',
      neonTier: 1
    },
    {
      id: 'muscle_v8',
      name: 'Мускул V8',
      tag: 'МОЩЬ',
      desc: 'Ревущий турбо-нагнетатель на капоте, зверский разгон и двойной доход.',
      defaultColor: '#F97316',
      accentColor: '#FED7AA',
      costCoins: 4500,
      costAisiki: 0,
      maxSpeed: 215,
      accel: 47,
      handling: 2.45,
      driftBonus: 1.6,
      earnMul: 1.75,
      shape: 'muscle',
      neonTier: 0
    },
    {
      id: 'cyber_gt',
      name: 'Кибер GT',
      tag: 'НЕОН',
      desc: 'Футуристичный суперкар с неоновой подсветкой днища и высокой максималкой.',
      defaultColor: '#22D3EE',
      accentColor: '#A5F3FC',
      costCoins: 12000,
      costAisiki: 0,
      maxSpeed: 250,
      accel: 54,
      handling: 2.85,
      driftBonus: 1.9,
      earnMul: 2.4,
      shape: 'super',
      neonTier: 1
    },
    {
      id: 'apex_f1',
      name: 'Формула Apex',
      tag: 'ТРЕК',
      desc: 'Гоночный болид с передним и задним антикрылом, клеится к асфальту в поворотах.',
      defaultColor: '#EF4444',
      accentColor: '#FEF08A',
      costCoins: 28000,
      costAisiki: 0,
      maxSpeed: 295,
      accel: 64,
      handling: 3.15,
      driftBonus: 2.2,
      earnMul: 3.2,
      shape: 'f1',
      neonTier: 1
    },
    {
      id: 'hyper_dragon',
      name: 'Драгон Гипер',
      tag: 'ЛЕГЕНДА',
      desc: 'Радужный гиперкар с экстремальным нитро и x5 заработком монет за каждый метр!',
      defaultColor: '#A855F7',
      accentColor: '#FDE047',
      costCoins: 65000,
      costAisiki: 120,
      maxSpeed: 345,
      accel: 76,
      handling: 3.25,
      driftBonus: 2.8,
      earnMul: 5.0,
      shape: 'hyper',
      neonTier: 2
    }
  ];

  const PAINTS = [
    { id: 'sky', name: 'Небесный', hex: '#38BDF8', cost: 0 },
    { id: 'crimson', name: 'Алый', hex: '#EF4444', cost: 0 },
    { id: 'amber', name: 'Огненный', hex: '#F97316', cost: 0 },
    { id: 'mint', name: 'Неон Мята', hex: '#10B981', cost: 300 },
    { id: 'pink', name: 'Маджента', hex: '#EC4899', cost: 450 },
    { id: 'gold', name: 'Золото', hex: '#FACC15', cost: 800 },
    { id: 'violet', name: 'Космос', hex: '#8B5CF6', cost: 900 },
    { id: 'obsidian', name: 'Карбон', hex: '#1E293B', cost: 1200 }
  ];

  const MAPS = [
    {
      id: 'neon_city',
      name: 'Неон Мегаполис 3D',
      short: 'Мегаполис',
      desc: 'Широкое скоростное кольцо, небоскрёбы, центральный проспект, трамплины и 18 золотых колец.',
      skyHex: '#0F172A',
      groundHex: '#1E293B',
      roadHex: '#0F172A',
      lineHex: '#38BDF8',
      accentHex: '#E879F9',
      earnBonus: 1.0
    },
    {
      id: 'sunny_coast',
      name: 'Солнечный Серпантин',
      short: 'Побережье',
      desc: 'Курортный трек вдоль бирюзового океана, пальмовая аллея, арки и +25% к доходу монет!',
      skyHex: '#0EA5E9',
      groundHex: '#4ADE80',
      roadHex: '#334155',
      lineHex: '#FACC15',
      accentHex: '#22D3EE',
      earnBonus: 1.25
    }
  ];

  function getCarById(id) {
    return CARS.find(c => c.id === id) || CARS[0];
  }

  function getMapById(id) {
    return MAPS.find(m => m.id === id) || MAPS[0];
  }

  /* Build articulated 3D Car Rig: body + 4 independent wheels */
  function buildCarRig(renderer, carDef, paintHex) {
    const col = paintHex || carDef.defaultColor || '#38BDF8';
    const trim = carDef.accentColor || '#E2E8F0';
    const glass = '#0F172A';
    const body = new MeshBuilder();
    const s = carDef.shape || 'coupe';

    // Underglow strip (neon=1 or 2)
    if (carDef.neonTier > 0) {
      const underCol = carDef.neonTier === 2 ? '#FF3B8D' : col;
      body.addBox(0, 0.22, 0, 1.95, 0.08, 4.1, underCol, 0.9, carDef.neonTier === 2 ? 2 : 1);
    }

    if (s === 'f1') {
      // Formula Apex open-wheel racer
      body.addBox(0, 0.42, 0.2, 1.05, 0.38, 3.9, col, 0.08, 0);
      body.addBox(0, 0.36, 2.15, 0.58, 0.22, 1.2, col, 0.08, 0);
      // Front wing
      body.addBox(0, 0.28, 2.55, 2.35, 0.1, 0.52, trim, 0.15, 0);
      // Sidepods
      body.addBox(-0.78, 0.44, -0.1, 0.52, 0.36, 2.1, col, 0.05, 0);
      body.addBox(0.78, 0.44, -0.1, 0.52, 0.36, 2.1, col, 0.05, 0);
      // Cockpit + Halo + Helmet
      body.addBox(0, 0.72, -0.15, 0.72, 0.32, 1.15, '#111827', 0, 0);
      body.addSphere(0, 0.92, -0.1, 0.25, 0.24, 0.25, 6, 10, trim, 0.1, 0);
      // Engine airbox & tall rear wing
      body.addBox(0, 0.86, -0.95, 0.46, 0.46, 1.1, col, 0.05, 0);
      body.addBox(-0.85, 0.75, -2.1, 0.12, 0.65, 0.45, '#1E293B', 0, 0);
      body.addBox(0.85, 0.75, -2.1, 0.12, 0.65, 0.45, '#1E293B', 0, 0);
      body.addBox(0, 1.1, -2.15, 2.15, 0.12, 0.52, trim, 0.2, carDef.neonTier ? 1 : 0);
      // Rain taillight
      body.addBox(0, 0.48, -2.25, 0.26, 0.14, 0.1, '#FF2A55', 0.95, 0);
    } else if (s === 'hatch') {
      body.addBox(0, 0.56, 0, 2.05, 0.58, 4.1, col, 0.04, 0);
      body.addBox(0, 1.06, -0.25, 1.72, 0.54, 2.15, col, 0.04, 0);
      // Windshield & windows
      body.addBox(0, 1.06, -0.22, 1.76, 0.42, 1.65, glass, 0.06, 0);
      body.addBox(0, 1.05, 0.85, 1.62, 0.4, 0.45, glass, 0.08, 0);
      // Roof spoiler
      body.addBox(0, 1.35, -1.35, 1.7, 0.1, 0.35, trim, 0.1, 0);
    } else if (s === 'muscle') {
      // Wide aggressive muscle car + supercharger blower
      body.addBox(0, 0.58, 0, 2.24, 0.62, 4.65, col, 0.05, 0);
      body.addBox(0, 1.02, -0.35, 1.84, 0.46, 1.95, col, 0.05, 0);
      body.addBox(0, 1.01, -0.32, 1.88, 0.36, 1.55, glass, 0.05, 0);
      // Racing stripes
      body.addBox(-0.28, 0.91, 1.1, 0.26, 0.04, 2.2, trim, 0.1, 0);
      body.addBox(0.28, 0.91, 1.1, 0.26, 0.04, 2.2, trim, 0.1, 0);
      // V8 Supercharger blower on hood
      body.addBox(0, 1.02, 1.1, 0.58, 0.34, 0.68, '#CBD5E1', 0.15, 0);
      body.addBox(0, 1.18, 1.28, 0.46, 0.16, 0.22, '#EF4444', 0.5, 0);
      // Ducktail spoiler
      body.addBox(0, 0.96, -2.2, 2.05, 0.2, 0.28, '#1E293B', 0, 0);
    } else if (s === 'hyper' || s === 'super') {
      // Sleek low-slung wedge supercar / dragon hypercar
      body.addBox(0, 0.46, 0.05, 2.26, 0.44, 4.75, col, 0.08, carDef.neonTier === 2 ? 2 : 0);
      // Tapered nose & splitter
      body.addBox(0, 0.32, 2.38, 2.2, 0.12, 0.45, '#111827', 0.05, 0);
      body.addBox(0, 0.58, 1.45, 1.98, 0.32, 1.45, col, 0.08, 0);
      // Aero canopy
      body.addBox(0, 0.88, -0.1, 1.66, 0.42, 2.0, glass, 0.1, 0);
      body.addBox(0, 1.1, -0.3, 1.32, 0.1, 1.25, col, 0.08, 0);
      // Side aero intakes
      body.addBox(-1.14, 0.52, -0.35, 0.16, 0.36, 1.35, '#0F172A', 0, 0);
      body.addBox(1.14, 0.52, -0.35, 0.16, 0.36, 1.35, '#0F172A', 0, 0);
      // Giant GT rear wing
      body.addBox(-0.68, 0.88, -2.05, 0.1, 0.48, 0.36, '#1E293B', 0, 0);
      body.addBox(0.68, 0.88, -2.05, 0.1, 0.48, 0.36, '#1E293B', 0, 0);
      body.addBox(0, 1.14, -2.12, 2.28, 0.1, 0.48, trim, 0.35, carDef.neonTier ? 1 : 0);
      if (s === 'hyper') {
        // Dragon fin spine
        body.addOctahedron(0, 1.24, -1.05, 0.18, 0.32, 0.72, '#FDE047', 0.6, 2);
      }
    } else {
      // Coupe
      body.addBox(0, 0.54, 0, 2.12, 0.52, 4.45, col, 0.06, 0);
      body.addBox(0, 0.96, -0.22, 1.72, 0.44, 1.95, col, 0.06, 0);
      body.addBox(0, 0.96, -0.18, 1.76, 0.34, 1.55, glass, 0.06, 0);
      body.addBox(-0.65, 0.88, -1.95, 0.1, 0.3, 0.25, '#1E293B', 0, 0);
      body.addBox(0.65, 0.88, -1.95, 0.1, 0.3, 0.25, '#1E293B', 0, 0);
      body.addBox(0, 1.04, -1.98, 1.98, 0.1, 0.36, trim, 0.2, carDef.neonTier ? 1 : 0);
    }

    if (s !== 'f1') {
      // Front & rear bumpers
      body.addBox(0, 0.36, 2.18, 2.08, 0.22, 0.22, '#0F172A', 0, 0);
      body.addBox(0, 0.36, -2.22, 2.08, 0.24, 0.24, '#0F172A', 0, 0);
      // Glowing headlights
      body.addBox(-0.68, 0.56, 2.22, 0.42, 0.16, 0.14, '#FEF9C3', 0.95, 0);
      body.addBox(0.68, 0.56, 2.22, 0.42, 0.16, 0.14, '#FEF9C3', 0.95, 0);
      // Glowing taillights
      body.addBox(-0.68, 0.58, -2.25, 0.48, 0.16, 0.14, '#FF2A55', 0.95, 0);
      body.addBox(0.68, 0.58, -2.25, 0.48, 0.16, 0.14, '#FF2A55', 0.95, 0);
      // Twin chrome exhausts
      body.addCapsule(-0.5, 0.32, -2.15, -0.5, 0.32, -2.4, 0.09, 0.09, 8, '#CBD5E1', 0.2, 0);
      body.addCapsule(0.5, 0.32, -2.15, 0.5, 0.32, -2.4, 0.09, 0.09, 8, '#CBD5E1', 0.2, 0);
    }

    // Build reusable wheel mesh (tire + rim + spoke bar so spin is clearly visible)
    const buildWheel = () => {
      const wb = new MeshBuilder();
      const r = s === 'f1' ? 0.42 : 0.4;
      const w = s === 'f1' ? 0.38 : 0.32;
      wb.addCapsule(-w * 0.5, 0, 0, w * 0.5, 0, 0, r, r, 14, '#111827', 0, 0);
      wb.addCapsule(-w * 0.55, 0, 0, w * 0.55, 0, 0, r * 0.58, r * 0.58, 10, '#E2E8F0', 0.12, 0);
      wb.addBox(0, 0, 0, w * 1.18, r * 1.05, 0.1, trim, 0.2, 0);
      wb.addBox(0, 0, 0, w * 1.18, 0.1, r * 1.05, trim, 0.2, 0);
      return wb.build(renderer);
    };

    const wheelOffsetX = s === 'f1' ? 1.12 : 1.04;
    const wheelFrontZ = s === 'f1' ? 1.55 : 1.42;
    const wheelRearZ = s === 'f1' ? -1.45 : -1.42;

    return {
      body: body.build(renderer),
      wheelFL: buildWheel(),
      wheelFR: buildWheel(),
      wheelRL: buildWheel(),
      wheelRR: buildWheel(),
      wheelOffsetX,
      wheelFrontZ,
      wheelRearZ,
      wheelY: s === 'f1' ? 0.42 : 0.4
    };
  }

  function buildRingMesh(renderer) {
    const mb = new MeshBuilder();
    mb.addTorus(0, 0, 0, 2.4, 0.34, 18, 8, '#FACC15', 0.85, 0);
    mb.addOctahedron(0, 0, 0, 0.72, 0.92, 0.72, '#FEF08A', 0.95, 0);
    return mb.build(renderer);
  }

  function buildBoostMesh(renderer) {
    const mb = new MeshBuilder();
    mb.addBox(0, 0.08, 0, 5.2, 0.12, 7.6, '#0EA5E9', 0.75, 1);
    mb.addBox(0, 0.14, 1.4, 3.2, 0.12, 1.2, '#FEF08A', 0.95, 0);
    mb.addBox(0, 0.14, -1.2, 3.2, 0.12, 1.2, '#FEF08A', 0.95, 0);
    return mb.build(renderer);
  }

  function buildWorld(renderer, mapId) {
    const map = getMapById(mapId);
    const mb = new MeshBuilder();
    const colliders = []; // { x, z, r }
    const ramps = [];     // { x, z, radius, yaw, boostY }
    const boostPads = []; // { x, z, radius }
    const coinRings = []; // { id, x, y, z, cooldown }

    // 1. Base Ground & Outer Ocean/Grid
    if (map.id === 'sunny_coast') {
      mb.addCylinder(0, -0.9, 0, WORLD_RADIUS + 46, WORLD_RADIUS + 46, 1.4, 36, '#0284C7', 0.05, 0);
      mb.addCylinder(0, -0.35, 0, WORLD_RADIUS + 10, WORLD_RADIUS + 10, 0.8, 36, '#FDE68A', 0, 0);
      mb.addCylinder(0, -0.15, 0, WORLD_RADIUS - 2, WORLD_RADIUS - 2, 0.4, 36, map.groundHex, 0, 0);
    } else {
      mb.addCylinder(0, -0.4, 0, WORLD_RADIUS + 20, WORLD_RADIUS + 20, 0.8, 36, '#090D1F', 0, 0);
      mb.addCylinder(0, -0.12, 0, WORLD_RADIUS, WORLD_RADIUS, 0.3, 36, map.groundHex, 0, 0);
    }

    // 2. Main Circular Highway (radius ~108, width 26)
    const ringSegs = 40;
    const roadR = 108;
    const roadHalfW = 13;
    for (let i = 0; i < ringSegs; i++) {
      const a0 = (i / ringSegs) * Math.PI * 2;
      const a1 = ((i + 1) / ringSegs) * Math.PI * 2;
      const rIn = roadR - roadHalfW;
      const rOut = roadR + roadHalfW;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);

      mb.addQuad(
        [c0 * rIn, 0.08, s0 * rIn],
        [c0 * rOut, 0.08, s0 * rOut],
        [c1 * rOut, 0.08, s1 * rOut],
        [c1 * rIn, 0.08, s1 * rIn],
        map.roadHex, 0, 0
      );
      // Glowing outer & inner curbs
      mb.addQuad(
        [c0 * (rOut - 0.6), 0.13, s0 * (rOut - 0.6)],
        [c0 * rOut, 0.13, s0 * rOut],
        [c1 * rOut, 0.13, s1 * rOut],
        [c1 * (rOut - 0.6), 0.13, s1 * (rOut - 0.6)],
        map.lineHex, 0.55, 0
      );
      if (i % 2 === 0) {
        mb.addQuad(
          [c0 * (roadR - 0.4), 0.12, s0 * (roadR - 0.4)],
          [c0 * (roadR + 0.4), 0.12, s0 * (roadR + 0.4)],
          [c1 * (roadR + 0.4), 0.12, s1 * (roadR + 0.4)],
          [c1 * (roadR - 0.4), 0.12, s1 * (roadR - 0.4)],
          '#FFFFFF', 0.35, 0
        );
      }

      // Coin rings evenly placed along main highway
      if (i % 3 === 0) {
        const am = (a0 + a1) * 0.5;
        const offsetR = roadR + (i % 6 === 0 ? -4.5 : 4.5);
        coinRings.push({
          id: coinRings.length,
          x: Math.cos(am) * offsetR,
          y: 2.3,
          z: Math.sin(am) * offsetR,
          cooldown: 0
        });
      }
    }

    // 3. Cross Boulevards & Central Drift Plaza
    mb.addBox(0, 0.09, 0, 22, 0.05, 210, map.roadHex, 0, 0);
    mb.addBox(0, 0.09, 0, 210, 0.05, 22, map.roadHex, 0, 0);
    mb.addCylinder(0, 0.11, 0, 34, 34, 0.08, 28, map.roadHex, 0, 0);
    mb.addTorus(0, 0.14, 0, 22, 0.45, 24, 6, map.accentHex, 0.65, 0);
    // Central Fountain / Monument Pillar
    mb.addCylinder(0, 1.4, 0, 4.8, 5.5, 2.8, 16, '#1E293B', 0.1, 0);
    mb.addOctahedron(0, 5.6, 0, 2.4, 3.2, 2.4, map.lineHex, 0.85, 0);
    colliders.push({ x: 0, z: 0, r: 6.0 });

    // Extra coin rings in plaza & avenues
    [
      [0, 2.3, 46], [0, 2.3, -46], [46, 2.3, 0], [-46, 2.3, 0],
      [16, 2.3, 16], [-16, 2.3, -16]
    ].forEach(([rx, ry, rz]) => {
      coinRings.push({ id: coinRings.length, x: rx, y: ry, z: rz, cooldown: 0 });
    });

    // 4. Stunt Jump Ramps + High Coin Rings above ramps
    const rampConfigs = [
      { x: 0, z: 68, yaw: 0 },
      { x: 0, z: -68, yaw: Math.PI },
      { x: 68, z: 0, yaw: Math.PI * 0.5 },
      { x: -68, z: 0, yaw: -Math.PI * 0.5 }
    ];
    rampConfigs.forEach(rc => {
      const cos = Math.cos(rc.yaw), sin = Math.sin(rc.yaw);
      const tx = (lx, lz) => rc.x + lx * cos + lz * sin;
      const tz = (lx, lz) => rc.z - lx * sin + lz * cos;
      const p0 = [tx(-4.2, -5.0), 0.12, tz(-4.2, -5.0)];
      const p1 = [tx(4.2, -5.0), 0.12, tz(4.2, -5.0)];
      const p2 = [tx(4.2, 5.0), 3.3, tz(4.2, 5.0)];
      const p3 = [tx(-4.2, 5.0), 3.3, tz(-4.2, 5.0)];
      mb.addQuad(p0, p1, p2, p3, '#F97316', 0.3, 0);
      mb.addQuad(
        [tx(-4.2, 5.0), 0.1, tz(-4.2, 5.0)],
        [tx(4.2, 5.0), 0.1, tz(4.2, 5.0)],
        p2, p3, '#9A3412', 0, 0
      );
      ramps.push({ x: rc.x, z: rc.z, radius: 5.5, yaw: rc.yaw, boostY: 14.5 });
      coinRings.push({
        id: coinRings.length,
        x: rc.x + Math.sin(rc.yaw) * 10,
        y: 5.2,
        z: rc.z + Math.cos(rc.yaw) * 10,
        cooldown: 0
      });
    });

    // 5. Boost Pads on the circuit
    [
      [roadR, 0], [-roadR, 0], [0, roadR], [0, -roadR]
    ].forEach(([bx, bz]) => {
      boostPads.push({ x: bx, z: bz, radius: 5.2 });
    });

    // 6. Neon Arches along the highway
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.26;
      const ax = Math.cos(a) * roadR;
      const az = Math.sin(a) * roadR;
      const tx = Math.cos(a), tz = Math.sin(a);
      const pxL = ax - tx * 12.2, pzL = az - tz * 12.2;
      const pxR = ax + tx * 12.2, pzR = az + tz * 12.2;
      mb.addCapsule(pxL, 0, pzL, pxL, 10.5, pzL, 0.65, 0.55, 8, '#334155', 0, 0);
      mb.addCapsule(pxR, 0, pzR, pxR, 10.5, pzR, 0.65, 0.55, 8, '#334155', 0, 0);
      mb.addCapsule(pxL, 10.5, pzL, pxR, 10.5, pzR, 0.5, 0.5, 8, map.accentHex, 0.75, 0);
    }

    // 7. Scenic City Towers (inside inner quadrants) or Palms/Rocks
    const towerSpots = [
      [-55, -55, 32, '#1D4ED8'], [-55, -35, 22, '#7C3AED'], [-35, -55, 26, '#0EA5E9'],
      [55, -55, 36, '#9333EA'], [55, -35, 20, '#0284C7'], [35, -55, 28, '#EC4899'],
      [-55, 55, 30, '#0F766E'], [-35, 55, 24, '#2563EB'], [-55, 35, 19, '#A855F7'],
      [55, 55, 34, '#EA580C'], [35, 55, 22, '#06B6D4'], [55, 35, 26, '#6366F1']
    ];
    towerSpots.forEach(([bx, bz, bh, bcol]) => {
      if (map.id === 'sunny_coast') {
        // Resort villas & palm groves instead of dark skyscrapers
        mb.addBox(bx, bh * 0.22, bz, 12, bh * 0.44, 12, '#FFFBEB', 0.05, 0);
        mb.addBox(bx, bh * 0.45, bz, 13.4, 1.4, 13.4, bcol, 0.25, 0);
        colliders.push({ x: bx, z: bz, r: 7.4 });
      } else {
        mb.addBox(bx, bh * 0.5, bz, 13, bh, 13, '#0F172A', 0.04, 0);
        mb.addBox(bx, bh + 0.5, bz, 13.4, 1.0, 13.4, bcol, 0.85, 0);
        mb.addBox(bx, bh * 0.65, bz, 13.3, 1.2, 13.3, map.lineHex, 0.6, 0);
        colliders.push({ x: bx, z: bz, r: 8.2 });
      }
    });

    // Outer perimeter palms / neon trees
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const tr = 144 + (i % 2) * 14;
      const tx = Math.cos(a) * tr, tz = Math.sin(a) * tr;
      if (map.id === 'sunny_coast') {
        mb.addCapsule(tx, 0, tz, tx + 1.2, 10.5, tz, 0.65, 0.42, 7, '#92400E', 0, 0);
        mb.addSphere(tx + 1.2, 11.2, tz, 4.2, 1.6, 4.2, 5, 8, '#16A34A', 0.05, 0);
      } else {
        mb.addCapsule(tx, 0, tz, tx, 9.5, tz, 0.7, 0.4, 7, '#1E293B', 0, 0);
        mb.addOctahedron(tx, 11.8, tz, 3.2, 4.2, 3.2, i % 2 === 0 ? '#06B6D4' : '#A855F7', 0.45, 0);
      }
      colliders.push({ x: tx, z: tz, r: 2.2 });
    }

    return {
      map,
      staticMesh: mb.build(renderer),
      ringMesh: buildRingMesh(renderer),
      boostMesh: buildBoostMesh(renderer),
      colliders,
      ramps,
      boostPads,
      coinRings
    };
  }

  return {
    WORLD_RADIUS,
    CARS,
    PAINTS,
    MAPS,
    getCarById,
    getMapById,
    buildCarRig,
    buildWorld
  };
})();
