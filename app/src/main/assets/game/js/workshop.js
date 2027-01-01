/* Мастерская — витрина готовых 3D-заготовок для других игр портала:
   вращающийся предпросмотр на общем канвасе, выбор модели, скачивание меша JSON. */
(function () {
  const root = typeof window !== 'undefined' ? window : globalThis;
  const Mat4 = (root.Engine3D && root.Engine3D.Mat4) || { create: () => ({}), identity: () => {}, fromTRS: () => {} };
  const Models = root.WorkshopModels;
  const $ = id => (root.document ? root.document.getElementById(id) : null);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function sfx(name) { try { if (root.GameAudio && typeof root.GameAudio[name] === 'function') root.GameAudio[name](); } catch (e) {} }

  let hostApi = null, renderer = null, active = false;
  let built = null, podium = null; // built: [{asset, mesh, verts, tris}]
  let sel = 0, spin = true;
  const cam = { yaw: 0.6, pitch: 0.20, dist: 5.4 };
  const drag = { id: null, lx: 0, ly: 0 };
  const EL = {};
  const matI = Mat4.create(); if (Mat4.identity) Mat4.identity(matI);
  const matAsset = Mat4.create();
  const matFp = Mat4.create(), matFpRot = Mat4.create();
  const matTemp = Mat4.create(), matPart = Mat4.create(), matChild = Mat4.create();
  let curT = 0;
  const fpLook = { yaw: 0, pitch: 0 };
  let fpAnimT0 = -100, fpSfxPhase = 0;

  function toast(t) { if (hostApi && hostApi.showToast) { try { hostApi.showToast(t); } catch (e) {} } }

  function ensureBuilt() {
    if (!renderer || !Models) return false;
    if (!built) {
      built = Models.ASSETS.map(a => {
        // FP-ножи (кунай/керамбит/бабочка): руки + нож собираются AceStrike-вьюмоделями
        if ((a.fpKnife || a.fpWeapon) && root.AceStrikeWorld3D && root.AceStrikeWorld3D.buildFirstPersonViewmodel) {
          try {
            const fp = a.fpWeapon
              ? root.AceStrikeWorld3D.buildFirstPersonViewmodel(renderer, 'primary', a.fpWeapon, a.fpSkin, a.fpGlove || 'glv_tactical', null, null, null, null)
              : root.AceStrikeWorld3D.buildFirstPersonViewmodel(renderer, 'knife', null, null, a.fpGlove || 'glv_tactical', a.fpKnife, a.fpFinish, null, null);
            let vc = 0;
            for (const mm of [fp.handMesh, fp.offHandMesh, fp.bladeMesh, fp.handle2Mesh, fp.mesh]) {
              if (!mm) continue;
              vc += mm.count || (mm.tris && typeof mm.tris !== 'number' ? mm.tris.length * 3 : 0);
            }
            return { asset: a, mesh: null, fp, verts: [], tris: [], fpVertCount: vc };
          } catch (e) { /* fall through to plain build */ }
        }
        const r = a.build(renderer);
        return { asset: a, mesh: r.mesh, verts: r.verts, tris: r.tris };
      });
      podium = Models.buildPodium(renderer);
    }
    return true;
  }

  function buildList() {
    if (!EL.list || !Models) return;
    EL.list.innerHTML = '';
    Models.ASSETS.forEach((a, i) => {
      const card = root.document.createElement('button');
      card.className = 'ws-asset-card' + (i === sel ? ' active' : '');
      card.innerHTML = '<span class="ws-asset-icon">' + a.icon + '</span><span class="ws-asset-name">' + a.name + '</span>';
      card.addEventListener('click', () => { if (active) selectAsset(i); });
      EL.list.appendChild(card);
    });
  }

  function selectAsset(i) {
    if (!built) return;
    sel = clamp(i | 0, 0, built.length - 1);
    const b = built[sel];
    cam.dist = b.asset.dist;
    cam.yaw = 0.6; cam.pitch = 0.20;
    if (EL.name) EL.name.textContent = b.asset.icon + ' ' + b.asset.name;
    if (EL.desc) EL.desc.textContent = b.asset.desc;
    if (b.asset.fpKnife || b.asset.fpWeapon) { fpLook.yaw = 0; fpLook.pitch = 0; fpAnimT0 = curT; fpSfxPhase = 0; }
    if (EL.meta) EL.meta.textContent = b.fp
      ? '🗡️ От первого лица • осмотр: ' + String(b.asset.fpDur).replace('.', ',') + ' сек • вершин: ' + Math.round(b.fpVertCount || 0)
      : '📐 Треугольников: ' + Math.round(b.tris.length) + ' • Вершин: ' + Math.round(b.verts.length / 11);
    if (EL.inspectBtn) {
      EL.inspectBtn.style.display = b.fp ? '' : 'none';
      if (b.fp) EL.inspectBtn.textContent = '▶ Осмотр ' + String(b.asset.fpDur).replace('.', ',') + ' с';
    }
    if (EL.spinBtn) EL.spinBtn.style.display = b.fp ? 'none' : '';
    if (EL.dlBtn) EL.dlBtn.style.display = b.fp ? 'none' : '';
    if (EL.hint) EL.hint.textContent = b.fp ? 'Тяни по экрану, чтобы осмотреться вокруг ножа 👆' : 'Тяни по экрану, чтобы вращать модель 👆';
    if (EL.list) {
      const cards = EL.list.children;
      for (let k = 0; k < cards.length; k++) cards[k].classList.toggle('active', k === sel);
    }
    sfx('playClick');
  }

  function downloadMesh() {
    if (!built) return;
    const b = built[sel];
    try {
      const round3 = arr => arr.map(v => Math.round(v * 1000) / 1000);
      const data = {
        name: b.asset.id, format: 'workshop-mesh-v1',
        vertsPerVertex: 11, verts: round3(b.verts), tris: b.tris
      };
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = root.document.createElement('a');
      a.href = url;
      a.download = 'workshop_' + b.asset.id + '.json';
      root.document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast('⬇️ Меш «' + b.asset.name + '» сохранён');
    } catch (e) {
      toast('На этом устройстве скачивание недоступно');
    }
  }

  function applyAtmosphere() {
    if (!renderer || !renderer.setAtmosphere) return;
    renderer.setAtmosphere({
      skyTop: '#131A2E', skyGround: '#3A4358', fogColor: '#232B3D',
      sunColor: '#FFF3D6', sunI: 0.75, exposure: 1.08, saturation: 1.08,
      fogNear: 12, fogFar: 90, sunDir: [0.4, 0.7, 0.5]
    });
  }

  /* FP-нож: камера «глазами игрока», руки+нож прикреплены к взгляду, осмотр 5.5-6.5с */
  function renderFpKnife(b, t) {
    const fp = b.fp;
    const pv = fp.pivot || [0.18, -0.14, -0.53];
    const dur = b.asset.fpDur || 6;
    const tt = clamp((t - fpAnimT0) / dur, 0, 1);
    const inspecting = tt < 1;
    if (inspecting) {
      const mi = (tt >= 0.30 ? 1 : 0) + (tt >= 0.55 ? 1 : 0) + (tt >= 0.80 ? 1 : 0);
      if (mi > fpSfxPhase) { fpSfxPhase = mi; sfx('playKnifeTrick'); }
    }
    const cp2 = Math.cos(fpLook.pitch), sp2 = Math.sin(fpLook.pitch);
    const fwd = [-cp2 * Math.sin(fpLook.yaw), sp2, -cp2 * Math.cos(fpLook.yaw)];
    renderer.beginFrame([0, 0, 0], fwd, t);
    if (renderer.clearDepth) renderer.clearDepth();

    let offX = Math.cos(t * 1.7) * 0.004, offY = Math.sin(t * 2.3) * 0.005, offZ = 0;
    let rotX = 0, rotY = 0, rotZ = 0;
    let offHX = 0, offHY = Math.sin(t * 2.0) * 0.004, offHZ = 0, offHRz = 0;
    let bOffX = 0, bOffY = 0, bOffZ = 0, bRx = 0, bRy = 0, bRz = 0, h2Rx = 0, h2Ry = 0, h2Rz = 0;

    if (!fp.isArticulatedKnife) {
      // Оружие от первого лица (AWP Dragon Lore): один меш, осмотр медленным разворотом
      if (inspecting) {
        const ssW = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
        const segW = (a2, b2) => ssW((tt - a2) / (b2 - a2));
        const pulseW = (a2, b2) => Math.sin(clamp((tt - a2) / (b2 - a2), 0, 1) * Math.PI);
        const envW = Math.sin(tt * Math.PI);
        rotY = 0.85 * segW(0.02, 0.25) * (1 - segW(0.62, 0.85)) - 0.35 * segW(0.62, 0.85) * (1 - segW(0.88, 1.0));
        rotY += Math.sin(tt * Math.PI * 2) * 0.10 * envW;
        rotZ = 0.28 * envW - 0.35 * pulseW(0.60, 0.88);
        rotX = 0.16 * envW - 0.18 * pulseW(0.58, 0.86);
        offY += envW * 0.040; offZ -= envW * 0.06; offX += envW * 0.03; // компактно: чуть дальше и правее, экран свободен
      } else {
        rotY += Math.sin(t * 0.9) * 0.035;
        rotX += Math.sin(t * 1.3) * 0.015;
      }
      Mat4.fromTRS(matFp, 0, 0, 0, 0, fpLook.yaw, 0, 1, 1, 1);
      Mat4.fromTRS(matFpRot, 0, 0, 0, fpLook.pitch, 0, 0, 1, 1, 1);
      Mat4.multiply(matFp, matFp, matFpRot);
      Mat4.fromTRS(matChild, offX, offY, offZ, rotX, rotY, rotZ, 1, 1, 1);
      Mat4.multiply(matTemp, matFp, matChild);
      if (fp.mesh) renderer.drawMesh(fp.mesh, matTemp, fp.rainbow ? 2 : 0, fp.accent);
      renderer.endFrame();
      return;
    }

    if (inspecting) {
      const ss = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
      const seg = (a, bb) => ss((tt - a) / (bb - a));
      const pulse = (a, bb) => Math.sin(clamp((tt - a) / (bb - a), 0, 1) * Math.PI);
      const env = Math.sin(tt * Math.PI);
      offY += env * 0.05; offZ -= env * 0.08; // выход в центр кадра
      if (fp.animType === 'butterfly') {
        const envP = pulse(0.10, 0.90);
        const fan = seg(0.02, 0.20) * (1 - seg(0.84, 0.99));
        const toss = pulse(0.24, 0.46) * 0.11 + pulse(0.56, 0.78) * 0.09;
        bOffY = toss; bOffZ = -toss * 0.35;
        offY -= toss * 0.45;
        h2Rz = -2.9 * fan + Math.sin(tt * Math.PI * 6 + 1.3) * 0.55 * envP + Math.sin(tt * Math.PI * 14) * 0.30 * pulse(0.52, 0.82);
        h2Ry = Math.sin(tt * Math.PI * 4 + 0.7) * 0.60 * envP;
        bRz = Math.sin(tt * Math.PI * 6) * 1.15 * envP - Math.sin(tt * Math.PI * 14 + 0.9) * 0.30 * pulse(0.52, 0.82);
        bRy = Math.sin(tt * Math.PI * 4) * 0.70 * envP;
        rotZ += Math.sin(tt * Math.PI * 4) * 0.16 * envP;
        rotY += Math.sin(tt * Math.PI * 2) * 0.30 * env;
        offHY -= pulse(0.24, 0.78) * 0.045;
        offHRz += env * 0.22;
      } else if (fp.animType === 'karambit') {
        const envP = pulse(0.05, 0.95);
        bRz = -ss(tt) * Math.PI * 6;
        bRy = Math.sin(tt * Math.PI * 6) * 0.30 * envP;
        bRx = Math.sin(tt * Math.PI * 3) * 0.18 * envP;
        offX += Math.cos(tt * Math.PI * 6) * 0.013 * envP;
        offY += Math.sin(tt * Math.PI * 6) * 0.013 * envP;
        rotY += Math.sin(tt * Math.PI * 2) * 0.35 * env;
        rotZ += pulse(0.80, 1.0) * 0.35;
        offHRz += env * 0.20;
        offHY -= pulse(0.15, 0.85) * 0.035;
      } else if (fp.animType === 'm9') {
        // M9 Байонет: плоскость <-> кромка, два оборота вокруг хвата, подброс в середине
        const envP = pulse(0.05, 0.95);
        bRz = ss(tt) * Math.PI * 4;
        bRy = Math.sin(tt * Math.PI * 2) * 0.85 * envP;
        bRx = Math.sin(tt * Math.PI * 4) * 0.20 * envP;
        const tossM = pulse(0.42, 0.68);
        bOffY = tossM * 0.13; bOffZ = -tossM * 0.04;
        offY -= tossM * 0.04;
        rotY += Math.sin(tt * Math.PI * 2) * 0.30 * env;
        rotX += pulse(0.70, 0.92) * 0.25;
        offHRz += env * 0.18;
        offHY -= pulse(0.10, 0.90) * 0.03;
      } else { // kunai
        const toss1 = pulse(0.08, 0.42), toss2 = pulse(0.52, 0.86);
        const toss = toss1 + toss2;
        bOffY = toss1 * 0.20 + toss2 * 0.25;
        bOffZ = -toss * 0.05;
        bRx = seg(0.08, 0.42) * Math.PI * 4 + seg(0.52, 0.86) * Math.PI * 4;
        bRz = Math.sin(tt * Math.PI * 4) * 0.30 * pulse(0.05, 0.95);
        bRy = Math.sin(tt * Math.PI * 2) * 0.22 * env;
        offY += toss * 0.03 - (pulse(0.38, 0.50) + pulse(0.82, 0.94)) * 0.035;
        rotY += Math.sin(tt * Math.PI * 2) * 0.28 * env;
        rotX += pulse(0.86, 1.0) * 0.30;
        offHY += toss * 0.055;
        offHX += toss * 0.04;
        offHRz += env * 0.18;
      }
    } else {
      // после осмотра нож просто в руке: лёгкое живое покачивание
      bRx += Math.sin(t * 1.7) * 0.045;
      bRz += Math.sin(t * 2.3 + 1.2) * 0.055;
      bRy += Math.sin(t * 1.3 + 0.5) * 0.04;
    }

    Mat4.fromTRS(matFp, 0, 0, 0, 0, fpLook.yaw, 0, 1, 1, 1);
    Mat4.fromTRS(matFpRot, 0, 0, 0, fpLook.pitch, 0, 0, 1, 1, 1);
    Mat4.multiply(matFp, matFp, matFpRot);
    Mat4.fromTRS(matChild, offHX, offHY, offHZ, 0, 0, offHRz, 1, 1, 1);
    Mat4.multiply(matTemp, matFp, matChild);
    if (fp.offHandMesh) renderer.drawMesh(fp.offHandMesh, matTemp, fp.glvRainbow ? 2 : 0, fp.glvAccent);
    Mat4.fromTRS(matChild, offX, offY, offZ, rotX, rotY, rotZ, 1, 1, 1);
    Mat4.multiply(matTemp, matFp, matChild);
    if (fp.handMesh) renderer.drawMesh(fp.handMesh, matTemp, fp.glvRainbow ? 2 : 0, fp.glvAccent);
    Mat4.fromTRS(matChild, pv[0] + bOffX, pv[1] + bOffY, pv[2] + bOffZ, bRx, bRy, bRz, 1, 1, 1);
    Mat4.multiply(matPart, matTemp, matChild);
    if (fp.bladeMesh) renderer.drawMesh(fp.bladeMesh, matPart, fp.rainbow ? 2 : 0, fp.accent);
    if (fp.handle2Mesh) {
      Mat4.fromTRS(matChild, pv[0] + bOffX, pv[1] + bOffY, pv[2] + bOffZ, h2Rx, h2Ry, h2Rz, 1, 1, 1);
      Mat4.multiply(matPart, matTemp, matChild);
      renderer.drawMesh(fp.handle2Mesh, matPart, fp.rainbow ? 2 : 0, fp.accent);
    }
    renderer.endFrame();
  }

  function renderScene(t) {
    if (!built || !podium) return;
    const b = built[sel];
    if (b.fp) { renderFpKnife(b, t); return; }
    // Портретный экран телефона уже горизонтально — отъезжаем дальше, модель целиком в кадре и ниже карточки
    const cw = (renderer.canvas && renderer.canvas.clientWidth) || root.innerWidth || 800;
    const chh = (renderer.canvas && renderer.canvas.clientHeight) || root.innerHeight || 600;
    const aspect = cw / Math.max(1, chh);
    const dist = cam.dist * clamp(1.45 / aspect, 1.0, 2.3);
    const ty = b.asset.targetY + 0.25 + (aspect < 0.85 ? 0.75 : 0.15);
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const eye = [
      Math.sin(cam.yaw) * cp * dist,
      ty + sp * dist,
      Math.cos(cam.yaw) * cp * dist
    ];
    renderer.beginFrame(eye, [0, ty, 0], t);
    renderer.drawMesh(podium.mesh, matI);
    // Лёгкое дыхание у живых моделей: тело чуть расширяется и приподнимается
    let scX = 1, scY = 1, bobY = 0;
    if (b.asset.anim === 'breathe') {
      const br = Math.sin(t * 2.1);
      scY = 1 + 0.020 * br; scX = 1 - 0.011 * br; bobY = 0.014 * Math.max(0, br);
    } else if (b.asset.anim === 'breatheSlow') {
      const br = Math.sin(t * 1.15);
      scY = 1 + 0.015 * br; scX = 1 - 0.008 * br; bobY = 0.009 * Math.max(0, br);
    }
    Mat4.fromTRS(matAsset, 0, 0.25 + bobY, 0, 0, 0, 0, scX, scY, scX);
    renderer.drawMesh(b.mesh, matAsset);
    renderer.endFrame();
  }

  function setupInputs() {
    EL.list = $('wsList'); EL.name = $('wsName'); EL.desc = $('wsDesc'); EL.meta = $('wsMeta');
    const backBtn = $('btnWsBack');
    if (backBtn) backBtn.addEventListener('click', () => { sfx('playClick'); if (hostApi) hostApi.returnToHub(); });
    const spinBtn = $('btnWsSpin');
    if (spinBtn) spinBtn.addEventListener('click', () => {
      spin = !spin;
      spinBtn.classList.toggle('active', spin);
      sfx('playClick');
    });
    const dlBtn = $('btnWsDownload');
    if (dlBtn) dlBtn.addEventListener('click', () => { sfx('playClick'); if (active) downloadMesh(); });
    EL.spinBtn = spinBtn; EL.dlBtn = dlBtn; EL.hint = $('wsHint');
    EL.inspectBtn = $('btnWsInspect');
    if (EL.inspectBtn) EL.inspectBtn.addEventListener('click', () => {
      if (!active || !built) return;
      const b = built[sel];
      if (!b || !b.fp) return;
      fpAnimT0 = curT; fpSfxPhase = 0;
      sfx('playKnifeTrick');
    });

    const layer = $('wsTouchLayer');
    if (layer) {
      layer.addEventListener('pointerdown', e => {
        if (!active || drag.id !== null) return;
        drag.id = e.pointerId; drag.lx = e.clientX; drag.ly = e.clientY;
      });
      root.addEventListener('pointermove', e => {
        if (!active || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
        drag.lx = e.clientX; drag.ly = e.clientY;
        const b = built ? built[sel] : null;
        if (b && b.fp) {
          fpLook.yaw = clamp(fpLook.yaw - dx * 0.005, -0.95, 0.95);
          fpLook.pitch = clamp(fpLook.pitch - dy * 0.005, -0.55, 0.55);
        } else {
          cam.yaw += dx * 0.008;
          cam.pitch = clamp(cam.pitch + dy * 0.005, -0.15, 1.25);
        }
      });
      const end = e => { if (e.pointerId === drag.id) drag.id = null; };
      root.addEventListener('pointerup', end);
      root.addEventListener('pointercancel', end);
    }
  }

  function init(api) {
    hostApi = api;
    renderer = api.getRenderer ? api.getRenderer() : null;
    setupInputs();
  }

  function start() {
    active = true;
    const scr = $('workshopScreen');
    if (scr) scr.classList.remove('hidden');
    if (!renderer && hostApi && hostApi.getRenderer) renderer = hostApi.getRenderer();
    ensureBuilt();
    buildList();
    selectAsset(sel);
    applyAtmosphere();
  }

  function stop() {
    active = false;
    const scr = $('workshopScreen');
    if (scr) scr.classList.add('hidden');
    drag.id = null;
  }

  function updateAndRender(dt, timeSec) {
    if (!active || !built) return;
    curT = timeSec;
    const b = built[sel];
    if (spin && drag.id === null && !(b && b.fp)) cam.yaw += dt * 0.55;
    renderScene(timeSec);
  }

  function handleBack() { return false; }

  const api = { init, start, stop, updateAndRender, handleBack };
  root.WorkshopGame = api;
  return api;
})();
