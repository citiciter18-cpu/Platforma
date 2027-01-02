/* Rob Run 3D — неоновый раннер: куб-робот, бесконечная трасса на 3 полосы,
   барьеры, знаки подката, ящики-препятствия и золотые монеты. */
window.RobRunWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;

  const LANES = [-1.7, 0, 1.7];
  const CHUNK_LEN = 24;
  const CHUNKS = 6;

  function box(mb, x, y, z, sx, sy, sz, c, e) { mb.addBox(x, y, z, sx, sy, sz, c, e === undefined ? 0.05 : e, 0); }
  function sph(mb, x, y, z, rx, ry, rz, c, e, l1, l2) { mb.addSphere(x, y, z, rx, ry, rz, l1 || 9, l2 || 11, c, e === undefined ? 0.05 : e, 0); }
  function cap(mb, x1, y1, z1, x2, y2, z2, r1, r2, c, e, seg) { mb.addCapsule(x1, y1, z1, x2, y2, z2, r1, r2, seg || 8, c, e === undefined ? 0.05 : e, 0); }
  function cyl(mb, x, y, z, rt, rb, h, c, e, seg) { mb.addCylinder(x, y, z, rt, rb, h, seg || 12, c, e === undefined ? 0.05 : e, 0); }
  function octa(mb, x, y, z, rx, ry, rz, c, e) { mb.addOctahedron(x, y, z, rx, ry, rz, c, e === undefined ? 0.08 : e, 0); }

  /* Один отрезок трассы длиной CHUNK_LEN (локально z от 0 до -24). */
  function buildChunk(renderer) {
    const mb = new MeshBuilder();
    const ROAD = '#232733', WALK = '#2E3444', NEON = '#22D3EE';
    box(mb, 0, -0.06, -12, 7.4, 0.12, CHUNK_LEN, ROAD, 0.02);
    box(mb, -4.3, 0.02, -12, 1.7, 0.24, CHUNK_LEN, WALK, 0.02);
    box(mb, 4.3, 0.02, -12, 1.7, 0.24, CHUNK_LEN, WALK, 0.02);
    // Неоновые кромки трассы
    box(mb, -3.55, 0.02, -12, 0.12, 0.06, CHUNK_LEN, NEON, 0.95);
    box(mb, 3.55, 0.02, -12, 0.12, 0.06, CHUNK_LEN, NEON, 0.95);
    // Разметка полос
    for (let z = -2; z >= -22; z -= 4) {
      box(mb, -0.85, 0.015, z, 0.14, 0.03, 1.7, '#E5E7EB', 0.30);
      box(mb, 0.85, 0.015, z, 0.14, 0.03, 1.7, '#E5E7EB', 0.30);
    }
    // Фонари по краям
    for (const sx of [-1, 1]) for (const z of [-4, -12, -20]) {
      cyl(mb, sx * 3.95, 1.55, z, 0.045, 0.065, 3.1, '#3A4356', 0.08, 7);
      cap(mb, sx * 3.95, 3.05, z, sx * 3.45, 3.22, z, 0.035, 0.030, '#3A4356', 0.08, 6);
      sph(mb, sx * 3.42, 3.18, z, 0.11, 0.11, 0.11, '#FDE68A', 1.25, 7, 9);
    }
    // Здания по бокам с светящимися окнами (детерминированно, чтобы чанки совпадали)
    let seed = 1234567;
    const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const bColors = ['#171B29', '#1E2436', '#151A2A', '#20263C'];
    for (const sx of [-1, 1]) {
      for (let bi = 0; bi < 3; bi++) {
        const bz = -3.5 - bi * 8;
        const bh = 4.5 + rnd() * 7.5;
        const bw = 3.2 + rnd() * 1.2;
        const bx = sx * (7.3 + rnd() * 1.2);
        const col = bColors[(rnd() * bColors.length) | 0];
        box(mb, bx, bh / 2, bz, bw, bh, 4.6, col, 0.02);
        // Крыша-пирамидка
        octa(mb, bx, bh + 0.35, bz, bw * 0.42, 0.45, 1.9, '#0F1420', 0.03);
        // Окна на грани к трассе
        const faceX = bx - sx * (bw / 2 + 0.03);
        const rows = Math.max(2, Math.floor(bh / 1.5));
        for (let ry = 0; ry < rows; ry++) for (let rz = 0; rz < 3; rz++) {
          const lit = rnd() > 0.42;
          box(mb, faceX, 1.0 + ry * 1.45, bz - 1.4 + rz * 1.4, 0.05, 0.62, 0.62,
            lit ? (rnd() > 0.25 ? '#FACC15' : '#7DD3FC') : '#0B0F16', lit ? 0.85 : 0.02);
        }
      }
    }
    // Наземные светящиеся стрелки-подсказки на асфальте
    for (const z of [-7, -15, -23]) {
      octa(mb, 0, 0.02, z, 0.5, 0.03, 0.9, '#22D3EE', 0.85);
    }
    return mb.build(renderer);
  }

  /* Робот целиком смотрит в -Z (от камеры). Корпус — один меш. */
  function buildRobotBody(renderer) {
    const mb = new MeshBuilder();
    const MAIN = '#E8EDF5', DARK = '#1F2937', ORANGE = '#F97316', STEEL = '#64748B', CYAN = '#22D3EE';
    // Таз и торс
    box(mb, 0, 1.04, 0, 0.46, 0.24, 0.32, DARK, 0.05);
    box(mb, 0, 1.42, 0, 0.54, 0.58, 0.36, MAIN, 0.06);
    box(mb, 0, 1.20, 0, 0.56, 0.10, 0.38, ORANGE, 0.10); // поясная полоса
    // Грудь спереди (-Z): тёмная панель, светящееся ядро, вентиляционные прорези
    box(mb, 0, 1.46, -0.20, 0.40, 0.38, 0.05, '#111827', 0.06);
    sph(mb, 0, 1.50, -0.24, 0.10, 0.10, 0.045, CYAN, 1.35, 9, 11);
    sph(mb, 0, 1.50, -0.265, 0.045, 0.045, 0.020, '#A5F3FC', 1.5, 6, 8);
    for (const xx of [-0.12, 0, 0.12]) box(mb, xx, 1.30, -0.235, 0.055, 0.10, 0.02, '#374151', 0.06);
    // Рюкзак-батарея на спине (+Z, виден камере)
    box(mb, 0, 1.44, 0.24, 0.42, 0.46, 0.15, '#475569', 0.06);
    box(mb, -0.11, 1.44, 0.33, 0.08, 0.32, 0.03, CYAN, 1.05);
    box(mb, 0.11, 1.44, 0.33, 0.08, 0.32, 0.03, CYAN, 1.05);
    box(mb, 0, 1.44, 0.33, 0.07, 0.32, 0.03, '#22D3EE', 0.8);
    // Шея и голова с экраном-лицом
    cyl(mb, 0, 1.76, -0.01, 0.11, 0.13, 0.12, STEEL, 0.10, 10);
    box(mb, 0, 2.02, -0.01, 0.56, 0.48, 0.46, MAIN, 0.06);
    box(mb, 0, 2.02, -0.25, 0.44, 0.34, 0.03, '#0B1220', 0.08);
    box(mb, -0.115, 2.10, -0.275, 0.075, 0.11, 0.02, CYAN, 1.45);
    box(mb, 0.115, 2.10, -0.275, 0.075, 0.11, 0.02, CYAN, 1.45);
    box(mb, 0, 1.90, -0.275, 0.17, 0.04, 0.02, CYAN, 1.1);
    // Ушные диски и антенна с золотым шариком
    cap(mb, -0.30, 2.02, -0.01, -0.34, 2.02, -0.01, 0.075, 0.075, ORANGE, 0.10, 8);
    cap(mb, 0.30, 2.02, -0.01, 0.34, 2.02, -0.01, 0.075, 0.075, ORANGE, 0.10, 8);
    cap(mb, 0.17, 2.24, 0.02, 0.20, 2.48, 0.02, 0.022, 0.018, STEEL, 0.12, 6);
    sph(mb, 0.205, 2.53, 0.02, 0.055, 0.055, 0.055, '#F2B134', 0.85, 7, 9);
    // Плечевые шарниры
    sph(mb, -0.33, 1.62, 0, 0.11, 0.11, 0.11, ORANGE, 0.10, 8, 10);
    sph(mb, 0.33, 1.62, 0, 0.11, 0.11, 0.11, ORANGE, 0.10, 8, 10);
    return mb.build(renderer);
  }

  /* Рука от плечевого пивота (0,0,0), свисает вниз -Y. */
  function buildRobotArm(renderer) {
    const mb = new MeshBuilder();
    cap(mb, 0, 0.02, 0, 0, -0.28, 0, 0.080, 0.070, '#E8EDF5', 0.06, 8);
    sph(mb, 0, -0.30, 0, 0.075, 0.075, 0.075, '#F97316', 0.10, 7, 9);
    cap(mb, 0, -0.30, 0, 0, -0.54, -0.02, 0.065, 0.058, '#64748B', 0.08, 8);
    sph(mb, 0, -0.62, -0.03, 0.095, 0.10, 0.095, '#1F2937', 0.06, 8, 10);
    sph(mb, 0.07, -0.60, -0.06, 0.045, 0.045, 0.045, '#1F2937', 0.06, 6, 8);
    return mb.build(renderer);
  }

  /* Нога от бедренного пивота (0,0,0), ступня смотрит в -Z. */
  function buildRobotLeg(renderer) {
    const mb = new MeshBuilder();
    cap(mb, 0, 0.02, 0, 0, -0.40, 0, 0.095, 0.082, '#E8EDF5', 0.06, 8);
    sph(mb, 0, -0.42, 0, 0.082, 0.082, 0.082, '#F97316', 0.10, 7, 9);
    cap(mb, 0, -0.42, 0, 0, -0.78, -0.01, 0.072, 0.062, '#334155', 0.06, 8);
    box(mb, 0, -0.88, -0.06, 0.17, 0.09, 0.32, '#F97316', 0.10);
    box(mb, 0, -0.945, -0.10, 0.18, 0.05, 0.34, '#1F2937', 0.06);
    return mb.build(renderer);
  }

  function buildObstacle(renderer, kind) {
    const mb = new MeshBuilder();
    if (kind === 'low') {
      // Барьер-прыжок: полосатый брусок на ножках
      box(mb, 0, 0.74, 0, 1.55, 0.17, 0.12, '#F59E0B', 0.12);
      for (let i = 0; i < 5; i++) box(mb, -0.62 + i * 0.31, 0.74, 0.065, 0.15, 0.17, 0.02, '#111827', 0.06);
      box(mb, 0, 0.60, 0, 1.55, 0.05, 0.08, '#F8FAFC', 0.20);
      for (const sx of [-1, 1]) {
        box(mb, sx * 0.66, 0.33, 0, 0.10, 0.66, 0.18, '#374151', 0.06);
        box(mb, sx * 0.66, 0.04, 0.02, 0.16, 0.08, 0.42, '#1F2937', 0.06);
      }
    } else if (kind === 'over') {
      // Знак-подкат: стойки и планка сверху с табличкой-стрелками
      for (const sx of [-1, 1]) {
        box(mb, sx * 0.88, 0.95, 0, 0.11, 1.9, 0.14, '#374151', 0.06);
        box(mb, sx * 0.88, 0.05, 0.03, 0.20, 0.10, 0.44, '#1F2937', 0.06);
      }
      box(mb, 0, 1.78, 0, 1.95, 0.36, 0.15, '#DC2626', 0.12);
      box(mb, 0, 1.78, 0.09, 1.35, 0.22, 0.03, '#F8FAFC', 0.35);
      for (const xx of [-0.42, 0, 0.42]) octa(mb, xx, 1.78, 0.115, 0.09, 0.09, 0.025, '#DC2626', 0.25);
      for (let i = 0; i < 6; i++) box(mb, -0.80 + i * 0.32, 1.62, 0.02, 0.07, 0.10, 0.05, '#F59E0B', 0.5);
    } else {
      // Ящик-стена: деревянные ящики крест-накрест
      box(mb, 0, 0.85, 0, 1.65, 1.7, 0.55, '#8B5E34', 0.04);
      box(mb, 0, 1.92, 0, 1.15, 0.45, 0.5, '#A06A38', 0.04);
      cap(mb, -0.75, 0.15, 0.29, 0.75, 1.55, 0.29, 0.045, 0.045, '#5B3A1E', 0.04, 6);
      cap(mb, 0.75, 0.15, 0.29, -0.75, 1.55, 0.29, 0.045, 0.045, '#5B3A1E', 0.04, 6);
      box(mb, 0, 0.85, 0.29, 1.65, 0.09, 0.03, '#5B3A1E', 0.04);
      box(mb, 0, 0.85, 0.29, 0.09, 1.7, 0.03, '#5B3A1E', 0.04);
      octa(mb, 0, 1.92, 0.27, 0.16, 0.16, 0.04, '#FACC15', 0.7);
    }
    return mb.build(renderer);
  }

  function buildCoin(renderer) {
    const mb = new MeshBuilder();
    octa(mb, 0, 0, 0, 0.30, 0.30, 0.09, '#FACC15', 0.75);
    octa(mb, 0, 0, 0.035, 0.19, 0.19, 0.05, '#FDE68A', 1.1);
    octa(mb, 0, 0, -0.035, 0.19, 0.19, 0.05, '#FDE68A', 1.1);
    return mb.build(renderer);
  }

  function buildRobot(renderer) {
    return {
      body: buildRobotBody(renderer),
      armL: buildRobotArm(renderer),
      armR: buildRobotArm(renderer),
      legL: buildRobotLeg(renderer),
      legR: buildRobotLeg(renderer)
    };
  }

  return { buildChunk, buildRobot, buildObstacle, buildCoin, LANES, CHUNK_LEN, CHUNKS };
})();
