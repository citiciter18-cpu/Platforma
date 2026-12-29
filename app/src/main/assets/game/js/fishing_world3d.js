/* Рыбалка 3D — живописное лесное озеро: остров, причал, сосны, тростник, горы, лодка. */
window.FishingWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const WATER_Y = 0.32, LAND_Y = 0.12, DOCK_Y = 0.62;
  const WATER_R = 100, DEEP_R = 45;

  function buildLake(renderer) {
    const rnd = mulberry32(777123);
    const pick = arr => arr[Math.floor(rnd() * arr.length)];
    const mb = new MeshBuilder();
    const colliders = [];

    /* ---------- Земля и вода ---------- */
    mb.addCylinder(0, -0.45, 0, 190, 205, 1.14, 28, '#4C9A52', 0.01, 0); // остров (верх ~0.12)
    // Травяные пятна для фактуры
    for (let i = 0; i < 46; i++) {
      const a = rnd() * Math.PI * 2, rr = 108 + rnd() * 70;
      mb.addCylinder(Math.cos(a) * rr, 0.135, Math.sin(a) * rr, 2 + rnd() * 5, 2 + rnd() * 5, 0.05, 8, pick(['#3F8A46', '#5FAE5F', '#6FAF4E']), 0.01, 0);
    }
    mb.addCylinder(0, 0.16, 0, 113, 116, 0.22, 28, '#E8D8A8', 0.02, 0); // песчаная кайма (верх ~0.27)
    mb.addCylinder(0, 0.13, 0, WATER_R + 1, WATER_R + 1, 0.10, 28, '#1B4F6E', 0.02, 0); // дно
    const waterMb = new MeshBuilder();
    waterMb.addCylinder(0, -0.10, 0, WATER_R, WATER_R, 0.20, 28, '#2E86AB', 0.14, 0); // верх цилиндра = 0, рисуем на WATER_Y

    /* ---------- Причал (юг, к центру) ---------- */
    mb.addBox(0, 0.55, 81, 3.4, 0.14, 47, '#8B5E34', 0.02, 0);      // настил (верх 0.62)
    mb.addBox(0, 0.62, 59, 5.2, 0.14, 4.5, '#96683C', 0.02, 0);     // площадка в конце
    for (let i = 0; i < 6; i++) {
      mb.addBox(0, 0.565, 62 + i * 8, 3.5, 0.045, 0.5, '#6E4A26', 0.02, 0);
    }
    for (let pz = 60; pz <= 102; pz += 7) {
      mb.addCylinder(-1.55, 0.15, pz, 0.11, 0.13, 1.3, 6, '#5E3F22', 0.02, 0);
      mb.addCylinder(1.55, 0.15, pz, 0.11, 0.13, 1.3, 6, '#5E3F22', 0.02, 0);
    }
    // Фонари на причале (вечерний свет)
    for (const lz of [64, 84, 100]) {
      mb.addCylinder(2.1, 1.15, lz, 0.05, 0.07, 2.0, 6, '#3F3F46', 0.05, 0);
      mb.addBox(2.1, 2.25, lz, 0.30, 0.34, 0.30, '#FFD98A', 1.1, 0);
      mb.addCone(2.1, 2.55, lz, 0.30, 0.28, 4, '#7C2D12', 0.05, 0);
    }
    // Рыболовный ящик и ведро на причале
    mb.addBox(-1.2, 0.85, 63, 0.9, 0.45, 0.6, '#2563EB', 0.04, 0);
    mb.addCylinder(1.3, 0.85, 66, 0.26, 0.21, 0.45, 8, '#9CA3AF', 0.05, 0);

    /* ---------- Хижина рыбака ---------- */
    const hx = -15, hz = 122;
    mb.addBox(hx, LAND_Y + 1.6, hz, 7.5, 3.2, 5.5, '#A16207', 0.02, 0);
    mb.addCone(hx, LAND_Y + 4.6, hz, 5.6, 3.0, 4, '#7C2D12', 0.04, 0);
    mb.addBox(hx + 2.2, LAND_Y + 5.2, hz - 0.8, 0.7, 1.6, 0.7, '#78716C', 0.03, 0);
    mb.addBox(hx, LAND_Y + 1.15, hz - 2.78, 1.1, 2.3, 0.08, '#451A03', 0.02, 0); // дверь к озеру
    mb.addBox(hx - 2.2, LAND_Y + 1.9, hz - 2.78, 1.1, 1.0, 0.08, '#FFD98A', 0.9, 0); // окно светится
    mb.addBox(hx + 2.2, LAND_Y + 1.9, hz - 2.78, 1.1, 1.0, 0.08, '#FFD98A', 0.9, 0);
    colliders.push({ minX: hx - 3.9, maxX: hx + 3.9, minZ: hz - 2.9, maxZ: hz + 2.9 });

    /* ---------- Сосны по берегу ---------- */
    const PINES = ['#1E6B3C', '#2E7D46', '#3E9B5F', '#276749'];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2 + rnd() * 0.12;
      const rr = 118 + rnd() * 52;
      const tx = Math.cos(a) * rr, tz = Math.sin(a) * rr;
      if (Math.abs(tx) < 5 && tz > 45) continue; // не на причале
      const s = 0.85 + rnd() * 0.7;
      const gc = pick(PINES);
      mb.addCylinder(tx, LAND_Y + 1.1 * s, tz, 0.16 * s, 0.26 * s, 2.2 * s, 6, '#6B4423', 0.02, 0);
      mb.addCone(tx, LAND_Y + (2.2 + 1.3) * s, tz, 2.3 * s, 2.8 * s, 7, gc, 0.02, 0);
      mb.addCone(tx, LAND_Y + (3.6 + 1.2) * s, tz, 1.75 * s, 2.5 * s, 7, gc, 0.02, 0);
      mb.addCone(tx, LAND_Y + (5.0 + 1.1) * s, tz, 1.15 * s, 2.2 * s, 7, gc, 0.03, 0);
      if (rr < 155) colliders.push({ minX: tx - 0.5, maxX: tx + 0.5, minZ: tz - 0.5, maxZ: tz + 0.5 });
    }

    /* ---------- Тростник по кромке воды ---------- */
    for (let i = 0; i < 52; i++) {
      const a = rnd() * Math.PI * 2;
      const rr = 100 + rnd() * 4 - 2;
      const cx = Math.cos(a) * rr, cz = Math.sin(a) * rr;
      if (Math.abs(cx) < 4 && cz > 45) continue; // проход к причалу
      const stems = 4 + Math.floor(rnd() * 4);
      for (let k = 0; k < stems; k++) {
        const sx = cx + (rnd() - 0.5) * 1.6, sz = cz + (rnd() - 0.5) * 1.6;
        const hh = 1.3 + rnd() * 0.7;
        mb.addBox(sx, WATER_Y + hh / 2 - 0.15, sz, 0.06, hh, 0.06, pick(['#3E9B5F', '#57A773', '#2F7A44']), 0.03, 0);
        if (rnd() < 0.5) mb.addCylinder(sx, WATER_Y + hh - 0.02, sz, 0.05, 0.06, 0.35, 5, '#8A5A2B', 0.02, 0);
      }
    }

    /* ---------- Камни и кусты ---------- */
    for (let i = 0; i < 26; i++) {
      const a = rnd() * Math.PI * 2, rr = 103 + rnd() * 14;
      const s = 0.4 + rnd() * 1.1;
      mb.addOctahedron(Math.cos(a) * rr, LAND_Y + s * 0.35, Math.sin(a) * rr, s, s * 0.7, s, pick(['#8B95A5', '#77808F', '#9AA5B1']), 0.02, 0);
    }
    for (let i = 0; i < 30; i++) {
      const a = rnd() * Math.PI * 2, rr = 112 + rnd() * 55;
      const s = 0.7 + rnd() * 0.9;
      mb.addSphere(Math.cos(a) * rr, LAND_Y + s * 0.55, Math.sin(a) * rr, s, s * 0.75, s, 6, 8, pick(PINES), 0.02, 0);
    }

    /* ---------- Кувшинки с цветами ---------- */
    for (let i = 0; i < 42; i++) {
      const a = rnd() * Math.PI * 2, rr = 12 + rnd() * 78;
      const lx = Math.cos(a) * rr, lz = Math.sin(a) * rr;
      if (Math.abs(lx) < 4 && lz > 40) continue;
      mb.addCylinder(lx, WATER_Y + 0.035, lz, 0.5 + rnd() * 0.5, 0.5 + rnd() * 0.5, 0.05, 8, '#2E7D46', 0.04, 0);
      if (rnd() < 0.35) mb.addSphere(lx + 0.2, WATER_Y + 0.16, lz + 0.1, 0.11, 0.09, 0.11, 5, 7, '#F9A8D4', 0.15, 0);
    }

    /* ---------- Буйки глубокой зоны ---------- */
    for (const [bx, bz] of [[-38, -22], [30, -48], [8, 34]]) {
      mb.addCylinder(bx, WATER_Y + 0.12, bz, 0.34, 0.42, 0.55, 8, '#EF4444', 0.1, 0);
      mb.addSphere(bx, WATER_Y + 0.55, bz, 0.13, 0.13, 0.13, 5, 7, '#F8FAFC', 0.5, 0);
    }

    /* ---------- Горы по горизонту ---------- */
    for (let i = 0; i < 15; i++) {
      const a = (i / 15) * Math.PI * 2 + rnd() * 0.15;
      const rr = 320 + rnd() * 110;
      const mx = Math.cos(a) * rr, mz = Math.sin(a) * rr;
      const mh = 70 + rnd() * 80, mr = 60 + rnd() * 55;
      mb.addCone(mx, mh / 2 - 4, mz, mr, mh, 7, pick(['#5B6B82', '#4A5A73', '#66788F']), 0.02, 0);
      mb.addCone(mx, mh * 0.82, mz, mr * 0.34, mh * 0.36, 7, '#E8EEF5', 0.04, 0);
    }

    /* ---------- Лодка (динамический меш) ---------- */
    const boatMb = new MeshBuilder();
    boatMb.addBox(0, 0.15, 0.4, 2.3, 0.55, 4.6, '#8B5E34', 0.03, 0); // корпус
    boatMb.addCapsule(0, 0.18, 2.4, 0, 0.42, 3.6, 1.05, 0.18, 8, '#96683C', 0.03, 0); // нос (сужение вперёд +Z)
    boatMb.addBox(0, 0.48, 0.3, 2.5, 0.12, 4.8, '#B07B47', 0.03, 0); // бортик
    boatMb.addBox(0, 0.55, -0.9, 2.0, 0.10, 0.5, '#C68B4E', 0.03, 0); // лавка задняя
    boatMb.addBox(0, 0.55, 1.1, 2.0, 0.10, 0.5, '#C68B4E', 0.03, 0); // лавка передняя
    boatMb.addBox(0, 0.30, -1.9, 1.1, 0.35, 0.8, '#2563EB', 0.04, 0); // ящик с наживкой
    boatMb.addCapsule(-0.9, 0.55, 0.4, -1.5, 0.75, 1.6, 0.045, 0.035, 5, '#A16207', 0.03, 0); // весло
    boatMb.addBox(-1.55, 0.78, 1.85, 0.28, 0.05, 0.6, '#A16207', 0.03, 0);

    return {
      staticMesh: mb.build(renderer),
      waterMesh: waterMb.build(renderer),
      boatMesh: boatMb.build(renderer),
      colliders,
      WATER_Y, LAND_Y, DOCK_Y, WATER_R, DEEP_R,
      dockEnd: { x: 0, z: 60 },
      boatSpawn: { x: 5.5, z: 50, yaw: Math.PI }
    };
  }

  return { buildLake, WATER_Y, LAND_Y, DOCK_Y, WATER_R, DEEP_R };
})();
