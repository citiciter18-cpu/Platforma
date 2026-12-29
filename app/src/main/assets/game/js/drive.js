/* Mega Drive 3D — 24 Cars, Hard Progression Economy, Lively City AI Traffic, Vast Plains & Garage */
window.DriveGame = (function () {
  const { Mat4 } = window.Engine3D;
  const World = window.DriveWorld3D;
  const Icons = window.GameIcons;
  const Audio = window.GameAudio;
  const $ = id => document.getElementById(id);

  let hostApi = null;
  let renderer = null;
  let worldData = null;
  let activeMapId = 'neon_city';
  const carRigCache = {};
  const remoteCarInterp = {};
  const particles = [];

  let active = false;
  let subModalOpen = null; // null | 'garage' | 'maps'
  let garageClassFilter = 'ALL';
  let camMode = 0; // 0 = Динамическая, 1 = Дальняя, 2 = Капот
  let camYawOffset = 0;
  let camPitch = 0.24;

  // Vehicle physics state
  const car = {
    x: 0, y: 0.15, z: 126,
    vx: 0, vy: 0, vz: 0,
    yaw: Math.PI * 0.5,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    roll: 0,
    pitch: 0,
    nitro: 100,
    nitroActive: false,
    padBoostTimer: 0,
    drifting: false,
    driftBank: 0,
    driftMult: 1,
    driftIdleTimer: 0,
    grounded: true
  };

  let sessionEarned = 0;
  let earnFraction = 0;
  let hudSaveAccum = 0;
  let hudTickAccum = 0;
  let radarTickAccum = 0;
  let cachedRadarCtx = null;

  const ctrl = {
    gas: false,
    brake: false,
    left: false,
    right: false,
    drift: false,
    nitro: false
  };
  const keys = {};
  const touchDrag = { active: false, id: null, lastX: 0, lastY: 0 };

  function createDefaultDriveState() {
    return {
      carId: 'street_hatch',
      ownedCars: ['street_hatch'],
      paintHex: '#38BDF8',
      ownedPaints: ['sky', 'crimson', 'amber'],
      mapId: 'neon_city',
      totalKm: 0,
      totalEarned: 0,
      bestSpeed: 0
    };
  }

  function ensureDriveState() {
    if (!hostApi) return createDefaultDriveState();
    const st = hostApi.getState();
    const def = createDefaultDriveState();
    if (!st.drive || typeof st.drive !== 'object') {
      st.drive = def;
    } else {
      for (const k of Object.keys(def)) {
        if (st.drive[k] === undefined) st.drive[k] = def[k];
      }
      if (!Array.isArray(st.drive.ownedCars) || st.drive.ownedCars.length === 0) {
        st.drive.ownedCars = ['street_hatch'];
      } else if (!st.drive.ownedCars.includes('street_hatch')) {
        st.drive.ownedCars.unshift('street_hatch');
      }
      if (!Array.isArray(st.drive.ownedPaints)) {
        st.drive.ownedPaints = ['sky', 'crimson', 'amber'];
      }
    }
    return st.drive;
  }

  function fmt(n) {
    return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function getCarRig(carId, paintHex) {
    const key = carId + '|' + (paintHex || '');
    if (!carRigCache[key]) {
      const keysArr = Object.keys(carRigCache);
      if (keysArr.length > 18) delete carRigCache[keysArr[0]];
      carRigCache[key] = World.buildCarRig(renderer, World.getCarById(carId), paintHex);
    }
    return carRigCache[key];
  }

  function ensureWorldBuilt(mapId) {
    const target = mapId || ensureDriveState().mapId || 'neon_city';
    if (!worldData || activeMapId !== target) {
      activeMapId = target;
      worldData = World.buildWorld(renderer, target);
    }
    return worldData;
  }

  function spawnSpark(x, y, z, hex, count, speedMul) {
    const clean = String(hex || '#FFFFFF').replace('#', '');
    const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16) || 0xFFFFFF;
    const r = ((num >> 16) & 255) / 255;
    const g = ((num >> 8) & 255) / 255;
    const b = (num & 255) / 255;
    const mul = speedMul || 1;
    for (let i = 0; i < count; i++) {
      if (particles.length > 220) particles.shift();
      particles.push({
        x: x + (Math.random() - 0.5) * 0.9,
        y: y + Math.random() * 0.35,
        z: z + (Math.random() - 0.5) * 0.9,
        vx: (Math.random() - 0.5) * 4.5 * mul,
        vy: (1.0 + Math.random() * 2.5) * mul,
        vz: (Math.random() - 0.5) * 4.5 * mul,
        r, g, b,
        size: 13 + Math.random() * 14,
        life: 0.35 + Math.random() * 0.35
      });
    }
  }

  function resetCarPosition() {
    car.x = 0;
    car.y = 0.15;
    car.z = 126;
    car.vx = 0;
    car.vy = 0;
    car.vz = 0;
    car.yaw = Math.PI * 0.5;
    car.speed = 0;
    car.steerAngle = 0;
    car.nitro = 100;
    car.driftBank = 0;
    car.driftMult = 1;
    car.grounded = true;
    camYawOffset = 0;
  }

  function awardCoins(amount, reasonToast) {
    const whole = Math.floor(amount);
    if (whole <= 0 || !hostApi) return;
    const ds = ensureDriveState();
    sessionEarned += whole;
    ds.totalEarned = (ds.totalEarned || 0) + whole;
    hostApi.addBonusCoins(whole);
    if (reasonToast) {
      hostApi.showToast(reasonToast, 'gold');
    }
    showFloatingCash(whole);
  }

  let cashPopupTimer = null;
  function showFloatingCash(amount) {
    const pop = $('driveCashPopup');
    if (!pop) return;
    pop.textContent = '+' + fmt(amount) + ' мон.';
    pop.classList.remove('hidden', 'pop-anim');
    void pop.offsetWidth;
    pop.classList.add('pop-anim');
    clearTimeout(cashPopupTimer);
    cashPopupTimer = setTimeout(() => pop.classList.add('hidden'), 1100);
  }

  function getCurrentAreaName() {
    const r = Math.hypot(car.x, car.z);
    if (r < 166) return 'Город';
    if (r < 275) return 'Шоссе';
    return 'Равнины';
  }

  function updateHud() {
    if (!hostApi) return;
    const st = hostApi.getState();
    const ds = ensureDriveState();
    const carDef = World.getCarById(ds.carId);
    const mapDef = World.getMapById(ds.mapId);

    if ($('driveCoins')) $('driveCoins').textContent = fmt(st.coins || 0);
    if ($('driveAisiki')) $('driveAisiki').textContent = fmt(st.aisiki || 0);
    if ($('driveEarnedVal')) $('driveEarnedVal').textContent = '+' + fmt(sessionEarned);
    if ($('driveMapBadge')) $('driveMapBadge').textContent = `${mapDef.short} • ${getCurrentAreaName()}`;
    if ($('driveCarBadge')) $('driveCarBadge').textContent = `${carDef.name} [${carDef.cls}]`;

    const kmh = Math.round(Math.abs(car.speed) * 4.2);
    if ($('driveSpeedVal')) $('driveSpeedVal').textContent = String(kmh);

    const maxKmh = Math.max(140, carDef.maxSpeed);
    const pct = Math.min(1, kmh / maxKmh);
    const arc = $('driveSpeedArc');
    if (arc) {
      arc.style.strokeDashoffset = String(Math.round(220 * (1 - pct)));
      arc.style.stroke = car.nitroActive ? '#22D3EE' : pct > 0.8 ? '#F97316' : '#4ADE80';
    }

    const gearEl = $('driveGearBadge');
    if (gearEl) {
      let gear = 'N';
      if (car.speed < -1.5) gear = 'R';
      else if (kmh > 3) gear = 'D' + Math.min(6, 1 + Math.floor((kmh / maxKmh) * 5.9));
      gearEl.textContent = gear;
      gearEl.classList.toggle('is-reverse', gear === 'R');
    }

    const nitroFill = $('driveNitroFill');
    if (nitroFill) {
      nitroFill.style.width = Math.max(0, Math.min(100, Math.round(car.nitro))) + '%';
    }
    const nitroBtn = $('btnDriveNitro');
    if (nitroBtn) nitroBtn.classList.toggle('nitro-burning', car.nitroActive);

    const driftPill = $('driveDriftBanner');
    if (driftPill) {
      const showDrift = car.driftBank >= 6;
      driftPill.classList.toggle('hidden', !showDrift);
      if (showDrift) {
        driftPill.textContent = `ДРИФТ x${car.driftMult.toFixed(1)} • +${fmt(car.driftBank)}`;
      }
    }

    const wheelVis = $('driveWheelVisual');
    if (wheelVis) {
      wheelVis.style.transform = `rotate(${Math.round(car.steerAngle * 46)}deg)`;
    }

    const camBtn = $('btnDriveCam');
    if (camBtn) {
      const camNames = ['Камера: Авто', 'Камера: Даль', 'Камера: Капот'];
      camBtn.textContent = camNames[camMode % 3];
    }

    if (window.SupabaseOnline && $('driveOnlineCount')) {
      const s = window.SupabaseOnline.getStatus();
      $('driveOnlineCount').textContent = s.connected
        ? `Онлайн: ${Math.max(1, s.onlineCount)}`
        : (s.configured ? (s.error ? `Ошибка` : 'Подкл...') : 'Офлайн');
    }
  }

  function drawRadar() {
    const c = $('driveRadarCanvas');
    if (!c || !worldData) return;
    if (!cachedRadarCtx) cachedRadarCtx = c.getContext('2d');
    const ctx = cachedRadarCtx;
    const w = c.width, h = c.height;
    const cx = w * 0.5, cy = h * 0.5;
    const sc = (w * 0.45) / World.WORLD_RADIUS;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#064E3B';
    ctx.fillRect(0, 0, w, h);

    // Urban Core
    ctx.beginPath();
    ctx.arc(cx, cy, 166 * sc, 0, Math.PI * 2);
    ctx.fillStyle = '#0F172A';
    ctx.fill();

    // Plains Rally Loop
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 345 * sc, 0, Math.PI * 2);
    ctx.stroke();

    // Outer Highway & City Rings
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.4;
    [64, 126, 256].forEach(rad => {
      ctx.beginPath();
      ctx.arc(cx, cy, rad * sc, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Cross avenues
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 265 * sc, cy); ctx.lineTo(cx + 265 * sc, cy);
    ctx.moveTo(cx, cy - 265 * sc); ctx.lineTo(cx, cy + 265 * sc);
    ctx.stroke();

    // AI Traffic dots
    if (Array.isArray(worldData.trafficRoutes)) {
      ctx.fillStyle = '#7DD3FC';
      for (const tr of worldData.trafficRoutes) {
        const tx = Math.cos(tr.angle) * tr.radius;
        const tz = Math.sin(tr.angle) * tr.radius;
        ctx.fillRect(cx + tx * sc - 1, cy + tz * sc - 1, 2, 2);
      }
    }

    // Gold coin rings
    ctx.fillStyle = '#FACC15';
    for (const r of worldData.coinRings) {
      if (r.cooldown > 0) continue;
      ctx.beginPath();
      ctx.arc(cx + r.x * sc, cy + r.z * sc, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Remote online players on this track
    const remotes = getRemoteDrivePlayers();
    ctx.fillStyle = '#FB923C';
    for (const rp of remotes) {
      const rx = Number(rp.x) || 0;
      const rz = Number(rp.z) || 0;
      ctx.beginPath();
      ctx.arc(cx + rx * sc, cy + rz * sc, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player arrow
    ctx.save();
    ctx.translate(cx + car.x * sc, cy + car.z * sc);
    ctx.rotate(-car.yaw + Math.PI);
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(3.5, 3.5);
    ctx.lineTo(-3.5, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ==================== GARAGE & TRACKS MODAL ==================== */
  function getCarPreviewSvg(carDef, paintHex) {
    const col = paintHex || carDef.defaultColor || '#38BDF8';
    const acc = carDef.accentColor || '#E0F2FE';
    const shape = carDef.shape || 'hatch';
    let bodySvg = '';
    const isOffroad = shape === 'pickup' || shape === 'suv' || shape === 'buggy';

    if (shape === 'f1') {
      bodySvg = `
        <path d="M12 40 L20 35 L46 31 L62 22 L92 22 L114 31 L142 36 L146 42 L18 42 Z" fill="${col}" stroke="#0F172A" stroke-width="1.6"/>
        <path d="M58 23 Q74 14 90 22" fill="none" stroke="#CBD5E1" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="76" cy="21" r="4.5" fill="${acc}"/>
        <path d="M8 38 L22 38 L20 43 L6 43 Z" fill="#0F172A" stroke="${acc}" stroke-width="1"/>
        <path d="M124 22 L144 20 L146 27 L126 30 Z" fill="#0F172A" stroke="${col}" stroke-width="1.2"/>`;
    } else if (shape === 'lemans') {
      bodySvg = `
        <path d="M12 41 L24 31 L56 22 L90 20 L122 28 L142 36 L140 42 L12 42 Z" fill="${col}" stroke="#0F172A" stroke-width="1.5"/>
        <path d="M56 23 L84 21 L98 28 L48 28 Z" fill="#091124" stroke="${acc}" stroke-width="1.2"/>
        <path d="M88 21 L122 15 L126 28 Z" fill="${acc}" stroke="#0F172A" stroke-width="1"/>
        <path d="M126 22 L144 18 L143 26 L124 27 Z" fill="#0F172A" stroke="${acc}" stroke-width="1"/>`;
    } else if (shape === 'buggy') {
      bodySvg = `
        <path d="M22 39 L30 29 L56 26 L72 15 L102 15 L124 27 L136 33 L134 40 Z" fill="${col}" stroke="#0F172A" stroke-width="1.5"/>
        <path d="M58 26 L72 16 L102 16 L116 27" fill="none" stroke="${acc}" stroke-width="2.6"/>
        <rect x="76" y="12" width="14" height="4" rx="1.5" fill="#FEF08A"/>`;
    } else if (shape === 'pickup') {
      bodySvg = `
        <path d="M14 39 L18 27 L52 25 L62 14 L96 14 L104 25 L140 25 L142 39 Z" fill="${col}" stroke="#0F172A" stroke-width="1.5"/>
        <path d="M62 16 L93 16 L100 25 L54 25 Z" fill="#0B132B" stroke="#BAE6FD" stroke-width="1"/>
        <path d="M98 25 L104 14 L112 25" fill="none" stroke="#1E293B" stroke-width="2.4"/>
        <rect x="96" y="11" width="12" height="4" rx="1" fill="#FEF08A"/>`;
    } else if (shape === 'suv') {
      bodySvg = `
        <path d="M14 39 L20 26 L48 25 L58 14 L122 14 L136 25 L140 39 Z" fill="${col}" stroke="#0F172A" stroke-width="1.5"/>
        <path d="M58 16 L116 16 L126 24 L50 24 Z" fill="#0B132B" stroke="#BAE6FD" stroke-width="1"/>
        <rect x="64" y="11" width="46" height="3" rx="1" fill="${acc}"/>
        <circle cx="139" cy="29" r="6" fill="#0F172A" stroke="#94A3B8" stroke-width="1.4"/>`;
    } else if (shape === 'roadster') {
      bodySvg = `
        <path d="M14 40 L26 30 L56 26 L72 20 L86 25 L124 27 L140 35 L140 42 L14 42 Z" fill="${col}" stroke="#0F172A" stroke-width="1.5"/>
        <path d="M52 27 L66 19 L72 27 Z" fill="#0B132B" stroke="#BAE6FD" stroke-width="1.1"/>
        <circle cx="94" cy="23" r="4" fill="#F8FAFC"/>`;
    } else if (shape === 'rally') {
      bodySvg = `
        <path d="M14 40 L24 29 L52 26 L62 17 L100 17 L122 27 L138 33 L138 42 Z" fill="${col}" stroke="#0F172A" stroke-width="1.5"/>
        <path d="M62 19 L96 19 L110 27 L54 27 Z" fill="#0B132B" stroke="#BAE6FD" stroke-width="1"/>
        <rect x="30" y="23" width="10" height="5" rx="1.5" fill="#FEF08A"/>
        <path d="M124 24 L142 18 L140 26 L122 28 Z" fill="#0F172A" stroke="${acc}" stroke-width="1"/>`;
    } else if (shape === 'astra') {
      bodySvg = `
        <path d="M10 39 L20 30 Q52 21 78 19 L104 23 Q130 29 144 35 L142 42 L12 42 Z" fill="${col}" stroke="#0F172A" stroke-width="1.5"/>
        <path d="M50 23 Q68 13 92 19 L106 27 L46 28 Z" fill="#091124" stroke="${acc}" stroke-width="1.2"/>
        <path d="M58 21 Q72 15 90 20 L84 26 L56 26 Z" fill="${acc}" opacity="0.85"/>
        <path d="M12 33 L26 34 L24 37 L11 37 Z" fill="#9BEAFF"/>
        <path d="M118 24 L144 19 L145 26 L122 29 Z" fill="#0F172A" stroke="${acc}" stroke-width="1"/>
        <path d="M130 33 L143 35 L142 38 L129 37 Z" fill="#FF2A55"/>
        <circle cx="20" cy="35" r="1.8" fill="#FFF6D8"/>`;
    } else if (shape === 'hyper' || shape === 'super') {
      bodySvg = `
        <path d="M14 40 L26 31 L56 20 L92 19 L126 27 L142 35 L140 42 L14 42 Z" fill="${col}" stroke="#0F172A" stroke-width="1.5"/>
        <path d="M54 22 L88 21 L106 29 L46 29 Z" fill="#091124" stroke="${acc}" stroke-width="1.2"/>
        ${shape === 'hyper' ? `<path d="M92 19 L106 11 L114 21 Z" fill="#FDE047"/>` : ''}
        <path d="M128 24 L146 18 L144 26 L126 28 Z" fill="#0F172A" stroke="${acc}" stroke-width="1.2"/>`;
    } else if (shape === 'muscle') {
      bodySvg = `
        <path d="M14 40 L20 29 L56 28 L66 19 L102 19 L122 27 L140 30 L142 42 L14 42 Z" fill="${col}" stroke="#0F172A" stroke-width="1.5"/>
        <path d="M64 21 L98 21 L112 28 L56 28 Z" fill="#0B132B"/>
        <rect x="34" y="21" width="16" height="7" rx="2" fill="#94A3B8" stroke="#0F172A" stroke-width="1"/>
        <rect x="14" y="34" width="128" height="3" fill="${acc}" opacity="0.85"/>`;
    } else if (shape === 'coupe' || shape === 'sedan') {
      bodySvg = `
        <path d="M14 40 L24 30 L52 21 L94 20 L124 28 L140 34 L140 42 L14 42 Z" fill="${col}" stroke="#0F172A" stroke-width="1.5"/>
        <path d="M52 23 L90 22 L106 29 L46 29 Z" fill="#0B132B" stroke="#BAE6FD" stroke-width="1"/>
        <path d="M124 26 L142 22 L140 28 L122 29 Z" fill="#0F172A" stroke="${col}" stroke-width="1.1"/>`;
    } else {
      bodySvg = `
        <path d="M16 40 L24 29 L50 28 L60 18 L106 18 L126 28 L138 33 L138 42 L16 42 Z" fill="${col}" stroke="#0F172A" stroke-width="1.5"/>
        <path d="M60 20 L102 20 L114 28 L52 28 Z" fill="#0B132B" stroke="#BAE6FD" stroke-width="1"/>
        <rect x="122" y="18" width="11" height="4" rx="1.5" fill="#0F172A"/>`;
    }

    const rWheel = isOffroad ? 11.8 : 10.5;
    const wheelSvg = cx => `
      <circle cx="${cx}" cy="42" r="${rWheel}" fill="#090D16" stroke="#334155" stroke-width="1.5"/>
      <circle cx="${cx}" cy="42" r="${rWheel * 0.66}" fill="#1E293B" stroke="#CBD5E1" stroke-width="1.6"/>
      <path d="M${cx - rWheel * 0.52} 42 L${cx + rWheel * 0.52} 42 M${cx - rWheel * 0.26} ${42 - rWheel * 0.45} L${cx + rWheel * 0.26} ${42 + rWheel * 0.45} M${cx - rWheel * 0.26} ${42 + rWheel * 0.45} L${cx + rWheel * 0.26} ${42 - rWheel * 0.45}" stroke="#E2E8F0" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="${cx}" cy="42" r="${rWheel * 0.30}" fill="#0F172A" stroke="#94A3B8" stroke-width="1"/>
      <circle cx="${cx}" cy="42" r="2.4" fill="${col}"/>`;

    return `
      <svg viewBox="0 0 156 58" aria-hidden="true">
        <ellipse cx="78" cy="52" rx="60" ry="3.5" fill="${col}" opacity="0.28"/>
        ${bodySvg}
        <rect x="134" y="34" width="6" height="4" rx="1.5" fill="#EF4444"/>
        ${wheelSvg(39)}
        ${wheelSvg(114)}
      </svg>`;
  }

  function openSubModal(tab) {
    subModalOpen = tab || 'garage';
    const bd = $('driveSubBackdrop');
    if (bd) bd.classList.remove('hidden');
    ctrl.gas = ctrl.brake = ctrl.left = ctrl.right = ctrl.drift = ctrl.nitro = false;
    renderSubModal(true);
  }

  function closeSubModal() {
    subModalOpen = null;
    const bd = $('driveSubBackdrop');
    if (bd) bd.classList.add('hidden');
  }

  function renderSubModal(resetScroll) {
    const body = $('driveSubBody');
    if (!body || !hostApi) return;
    const prevScroll = resetScroll ? 0 : body.scrollTop;
    const st = hostApi.getState();
    const ds = ensureDriveState();
    const activeTab = subModalOpen || 'garage';

    const tabsHtml = `
      <div class="drive-garage-tabs">
        <button class="boutique-tab ${activeTab === 'garage' ? 'active' : ''}" data-drv-tab="garage">
          <span class="svg-ic ic-xs">${Icons.get('car')}</span><span>Автосалон (${World.CARS.length} авто)</span>
        </button>
        <button class="boutique-tab ${activeTab === 'maps' ? 'active' : ''}" data-drv-tab="maps">
          <span class="svg-ic ic-xs">${Icons.get('map')}</span><span>Трассы и Рекорды</span>
        </button>
      </div>`;

    if (activeTab === 'garage') {
      const paintBar = `
        <div class="drive-paint-box">
          <div class="drive-paint-head">
            <div class="drive-paint-title">Покраска кузова (${ds.ownedCars.length}/${World.CARS.length} в гараже)</div>
            <span class="drive-paint-hint">Меняет цвет выбранного авто в 3D</span>
          </div>
          <div class="drive-paint-row">
            ${World.PAINTS.map(p => {
              const owned = ds.ownedPaints.includes(p.id);
              const eq = (ds.paintHex || '').toUpperCase() === p.hex.toUpperCase();
              return `<button class="drive-paint-btn ${eq ? 'active' : ''}" data-drv-paint="${p.id}" style="background:${p.hex}" title="${p.name}${owned ? '' : ' (' + fmt(p.cost) + ' мон.)'}">
                ${owned ? (eq ? '<b>✓</b>' : '') : '<span class="paint-lock"></span>'}
              </button>`;
            }).join('')}
          </div>
        </div>`;

      const classes = ['ALL', 'D', 'C', 'B', 'A', 'S', 'S+', 'S++'];
      const filterBar = `
        <div class="drive-class-filters">
          ${classes.map(cl => `
            <button class="filter-tab ${garageClassFilter === cl ? 'active' : ''}" data-drv-cls="${cl}">
              ${cl === 'ALL' ? `Все (${World.CARS.length})` : `Класс ${cl}`}
            </button>
          `).join('')}
        </div>`;

      const visibleCars = garageClassFilter === 'ALL'
        ? World.CARS
        : World.CARS.filter(c => c.cls === garageClassFilter);

      const carsHtml = visibleCars.map(c => {
        const owned = ds.ownedCars.includes(c.id);
        const equipped = ds.carId === c.id;
        const previewCol = equipped ? (ds.paintHex || c.defaultColor) : c.defaultColor;
        const spdPct = Math.min(100, Math.round((c.maxSpeed / 395) * 100));
        const accPct = Math.min(100, Math.round((c.accel / 88) * 100));
        const earnPct = Math.min(100, Math.round((c.earnMul / 4.25) * 100));
        return `
          <div class="drive-car-card ${equipped ? 'equipped' : ''}" style="--car-col:${previewCol}">
            <div class="drive-car-head">
              <span class="drive-car-tag">${c.tag}</span>
              <span class="drive-car-earn">Доход x${c.earnMul.toFixed(2)}</span>
            </div>
            <div class="drive-car-stage">
              ${getCarPreviewSvg(c, previewCol)}
            </div>
            <div class="drive-car-name">${c.name}</div>
            <div class="drive-car-desc">${c.desc}</div>
            <div class="drive-stat-bars">
              <div class="drive-stat-row"><span>Скорость</span><div class="drive-stat-track"><div style="width:${spdPct}%;background:#38BDF8;color:#38BDF8"></div></div><b>${c.maxSpeed}</b></div>
              <div class="drive-stat-row"><span>Разгон</span><div class="drive-stat-track"><div style="width:${accPct}%;background:#4ADE80;color:#4ADE80"></div></div><b>${c.accel}</b></div>
              <div class="drive-stat-row"><span>Доход</span><div class="drive-stat-track"><div style="width:${earnPct}%;background:#FACC15;color:#FACC15"></div></div><b>x${c.earnMul}</b></div>
            </div>
            <div class="drive-car-actions">
              ${equipped
                ? `<button class="btn-game btn-green" style="width:100%" disabled>В гараже (Выбрана)</button>`
                : owned
                  ? `<button class="btn-game btn-blue" style="width:100%" data-equip-car="${c.id}">Сесть за руль</button>`
                  : `<button class="btn-game btn-gold" style="width:100%" data-buy-car="${c.id}">Купить (${fmt(c.costCoins)} мон.)</button>`
              }
              ${!owned && c.costAisiki > 0
                ? `<button class="btn-game btn-purple" style="width:100%;margin-top:5px" data-buy-car-aisik="${c.id}">Взять за ${c.costAisiki} Айсиков</button>`
                : ''}
            </div>
          </div>`;
      }).join('');

      body.innerHTML = tabsHtml + paintBar + filterBar + `<div class="drive-cars-grid">${carsHtml}</div>`;
    } else {
      const mapsHtml = World.MAPS.map(m => {
        const current = ds.mapId === m.id;
        const bannerCls = m.id === 'sunny_coast' ? 'is-coast' : m.id === 'emerald_plains' ? 'is-plains' : 'is-neon';
        return `
          <div class="drive-map-card ${current ? 'equipped' : ''}">
            <div class="drive-map-banner ${bannerCls}">
              <span>${m.short}</span>
              <span class="drive-car-earn">Бонус x${m.earnBonus.toFixed(2)}</span>
            </div>
            <div class="drive-map-top">
              <strong>${m.name}</strong>
            </div>
            <p>${m.desc}</p>
            <button class="btn-game ${current ? 'btn-green' : 'btn-blue'}" style="width:100%" data-pick-map="${m.id}" ${current ? 'disabled' : ''}>
              ${current ? 'Текущая трасса' : 'Переехать на трассу'}
            </button>
          </div>`;
      }).join('');

      body.innerHTML = tabsHtml + `
        <div class="drive-stats-summary">
          <div><span>Пробег:</span><b>${(ds.totalKm || 0).toFixed(1)} км</b></div>
          <div><span>Макс. скорость:</span><b>${Math.round(ds.bestSpeed || 0)} км/ч</b></div>
          <div><span>Заработано за рулём:</span><b>${fmt(ds.totalEarned || 0)} мон.</b></div>
        </div>
        <div class="drive-maps-list">${mapsHtml}</div>
        <button id="btnDriveResetCar" class="btn-game btn-purple" style="width:100%;margin-top:8px">Вернуть машину на старт</button>
      `;
    }

    body.scrollTop = prevScroll;

    body.querySelectorAll('[data-drv-tab]').forEach(b => {
      b.addEventListener('click', () => {
        Audio.playClick();
        subModalOpen = b.dataset.drvTab;
        renderSubModal(true);
      });
    });
    body.querySelectorAll('[data-drv-cls]').forEach(b => {
      b.addEventListener('click', () => {
        Audio.playClick();
        garageClassFilter = b.dataset.drvCls;
        renderSubModal(true);
      });
    });
    body.querySelectorAll('[data-drv-paint]').forEach(b => {
      b.addEventListener('click', () => {
        const p = World.PAINTS.find(x => x.id === b.dataset.drvPaint);
        if (!p) return;
        const owned = ds.ownedPaints.includes(p.id);
        if (!owned) {
          if ((st.coins || 0) < p.cost) {
            hostApi.showToast(`Нужно ${fmt(p.cost)} монет для этой краски!`, 'violet');
            return;
          }
          st.coins -= p.cost;
          ds.ownedPaints.push(p.id);
        }
        ds.paintHex = p.hex;
        Audio.playCoin();
        hostApi.showToast('Цвет авто: ' + p.name, 'gold');
        hostApi.scheduleSave();
        hostApi.refreshAll();
        renderSubModal();
      });
    });
    body.querySelectorAll('[data-equip-car]').forEach(b => {
      b.addEventListener('click', () => {
        ds.carId = b.dataset.equipCar;
        const def = World.getCarById(ds.carId);
        ds.paintHex = def.defaultColor;
        Audio.playMount();
        hostApi.showToast('Выбрана машина: ' + def.name, 'gold');
        hostApi.scheduleSave();
        updateHud();
        renderSubModal();
      });
    });
    body.querySelectorAll('[data-buy-car]').forEach(b => {
      b.addEventListener('click', () => {
        const def = World.getCarById(b.dataset.buyCar);
        if ((st.coins || 0) < def.costCoins) {
          hostApi.showToast(`Нужно ${fmt(def.costCoins)} монет! Катайся, дрифти и собирай кольца!`, 'violet');
          return;
        }
        st.coins -= def.costCoins;
        ds.ownedCars.push(def.id);
        ds.carId = def.id;
        ds.paintHex = def.defaultColor;
        Audio.playHatch(true);
        hostApi.showToast('Куплена новая машина: ' + def.name + '!', 'gold');
        hostApi.scheduleSave();
        hostApi.refreshAll();
        updateHud();
        renderSubModal();
      });
    });
    body.querySelectorAll('[data-buy-car-aisik]').forEach(b => {
      b.addEventListener('click', () => {
        const def = World.getCarById(b.dataset.buyCarAisik);
        if (!hostApi.spendAisiki(def.costAisiki)) {
          hostApi.showToast(`Нужно ${def.costAisiki} Айсиков!`, 'violet');
          return;
        }
        ds.ownedCars.push(def.id);
        ds.carId = def.id;
        ds.paintHex = def.defaultColor;
        Audio.playHatch(true);
        hostApi.showToast('Куплен за Айсики: ' + def.name + '!', 'gold');
        hostApi.scheduleSave();
        updateHud();
        renderSubModal();
      });
    });
    body.querySelectorAll('[data-pick-map]').forEach(b => {
      b.addEventListener('click', () => {
        ds.mapId = b.dataset.pickMap;
        ensureWorldBuilt(ds.mapId);
        resetCarPosition();
        Audio.playRing();
        hostApi.showToast('Трасса: ' + World.getMapById(ds.mapId).name, 'gold');
        hostApi.scheduleSave();
        updateHud();
        closeSubModal();
      });
    });
    const resetBtn = $('btnDriveResetCar');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        Audio.playClick();
        resetCarPosition();
        closeSubModal();
      });
    }
  }

  /* ==================== INPUT BINDINGS ==================== */
  function bindHoldControl(el, keyName, activeClass) {
    if (!el) return;
    const heldPointers = new Set();
    const down = e => {
      e.preventDefault();
      e.stopPropagation();
      Audio.unlock();
      heldPointers.add(e.pointerId);
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      ctrl[keyName] = true;
      el.classList.add(activeClass || 'pressed');
    };
    const up = e => {
      if (e) {
        heldPointers.delete(e.pointerId);
        try { if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId); } catch (_) {}
      } else {
        heldPointers.clear();
      }
      if (heldPointers.size === 0) {
        ctrl[keyName] = false;
        el.classList.remove(activeClass || 'pressed');
      }
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
  }

  function setupInputs() {
    bindHoldControl($('btnDriveGas'), 'gas', 'pedal-pressed');
    bindHoldControl($('btnDriveBrake'), 'brake', 'pedal-pressed');
    bindHoldControl($('btnDriveLeft'), 'left', 'steer-pressed');
    bindHoldControl($('btnDriveRight'), 'right', 'steer-pressed');
    bindHoldControl($('btnDriveDrift'), 'drift', 'orb-pressed');
    bindHoldControl($('btnDriveNitro'), 'nitro', 'orb-pressed');

    const touchLayer = $('driveTouchLayer');
    if (touchLayer) {
      touchLayer.addEventListener('pointerdown', e => {
        if (!active || subModalOpen) return;
        Audio.unlock();
        touchDrag.active = true;
        touchDrag.id = e.pointerId;
        touchDrag.lastX = e.clientX;
        touchDrag.lastY = e.clientY;
      });
      window.addEventListener('pointermove', e => {
        if (!active || !touchDrag.active || e.pointerId !== touchDrag.id) return;
        const dx = e.clientX - touchDrag.lastX;
        const dy = e.clientY - touchDrag.lastY;
        touchDrag.lastX = e.clientX;
        touchDrag.lastY = e.clientY;
        camYawOffset -= dx * 0.0065;
        camPitch = Math.max(0.08, Math.min(0.62, camPitch + dy * 0.0045));
      });
      const endT = e => { if (e.pointerId === touchDrag.id) touchDrag.active = false; };
      window.addEventListener('pointerup', endT);
      window.addEventListener('pointercancel', endT);
    }

    if ($('btnDriveBack')) {
      $('btnDriveBack').addEventListener('click', () => {
        Audio.playClick();
        if (hostApi) hostApi.returnToHub();
      });
    }
    if ($('btnDriveGarage')) {
      $('btnDriveGarage').addEventListener('click', () => {
        Audio.playClick();
        openSubModal('garage');
      });
    }
    if ($('btnDriveCam')) {
      $('btnDriveCam').addEventListener('click', () => {
        Audio.playClick();
        camMode = (camMode + 1) % 3;
        camYawOffset = 0;
        updateHud();
      });
    }
    if ($('btnDriveOpenOnline')) {
      $('btnDriveOpenOnline').addEventListener('click', () => {
        Audio.playClick();
        if (hostApi) hostApi.openOnlineModal();
      });
    }
    if ($('btnDriveHudSettings')) {
      $('btnDriveHudSettings').addEventListener('click', () => {
        Audio.playClick();
        if (window.HudEditor) window.HudEditor.openEditor('drive', 'drive');
      });
    }
    if ($('btnDriveSubClose')) {
      $('btnDriveSubClose').addEventListener('click', () => {
        Audio.playClick();
        closeSubModal();
      });
    }
    if ($('driveSubBackdrop')) {
      $('driveSubBackdrop').addEventListener('click', e => {
        if (e.target === $('driveSubBackdrop')) {
          Audio.playClick();
          closeSubModal();
        }
      });
    }

    window.addEventListener('keydown', e => {
      keys[e.code] = true;
      if (active && !subModalOpen && e.code === 'KeyC') {
        camMode = (camMode + 1) % 3;
        camYawOffset = 0;
        updateHud();
      }
    });
    window.addEventListener('keyup', e => { keys[e.code] = false; });
  }

  /* ==================== PHYSICS & RENDER LOOP ==================== */
  const matWorld = Mat4.create();
  const matTemp = Mat4.create();
  const matWheel = Mat4.create();
  const matWheelChild = Mat4.create();

  function updatePhysics(dt, timeSec) {
    const ds = ensureDriveState();
    const carDef = World.getCarById(ds.carId);
    const mapDef = World.getMapById(ds.mapId);
    const wd = ensureWorldBuilt(ds.mapId);

    if (car.padBoostTimer > 0) car.padBoostTimer = Math.max(0, car.padBoostTimer - dt);

    const gasOn = ctrl.gas || keys['KeyW'] || keys['ArrowUp'];
    const brakeOn = ctrl.brake || keys['KeyS'] || keys['ArrowDown'];
    const leftOn = ctrl.left || keys['KeyA'] || keys['ArrowLeft'];
    const rightOn = ctrl.right || keys['KeyD'] || keys['ArrowRight'];
    const driftOn = ctrl.drift || keys['Space'];
    const nitroWant = ctrl.nitro || keys['ShiftLeft'] || keys['ShiftRight'];

    if (nitroWant && car.nitro > 4 && (gasOn || car.speed > 6)) {
      car.nitroActive = true;
      car.nitro = Math.max(0, car.nitro - dt * 26);
    } else {
      car.nitroActive = false;
      car.nitro = Math.min(100, car.nitro + dt * 9.5);
    }

    const boostActive = car.nitroActive || car.padBoostTimer > 0;
    const maxWorldSpeed = (carDef.maxSpeed / 4.2) * (boostActive ? 1.28 : 1.0);
    const maxRevSpeed = -18;
    const accelForce = carDef.accel * (boostActive ? 1.48 : 1.0);

    let targetSteer = 0;
    if (leftOn) targetSteer += 1;
    if (rightOn) targetSteer -= 1;
    car.steerAngle += (targetSteer - car.steerAngle) * Math.min(1, dt * 11);

    if (gasOn && !brakeOn) {
      car.speed += accelForce * dt;
    } else if (brakeOn) {
      if (car.speed > 1.5) {
        car.speed -= (accelForce * 1.65) * dt;
      } else {
        car.speed -= (accelForce * 0.72) * dt;
      }
    } else {
      car.speed *= Math.max(0, 1 - dt * 1.15);
      if (Math.abs(car.speed) < 0.2) car.speed = 0;
    }

    if (car.speed > maxWorldSpeed) {
      car.speed += (maxWorldSpeed - car.speed) * Math.min(1, dt * 4);
    }
    if (car.speed < maxRevSpeed) car.speed = maxRevSpeed;

    const speedFactor = Math.min(1, Math.abs(car.speed) / 9);
    const revSign = car.speed >= -0.5 ? 1 : -1;
    const isDriftingNow = driftOn && Math.abs(car.speed) > 16 && Math.abs(car.steerAngle) > 0.25 && car.grounded;
    car.drifting = isDriftingNow;
    const turnRate = carDef.handling * (isDriftingNow ? 1.38 : 1.0) * speedFactor * revSign;
    car.yaw += car.steerAngle * turnRate * dt;

    const fwdX = Math.sin(car.yaw);
    const fwdZ = Math.cos(car.yaw);
    const desiredVx = fwdX * car.speed;
    const desiredVz = fwdZ * car.speed;
    const grip = !car.grounded ? 1.5 : (isDriftingNow ? 2.4 : 7.5);
    car.vx += (desiredVx - car.vx) * Math.min(1, dt * grip);
    car.vz += (desiredVz - car.vz) * Math.min(1, dt * grip);

    const prevX = car.x, prevZ = car.z;
    car.x += car.vx * dt;
    car.z += car.vz * dt;
    const stepDist = Math.hypot(car.x - prevX, car.z - prevZ);

    if (!car.grounded || car.vy > 0) {
      car.vy -= 30 * dt;
      car.y += car.vy * dt;
      if (car.y <= 0.15) {
        car.y = 0.15;
        car.vy = 0;
        car.grounded = true;
      }
    }

    // Update AI City & Highway Traffic Vehicles + Gentle Bump Collision
    if (Array.isArray(wd.trafficRoutes)) {
      for (const tr of wd.trafficRoutes) {
        tr.angle += tr.dir * (tr.speed / tr.radius) * dt;
        const tx = Math.cos(tr.angle) * tr.radius;
        const tz = Math.sin(tr.angle) * tr.radius;
        const dx = car.x - tx, dz = car.z - tz;
        const d = Math.hypot(dx, dz);
        if (d < 3.4 && d > 0.01 && car.y < 2.2) {
          const nx = dx / d, nz = dz / d;
          car.x = tx + nx * 3.5;
          car.z = tz + nz * 3.5;
          car.speed *= 0.62;
          spawnSpark((car.x + tx) * 0.5, 0.8, (car.z + tz) * 0.5, '#FACC15', 4, 1.0);
        }
      }
    }

    // Check Ramps (with 10s per-ramp reward cooldown so economy stays balanced)
    for (const rmp of wd.ramps) {
      if (rmp.cooldown > 0) rmp.cooldown = Math.max(0, rmp.cooldown - dt);
    }
    if (car.grounded && Math.abs(car.speed) > 14) {
      for (const rmp of wd.ramps) {
        if (Math.hypot(car.x - rmp.x, car.z - rmp.z) < rmp.radius) {
          car.vy = rmp.boostY;
          car.grounded = false;
          car.y = 0.8;
          Audio.playBoost();
          if (rmp.cooldown <= 0) {
            rmp.cooldown = 10;
            awardCoins(Math.round(40 * carDef.earnMul * mapDef.earnBonus), 'Прыжок с трамплина!');
          }
          break;
        }
      }
    }

    // Check Boost Pads
    for (const pad of wd.boostPads) {
      if (Math.hypot(car.x - pad.x, car.z - pad.z) < pad.radius && car.padBoostTimer <= 0.2) {
        car.padBoostTimer = 2.0;
        car.speed = Math.max(car.speed, maxWorldSpeed * 1.15);
        car.nitro = Math.min(100, car.nitro + 30);
        Audio.playBoost();
        spawnSpark(car.x, car.y + 0.5, car.z, '#22D3EE', 14, 1.3);
      }
    }

    // Collect Coin Rings (Balanced harder economy: 65 base, 22s cooldown)
    for (const ring of wd.coinRings) {
      if (ring.cooldown > 0) {
        ring.cooldown = Math.max(0, ring.cooldown - dt);
        continue;
      }
      if (Math.hypot(car.x - ring.x, car.y + 1.2 - ring.y, car.z - ring.z) < 4.5) {
        ring.cooldown = 22;
        car.nitro = Math.min(100, car.nitro + 30);
        Audio.playRing();
        spawnSpark(ring.x, ring.y, ring.z, '#FACC15', 22, 1.4);
        const ringCash = Math.round(65 * carDef.earnMul * mapDef.earnBonus);
        awardCoins(ringCash, `Кольцо! +${fmt(ringCash)} монет`);
      }
    }

    // Colliders & World Boundary
    for (const c of wd.colliders) {
      const dx = car.x - c.x, dz = car.z - c.z;
      const dist = Math.hypot(dx, dz);
      const minD = c.r + 2.0;
      if (dist < minD && dist > 0.001) {
        const nx = dx / dist, nz = dz / dist;
        car.x = c.x + nx * minD;
        car.z = c.z + nz * minD;
        car.speed *= 0.55;
      }
    }
    const maxR = World.WORLD_RADIUS - 4;
    const rDist = Math.hypot(car.x, car.z);
    if (rDist > maxR) {
      car.x = (car.x / rDist) * maxR;
      car.z = (car.z / rDist) * maxR;
      car.speed *= 0.65;
    }

    car.wheelSpin += car.speed * dt * 2.1;
    const targetRoll = -car.steerAngle * Math.min(1, Math.abs(car.speed) / 45) * 0.09;
    const targetPitch = !car.grounded ? -car.vy * 0.018 : (gasOn ? -0.03 : brakeOn ? 0.04 : 0);
    car.roll += (targetRoll - car.roll) * Math.min(1, dt * 10);
    car.pitch += (targetPitch - car.pitch) * Math.min(1, dt * 10);

    if ((car.nitroActive || car.padBoostTimer > 0) && Math.random() < dt * 44) {
      const exX = car.x - fwdX * 2.4;
      const exZ = car.z - fwdZ * 2.4;
      spawnSpark(exX, car.y + 0.42, exZ, car.nitroActive ? '#06B6D4' : '#FACC15', 2, 0.95);
    }
    if (car.drifting && Math.random() < dt * 36) {
      const rx = car.x - fwdX * 1.45;
      const rz = car.z - fwdZ * 1.45;
      spawnSpark(rx, car.y + 0.25, rz, '#F1F5F9', 2, 0.72);
    }

    // Rebalanced Hard Progression Economy from Driving & Drifting
    const kmh = Math.abs(car.speed) * 4.2;
    if (kmh > ds.bestSpeed) ds.bestSpeed = Math.round(kmh);
    if (stepDist > 0.02) {
      ds.totalKm = (ds.totalKm || 0) + stepDist * 0.004;
      const speedTier = kmh >= 240 ? 1.45 : kmh >= 140 ? 1.2 : 1.0;
      earnFraction += stepDist * 0.16 * carDef.earnMul * mapDef.earnBonus * speedTier;
      if (earnFraction >= 25) {
        const pay = Math.floor(earnFraction);
        earnFraction -= pay;
        awardCoins(pay, null);
      }
    }

    if (car.drifting) {
      car.driftIdleTimer = 0;
      car.driftMult = Math.min(3.0, car.driftMult + dt * 0.32);
      car.driftBank += dt * 14 * carDef.driftBonus * mapDef.earnBonus * car.driftMult;
    } else if (car.driftBank > 0) {
      car.driftIdleTimer += dt;
      if (car.driftIdleTimer > 0.85) {
        if (car.driftBank >= 8) {
          const bonus = Math.round(car.driftBank);
          Audio.playCoin();
          awardCoins(bonus, `Дрифт комбо! +${fmt(bonus)} монет`);
        }
        car.driftBank = 0;
        car.driftMult = 1;
        car.driftIdleTimer = 0;
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt;
      pt.vy -= 3.2 * dt; pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    if (!touchDrag.active && Math.abs(car.speed) > 4) {
      camYawOffset *= Math.max(0, 1 - dt * 1.8);
    }

    hudTickAccum += dt;
    radarTickAccum += dt;
    hudSaveAccum += dt;
    if (hudTickAccum >= 0.08) {
      hudTickAccum = 0;
      updateHud();
    }
    if (radarTickAccum >= 0.12) {
      radarTickAccum = 0;
      drawRadar();
    }
    if (hudSaveAccum >= 2.5) {
      hudSaveAccum = 0;
      hostApi.scheduleSave();
    }
  }

  function renderScene(dt, timeSec) {
    const ds = ensureDriveState();
    const wd = ensureWorldBuilt(ds.mapId);
    const carDef = World.getCarById(ds.carId);
    const rig = getCarRig(ds.carId, ds.paintHex);

    const viewYaw = car.yaw + camYawOffset;
    const fwdX = Math.sin(viewYaw);
    const fwdZ = Math.cos(viewYaw);

    let eye, target;
    if (camMode % 3 === 2) {
      eye = [car.x + fwdX * 1.1, car.y + 1.55, car.z + fwdZ * 1.1];
      target = [car.x + fwdX * 22, car.y + 1.1, car.z + fwdZ * 22];
    } else {
      const dist = (camMode % 3 === 1) ? 14.5 : 10.2;
      const hOff = (camMode % 3 === 1) ? 5.2 : 3.6;
      eye = [
        car.x - fwdX * dist,
        Math.max(1.8, car.y + hOff + Math.sin(camPitch) * 3.5),
        car.z - fwdZ * dist
      ];
      target = [car.x + fwdX * 4.5, car.y + 1.1, car.z + fwdZ * 4.5];
    }

    renderer.beginFrame(eye, target, timeSec);

    // 1. Static City & Plains World
    Mat4.identity(matWorld);
    renderer.drawMesh(wd.staticMesh, matWorld);

    // 2. Spinning Plains Windmills
    if (wd.windmillBladeMesh && Array.isArray(wd.windmills)) {
      for (const wm of wd.windmills) {
        Mat4.fromTRS(matTemp, wm.x, wm.y, wm.z, 0, wm.yaw, timeSec * 1.4 + wm.phase, 1, 1, 1);
        renderer.drawMesh(wd.windmillBladeMesh, matTemp);
      }
    }

    // 3. Animated AI City & Highway Traffic Cars
    if (Array.isArray(wd.trafficMeshes) && Array.isArray(wd.trafficRoutes)) {
      for (const tr of wd.trafficRoutes) {
        const tx = Math.cos(tr.angle) * tr.radius;
        const tz = Math.sin(tr.angle) * tr.radius;
        if (Math.hypot(tx - car.x, tz - car.z) > 220) continue;
        const tYaw = tr.dir > 0 ? Math.atan2(-Math.sin(tr.angle), Math.cos(tr.angle)) : Math.atan2(Math.sin(tr.angle), -Math.cos(tr.angle));
        Mat4.fromTRS(matTemp, tx, 0.14, tz, 0, tYaw, 0, 1, 1, 1);
        renderer.drawMesh(wd.trafficMeshes[tr.meshIdx % wd.trafficMeshes.length], matTemp);
      }
    }

    // 4. Boost pads
    for (const pad of wd.boostPads) {
      Mat4.fromTRS(matTemp, pad.x, 0.06, pad.z, 0, Math.atan2(-pad.z, pad.x), 0, 1, 1, 1);
      renderer.drawMesh(wd.boostMesh, matTemp, 1, '#22D3EE');
    }

    // 5. Collectible Spinning Gold Coin Rings
    for (const ring of wd.coinRings) {
      if (ring.cooldown > 0) continue;
      if (Math.hypot(ring.x - car.x, ring.z - car.z) > 210) continue;
      const bob = Math.sin(timeSec * 3.2 + ring.id) * 0.35;
      Mat4.fromTRS(matTemp, ring.x, ring.y + bob, ring.z, 0, timeSec * 1.8 + ring.id, 0, 1, 1, 1);
      renderer.drawMesh(wd.ringMesh, matTemp);
    }

    // 6. Player 3D Car Body + 4 Independent Steerable & Spinning Wheels
    if (camMode % 3 !== 2) {
      const neonMode = carDef.neonTier || 0;
      const neonCol = carDef.defaultColor;
      Mat4.fromTRS(matTemp, car.x, car.y, car.z, car.pitch, car.yaw, car.roll, 1, 1, 1);
      renderer.drawMesh(rig.body, matTemp, neonMode, neonCol);

      const steerRad = car.steerAngle * 0.45;
      const wList = [
        { mesh: rig.wheelFL, wx: -rig.wheelOffsetX, wz: rig.wheelFrontZ, front: true },
        { mesh: rig.wheelFR, wx: rig.wheelOffsetX, wz: rig.wheelFrontZ, front: true },
        { mesh: rig.wheelRL, wx: -rig.wheelOffsetX, wz: rig.wheelRearZ, front: false },
        { mesh: rig.wheelRR, wx: rig.wheelOffsetX, wz: rig.wheelRearZ, front: false }
      ];
      for (const w of wList) {
        Mat4.fromTRS(matWheelChild, w.wx, rig.wheelY, w.wz, car.wheelSpin, w.front ? steerRad : 0, 0, 1, 1, 1);
        Mat4.multiply(matWheel, matTemp, matWheelChild);
        renderer.drawMesh(w.mesh, matWheel);
      }
    }

    // 7. Remote Online Players' 3D Cars on the Same Track
    const Online = window.SupabaseOnline;
    const remotes = getRemoteDrivePlayers();
    if (Online && Online.stepRemoteInterp) {
      Online.stepRemoteInterp(remoteCarInterp, remotes, dt, {
        minX: -435, maxX: 435, minY: 0.12, maxY: 30, minZ: -435, maxZ: 435,
        maxSpeed: 105, teleportDist: 100, smoothRate: 11, yawRate: 12
      });
    }
    for (const rp of remotes) {
      const ri = remoteCarInterp[rp.player_id];
      if (!ri) continue;
      const remoteCarId = String(rp.pet_id || '').replace('drive_car:', '') || 'street_hatch';
      const remoteCarDef = World.getCarById(remoteCarId);
      const rRig = getCarRig(remoteCarDef.id, rp.hero_outfit || remoteCarDef.defaultColor);
      Mat4.fromTRS(matTemp, ri.x, ri.y, ri.z, 0, ri.yaw, 0, 1, 1, 1);
      renderer.drawMesh(rRig.body, matTemp, remoteCarDef.neonTier || 0, remoteCarDef.defaultColor);
      const rwList = [
        { mesh: rRig.wheelFL, wx: -rRig.wheelOffsetX, wz: rRig.wheelFrontZ },
        { mesh: rRig.wheelFR, wx: rRig.wheelOffsetX, wz: rRig.wheelFrontZ },
        { mesh: rRig.wheelRL, wx: -rRig.wheelOffsetX, wz: rRig.wheelRearZ },
        { mesh: rRig.wheelRR, wx: rRig.wheelOffsetX, wz: rRig.wheelRearZ }
      ];
      for (const rw of rwList) {
        Mat4.fromTRS(matWheelChild, rw.wx, rRig.wheelY, rw.wz, ri.wheelSpin, 0, 0, 1, 1, 1);
        Mat4.multiply(matWheel, matTemp, matWheelChild);
        renderer.drawMesh(rw.mesh, matWheel);
      }
    }

    renderer.drawParticles(particles);
    renderer.endFrame();
  }

  function init(api) {
    hostApi = api;
    renderer = api.getRenderer();
    ensureDriveState();
    setupInputs();
  }

  function start() {
    active = true;
    const scr = $('driveScreen');
    if (scr) scr.classList.remove('hidden');
    const ds = ensureDriveState();
    ensureWorldBuilt(ds.mapId);
    if (Math.hypot(car.x, car.z) < 1) resetCarPosition();
    updateHud();
    drawRadar();
  }

  function stop() {
    active = false;
    const scr = $('driveScreen');
    if (scr) scr.classList.add('hidden');
    closeSubModal();
    ctrl.gas = ctrl.brake = ctrl.left = ctrl.right = ctrl.drift = ctrl.nitro = false;
  }

  function updateAndRender(dt, timeSec) {
    if (!active) return;
    if (!subModalOpen) {
      updatePhysics(dt, timeSec);
    }
    renderScene(dt, timeSec);
  }

  function handleBack() {
    if (subModalOpen) {
      closeSubModal();
      return true;
    }
    return false;
  }

  function unlockAllCars() {
    const ds = ensureDriveState();
    ds.ownedCars = World.CARS.map(c => c.id);
    ds.ownedPaints = World.PAINTS.map(p => p.id);
    ds.carId = 'hyper_dragon';
    ds.paintHex = '#A855F7';
    if (hostApi) hostApi.scheduleSave();
    updateHud();
  }

  function getMapRoomNum(mapId) {
    if (mapId === 'sunny_coast') return 2;
    if (mapId === 'emerald_plains') return 3;
    return 1;
  }

  function getRemoteDrivePlayers() {
    const Online = window.SupabaseOnline;
    if (!Online || !hostApi) return [];
    const myId = hostApi.getState().playerId;
    const myMapNum = getMapRoomNum(ensureDriveState().mapId);
    return Online.getRemotePlayers(myId).filter(p =>
      p.pet_id &&
      String(p.pet_id).startsWith('drive_car:') &&
      (Number(p.ps99_zone) || 1) === myMapNum
    );
  }

  function getOnlineSyncPayload() {
    const ds = ensureDriveState();
    return {
      x: car.x,
      y: car.y,
      z: car.z,
      yaw: car.yaw,
      petId: 'drive_car:' + (ds.carId || 'street_hatch'),
      petNeon: 0,
      heroOutfit: ds.paintHex || '#38BDF8',
      heroHat: 'none',
      ps99Zone: getMapRoomNum(ds.mapId)
    };
  }

  return {
    createDefaultDriveState,
    init,
    start,
    stop,
    updateAndRender,
    handleBack,
    updateHud,
    unlockAllCars,
    getOnlineSyncPayload
  };
})();
