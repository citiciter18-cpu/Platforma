/* Rob Run 3D — эндлесс-раннер: куб-робот бежит по неоновой трассе на 3 полосы,
   перепрыгивает барьеры, ныряет под знаками, уворачивается от ящиков и собирает монеты. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const Mat4 = (root.Engine3D && root.Engine3D.Mat4) || { create: () => ({}), identity: () => {}, fromTRS: () => {}, multiply: () => {} };
  const World = root.RobRunWorld3D;
  const $ = id => (root.document ? root.document.getElementById(id) : null);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  function sfx(name) { try { if (root.GameAudio && typeof root.GameAudio[name] === 'function') root.GameAudio[name](); } catch (e) {} }

  const LANES = (World && World.LANES) || [-1.7, 0, 1.7];
  const CHUNK_LEN = (World && World.CHUNK_LEN) || 24;
  const CHUNKS = (World && World.CHUNKS) || 6;

  /* ==================== СОХРАНЕНИЕ ==================== */
  let save = { best: 0, bestDist: 0, coins: 0, runs: 0 };
  function loadSave() {
    try {
      const raw = JSON.parse((root.localStorage && root.localStorage.getItem('robrun_save_v1')) || 'null');
      if (raw && typeof raw === 'object') save = Object.assign(save, raw);
    } catch (e) {}
  }
  function persist() { try { if (root.localStorage) root.localStorage.setItem('robrun_save_v1', JSON.stringify(save)); } catch (e) {} }

  /* ==================== СОСТОЯНИЕ ==================== */
  let hostApi = null, renderer = null, active = false, built = null, inputBound = false;
  let phase = 'menu'; // menu | playing | paused | over
  let visT = 0, animT = 0;
  let dist = 0, speed = 0, coinsRun = 0, stride = 0;
  let laneIdx = 1, px = 0, py = 0, vy = 0, grounded = true, slideT = 0, slideK = 0;
  let crashT = 0, crashY = 0;
  let spawnNext = 48, coinNext = 18;
  let obstacles = [], coinArr = [];
  const EL = {};
  const matI = Mat4.create(); if (Mat4.identity) Mat4.identity(matI);
  const matChild = Mat4.create(), matBody = Mat4.create(), matPart = Mat4.create();
  let hudCache = { s: -1, c: -1, v: -1 };

  function toast(text, kind) { if (hostApi && hostApi.showToast) hostApi.showToast(text, kind || 'gold'); }

  function ensureBuilt() {
    if (!renderer || !World) return false;
    if (!built) {
      built = {
        chunk: World.buildChunk(renderer),
        robot: World.buildRobot(renderer),
        low: World.buildObstacle(renderer, 'low'),
        over: World.buildObstacle(renderer, 'over'),
        wall: World.buildObstacle(renderer, 'wall'),
        coin: World.buildCoin(renderer)
      };
    }
    return true;
  }

  function applyAtmosphere() {
    if (!renderer || !renderer.setAtmosphere) return;
    renderer.setAtmosphere({
      skyTop: '#160B33', skyGround: '#3B1D5E', fogColor: '#2A1650',
      sunColor: '#FBCFE8', sunI: 0.75, exposure: 1.10, saturation: 1.12,
      fogNear: 16, fogFar: 95, sunDir: [0.3, 0.6, 0.4]
    });
  }

  /* ==================== ГЕНЕРАЦИЯ ТРАССЫ ==================== */
  function genCoinLine(startDist, lane, arc) {
    for (let i = 0; i < 5; i++) {
      const y = arc ? 0.6 + Math.sin((i / 4) * Math.PI) * 1.15 : 0.55;
      coinArr.push({ lane, dist: startDist + i * 1.6, y, taken: false });
    }
  }
  function genRow(atDist) {
    const freeLane = (Math.random() * 3) | 0; // гарантированная свободная полоса
    for (let l = 0; l < 3; l++) {
      if (l === freeLane) continue;
      if (Math.random() >= 0.68) continue;
      let kind = Math.random() < 0.45 ? 'low' : (Math.random() < 0.62 ? 'over' : 'wall');
      if (atDist < 170 && kind === 'wall') kind = 'low'; // первые метры полегче
      obstacles.push({ kind, lane: l, dist: atDist });
    }
    if (Math.random() < 0.45) genCoinLine(atDist - 4.5, freeLane, false);
  }

  /* ==================== ДЕЙСТВИЯ ==================== */
  function moveLane(dir) {
    if (phase !== 'playing') return;
    laneIdx = clamp(laneIdx + dir, 0, 2);
  }
  function doJump() {
    if (phase === 'menu' || phase === 'over') { startRun(); return; }
    if (phase !== 'playing' || !grounded) return;
    vy = 10.8; grounded = false; slideT = 0;
  }
  function doSlide() {
    if (phase !== 'playing') return;
    if (!grounded) { vy = -20; grounded = false; }
    slideT = 0.78;
  }
  function setPhase(p) {
    phase = p;
    if (EL.menu) EL.menu.classList.toggle('hidden', p !== 'menu');
    if (EL.gameOver) EL.gameOver.classList.toggle('hidden', p !== 'over');
    if (EL.hud) EL.hud.classList.toggle('hidden', p === 'menu');
    if (EL.pauseBtn) EL.pauseBtn.textContent = p === 'paused' ? '▶' : '⏸';
  }
  function startRun() {
    dist = 0; speed = 13; coinsRun = 0; stride = 0;
    laneIdx = 1; px = 0; py = 0; vy = 0; grounded = true; slideT = 0; slideK = 0;
    crashT = 0; crashY = 0;
    obstacles = []; coinArr = [];
    spawnNext = 48; coinNext = 16;
    save.runs++; persist();
    hudCache = { s: -1, c: -1, v: -1 };
    setPhase('playing');
    sfx('playClick');
  }
  function gameOver() {
    crashY = py; crashT = 0;
    setPhase('over');
    sfx('playExplosion');
    const score = Math.floor(dist) + coinsRun * 10;
    save.coins += coinsRun;
    if (score > save.best) save.best = score;
    if (Math.floor(dist) > save.bestDist) save.bestDist = Math.floor(dist);
    persist();
    if (EL.finalScore) EL.finalScore.textContent = score;
    if (EL.finalDist) EL.finalDist.textContent = Math.floor(dist);
    if (EL.finalCoins) EL.finalCoins.textContent = coinsRun;
    if (EL.finalBest) EL.finalBest.textContent = save.best;
    if (EL.bestMenu) EL.bestMenu.textContent = save.bestDist;
    toast('💥 Крушение! Очки: ' + score, 'violet');
  }
  function togglePause() {
    if (phase === 'playing') setPhase('paused');
    else if (phase === 'paused') setPhase('playing');
  }

  /* ==================== ОБНОВЛЕНИЕ ==================== */
  function stepPlaying(dt) {
    speed = Math.min(13 + dist * 0.014, 30);
    dist += speed * dt;
    stride += dt * speed * 1.42;
    // Полосы
    const laneX = LANES[laneIdx];
    px += (laneX - px) * Math.min(1, dt * 11);
    // Прыжок / падение
    if (!grounded) {
      vy -= 30 * dt;
      py += vy * dt;
      if (py <= 0) { py = 0; vy = 0; grounded = true; }
    }
    if (slideT > 0) slideT = Math.max(0, slideT - dt);
    const slideTarget = (slideT > 0 && grounded) ? 1 : 0;
    slideK += (slideTarget - slideK) * Math.min(1, dt * 14);

    // Спавн рядов и монет впереди
    while (spawnNext < dist + 115) {
      genRow(spawnNext);
      spawnNext += Math.max(11, rand(13, 17) - Math.min(3, dist / 900));
    }
    while (coinNext < dist + 115) {
      genCoinLine(coinNext, (Math.random() * 3) | 0, Math.random() < 0.4);
      coinNext += rand(8, 13);
    }

    const centerY = py + (slideK > 0.5 ? 0.55 : 0.95);
    // Монеты
    for (const c of coinArr) {
      if (c.taken) continue;
      const rel = -(c.dist - dist);
      if (rel < -0.8 || rel > 0.8) continue;
      if (Math.abs(px - LANES[c.lane]) < 0.95 && Math.abs(centerY - c.y) < 1.05) {
        c.taken = true;
        coinsRun++;
        sfx('playCoin');
      }
    }
    // Препятствия
    for (const o of obstacles) {
      const rel = -(o.dist - dist);
      if (rel < -0.55 || rel > 0.55) continue;
      if (Math.abs(px - LANES[o.lane]) >= 0.85) continue;
      let crash = false;
      if (o.kind === 'low') crash = py < 0.85;
      else if (o.kind === 'over') crash = !(slideK > 0.5 && py < 0.35);
      else crash = py < 2.4; // стена — только в другую полосу
      if (crash) { gameOver(); return; }
    }
    // Чистка позади
    const cut = dist - 10;
    if (obstacles.length && obstacles[0].dist < cut) obstacles = obstacles.filter(o => o.dist >= cut);
    if (coinArr.length && coinArr[0].dist < cut) coinArr = coinArr.filter(c => c.dist >= cut);
  }

  function updateHud() {
    const s = Math.floor(dist), c = coinsRun, v = Math.round((phase === 'playing' ? speed : 0) * 3.6);
    if (hudCache.s !== s && EL.score) { EL.score.textContent = s; hudCache.s = s; }
    if (hudCache.c !== c && EL.coins) { EL.coins.textContent = c; hudCache.c = c; }
    if (hudCache.v !== v && EL.speed) { EL.speed.textContent = v; hudCache.v = v; }
  }

  /* ==================== РЕНДЕР ==================== */
  function render() {
    if (!built || !renderer) return;
    const R = built.robot;
    let eye, target;
    if (phase === 'menu') {
      const a = visT * 0.35;
      eye = [Math.sin(a) * 4.6, 2.1, -4.6 * Math.cos(a) - 0.5];
      target = [0, 1.25, 0];
    } else {
      eye = [px * 0.55, 3.15 + py * 0.22, 6.9];
      target = [px * 0.8, 1.15 + py * 0.35, -8];
    }
    renderer.beginFrame(eye, target, visT);

    // Трасса: чанки едут навстречу
    const frac = dist % CHUNK_LEN;
    for (let i = 0; i < CHUNKS; i++) {
      Mat4.fromTRS(matChild, 0, 0, 10 + frac - i * CHUNK_LEN, 0, 0, 0, 1, 1, 1);
      renderer.drawMesh(built.chunk, matChild);
    }
    // Препятствия
    for (const o of obstacles) {
      const rel = -(o.dist - dist);
      if (rel < -135 || rel > 7) continue;
      Mat4.fromTRS(matChild, LANES[o.lane], 0, rel, 0, 0, 0, 1, 1, 1);
      renderer.drawMesh(built[o.kind], matChild);
    }
    // Монеты
    for (const c of coinArr) {
      if (c.taken) continue;
      const rel = -(c.dist - dist);
      if (rel < -135 || rel > 7) continue;
      Mat4.fromTRS(matChild, LANES[c.lane], c.y, rel, 0, animT * 4 + c.dist, 0, 1, 1, 1);
      renderer.drawMesh(built.coin, matChild);
    }

    // Робот: поза по состоянию
    const swing = Math.sin(stride);
    let pitch = -0.15, roll = 0, yaw = 0, bodyY = py, legLX = swing * 0.9, legRX = -swing * 0.9;
    let armLX = -swing * 0.8, armRX = swing * 0.8, armZ = 0;
    if (phase === 'menu') {
      pitch = -0.08;
    } else if (phase === 'over') {
      const k = crashT * crashT * (3 - 2 * crashT);
      pitch = -0.15 - 1.35 * k;
      bodyY = lerp(crashY, 0.30, k);
      legLX = lerp(legLX, 0.7, k); legRX = lerp(legRX, -0.5, k);
      armLX = lerp(armLX, -0.6, k); armRX = lerp(armRX, 0.9, k);
      armZ = 0.7 * k; roll = 0.25 * k;
    } else {
      roll = clamp((px - LANES[laneIdx]) * 0.35, -0.4, 0.4);
      yaw = clamp(-(LANES[laneIdx] - px) * 0.16, -0.3, 0.3);
      if (!grounded) {
        pitch = -0.15 - clamp(vy * 0.016, -0.28, 0.22);
        legLX = lerp(legLX, 0.65, 0.6); legRX = lerp(legRX, -0.45, 0.6);
        armLX = lerp(armLX, -0.5, 0.6); armRX = lerp(armRX, -0.5, 0.6);
        armZ = 0.55;
      }
      if (slideK > 0.01) {
        const k = slideK;
        pitch = lerp(pitch, 0.62, k);
        bodyY = py - 0.38 * k;
        legLX = lerp(legLX, 1.25, k); legRX = lerp(legRX, 1.15, k);
        armLX = lerp(armLX, -0.9, k); armRX = lerp(armRX, -0.9, k);
        armZ = lerp(armZ, 0.25, k);
      }
    }
    Mat4.fromTRS(matBody, px, bodyY, 0, pitch, yaw, roll, 1, 1, 1);
    const part = (mesh, ox, oy, oz, rx, ry, rz) => {
      Mat4.fromTRS(matChild, ox, oy, oz, rx, ry, rz, 1, 1, 1);
      Mat4.multiply(matPart, matBody, matChild);
      renderer.drawMesh(mesh, matPart);
    };
    part(R.legL, -0.15, 0.98, 0, legLX, 0, 0);
    part(R.legR, 0.15, 0.98, 0, legRX, 0, 0);
    part(R.armL, -0.33, 1.62, 0, armLX, 0, -armZ);
    part(R.armR, 0.33, 1.62, 0, armRX, 0, armZ);
    renderer.drawMesh(R.body, matBody);
    renderer.endFrame();
  }

  /* ==================== ВВОД ==================== */
  function setupInputs() {
    EL.screen = $('robScreen'); EL.hud = $('robHud');
    EL.score = $('robScore'); EL.coins = $('robCoins'); EL.speed = $('robSpeed');
    EL.menu = $('robMenu'); EL.gameOver = $('robGameOver');
    EL.bestMenu = $('robBestMenu');
    EL.finalScore = $('robFinalScore'); EL.finalDist = $('robFinalDist');
    EL.finalCoins = $('robFinalCoins'); EL.finalBest = $('robFinalBest');
    EL.pauseBtn = $('btnRobPause');
    const bind = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
    bind('btnRobStart', () => { sfx('playClick'); startRun(); });
    bind('btnRobRestart', () => { sfx('playClick'); startRun(); });
    bind('btnRobPause', () => { sfx('playClick'); togglePause(); });
    bind('btnRobBack', () => { sfx('playClick'); if (hostApi) hostApi.returnToHub(); });
    bind('btnRobHub2', () => { sfx('playClick'); if (hostApi) hostApi.returnToHub(); });
    const press = (id, fn) => {
      const el = $(id);
      if (el) el.addEventListener('pointerdown', e => { e.preventDefault(); fn(); });
    };
    press('btnRobLeft', () => moveLane(-1));
    press('btnRobRight', () => moveLane(1));
    press('btnRobJump', () => doJump());
    press('btnRobSlide', () => doSlide());

    // Свайпы по экрану
    const layer = $('robTouchLayer');
    let swId = null, swX = 0, swY = 0, swT = 0;
    if (layer && layer.addEventListener) {
      layer.addEventListener('pointerdown', e => {
        if (!active || swId !== null) return;
        swId = e.pointerId; swX = e.clientX; swY = e.clientY; swT = visT;
      });
      const onMove = e => {
        if (!active || e.pointerId !== swId) return;
        const dx = e.clientX - swX, dy = e.clientY - swY;
        if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy)) { moveLane(dx > 0 ? 1 : -1); swX = e.clientX; swY = e.clientY; }
        else if (dy < -26) { doJump(); swY = e.clientY; swX = e.clientX; }
        else if (dy > 26) { doSlide(); swY = e.clientY; swX = e.clientX; }
      };
      const onUp = e => {
        if (e.pointerId !== swId) return;
        const moved = Math.hypot(e.clientX - swX, e.clientY - swY);
        if (active && phase === 'playing' && moved < 12 && visT - swT < 0.3) doJump();
        swId = null;
      };
      layer.addEventListener('pointermove', onMove);
      layer.addEventListener('pointerup', onUp);
      layer.addEventListener('pointercancel', () => { swId = null; });
    }
  }

  function bindKeys() {
    if (inputBound || !root.addEventListener) return;
    inputBound = true;
    root.addEventListener('keydown', e => {
      if (!active) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowUp' || code === 'ArrowDown' || code === 'Space') e.preventDefault();
      if (code === 'ArrowLeft' || code === 'KeyA') moveLane(-1);
      else if (code === 'ArrowRight' || code === 'KeyD') moveLane(1);
      else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') doJump();
      else if (code === 'ArrowDown' || code === 'KeyS') doSlide();
      else if (code === 'KeyP') togglePause();
      else if (code === 'Escape') {
        if (phase === 'playing') setPhase('paused');
        else if (phase === 'paused') setPhase('playing');
        else if (hostApi) hostApi.returnToHub();
      } else if (code === 'Enter' && (phase === 'menu' || phase === 'over')) startRun();
    });
    try {
      root.document && root.document.addEventListener &&
        root.document.addEventListener('visibilitychange', () => {
          if (active && phase === 'playing' && root.document.hidden) setPhase('paused');
        });
    } catch (e) {}
  }

  /* ==================== HOST API ==================== */
  function init(api) {
    hostApi = api;
    if (api && api.getRenderer && !renderer) { try { renderer = api.getRenderer(); } catch (e) {} }
    loadSave();
    setupInputs();
    bindKeys();
  }
  function start() {
    active = true;
    if (!renderer && hostApi && hostApi.getRenderer) { try { renderer = hostApi.getRenderer(); } catch (e) {} }
    if (EL.screen) EL.screen.classList.remove('hidden');
    ensureBuilt();
    applyAtmosphere();
    dist = 0; speed = 4.5; coinsRun = 0; stride = 0;
    laneIdx = 1; px = 0; py = 0; vy = 0; grounded = true; slideT = 0; slideK = 0;
    obstacles = []; coinArr = [];
    crashT = 0;
    if (EL.bestMenu) EL.bestMenu.textContent = save.bestDist;
    hudCache = { s: -1, c: -1, v: -1 };
    setPhase('menu');
  }
  function stop() {
    active = false;
    if (EL.screen) EL.screen.classList.add('hidden');
    if (phase === 'playing') setPhase('paused');
  }
  function updateAndRender(dt, timeSec) {
    if (!active) return;
    dt = clamp(dt || 0.016, 0, 0.05);
    visT += dt;
    if (phase === 'playing') {
      animT += dt;
      stepPlaying(dt);
      updateHud();
    } else if (phase === 'menu') {
      animT += dt;
      dist += 4.5 * dt;
      stride += dt * 6.5;
      updateHud();
    } else if (phase === 'over') {
      animT += dt;
      crashT = Math.min(1, crashT + dt * 1.7);
    }
    render();
  }
  function handleBack() {
    if (!active) return false;
    if (phase === 'playing') { setPhase('paused'); return true; }
    if (phase === 'paused') { setPhase('playing'); return true; }
    return false;
  }

  const api = { init, start, stop, updateAndRender, handleBack };
  root.RobRunGame = api;
  return api;
})();
