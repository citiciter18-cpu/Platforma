/* Вайс-Сити VI — неоновый прибрежный город (Vice City style) для GTA-подобной игры.
   Остров 690x690, пляж и океан на востоке, пирс, арт-деко небоскрёбы, пальмы, неон. */
window.Vice6World3D = (function () {
  const { MeshBuilder } = window.Engine3D;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const STREETS = [-270, -210, -150, -90, -30, 30, 90, 150, 210, 270];
  const STREET_X = STREETS.concat([288]); // + Ocean Drive вдоль пляжа
  const HALF = 345;

  const PASTELS = ['#F7A8B8', '#FBD38D', '#A7F3D0', '#BAE6FD', '#FDE68A', '#FBCFE8', '#FED7AA', '#F8FAFC', '#FCA5A5', '#99F6E4', '#DDD6FE', '#FECACA', '#F472B6', '#2DD4BF', '#FBBF24', '#A78BFA', '#6EE7B7', '#FDBA74'];
  const NEONS = ['#FF2BD6', '#00E5FF', '#FFEA00', '#FF6B00', '#7C4DFF', '#00FF9D', '#FF3860'];
  const GLASS_DARK = '#16324F';

  function buildCity(renderer) {
    const rnd = mulberry32(20260606);
    const mb = new MeshBuilder();
    const colliders = [];
    const crates = [];
    const cashSpawns = [];
    const bathers = [];
    const palms = [];
    const lamps = [];

    /* ---------- Вода и остров ---------- */
    mb.addBox(300, -0.85, 0, 2100, 0.9, 2100, '#0B6E96', 0.10, 0); // океан (верх на -0.4)
    mb.addBox(0, -0.62, 0, HALF * 2 + 24, 1.24, HALF * 2 + 24, '#A8B0BA', 0.0, 0); // основание острова (верх y=0)
    mb.addBox(322, 0.01, 0, 56, 0.06, HALF * 2, '#EFDCB0', 0.0, 0); // пляжный песок (x 294..350)
    mb.addBox(297, 0.03, 0, 6, 0.10, HALF * 2, '#D6CDB4', 0.0, 0); // променад

    // Отдалённый силуэт города через залив (запад)
    for (let i = 0; i < 11; i++) {
      const bx = -640 - rnd() * 180, bz = -420 + i * 85 + rnd() * 30;
      const bh = 40 + rnd() * 110;
      mb.addBox(bx, bh / 2 - 2, bz, 46 + rnd() * 30, bh, 40 + rnd() * 26, '#3B4A66', 0.05, 0);
    }

    /* ---------- Дороги ---------- */
    const ASPH = '#23262E';
    const roadY = 0.045;
    for (const s of STREETS) {
      mb.addBox(s, roadY, 0, 14, 0.09, HALF * 2, ASPH, 0.0, 0);       // вдоль Z (верх ~0.09)
      mb.addBox(0, roadY + 0.012, s, HALF * 2, 0.09, 14, '#262A33', 0.0, 0); // вдоль X
    }
    mb.addBox(288, roadY, 0, 12, 0.09, HALF * 2, ASPH, 0.0, 0); // Ocean Drive
    // Разметка полос
    const dash = (x, z, vert) => {
      for (const s of STREETS) {
        if (Math.abs((vert ? z : x) - s) < 11) continue;
      }
      if (vert) mb.addBox(x, 0.105, z, 0.28, 0.02, 2.4, '#E8EDF2', 0.06, 0);
      else mb.addBox(x, 0.117, z, 2.4, 0.02, 0.28, '#E8EDF2', 0.06, 0);
    };
    for (const s of STREETS) {
      for (let t = -HALF + 6; t <= HALF - 6; t += 9) {
        let skip = false;
        for (const s2 of STREETS) if (Math.abs(t - s2) < 10) { skip = true; break; }
        if (!skip) { dash(s, t, true); dash(t, s, false); }
      }
    }
    for (let t = -HALF + 6; t <= HALF - 6; t += 9) {
      let skip = false;
      for (const s2 of STREETS) if (Math.abs(t - s2) < 10) { skip = true; break; }
      if (!skip) dash(288, t, true);
    }

    /* ---------- Светофоры и фонари на перекрёстках ---------- */
    const trafficLight = (x, z, faceX) => {
      mb.addCylinder(x, 1.9, z, 0.07, 0.09, 3.8, 6, '#1F2937', 0.02, 0);
      mb.addBox(x, 3.5, z, 0.34, 1.0, 0.30, '#111827', 0.02, 0);
      const fx = faceX ? x - 0.20 : x, fz = faceX ? z : z - 0.20;
      mb.addSphere(fx, 3.82, fz, 0.085, 0.085, 0.085, 5, 7, '#FF3B30', 0.85, 0);
      mb.addSphere(fx, 3.52, fz, 0.085, 0.085, 0.085, 5, 7, '#FFB020', 0.18, 0);
      mb.addSphere(fx, 3.22, fz, 0.085, 0.085, 0.085, 5, 7, '#22C55E', 0.18, 0);
    };
    for (const sx of STREETS) {
      for (const sz of STREETS) {
        trafficLight(sx + 8.2, sz + 8.2, true);
        if (rnd() < 0.8) lamps.push({ x: sx - 8.4, z: sz - 8.4, yaw: Math.atan2(Math.sign(sx) || 1, Math.sign(sz) || 1) });
        if (rnd() < 0.5) lamps.push({ x: sx + 8.4, z: sz - 8.4, yaw: Math.atan2(-(Math.sign(sx) || 1), Math.sign(sz) || 1) });
      }
    }

    /* ---------- Кварталы и здания ---------- */
    const edges = [-HALF].concat(STREETS.flatMap(s => [s - 7, s + 7])).concat([HALF]);
    const cells = [];
    for (let i = 0; i < edges.length; i += 2) cells.push([edges[i], edges[i + 1]]);
    const pick = arr => arr[Math.floor(rnd() * arr.length)];

    for (const [cx0, cx1] of cells) {
      for (const [cz0, cz1] of cells) {
        if (cx0 >= 277) continue; // пляжная полоса — без застройки
        const cellW = cx1 - cx0, cellD = cz1 - cz0;
        const cols = cellW > 56 ? 3 : 2, rows = cellD > 56 ? 3 : 2;
        const pw = cellW / cols, pd = cellD / rows;
        for (let i = 0; i < cols; i++) {
          for (let j = 0; j < rows; j++) {
            const px = cx0 + pw * (i + 0.5), pz = cz0 + pd * (j + 0.5);
            if (rnd() < 0.26) {
              // Парк / пустой участок: пальмы, скамейки, ящики
              const np = 1 + Math.floor(rnd() * 3);
              for (let k = 0; k < np; k++) palms.push({ x: px + (rnd() - 0.5) * pw * 0.7, z: pz + (rnd() - 0.5) * pd * 0.7, s: 0.9 + rnd() * 0.5, yaw: rnd() * 6.28 });
              mb.addBox(px, 0.12, pz, Math.min(pw, pd) * 0.8, 0.24, 0.5, '#92400E', 0.0, 0);
              for (let fk = 0; fk < 7; fk++) {
                mb.addSphere(px + (rnd() - 0.5) * pw * 0.7, 0.28, pz + (rnd() - 0.5) * pd * 0.7, 0.10, 0.10, 0.10, 5, 6, pick(NEONS), 0.5, 0);
              }
              if (rnd() < 0.5) crates.push({ x: px + (rnd() - 0.5) * 6, z: pz + (rnd() - 0.5) * 6 });
              continue;
            }
            const centerD = Math.hypot(px, pz);
            const downtown = Math.max(0, 1 - centerD / 400);
            const h = 9 + rnd() * 12 + downtown * downtown * 46 + rnd() * 6;
            const w = pw * (0.62 + rnd() * 0.22), d = pd * (0.62 + rnd() * 0.22);
            const col = pick(PASTELS);
            const lit = rnd() < 0.55;
            // Тепло здания (верх y0 → h)
            mb.addBox(px, h / 2, pz, w, h, d, col, 0.02, 0);
            // Стеклянный первый этаж
            mb.addBox(px, 1.6, pz, w + 0.18, 3.2, d + 0.18, GLASS_DARK, lit ? 0.35 : 0.18, 0);
            // Окна-полосы по этажам
            const floors = Math.floor(h / 3.4);
            const winCol = lit ? '#FFD98A' : '#2A4A73';
            const winEm = lit ? 0.6 : 0.3;
            for (let f = 1; f < floors; f++) {
              const y = f * 3.4 + 0.4;
              mb.addBox(px, y, pz - d / 2 - 0.04, w * 0.9, 1.35, 0.07, winCol, winEm, 0);
              mb.addBox(px, y, pz + d / 2 + 0.04, w * 0.9, 1.35, 0.07, winCol, winEm, 0);
              if (h > 20) {
                mb.addBox(px - w / 2 - 0.04, y, pz, 0.07, 1.35, d * 0.9, winCol, winEm, 0);
                mb.addBox(px + w / 2 + 0.04, y, pz, 0.07, 1.35, d * 0.9, winCol, winEm, 0);
              }
            }
            // Крыша и парапет
            mb.addBox(px, h + 0.25, pz, w + 0.5, 0.5, d + 0.5, '#334155', 0.03, 0);
            if (rnd() < 0.4) mb.addBox(px + (rnd() - 0.5) * w * 0.4, h + 1.1, pz + (rnd() - 0.5) * d * 0.4, w * 0.3, 1.6, d * 0.3, '#475569', 0.02, 0);
            if (h > 34 && rnd() < 0.45) {
              mb.addCylinder(px, h + 2.4, pz, 0.07, 0.10, 4.4, 5, '#64748B', 0.05, 0);
              mb.addSphere(px, h + 4.7, pz, 0.22, 0.22, 0.22, 5, 7, '#FF3B30', 1.1, 0);
            }
            if (h > 24 && rnd() < 0.18) {
              // Водонапорная башня
              mb.addCylinder(px, h + 2.6, pz, 1.5, 1.5, 2.6, 8, '#975A3C', 0.02, 0);
              mb.addCone(px, h + 4.6, pz, 1.9, 1.4, 8, '#7C4A2D', 0.02, 0);
            }
            // Неоновая вывеска
            if (rnd() < 0.38) {
              const neonCol = pick(NEONS);
              const signH = Math.min(h * 0.55, 16);
              const sxOff = (rnd() - 0.5) * w * 0.5;
              mb.addBox(px + sxOff, signH / 2 + 3.4, pz + d / 2 + 0.22, 0.85, signH, 0.16, neonCol, 1.25, 1);
              mb.addBox(px + sxOff, signH / 2 + 3.4, pz + d / 2 + 0.22, 1.15, signH + 0.3, 0.08, '#0F172A', 0.02, 0);
              const poolR = Math.max(2.6, Math.min(5.5, signH * 0.32));
              mb.addCylinder(px + sxOff, 0.13, pz + d / 2 + poolR * 0.55, poolR, poolR, 0.05, 12, neonCol, 0.34, 0);
            }
            // Яркое граффити (радужные полосы) на фасаде
            if (rnd() < 0.15) {
              const muralCols = ['#FF3860', '#FFB020', '#4ADE80', '#00E5FF', '#8B5CF6'];
              const mz2 = pz + d / 2 + 0.06;
              for (let ms = 0; ms < 5; ms++) {
                mb.addBox(px, 4.4 + ms * 1.18, mz2, w * 0.72 - ms * 1.7, 0.98, 0.08, muralCols[ms], 0.30, 0);
              }
            }
            colliders.push({ minX: px - w / 2 - 0.35, maxX: px + w / 2 + 0.35, minZ: pz - d / 2 - 0.35, maxZ: pz + d / 2 + 0.35 });
            if (rnd() < 0.16) crates.push({ x: px + (w / 2 + 1.6) * (rnd() < 0.5 ? -1 : 1), z: pz + (rnd() - 0.5) * d });
          }
        }
      }
    }

    /* ---------- Пляж: пальмы, зонтики, вышки, пирс, лодки ---------- */
    for (let z = -330; z <= 330; z += 17) {
      palms.push({ x: 300 + rnd() * 3.5, z: z + (rnd() - 0.5) * 6, s: 1.15 + rnd() * 0.5, yaw: rnd() * 6.28 });
      if (rnd() < 0.55) palms.push({ x: 283.5, z: z + 8 + (rnd() - 0.5) * 5, s: 1.0 + rnd() * 0.45, yaw: rnd() * 6.28 });
    }
    const UMB = ['#FF3860', '#FFB020', '#00E5FF', '#FF2BD6', '#00FF9D'];
    for (let i = 0; i < 30; i++) {
      const ux = 308 + rnd() * 30, uz = -320 + rnd() * 640;
      mb.addCylinder(ux, 0.9, uz, 0.045, 0.045, 1.9, 5, '#E2E8F0', 0.05, 0);
      mb.addCone(ux, 2.05, uz, 1.7, 0.55, 8, pick(UMB), 0.06, 0);
      mb.addBox(ux + 0.8, 0.12, uz + 0.5, 1.7, 0.16, 0.6, pick(UMB), 0.08, 0); // цветное полотенце
      if (rnd() < 0.45) bathers.push({ x: ux + 0.8, z: uz + 0.5, yaw: Math.PI / 2 + (rnd() - 0.5) * 0.6 });
    }
    for (const tz of [-170, 0, 170]) {
      // Спасательная вышка
      mb.addBox(318, 1.2, tz, 0.18, 2.4, 0.18, '#E2E8F0', 0.03, 0);
      mb.addBox(318, 1.2, tz - 2.2, 0.18, 2.4, 0.18, '#E2E8F0', 0.03, 0);
      mb.addBox(316.9, 1.2, tz - 1.1, 0.18, 2.4, 0.18, '#E2E8F0', 0.03, 0);
      mb.addBox(319.1, 1.2, tz - 1.1, 0.18, 2.4, 0.18, '#E2E8F0', 0.03, 0);
      mb.addBox(318, 2.6, tz - 1.1, 2.8, 0.16, 3.2, '#F8FAFC', 0.03, 0);
      mb.addBox(318, 3.3, tz - 1.1, 2.2, 1.3, 2.2, '#FF3860', 0.06, 0);
      mb.addCone(318, 4.35, tz - 1.1, 2.0, 0.9, 4, '#F8FAFC', 0.03, 0);
      colliders.push({ minX: 316.4, maxX: 319.6, minZ: tz - 2.6, maxZ: tz + 0.4 });
    }
    // Пирс (z=140)
    mb.addBox(385, 0.12, 140, 84, 0.35, 11, '#92400E', 0.0, 0);
    mb.addBox(432, 0.12, 140, 22, 0.35, 20, '#92400E', 0.0, 0);
    for (let px = 352; px <= 440; px += 12) {
      mb.addCylinder(px, -0.6, 134.8, 0.3, 0.3, 1.8, 6, '#78350F', 0.0, 0);
      mb.addCylinder(px, -0.6, 145.2, 0.3, 0.3, 1.8, 6, '#78350F', 0.0, 0);
    }
    // Лодки у пирса и берега
    const boat = (x, z, yawC, col, sail) => {
      mb.addBox(x, 0.15, z, 3.2, 0.9, 8.5, col, 0.04, 0);
      mb.addBox(x + 0.4, 0.85, z + 0.8, 2.2, 0.7, 3.0, '#F8FAFC', 0.04, 0);
      if (sail) {
        mb.addCylinder(x - 0.6, 3.4, z - 1.2, 0.09, 0.09, 6.4, 5, '#E2E8F0', 0.03, 0);
        mb.addBox(x - 0.6, 3.6, z - 1.2, 0.08, 4.6, 2.6, '#F8FAFC', 0.06, 0);
      }
    };
    boat(368, 118, 0, '#EF4444', true);
    boat(390, 162, 0, '#38BDF8', false);
    boat(356, -210, 0, '#FACC15', true);
    boat(400, -60, 0, '#22C55E', true);

    /* ---------- Площадки Pay'n'Spray (перекраска) ---------- */
    const repairZones = [
      { x: 210, z: -263 }, { x: -210, z: 263 }, { x: 288, z: 190 }
    ];
    for (const rz of repairZones) {
      mb.addCylinder(rz.x, 0.16, rz.z, 3.4, 3.4, 0.12, 14, '#0E7490', 0.45, 1);
      mb.addBox(rz.x, 0.26, rz.z, 2.6, 0.08, 0.55, '#F8FAFC', 0.5, 0);
      mb.addBox(rz.x, 0.26, rz.z, 0.55, 0.08, 2.6, '#F8FAFC', 0.5, 0);
    }

    /* ---------- Точки наличных ---------- */
    for (let i = 0; i < 34; i++) {
      const s1 = pick(STREETS), s2 = pick(STREETS);
      cashSpawns.push({ x: s1 + (rnd() < 0.5 ? -10.5 : 10.5), z: s2 + (rnd() < 0.5 ? -10.5 : 10.5) });
    }
    for (let i = 0; i < 8; i++) cashSpawns.push({ x: 300 + rnd() * 28, z: -300 + rnd() * 600 });

    /* ---------- Пальмы: коллайдеры ---------- */
    for (const p of palms) {
      if (Math.abs(p.x) > 282 && p.x < 296) continue; // не на променаде вплотную
      colliders.push({ minX: p.x - 0.45, maxX: p.x + 0.45, minZ: p.z - 0.45, maxZ: p.z + 0.45 });
    }

    /* ---------- Отдельные меши ---------- */
    const palmMb = new MeshBuilder();
    palmMb.addCapsule(0, 0, 0, 0.28, 1.9, 0, 0.17, 0.13, 6, '#8A6B4F', 0.02, 0);
    palmMb.addCapsule(0.28, 1.9, 0, 0.62, 3.5, 0, 0.13, 0.10, 6, '#8A6B4F', 0.02, 0);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const dx = Math.cos(a), dz = Math.sin(a);
      palmMb.addCapsule(0.62, 3.5, 0, 0.62 + dx * 2.1, 2.55, dz * 2.1, 0.10, 0.03, 5, '#1E9E52', 0.05, 0);
      palmMb.addCapsule(0.62, 3.5, 0, 0.62 + dx * 1.2, 3.15, dz * 1.2, 0.07, 0.04, 5, '#27B85F', 0.05, 0);
    }
    palmMb.addSphere(0.62, 3.35, 0, 0.20, 0.20, 0.20, 5, 7, '#975A3C', 0.02, 0);
    const palmMesh = palmMb.build(renderer);

    const lampMb = new MeshBuilder();
    lampMb.addCapsule(0, 0, 0, 0, 4.4, 0, 0.07, 0.055, 6, '#1F2937', 0.03, 0);
    lampMb.addCapsule(0, 4.4, 0, 1.15, 4.75, 0, 0.05, 0.045, 5, '#1F2937', 0.03, 0);
    lampMb.addSphere(1.25, 4.62, 0, 0.17, 0.13, 0.17, 5, 8, '#FFE9B8', 1.15, 0);
    const lampMesh = lampMb.build(renderer);

    const crateMb = new MeshBuilder();
    crateMb.addBox(0, 0.45, 0, 0.92, 0.9, 0.92, '#B45309', 0.02, 0);
    crateMb.addBox(0, 0.45, 0.48, 0.98, 0.16, 0.05, '#92400E', 0.02, 0);
    crateMb.addBox(0, 0.45, -0.48, 0.98, 0.16, 0.05, '#92400E', 0.02, 0);
    crateMb.addBox(0.48, 0.45, 0, 0.05, 0.16, 0.98, '#92400E', 0.02, 0);
    crateMb.addBox(-0.48, 0.45, 0, 0.05, 0.16, 0.98, '#92400E', 0.02, 0);
    crateMb.addBox(0, 0.93, 0, 0.98, 0.06, 0.98, '#D97706', 0.02, 0);
    const crateMesh = crateMb.build(renderer);

    const cashMb = new MeshBuilder();
    cashMb.addBox(0, 0.30, 0, 0.62, 0.30, 0.40, '#22C55E', 0.75, 0);
    cashMb.addBox(0, 0.30, 0, 0.66, 0.10, 0.44, '#F8FAFC', 0.5, 0);
    const cashMesh = cashMb.build(renderer);

    const packMb = new MeshBuilder();
    packMb.addBox(0, 0.42, 0, 0.85, 0.62, 0.85, '#FFB020', 0.85, 0);
    packMb.addBox(0, 0.42, 0, 0.92, 0.16, 0.24, '#7C2D12', 0.3, 0);
    packMb.addBox(0, 0.42, 0, 0.24, 0.16, 0.92, '#7C2D12', 0.3, 0);
    // Раскрыв сверху (крышка приоткрыта) — маркер задачи
    packMb.addBox(0, 0.78, -0.30, 0.85, 0.10, 0.30, '#F59E0B', 0.85, 0);
    const packageMesh = packMb.build(renderer);

    const beamMb = new MeshBuilder();
    beamMb.addCylinder(0, 16, 0, 0.62, 0.62, 32, 10, '#FFD34D', 1.05, 1);
    beamMb.addCylinder(0, 0.14, 0, 3.4, 3.4, 0.10, 16, '#FFD34D', 0.9, 1);
    beamMb.addCylinder(0, 0.24, 0, 2.2, 2.2, 0.10, 14, '#FFF3C4', 1.0, 1);
    const beamMesh = beamMb.build(renderer);

    // Мигалка полиции: две отдельные половинки (красная/синяя) — мигаем по очереди
    const mkLightHalf = (x, col) => {
      const m = new MeshBuilder();
      m.addBox(x, 0, 0, 0.52, 0.16, 0.30, col, 1.5, 1);
      m.addBox(x, -0.10, 0, 0.56, 0.05, 0.34, '#111827', 0.05, 0);
      return m.build(renderer);
    };
    const lightRedMesh = mkLightHalf(-0.30, '#FF2233');
    const lightBlueMesh = mkLightHalf(0.30, '#2266FF');

    // Световые пятна фонарей на асфальте
    for (const l of lamps) {
      mb.addCylinder(l.x, 0.12, l.z, 3.1, 3.1, 0.05, 10, '#FFDF9E', 0.30, 0);
    }
    // Праздничные флажки над променадом
    const FLAG_COLS = ['#FF3860', '#FFB020', '#4ADE80', '#00E5FF', '#FF2BD6', '#FACC15'];
    let flagIdx = 0;
    for (let fz = -324; fz < 324; fz += 24) {
      mb.addCylinder(294.6, 1.7, fz, 0.05, 0.05, 3.4, 5, '#E2E8F0', 0.05, 0);
      mb.addCylinder(299.4, 1.7, fz, 0.05, 0.05, 3.4, 5, '#E2E8F0', 0.05, 0);
      for (let k = 0; k < 5; k++) {
        const tt = (k + 0.5) / 5;
        const fy = 3.25 - Math.sin(tt * Math.PI) * 0.45;
        mb.addBox(294.6 + 4.8 * tt, fy, fz, 0.06, 0.55, 0.85, FLAG_COLS[flagIdx++ % FLAG_COLS.length], 0.45, 0);
      }
    }

    const deliveryPoints = [];
    for (const sx of STREETS) for (const sz of STREETS) deliveryPoints.push({ x: sx + 4.5, z: sz + 4.5 });
    deliveryPoints.push({ x: 300, z: -170 }, { x: 300, z: 0 }, { x: 300, z: 170 }, { x: 288, z: -60 }, { x: 288, z: 120 });

    return {
      staticMesh: mb.build(renderer),
      palmMesh, lampMesh, crateMesh, cashMesh, packageMesh, beamMesh, lightRedMesh, lightBlueMesh,
      colliders, crates, cashSpawns, palms, lamps, repairZones, deliveryPoints, bathers,
      streetsX: STREET_X, streetsZ: STREETS.slice(),
      playerSpawn: { x: 298, z: 24, yaw: -Math.PI / 2 },
      policeSpawn: { x: 24, z: -24 },
      hospitalSpawn: { x: -262, z: 24, yaw: Math.PI / 2 },
      pierZ: 140
    };
  }

  return { buildCity, STREETS, STREET_X, HALF };
})();
