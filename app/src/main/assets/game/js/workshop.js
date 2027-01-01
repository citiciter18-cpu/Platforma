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

  function toast(t) { if (hostApi && hostApi.showToast) { try { hostApi.showToast(t); } catch (e) {} } }

  function ensureBuilt() {
    if (!renderer || !Models) return false;
    if (!built) {
      built = Models.ASSETS.map(a => {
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
    if (EL.meta) EL.meta.textContent = '📐 Треугольников: ' + Math.round(b.tris.length) + ' • Вершин: ' + Math.round(b.verts.length / 11);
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

  function renderScene(t) {
    if (!built || !podium) return;
    const b = built[sel];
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
        cam.yaw += dx * 0.008;
        cam.pitch = clamp(cam.pitch + dy * 0.005, -0.15, 1.25);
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
    if (spin && drag.id === null) cam.yaw += dt * 0.55;
    renderScene(timeSec);
  }

  function handleBack() { return false; }

  const api = { init, start, stop, updateAndRender, handleBack };
  root.WorkshopGame = api;
  return api;
})();
