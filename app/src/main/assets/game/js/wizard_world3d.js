/* Чародеи 3D — мир: ночной замковый двор, арена с колоннами, факелы, луна. */
window.WizardWorld3D = (function () {
  const { MeshBuilder } = window.Engine3D;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Модель чародея (взгляд/нос — в сторону +Z). boss — корона и наплечники.
  function makeWizardMesh(renderer, robe, trim, boss) {
    const mb = new MeshBuilder();
    mb.addCone(0, 0.85, 0, 0.58, 1.7, 9, robe, 0.06, 0);                 // мантия
    mb.addBox(0, 1.34, 0, 0.78, 0.52, 0.44, robe, 0.06, 0);                // плечи/грудь
    mb.addCylinder(0, 1.04, 0, 0.34, 0.42, 0.16, 9, trim, 0.25, 0);        // пояс
    mb.addSphere(0, 1.80, 0, 0.23, 0.25, 0.23, 7, 9, '#E8B88A', 0.05, 0);  // голова
    mb.addSphere(-0.085, 1.84, 0.19, 0.035, 0.035, 0.035, 5, 6, '#FF3B30', 1.4, 1); // глаза
    mb.addSphere(0.085, 1.84, 0.19, 0.035, 0.035, 0.035, 5, 6, '#FF3B30', 1.4, 1);
    mb.addCylinder(0, 1.97, 0, 0.37, 0.39, 0.06, 9, '#14101F', 0.08, 0);  // поля шляпы
    mb.addCone(0, 2.30, 0, 0.27, 0.62, 8, '#14101F', 0.08, 0);            // колпак
    mb.addCylinder(0, 2.04, 0, 0.285, 0.30, 0.10, 9, trim, 0.35, 0);       // лента шляпы
    mb.addCapsule(-0.40, 1.38, 0.05, -0.52, 1.06, 0.28, 0.10, 0.085, 6, robe, 0.06, 0); // рука L
    mb.addCapsule(0.40, 1.38, 0.05, 0.52, 1.12, 0.32, 0.10, 0.085, 6, robe, 0.06, 0);   // рука R
    mb.addCapsule(0.52, 1.12, 0.32, 0.63, 1.34, 0.86, 0.035, 0.02, 6, '#8A5A2B', 0.05, 0); // палочка
    mb.addSphere(0.63, 1.35, 0.89, 0.055, 0.055, 0.055, 5, 7, trim, 1.3, 1);            // наконечник
    if (boss) {
      mb.addCylinder(0, 2.14, 0, 0.29, 0.32, 0.20, 9, '#FACC15', 0.5, 0);               // корона
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        mb.addCone(Math.cos(a) * 0.24, 2.34, Math.sin(a) * 0.24, 0.07, 0.24, 5, '#FACC15', 0.5, 0);
      }
      mb.addSphere(-0.47, 1.52, 0, 0.21, 0.17, 0.21, 6, 8, '#334155', 0.2, 0);          // наплечники
      mb.addSphere(0.47, 1.52, 0, 0.21, 0.17, 0.21, 6, 8, '#334155', 0.2, 0);
      mb.addBox(0, 0.95, -0.36, 0.9, 1.7, 0.12, '#1E0A2E', 0.04, 0);                    // плащ
    }
    return mb.build(renderer);
  }

  function buildWorld(renderer) {
    const rnd = mulberry32(424242);
    const mb = new MeshBuilder();
    const colliders = [];
    const torches = [];

    /* ---------- Земля и арена ---------- */
    mb.addCylinder(0, -0.38, 0, 95, 115, 0.75, 20, '#202736', 0.01, 0);   // внешняя земля (верх ~0)
    mb.addCylinder(0, -0.27, 0, 34, 38, 0.6, 24, '#39424F', 0.01, 0);    // двор (верх 0.03)
    mb.addCylinder(0, 0.04, 0, 24, 24, 0.06, 28, '#8A6D2F', 0.08, 0);    // золотая кайма арены
    mb.addCylinder(0, 0.055, 0, 23, 23, 0.07, 28, '#49536A', 0.02, 0);   // каменный круг арены
    mb.addCylinder(0, 0.10, 0, 4.2, 4.2, 0.05, 18, '#6D28D9', 0.18, 0);  // руна в центре

    /* ---------- Замок: фасад, ворота, башни ---------- */
    mb.addBox(0, 6, -36, 34, 12, 3, '#5A6373', 0.02, 0);
    for (let x = -15; x <= 15; x += 3) mb.addBox(x, 12.6, -36, 1.6, 1.2, 3.2, '#495263', 0.02, 0); // зубцы
    mb.addBox(0, 3, -34.35, 5.2, 6, 0.5, '#241A12', 0.02, 0);            // проём ворот
    mb.addBox(-1.3, 2.6, -34.05, 2.3, 5.2, 0.25, '#4A2E17', 0.02, 0);    // створки
    mb.addBox(1.3, 2.6, -34.05, 2.3, 5.2, 0.25, '#4A2E17', 0.02, 0);
    mb.addSphere(0, 2.6, -33.9, 0.16, 0.16, 0.16, 6, 8, '#FACC15', 0.6, 0); // кольцо-ручка
    for (const wy of [4.8, 7.8, 10.4]) for (const wx of [-12, -8, -4, 4, 8, 12]) {
      mb.addBox(wx, wy, -34.45, 1.1, 1.7, 0.18, '#FFD98A', 1.2, 0);      // окна светятся
    }
    for (const tx of [-19, 19]) {
      mb.addCylinder(tx, 7, -36, 3.4, 3.9, 14, 10, '#525B6B', 0.02, 0);
      mb.addCone(tx, 16.2, -36, 4.6, 4.5, 10, '#3B2358', 0.03, 0);
      mb.addBox(tx, 9.5, -32.7, 0.9, 1.5, 0.2, '#FFD98A', 1.1, 0);
      mb.addBox(tx, 12.5, -32.7, 0.9, 1.5, 0.2, '#FFD98A', 1.1, 0);
    }
    // Стены по бокам двора
    mb.addBox(-25, 3, -18, 2.5, 6, 36, '#454E5E', 0.02, 0);
    mb.addBox(25, 3, -18, 2.5, 6, 36, '#454E5E', 0.02, 0);
    // Знамёна на фасаде
    for (const bx of [-6.5, 6.5]) {
      mb.addBox(bx, 7.6, -34.4, 1.7, 5, 0.15, '#7F1D1D', 0.03, 0);
      mb.addBox(bx, 5.35, -34.4, 1.7, 0.5, 0.18, '#FACC15', 0.25, 0);
    }

    /* ---------- Колонны арены с кристаллами ---------- */
    for (let i = 0; i < 8; i++) {
      const a = (22.5 + i * 45) * Math.PI / 180;
      const px = Math.cos(a) * 19.5, pz = Math.sin(a) * 19.5;
      mb.addBox(px, 0.2, pz, 1.7, 0.4, 1.7, '#3E4757', 0.02, 0);
      mb.addCylinder(px, 2.7, pz, 0.58, 0.68, 4.6, 8, '#6B7688', 0.02, 0);
      mb.addBox(px, 5.15, pz, 1.55, 0.35, 1.55, '#3E4757', 0.02, 0);
      const col = i % 2 ? '#A78BFA' : '#67E8F9';
      mb.addOctahedron(px, 5.85, pz, 0.34, 0.62, 0.34, col, 1.3, 1);
      colliders.push({ x: px, z: pz, r: 1.05 });
    }

    /* ---------- Факелы и жаровни ---------- */
    const torchSpots = [[-3.4, -31], [3.4, -31], [-12, -20], [12, -20], [-16, 2], [16, 2], [-10, 18], [10, 18]];
    for (const [tx, tz] of torchSpots) {
      mb.addCylinder(tx, 1.1, tz, 0.06, 0.09, 2.2, 6, '#2A2118', 0.05, 0);
      mb.addCylinder(tx, 2.25, tz, 0.2, 0.1, 0.25, 7, '#57534E', 0.15, 0);
      mb.addCone(tx, 2.62, tz, 0.20, 0.55, 7, '#FB923C', 1.8, 1);
      mb.addCone(tx, 2.58, tz, 0.11, 0.36, 6, '#FDE68A', 2.2, 1);
      torches.push({ x: tx, y: 2.7, z: tz });
    }

    /* ---------- Ночной лес и скалы за стенами ---------- */
    for (let i = 0; i < 30; i++) {
      const a = rnd() * Math.PI * 2;
      const rr = 38 + rnd() * 34;
      const tx = Math.cos(a) * rr, tz = Math.sin(a) * rr;
      if (tz < -26 && Math.abs(tx) < 30) continue; // не сквозь замок
      const s = 0.8 + rnd() * 0.9;
      mb.addCylinder(tx, 1.2 * s, tz, 0.16 * s, 0.26 * s, 2.4 * s, 6, '#3A2A18', 0.02, 0);
      mb.addCone(tx, (2.4 + 1.6) * s, tz, 2.1 * s, 3.2 * s, 7, '#14351F', 0.02, 0);
      mb.addCone(tx, (4.0 + 1.4) * s, tz, 1.5 * s, 2.6 * s, 7, '#1B4630', 0.02, 0);
    }
    for (let i = 0; i < 12; i++) {
      const a = rnd() * Math.PI * 2, rr = 30 + rnd() * 26;
      const s = 0.7 + rnd() * 1.5;
      mb.addOctahedron(Math.cos(a) * rr, s * 0.35, Math.sin(a) * rr, s, s * 0.7, s, '#4A5568', 0.02, 0);
    }
    mb.addSphere(-42, 40, -75, 3.2, 3.2, 3.2, 10, 12, '#E8EEF5', 0.8, 0); // луна

    /* ---------- Меши действующих лиц и эффектов ---------- */
    const enemyMeshes = {
      student: makeWizardMesh(renderer, '#4C1D95', '#A78BFA', false),
      runner: makeWizardMesh(renderer, '#14532D', '#4ADE80', false),
      shooter: makeWizardMesh(renderer, '#172554', '#60A5FA', false),
      boss: makeWizardMesh(renderer, '#450A0A', '#FACC15', true)
    };

    const wandMb = new MeshBuilder();
    wandMb.addCapsule(0, 0, -0.30, 0, 0, 0.10, 0.033, 0.033, 7, '#5B3A17', 0.04, 0);
    wandMb.addSphere(0, 0, 0.12, 0.055, 0.055, 0.055, 6, 8, '#FACC15', 0.5, 0);
    wandMb.addCapsule(0, 0, 0.10, 0, 0.02, 0.95, 0.022, 0.011, 7, '#A16207', 0.06, 0);
    wandMb.addSphere(0, 0.02, 1.0, 0.055, 0.055, 0.055, 6, 8, '#67E8F9', 1.6, 1);
    const wandMesh = wandMb.build(renderer);

    const proj = {};
    let pmb = new MeshBuilder();
    pmb.addSphere(0, 0, 0, 1, 1, 1, 8, 10, '#67E8F9', 1.5, 1);
    proj.bolt = pmb.build(renderer);
    pmb = new MeshBuilder();
    pmb.addOctahedron(0, 0, 0, 0.55, 0.55, 1.5, '#BAE6FD', 1.3, 1);
    proj.ice = pmb.build(renderer);
    pmb = new MeshBuilder();
    pmb.addSphere(0, 0, 0, 1, 1, 1, 8, 10, '#FB923C', 1.9, 1);
    proj.fire = pmb.build(renderer);
    pmb = new MeshBuilder();
    pmb.addSphere(0, 0, 0, 1, 1, 1, 8, 10, '#C084FC', 1.6, 1);
    proj.enemy = pmb.build(renderer);

    const bgMb = new MeshBuilder();
    bgMb.addBox(0, 0, 0, 1, 1, 1, '#111827', 0.1, 0);
    const hpBg = bgMb.build(renderer);
    const fgMb = new MeshBuilder();
    fgMb.addBox(0, 0, 0, 1, 1, 1, '#EF4444', 0.4, 0);
    const hpFg = fgMb.build(renderer);

    return {
      staticMesh: mb.build(renderer),
      enemyMeshes, wandMesh, proj, hpBg, hpFg,
      colliders, torches, ARENA_R: 23
    };
  }

  return { buildWorld, ARENA_R: 23 };
})();
