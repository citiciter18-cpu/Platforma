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

  /* Helper: tapered / sloped aerodynamic hull segment (front/rear width, bottom Y, front/rear top Y) */
  function addAeroHull(mb, wRear, wFront, yBot, yRearTop, yFrontTop, zRear, zFront, col, em, neon) {
    const xr = wRear * 0.5, xf = wFront * 0.5;
    // Bottom
    mb.addQuad([-xr, yBot, zRear], [xr, yBot, zRear], [xf, yBot, zFront], [-xf, yBot, zFront], col, em, neon);
    // Top sloped surface
    mb.addQuad([-xf, yFrontTop, zFront], [xf, yFrontTop, zFront], [xr, yRearTop, zRear], [-xr, yRearTop, zRear], col, em, neon);
    // Front face
    mb.addQuad([-xf, yBot, zFront], [xf, yBot, zFront], [xf, yFrontTop, zFront], [-xf, yFrontTop, zFront], col, em, neon);
    // Rear face
    mb.addQuad([xr, yBot, zRear], [-xr, yBot, zRear], [-xr, yRearTop, zRear], [xr, yRearTop, zRear], col, em, neon);
    // Right side
    mb.addQuad([xf, yBot, zFront], [xr, yBot, zRear], [xr, yRearTop, zRear], [xf, yFrontTop, zFront], col, em, neon);
    // Left side
    mb.addQuad([-xr, yBot, zRear], [-xf, yBot, zFront], [-xf, yFrontTop, zFront], [-xr, yRearTop, zRear], col, em, neon);
  }

  /* Helper: flared wheel arch fender over each wheel */
  function addWheelArch(mb, wx, wz, radius, width, col) {
    const r = radius + 0.14;
    const h = 0.24;
    mb.addBox(wx, radius + 0.12, wz, width, h, r * 1.45, col, 0.04, 0);
    mb.addBox(wx, radius - 0.04, wz - r * 0.82, width * 0.96, 0.34, 0.22, col, 0.04, 0);
    mb.addBox(wx, radius - 0.04, wz + r * 0.82, width * 0.96, 0.34, 0.22, col, 0.04, 0);
  }

  /* Build high-detail articulated 3D Car Rig: sculpted body + 4 independent wheels with calipers */
  function buildCarRig(renderer, carDef, paintHex) {
    const col = paintHex || carDef.defaultColor || '#38BDF8';
    const trim = carDef.accentColor || '#E2E8F0';
    const glass = '#0B132B';
    const carbon = '#111827';
    const body = new MeshBuilder();
    const s = carDef.shape || 'coupe';

    // Underglow perimeter neon strips
    if (carDef.neonTier > 0) {
      const underCol = carDef.neonTier === 2 ? '#FF3B8D' : col;
      const nFlag = carDef.neonTier === 2 ? 2 : 1;
      body.addBox(-0.92, 0.17, 0, 0.12, 0.06, 3.6, underCol, 0.95, nFlag);
      body.addBox(0.92, 0.17, 0, 0.12, 0.06, 3.6, underCol, 0.95, nFlag);
      body.addBox(0, 0.17, 2.05, 1.75, 0.06, 0.12, underCol, 0.95, nFlag);
      body.addBox(0, 0.17, -2.05, 1.75, 0.06, 0.12, underCol, 0.95, nFlag);
    }

    if (s === 'f1') {
      // Formula Apex open-wheel sculpted racer
      addAeroHull(body, 0.86, 0.56, 0.22, 0.72, 0.44, -0.4, 2.25, col, 0.08, 0);
      addAeroHull(body, 0.92, 0.86, 0.22, 0.78, 0.72, -1.95, -0.35, col, 0.08, 0);
      // Carbon floor plank & bargeboards
      body.addBox(0, 0.19, 0.1, 1.65, 0.06, 3.4, carbon, 0, 0);
      // Tapered nosecone + multi-element front wing + endplates
      addAeroHull(body, 0.54, 0.28, 0.26, 0.44, 0.31, 2.2, 2.9, col, 0.08, 0);
      body.addBox(0, 0.24, 2.75, 2.48, 0.08, 0.56, carbon, 0.04, 0);
      body.addBox(0, 0.31, 2.66, 2.42, 0.06, 0.34, trim, 0.2, 0);
      body.addBox(-1.25, 0.36, 2.72, 0.08, 0.28, 0.62, col, 0.08, 0);
      body.addBox(1.25, 0.36, 2.72, 0.08, 0.28, 0.62, col, 0.08, 0);
      // Sculpted sidepods + radiator intakes + aero fins
      addAeroHull(body, 0.66, 0.54, 0.24, 0.64, 0.68, -1.55, 0.55, col, 0.06, 0);
      body.addBox(-0.76, 0.46, 0.58, 0.42, 0.32, 0.12, carbon, 0, 0);
      body.addBox(0.76, 0.46, 0.58, 0.42, 0.32, 0.12, carbon, 0, 0);
      body.addBox(-0.78, 0.46, -0.35, 0.52, 0.42, 1.85, col, 0.06, 0);
      body.addBox(0.78, 0.46, -0.35, 0.52, 0.42, 1.85, col, 0.06, 0);
      // Cockpit tub, Titanium Halo & Driver Helmet with Glowing Visor
      body.addBox(0, 0.74, -0.15, 0.68, 0.28, 1.15, carbon, 0, 0);
      body.addSphere(0, 0.94, -0.14, 0.24, 0.24, 0.25, 8, 12, trim, 0.14, 0);
      body.addBox(0, 0.96, 0.06, 0.34, 0.1, 0.16, '#38BDF8', 0.75, 0);
      body.addCapsule(-0.34, 0.86, -0.35, 0, 0.98, 0.45, 0.045, 0.045, 6, '#CBD5E1', 0.15, 0);
      body.addCapsule(0.34, 0.86, -0.35, 0, 0.98, 0.45, 0.045, 0.045, 6, '#CBD5E1', 0.15, 0);
      body.addCapsule(0, 0.98, 0.45, 0, 0.72, 0.58, 0.045, 0.045, 6, '#CBD5E1', 0.15, 0);
      // Airbox scoop, shark fin & DRS multi-plane rear wing
      addAeroHull(body, 0.34, 0.44, 0.72, 1.18, 1.1, -1.65, -0.58, col, 0.06, 0);
      body.addBox(0, 1.0, -1.45, 0.06, 0.46, 0.85, trim, 0.15, 0);
      body.addBox(-0.88, 0.78, -2.18, 0.08, 0.74, 0.56, carbon, 0, 0);
      body.addBox(0.88, 0.78, -2.18, 0.08, 0.74, 0.56, carbon, 0, 0);
      body.addBox(0, 1.14, -2.22, 2.22, 0.1, 0.48, trim, 0.22, carDef.neonTier ? 1 : 0);
      body.addBox(0, 1.26, -2.3, 2.2, 0.07, 0.24, col, 0.12, 0);
      // Suspension wishbones + rain LED
      body.addCapsule(-0.98, 0.42, 1.55, -0.25, 0.45, 1.48, 0.04, 0.04, 6, carbon, 0, 0);
      body.addCapsule(0.98, 0.42, 1.55, 0.25, 0.45, 1.48, 0.04, 0.04, 6, carbon, 0, 0);
      body.addBox(0, 0.46, -2.28, 0.22, 0.16, 0.12, '#FF2A55', 0.95, 0);
    } else if (s === 'hatch') {
      // Sculpted Sport Hot-Hatch
      addAeroHull(body, 2.02, 1.88, 0.3, 0.82, 0.62, 0.85, 2.15, col, 0.05, 0);
      body.addBox(0, 0.56, -0.62, 2.04, 0.52, 2.95, col, 0.05, 0);
      // Cabin & sloped windshield
      addAeroHull(body, 1.7, 1.58, 0.82, 1.34, 0.86, 0.1, 0.95, glass, 0.08, 0);
      body.addBox(0, 1.09, -0.82, 1.72, 0.52, 1.85, col, 0.05, 0);
      body.addBox(0, 1.08, -0.82, 1.76, 0.38, 1.45, glass, 0.06, 0);
      // Side skirts, black grille & roof spoiler
      body.addBox(-1.04, 0.28, 0, 0.12, 0.14, 2.5, carbon, 0, 0);
      body.addBox(1.04, 0.28, 0, 0.12, 0.14, 2.5, carbon, 0, 0);
      body.addBox(0, 0.45, 2.17, 1.25, 0.2, 0.08, carbon, 0, 0);
      body.addBox(0, 1.38, -1.82, 1.76, 0.1, 0.38, trim, 0.18, 0);
    } else if (s === 'muscle') {
      // Widebody V8 Muscle Car with sculpted hood scoop & chrome supercharger
      addAeroHull(body, 2.22, 2.12, 0.3, 0.9, 0.72, 0.72, 2.38, col, 0.06, 0);
      body.addBox(0, 0.6, -0.78, 2.26, 0.6, 3.05, col, 0.06, 0);
      // Sloped windshield + fastback cabin
      addAeroHull(body, 1.86, 1.72, 0.88, 1.3, 0.9, 0.12, 0.82, glass, 0.08, 0);
      body.addBox(0, 1.09, -0.45, 1.84, 0.42, 1.25, col, 0.06, 0);
      addAeroHull(body, 1.88, 1.84, 0.9, 0.94, 1.3, -1.88, -1.02, col, 0.06, 0);
      body.addBox(0, 1.08, -0.5, 1.88, 0.3, 1.0, glass, 0.06, 0);
      // Dual racing stripes along hood & roof
      body.addBox(-0.28, 0.84, 1.52, 0.24, 0.04, 1.65, trim, 0.12, 0);
      body.addBox(0.28, 0.84, 1.52, 0.24, 0.04, 1.65, trim, 0.12, 0);
      body.addBox(-0.28, 1.31, -0.45, 0.24, 0.04, 1.25, trim, 0.12, 0);
      body.addBox(0.28, 1.31, -0.45, 0.24, 0.04, 1.25, trim, 0.12, 0);
      // Chrome V8 Supercharger blower + triple intake valves
      body.addBox(0, 0.96, 1.28, 0.62, 0.34, 0.72, '#CBD5E1', 0.18, 0);
      body.addBox(0, 1.15, 1.46, 0.5, 0.16, 0.24, '#EF4444', 0.65, 0);
      body.addSphere(-0.14, 1.15, 1.58, 0.07, 0.07, 0.05, 6, 8, '#111827', 0, 0);
      body.addSphere(0, 1.15, 1.58, 0.07, 0.07, 0.05, 6, 8, '#111827', 0, 0);
      body.addSphere(0.14, 1.15, 1.58, 0.07, 0.07, 0.05, 6, 8, '#111827', 0, 0);
      // Ducktail wing
      body.addBox(0, 1.02, -2.2, 2.14, 0.22, 0.32, carbon, 0.05, 0);
    } else if (s === 'hyper' || s === 'super') {
      // Sculpted Wedge Supercar / Dragon Hypercar
      const nFlg = carDef.neonTier === 2 ? 2 : 0;
      addAeroHull(body, 2.28, 1.98, 0.24, 0.66, 0.38, 0.72, 2.48, col, 0.08, nFlg);
      body.addBox(0, 0.45, -0.78, 2.3, 0.44, 3.05, col, 0.08, nFlg);
      // Carbon front splitter & side aero blades
      body.addBox(0, 0.22, 2.44, 2.24, 0.08, 0.42, carbon, 0.04, 0);
      body.addBox(-1.16, 0.32, -0.1, 0.14, 0.24, 2.6, carbon, 0.04, 0);
      body.addBox(1.16, 0.32, -0.1, 0.14, 0.24, 2.6, carbon, 0.04, 0);
      body.addBox(-1.14, 0.46, -0.45, 0.08, 0.08, 1.45, trim, 0.75, carDef.neonTier ? 1 : 0);
      body.addBox(1.14, 0.46, -0.45, 0.08, 0.08, 1.45, trim, 0.75, carDef.neonTier ? 1 : 0);
      // Sculpted teardrop glass canopy
      addAeroHull(body, 1.66, 1.38, 0.64, 1.1, 0.68, -0.05, 1.08, glass, 0.12, 0);
      body.addBox(0, 0.92, -0.35, 1.56, 0.38, 0.9, glass, 0.1, 0);
      addAeroHull(body, 1.56, 1.62, 0.66, 0.74, 1.1, -1.75, -0.75, col, 0.08, nFlg);
      body.addBox(0, 1.11, -0.28, 1.24, 0.08, 1.0, col, 0.08, 0);
      // Swan-neck carbon GT wing with glowing endplates
      body.addBox(-0.62, 0.92, -2.02, 0.09, 0.56, 0.38, carbon, 0, 0);
      body.addBox(0.62, 0.92, -2.02, 0.09, 0.56, 0.38, carbon, 0, 0);
      body.addBox(0, 1.2, -2.14, 2.34, 0.09, 0.48, trim, 0.35, carDef.neonTier ? 1 : 0);
      body.addBox(-1.18, 1.18, -2.14, 0.08, 0.32, 0.54, col, 0.25, 0);
      body.addBox(1.18, 1.18, -2.14, 0.08, 0.32, 0.54, col, 0.25, 0);
      if (s === 'hyper') {
        // Dragon dorsal fins + central gold core spine
        body.addOctahedron(0, 1.26, -0.9, 0.14, 0.32, 0.58, '#FDE047', 0.85, 2);
        body.addOctahedron(0, 1.14, -1.52, 0.12, 0.24, 0.42, '#FF3B8D', 0.85, 2);
      }
    } else {
      // Sculpted JDM Drift Coupe
      addAeroHull(body, 2.12, 1.94, 0.28, 0.78, 0.54, 0.75, 2.28, col, 0.06, 0);
      body.addBox(0, 0.54, -0.68, 2.14, 0.52, 2.95, col, 0.06, 0);
      addAeroHull(body, 1.72, 1.54, 0.78, 1.22, 0.8, 0.05, 0.95, glass, 0.08, 0);
      body.addBox(0, 1.02, -0.32, 1.7, 0.4, 0.95, col, 0.06, 0);
      addAeroHull(body, 1.76, 1.68, 0.8, 0.84, 1.2, -1.78, -0.78, glass, 0.08, 0);
      // Front lip & GT wing
      body.addBox(0, 0.25, 2.26, 2.04, 0.09, 0.34, carbon, 0, 0);
      body.addBox(-0.68, 0.92, -1.96, 0.09, 0.38, 0.26, carbon, 0, 0);
      body.addBox(0.68, 0.92, -1.96, 0.09, 0.38, 0.26, carbon, 0, 0);
      body.addBox(0, 1.12, -2.02, 2.08, 0.09, 0.38, trim, 0.25, carDef.neonTier ? 1 : 0);
    }

    if (s !== 'f1') {
      // Flared wheel arches + side mirrors + diffuser + LED lightbars
      addWheelArch(body, -1.04, 1.42, 0.4, 0.36, col);
      addWheelArch(body, 1.04, 1.42, 0.4, 0.36, col);
      addWheelArch(body, -1.04, -1.42, 0.4, 0.36, col);
      addWheelArch(body, 1.04, -1.42, 0.4, 0.36, col);
      // Aero side mirrors
      body.addBox(-1.05, 0.86, 0.62, 0.28, 0.12, 0.18, carbon, 0.05, 0);
      body.addBox(1.05, 0.86, 0.62, 0.28, 0.12, 0.18, carbon, 0.05, 0);
      // Rear diffuser fins
      body.addBox(0, 0.26, -2.26, 1.98, 0.2, 0.24, carbon, 0, 0);
      body.addBox(-0.32, 0.23, -2.34, 0.08, 0.18, 0.22, '#334155', 0, 0);
      body.addBox(0.32, 0.23, -2.34, 0.08, 0.18, 0.22, '#334155', 0, 0);
      // Angled LED Headlights + DRL lightstrip
      body.addBox(-0.68, 0.52, 2.26, 0.46, 0.13, 0.16, '#E0F2FE', 0.95, 0);
      body.addBox(0.68, 0.52, 2.26, 0.46, 0.13, 0.16, '#E0F2FE', 0.95, 0);
      // Full-width glowing LED taillight bar
      body.addBox(0, 0.58, -2.26, 1.72, 0.09, 0.12, '#FF2A55', 0.95, 0);
      body.addBox(-0.72, 0.58, -2.26, 0.42, 0.16, 0.14, '#FF2A55', 0.95, 0);
      body.addBox(0.72, 0.58, -2.26, 0.42, 0.16, 0.14, '#FF2A55', 0.95, 0);
      // Quad Titanium Exhausts
      [-0.62, -0.44, 0.44, 0.62].forEach(ex => {
        body.addCapsule(ex, 0.31, -2.18, ex, 0.31, -2.44, 0.075, 0.075, 8, '#CBD5E1', 0.25, 0);
      });
    }

    // Build reusable high-detail multi-spoke alloy wheel + brake disc + colored caliper
    const buildWheel = () => {
      const wb = new MeshBuilder();
      const r = s === 'f1' ? 0.43 : 0.41;
      const w = s === 'f1' ? 0.40 : 0.34;
      // Tire rubber
      wb.addCapsule(-w * 0.5, 0, 0, w * 0.5, 0, 0, r, r, 16, '#0F172A', 0, 0);
      // Metallic deep rim barrel
      wb.addCapsule(-w * 0.53, 0, 0, w * 0.53, 0, 0, r * 0.64, r * 0.64, 12, '#CBD5E1', 0.14, 0);
      // Inner dark brake rotor + glowing accent caliper
      wb.addCapsule(-w * 0.35, 0, 0, w * 0.35, 0, 0, r * 0.46, r * 0.46, 10, '#334155', 0.05, 0);
      wb.addBox(0, r * 0.34, r * 0.28, w * 0.92, 0.16, 0.18, col, 0.35, 0);
      // 3 crossed rim spoke bars (6-spoke alloy look)
      for (let k = 0; k < 3; k++) {
        const ang = (k * Math.PI) / 3;
        const dy = Math.cos(ang) * r * 0.56;
        const dz = Math.sin(ang) * r * 0.56;
        wb.addCapsule(0, -dy, -dz, 0, dy, dz, 0.045, 0.045, 6, trim, 0.2, 0);
      }
      // Center hub cap
      wb.addCapsule(-w * 0.56, 0, 0, w * 0.56, 0, 0, r * 0.18, r * 0.18, 8, col, 0.3, 0);
      return wb.build(renderer);
    };

    const wheelOffsetX = s === 'f1' ? 1.14 : 1.04;
    const wheelFrontZ = s === 'f1' ? 1.56 : 1.42;
    const wheelRearZ = s === 'f1' ? -1.46 : -1.42;

    return {
      body: body.build(renderer),
      wheelFL: buildWheel(),
      wheelFR: buildWheel(),
      wheelRL: buildWheel(),
      wheelRR: buildWheel(),
      wheelOffsetX,
      wheelFrontZ,
      wheelRearZ,
      wheelY: s === 'f1' ? 0.43 : 0.41
    };
  }

  function buildRingMesh(renderer) {
    const mb = new MeshBuilder();
    mb.addTorus(0, 0, 0, 2.5, 0.34, 22, 10, '#FACC15', 0.9, 0);
    mb.addTorus(0, 0, 0, 1.9, 0.12, 18, 6, '#38BDF8', 0.85, 1);
    mb.addOctahedron(0, 0, 0, 0.72, 0.96, 0.72, '#FEF08A', 0.98, 0);
    return mb.build(renderer);
  }

  function buildBoostMesh(renderer) {
    const mb = new MeshBuilder();
    mb.addBox(0, 0.08, 0, 5.4, 0.12, 7.8, '#0284C7', 0.7, 1);
    mb.addBox(-2.5, 0.18, 0, 0.25, 0.24, 7.8, '#38BDF8', 0.9, 0);
    mb.addBox(2.5, 0.18, 0, 0.25, 0.24, 7.8, '#38BDF8', 0.9, 0);
    mb.addBox(0, 0.15, 1.6, 3.4, 0.12, 1.1, '#FEF08A', 0.95, 0);
    mb.addBox(0, 0.15, -0.4, 3.4, 0.12, 1.1, '#FEF08A', 0.95, 0);
    mb.addBox(0, 0.15, -2.4, 3.4, 0.12, 1.1, '#FEF08A', 0.95, 0);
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
      mb.addCylinder(0, -0.95, 0, WORLD_RADIUS + 56, WORLD_RADIUS + 56, 1.5, 40, '#0284C7', 0.08, 0);
      mb.addTorus(0, -0.18, 0, WORLD_RADIUS + 14, 1.1, 36, 6, '#BAE6FD', 0.4, 0);
      mb.addCylinder(0, -0.35, 0, WORLD_RADIUS + 10, WORLD_RADIUS + 10, 0.8, 36, '#FDE68A', 0, 0);
      mb.addCylinder(0, -0.15, 0, WORLD_RADIUS - 2, WORLD_RADIUS - 2, 0.4, 36, map.groundHex, 0, 0);
    } else {
      mb.addCylinder(0, -0.4, 0, WORLD_RADIUS + 26, WORLD_RADIUS + 26, 0.8, 40, '#090D1F', 0, 0);
      mb.addTorus(0, 0.05, 0, WORLD_RADIUS + 2, 0.65, 36, 6, '#38BDF8', 0.65, 1);
      mb.addCylinder(0, -0.12, 0, WORLD_RADIUS, WORLD_RADIUS, 0.3, 36, map.groundHex, 0, 0);
    }

    // 2. Main Circular Highway (radius ~108, width 26)
    const ringSegs = 48;
    const roadR = 108;
    const roadHalfW = 13.5;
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
        [c0 * (rOut - 0.7), 0.13, s0 * (rOut - 0.7)],
        [c0 * rOut, 0.13, s0 * rOut],
        [c1 * rOut, 0.13, s1 * rOut],
        [c1 * (rOut - 0.7), 0.13, s1 * (rOut - 0.7)],
        map.lineHex, 0.65, 0
      );
      mb.addQuad(
        [c0 * rIn, 0.13, s0 * rIn],
        [c0 * (rIn + 0.7), 0.13, s0 * (rIn + 0.7)],
        [c1 * (rIn + 0.7), 0.13, s1 * (rIn + 0.7)],
        [c1 * rIn, 0.13, s1 * rIn],
        map.accentHex, 0.55, 0
      );
      if (i % 2 === 0) {
        mb.addQuad(
          [c0 * (roadR - 0.4), 0.12, s0 * (roadR - 0.4)],
          [c0 * (roadR + 0.4), 0.12, s0 * (roadR + 0.4)],
          [c1 * (roadR + 0.4), 0.12, s1 * (roadR + 0.4)],
          [c1 * (roadR - 0.4), 0.12, s1 * (roadR - 0.4)],
          '#FFFFFF', 0.4, 0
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

    // 3. Cross Boulevards & Central Drift Plaza + Racing Start/Finish Gantry
    mb.addBox(0, 0.09, 0, 22, 0.05, 210, map.roadHex, 0, 0);
    mb.addBox(0, 0.09, 0, 210, 0.05, 22, map.roadHex, 0, 0);
    mb.addCylinder(0, 0.11, 0, 34, 34, 0.08, 28, map.roadHex, 0, 0);
    mb.addTorus(0, 0.15, 0, 22, 0.48, 28, 8, map.accentHex, 0.75, 0);
    // Checkered Start/Finish Arch at (0, roadR)
    mb.addCapsule(-1, 0, roadR - 13.5, -1, 12, roadR - 13.5, 0.85, 0.7, 10, '#1E293B', 0, 0);
    mb.addCapsule(-1, 0, roadR + 13.5, -1, 12, roadR + 13.5, 0.85, 0.7, 10, '#1E293B', 0, 0);
    mb.addBox(-1, 11.4, roadR, 1.5, 2.2, 28, '#0F172A', 0.1, 0);
    for (let ck = -5; ck <= 5; ck++) {
      mb.addBox(-1, 11.4, roadR + ck * 2.2, 1.62, 1.6, 1.1, ck % 2 === 0 ? '#FFFFFF' : '#FACC15', 0.85, 0);
    }

    // Central Monument / Coastal Lighthouse
    if (map.id === 'sunny_coast') {
      mb.addCylinder(0, 3.2, 0, 3.2, 4.6, 6.4, 16, '#FFFBEB', 0.05, 0);
      mb.addCylinder(0, 6.8, 0, 2.8, 3.2, 2.4, 16, '#EF4444', 0.15, 0);
      mb.addCylinder(0, 9.5, 0, 2.4, 2.8, 3.0, 16, '#FFFBEB', 0.05, 0);
      mb.addSphere(0, 11.8, 0, 2.1, 2.1, 2.1, 8, 12, '#FEF08A', 0.95, 0);
    } else {
      mb.addCylinder(0, 1.6, 0, 4.8, 5.8, 3.2, 16, '#1E293B', 0.12, 0);
      mb.addTorus(0, 3.5, 0, 4.2, 0.35, 18, 6, '#38BDF8', 0.85, 1);
      mb.addOctahedron(0, 6.8, 0, 2.6, 3.8, 2.6, map.lineHex, 0.9, 1);
    }
    colliders.push({ x: 0, z: 0, r: 6.0 });

    // Extra coin rings in plaza & avenues
    [
      [0, 2.3, 46], [0, 2.3, -46], [46, 2.3, 0], [-46, 2.3, 0],
      [16, 2.3, 16], [-16, 2.3, -16]
    ].forEach(([rx, ry, rz]) => {
      coinRings.push({ id: coinRings.length, x: rx, y: ry, z: rz, cooldown: 0 });
    });

    // 4. Stunt Jump Ramps with glowing side rails + High Coin Rings above ramps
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
      const p0 = [tx(-4.4, -5.2), 0.12, tz(-4.4, -5.2)];
      const p1 = [tx(4.4, -5.2), 0.12, tz(4.4, -5.2)];
      const p2 = [tx(4.4, 5.2), 3.4, tz(4.4, 5.2)];
      const p3 = [tx(-4.4, 5.2), 3.4, tz(-4.4, 5.2)];
      mb.addQuad(p0, p1, p2, p3, '#EA580C', 0.35, 0);
      // Glowing center speed strip on ramp
      mb.addQuad(
        [tx(-1.1, -4.8), 0.18, tz(-1.1, -4.8)],
        [tx(1.1, -4.8), 0.18, tz(1.1, -4.8)],
        [tx(1.1, 4.8), 3.45, tz(1.1, 4.8)],
        [tx(-1.1, 4.8), 3.45, tz(-1.1, 4.8)],
        '#FEF08A', 0.9, 0
      );
      mb.addQuad(
        [tx(-4.4, 5.2), 0.1, tz(-4.4, 5.2)],
        [tx(4.4, 5.2), 0.1, tz(4.4, 5.2)],
        p2, p3, '#7C2D12', 0, 0
      );
      // Glowing neon side rails
      mb.addCapsule(p0[0], p0[1] + 0.15, p0[2], p3[0], p3[1] + 0.25, p3[2], 0.2, 0.2, 6, '#38BDF8', 0.85, 0);
      mb.addCapsule(p1[0], p1[1] + 0.15, p1[2], p2[0], p2[1] + 0.25, p2[2], 0.2, 0.2, 6, '#38BDF8', 0.85, 0);

      ramps.push({ x: rc.x, z: rc.z, radius: 5.6, yaw: rc.yaw, boostY: 15.0 });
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
      boostPads.push({ x: bx, z: bz, radius: 5.4 });
    });

    // 6. Sculpted Neon Gantries & Streetlights along the highway
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.22;
      const ax = Math.cos(a) * roadR;
      const az = Math.sin(a) * roadR;
      const tx = Math.cos(a), tz = Math.sin(a);
      const pxL = ax - tx * 12.6, pzL = az - tz * 12.6;
      const pxR = ax + tx * 12.6, pzR = az + tz * 12.6;
      mb.addCapsule(pxL, 0, pzL, pxL, 10.6, pzL, 0.65, 0.52, 8, '#334155', 0, 0);
      mb.addCapsule(pxR, 0, pzR, pxR, 10.6, pzR, 0.65, 0.52, 8, '#334155', 0, 0);
      mb.addCapsule(pxL, 10.6, pzL, pxR, 10.6, pzR, 0.52, 0.52, 8, map.accentHex, 0.8, i % 2);
    }

    // 7. Scenic Illuminated Skyscrapers / Coastal Villas + Beach Umbrellas
    const towerSpots = [
      [-55, -55, 34, '#38BDF8'], [-55, -35, 22, '#A855F7'], [-35, -55, 28, '#22D3EE'],
      [55, -55, 38, '#EC4899'], [55, -35, 21, '#0EA5E9'], [35, -55, 30, '#FACC15'],
      [-55, 55, 32, '#10B981'], [-35, 55, 24, '#3B82F6'], [-55, 35, 20, '#E879F9'],
      [55, 55, 36, '#F97316'], [35, 55, 23, '#06B6D4'], [55, 35, 27, '#818CF8']
    ];
    towerSpots.forEach(([bx, bz, bh, bcol]) => {
      if (map.id === 'sunny_coast') {
        mb.addBox(bx, bh * 0.22, bz, 12.4, bh * 0.44, 12.4, '#FFFBEB', 0.06, 0);
        mb.addBox(bx, bh * 0.45, bz, 13.8, 1.5, 13.8, bcol, 0.3, 0);
        mb.addBox(bx, bh * 0.25, bz, 12.8, 1.8, 12.8, '#38BDF8', 0.55, 0);
        colliders.push({ x: bx, z: bz, r: 7.4 });
      } else {
        mb.addBox(bx, bh * 0.5, bz, 13, bh, 13, '#0B132B', 0.05, 0);
        // Illuminated multi-story window strips!
        for (let fl = 5; fl < bh - 2; fl += 5.5) {
          mb.addBox(bx, fl, bz, 13.35, 1.15, 13.35, bcol, 0.72, 0);
        }
        mb.addBox(bx, bh + 0.5, bz, 13.8, 1.1, 13.8, bcol, 0.9, 0);
        mb.addCapsule(bx, bh + 1.0, bz, bx, bh + 6.5, bz, 0.28, 0.08, 6, '#CBD5E1', 0.3, 0);
        mb.addSphere(bx, bh + 6.7, bz, 0.5, 0.5, 0.5, 6, 8, bcol, 0.95, 0);
        colliders.push({ x: bx, z: bz, r: 8.2 });
      }
    });

    // Outer perimeter sculpted multi-frond palms / glowing cyber trees
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const tr = 144 + (i % 2) * 14;
      const tx = Math.cos(a) * tr, tz = Math.sin(a) * tr;
      if (map.id === 'sunny_coast') {
        mb.addCapsule(tx, 0, tz, tx + 1.1, 10.8, tz, 0.65, 0.38, 8, '#92400E', 0, 0);
        for (let f = 0; f < 5; f++) {
          const fa = (f / 5) * Math.PI * 2 + i * 0.4;
          const fx = tx + 1.1 + Math.cos(fa) * 4.4;
          const fz = tz + Math.sin(fa) * 4.4;
          mb.addCapsule(tx + 1.1, 10.9, tz, fx, 9.6, fz, 0.42, 0.12, 6, '#16A34A', 0.08, 0);
        }
      } else {
        mb.addCapsule(tx, 0, tz, tx, 9.6, tz, 0.7, 0.38, 8, '#1E293B', 0, 0);
        mb.addOctahedron(tx, 12.2, tz, 3.2, 4.4, 3.2, i % 2 === 0 ? '#06B6D4' : '#A855F7', 0.6, 0);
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
