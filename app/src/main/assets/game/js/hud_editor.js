/* Universal Per-Game Interactive HUD Layout Editor (Drag-to-Move & Resize Controls for Adopt 3D, PS99 3D & Gorilla 3D) */
window.HudEditor = (function () {
  const $ = id => document.getElementById(id);

  const GAME_ITEMS = {
    ps99: [
      { id: 'ps99JoystickZone', label: 'Джойстик' },
      { id: 'ps99BottomBar', label: 'Нижняя панель' },
      { id: 'ps99QuickDock', label: 'Правые кнопки' },
      { id: 'ps99TopLeftGroup', label: 'Зона и 50 Яиц' }
    ],
    gorilla: [
      { id: 'gorillaJoystickZone', label: 'Джойстик' },
      { id: 'btnGorillaJump', label: 'Кнопка Прыжок' },
      { id: 'btnGorillaClimb', label: 'Кнопка Лазать' },
      { id: 'btnGorillaBoost', label: 'Кнопка Рывок' },
      { id: 'gorillaTopActions', label: 'Кнопки Карт и Скинов' }
    ],
    drive: [
      { id: 'driveSteerPad', label: 'Руль и Повороты' },
      { id: 'driveClusterGauge', label: 'Спидометр и Нитро' },
      { id: 'drivePedalCluster', label: 'Педали Газ / Тормоз' },
      { id: 'driveActionOrbs', label: 'Дрифт и Нитро' }
    ],
    adopt: [
      { id: 'joystickZone', label: 'Джойстик' },
      { id: 'btnFly', label: 'Кнопка Полёт' },
      { id: 'btnRide', label: 'Кнопка Сесть' },
      { id: 'btnBoost', label: 'Кнопка Рывок' },
      { id: 'adoptVertCol', label: 'Вверх / Вниз' },
      { id: 'petHotbar', label: 'Панель питомцев' },
      { id: 'hudSidebar', label: 'Боковое меню' }
    ],
    mmorpg: [
      { id: 'mmoJoystickZone', label: 'Джойстик' },
      { id: 'mmoSkillPad', label: 'Кнопки боя и маунта' },
      { id: 'mmoBottomBar', label: 'Нижняя панель меню' },
      { id: 'mmoTopLeftGroup', label: 'Уровень, HP и MP' }
    ],
    acestrike: [
      { id: 'btnAsFire', label: 'ОГОНЬ' },
      { id: 'btnAsScope', label: 'Прицел' },
      { id: 'btnAsJump', label: 'Прыжок' },
      { id: 'btnAsCrouch', label: 'Присесть' },
      { id: 'btnAsReload', label: 'Перезарядка' },
      { id: 'btnAsInspect', label: 'Нож / трюк' },
      { id: 'btnAsBombAction', label: 'Действие (планта)' },
      { id: 'btnAsPause', label: 'Пауза' },
      { id: 'btnAsBuyMenu', label: 'Купить (магазин)' },
      { id: 'btnAsSkipRound', label: 'Пропуск раунда' },
      { id: 'btnAsSlot1', label: 'Слот 1' },
      { id: 'btnAsSlot2', label: 'Слот 2' },
      { id: 'btnAsSlot3', label: 'Слот 3' },
      { id: 'btnAsSlot4', label: 'Слот 4' },
      { id: 'btnAsSlot5', label: 'Слот 5 (бомба)' },
      { id: 'asJoystickZone', label: 'Джойстик' },
      { id: 'asVitalsPanel', label: 'HP и броня' },
      { id: 'asAmmoReadout', label: 'Патроны' },
      { id: 'asWeaponSlots', label: 'Слоты оружия целиком' },
      { id: 'asCombatPad', label: 'Панель боя целиком' },
      { id: 'asTopLeft', label: 'Пауза, радар и закуп' },
      { id: 'asScoreboard', label: 'Счёт и таймер' },
      { id: 'asKillFeed', label: 'Лента убийств' },
      { id: 'asCrosshair', label: 'Прицел (центр)' },
      { id: 'asHitmarker', label: 'Метка попадания' },
      { id: 'asBombProgressWrap', label: 'Полоса планты C4' },
      { id: 'asRoundBanner', label: 'Баннер раунда' },
      { id: 'asStreakBanner', label: 'Баннер серии убийств' }
    ]
  };

  let hostApi = null;
  let editingGame = null;
  let selectedId = null;
  let returnToAfterEdit = null;
  let drag = { active: false, pointerId: null, id: null, startX: 0, startY: 0, origX: 0, origY: 0 };

  function getLayouts() {
    if (!hostApi) return { ps99: {}, gorilla: {}, drive: {}, adopt: {}, mmorpg: {}, acestrike: {} };
    const st = hostApi.getState();
    if (!st.hudLayouts || typeof st.hudLayouts !== 'object') {
      st.hudLayouts = { ps99: {}, gorilla: {}, drive: {}, adopt: {}, mmorpg: {}, acestrike: {} };
    }
    ['ps99', 'gorilla', 'drive', 'adopt', 'mmorpg', 'acestrike'].forEach(k => {
      if (!st.hudLayouts[k] || typeof st.hudLayouts[k] !== 'object') st.hudLayouts[k] = {};
    });
    return st.hudLayouts;
  }

  function applyElementTransform(el, cfg) {
    if (!el) return;
    if (!cfg || (Math.abs(cfg.x || 0) < 0.5 && Math.abs(cfg.y || 0) < 0.5 && Math.abs((cfg.scale || 1) - 1) < 0.01)) {
      el.classList.remove('hud-custom-pos');
      el.style.removeProperty('--hud-x');
      el.style.removeProperty('--hud-y');
      el.style.removeProperty('--hud-scale');
      return;
    }
    el.classList.add('hud-custom-pos');
    el.style.setProperty('--hud-x', Math.round(cfg.x || 0) + 'px');
    el.style.setProperty('--hud-y', Math.round(cfg.y || 0) + 'px');
    el.style.setProperty('--hud-scale', String(Number((cfg.scale || 1).toFixed(2))));
  }

  function applyAllLayouts() {
    const layouts = getLayouts();
    Object.keys(GAME_ITEMS).forEach(gameKey => {
      const gameLay = layouts[gameKey] || {};
      GAME_ITEMS[gameKey].forEach(item => {
        applyElementTransform($(item.id), gameLay[item.id]);
      });
    });
  }

  function ensureCfg(gameKey, itemId) {
    const layouts = getLayouts();
    if (!layouts[gameKey][itemId]) layouts[gameKey][itemId] = { x: 0, y: 0, scale: 1 };
    return layouts[gameKey][itemId];
  }

  function selectItem(itemId) {
    if (!editingGame) return;
    selectedId = itemId;
    const items = GAME_ITEMS[editingGame] || [];
    items.forEach(it => {
      const el = $(it.id);
      if (el) el.classList.toggle('hud-edit-selected', it.id === selectedId);
    });
    const meta = items.find(it => it.id === selectedId) || items[0];
    const cfg = ensureCfg(editingGame, meta.id);
    const pct = Math.round((cfg.scale || 1) * 100);
    if ($('hudEditorSelectedName')) $('hudEditorSelectedName').textContent = meta.label;
    if ($('hudEditorScaleSlider')) $('hudEditorScaleSlider').value = String(pct);
    if ($('hudEditorScaleVal')) $('hudEditorScaleVal').textContent = pct + '%';
  }

  function setSelectedScalePct(pct) {
    if (!editingGame || !selectedId) return;
    const clamped = Math.max(60, Math.min(165, Math.round(pct)));
    const cfg = ensureCfg(editingGame, selectedId);
    cfg.scale = clamped / 100;
    applyElementTransform($(selectedId), cfg);
    if ($('hudEditorScaleSlider')) $('hudEditorScaleSlider').value = String(clamped);
    if ($('hudEditorScaleVal')) $('hudEditorScaleVal').textContent = clamped + '%';
    hostApi.scheduleSave();
  }

  function openEditor(gameKey, prevMode) {
    if (!GAME_ITEMS[gameKey] || !hostApi) return;
    returnToAfterEdit = prevMode || null;
    editingGame = gameKey;

    if (hostApi.ensureGameScreenForHudEdit) {
      hostApi.ensureGameScreenForHudEdit(gameKey);
    }

    const app = $('app');
    if (app) app.classList.add('hud-edit-active');
    const bar = $('hudEditorBar');
    if (bar) bar.classList.remove('hidden');

    const titleMap = { ps99: 'Pet Simulator 99', gorilla: 'Горилла 3D', drive: 'Мега Драйв 3D', adopt: 'Драконий Край 3D', mmorpg: 'MMORPG 3D', acestrike: 'AceStrike 3D' };
    if ($('hudEditorGameTitle')) $('hudEditorGameTitle').textContent = 'HUD: ' + (titleMap[gameKey] || gameKey);

    const items = GAME_ITEMS[gameKey];
    items.forEach(it => {
      const el = $(it.id);
      if (el) {
        el.classList.add('hud-editable');
        el.setAttribute('data-hud-label', it.label);
      }
    });
    selectItem(items[0].id);
  }

  function closeEditor(save) {
    if (!editingGame) return;
    const items = GAME_ITEMS[editingGame] || [];
    items.forEach(it => {
      const el = $(it.id);
      if (el) {
        el.classList.remove('hud-editable', 'hud-edit-selected');
        el.removeAttribute('data-hud-label');
      }
    });
    const app = $('app');
    if (app) app.classList.remove('hud-edit-active');
    const bar = $('hudEditorBar');
    if (bar) bar.classList.add('hidden');
    drag.active = false;
    editingGame = null;
    selectedId = null;

    if (save && hostApi) {
      hostApi.scheduleSave();
      hostApi.showToast('Расположение и размер кнопок сохранены!', 'gold');
    }
    if (returnToAfterEdit && hostApi && hostApi.restoreModeAfterHudEdit) {
      hostApi.restoreModeAfterHudEdit(returnToAfterEdit);
    }
    returnToAfterEdit = null;
  }

  function resetCurrentGameLayout() {
    if (!editingGame) return;
    const layouts = getLayouts();
    layouts[editingGame] = {};
    applyAllLayouts();
    if (selectedId) selectItem(selectedId);
    hostApi.scheduleSave();
    hostApi.showToast('Кнопки сброшены по умолчанию', 'violet');
  }

  function init(api) {
    hostApi = api;
    applyAllLayouts();

    const slider = $('hudEditorScaleSlider');
    if (slider) {
      slider.addEventListener('input', e => setSelectedScalePct(parseInt(e.target.value, 10)));
    }
    const btnMinus = $('btnHudScaleMinus');
    if (btnMinus) {
      btnMinus.addEventListener('click', () => {
        if (!editingGame || !selectedId) return;
        const cfg = ensureCfg(editingGame, selectedId);
        setSelectedScalePct((cfg.scale || 1) * 100 - 10);
      });
    }
    const btnPlus = $('btnHudScalePlus');
    if (btnPlus) {
      btnPlus.addEventListener('click', () => {
        if (!editingGame || !selectedId) return;
        const cfg = ensureCfg(editingGame, selectedId);
        setSelectedScalePct((cfg.scale || 1) * 100 + 10);
      });
    }
    const btnReset = $('btnHudEditorReset');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        window.GameAudio.playClick();
        resetCurrentGameLayout();
      });
    }
    const btnDone = $('btnHudEditorDone');
    if (btnDone) {
      btnDone.addEventListener('click', () => {
        window.GameAudio.playClick();
        closeEditor(true);
      });
    }

    // Capture-phase drag interceptor so editable HUD buttons can be dragged freely without firing game clicks!
    document.addEventListener('pointerdown', e => {
      if (!editingGame) return;
      const bar = $('hudEditorBar');
      if (bar && bar.contains(e.target)) return;

      const items = GAME_ITEMS[editingGame] || [];
      let matched = null;
      for (let i = 0; i < items.length; i++) {
        const el = $(items[i].id);
        if (el && (e.target === el || el.contains(e.target))) {
          matched = items[i];
          break;
        }
      }
      if (!matched) return;

      e.preventDefault();
      e.stopPropagation();
      selectItem(matched.id);
      const cfg = ensureCfg(editingGame, matched.id);
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.id = matched.id;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.origX = cfg.x || 0;
      drag.origY = cfg.y || 0;
    }, true);

    window.addEventListener('pointermove', e => {
      if (!editingGame || !drag.active || e.pointerId !== drag.pointerId) return;
      e.preventDefault();
      const cfg = ensureCfg(editingGame, drag.id);
      const maxX = Math.max(220, window.innerWidth * 0.65);
      const maxY = Math.max(160, window.innerHeight * 0.65);
      cfg.x = Math.max(-maxX, Math.min(maxX, drag.origX + (e.clientX - drag.startX)));
      cfg.y = Math.max(-maxY, Math.min(maxY, drag.origY + (e.clientY - drag.startY)));
      applyElementTransform($(drag.id), cfg);
    }, true);

    const endDrag = e => {
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      drag.active = false;
      drag.pointerId = null;
      if (hostApi) hostApi.scheduleSave();
    };
    window.addEventListener('pointerup', endDrag, true);
    window.addEventListener('pointercancel', endDrag, true);
  }

  return {
    GAME_ITEMS,
    init,
    applyAllLayouts,
    openEditor,
    closeEditor,
    isEditing: () => !!editingGame
  };
})();
