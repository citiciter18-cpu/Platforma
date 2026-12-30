/* Чародеи 3D — школа волшебства: 3 главы сюжета, дуэли с тёмными чародеями,
   заклинания (луч/лёд/огонь), босс Тёмный Лорд, мобильное управление. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const Mat4 = (root.Engine3D && root.Engine3D.Mat4) || { create: () => ({}), identity: () => {}, fromTRS: () => {}, multiply: () => {} };
  const World = root.WizardWorld3D;
  const Audio = root.GameAudio;
  const $ = id => (root.document ? root.document.getElementById(id) : null);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const TAU = Math.PI * 2;
  function sfx(name) { try { if (Audio && typeof Audio[name] === 'function') Audio[name](); } catch (e) {} }
  function angleLerp(a, b, t) {
    const d = (((b - a) % TAU) + TAU * 1.5) % TAU - Math.PI;
    return a + d * clamp(t, 0, 1);
  }

  /* ==================== ДАННЫЕ (чистые, тестируются в Node) ==================== */
  const SPELLS = [
    { key: 'bolt', name: 'Оглушающий луч', mana: 6, dmg: 17, speed: 34, cd: 0.27, r: 0.17, color: '#67E8F9' },
    { key: 'ice', name: 'Ледяная стрела', mana: 12, dmg: 23, speed: 28, cd: 0.5, r: 0.22, slow: 0.55, slowDur: 2.4, color: '#BAE6FD' },
    { key: 'fire', name: 'Огненный шар', mana: 26, dmg: 46, speed: 22, cd: 0.9, r: 0.36, splash: 2.7, color: '#FB923C' }
  ];
  const ENEMY_TYPES = {
    student: { name: 'Тёмный ученик', hp: 42, speed: 2.3, range: 8.5, dmg: 9, castCd: 2.7, coins: 15, radius: 0.55, scale: 1, color: '#A78BFA', projSpeed: 13, spread: 0.9 },
    runner: { name: 'Тёмный страж', hp: 28, speed: 4.3, range: 1.9, dmg: 13, castCd: 1.1, coins: 20, radius: 0.5, scale: 0.95, color: '#4ADE80', projSpeed: 0, spread: 0 },
    shooter: { name: 'Боевой маг', hp: 60, speed: 1.9, range: 13.5, dmg: 13, castCd: 3.1, coins: 28, radius: 0.55, scale: 1.05, color: '#60A5FA', projSpeed: 15, spread: 0.65 },
    boss: { name: 'Тёмный Лорд Морван', hp: 430, speed: 1.7, range: 11.5, dmg: 18, castCd: 2.1, coins: 500, radius: 1.05, scale: 1.85, color: '#F87171', projSpeed: 16, spread: 0.5 }
  };
  const CHAPTERS = [
    {
      title: 'Глава 1. Тёмный коридор', short: 'Тёмный коридор',
      story: 'Тёмные чародеи пробрались в Школу Чародейства и наложили злые чары на коридоры. Встань у ворот замка и не дай им пройти дальше!',
      clear: 'Коридор очищен! Школа гордится тобой 🏰',
      comp: { student: 3, runner: 1 }, rewardCoins: 120, rewardAisiki: 100
    },
    {
      title: 'Глава 2. Оборона Большого зала', short: 'Большой зал',
      story: 'Злодеи прорвались в Большой зал! Ледяная стрела замедляет врагов, а Огненный шар бьёт по площади. Защищай зал, чародей!',
      clear: 'Большой зал спасён! ✨',
      comp: { student: 3, runner: 2, shooter: 2 }, rewardCoins: 220, rewardAisiki: 200
    },
    {
      title: 'Глава 3. Тёмный Лорд', short: 'Тёмный Лорд',
      story: 'Сам Тёмный Лорд Морван явился за древним артефактом Школы. Оглушай его лучом, морозь льдом и жги огнём. У тебя получится!',
      clear: 'Тёмный Лорд повержен! Школа свободна! 🏆',
      comp: { student: 2, shooter: 1, boss: 1 }, rewardCoins: 500, rewardAisiki: 500
    }
  ];
  function spellDamage(spell, dist) {
    return Math.max(1, Math.round(spell.dmg * clamp(1.12 - dist * 0.007, 0.65, 1.12)));
  }
  function chapterComp(n) {
    const ch = CHAPTERS[clamp(n | 0, 1, CHAPTERS.length) - 1];
    const out = [];
    Object.keys(ch.comp).forEach(k => { for (let i = 0; i < ch.comp[k]; i++) out.push(k); });
    return out;
  }

  /* ==================== СОХРАНЕНИЕ ==================== */
  let save = null;
  function defaultSave() {
    return { coins: 0, potions: 2, unlocked: 1, kills: 0, wins: 0 };
  }
  function loadSave() {
    save = defaultSave();
    try {
      const raw = JSON.parse((root.localStorage && root.localStorage.getItem('wizard_save_v1')) || 'null');
      if (raw && typeof raw === 'object') save = Object.assign(defaultSave(), raw);
    } catch (e) {}
    if (!Number.isFinite(save.coins) || save.coins < 0) save.coins = 0;
    save.coins = Math.floor(save.coins);
    save.potions = clamp(Math.floor(save.potions) || 0, 0, 9);
    save.unlocked = clamp(Math.floor(save.unlocked) || 1, 1, CHAPTERS.length);
    save.kills = Math.max(0, Math.floor(save.kills) || 0);
    save.wins = Math.max(0, Math.floor(save.wins) || 0);
  }
  function persist() {
    try { if (root.localStorage) root.localStorage.setItem('wizard_save_v1', JSON.stringify(save)); } catch (e) {}
  }

  /* ==================== СОСТОЯНИЕ ==================== */
  let hostApi = null, renderer = null, world = null, active = false;
  const player = { x: 0, z: 16, yaw: Math.PI, pitch: 0, hp: 100, maxHp: 100, mana: 100, spellIdx: 0, castCd: 0, phase: 0, walkBlend: 0 };
  let phase = 'story'; // story | fight | clear | dead | win
  let chapterIdx = 1;
  let enemies = [], projectiles = [], particles = [], pendingSpawns = [];
  let spawnT = 0, clearT = 0, hurtT = 0, castAnimT = 0, timeNow = 0, hudTimer = 0, atmoTimer = 0;
  let runKills = 0, runCoins = 0;
  const keys = {};
  const touch = { cast: false };
  const joy = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 };
  const drag = { id: null, lx: 0, ly: 0 };
  const EL = {};
  let bannerTimer = null;

  const matI = Mat4.create(); if (Mat4.identity) Mat4.identity(matI);
  const matTemp = Mat4.create(), matWand = Mat4.create(), matBar = Mat4.create(), matBarFg = Mat4.create();

  function toast(text) { if (hostApi && hostApi.showToast) { try { hostApi.showToast(text, 'gold'); } catch (e) {} } }
  function hexRgb(hex) {
    const n = parseInt(String(hex || '#FFFFFF').slice(1), 16) || 0xFFFFFF;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function spawnParticles(x, y, z, hex, count, speed, up) {
    const c = hexRgb(hex);
    for (let i = 0; i < count; i++) {
      if (particles.length > 260) particles.shift();
      particles.push({
        x: x + (Math.random() - 0.5) * 0.3, y: y + (Math.random() - 0.5) * 0.3, z: z + (Math.random() - 0.5) * 0.3,
        vx: (Math.random() - 0.5) * speed, vy: (0.5 + Math.random()) * (up || 1), vz: (Math.random() - 0.5) * speed,
        r: c[0], g: c[1], b: c[2], size: 13 + Math.random() * 15, life: 0.45 + Math.random() * 0.45
      });
    }
  }
  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.vy -= 5 * dt;
      if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.3; }
    }
  }

  /* ==================== ГЕОМЕТРИЯ КАМЕРЫ ==================== */
  function eyePos() {
    const bob = Math.abs(Math.sin(player.phase)) * 0.05 * player.walkBlend;
    return [player.x, 1.62 + bob, player.z];
  }
  function fwd3() {
    const cp = Math.cos(player.pitch);
    return [Math.sin(player.yaw) * cp, Math.sin(player.pitch), Math.cos(player.yaw) * cp];
  }
  function right3() { return [-Math.cos(player.yaw), 0, Math.sin(player.yaw)]; }
  function up3() {
    const f = fwd3(), r = right3();
    return [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  }
  function collidePillars(o, r) {
    if (!world || !world.colliders) return;
    const cols = world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      const dx = o.x - c.x, dz = o.z - c.z;
      const d2 = dx * dx + dz * dz, rr = c.r + r;
      if (d2 < rr * rr && d2 > 1e-6) {
        const d = Math.sqrt(d2), push = rr - d;
        o.x += dx / d * push; o.z += dz / d * push;
      }
    }
  }

  /* ==================== HUD ==================== */
  function showBanner(title, sub, dur) {
    const b = EL.banner; if (!b) return;
    if (EL.bannerTitle) EL.bannerTitle.textContent = title;
    if (EL.bannerSub) EL.bannerSub.textContent = sub || '';
    b.classList.remove('hidden'); b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { b.classList.add('hidden'); b.classList.remove('show'); }, dur || 2400);
  }
  function updateHud() {
    if (EL.coins) EL.coins.textContent = save.coins;
    if (EL.chapter) EL.chapter.textContent = 'Глава ' + chapterIdx + ' • ' + CHAPTERS[chapterIdx - 1].short;
    if (EL.hpFill) EL.hpFill.style.width = clamp(player.hp / player.maxHp * 100, 0, 100) + '%';
    if (EL.hpText) EL.hpText.textContent = Math.max(0, Math.ceil(player.hp)) + '/' + player.maxHp;
    if (EL.manaFill) EL.manaFill.style.width = clamp(player.mana, 0, 100) + '%';
    if (EL.left) EL.left.textContent = enemies.length + pendingSpawns.length;
    if (EL.potions) EL.potions.textContent = '×' + save.potions;
    if (EL.hurt) EL.hurt.style.opacity = String(clamp(hurtT, 0, 1) * 0.55);
    for (let i = 0; i < 3; i++) {
      const chip = EL['spell' + i];
      if (chip) chip.classList.toggle('active', player.spellIdx === i);
    }
    const sp = SPELLS[player.spellIdx];
    if (EL.castBtn) EL.castBtn.classList.toggle('lowmana', player.mana < sp.mana);
    if (EL.prompt) {
      let txt = '';
      if (phase === 'story') txt = 'Выбери главу и жми «В бой!» ✨';
      else if (phase === 'fight' && enemies.length === 0 && pendingSpawns.length) txt = 'Враги уже идут…';
      else if (phase === 'clear') txt = 'Глава зачищена! 🎉';
      EL.prompt.textContent = txt;
      EL.prompt.classList.toggle('hidden', !txt);
    }
  }
  function showStory() {
    phase = 'story';
    const ch = CHAPTERS[chapterIdx - 1];
    if (EL.storyTitle) EL.storyTitle.textContent = ch.title;
    if (EL.storyText) EL.storyText.textContent = ch.story;
    if (EL.storyMeta) EL.storyMeta.textContent = '👥 Врагов: ' + chapterComp(chapterIdx).length + ' • 🎁 Награда: ' + ch.rewardCoins + ' монет и ' + ch.rewardAisiki + ' айсиков';
    if (EL.chapterCycle) EL.chapterCycle.textContent = 'Глава ' + chapterIdx + ' 🔄 (' + save.unlocked + ' открыто)';
    if (EL.storyCard) EL.storyCard.classList.remove('hidden');
    if (EL.dead) EL.dead.classList.add('hidden');
    if (EL.win) EL.win.classList.add('hidden');
    updateHud();
  }

  /* ==================== БОЙ ==================== */
  function spawnEnemy(type) {
    const def = ENEMY_TYPES[type];
    let x = 0, z = 0, tries = 0;
    do {
      const a = rand(0, TAU), rr = rand(10, 17.5);
      x = Math.cos(a) * rr; z = Math.sin(a) * rr - 2;
      tries++;
    } while (Math.hypot(x - player.x, z - player.z) < 9 && tries < 12);
    enemies.push({
      type, def, x, z, yaw: Math.atan2(player.x - x, player.z - z),
      hp: def.hp, maxHp: def.hp, slowT: 0, castT: rand(1.2, 2.4), phase: rand(0, TAU), walkPh: rand(0, TAU), dead: false
    });
    spawnParticles(x, 1.2, z, def.color, 10, 2, 1.4);
  }
  function startChapter(n) {
    chapterIdx = clamp(n | 0, 1, CHAPTERS.length);
    enemies = []; projectiles = [];
    pendingSpawns = chapterComp(chapterIdx);
    spawnT = 0.3;
    if (EL.storyCard) EL.storyCard.classList.add('hidden');
    if (EL.dead) EL.dead.classList.add('hidden');
    if (EL.win) EL.win.classList.add('hidden');
    phase = 'fight';
    const ch = CHAPTERS[chapterIdx - 1];
    showBanner(ch.title.toUpperCase(), ch.story, 2600);
    sfx('playRing');
    updateHud();
  }
  function resetPlayerPos() {
    player.x = 0; player.z = 16; player.yaw = Math.PI; player.pitch = 0;
    player.hp = player.maxHp; player.mana = 100; player.castCd = 0; player.spellIdx = 0;
  }
  function castSpell() {
    if (phase !== 'fight' || player.castCd > 0) return;
    const sp = SPELLS[player.spellIdx];
    if (player.mana < sp.mana) { toast('Не хватает маны! Подожди немного 🧪'); sfx('playClick'); player.castCd = 0.3; return; }
    player.mana -= sp.mana;
    player.castCd = sp.cd;
    castAnimT = 0.22;
    const f = fwd3(), r = right3(), eye = eyePos();
    const sx = eye[0] + r[0] * 0.3 + f[0] * 0.9;
    const sy = eye[1] - 0.15 + f[1] * 0.9;
    const sz = eye[2] + r[2] * 0.3 + f[2] * 0.9;
    projectiles.push({
      x: sx, y: sy, z: sz, vx: f[0] * sp.speed, vy: f[1] * sp.speed, vz: f[2] * sp.speed,
      from: 'player', kind: sp.key, r: sp.r, dmg: sp.dmg, splash: sp.splash || 0,
      slow: sp.slow || 0, slowDur: sp.slowDur || 0, life: 2.4, dist: 0
    });
    spawnParticles(sx, sy, sz, sp.color, 6, 1.2, 0.5);
    sfx(sp.key === 'fire' ? 'playExplosion' : 'playRing');
    updateHud();
  }
  function enemyShoot(e) {
    const def = e.def;
    const baseYaw = Math.atan2(player.x - e.x, player.z - e.z);
    const shots = e.type === 'boss' ? [-0.16, 0, 0.16] : [0];
    const sy = 1.5 * def.scale;
    const sx = e.x + Math.sin(e.yaw) * 0.7, sz = e.z + Math.cos(e.yaw) * 0.7;
    for (const off of shots) {
      const yaw = baseYaw + off + rand(-def.spread, def.spread) * 0.12;
      const horiz = Math.hypot(player.x - e.x, player.z - e.z) || 1;
      const pitch = Math.atan2(1.25 - sy, horiz) + rand(-0.03, 0.03);
      const sp = def.projSpeed * (e.type === 'boss' && e.hp < e.maxHp * 0.5 ? 1.2 : 1);
      projectiles.push({
        x: sx, y: sy, z: sz,
        vx: Math.sin(yaw) * Math.cos(pitch) * sp, vy: Math.sin(pitch) * sp, vz: Math.cos(yaw) * Math.cos(pitch) * sp,
        from: 'enemy', kind: 'enemy', r: 0.24, dmg: def.dmg, splash: 0, slow: 0, slowDur: 0, life: 4, dist: 0
      });
    }
    spawnParticles(sx, sy, sz, def.color, 5, 1, 0.5);
  }
  function damageEnemy(e, dmg, p) {
    if (e.dead) return;
    e.hp -= dmg;
    if (p && p.slow) e.slowT = Math.max(e.slowT, p.slowDur);
    spawnParticles(e.x, 1.2 * e.def.scale, e.z, e.def.color, 7, 2.2, 1.2);
    if (e.hp <= 0) killEnemy(e);
    else sfx('playHitmarker');
  }
  function killEnemy(e) {
    e.dead = true;
    save.coins += e.def.coins;
    save.kills++;
    runKills++; runCoins += e.def.coins;
    spawnParticles(e.x, 1.1 * e.def.scale, e.z, e.def.color, e.type === 'boss' ? 42 : 18, 3.2, 1.8);
    if (e.type === 'boss') { showBanner('ТЁМНЫЙ ЛОРД ПОВЕРЖЕН!', 'Артефакт Школы спасён! 🔮', 3200); sfx('playHatch'); }
    else sfx('playCoin');
    if (Math.random() < 0.16 && save.potions < 9) { save.potions++; toast('🧪 Зелье подобрано!'); }
    persist();
    updateHud();
  }
  function explode(p) {
    spawnParticles(p.x, Math.max(0.4, p.y), p.z, '#FB923C', 20, 3.4, 1.8);
    sfx('playExplosion');
    for (const e of enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d < p.splash + e.def.radius) {
        const dmg = Math.round(spellDamage(SPELLS[2], p.dist) * clamp(1 - 0.55 * (d / Math.max(0.1, p.splash)), 0.4, 1));
        damageEnemy(e, dmg, null);
      }
    }
  }
  function damagePlayer(dmg) {
    if (phase !== 'fight') return;
    player.hp -= dmg;
    hurtT = 1;
    sfx('playEggShake');
    if (player.hp <= 0) {
      player.hp = 0;
      phase = 'dead';
      if (EL.dead) EL.dead.classList.remove('hidden');
      persist();
    }
    updateHud();
  }
  function usePotion() {
    if (phase !== 'fight' && phase !== 'story') return;
    if (save.potions <= 0) { toast('Нет зелий! Они выпадают из врагов 🧪'); sfx('playClick'); return; }
    if (player.hp >= player.maxHp) { toast('Здоровье полное ✨'); return; }
    save.potions--;
    player.hp = Math.min(player.maxHp, player.hp + 50);
    const eye = eyePos();
    spawnParticles(eye[0], eye[1] - 0.3, eye[2], '#4ADE80', 14, 1.2, 1.6);
    sfx('playPotion');
    persist(); updateHud();
  }
  function chapterClear() {
    const ch = CHAPTERS[chapterIdx - 1];
    phase = 'clear';
    clearT = 2.8;
    save.coins += ch.rewardCoins;
    if (chapterIdx < CHAPTERS.length) save.unlocked = Math.max(save.unlocked, chapterIdx + 1);
    if (hostApi && hostApi.addAisiki) { try { hostApi.addAisiki(ch.rewardAisiki); } catch (e) {} }
    player.hp = Math.min(player.maxHp, player.hp + 40);
    player.mana = 100;
    persist();
    showBanner(ch.clear.toUpperCase(), '+' + ch.rewardCoins + ' монет • +' + ch.rewardAisiki + ' айсиков', 2800);
    sfx('playHatch');
    updateHud();
  }
  function winGame() {
    phase = 'win';
    save.wins++;
    persist();
    if (EL.winText) EL.winText.textContent = 'Артефакт Школы спасён, а Тёмный Лорд Морван исчез во тьме!\n\n⚔️ Побед над врагами за игру: ' + save.kills + '\n🏆 Глав пройдено: ' + save.wins + '\n🪙 Монет: ' + save.coins;
    if (EL.win) EL.win.classList.remove('hidden');
    updateHud();
  }

  /* ==================== ОБНОВЛЕНИЕ ==================== */
  function update(dt) {
    hurtT = Math.max(0, hurtT - dt * 1.6);
    castAnimT = Math.max(0, castAnimT - dt);
    player.castCd = Math.max(0, player.castCd - dt);
    player.mana = Math.min(100, player.mana + dt * 9);

    // Спавн врагов волнами внутри главы
    if (phase === 'fight' && pendingSpawns.length) {
      spawnT -= dt;
      if (spawnT <= 0) { spawnEnemy(pendingSpawns.shift()); spawnT = 0.85; }
    }

    // --- Движение игрока ---
    const canMove = phase === 'fight' || phase === 'story';
    let mf = 0, mr = 0;
    if (keys.KeyW || keys.ArrowUp) mf += 1;
    if (keys.KeyS || keys.ArrowDown) mf -= 1;
    if (keys.KeyA || keys.ArrowLeft) mr -= 1;
    if (keys.KeyD || keys.ArrowRight) mr += 1;
    mf += -joy.dy; mr += joy.dx;
    const ml = Math.hypot(mf, mr);
    if (ml > 1) { mf /= ml; mr /= ml; }
    const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
    const rx = -Math.cos(player.yaw), rz = Math.sin(player.yaw);
    if (canMove && ml > 0.05) {
      const sprint = (keys.ShiftLeft || keys.ShiftRight) ? 1.45 : 1;
      const spd = 5.3 * sprint * Math.min(1, ml + 0.25);
      player.x += (fx * mf + rx * mr) * spd * dt;
      player.z += (fz * mf + rz * mr) * spd * dt;
      const t = { x: player.x, z: player.z };
      collidePillars(t, 0.45);
      player.x = t.x; player.z = t.z;
      const rr = Math.hypot(player.x, player.z);
      const maxR = world ? world.ARENA_R : 23;
      if (rr > maxR) { player.x *= maxR / rr; player.z *= maxR / rr; }
      player.phase += dt * spd * 1.6;
      player.walkBlend = lerp(player.walkBlend, 1, Math.min(1, dt * 8));
    } else {
      player.walkBlend = lerp(player.walkBlend, 0, Math.min(1, dt * 8));
    }

    // --- Заклинания игрока ---
    const held = touch.cast || keys.Space || keys.KeyF;
    if (held && phase === 'fight') castSpell();

    // --- Враги ---
    if (phase === 'fight') {
      for (const e of enemies) {
        if (e.dead) continue;
        const def = e.def;
        e.slowT = Math.max(0, e.slowT - dt);
        const dx = player.x - e.x, dz = player.z - e.z;
        const dist = Math.hypot(dx, dz) || 0.001;
        const toYaw = Math.atan2(dx, dz);
        e.yaw = angleLerp(e.yaw, toYaw, dt * 5);
        const slowMul = e.slowT > 0 ? 0.55 : 1;
        if (dist > def.range) {
          e.x += dx / dist * def.speed * slowMul * dt;
          e.z += dz / dist * def.speed * slowMul * dt;
          e.walkPh += dt * def.speed * 2.2 * slowMul;
        } else {
          // боковой шаг — уклонение от заклинаний
          const sdir = Math.sin(timeNow * 0.7 + e.phase) > 0 ? 1 : -1;
          e.x += -fz * 0; // (направление к игроку уже в yaw; шаг — перпендикуляр)
          e.x += Math.cos(toYaw) * sdir * 0.9 * dt * slowMul;
          e.z += -Math.sin(toYaw) * sdir * 0.9 * dt * slowMul;
          e.walkPh += dt * 1.5;
        }
        const t = { x: e.x, z: e.z };
        collidePillars(t, 0.5 * def.scale);
        e.x = t.x; e.z = t.z;
        const rr = Math.hypot(e.x, e.z), maxR = world ? world.ARENA_R + 1 : 24;
        if (rr > maxR) { e.x *= maxR / rr; e.z *= maxR / rr; }

        e.castT -= dt;
        if (e.castT <= 0 && dist <= def.range + 2.5) {
          if (e.type === 'runner') {
            if (dist < 2.4) { damagePlayer(def.dmg); spawnParticles(player.x, 1.3, player.z, '#F87171', 8, 2, 1.2); }
            e.castT = def.castCd * rand(0.9, 1.15);
          } else {
            enemyShoot(e);
            sfx('playTone');
            const cdMul = (e.type === 'boss' && e.hp < e.maxHp * 0.5) ? 0.72 : 1;
            e.castT = def.castCd * rand(0.85, 1.2) * cdMul;
          }
        }
      }
      enemies = enemies.filter(e => !e.dead);
      if (phase === 'fight' && !enemies.length && !pendingSpawns.length) chapterClear();
    }

    // --- Снаряды ---
    if (phase === 'fight' || phase === 'clear') {
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.life -= dt;
        const spd = Math.hypot(p.vx, p.vy, p.vz);
        p.dist += spd * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.kind === 'fire') p.vy -= 1.6 * dt;
        let dead = p.life <= 0 || p.y < 0.06 || p.y > 30;
        if (!dead && p.z < -33.5) dead = true; // стена замка
        if (!dead && world && world.colliders) {
          for (const c of world.colliders) {
            if (Math.hypot(p.x - c.x, p.z - c.z) < c.r + p.r && p.y < 5.6) { dead = true; break; }
          }
        }
        if (!dead && p.from === 'player') {
          for (const e of enemies) {
            if (e.dead) continue;
            const hr = e.def.radius * e.def.scale + p.r;
            if (Math.hypot(p.x - e.x, p.z - e.z) < hr && p.y > -0.2 && p.y < 2.5 * e.def.scale) {
              if (p.splash) explode(p);
              else damageEnemy(e, spellDamage(SPELLS[player.spellIdx] === SPELLS[2] ? SPELLS[2] : SPELLS.find(s => s.key === p.kind) || SPELLS[0], p.dist), p);
              dead = true;
              break;
            }
          }
        } else if (!dead && p.from === 'enemy') {
          if (Math.hypot(p.x - player.x, p.z - player.z) < 0.68 && p.y < 2.1 && p.y > 0) {
            damagePlayer(p.dmg);
            spawnParticles(p.x, p.y, p.z, '#C084FC', 10, 2.2, 1.2);
            dead = true;
          }
        }
        if (dead) {
          if (p.splash && p.from === 'player') explode(p);
          if (p.kind === 'fire' || p.kind === 'enemy') spawnParticles(p.x, Math.max(0.3, p.y), p.z, p.kind === 'fire' ? '#FB923C' : '#C084FC', 6, 1.6, 1);
          projectiles.splice(i, 1);
        }
      }
    }

    // --- Глава зачищена: пауза → следующая история / победа ---
    if (phase === 'clear') {
      clearT -= dt;
      if (clearT <= 0) {
        if (chapterIdx >= CHAPTERS.length) winGame();
        else { chapterIdx++; resetPlayerPos(); showStory(); }
      }
    }

    // Тлеющие искры факелов
    if (world && world.torches && Math.random() < dt * 7) {
      const t = world.torches[Math.floor(Math.random() * world.torches.length)];
      spawnParticles(t.x, t.y, t.z, '#FB923C', 1, 0.35, 1.5);
    }

    updateParticles(dt);
    hudTimer -= dt;
    if (hudTimer <= 0) { hudTimer = 0.12; updateHud(); }
  }

  /* ==================== РЕНДЕР ==================== */
  function applyAtmosphere() {
    if (!renderer || !renderer.setAtmosphere) return;
    renderer.setAtmosphere({
      skyTop: '#0B1026', skyGround: '#2A2148', fogColor: '#15102A',
      sunColor: '#9DB4FF', sunI: 0.32, exposure: 1.02, saturation: 1.06,
      fogNear: 28, fogFar: 320, sunDir: [-0.4, 0.55, -0.6]
    });
  }
  function drawWand(t) {
    if (!world || !world.wandMesh) return;
    const eye = eyePos(), f = fwd3(), r = right3(), u = up3();
    const rec = castAnimT > 0 ? castAnimT * 1.1 : 0;
    const bobY = Math.sin(t * 2) * 0.008 + player.walkBlend * Math.sin(player.phase) * 0.018;
    const ox = eye[0] + r[0] * 0.34 + u[0] * (-0.32 + bobY) + f[0] * 0.45;
    const oy = eye[1] + r[1] * 0.34 + u[1] * (-0.32 + bobY) + f[1] * 0.45;
    const oz = eye[2] + r[2] * 0.34 + u[2] * (-0.32 + bobY) + f[2] * 0.45;
    Mat4.fromTRS(matWand, ox, oy, oz, -player.pitch - 0.12 + rec * 0.4, player.yaw, 0.08 - rec * 0.25, 1, 1, 1);
    renderer.drawMesh(world.wandMesh, matWand);
  }
  function drawEnemy(e, t) {
    const def = e.def;
    const mesh = world.enemyMeshes[e.type];
    if (!mesh) return;
    const bob = Math.abs(Math.sin(e.walkPh)) * 0.06;
    const lean = e.castT < 0.35 && e.type !== 'runner' ? -0.16 : 0.04;
    const roll = Math.sin(e.walkPh) * 0.05;
    Mat4.fromTRS(matTemp, e.x, bob, e.z, lean, e.yaw, roll, def.scale, def.scale, def.scale);
    renderer.drawMesh(mesh, matTemp);
    // Полоска здоровья
    if (e.hp < e.maxHp) {
      const pct = clamp(e.hp / e.maxHp, 0, 1);
      const barY = 2.62 * def.scale + bob;
      const w = 1.25 * def.scale;
      Mat4.fromTRS(matBar, e.x, barY, e.z, 0, player.yaw, 0, w, 0.15 * def.scale, 0.03);
      renderer.drawMesh(world.hpBg, matBar);
      const off = (1 - pct) * w * 0.5;
      const fgX = e.x - Math.cos(player.yaw) * off;
      const fgZ = e.z + Math.sin(player.yaw) * off;
      Mat4.fromTRS(matBarFg, fgX, barY, fgZ, 0, player.yaw, 0, Math.max(0.001, w * pct), 0.10 * def.scale, 0.035);
      renderer.drawMesh(world.hpFg, matBarFg);
    }
  }
  function renderScene(t) {
    if (atmoTimer <= 0) { applyAtmosphere(); atmoTimer = 0.5; }
    const eye = eyePos(), f = fwd3();
    const tgt = [eye[0] + f[0] * 10, eye[1] + f[1] * 10, eye[2] + f[2] * 10];
    renderer.beginFrame([eye[0], eye[1], eye[2]], tgt, t);
    renderer.drawMesh(world.staticMesh, matI);
    for (const e of enemies) drawEnemy(e, t);
    for (const p of projectiles) {
      const mesh = world.proj[p.kind];
      if (!mesh) continue;
      const yaw = Math.atan2(p.vx, p.vz);
      const pitch = Math.atan2(-p.vy, Math.hypot(p.vx, p.vz));
      if (p.kind === 'ice') Mat4.fromTRS(matTemp, p.x, p.y, p.z, pitch, yaw, t * 9, p.r * 1.3, p.r * 1.3, p.r * 2.0);
      else Mat4.fromTRS(matTemp, p.x, p.y, p.z, 0, yaw, 0, p.r, p.r, p.r);
      renderer.drawMesh(mesh, matTemp);
    }
    drawWand(t);
    renderer.drawParticles(particles);
    renderer.endFrame();
  }

  /* ==================== ВВОД ==================== */
  function bindHold(el, set) {
    if (!el) return;
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) {} set(true); el.classList.add('pressed'); });
    const up = () => { set(false); el.classList.remove('pressed'); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
  }
  function selectSpell(i) {
    player.spellIdx = clamp(i | 0, 0, SPELLS.length - 1);
    sfx('playClick');
    updateHud();
  }
  function setupInputs() {
    // Кэш элементов HUD
    EL.banner = $('wzBanner'); EL.bannerTitle = $('wzBannerTitle'); EL.bannerSub = $('wzBannerSub');
    EL.coins = $('wzCoins'); EL.chapter = $('wzChapter');
    EL.hpFill = $('wzHpFill'); EL.hpText = $('wzHpText'); EL.manaFill = $('wzManaFill');
    EL.left = $('wzLeft'); EL.potions = $('wzPotions'); EL.prompt = $('wzPrompt'); EL.hurt = $('wzHurt');
    EL.storyCard = $('wzStoryCard'); EL.storyTitle = $('wzStoryTitle'); EL.storyText = $('wzStoryText'); EL.storyMeta = $('wzStoryMeta');
    EL.chapterCycle = $('btnWzChapterCycle');
    EL.dead = $('wzDead'); EL.win = $('wzWin'); EL.winText = $('wzWinText');
    EL.castBtn = $('btnWzCast');
    for (let i = 0; i < 3; i++) EL['spell' + i] = $('wzSpell' + i);

    bindHold(EL.castBtn, v => { touch.cast = v; });

    const backBtn = $('btnWzBack');
    if (backBtn) backBtn.addEventListener('click', () => { sfx('playClick'); if (hostApi) hostApi.returnToHub(); });
    const potionBtn = $('btnWzPotion');
    if (potionBtn) potionBtn.addEventListener('pointerdown', e => { e.preventDefault(); if (active) usePotion(); });
    for (let i = 0; i < 3; i++) {
      const chip = $('wzSpell' + i);
      if (chip) chip.addEventListener('pointerdown', e => { e.preventDefault(); if (active) selectSpell(i); });
    }
    const startBtn = $('btnWzStartChapter');
    if (startBtn) startBtn.addEventListener('click', () => { sfx('playRing'); if (active && phase === 'story') startChapter(chapterIdx); });
    if (EL.chapterCycle) EL.chapterCycle.addEventListener('click', () => {
      if (!active || phase !== 'story') return;
      chapterIdx = (chapterIdx % save.unlocked) + 1;
      sfx('playClick');
      showStory();
    });
    const retryBtn = $('btnWzRetry');
    if (retryBtn) retryBtn.addEventListener('click', () => {
      if (!active) return;
      resetPlayerPos();
      save.potions = Math.max(save.potions, 1);
      persist();
      startChapter(chapterIdx);
    });
    const deadHub = $('btnWzDeadHub');
    if (deadHub) deadHub.addEventListener('click', () => { sfx('playClick'); if (hostApi) hostApi.returnToHub(); });
    const againBtn = $('btnWzAgain');
    if (againBtn) againBtn.addEventListener('click', () => {
      if (!active) return;
      chapterIdx = 1;
      resetPlayerPos();
      showStory();
    });
    const winHub = $('btnWzWinHub');
    if (winHub) winHub.addEventListener('click', () => { sfx('playClick'); if (hostApi) hostApi.returnToHub(); });

    // Джойстик движения (плавающая база, как в Рыбалке)
    const zone = $('wzJoyZone'), base = $('wzJoyBase'), knob = $('wzJoyKnob');
    if (zone && base && knob) {
      const setKnob = () => { knob.style.transform = 'translate(calc(-50% + ' + joy.dx * 44 + 'px), calc(-50% + ' + joy.dy * 44 + 'px))'; };
      zone.addEventListener('pointerdown', e => {
        if (!active || joy.id !== null) return;
        joy.id = e.pointerId; joy.x0 = e.clientX; joy.y0 = e.clientY; joy.dx = 0; joy.dy = 0;
        base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px';
        base.classList.add('show'); setKnob();
        try { zone.setPointerCapture(e.pointerId); } catch (_) {}
      });
      zone.addEventListener('pointermove', e => {
        if (e.pointerId !== joy.id) return;
        let dx = (e.clientX - joy.x0) / 52, dy = (e.clientY - joy.y0) / 52;
        const l = Math.hypot(dx, dy);
        if (l > 1) { dx /= l; dy /= l; }
        joy.dx = dx; joy.dy = dy; setKnob();
      });
      const endJoy = e => {
        if (e.pointerId !== joy.id) return;
        joy.id = null; joy.dx = 0; joy.dy = 0;
        base.classList.remove('show'); setKnob();
      };
      zone.addEventListener('pointerup', endJoy);
      zone.addEventListener('pointercancel', endJoy);
    }

    // Камера: перетаскивание по экрану
    const layer = $('wzTouchLayer');
    if (layer) {
      layer.addEventListener('pointerdown', e => {
        if (!active || drag.id !== null) return;
        drag.id = e.pointerId; drag.lx = e.clientX; drag.ly = e.clientY;
      });
      root.addEventListener('pointermove', e => {
        if (!active || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
        drag.lx = e.clientX; drag.ly = e.clientY;
        player.yaw -= dx * 0.0045;
        player.pitch = clamp(player.pitch - dy * 0.004, -0.7, 1.1);
      });
      const endDrag = e => { if (e.pointerId === drag.id) drag.id = null; };
      root.addEventListener('pointerup', endDrag);
      root.addEventListener('pointercancel', endDrag);
    }

    root.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (!active) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'Space' || e.code === 'KeyF') { if (Audio && Audio.unlock) { try { Audio.unlock(); } catch (_) {} } }
      if (e.code === 'Digit1' && !e.repeat) selectSpell(0);
      if (e.code === 'Digit2' && !e.repeat) selectSpell(1);
      if (e.code === 'Digit3' && !e.repeat) selectSpell(2);
      if (e.code === 'KeyR' && !e.repeat) selectSpell((player.spellIdx + 1) % SPELLS.length);
      if (e.code === 'KeyQ' && !e.repeat) usePotion();
    });
    root.addEventListener('keyup', e => { keys[e.code] = false; });
  }

  /* ==================== ЖИЗНЕННЫЙ ЦИКЛ ==================== */
  function init(api) {
    hostApi = api;
    renderer = api.getRenderer ? api.getRenderer() : null;
    loadSave();
    setupInputs();
  }
  function start() {
    active = true;
    const scr = $('wizardScreen');
    if (scr) scr.classList.remove('hidden');
    if (!world && World && renderer) {
      world = World.buildWorld(renderer);
    }
    if (!renderer && hostApi && hostApi.getRenderer) renderer = hostApi.getRenderer();
    if (!world && World && renderer) world = World.buildWorld(renderer);
    applyAtmosphere();
    resetPlayerPos();
    chapterIdx = clamp(save.unlocked, 1, CHAPTERS.length);
    runKills = 0; runCoins = 0;
    enemies = []; projectiles = []; pendingSpawns = [];
    showStory();
    updateHud();
    if (!start._welcomed) {
      start._welcomed = true;
      setTimeout(() => { if (active) toast('Школа Чародейства в опасности! Выбери главу и жми «В бой!» 🪄'); }, 500);
    }
  }
  function stop() {
    active = false;
    const scr = $('wizardScreen');
    if (scr) scr.classList.add('hidden');
    for (const k in keys) keys[k] = false;
    touch.cast = false;
    joy.id = null; joy.dx = 0; joy.dy = 0;
    drag.id = null;
    if (bannerTimer) clearTimeout(bannerTimer);
  }
  function updateAndRender(dt, timeSec) {
    if (!active || !world) return;
    timeNow = timeSec;
    update(dt);
    renderScene(timeSec);
  }
  function handleBack() { return false; }

  const api = { init, start, stop, updateAndRender, handleBack };
  root.WizardGame = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SPELLS, ENEMY_TYPES, CHAPTERS, spellDamage, chapterComp, api };
  }
  return api;
})();
