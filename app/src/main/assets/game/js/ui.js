/* Dragon Realm Adopt 3D & Pet Simulator 99 — Full UI Controller (Pre-Menu Hub, Style Boutique, 3D Neon Cave, Big Map, Supabase Online, Zero Emojis) */
window.GameUI = (function () {
  const Data = window.GameData;
  const Icons = window.GameIcons;
  const World = window.World3D;
  const Online = window.SupabaseOnline;
  const $ = id => document.getElementById(id);

  let gameApi = null;
  let activeModal = null;
  let selectedPetUid = null;
  let selectedRarity = 'all';
  let selectedEggId = 'nursery';
  let boutiqueTab = 'hero';
  let onlineTab = 'players';
  let hatchingLock = false;
  let lastRevealedUid = null;
  let lastOverheadUid = null;
  let lastOverheadKey = '';
  let adminSelectedTargetId = '';
  let adminPlayerSearch = '';
  let selectedFriendId = '';
  let selectedFriendNick = '';
  let dmPollTimer = null;
  let giftTargetId = '';
  let giftTargetNick = '';
  let giftGameTab = 'mmorpg';

  function fmt(n) {
    return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function escHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function copyTextToClipboard(text, okMsg) {
    const str = String(text || '');
    if (!str) return;
    const done = () => showToast(okMsg || ('Скопировано: ' + str), 'gold');
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(str).then(done).catch(() => {
        fallbackCopy(str, done);
      });
    } else {
      fallbackCopy(str, done);
    }
  }

  function fallbackCopy(str, cb) {
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      cb();
    } catch (e) {
      showToast('ID: ' + str, 'gold');
    }
  }

  function showToast(text, tone) {
    const stack = $('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'game-toast' + (tone ? ' toast-' + tone : '');
    el.textContent = text;
    stack.appendChild(el);
    while (stack.children.length > 4) stack.removeChild(stack.firstChild);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 2900);
  }

  /* ==================== 3D-PROJECTED OVERHEAD PET NAMEPLATE ==================== */
  function updateOverheadTag(screenPos, entry, shouldShow) {
    const tag = $('petOverheadTag');
    if (!tag) return;
    if (!shouldShow || !entry || !screenPos || !screenPos.visible || activeModal) {
      if (!tag.classList.contains('hidden')) tag.classList.add('hidden');
      return;
    }
    const pet = Data.getPetById(entry.petId);
    const stageInfo = Data.getStageInfo(entry);
    const tier = entry.neonTier || 0;
    const xpPct = stageInfo.isFullGrown ? 100 : Math.min(100, Math.round(((entry.xp || 0) / Math.max(1, stageInfo.xpReq)) * 100));
    const key = `${entry.uid}|${entry.stage}|${xpPct}|${tier}|${entry.canRide ? 1 : 0}|${entry.canFly ? 1 : 0}`;

    if (key !== lastOverheadKey || entry.uid !== lastOverheadUid) {
      lastOverheadKey = key;
      lastOverheadUid = entry.uid;
      $('overheadPetName').textContent = (tier === 2 ? 'Мега ' : tier === 1 ? 'Неон ' : '') + pet.name;

      let badges = '';
      if (tier === 2) badges += `<span class="rf-dot">${Icons.get('badgeM')}</span>`;
      else if (tier === 1) badges += `<span class="rf-dot">${Icons.get('badgeN')}</span>`;
      if (entry.canRide) badges += `<span class="rf-dot">${Icons.get('badgeR')}</span>`;
      if (entry.canFly) badges += `<span class="rf-dot">${Icons.get('badgeF')}</span>`;
      $('overheadBadges').innerHTML = badges;

      const stageEl = $('overheadStage');
      stageEl.textContent = stageInfo.name;
      stageEl.classList.toggle('full-grown', stageInfo.isFullGrown);

      const fillEl = $('overheadXpFill');
      fillEl.style.width = xpPct + '%';
      if (tier === 2) {
        fillEl.style.background = 'linear-gradient(90deg, #FF3B8D, #FFE600, #00F5FF, #B93BFF)';
      } else if (tier === 1) {
        fillEl.style.background = pet.neonColor;
      } else if (stageInfo.isFullGrown) {
        fillEl.style.background = 'linear-gradient(90deg, #FBBF24, #FEF08A)';
      } else {
        fillEl.style.background = 'linear-gradient(90deg, #38BDF8, #4ADE80)';
      }

      tag.classList.toggle('is-neon', tier === 1);
      tag.classList.toggle('is-mega', tier === 2);
      if (tier === 1) {
        tag.style.setProperty('--neon-glow', pet.neonColor);
        tag.style.borderColor = pet.neonColor;
      } else if (tier === 0) {
        tag.style.borderColor = stageInfo.isFullGrown ? '#FDE047' : 'rgba(148, 197, 255, 0.55)';
      }
    }

    if (tag.classList.contains('hidden')) tag.classList.remove('hidden');
    tag.style.transform = `translate(${Math.round(screenPos.x)}px, ${Math.round(screenPos.y)}px) translate(-50%, -100%)`;
  }

  /* ==================== SUPABASE ONLINE MODAL (STRICT ZERO-XSS textContent) ==================== */
  function formatModeLabel(gameMode, petId) {
    if (petId && String(petId).startsWith('gorilla_tag:')) return 'Горилла 3D';
    if (petId && String(petId).startsWith('drive_car:')) return 'Мега Драйв 3D';
    if (petId && String(petId).startsWith('minecraft:')) return 'Майнкрафт 3D';
    if (gameMode === 'adopt') return 'Драконий Край 3D';
    if (gameMode === 'ps99') return 'Pet Simulator 99';
    if (gameMode === 'gorilla') return 'Горилла 3D';
    if (gameMode === 'drive') return 'Мега Драйв 3D';
    if (gameMode === 'mmorpg') return 'MMORPG 3D';
    if (gameMode === 'acestrike') return 'AceStrike 3D';
    if (gameMode === 'minecraft') return 'Майнкрафт 3D';
    return 'Игровой Портал';
  }

  let lastOnlineBadgeLabel = '';
  function updateOnlineBadges() {
    if (!Online) return;
    const status = Online.getStatus();
    let label = 'Офлайн';
    if (status.connected) {
      label = `Онлайн: ${Math.max(1, status.onlineCount)}`;
    } else if (status.configured) {
      label = status.error ? `Ошибка (${status.error.replace('http_', '')})` : 'Подключение...';
    }
    if (label === lastOnlineBadgeLabel) return;
    lastOnlineBadgeLabel = label;
    const hubEl = $('hubOnlineLabel');
    const hudEl = $('hudOnlineCount');
    const psEl = $('ps99OnlineCount');
    const gorEl = $('gorillaOnlineCount');
    const drvEl = $('driveOnlineCount');
    const mmoEl = $('mmoOnlineCount');
    if (hubEl) hubEl.textContent = label;
    if (hudEl) hudEl.textContent = label;
    if (psEl) psEl.textContent = label;
    if (gorEl) gorEl.textContent = label;
    if (drvEl) drvEl.textContent = label;
    if (mmoEl) mmoEl.textContent = label;
  }

  function renderOnlineModal() {
    if (!gameApi || !Online) return;
    const st = gameApi.getState();
    const status = Online.getStatus();

    const banner = $('onlineStatusBanner');
    banner.classList.remove('is-online', 'is-offline');
    if (status.connected) {
      banner.classList.add('is-online');
      banner.textContent = `Подключено к Supabase • Игроков онлайн: ${Math.max(1, status.onlineCount)}`;
    } else if (status.configured) {
      banner.classList.add('is-offline');
      if (status.error === 'http_403_secret_key' || status.error === 'http_401_secret_key' || (status.usingBridge && status.keyKind === 'secret')) {
        banner.textContent = 'Используется sb_secret_ ключ! Замени его на Publishable (sb_publishable_...) или выполни обновлённый supabase_schema.sql.';
      } else if (status.error === 'http_401' || status.error === 'http_403') {
        banner.textContent = 'Supabase подключён, но нет прав доступа (401/403) — проверь Publishable Key и выполни supabase_schema.sql в SQL Editor.';
      } else if (status.error === 'http_404') {
        banner.textContent = 'Таблицы Supabase ещё не созданы (404) — выполни supabase_schema.sql в Supabase SQL Editor.';
      } else if (status.error === 'http_400') {
        banner.textContent = 'Несовпадение схемы Supabase (400) — выполни обновлённый supabase_schema.sql в SQL Editor.';
      } else if (status.error === 'network_error') {
        banner.textContent = 'Нет соединения с Supabase — проверь интернет, URL проекта или что проект Supabase не на паузе.';
      } else if (status.error && status.error !== 'offline') {
        banner.textContent = `Ошибка подключения (${status.error}) — проверь URL/Publishable ключ или интернет.`;
      } else {
        banner.textContent = 'Подключение к Supabase...';
      }
    } else if (!status.nativeBridge) {
      banner.classList.add('is-offline');
      banner.textContent = 'В браузере ключи не найдены — вставь Supabase URL и Publishable Key ниже или добавь ?sb_url=...&sb_key=... в ссылку.';
    } else {
      banner.classList.add('is-offline');
      banner.textContent = 'Офлайн режим — вставь Supabase URL и Publishable Key ниже (или добавь SUPABASE_URL и SUPABASE_ANON_KEY в Secrets).';
    }

    const setupBox = $('onlineBrowserSetup');
    if (setupBox) {
      const showSetup = !status.connected;
      setupBox.classList.toggle('hidden', !showSetup);
      if (showSetup && Online.getBrowserConfig) {
        const cfg = Online.getBrowserConfig();
        const urlInp = $('onlineSbUrlInput');
        const keyInp = $('onlineSbKeyInput');
        if (urlInp && !urlInp.value && cfg.url) urlInp.value = cfg.url;
        if (keyInp && !keyInp.value && cfg.key) keyInp.value = cfg.key;
      }
    }

    const nickInput = $('onlineNickInput');
    if (nickInput && document.activeElement !== nickInput) {
      nickInput.value = st.nickname || '';
    }
    const idBadge = $('onlineImmutableIdVal');
    if (idBadge) {
      idBadge.textContent = st.playerId || 'ID_0000000';
    }

    $('tabOnlinePlayers').classList.toggle('active', onlineTab === 'players');
    $('tabOnlineLeaders').classList.toggle('active', onlineTab === 'leaders');
    $('tabOnlineChat').classList.toggle('active', onlineTab === 'chat');
    $('onlinePlayersList').classList.toggle('hidden', onlineTab !== 'players');
    $('onlineLeadersList').classList.toggle('hidden', onlineTab !== 'leaders');
    $('onlineChatPane').classList.toggle('hidden', onlineTab !== 'chat');

    if (onlineTab === 'players') {
      const container = $('onlinePlayersList');
      container.replaceChildren();
      const players = Online.getRemotePlayers(null);
      if (!players || players.length === 0) {
        const emptyRow = document.createElement('div');
        emptyRow.className = 'online-row';
        const main = document.createElement('div');
        main.className = 'online-row-main';
        const nm = document.createElement('div');
        nm.className = 'online-row-name';
        nm.textContent = status.configured ? 'Пока нет других игроков на сервере' : 'Сервер Supabase ещё не подключён';
        const sub = document.createElement('div');
        sub.className = 'online-row-sub';
        sub.textContent = status.configured
          ? 'Как только игроки зайдут в Драконий Край 3D или Pet Simulator 99, они появятся здесь и на острове!'
          : 'После настройки Secrets ты увидишь всех живых игроков прямо в 3D мире!';
        main.appendChild(nm);
        main.appendChild(sub);
        emptyRow.appendChild(main);
        container.appendChild(emptyRow);
      } else {
        players.forEach(p => {
          const row = document.createElement('div');
          row.className = 'online-row';
          const main = document.createElement('div');
          main.className = 'online-row-main';
          const nm = document.createElement('div');
          nm.className = 'online-row-name';
          const isSelf = p.player_id === st.playerId;
          nm.textContent = (p.nickname || 'Игрок') + (isSelf ? ' (Ты)' : '');
          const sub = document.createElement('div');
          sub.className = 'online-row-sub';
          sub.textContent = `${formatModeLabel(p.game_mode, p.pet_id)} • ID: ${p.player_id || ''}`;
          main.appendChild(nm);
          main.appendChild(sub);

          const stat = document.createElement('div');
          stat.className = 'online-row-stat';
          stat.textContent = `Сила PS99: ${fmt(p.ps99_power || 0)} • Монеты: ${fmt(p.coins || 0)}`;
          row.appendChild(main);
          row.appendChild(stat);
          if (!isSelf && Online && Online.sendFriendRequest) {
            const friendsArr = Online.getFriends ? (Online.getFriends() || []) : [];
            const existingRel = friendsArr.find(f =>
              (f.requester_id === st.playerId && f.target_id === p.player_id) ||
              (f.target_id === st.playerId && f.requester_id === p.player_id)
            );
            if (existingRel && existingRel.status === 'accepted') {
              const dmBtn = document.createElement('button');
              dmBtn.type = 'button';
              dmBtn.className = 'btn-game btn-blue';
              dmBtn.textContent = 'ЛС';
              dmBtn.style.minHeight = '32px';
              dmBtn.style.padding = '4px 10px';
              dmBtn.style.fontSize = '11px';
              dmBtn.addEventListener('click', () => {
                window.GameAudio.playClick();
                selectedFriendId = p.player_id;
                selectedFriendNick = p.nickname || 'Игрок';
                openModal('friends');
              });
              row.appendChild(dmBtn);
            } else if (existingRel && existingRel.status === 'pending') {
              const pendBtn = document.createElement('button');
              pendBtn.type = 'button';
              pendBtn.className = 'btn-game btn-purple';
              pendBtn.textContent = existingRel.target_id === st.playerId ? 'Заявка вам' : 'Заявка';
              pendBtn.style.minHeight = '32px';
              pendBtn.style.padding = '4px 10px';
              pendBtn.style.fontSize = '11px';
              pendBtn.addEventListener('click', () => {
                window.GameAudio.playClick();
                openModal('friends');
              });
              row.appendChild(pendBtn);
            } else {
              const addBtn = document.createElement('button');
              addBtn.type = 'button';
              addBtn.className = 'btn-game btn-green';
              addBtn.textContent = 'В друзья';
              addBtn.style.minHeight = '32px';
              addBtn.style.padding = '4px 10px';
              addBtn.style.fontSize = '11px';
              addBtn.addEventListener('click', () => {
                window.GameAudio.playClick();
                const res = Online.sendFriendRequest(st.playerId, st.nickname || 'Игрок', p.player_id);
                if (res && !res.ok) showToast(res.msg, 'violet');
                else showToast('Отправляем заявку в друзья...', 'gold');
              });
              row.appendChild(addBtn);
            }
          }
          container.appendChild(row);
        });
      }
    } else if (onlineTab === 'leaders') {
      const container = $('onlineLeadersList');
      container.replaceChildren();
      const leaders = Online.getLeaderboard();
      if (!leaders || leaders.length === 0) {
        const emptyRow = document.createElement('div');
        emptyRow.className = 'online-row';
        const nm = document.createElement('div');
        nm.className = 'online-row-name';
        nm.textContent = status.configured ? 'Таблица лидеров пуста — стань первым!' : 'Подключи Supabase для таблицы Топ-20';
        emptyRow.appendChild(nm);
        container.appendChild(emptyRow);
      } else {
        leaders.forEach((p, idx) => {
          const row = document.createElement('div');
          row.className = 'online-row';
          const main = document.createElement('div');
          main.className = 'online-row-main';
          const nm = document.createElement('div');
          nm.className = 'online-row-name';
          const isSelf = p.player_id === st.playerId;
          nm.textContent = `#${idx + 1} ${p.nickname || 'Игрок'}${isSelf ? ' (Ты)' : ''}`;
          const sub = document.createElement('div');
          sub.className = 'online-row-sub';
          sub.textContent = `Режим: ${formatModeLabel(p.game_mode)} • Зона PS99: ${p.ps99_zone || 1}`;
          main.appendChild(nm);
          main.appendChild(sub);

          const stat = document.createElement('div');
          stat.className = 'online-row-stat';
          stat.textContent = `Сила: ${fmt(p.ps99_power || 0)} • ${fmt(p.coins || 0)} мон.`;
          row.appendChild(main);
          row.appendChild(stat);
          container.appendChild(row);
        });
      }
    } else if (onlineTab === 'chat') {
      const box = $('onlineChatMessages');
      box.replaceChildren();
      const msgs = Online.getChatMessages();
      if (!msgs || msgs.length === 0) {
        const emptyMsg = document.createElement('div');
        emptyMsg.className = 'chat-msg';
        emptyMsg.textContent = status.configured
          ? 'Чат пуст. Напиши первое сообщение игрокам!'
          : 'Чат станет доступен после подключения Supabase в Secrets.';
        box.appendChild(emptyMsg);
      } else {
        msgs.forEach(m => {
          const line = document.createElement('div');
          line.className = 'chat-msg';
          const author = document.createElement('span');
          author.className = 'chat-msg-author';
          author.textContent = `[${m.nickname || 'Игрок'}]:`;
          line.appendChild(author);
          line.appendChild(document.createTextNode(String(m.message || '')));
          box.appendChild(line);
        });
        box.scrollTop = box.scrollHeight;
      }
    }
  }

  /* ==================== INIT & EVENT BINDING ==================== */
  function init(api) {
    gameApi = api;
    Icons.hydrateDom(document);

    // Pre-Menu Game Hub Buttons (Dragon Realm 3D + Pet Simulator 99 + Supabase Online)
    $('btnLaunchDragonRealm').addEventListener('click', () => {
      window.GameAudio.unlock();
      window.GameAudio.playClick();
      gameApi.openDragonMenu();
    });
    $('btnLaunchPs99').addEventListener('click', () => {
      window.GameAudio.unlock();
      window.GameAudio.playClick();
      gameApi.enterPs99();
    });
    const btnLaunchGorilla = $('btnLaunchGorilla');
    if (btnLaunchGorilla) {
      btnLaunchGorilla.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        gameApi.enterGorilla();
      });
    }
    const btnLaunchDrive = $('btnLaunchDrive');
    if (btnLaunchDrive) {
      btnLaunchDrive.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        gameApi.enterDrive();
      });
    }
    const btnLaunchMmorpg = $('btnLaunchMmorpg');
    if (btnLaunchMmorpg) {
      btnLaunchMmorpg.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        gameApi.enterMmorpg();
      });
    }
    const btnLaunchFishing = $('btnLaunchFishing');
    if (btnLaunchFishing) {
      btnLaunchFishing.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        gameApi.enterFishing();
      });
    }
    const btnLaunchWizard = $('btnLaunchWizard');
    if (btnLaunchWizard) {
      btnLaunchWizard.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        gameApi.enterWizard();
      });
    }
    const btnLaunchRobCity = $('btnLaunchRobCity');
    if (btnLaunchRobCity) {
      btnLaunchRobCity.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        gameApi.enterRobCity();
      });
    }
    const btnWorkshop = $('btnWorkshop');
    if (btnWorkshop) {
      btnWorkshop.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        gameApi.enterWorkshop();
      });
    }
    const btnLaunchAceStrike = $('btnLaunchAceStrike');
    if (btnLaunchAceStrike) {
      btnLaunchAceStrike.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        gameApi.enterAceStrike();
      });
    }
    const btnLaunchMinecraft = $('btnLaunchMinecraft');
    if (btnLaunchMinecraft) {
      btnLaunchMinecraft.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        gameApi.enterMinecraft();
      });
    }
    const btnHubGift = $('btnHubGift');
    if (btnHubGift) {
      btnHubGift.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        openModal('gift');
      });
    }
    const btnHubFriends = $('btnHubFriends');
    if (btnHubFriends) {
      btnHubFriends.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        openModal('friends');
      });
    }
    $('btnHubOnline').addEventListener('click', () => {
      window.GameAudio.unlock();
      window.GameAudio.playClick();
      openModal('online');
    });
    const btnHubSettings = $('btnHubSettings');
    if (btnHubSettings) {
      btnHubSettings.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        openModal('hubSettings');
      });
    }
    const btnActivateSecret = $('btnHubActivateCode');
    if (btnActivateSecret) {
      const submitSecret = () => {
        const inp = $('hubSecretCodeInput');
        if (!inp) return;
        const res = gameApi.verifyAdminCode(inp.value);
        inp.value = '';
        showToast(res.msg, res.ok ? 'gold' : 'violet');
        if (res.ok) {
          openModal('admin');
        } else {
          renderHubSettingsModal();
        }
      };
      btnActivateSecret.addEventListener('click', submitSecret);
      const secInp = $('hubSecretCodeInput');
      if (secInp) {
        secInp.addEventListener('keydown', e => {
          if (e.key === 'Enter') { e.preventDefault(); submitSecret(); }
        });
      }
    }
    const btnOpenAdminDirect = $('btnHubOpenAdmin');
    if (btnOpenAdminDirect) {
      btnOpenAdminDirect.addEventListener('click', () => {
        window.GameAudio.playClick();
        if (gameApi.getState().isAdmin) openModal('admin');
      });
    }
    const hubSfx = $('hubOptSfx');
    if (hubSfx) hubSfx.addEventListener('change', e => gameApi.updateSetting('sfx', e.target.checked));
    const hubMusic = $('hubOptMusic');
    if (hubMusic) hubMusic.addEventListener('change', e => gameApi.updateSetting('music', e.target.checked));
    const hubHq = $('hubOptHighQuality');
    if (hubHq) hubHq.addEventListener('change', e => gameApi.updateSetting('highQuality', e.target.checked));

    [
      ['btnHubEditHudPs99', 'ps99'],
      ['btnHubEditHudGorilla', 'gorilla'],
      ['btnHubEditHudDrive', 'drive'],
      ['btnHubEditHudAdopt', 'adopt'],
      ['btnHubEditHudMmorpg', 'mmorpg'],
      ['btnHubEditHudAceStrike', 'acestrike']
    ].forEach(([btnId, gKey]) => {
      const b = $(btnId);
      if (b) {
        b.addEventListener('click', () => {
          window.GameAudio.playClick();
          const prev = gameApi.getMode();
          closeModal();
          if (window.HudEditor) window.HudEditor.openEditor(gKey, prev);
        });
      }
    });

    const btnCopyOwnId = $('btnCopyOwnId');
    if (btnCopyOwnId) {
      btnCopyOwnId.addEventListener('click', () => {
        window.GameAudio.playClick();
        const pid = gameApi.getState().playerId;
        copyTextToClipboard(pid, 'Твой ID скопирован: ' + pid);
      });
    }

    // Supabase Online Modal Controls
    $('tabOnlinePlayers').addEventListener('click', () => {
      window.GameAudio.playClick();
      onlineTab = 'players';
      if (Online) Online.syncNow();
      renderOnlineModal();
    });
    $('tabOnlineLeaders').addEventListener('click', () => {
      window.GameAudio.playClick();
      onlineTab = 'leaders';
      if (Online) Online.fetchLeaderboard();
      renderOnlineModal();
    });
    $('tabOnlineChat').addEventListener('click', () => {
      window.GameAudio.playClick();
      onlineTab = 'chat';
      if (Online) Online.fetchChat();
      renderOnlineModal();
    });
    $('btnSaveNick').addEventListener('click', async () => {
      window.GameAudio.playClick();
      const btn = $('btnSaveNick');
      const val = $('onlineNickInput').value;
      if (btn) { btn.disabled = true; btn.textContent = 'Проверка...'; }
      try {
        const res = gameApi.setNicknameAsync
          ? await gameApi.setNicknameAsync(val)
          : gameApi.setNickname(val);
        showToast(res.msg, res.ok ? 'gold' : 'violet');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Сохранить ник'; }
      }
      renderOnlineModal();
      refreshAll();
    });
    $('btnCloudBackup').addEventListener('click', () => {
      window.GameAudio.playClick();
      gameApi.pushCloudSave();
    });
    const btnConnSb = $('btnConnectBrowserSb');
    if (btnConnSb) {
      btnConnSb.addEventListener('click', () => {
        window.GameAudio.playClick();
        if (!Online || !Online.setBrowserConfig) return;
        const u = $('onlineSbUrlInput') ? $('onlineSbUrlInput').value : '';
        const k = $('onlineSbKeyInput') ? $('onlineSbKeyInput').value : '';
        const res = Online.setBrowserConfig(u, k);
        showToast(res.msg, res.ok ? 'gold' : 'violet');
        renderOnlineModal();
      });
    }
    const submitChat = () => {
      const inp = $('onlineChatInput');
      const val = inp.value;
      const res = gameApi.sendOnlineChat(val);
      if (res.ok) {
        window.GameAudio.playClick();
        inp.value = '';
      } else {
        showToast(res.msg, 'violet');
      }
    };
    $('btnSendChat').addEventListener('click', submitChat);
    $('onlineChatInput').addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitChat();
      }
    });

    if (Online) {
      Online.on('presence', () => {
        updateOnlineBadges();
        if (activeModal === 'online') renderOnlineModal();
      });
      Online.on('leaderboard', () => {
        if (activeModal === 'online' && onlineTab === 'leaders') renderOnlineModal();
      });
      Online.on('allPlayers', () => {
        if (activeModal === 'admin') renderAdminPlayersList();
      });
      Online.on('grantSent', data => {
        if (gameApi && gameApi.handleGrantSent && gameApi.handleGrantSent(data)) return;
        if (data && data.ok) {
          window.GameAudio.playCoin();
          showToast(`Награда отправлена игроку ${data.targetPlayerId}!`, 'gold');
        } else {
          const err = (data && data.error) || 'error';
          showToast(
            err === 'http_404' || err === 'http_403'
              ? 'Выполни обновлённый supabase_schema.sql (таблица player_grants)!'
              : 'Не удалось отправить награду в Supabase',
            'violet'
          );
        }
      });
      Online.on('chat', () => {
        if (activeModal === 'online' && onlineTab === 'chat') renderOnlineModal();
      });
      Online.on('chatSent', data => {
        if (data && data.ok) {
          Online.fetchChat();
        } else {
          showToast('Не удалось отправить сообщение в Supabase', 'violet');
        }
      });
      Online.on('cloudSave', data => {
        if (data && data.ok) {
          window.GameAudio.playCoin();
          showToast('Прогресс сохранён в облако Supabase!', 'gold');
        } else {
          showToast('Облако недоступно — проверь Secrets и supabase_schema.sql', 'violet');
        }
      });
      Online.on('friends', () => {
        updateFriendsBadge();
        if (activeModal === 'friends') renderFriendsModal();
        if (activeModal === 'gift') renderGiftModal();
      });
      Online.on('friendAction', data => {
        if (data && data.ok) {
          window.GameAudio.playCoin();
          if (data.action === 'sent') {
            showToast(`Заявка отправлена игроку ${data.targetNick || data.targetId || ''}!`, 'gold');
          } else if (data.action === 'accepted') {
            showToast(`Теперь вы друзья с ${data.targetNick || 'игроком'}!`, 'gold');
          } else if (data.action === 'removed') {
            showToast('Заявка отклонена / друг удалён', 'violet');
          }
          if (activeModal === 'friends') renderFriendsModal();
        } else {
          const err = (data && data.error) || '';
          const mapErr = {
            empty_query: 'Введи ID игрока или точный ник!',
            player_not_found: 'Игрок с таким ID или ником не найден в онлайне',
            self_friend: 'Нельзя добавить самого себя в друзья',
            already_friends: 'Этот игрок уже у тебя в друзьях',
            already_sent: 'Заявка этому игроку уже отправлена',
            http_404: 'Выполни обновлённый supabase_schema.sql (таблица player_friends)!',
            http_403: 'Нет доступа к player_friends — выполни обновлённый supabase_schema.sql!'
          };
          showToast(mapErr[err] || 'Ошибка операции с друзьями', 'violet');
        }
      });
      Online.on('dmMessages', data => {
        if (activeModal === 'friends' && data && data.friendId === selectedFriendId) {
          renderFriendDmThread();
        }
      });
      Online.on('dmSent', data => {
        const inp = $('friendDmInput');
        if (data && data.ok) {
          window.GameAudio.playClick();
          if (inp) inp.dataset.lastDraft = '';
          renderFriendDmThread();
        } else {
          if (inp && !inp.value && inp.dataset.lastDraft) {
            inp.value = inp.dataset.lastDraft;
          }
          const err = (data && data.error) || '';
          showToast(
            err === 'http_404' || err === 'http_403'
              ? 'Выполни обновлённый supabase_schema.sql (таблица private_messages)!'
              : err === 'not_configured'
                ? 'Сначала подключи Supabase!'
                : 'Не удалось отправить личное сообщение',
            'violet'
          );
        }
      });
    }

    // Friends & Private DMs Modal Controls
    if ($('btnFriendsOpenOnline')) {
      $('btnFriendsOpenOnline').addEventListener('click', () => {
        window.GameAudio.playClick();
        openModal('online');
      });
    }
    const submitAddFriend = () => {
      if (!Online || !Online.sendFriendRequest) return;
      const inp = $('friendAddInput');
      const st = gameApi.getState();
      const q = inp ? inp.value : '';
      const res = Online.sendFriendRequest(st.playerId, st.nickname || 'Игрок', q);
      if (res && !res.ok) {
        showToast(res.msg, 'violet');
      } else {
        window.GameAudio.playClick();
        if (inp) inp.value = '';
      }
    };
    if ($('btnAddFriendByQuery')) $('btnAddFriendByQuery').addEventListener('click', submitAddFriend);
    if ($('friendAddInput')) {
      $('friendAddInput').addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); submitAddFriend(); }
      });
    }
    const submitDm = () => {
      if (!Online || !Online.sendPrivateMessage) return;
      if (!Online.isConfigured()) {
        showToast('Сначала подключи Supabase в разделе «Онлайн»!', 'violet');
        return;
      }
      if (!selectedFriendId) {
        showToast('Сначала добавь друга и выбери его слева!', 'violet');
        return;
      }
      const inp = $('friendDmInput');
      const rawMsg = inp ? inp.value : '';
      const st = gameApi.getState();
      const res = Online.sendPrivateMessage(st.playerId, st.nickname || 'Игрок', selectedFriendId, rawMsg);
      if (res && !res.ok) {
        showToast(res.msg, 'violet');
      } else if (inp) {
        inp.dataset.lastDraft = rawMsg;
        inp.value = '';
      }
    };
    if ($('btnSendDm')) $('btnSendDm').addEventListener('click', submitDm);
    if ($('friendDmInput')) {
      $('friendDmInput').addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); submitDm(); }
      });
    }

    // Cross-Game Gift Modal Controls
    if ($('btnGiftOpenOnline')) {
      $('btnGiftOpenOnline').addEventListener('click', () => {
        window.GameAudio.playClick();
        openModal('online');
      });
    }
    const giftTargetInp = $('giftTargetIdInput');
    if (giftTargetInp) {
      giftTargetInp.addEventListener('input', e => {
        giftTargetId = String(e.target.value || '').trim();
        giftTargetNick = '';
        if (Online && Online.getFriends && gameApi) {
          const myId = gameApi.getState().playerId;
          const match = (Online.getFriends() || []).find(rel => {
            if (rel.status !== 'accepted') return false;
            const oid = rel.requester_id === myId ? rel.target_id : rel.requester_id;
            return oid === giftTargetId;
          });
          if (match) {
            giftTargetNick = (match.requester_id === myId ? match.target_nick : match.requester_nick) || '';
          }
        }
        updateGiftRecipientHighlight();
      });
    }
    const giftTabsEl = $('giftGameTabs');
    if (giftTabsEl) {
      giftTabsEl.querySelectorAll('[data-gift-game]').forEach(tabBtn => {
        tabBtn.addEventListener('click', () => {
          window.GameAudio.playClick();
          giftGameTab = tabBtn.dataset.giftGame || 'mmorpg';
          renderGiftModal();
        });
      });
    }

    // Dragon Realm Main Menu Buttons (No Neon Button!)
    $('btnBackToHub').addEventListener('click', () => {
      window.GameAudio.playClick();
      gameApi.returnToHub();
    });
    $('btnMenuPlay').addEventListener('click', () => {
      window.GameAudio.unlock();
      window.GameAudio.playClick();
      gameApi.enterWorld();
    });
    $('btnMenuPets').addEventListener('click', () => { window.GameAudio.unlock(); window.GameAudio.playClick(); openModal('pets'); });
    $('btnMenuEggs').addEventListener('click', () => { window.GameAudio.unlock(); window.GameAudio.playClick(); openModal('eggs'); });
    $('btnMenuMap').addEventListener('click', () => { window.GameAudio.unlock(); window.GameAudio.playClick(); openModal('bigmap'); });
    $('btnMenuSettings').addEventListener('click', () => { window.GameAudio.unlock(); window.GameAudio.playClick(); openModal('settings'); });
    $('btnCycleShowcase').addEventListener('click', () => {
      window.GameAudio.unlock();
      window.GameAudio.playClick();
      gameApi.cycleShowcasePet();
    });

    // Style Boutique Tabs
    $('tabBoutiqueHero').addEventListener('click', () => {
      window.GameAudio.playClick();
      boutiqueTab = 'hero';
      renderBoutiqueModal();
    });
    $('tabBoutiquePet').addEventListener('click', () => {
      window.GameAudio.playClick();
      boutiqueTab = 'pet';
      renderBoutiqueModal();
    });

    // Starter Selection Modal
    $('starterCatArt').innerHTML = Data.getPetSvg('starter_cat', 0);
    $('starterDogArt').innerHTML = Data.getPetSvg('starter_dog', 0);
    $('btnPickCat').addEventListener('click', () => {
      window.GameAudio.unlock();
      window.GameAudio.playHatch(false);
      gameApi.chooseStarter('starter_cat');
      closeModal();
    });
    $('btnPickDog').addEventListener('click', () => {
      window.GameAudio.unlock();
      window.GameAudio.playHatch(false);
      gameApi.chooseStarter('starter_dog');
      closeModal();
    });

    // HUD Back to Menu
    $('btnBackToMenu').addEventListener('click', () => {
      window.GameAudio.playClick();
      gameApi.returnToMenu();
    });

    // Generic modal openers
    document.querySelectorAll('[data-open-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.GameAudio.unlock();
        window.GameAudio.playClick();
        openModal(btn.dataset.openModal);
      });
    });
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.GameAudio.playClick();
        closeModal();
      });
    });
    $('modalBackdrop').addEventListener('click', e => {
      if (e.target === $('modalBackdrop') && !hatchingLock && activeModal !== 'starter') {
        window.GameAudio.playClick();
        closeModal();
      }
    });

    // Pets Filter Tabs
    $('petsFilterTabs').querySelectorAll('.filter-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        window.GameAudio.playClick();
        selectedRarity = tab.dataset.rarity;
        $('petsFilterTabs').querySelectorAll('.filter-tab').forEach(t => t.classList.toggle('active', t === tab));
        renderPetsModal();
      });
    });

    // Eggs actions
    $('btnOpenEgg').addEventListener('click', handleHatchClick);
    $('btnBuyLuck').addEventListener('click', () => {
      window.GameAudio.playClick();
      const res = gameApi.buyLuck();
      if (res.ok) {
        window.GameAudio.playCoin();
        showToast('x2 Удача активирована!', 'gold');
        renderEggsModal();
        refreshAll();
      } else {
        showToast(res.msg, 'violet');
      }
    });

    // Hatch / Fusion Reveal actions
    $('btnRevealEquip').addEventListener('click', () => {
      window.GameAudio.playClick();
      if (lastRevealedUid) gameApi.equipPet(lastRevealedUid);
      closeModal();
    });
    $('btnRevealCollect').addEventListener('click', () => {
      window.GameAudio.playClick();
      closeModal();
    });

    // Big Map Canvas Click -> select nearest station
    $('bigMapCanvas').addEventListener('click', (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const nz = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      const wx = nx * 175;
      const wz = nz * 175;
      let best = null, bestD = 36;
      World.STATIONS.forEach(st => {
        const d = Math.hypot(wx - st.x, wz - st.z);
        if (d < bestD) { bestD = d; best = st; }
      });
      if (best) {
        window.GameAudio.playClick();
        gameApi.trackStation(best.id);
        showToast('Маршрут проложен: ' + best.short, 'gold');
        renderBigMap();
      }
    });

    // Action Orbs
    $('btnFly').addEventListener('click', () => { window.GameAudio.playClick(); gameApi.toggleFly(); });
    $('btnRide').addEventListener('click', () => { window.GameAudio.playClick(); gameApi.toggleRide(); });
    $('btnBoost').addEventListener('click', () => { gameApi.triggerBoost(); });

    const bindHold = (el, onStart, onEnd) => {
      const start = e => { e.preventDefault(); onStart(); };
      const end = e => { e.preventDefault(); onEnd(); };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointerleave', end);
      el.addEventListener('pointercancel', end);
    };
    bindHold($('btnUp'), () => gameApi.setVerticalInput(1), () => gameApi.setVerticalInput(0));
    bindHold($('btnDown'), () => gameApi.setVerticalInput(-1), () => gameApi.setVerticalInput(0));

    $('btnPortalEnter').addEventListener('click', () => {
      window.GameAudio.playClick();
      gameApi.enterNearbyStation();
    });

    // Settings Controls
    $('optSfx').addEventListener('change', e => gameApi.updateSetting('sfx', e.target.checked));
    $('optMusic').addEventListener('change', e => gameApi.updateSetting('music', e.target.checked));
    $('optHighQuality').addEventListener('change', e => gameApi.updateSetting('highQuality', e.target.checked));
    $('optCamSens').addEventListener('input', e => gameApi.updateSetting('camSens', parseFloat(e.target.value)));
    $('btnTeleportTown').addEventListener('click', () => {
      window.GameAudio.playClick();
      gameApi.teleportToPlaza();
      closeModal();
      showToast('Возврат в центр острова!', 'violet');
    });
    $('btnGoMainMenu').addEventListener('click', () => {
      window.GameAudio.playClick();
      closeModal();
      gameApi.returnToMenu();
    });
    $('btnGoGameHub').addEventListener('click', () => {
      window.GameAudio.playClick();
      closeModal();
      gameApi.returnToHub();
    });
    const btnEditAdoptHud = $('btnSettingsEditHudAdopt');
    if (btnEditAdoptHud) {
      btnEditAdoptHud.addEventListener('click', () => {
        window.GameAudio.playClick();
        const prev = gameApi.getMode();
        closeModal();
        if (window.HudEditor) window.HudEditor.openEditor('adopt', prev);
      });
    }
    $('btnResetProgress').addEventListener('click', () => {
      window.GameAudio.playClick();
      gameApi.resetProgress();
      closeModal();
    });
  }

  function setMode(mode) {
    const hub = $('gameHubScreen');
    const menu = $('mainMenu');
    const vig = $('menuBackdropVignette');
    const hud = $('gameHud');

    if (mode === 'hub') {
      hub.classList.remove('hidden');
      menu.classList.add('hidden');
      vig.classList.remove('hidden-fade');
      hud.classList.add('hidden');
      $('petOverheadTag').classList.add('hidden');
    } else if (mode === 'ps99' || mode === 'gorilla' || mode === 'drive' || mode === 'mmorpg' || mode === 'acestrike' || mode === 'minecraft' || mode === 'fishing' || mode === 'wizard' || mode === 'workshop' || mode === 'robcity') {
      hub.classList.add('hidden');
      menu.classList.add('hidden');
      vig.classList.add('hidden-fade');
      hud.classList.add('hidden');
      $('petOverheadTag').classList.add('hidden');
    } else if (mode === 'menu') {
      hub.classList.add('hidden');
      menu.classList.remove('hidden', 'menu-exit');
      vig.classList.remove('hidden-fade');
      hud.classList.add('hidden');
      $('petOverheadTag').classList.add('hidden');
    } else {
      hub.classList.add('hidden');
      menu.classList.add('menu-exit');
      vig.classList.add('hidden-fade');
      setTimeout(() => { if (gameApi.getMode() === 'play') menu.classList.add('hidden'); }, 380);
      hud.classList.remove('hidden');
    }
    refreshAll();
  }

  function startDmPoll() {
    stopDmPoll();
    dmPollTimer = setInterval(() => {
      if (activeModal !== 'friends' || !Online || !gameApi) return;
      const st = gameApi.getState();
      if (selectedFriendId) Online.fetchPrivateMessages(st.playerId, selectedFriendId);
    }, 3000);
  }

  function stopDmPoll() {
    if (dmPollTimer) {
      clearInterval(dmPollTimer);
      dmPollTimer = null;
    }
  }

  function updateFriendsBadge() {
    const badge = $('hubFriendsBadge');
    if (!badge || !Online || !gameApi || !Online.getFriends) return;
    const st = gameApi.getState();
    const list = Online.getFriends() || [];
    const incomingCount = list.filter(f => f && f.status === 'pending' && f.target_id === st.playerId).length;
    badge.textContent = String(incomingCount);
    badge.classList.toggle('hidden', incomingCount <= 0);
  }

  function renderFriendDmThread() {
    const titleEl = $('friendDmTitle');
    const box = $('friendDmMessages');
    if (!box || !titleEl || !gameApi) return;
    const st = gameApi.getState();
    const rawFriends = (Online && Online.getFriends ? Online.getFriends() : []) || [];
    const acceptedCount = rawFriends.filter(f => f && f.status === 'accepted').length;
    if (!selectedFriendId) {
      titleEl.textContent = acceptedCount > 0 ? 'Выбери друга для переписки в ЛС' : 'Личные сообщения (ЛС)';
      box.replaceChildren();
      const empty = document.createElement('div');
      empty.className = 'dm-msg-empty';
      if (Online && !Online.isConfigured()) {
        empty.textContent = 'Сначала подключи Supabase в окне «Онлайн», чтобы писать в ЛС.';
      } else if (acceptedCount === 0) {
        empty.textContent = 'Пока нет друзей. Добавь игрока по ID/нику сверху или прими входящую заявку слева!';
      } else {
        empty.textContent = 'Нажми на друга слева, чтобы открыть личные сообщения.';
      }
      box.appendChild(empty);
      return;
    }
    titleEl.textContent = `ЛС: ${selectedFriendNick || selectedFriendId} (${selectedFriendId})`;
    box.replaceChildren();
    const raw = (Online && Online.getDirectMessages) ? (Online.getDirectMessages(selectedFriendId) || []) : [];
    const msgs = [...raw].sort((a, b) => Date.parse(a.created_at || 0) - Date.parse(b.created_at || 0));
    if (msgs.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'dm-msg-empty';
      empty.textContent = 'Сообщений пока нет. Напиши первым!';
      box.appendChild(empty);
      return;
    }
    msgs.forEach(m => {
      const row = document.createElement('div');
      const isMine = m.sender_id === st.playerId;
      row.className = 'dm-msg ' + (isMine ? 'is-mine' : 'is-theirs');
      row.textContent = (isMine ? 'Ты: ' : `${m.sender_nick || selectedFriendNick || 'Друг'}: `) + String(m.message || '');
      box.appendChild(row);
    });
    box.scrollTop = box.scrollHeight;
  }

  function renderFriendsModal() {
    if (!gameApi || !Online) return;
    const st = gameApi.getState();
    const sbNotice = $('friendsSupabaseNotice');
    if (sbNotice) sbNotice.classList.toggle('hidden', Online.isConfigured());

    const raw = (Online.getFriends ? Online.getFriends() : []) || [];
    const incoming = raw.filter(f => f.status === 'pending' && f.target_id === st.playerId);
    const friendsAndPending = raw.filter(f => !(f.status === 'pending' && f.target_id === st.playerId));
    const accepted = friendsAndPending.filter(f => f.status === 'accepted');

    const prevSelected = selectedFriendId;
    if (accepted.length === 0) {
      selectedFriendId = '';
      selectedFriendNick = '';
    } else {
      const curMatch = accepted.find(rel => {
        const oid = rel.requester_id === st.playerId ? rel.target_id : rel.requester_id;
        return oid === selectedFriendId;
      });
      if (!curMatch) {
        const first = accepted[0];
        selectedFriendId = first.requester_id === st.playerId ? first.target_id : first.requester_id;
        selectedFriendNick = (first.requester_id === st.playerId ? first.target_nick : first.requester_nick) || 'Игрок';
      } else {
        selectedFriendNick = (curMatch.requester_id === st.playerId ? curMatch.target_nick : curMatch.requester_nick) || selectedFriendNick;
      }
      if (selectedFriendId && selectedFriendId !== prevSelected) {
        Online.fetchPrivateMessages(st.playerId, selectedFriendId);
      }
    }

    const incSec = $('friendsIncomingSection');
    const incList = $('friendsIncomingList');
    if (incSec && incList) {
      incSec.classList.toggle('hidden', incoming.length === 0);
      incList.replaceChildren();
      incoming.forEach(req => {
        const card = document.createElement('div');
        card.className = 'friend-card';

        const info = document.createElement('div');
        info.className = 'friend-card-info';
        const nm = document.createElement('div');
        nm.className = 'friend-card-name';
        nm.textContent = req.requester_nick || 'Игрок';
        const sub = document.createElement('div');
        sub.className = 'friend-card-sub';
        sub.textContent = `ID: ${req.requester_id}`;
        info.appendChild(nm);
        info.appendChild(sub);

        const acts = document.createElement('div');
        acts.className = 'friend-card-acts';
        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.className = 'btn-game btn-green';
        okBtn.style.minHeight = '30px';
        okBtn.style.padding = '4px 8px';
        okBtn.style.fontSize = '11px';
        okBtn.textContent = 'Принять';
        okBtn.addEventListener('click', () => {
          window.GameAudio.playClick();
          Online.respondFriendRequest(req.id, st.playerId, true);
        });
        const noBtn = document.createElement('button');
        noBtn.type = 'button';
        noBtn.className = 'btn-game btn-locked';
        noBtn.style.minHeight = '30px';
        noBtn.style.padding = '4px 8px';
        noBtn.style.fontSize = '11px';
        noBtn.textContent = 'Откл.';
        noBtn.addEventListener('click', () => {
          window.GameAudio.playClick();
          Online.respondFriendRequest(req.id, st.playerId, false);
        });
        acts.appendChild(okBtn);
        acts.appendChild(noBtn);

        card.appendChild(info);
        card.appendChild(acts);
        incList.appendChild(card);
      });
    }

    const listEl = $('friendsList');
    if (listEl) {
      listEl.replaceChildren();
      if (friendsAndPending.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'admin-player-empty';
        empty.textContent = Online.isConfigured()
          ? 'Список друзей пуст — добавь друга по ID или нику сверху!'
          : 'Подключи Supabase в окне Онлайн, чтобы добавлять друзей и писать в ЛС.';
        listEl.appendChild(empty);
      } else {
        friendsAndPending.forEach(rel => {
          const isReq = rel.requester_id === st.playerId;
          const otherId = isReq ? rel.target_id : rel.requester_id;
          const otherNick = (isReq ? rel.target_nick : rel.requester_nick) || 'Игрок';
          const isAccepted = rel.status === 'accepted';

          const card = document.createElement('div');
          card.className = 'friend-card' + (otherId === selectedFriendId ? ' active' : '');

          const info = document.createElement('div');
          info.className = 'friend-card-info';
          const nm = document.createElement('div');
          nm.className = 'friend-card-name';
          nm.textContent = otherNick;
          const sub = document.createElement('div');
          sub.className = 'friend-card-sub';
          sub.textContent = isAccepted ? `ID: ${otherId} • Друг` : `ID: ${otherId} • Заявка отправлена`;
          info.appendChild(nm);
          info.appendChild(sub);

          const acts = document.createElement('div');
          acts.className = 'friend-card-acts';
          if (isAccepted) {
            const giftBtn = document.createElement('button');
            giftBtn.type = 'button';
            giftBtn.className = 'btn-game btn-gold';
            giftBtn.style.minHeight = '30px';
            giftBtn.style.padding = '4px 8px';
            giftBtn.style.fontSize = '11px';
            giftBtn.textContent = 'Подарок';
            giftBtn.addEventListener('click', e => {
              e.stopPropagation();
              window.GameAudio.playClick();
              giftTargetId = otherId;
              giftTargetNick = otherNick;
              openModal('gift');
            });
            acts.appendChild(giftBtn);

            const chatBtn = document.createElement('button');
            chatBtn.type = 'button';
            chatBtn.className = 'btn-game btn-blue';
            chatBtn.style.minHeight = '30px';
            chatBtn.style.padding = '4px 8px';
            chatBtn.style.fontSize = '11px';
            chatBtn.textContent = 'ЛС';
            chatBtn.addEventListener('click', e => {
              e.stopPropagation();
              window.GameAudio.playClick();
              selectedFriendId = otherId;
              selectedFriendNick = otherNick;
              Online.fetchPrivateMessages(st.playerId, selectedFriendId);
              renderFriendsModal();
            });
            acts.appendChild(chatBtn);
          }
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'btn-game btn-locked';
          delBtn.style.minHeight = '30px';
          delBtn.style.padding = '4px 8px';
          delBtn.style.fontSize = '11px';
          delBtn.textContent = 'X';
          delBtn.title = 'Удалить';
          delBtn.addEventListener('click', e => {
            e.stopPropagation();
            window.GameAudio.playClick();
            if (selectedFriendId === otherId) {
              selectedFriendId = '';
              selectedFriendNick = '';
            }
            Online.respondFriendRequest(rel.id, st.playerId, false);
          });
          acts.appendChild(delBtn);

          card.appendChild(info);
          card.appendChild(acts);
          if (isAccepted) {
            card.addEventListener('click', () => {
              window.GameAudio.playClick();
              selectedFriendId = otherId;
              selectedFriendNick = otherNick;
              Online.fetchPrivateMessages(st.playerId, selectedFriendId);
              renderFriendsModal();
            });
          }
          listEl.appendChild(card);
        });
      }
    }
    renderFriendDmThread();
  }

  function openModal(name) {
    activeModal = name;
    if (name !== 'friends') stopDmPoll();
    $('petOverheadTag').classList.add('hidden');
    $('modalBackdrop').classList.remove('hidden');
    ['modalStarter', 'modalOnline', 'modalFriends', 'modalGift', 'modalHubSettings', 'modalAdminPanel', 'modalBigMap', 'modalNeon', 'modalBoutique', 'modalPets', 'modalEggs', 'modalHatchReveal', 'modalPotions', 'modalShop', 'modalQuests', 'modalSettings'].forEach(id => {
      const el = $(id);
      if (el) el.classList.add('hidden');
    });

    if (name === 'starter') {
      $('modalStarter').classList.remove('hidden');
    } else if (name === 'friends') {
      $('modalFriends').classList.remove('hidden');
      const st = gameApi.getState();
      if (Online) {
        Online.fetchFriends(st.playerId);
        if (selectedFriendId) Online.fetchPrivateMessages(st.playerId, selectedFriendId);
      }
      renderFriendsModal();
      startDmPoll();
    } else if (name === 'gift') {
      $('modalGift').classList.remove('hidden');
      const st = gameApi.getState();
      if (Online && Online.isConfigured()) {
        Online.fetchFriends(st.playerId);
      }
      renderGiftModal();
    } else if (name === 'hubSettings') {
      $('modalHubSettings').classList.remove('hidden');
      renderHubSettingsModal();
    } else if (name === 'admin') {
      if (!gameApi.getState().isAdmin) { closeModal(); return; }
      $('modalAdminPanel').classList.remove('hidden');
      if (Online) Online.fetchAllPlayers();
      renderAdminPanelModal();
    } else if (name === 'online') {
      $('modalOnline').classList.remove('hidden');
      if (Online) {
        Online.syncNow();
        Online.fetchLeaderboard();
        Online.fetchChat();
      }
      renderOnlineModal();
    } else if (name === 'bigmap') {
      $('modalBigMap').classList.remove('hidden');
      renderBigMap();
    } else if (name === 'neon') {
      $('modalNeon').classList.remove('hidden');
      renderNeonModal();
    } else if (name === 'boutique') {
      $('modalBoutique').classList.remove('hidden');
      renderBoutiqueModal();
    } else if (name === 'pets') {
      $('modalPets').classList.remove('hidden');
      const st = gameApi.getState();
      if (!selectedPetUid || !st.ownedPets.some(p => p.uid === selectedPetUid)) {
        selectedPetUid = st.equippedPetUid || (st.ownedPets[0] && st.ownedPets[0].uid) || null;
      }
      renderPetsModal();
    } else if (name === 'eggs') {
      $('modalEggs').classList.remove('hidden');
      renderEggsModal();
    } else if (name === 'reveal') {
      $('modalHatchReveal').classList.remove('hidden');
    } else if (name === 'potions') {
      $('modalPotions').classList.remove('hidden');
      renderPotionsModal();
    } else if (name === 'shop') {
      $('modalShop').classList.remove('hidden');
      renderShopModal();
    } else if (name === 'quests') {
      $('modalQuests').classList.remove('hidden');
      renderQuestsModal();
    } else if (name === 'settings') {
      $('modalSettings').classList.remove('hidden');
      renderSettingsModal();
    }
  }

  function closeModal() {
    if (hatchingLock) return;
    stopDmPoll();
    activeModal = null;
    $('modalBackdrop').classList.add('hidden');
  }

  function getActiveModal() { return activeModal; }

  /* ==================== HUD REFRESH ==================== */
  function refreshAll() {
    if (!gameApi) return;
    const st = gameApi.getState();
    const xpReq = st.level * 100;
    const xpPct = Math.min(100, Math.round((st.xp / xpReq) * 100));
    const activeEntry = gameApi.getActivePetEntry();

    $('hubNickLabel').textContent = `${st.nickname || 'Игрок'} • ${st.playerId || ''}`;
    if ($('hubAisiki')) $('hubAisiki').textContent = fmt(st.aisiki || 0);
    updateOnlineBadges();
    updateFriendsBadge();

    $('menuLevelText').textContent = 'Ур. ' + st.level;
    $('menuPetCountText').textContent = 'Питомцев: ' + st.ownedPets.length;
    $('menuCoins').textContent = fmt(st.coins);
    $('menuGems').textContent = fmt(st.gems);
    if ($('menuAisiki')) $('menuAisiki').textContent = fmt(st.aisiki || 0);

    const showcase = gameApi.getShowcasePet();
    if (showcase) {
      $('menuShowcasePetName').textContent = showcase.name + ' (' + Data.getRarity(showcase.rarity).name + ')';
    }

    $('hudLevel').textContent = 'Ур. ' + st.level;
    $('hudPetStage').textContent = activeEntry ? Data.getStageInfo(activeEntry).name : 'Без питомца';
    $('hudXpFill').style.width = xpPct + '%';
    $('hudXpText').textContent = `${Math.floor(st.xp)} / ${xpReq}`;
    $('hudCoins').textContent = fmt(st.coins);
    $('hudGems').textContent = fmt(st.gems);
    if ($('hudAisiki')) $('hudAisiki').textContent = fmt(st.aisiki || 0);

    // Ride & Fly Lock Badges
    const canRide = !!(activeEntry && activeEntry.canRide);
    const canFly = !!(activeEntry && activeEntry.canFly);
    $('btnRide').classList.toggle('locked-orb', !canRide);
    $('btnFly').classList.toggle('locked-orb', !canFly);
    $('rideLockBadge').classList.toggle('hidden', canRide);
    $('flyLockBadge').classList.toggle('hidden', canFly);

    // Quest Notification Dot
    const hasClaimable = Data.QUEST_TEMPLATES.some(q => !st.claimedQuests.includes(q.id) && (st.stats[q.stat] || 0) >= q.target);
    $('questNotifDot').classList.toggle('hidden', !hasClaimable);

    renderNeedsBar();
    renderHotbar();
    if (activeModal === 'bigmap') renderBigMap();
  }

  function renderNeedsBar() {
    const bar = $('needsBar');
    if (!bar || !gameApi) return;
    const st = gameApi.getState();
    const trackedId = gameApi.getTrackedStationId();
    const pos = gameApi.getPlayerPos();
    if (!st.starterChosen || !st.activeNeeds || st.activeNeeds.length === 0) {
      bar.innerHTML = '';
      return;
    }
    bar.innerHTML = st.activeNeeds.map(nId => {
      const need = Data.NEED_TYPES.find(n => n.id === nId);
      if (!need) return '';
      const station = World.getStationById(need.stationId);
      const dist = Math.round(Math.hypot(pos.x - station.x, pos.z - station.z));
      const isTracked = trackedId === need.stationId;
      return `<button class="need-chip ${isTracked ? 'tracked' : ''}" data-track-station="${need.stationId}" style="border-color:${need.color}">
        <span class="svg-ic ic-sm">${Icons.get(need.icon)}</span>
        <span class="need-chip-txt">
          <strong>${need.title} (+${need.coins})</strong>
          <small>${station.short} • ${dist} м</small>
        </span>
      </button>`;
    }).join('');
    bar.querySelectorAll('[data-track-station]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.GameAudio.playClick();
        gameApi.trackStation(btn.dataset.trackStation);
        const stObj = World.getStationById(btn.dataset.trackStation);
        showToast('Маяк включён: ' + stObj.short + ' (' + stObj.district + ')', 'gold');
        renderNeedsBar();
      });
    });
  }

  function updateCareProgress(activeCare) {
    const banner = $('careProgressBanner');
    if (!banner) return;
    if (!activeCare) {
      banner.classList.add('hidden');
      return;
    }
    banner.classList.remove('hidden');
    $('careProgressIcon').innerHTML = Icons.get(activeCare.need.icon);
    $('careProgressTitle').textContent = `${activeCare.need.title}... (${Math.round(activeCare.pct)}%)`;
    $('careProgressFill').style.width = activeCare.pct + '%';
  }

  function renderHotbar() {
    const st = gameApi.getState();
    const bar = $('petHotbar');
    const items = st.ownedPets.slice(0, 6);
    bar.innerHTML = items.map(entry => {
      const pet = Data.getPetById(entry.petId);
      const rar = Data.getRarity(pet.rarity);
      const active = entry.uid === st.equippedPetUid;
      const tier = entry.neonTier || 0;
      const borderCol = tier === 2 ? '#FF3B8D' : tier === 1 ? pet.neonColor : rar.color;
      return `<button class="hotbar-slot ${active ? 'active' : ''}" data-equip-uid="${entry.uid}" style="border-color:${borderCol}" title="${pet.name}">
        ${Data.getPetSvg(pet, tier)}
        <span class="rf-badges-mini">
          ${tier === 2 ? `<span class="rf-dot">${Icons.get('badgeM')}</span>` : tier === 1 ? `<span class="rf-dot">${Icons.get('badgeN')}</span>` : ''}
          ${entry.canRide ? `<span class="rf-dot">${Icons.get('badgeR')}</span>` : ''}
          ${entry.canFly ? `<span class="rf-dot">${Icons.get('badgeF')}</span>` : ''}
        </span>
      </button>`;
    }).join('');
    bar.querySelectorAll('[data-equip-uid]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.GameAudio.playClick();
        gameApi.equipPet(btn.dataset.equipUid);
      });
    });
  }

  function updateMovementHud(isRiding, isFlying) {
    $('btnRide').classList.toggle('active-state', isRiding);
    $('btnFly').classList.toggle('active-state', isFlying);
    $('btnDown').classList.toggle('hidden', !isFlying);
  }

  function updatePortalPrompt(station) {
    const prompt = $('portalPrompt');
    if (station && !activeModal) {
      prompt.classList.remove('hidden');
      $('portalPromptText').textContent = station.name;
    } else {
      prompt.classList.add('hidden');
    }
  }

  /* ==================== STYLE BOUTIQUE MODAL (HERO + PET 3D ACCESSORIES) ==================== */
  function renderBoutiqueModal() {
    const st = gameApi.getState();
    const hs = st.heroStyle;
    const activeEntry = gameApi.getActivePetEntry();

    $('tabBoutiqueHero').classList.toggle('active', boutiqueTab === 'hero');
    $('tabBoutiquePet').classList.toggle('active', boutiqueTab === 'pet');
    $('boutiqueHeroView').classList.toggle('hidden', boutiqueTab !== 'hero');
    $('boutiquePetView').classList.toggle('hidden', boutiqueTab !== 'pet');

    if (boutiqueTab === 'hero') {
      const renderSwatches = (rowId, items, part, curHex) => {
        const row = $(rowId);
        row.innerHTML = items.map(it => `
          <button class="swatch-btn ${curHex === it.color ? 'active' : ''}"
                  data-hero-part="${part}" data-hero-color="${it.color}"
                  style="background:${it.color}" title="${it.name}" aria-label="${it.name}"></button>
        `).join('');
        row.querySelectorAll('[data-hero-color]').forEach(btn => {
          btn.addEventListener('click', () => {
            window.GameAudio.playClick();
            gameApi.setHeroColor(btn.dataset.heroPart, btn.dataset.heroColor);
            renderBoutiqueModal();
          });
        });
      };

      renderSwatches('swatchSkinRow', Data.HERO_SKIN_TONES, 'skin', hs.skin);
      renderSwatches('swatchHairRow', Data.HERO_HAIR_COLORS, 'hair', hs.hair);
      renderSwatches('swatchOutfitRow', Data.HERO_OUTFIT_COLORS, 'outfit', hs.outfit);

      const hatsEl = $('boutiqueHeroHats');
      hatsEl.innerHTML = Data.HERO_HATS.map(h => {
        const owned = (hs.ownedHats || ['none']).includes(h.id);
        const equipped = hs.hat === h.id;
        return `<div class="acc-card ${equipped ? 'equipped' : ''}">
          <div class="acc-swatch-badge" style="background:${h.color}">
            <span class="svg-ic ic-sm">${Icons.get(h.id === 'wings' ? 'wing' : h.id === 'crown' ? 'crown' : 'style')}</span>
          </div>
          <div class="acc-name">${h.name}</div>
          <div class="acc-desc">${h.desc}</div>
          <button class="btn-game ${equipped ? 'btn-green' : owned ? 'btn-blue' : 'btn-gold'}" style="width:100%" data-hero-hat="${h.id}">
            ${equipped ? 'Надето' : owned ? 'Надеть' : `Купить (${fmt(h.cost)})`}
          </button>
        </div>`;
      }).join('');

      hatsEl.querySelectorAll('[data-hero-hat]').forEach(btn => {
        btn.addEventListener('click', () => {
          const res = gameApi.selectOrBuyHeroHat(btn.dataset.heroHat);
          if (res.ok) {
            window.GameAudio.playCoin();
            showToast(res.msg, 'gold');
            renderBoutiqueModal();
            refreshAll();
          } else {
            showToast(res.msg, 'violet');
          }
        });
      });
    } else {
      const banner = $('boutiquePetBanner');
      if (activeEntry) {
        const pet = Data.getPetById(activeEntry.petId);
        const curAcc = Data.PET_ACCESSORIES.find(a => a.id === (activeEntry.accessory || 'none')) || Data.PET_ACCESSORIES[0];
        banner.innerHTML = `
          <div class="boutique-pet-banner-art">${Data.getPetSvg(pet, activeEntry.neonTier || 0)}</div>
          <div class="boutique-pet-banner-info">
            <strong>Питомец: ${pet.name}</strong>
            <span>Текущее украшение: ${curAcc.name}</span>
          </div>`;
      } else {
        banner.innerHTML = `<div class="boutique-pet-banner-info"><strong>Нет активного питомца</strong><span>Сначала выбери питомца, чтобы примерить украшения!</span></div>`;
      }

      const accEl = $('boutiquePetAccs');
      const ownedAccs = st.ownedPetAccessories || ['none'];
      const curAccId = activeEntry ? (activeEntry.accessory || 'none') : 'none';
      accEl.innerHTML = Data.PET_ACCESSORIES.map(a => {
        const owned = ownedAccs.includes(a.id);
        const equipped = activeEntry && curAccId === a.id;
        return `<div class="acc-card ${equipped ? 'equipped' : ''}">
          <div class="acc-swatch-badge" style="background:${a.color}">
            <span class="svg-ic ic-sm">${Icons.get(a.id === 'crown' ? 'crown' : a.id === 'wings_cape' ? 'wing' : 'star')}</span>
          </div>
          <div class="acc-name">${a.name}</div>
          <div class="acc-desc">${a.desc}</div>
          <button class="btn-game ${equipped ? 'btn-green' : owned ? 'btn-blue' : 'btn-gold'}" style="width:100%" data-pet-acc="${a.id}" ${activeEntry ? '' : 'disabled'}>
            ${equipped ? 'Надето' : owned ? 'Надеть' : `Купить (${fmt(a.cost)})`}
          </button>
        </div>`;
      }).join('');

      accEl.querySelectorAll('[data-pet-acc]').forEach(btn => {
        btn.addEventListener('click', () => {
          const res = gameApi.selectOrBuyPetAccessory(btn.dataset.petAcc);
          if (res.ok) {
            window.GameAudio.playCoin();
            showToast(res.msg, 'gold');
            renderBoutiqueModal();
            refreshAll();
          } else {
            showToast(res.msg, 'violet');
          }
        });
      });
    }
  }

  /* ==================== BIG INTERACTIVE WORLD MAP MODAL ==================== */
  function renderBigMap() {
    const canvas = $('bigMapCanvas');
    const legend = $('bigMapLegend');
    if (!canvas || !legend || !gameApi) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const cx = w * 0.5, cy = h * 0.5;
    const scale = (w * 0.45) / World.WORLD_RADIUS;
    const toX = wx => cx + wx * scale;
    const toY = wz => cy + wz * scale;

    const st = gameApi.getState();
    const pos = gameApi.getPlayerPos();
    const trackedId = gameApi.getTrackedStationId();
    const needStations = new Set((st.activeNeeds || []).map(id => {
      const n = Data.NEED_TYPES.find(t => t.id === id);
      return n ? n.stationId : '';
    }));

    ctx.fillStyle = '#0369A1';
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.arc(cx, cy, World.WORLD_RADIUS * scale + 5, 0, Math.PI * 2);
    ctx.fillStyle = '#22D3EE';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, World.WORLD_RADIUS * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#3BA84D';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(toX(-78), toY(78), 38 * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#FDE68A';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(toX(0), toY(-116), 46 * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#312E81';
    ctx.fill();

    ctx.strokeStyle = '#06B6D4';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const riverPts = [[-150, 30], [-105, 22], [-56, 32], [-18, 44], [24, 36], [62, 18], [108, 12], [156, 20]];
    riverPts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(toX(p[0]), toY(p[1]));
      else ctx.lineTo(toX(p[0]), toY(p[1]));
    });
    ctx.stroke();

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 4;
    World.STATIONS.forEach(station => {
      if (station.id === 'nursery') return;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(toX(station.x), toY(station.z));
      ctx.stroke();
    });

    if (trackedId) {
      const target = World.getStationById(trackedId);
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(toX(pos.x), toY(pos.z));
      ctx.lineTo(toX(target.x), toY(target.z));
      ctx.stroke();
      ctx.restore();
    }

    World.STATIONS.forEach(station => {
      const sx = toX(station.x), sy = toY(station.z);
      const hasNeed = needStations.has(station.id);
      const isTracked = trackedId === station.id;

      if (hasNeed || isTracked) {
        ctx.beginPath();
        ctx.arc(sx, sy, 16, 0, Math.PI * 2);
        ctx.strokeStyle = hasNeed ? '#FDE047' : '#22D3EE';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(sx, sy, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = station.mapColor;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.font = '700 11px Rubik, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#0F172A';
      ctx.fillText(station.short, sx + 1, sy + 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(station.short, sx, sy + 21);
    });

    const px = toX(pos.x), py = toY(pos.z);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-pos.yaw + Math.PI);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const sorted = [...World.STATIONS].sort((a, b) => (needStations.has(b.id) ? 1 : 0) - (needStations.has(a.id) ? 1 : 0));
    legend.innerHTML = sorted.map(station => {
      const dist = Math.round(Math.hypot(pos.x - station.x, pos.z - station.z));
      const hasNeed = needStations.has(station.id);
      const isTracked = trackedId === station.id;
      return `<button class="map-loc-card ${hasNeed ? 'has-need' : ''}" data-map-track="${station.id}">
        <div class="map-loc-info">
          <span class="map-loc-name" style="color:${hasNeed ? '#FDE047' : '#FFFFFF'}">${station.short}${hasNeed ? ' — ЗАДАНИЕ!' : ''}</span>
          <span class="map-loc-dist">${station.district} • ${dist} м</span>
        </div>
        <span class="map-loc-go">${isTracked ? 'Маяк' : 'Путь'}</span>
      </button>`;
    }).join('');

    legend.querySelectorAll('[data-map-track]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.GameAudio.playClick();
        gameApi.trackStation(btn.dataset.mapTrack);
        const stObj = World.getStationById(btn.dataset.mapTrack);
        showToast('Маршрут к: ' + stObj.short, 'gold');
        renderBigMap();
      });
    });
  }

  /* ==================== NEON & MEGA NEON FUSION CAVE MODAL ==================== */
  function renderNeonModal() {
    const list = $('neonFusionList');
    if (!list || !gameApi) return;
    const st = gameApi.getState();

    const groups = {};
    st.ownedPets.forEach(entry => {
      if (!groups[entry.petId]) {
        groups[entry.petId] = { normalTotal: 0, normalFG: 0, neonTotal: 0, neonFG: 0 };
      }
      const tier = entry.neonTier || 0;
      const info = Data.getStageInfo(entry);
      if (tier === 0) {
        groups[entry.petId].normalTotal++;
        if (info.isFullGrown) groups[entry.petId].normalFG++;
      } else if (tier === 1) {
        groups[entry.petId].neonTotal++;
        if (info.isFullGrown) groups[entry.petId].neonFG++;
      }
    });

    const cards = [];
    Object.keys(groups).forEach(petId => {
      const g = groups[petId];
      const pet = Data.getPetById(petId);
      if (g.neonTotal > 0) {
        const ready = g.neonFG >= 4;
        cards.push({
          priority: ready ? 0 : 2,
          html: `<div class="neon-card" style="border-color:#FF3B8D">
            <div class="neon-card-art">${Data.getPetSvg(pet, 2)}</div>
            <div class="neon-card-title">Мега Неон ${pet.name}</div>
            <div class="neon-card-sub">Фулл Гровн Неон: ${g.neonFG} / 4 (всего Неон: ${g.neonTotal})</div>
            <div class="neon-slots-row">
              ${[0, 1, 2, 3].map(i => `<span class="neon-slot-dot ${i < g.neonFG ? 'filled-mega' : ''}"></span>`).join('')}
            </div>
            <button class="btn-game ${ready ? 'btn-purple' : 'btn-locked'}" style="width:100%" data-fuse-pet="${pet.id}" data-fuse-tier="2" ${ready ? '' : 'disabled'}>
              ${ready ? 'Создать Мега Неон!' : 'Вырасти 4 Неона'}
            </button>
          </div>`
        });
      }
      if (g.normalTotal > 0) {
        const ready = g.normalFG >= 4;
        cards.push({
          priority: ready ? 1 : 3,
          html: `<div class="neon-card" style="border-color:${pet.neonColor}">
            <div class="neon-card-art">${Data.getPetSvg(pet, 1)}</div>
            <div class="neon-card-title">Неон ${pet.name}</div>
            <div class="neon-card-sub">Фулл Гровн: ${g.normalFG} / 4 (всего: ${g.normalTotal})</div>
            <div class="neon-slots-row">
              ${[0, 1, 2, 3].map(i => `<span class="neon-slot-dot ${i < g.normalFG ? 'filled' : ''}" style="${i < g.normalFG ? `background:${pet.neonColor};box-shadow:0 0 8px ${pet.neonColor}` : ''}"></span>`).join('')}
            </div>
            <button class="btn-game ${ready ? 'btn-green' : 'btn-locked'}" style="width:100%" data-fuse-pet="${pet.id}" data-fuse-tier="1" ${ready ? '' : 'disabled'}>
              ${ready ? 'Создать Неон!' : 'Вырасти 4 Фулл Гровн'}
            </button>
          </div>`
        });
      }
    });

    cards.sort((a, b) => a.priority - b.priority);

    if (cards.length === 0) {
      list.innerHTML = `<div class="neon-card" style="grid-column:1/-1">
        <div class="neon-card-title">Нет питомцев для слияния</div>
        <div class="neon-card-sub">Выращивай 4 одинаковых питомца до Фулл Гровн, чтобы создать светящийся Неон!</div>
      </div>`;
      return;
    }

    list.innerHTML = cards.map(c => c.html).join('');
    list.querySelectorAll('[data-fuse-pet]').forEach(btn => {
      btn.addEventListener('click', () => {
        const petId = btn.dataset.fusePet;
        const targetTier = parseInt(btn.dataset.fuseTier, 10);
        const res = gameApi.fuseNeon(petId, targetTier);
        if (res.ok) {
          window.GameAudio.playHatch(true);
          showRevealModal(res.entry, targetTier === 2 ? 'МЕГА НЕОН СОЗДАН!' : 'НЕОН СОЗДАН!');
          refreshAll();
        } else {
          showToast(res.msg, 'violet');
        }
      });
    });
  }

  /* ==================== PETS MODAL ==================== */
  function renderPetsModal() {
    const st = gameApi.getState();
    $('petsCounterBadge').textContent = `${st.ownedPets.length} / 150`;
    const grid = $('petsGrid');
    const filtered = st.ownedPets.filter(entry => {
      if (selectedRarity === 'all') return true;
      if (selectedRarity === 'neon') return (entry.neonTier || 0) > 0;
      const p = Data.getPetById(entry.petId);
      if (selectedRarity === 'common') return p.rarity === 'common' || p.rarity === 'uncommon';
      if (selectedRarity === 'mythic') return p.rarity === 'mythic' || p.rarity === 'secret';
      return p.rarity === selectedRarity;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:#94A3B8;padding:24px;font-size:13px;">Нет питомцев в этой категории. Открывай 5 видов яиц в Питомнике!</div>`;
    } else {
      grid.innerHTML = filtered.map(entry => {
        const pet = Data.getPetById(entry.petId);
        const rar = Data.getRarity(pet.rarity);
        const stage = Data.getStageInfo(entry);
        const tier = entry.neonTier || 0;
        const sel = entry.uid === selectedPetUid;
        const eq = entry.uid === st.equippedPetUid;
        const borderCol = tier === 2 ? '#FF3B8D' : tier === 1 ? pet.neonColor : rar.color;
        return `<button class="pet-tile ${sel ? 'selected' : ''}" data-uid="${entry.uid}" style="border-color:${borderCol}">
          ${eq ? '<span class="pet-tile-equipped">Актив</span>' : ''}
          ${Data.getPetSvg(pet, tier)}
          <span class="rf-badges-mini">
            ${tier === 2 ? `<span class="rf-dot">${Icons.get('badgeM')}</span>` : tier === 1 ? `<span class="rf-dot">${Icons.get('badgeN')}</span>` : ''}
            ${entry.canRide ? `<span class="rf-dot">${Icons.get('badgeR')}</span>` : ''}
            ${entry.canFly ? `<span class="rf-dot">${Icons.get('badgeF')}</span>` : ''}
          </span>
          <span class="pet-tile-lvl">${stage.isFullGrown ? 'Фулл Гровн' : stage.name}</span>
        </button>`;
      }).join('');
      grid.querySelectorAll('[data-uid]').forEach(tile => {
        tile.addEventListener('click', () => {
          window.GameAudio.playClick();
          selectedPetUid = tile.dataset.uid;
          renderPetsModal();
        });
      });
    }

    const panel = $('petDetailPanel');
    const current = st.ownedPets.find(p => p.uid === selectedPetUid) || filtered[0];
    if (!current) {
      panel.innerHTML = `<div style="color:#94A3B8;font-size:12px;margin:auto">Выбери первого питомца в Питомнике!</div>`;
      return;
    }
    selectedPetUid = current.uid;
    const pet = Data.getPetById(current.petId);
    const rar = Data.getRarity(pet.rarity);
    const stageInfo = Data.getStageInfo(current);
    const tier = current.neonTier || 0;
    const isEquipped = current.uid === st.equippedPetUid;

    panel.innerHTML = `
      <div class="pet-detail-art">${Data.getPetSvg(pet, tier)}</div>
      <div class="pet-detail-name">${tier === 2 ? 'Мега Неон ' : tier === 1 ? 'Неон ' : ''}${pet.name}</div>
      <span class="rarity-badge" style="background:${rar.bg};border:1px solid ${rar.color}">${rar.name}</span>
      <div class="pet-rf-badges-row">
        <span class="rf-pill ${current.canRide ? 'unlocked-r' : ''}">
          <span class="svg-ic ic-xs">${current.canRide ? Icons.get('badgeR') : Icons.get('lock')}</span>
          ${current.canRide ? 'Райд открыт' : 'Нужно Зелье R'}
        </span>
        <span class="rf-pill ${current.canFly ? 'unlocked-f' : ''}">
          <span class="svg-ic ic-xs">${current.canFly ? Icons.get('badgeF') : Icons.get('lock')}</span>
          ${current.canFly ? 'Флай открыт' : 'Нужно Зелье F'}
        </span>
      </div>
      <div class="pet-stat-pills">
        <div class="pet-stat-pill">Стадия: <b style="color:${stageInfo.isFullGrown ? '#FDE047' : '#7DD3FC'}">${stageInfo.name}</b></div>
        <div class="pet-stat-pill">Неон оттенок: <span style="display:inline-block;width:11px;height:11px;border-radius:3px;vertical-align:middle;background:${pet.neonColor};box-shadow:0 0 6px ${pet.neonColor}"></span></div>
      </div>
      <div class="pet-detail-actions">
        <button id="btnDetailEquip" class="btn-game ${isEquipped ? 'btn-green' : 'btn-blue'}">
          ${isEquipped ? 'Идёт рядом' : 'Взять с собой'}
        </button>
        <div class="pet-rf-row">
          <button id="btnDetailRide" class="btn-game ${current.canRide ? 'btn-blue' : 'btn-locked'}">
            ${current.canRide ? 'Сесть (R)' : 'Зелье R'}
          </button>
          <button id="btnDetailFly" class="btn-game ${current.canFly ? 'btn-purple' : 'btn-locked'}">
            ${current.canFly ? 'Полёт (F)' : 'Зелье F'}
          </button>
        </div>
        ${stageInfo.isFullGrown && tier < 2 ? `<button id="btnDetailNeonWay" class="btn-game btn-gold">Путь в Неон Пещеру</button>` : ''}
      </div>
    `;

    $('btnDetailEquip').addEventListener('click', () => {
      window.GameAudio.playClick();
      gameApi.equipPet(current.uid);
      renderPetsModal();
    });
    $('btnDetailRide').addEventListener('click', () => {
      window.GameAudio.playClick();
      if (current.canRide) {
        gameApi.equipPet(current.uid);
        if (gameApi.getMode() === 'menu') gameApi.enterWorld();
        gameApi.setRide(true);
        closeModal();
      } else {
        gameApi.equipPet(current.uid);
        openModal('potions');
      }
    });
    $('btnDetailFly').addEventListener('click', () => {
      window.GameAudio.playClick();
      if (current.canFly) {
        gameApi.equipPet(current.uid);
        if (gameApi.getMode() === 'menu') gameApi.enterWorld();
        gameApi.setFly(true);
        closeModal();
      } else {
        gameApi.equipPet(current.uid);
        openModal('potions');
      }
    });
    const neonWayBtn = $('btnDetailNeonWay');
    if (neonWayBtn) {
      neonWayBtn.addEventListener('click', () => {
        window.GameAudio.playClick();
        gameApi.trackStation('neoncave');
        closeModal();
        showToast('Маяк включён: иди в 3D Неоновую Пещеру!', 'gold');
      });
    }
  }

  /* ==================== 5-EGG NURSERY MODAL ==================== */
  function renderEggsModal() {
    const st = gameApi.getState();
    const eggsList = Object.values(Data.EGGS);
    const selectorRow = $('eggSelectorRow');
    selectorRow.innerHTML = eggsList.map(eg => `
      <button class="egg-tier-btn ${eg.id === selectedEggId ? 'active' : ''}" data-egg-id="${eg.id}">
        <span>${eg.name}</span>
        <small>${fmt(eg.cost)} монет</small>
      </button>
    `).join('');
    selectorRow.querySelectorAll('[data-egg-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.GameAudio.playClick();
        selectedEggId = btn.dataset.eggId;
        renderEggsModal();
      });
    });

    const egg = Data.EGGS[selectedEggId] || Data.EGGS.nursery;
    $('eggSvgContainer').innerHTML = Data.getEggSvg(egg);
    $('eggPoolTitle').textContent = `${egg.fullName} — уникальные питомцы (${egg.pool.length}):`;
    $('eggCostDisplay').innerHTML = `<span class="svg-ic ic-sm">${Icons.get('coin')}</span> <span>${fmt(egg.cost)} монет</span>`;

    const weights = gameApi.getEggWeights(egg);
    $('eggPreviewStrip').innerHTML = egg.pool.map((petId, idx) => {
      const p = Data.getPetById(petId);
      const r = Data.getRarity(p.rarity);
      return `<div class="egg-preview-item" style="border-color:${r.color}" title="${p.name}">
        ${Data.getPetSvg(p, 0)}
        <span>${weights[idx].toFixed(0)}%</span>
      </div>`;
    }).join('');

    $('dropChancesList').innerHTML = Object.values(Data.RARITIES).map(r => {
      const ch = st.luckActive ? (r.id === 'common' ? 20 : r.id === 'uncommon' ? 20 : Math.round(r.baseChance * 1.5)) : r.baseChance;
      return `<li><span><i class="chance-dot" style="background:${r.color}"></i>${r.name}</span><strong>${ch}%</strong></li>`;
    }).join('');

    $('btnBuyLuck').textContent = st.luckActive ? 'x2 Удача активна!' : 'Активировать (1 800)';
    $('btnBuyLuck').disabled = st.luckActive;
  }

  function handleHatchClick() {
    if (hatchingLock) return;
    const egg = Data.EGGS[selectedEggId] || Data.EGGS.nursery;
    const check = gameApi.canHatchEgg(egg);
    if (!check.ok) {
      showToast(check.msg, 'violet');
      return;
    }
    hatchingLock = true;
    window.GameAudio.playClick();
    $('eggVisualWrap').classList.add('shaking');
    $('btnOpenEgg').disabled = true;
    $('btnOpenEgg').textContent = 'Вылупляется...';

    setTimeout(() => {
      $('eggVisualWrap').classList.remove('shaking');
      $('btnOpenEgg').disabled = false;
      $('btnOpenEgg').textContent = 'Открыть яйцо';
      const entry = gameApi.hatchEgg(egg);
      hatchingLock = false;
      const pet = Data.getPetById(entry.petId);
      const isRare = ['legendary', 'mythic', 'secret'].includes(pet.rarity);
      window.GameAudio.playHatch(isRare);
      showRevealModal(entry, 'Вы получили!');
      refreshAll();
    }, 850);
  }

  function showRevealModal(entry, headingText) {
    lastRevealedUid = entry.uid;
    const pet = Data.getPetById(entry.petId);
    const rar = Data.getRarity(pet.rarity);
    const tier = entry.neonTier || 0;
    $('revealHeading').textContent = headingText || 'Вы получили!';
    $('revealPetArt').innerHTML = Data.getPetSvg(pet, tier);
    $('revealPetName').textContent = (tier === 2 ? 'Мега Неон ' : tier === 1 ? 'Неон ' : '') + pet.name;
    const pill = $('revealRarityPill');
    pill.textContent = tier === 2 ? 'МЕГА НЕОН • ' + rar.name : tier === 1 ? 'НЕОН • ' + rar.name : rar.name;
    pill.style.background = rar.bg;
    pill.style.border = `2px solid ${tier === 1 ? pet.neonColor : rar.color}`;
    $('revealPetBonus').textContent = tier === 2
      ? 'Переливается всеми цветами радуги в 3D мире!'
      : tier === 1
        ? 'Светится уникальным неоновым оттенком! Вырасти 4 таких для Мега Неона.'
        : 'Стадия: Новорождённый • Выполняй задания на большой карте, чтобы вырастить до Фулл Гровн!';
    openModal('reveal');
  }

  /* ==================== EXPENSIVE POTIONS MODAL ==================== */
  function renderPotionsModal() {
    const st = gameApi.getState();
    const activeEntry = gameApi.getActivePetEntry();
    const activePet = activeEntry ? Data.getPetById(activeEntry.petId) : null;
    $('potionsActiveTargetHint').textContent = activePet
      ? `Текущий питомец: ${activePet.name} • Райд: ${activeEntry.canRide ? 'Открыт' : 'Закрыт'} • Полёт: ${activeEntry.canFly ? 'Открыт' : 'Закрыт'}`
      : 'Сначала выбери питомца, чтобы напоить его зельем!';

    $('potionsGrid').innerHTML = Data.POTIONS.map(p => {
      const owned = st.potions[p.id] || 0;
      const alreadyHas = activeEntry && ((p.id === 'ride' && activeEntry.canRide) || (p.id === 'fly' && activeEntry.canFly));
      return `<div class="potion-card">
        <div class="potion-svg">${Data.getPotionSvg(p)}</div>
        <div class="potion-title">${p.name}</div>
        <div class="potion-desc">${p.desc}</div>
        <div class="potion-count">В рюкзаке: ${owned} шт.</div>
        ${owned > 0 && !alreadyHas
          ? `<button class="btn-game btn-green" style="width:100%" data-use-potion="${p.id}">Напоить питомца</button>`
          : alreadyHas
            ? `<button class="btn-game btn-blue" style="width:100%" disabled>Уже открыто</button>`
            : `<button class="btn-game btn-gold" style="width:100%" data-buy-potion="${p.id}">Купить (${fmt(p.costCoins)} монет)</button>`
        }
      </div>`;
    }).join('');

    $('potionsGrid').querySelectorAll('[data-use-potion]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = gameApi.usePotion(btn.dataset.usePotion);
        if (res.ok) {
          window.GameAudio.playPotion();
          showToast(res.msg, 'gold');
          renderPotionsModal();
          refreshAll();
        } else {
          showToast(res.msg, 'violet');
        }
      });
    });
    $('potionsGrid').querySelectorAll('[data-buy-potion]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = gameApi.buyPotion(btn.dataset.buyPotion);
        if (res.ok) {
          window.GameAudio.playCoin();
          showToast('Зелье куплено! Теперь напои питомца.', 'gold');
          renderPotionsModal();
          refreshAll();
        } else {
          showToast(res.msg, 'violet');
        }
      });
    });
  }

  /* ==================== SHOP / QUESTS / SETTINGS ==================== */
  function renderShopModal() {
    $('shopGrid').innerHTML = Data.SHOP_ITEMS.map(item => `
      <div class="shop-card">
        <div class="shop-art">${Icons.get(item.icon)}</div>
        <div class="shop-title">${item.title}</div>
        <div class="shop-desc">${item.desc}</div>
        <button class="btn-game btn-gold" style="width:100%" data-shop-id="${item.id}">${item.priceText}</button>
      </div>
    `).join('');
    $('shopGrid').querySelectorAll('[data-shop-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = gameApi.buyShopItem(btn.dataset.shopId);
        if (res.ok) {
          window.GameAudio.playCoin();
          showToast(res.msg, 'gold');
          refreshAll();
        } else {
          showToast(res.msg, 'violet');
        }
      });
    });
  }

  function renderQuestsModal() {
    const st = gameApi.getState();
    $('questsList').innerHTML = Data.QUEST_TEMPLATES.map(q => {
      const cur = Math.min(q.target, st.stats[q.stat] || 0);
      const pct = Math.round((cur / q.target) * 100);
      const claimed = st.claimedQuests.includes(q.id);
      const ready = cur >= q.target && !claimed;
      return `<div class="quest-row">
        <div class="quest-info">
          <div class="quest-title">${q.title}</div>
          <div class="quest-bar"><div class="quest-bar-fill" style="width:${pct}%"></div></div>
          <div class="quest-meta">${cur} / ${q.target} • Награда: +${fmt(q.rewardCoins)} монет, +${q.rewardGems} кристаллов</div>
        </div>
        <button class="btn-game ${claimed ? 'btn-blue' : ready ? 'btn-green' : 'btn-locked'}"
                data-claim-q="${q.id}" ${ready ? '' : 'disabled'}>
          ${claimed ? 'Получено' : ready ? 'Забрать' : 'В пути'}
        </button>
      </div>`;
    }).join('');
    $('questsList').querySelectorAll('[data-claim-q]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = gameApi.claimQuest(btn.dataset.claimQ);
        if (res.ok) {
          window.GameAudio.playCoin();
          showToast(res.msg, 'gold');
          renderQuestsModal();
          refreshAll();
        }
      });
    });
  }

  function renderSettingsModal() {
    const s = gameApi.getState().settings;
    $('optSfx').checked = s.sfx;
    $('optMusic').checked = s.music;
    $('optHighQuality').checked = s.highQuality;
    $('optCamSens').value = s.camSens;
  }

  function renderHubSettingsModal() {
    const st = gameApi.getState();
    const s = st.settings;
    if ($('hubOptSfx')) $('hubOptSfx').checked = s.sfx;
    if ($('hubOptMusic')) $('hubOptMusic').checked = s.music;
    if ($('hubOptHighQuality')) $('hubOptHighQuality').checked = s.highQuality;
    const openBtn = $('btnHubOpenAdmin');
    if (openBtn) openBtn.classList.toggle('hidden', !st.isAdmin);
  }

  function renderAdminPlayersList() {
    const listEl = $('adminPlayersList');
    const countEl = $('adminPlayersCount');
    if (!listEl || !gameApi) return;
    const st = gameApi.getState();

    const rawRemote = Online && Online.getAllPlayers ? Online.getAllPlayers() : [];
    const byId = new Map();
    if (Array.isArray(rawRemote)) {
      rawRemote.forEach(p => {
        if (p && p.player_id) byId.set(p.player_id, p);
      });
    }
    // Always guarantee self is listed at the top even offline
    byId.set(st.playerId, {
      player_id: st.playerId,
      nickname: st.nickname || 'Игрок',
      game_mode: gameApi.getMode(),
      coins: st.coins || 0,
      ps99_power: window.PetSim99 ? window.PetSim99.getTotalSquadPower() : 1,
      ps99_zone: (st.ps99 && st.ps99.zone) || 1,
      isSelf: true
    });

    const allList = Array.from(byId.values()).sort((a, b) => (b.isSelf ? 1 : 0) - (a.isSelf ? 1 : 0));
    const q = adminPlayerSearch.trim().toLowerCase();
    const filtered = q
      ? allList.filter(p =>
          String(p.player_id || '').toLowerCase().includes(q) ||
          String(p.nickname || '').toLowerCase().includes(q)
        )
      : allList;

    if (countEl) countEl.textContent = String(allList.length);
    const listSig = adminSelectedTargetId + '|' + q + '|' + filtered.map(p => p.player_id + ':' + (p.nickname || '') + ':' + (p.coins || 0)).join(',');
    if (listEl._adminSig === listSig && listEl.children.length > 0) return;
    listEl._adminSig = listSig;
    listEl.replaceChildren();

    if (filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'admin-player-empty';
      empty.textContent = 'Игроки по фильтру не найдены';
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach(p => {
      const row = document.createElement('div');
      row.className = 'admin-player-row' + (p.player_id === adminSelectedTargetId ? ' selected' : '');

      const info = document.createElement('div');
      info.className = 'admin-player-info';

      const nameEl = document.createElement('div');
      nameEl.className = 'admin-player-name';
      nameEl.textContent = (p.nickname || 'Игрок') + (p.player_id === st.playerId ? ' (Ты)' : '');

      const idEl = document.createElement('div');
      idEl.className = 'admin-player-id';
      idEl.textContent = `ID: ${p.player_id} • Монеты: ${fmt(p.coins || 0)}`;

      info.appendChild(nameEl);
      info.appendChild(idEl);

      const acts = document.createElement('div');
      acts.className = 'admin-player-acts';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'ps99-mini-btn';
      copyBtn.textContent = 'Коп.';
      copyBtn.addEventListener('click', () => {
        window.GameAudio.playClick();
        copyTextToClipboard(p.player_id, 'ID скопирован: ' + p.player_id);
      });

      const pickBtn = document.createElement('button');
      pickBtn.type = 'button';
      pickBtn.className = 'btn-game btn-blue';
      pickBtn.textContent = 'Выбрать';
      pickBtn.addEventListener('click', () => {
        window.GameAudio.playClick();
        adminSelectedTargetId = p.player_id;
        const inp = $('adminTargetPlayerId');
        if (inp) inp.value = p.player_id;
        renderAdminPlayersList();
      });

      acts.appendChild(copyBtn);
      acts.appendChild(pickBtn);
      row.appendChild(info);
      row.appendChild(acts);
      listEl.appendChild(row);
    });
  }

  function renderAdminPanelModal() {
    const body = $('adminPanelBody');
    if (!body || !gameApi) return;
    const st = gameApi.getState();
    if (!adminSelectedTargetId) adminSelectedTargetId = st.playerId;
    const psData = window.PS99Data;
    const exPets = psData ? [...psData.MEGA_TITANIC_PETS, ...psData.TITANIC_PETS, ...psData.HUGE_PETS] : [];
    const adoptPets = Data.PETS || [];

    body.innerHTML = `
      <div class="admin-status-bar">
        <span>Режим Администратора • Твой ID: <code>${escHtml(st.playerId)}</code></span>
        <strong>Айсики: ${fmt(st.aisiki || 0)}</strong>
      </div>

      <div class="admin-section">
        <div class="admin-sec-head">
          <h3>Все игроки и их постоянные ID (<span id="adminPlayersCount">1</span>)</h3>
          <button id="btnAdminRefreshPlayers" class="ps99-mini-btn">Обновить</button>
        </div>
        <div class="admin-search-row">
          <input id="adminPlayerSearch" type="text" value="${escHtml(adminPlayerSearch)}" placeholder="Поиск по ID или нику игрока..." aria-label="Поиск игрока" />
        </div>
        <div id="adminPlayersList" class="admin-players-list"></div>
      </div>

      <div class="admin-section admin-grant-section">
        <h3>Выдать игроку по ID что угодно</h3>
        <div class="admin-grant-target-row">
          <input id="adminTargetPlayerId" type="text" value="${escHtml(adminSelectedTargetId)}" placeholder="Введи ID игрока (например ID_1234567)" aria-label="ID получателя" />
          <button id="btnAdminFillSelfId" class="btn-game btn-blue">Мой ID</button>
        </div>
        <div class="admin-grant-builder">
          <select id="adminGrantType" aria-label="Что выдать">
            <option value="aisiki">Айсики (любая сумма)</option>
            <option value="adopt_coins">Монеты — Авто 3D и Драконий Край</option>
            <option value="adopt_gems">Кристаллы — Драконий Край 3D</option>
            <option value="adopt_potions">Зелья Райда, Полёта и Удачи</option>
            <option value="adopt_pet">Питомец — Драконий Край 3D</option>
            <option value="ps99_coins">Монеты — Pet Simulator 99</option>
            <option value="ps99_diamonds">Алмазы — Pet Simulator 99</option>
            <option value="ps99_pet">Питомец PS99 (HUGE / TITANIC / MEGA)</option>
            <option value="ps99_zones">Открыть все 50 локаций PS99</option>
            <option value="ps99_passes">Все 8 Геймпасов + 6 Ховербордов PS99</option>
            <option value="ps99_rebirth">Перерождение + макс. улучшения PS99</option>
            <option value="gorilla_all">Все скины, шапки и +500 бананов (Горилла 3D)</option>
            <option value="drive_all">Все спорткары и краски (Мега Драйв 3D)</option>
          </select>
          <input id="adminGrantAmount" type="number" min="1" value="10000" placeholder="Количество..." aria-label="Количество" />
        </div>
        <div id="adminAdoptPetOpts" class="admin-pet-spawner hidden">
          <select id="adminAdoptPetSelect" aria-label="Питомец Драконьего Края">
            ${adoptPets.map(p => `<option value="${escHtml(p.id)}">${escHtml(p.name)} (${escHtml(Data.getRarity(p.rarity).name)})</option>`).join('')}
          </select>
          <select id="adminAdoptNeonSelect" aria-label="Неон">
            <option value="0">Обычный (R+F)</option>
            <option value="1">Неон (R+F)</option>
            <option value="2" selected>Мега Неон (R+F)</option>
          </select>
        </div>
        <div id="adminPs99PetOpts" class="admin-pet-spawner hidden">
          <select id="adminGrantPsPetSelect" aria-label="Выбор питомца PS99">
            ${exPets.map(p => `<option value="${escHtml(p.id)}">${p.isMegaTitanic ? '[MEGA TITANIC] ' : p.isTitanic ? '[TITANIC] ' : '[HUGE] '}${escHtml(p.name)}</option>`).join('')}
          </select>
          <select id="adminGrantPsVarSelect" aria-label="Вариант питомца PS99">
            <option value="0">Обычный</option>
            <option value="1">Золотой (x3)</option>
            <option value="2">Радужный (x8)</option>
            <option value="3" selected>Тёмная Материя (x20)</option>
          </select>
        </div>
        <button id="btnAdminSendGrant" class="btn-game btn-gold" style="width:100%">Выдать игроку по ID</button>
      </div>

      <div class="admin-section">
        <h3>Быстрая выдача себе</h3>
        <div class="admin-btn-row">
          <button class="btn-game btn-gold" data-adm="aisiki" data-val="10000">+10 000 Айсиков</button>
          <button class="btn-game btn-purple" data-adm="aisiki" data-val="100000">+100 000 Айсиков</button>
          <button class="btn-game btn-gold" data-adm="adopt_coins">+250K Монет и +5K Кристаллов</button>
          <button class="btn-game btn-blue" data-adm="adopt_potions">+10 Зелий R/F/Удачи</button>
          <button class="btn-game btn-green" data-adm="ps99_wealth">+1Qa Монет и +1M Алмазов PS99</button>
          <button class="btn-game btn-blue" data-adm="ps99_zones">Открыть все 50 локаций PS99</button>
          <button class="btn-game btn-purple" data-adm="ps99_passes">Все Геймпасы + Ховерборды</button>
          <button class="btn-game btn-green" data-adm="gorilla_all">Всё в Горилла 3D</button>
          <button class="btn-game btn-gold" data-adm="drive_all">Все Машины в Мега Драйв 3D</button>
        </div>
      </div>`;

    renderAdminPlayersList();

    const searchInp = $('adminPlayerSearch');
    if (searchInp) {
      searchInp.addEventListener('input', e => {
        adminPlayerSearch = e.target.value;
        renderAdminPlayersList();
      });
    }
    const refreshBtn = $('btnAdminRefreshPlayers');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        window.GameAudio.playClick();
        if (Online) Online.fetchAllPlayers();
        showToast('Обновляем список игроков...', 'violet');
      });
    }
    const targetInp = $('adminTargetPlayerId');
    if (targetInp) {
      targetInp.addEventListener('input', e => {
        adminSelectedTargetId = e.target.value.trim();
      });
    }
    const fillSelfBtn = $('btnAdminFillSelfId');
    if (fillSelfBtn) {
      fillSelfBtn.addEventListener('click', () => {
        window.GameAudio.playClick();
        adminSelectedTargetId = st.playerId;
        if (targetInp) targetInp.value = st.playerId;
        renderAdminPlayersList();
      });
    }

    const grantTypeSel = $('adminGrantType');
    const grantAmtInp = $('adminGrantAmount');
    const adoptPetRow = $('adminAdoptPetOpts');
    const ps99PetRow = $('adminPs99PetOpts');

    const syncGrantFields = () => {
      if (!grantTypeSel) return;
      const t = grantTypeSel.value;
      const needsAmount = ['aisiki', 'adopt_coins', 'adopt_gems', 'adopt_potions', 'ps99_coins', 'ps99_diamonds'].includes(t);
      if (grantAmtInp) {
        grantAmtInp.classList.toggle('hidden', !needsAmount);
        if (t === 'adopt_potions') grantAmtInp.value = '10';
        else if (t === 'ps99_coins') grantAmtInp.value = '1000000000';
        else if (t === 'adopt_coins') grantAmtInp.value = '100000';
        else if (t === 'aisiki') grantAmtInp.value = '10000';
      }
      if (adoptPetRow) adoptPetRow.classList.toggle('hidden', t !== 'adopt_pet');
      if (ps99PetRow) ps99PetRow.classList.toggle('hidden', t !== 'ps99_pet');
    };
    if (grantTypeSel) {
      grantTypeSel.addEventListener('change', syncGrantFields);
      syncGrantFields();
    }

    const sendGrantBtn = $('btnAdminSendGrant');
    if (sendGrantBtn) {
      sendGrantBtn.addEventListener('click', () => {
        window.GameAudio.playHatch(true);
        const targetId = targetInp ? targetInp.value.trim() : st.playerId;
        const gType = grantTypeSel ? grantTypeSel.value : 'aisiki';
        const amt = Math.max(1, Number(grantAmtInp ? grantAmtInp.value : 10000) || 10000);
        const payload = { amount: amt };
        if (gType === 'adopt_pet') {
          payload.petId = $('adminAdoptPetSelect') ? $('adminAdoptPetSelect').value : 'astral_crown_dragon';
          payload.neonTier = parseInt($('adminAdoptNeonSelect') ? $('adminAdoptNeonSelect').value : '2', 10);
          payload.canRide = true;
          payload.canFly = true;
        } else if (gType === 'ps99_pet') {
          payload.petId = $('adminGrantPsPetSelect') ? $('adminGrantPsPetSelect').value : 'mega_cosmic_dragon';
          payload.variant = parseInt($('adminGrantPsVarSelect') ? $('adminGrantPsVarSelect').value : '3', 10);
        }
        const res = gameApi.sendGrantToPlayer(targetId, gType, payload);
        showToast(res.msg, res.ok ? 'gold' : 'violet');
        if (targetId === st.playerId && $('adminPanelBody')) {
          const barStrong = body.querySelector('.admin-status-bar strong');
          if (barStrong) barStrong.textContent = 'Айсики: ' + fmt(gameApi.getState().aisiki || 0);
        }
      });
    }

    body.querySelectorAll('[data-adm]').forEach(btn => {
      btn.addEventListener('click', () => {
        window.GameAudio.playCoin();
        const res = gameApi.runAdminCommand(btn.dataset.adm, btn.dataset.val);
        showToast(res.msg, res.ok ? 'gold' : 'violet');
        const barStrongQ = body.querySelector('.admin-status-bar strong');
        if (barStrongQ) barStrongQ.textContent = 'Айсики: ' + fmt(gameApi.getState().aisiki || 0);
      });
    });
  }

  /* ==================== COMPACT TOP-RIGHT MINIMAP ==================== */
  function drawMinimap(px, pz, yaw, stations, activeNeeds, trackedStationId, remotePlayers) {
    const c = $('minimapCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width, h = c.height;
    const cx = w / 2, cy = h / 2;
    const scale = (w * 0.44) / World.WORLD_RADIUS;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0369A1';
    ctx.fillRect(0, 0, w, h);

    ctx.beginPath();
    ctx.arc(cx, cy, World.WORLD_RADIUS * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#3BA84D';
    ctx.fill();

    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 150 * scale, cy + 30 * scale);
    ctx.lineTo(cx - 18 * scale, cy + 44 * scale);
    ctx.lineTo(cx + 156 * scale, cy + 20 * scale);
    ctx.stroke();

    const needStations = new Set((activeNeeds || []).map(id => {
      const n = Data.NEED_TYPES.find(t => t.id === id);
      return n ? n.stationId : '';
    }));

    stations.forEach(st => {
      const sx = cx + st.x * scale, sy = cy + st.z * scale;
      const isNeed = needStations.has(st.id);
      const isTracked = trackedStationId === st.id;
      ctx.fillStyle = isNeed ? '#FDE047' : st.mapColor;
      ctx.beginPath();
      ctx.arc(sx, sy, isNeed || isTracked ? 4.4 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    });

    if (Array.isArray(remotePlayers)) {
      ctx.fillStyle = '#38BDF8';
      remotePlayers.forEach(rp => {
        if (rp.game_mode !== 'adopt') return;
        const rx = cx + (Number(rp.x) || 0) * scale;
        const ry = cy + (Number(rp.z) || 0) * scale;
        ctx.beginPath();
        ctx.arc(rx, ry, 3.0, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    const mx = cx + px * scale;
    const my = cy + pz * scale;
    ctx.save();
    ctx.translate(mx, my);
    ctx.rotate(-yaw + Math.PI);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(4, 4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function updateGiftRecipientHighlight() {
    const pill = $('giftSelectedPill');
    const chips = $('giftFriendsChips');
    if (pill) {
      if (giftTargetId) {
        pill.classList.remove('hidden');
        pill.textContent = giftTargetNick
          ? `Получатель: ${giftTargetNick} (${giftTargetId})`
          : `Получатель по ID: ${giftTargetId}`;
      } else {
        pill.classList.add('hidden');
        pill.textContent = '';
      }
    }
    if (chips) {
      chips.querySelectorAll('.gift-friend-chip').forEach(ch => {
        ch.classList.toggle('active', ch.dataset.friendId === giftTargetId);
      });
    }
  }

  function execSendGift(spec) {
    if (!gameApi || !gameApi.sendPlayerGift) return;
    const inp = $('giftTargetIdInput');
    const targetId = inp ? inp.value.trim() : giftTargetId;
    giftTargetId = targetId;
    const res = gameApi.sendPlayerGift(targetId, spec);
    if (res && res.ok) {
      window.GameAudio.playClick();
      showToast(res.msg, 'gold');
    } else {
      showToast((res && res.msg) || 'Не удалось отправить подарок!', 'violet');
    }
    renderGiftModal();
  }

  function makeGiftCurrencyCard({ title, iconName, balance, presets, defaultAmt, onSend, disabled }) {
    const card = document.createElement('div');
    card.className = 'gift-currency-card';

    const top = document.createElement('div');
    top.className = 'gift-card-top';
    const lbl = document.createElement('div');
    lbl.className = 'gift-card-label';
    const ic = document.createElement('span');
    ic.className = 'svg-ic ic-xs';
    ic.innerHTML = Icons.get(iconName);
    const tSpan = document.createElement('span');
    tSpan.textContent = title;
    lbl.appendChild(ic);
    lbl.appendChild(tSpan);

    const balEl = document.createElement('span');
    balEl.className = 'gift-card-bal';
    balEl.textContent = 'Есть: ' + fmt(balance);
    top.appendChild(lbl);
    top.appendChild(balEl);
    card.appendChild(top);

    const inp = document.createElement('input');
    inp.type = 'number';
    inp.min = '1';
    inp.max = String(Math.max(1, Math.floor(balance)));
    inp.value = String(Math.min(Math.max(1, defaultAmt || 100), Math.max(1, Math.floor(balance))));
    inp.setAttribute('aria-label', title);

    if (Array.isArray(presets) && presets.length > 0) {
      const pRow = document.createElement('div');
      pRow.className = 'gift-presets-row';
      presets.forEach(p => {
        const pb = document.createElement('button');
        pb.type = 'button';
        pb.className = 'gift-preset-btn';
        pb.textContent = p.label;
        pb.addEventListener('click', () => {
          window.GameAudio.playClick();
          const v = typeof p.fn === 'function' ? p.fn(balance) : p.val;
          inp.value = String(Math.max(1, Math.floor(v || 1)));
        });
        pRow.appendChild(pb);
      });
      card.appendChild(pRow);
    }

    const row = document.createElement('div');
    row.className = 'gift-send-row';
    const sendBtn = document.createElement('button');
    sendBtn.type = 'button';
    sendBtn.className = 'btn-game gift-item-btn ' + (balance < 1 || disabled ? 'btn-locked' : 'btn-gold');
    sendBtn.disabled = balance < 1 || !!disabled;
    sendBtn.textContent = disabled ? 'Отправка...' : 'Подарить';
    sendBtn.addEventListener('click', () => {
      onSend(Math.floor(Number(inp.value) || 0));
    });
    row.appendChild(inp);
    row.appendChild(sendBtn);
    card.appendChild(row);

    return card;
  }

  function makeGiftItemCard({ title, sub, thumbHtml, borderCol, btnText, disabled, onSend }) {
    const card = document.createElement('div');
    card.className = 'gift-item-card';
    if (borderCol) card.style.borderColor = borderCol;

    const left = document.createElement('div');
    left.className = 'gift-item-left';
    const thumb = document.createElement('div');
    thumb.className = 'gift-item-thumb';
    if (borderCol) thumb.style.borderColor = borderCol;
    thumb.innerHTML = thumbHtml || Icons.get('gift');

    const info = document.createElement('div');
    info.className = 'gift-item-info';
    const nm = document.createElement('div');
    nm.className = 'gift-item-name';
    nm.textContent = title;
    const sb = document.createElement('div');
    sb.className = 'gift-item-sub';
    sb.textContent = sub;
    info.appendChild(nm);
    info.appendChild(sb);
    left.appendChild(thumb);
    left.appendChild(info);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-game gift-item-btn ' + (disabled ? 'btn-locked' : 'btn-gold');
    btn.disabled = !!disabled;
    btn.textContent = btnText || 'Подарить';
    if (!disabled) {
      btn.addEventListener('click', onSend);
    }

    card.appendChild(left);
    card.appendChild(btn);
    return card;
  }

  function renderGiftModal() {
    if (!gameApi) return;
    const st = gameApi.getState();
    const isBusy = gameApi.isGiftSending ? gameApi.isGiftSending() : false;
    const sbNotice = $('giftSupabaseNotice');
    if (sbNotice) sbNotice.classList.toggle('hidden', !!(Online && Online.isConfigured()));

    const ownIdEl = $('giftOwnIdVal');
    if (ownIdEl) ownIdEl.textContent = st.playerId || 'ID_0000000';

    const inp = $('giftTargetIdInput');
    if (inp && document.activeElement !== inp && inp.value !== giftTargetId) {
      inp.value = giftTargetId;
    }

    const chipsWrap = $('giftFriendsChips');
    if (chipsWrap) {
      chipsWrap.replaceChildren();
      const rawFriends = (Online && Online.getFriends ? Online.getFriends() : []) || [];
      const accepted = rawFriends.filter(f => f.status === 'accepted');
      if (accepted.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'gift-friends-empty';
        empty.textContent = (Online && Online.isConfigured())
          ? 'Список друзей пуст — введи ID игрока сверху или добавь друзей в разделе «Друзья».'
          : 'Подключи Supabase, чтобы видеть список друзей.';
        chipsWrap.appendChild(empty);
      } else {
        accepted.forEach(rel => {
          const isReq = rel.requester_id === st.playerId;
          const oid = isReq ? rel.target_id : rel.requester_id;
          const onick = (isReq ? rel.target_nick : rel.requester_nick) || 'Игрок';
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'gift-friend-chip' + (giftTargetId === oid ? ' active' : '');
          chip.dataset.friendId = oid;

          const nameSpan = document.createElement('span');
          nameSpan.textContent = onick;
          const idSmall = document.createElement('small');
          idSmall.textContent = oid;
          chip.appendChild(nameSpan);
          chip.appendChild(idSmall);

          chip.addEventListener('click', () => {
            window.GameAudio.playClick();
            giftTargetId = oid;
            giftTargetNick = onick;
            if ($('giftTargetIdInput')) $('giftTargetIdInput').value = oid;
            updateGiftRecipientHighlight();
          });
          chipsWrap.appendChild(chip);
        });
      }
    }
    updateGiftRecipientHighlight();

    const tabsEl = $('giftGameTabs');
    if (tabsEl) {
      tabsEl.querySelectorAll('[data-gift-game]').forEach(tb => {
        tb.classList.toggle('active', tb.dataset.giftGame === giftGameTab);
      });
    }

    const body = $('giftCatalogBody');
    if (!body) return;
    body.replaceChildren();

    const addSection = (titleText) => {
      const sec = document.createElement('div');
      sec.className = 'gift-section';
      const hd = document.createElement('div');
      hd.className = 'gift-sec-title';
      hd.textContent = titleText;
      sec.appendChild(hd);
      body.appendChild(sec);
      return sec;
    };

    if (giftGameTab === 'mmorpg') {
      const MMORPGData = window.MMORPGData;
      const mm = gameApi.ensureMmorpgBagSynced ? gameApi.ensureMmorpgBagSynced() : st.mmorpg;
      if (!mm || !MMORPGData) {
        const empty = document.createElement('div');
        empty.className = 'admin-player-empty';
        empty.textContent = 'Данные Albion MMORPG не найдены.';
        body.appendChild(empty);
        return;
      }

      const secCur = addSection('Серебро и зелья (Albion MMORPG)');
      const cGrid = document.createElement('div');
      cGrid.className = 'gift-currency-grid';
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Серебро',
        iconName: 'coin',
        balance: mm.gold || 0,
        defaultAmt: 500,
        disabled: isBusy,
        presets: [
          { label: '500', val: 500 },
          { label: '2.5K', val: 2500 },
          { label: '10K', val: 10000 },
          { label: '50%', fn: b => Math.floor(b * 0.5) }
        ],
        onSend: amt => execSendGift({ type: 'mmo_gold', amount: amt })
      }));
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Зелья здоровья (HP)',
        iconName: 'hpPotion',
        balance: mm.potions || 0,
        defaultAmt: 1,
        disabled: isBusy,
        presets: [{ label: '1', val: 1 }, { label: '3', val: 3 }, { label: '5', val: 5 }],
        onSend: amt => execSendGift({ type: 'mmo_potions', kind: 'hp', amount: amt })
      }));
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Зелья маны (MP)',
        iconName: 'mpPotion',
        balance: mm.manaPotions || 0,
        defaultAmt: 1,
        disabled: isBusy,
        presets: [{ label: '1', val: 1 }, { label: '3', val: 3 }, { label: '5', val: 5 }],
        onSend: amt => execSendGift({ type: 'mmo_potions', kind: 'mp', amount: amt })
      }));
      secCur.appendChild(cGrid);

      const bag = Array.isArray(mm.bag) ? mm.bag : [];
      const secGear = addSection(`Снаряжение и оружие в рюкзаке (${bag.length})`);
      const gGrid = document.createElement('div');
      gGrid.className = 'gift-items-grid';
      const weaponCount = bag.filter(e => {
        const it = MMORPGData.getItemById(e.itemId);
        return it && it.slot === 'weapon';
      }).length;
      const armorCount = bag.filter(e => {
        const it = MMORPGData.getItemById(e.itemId);
        return it && it.slot === 'armor';
      }).length;
      const eqSet = new Set(Object.values(mm.equippedSlots || {}).filter(Boolean));
      const slotIcons = { weapon: 'sword', helmet: 'helmet', armor: 'armor', boots: 'boots', shield: 'shield', ring: 'ring', amulet: 'amulet', relic: 'relic' };

      bag.forEach(entry => {
        const item = MMORPGData.getItemById(entry.itemId);
        if (!item) return;
        const tDef = MMORPGData.getTierDef(item.tier);
        const eDef = MMORPGData.getEnchantDef(entry.enchant || 0);
        const ip = MMORPGData.getItemPower(item, entry.enchant || 0);
        const isLastWep = item.slot === 'weapon' && weaponCount <= 1;
        const isLastArm = item.slot === 'armor' && armorCount <= 1;
        const blocked = isBusy || bag.length <= 1 || isLastWep || isLastArm;
        const eqTag = eqSet.has(entry.uid) ? ' • Надето' : '';
        gGrid.appendChild(makeGiftItemCard({
          title: item.name + (entry.enchant > 0 ? ' ' + eDef.tag : ''),
          sub: `${tDef.code} • ${ip} IP${eqTag}`,
          thumbHtml: Icons.get(slotIcons[item.slot] || 'sword'),
          borderCol: (entry.enchant > 0 ? eDef.color : tDef.color),
          btnText: isLastWep || isLastArm ? 'База' : isBusy ? '...' : 'Подарить',
          disabled: blocked,
          onSend: () => execSendGift({ type: 'mmo_item', uid: entry.uid })
        }));
      });
      secGear.appendChild(gGrid);

      const foodEntries = Object.entries(mm.foodBag || {}).filter(([, q]) => q > 0);
      const secFood = addSection('Еда в рюкзаке');
      if (foodEntries.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'gift-friends-empty';
        empty.textContent = 'Нет еды в рюкзаке Albion MMORPG.';
        secFood.appendChild(empty);
      } else {
        const fGrid = document.createElement('div');
        fGrid.className = 'gift-items-grid';
        foodEntries.forEach(([fid, qty]) => {
          const fDef = MMORPGData.getFoodDef(fid);
          if (!fDef) return;
          fGrid.appendChild(makeGiftItemCard({
            title: `${fDef.name} (x${qty})`,
            sub: `T${fDef.tier} • +${fDef.hpFlat} HP`,
            thumbHtml: Icons.get('food'),
            borderCol: fDef.color,
            btnText: isBusy ? '...' : 'Подарить 1',
            disabled: isBusy || qty < 1,
            onSend: () => execSendGift({ type: 'mmo_food', foodId: fid, amount: 1 })
          }));
        });
        secFood.appendChild(fGrid);
      }

      const giftMounts = (mm.ownedMounts || []).filter(mid => mid !== 'm_horse');
      const secMounts = addSection('Маунты Albion MMORPG');
      if (giftMounts.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'gift-friends-empty';
        empty.textContent = 'Только стартовый скакун (его нельзя подарить). Купи маунтов в Стойле!';
        secMounts.appendChild(empty);
      } else {
        const mGrid = document.createElement('div');
        mGrid.className = 'gift-items-grid';
        giftMounts.forEach(mid => {
          const mDef = MMORPGData.MOUNTS_15.find(m => m.id === mid);
          if (!mDef) return;
          mGrid.appendChild(makeGiftItemCard({
            title: mDef.name,
            sub: `T${mDef.tier} • Скорость x${mDef.speedMul.toFixed(2)}`,
            thumbHtml: Icons.get('saddle'),
            borderCol: mDef.accent,
            btnText: isBusy ? '...' : 'Подарить',
            disabled: isBusy,
            onSend: () => execSendGift({ type: 'mmo_mount', mountId: mid })
          }));
        });
        secMounts.appendChild(mGrid);
      }
    } else if (giftGameTab === 'adopt') {
      const secCur = addSection('Валюта и зелья (Драконий Край 3D)');
      const cGrid = document.createElement('div');
      cGrid.className = 'gift-currency-grid';
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Монеты',
        iconName: 'coin',
        balance: st.coins || 0,
        defaultAmt: 500,
        disabled: isBusy,
        presets: [
          { label: '500', val: 500 },
          { label: '5K', val: 5000 },
          { label: '25K', val: 25000 },
          { label: '50%', fn: b => Math.floor(b * 0.5) }
        ],
        onSend: amt => execSendGift({ type: 'adopt_coins', amount: amt })
      }));
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Кристаллы',
        iconName: 'gem',
        balance: st.gems || 0,
        defaultAmt: 100,
        disabled: isBusy,
        presets: [
          { label: '50', val: 50 },
          { label: '250', val: 250 },
          { label: '1K', val: 1000 },
          { label: '50%', fn: b => Math.floor(b * 0.5) }
        ],
        onSend: amt => execSendGift({ type: 'adopt_gems', amount: amt })
      }));
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Зелья Райда (R)',
        iconName: 'saddle',
        balance: (st.potions && st.potions.ride) || 0,
        defaultAmt: 1,
        disabled: isBusy,
        presets: [{ label: '1', val: 1 }, { label: '3', val: 3 }],
        onSend: amt => execSendGift({ type: 'adopt_potion', potionType: 'ride', amount: amt })
      }));
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Зелья Полёта (F)',
        iconName: 'wing',
        balance: (st.potions && st.potions.fly) || 0,
        defaultAmt: 1,
        disabled: isBusy,
        presets: [{ label: '1', val: 1 }, { label: '3', val: 3 }],
        onSend: amt => execSendGift({ type: 'adopt_potion', potionType: 'fly', amount: amt })
      }));
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Зелья Удачи',
        iconName: 'clover',
        balance: (st.potions && st.potions.luck) || 0,
        defaultAmt: 1,
        disabled: isBusy,
        presets: [{ label: '1', val: 1 }, { label: '3', val: 3 }],
        onSend: amt => execSendGift({ type: 'adopt_potion', potionType: 'luck', amount: amt })
      }));
      secCur.appendChild(cGrid);

      const pets = Array.isArray(st.ownedPets) ? st.ownedPets : [];
      const secPets = addSection(`Питомцы Драконьего Края (${pets.length})`);
      const pGrid = document.createElement('div');
      pGrid.className = 'gift-items-grid';
      const canGiftPet = pets.length > 1;
      pets.forEach(entry => {
        const def = Data.getPetById(entry.petId);
        const rar = Data.getRarity(def.rarity);
        const stage = Data.getStageInfo(entry);
        const tags = [];
        if (entry.neonTier === 2) tags.push('M');
        else if (entry.neonTier === 1) tags.push('N');
        if (entry.canRide) tags.push('R');
        if (entry.canFly) tags.push('F');
        pGrid.appendChild(makeGiftItemCard({
          title: (entry.neonTier === 2 ? 'Мега ' : entry.neonTier === 1 ? 'Неон ' : '') + def.name,
          sub: `${rar.name} • ${stage.name}${tags.length ? ' • ' + tags.join('/') : ''}`,
          thumbHtml: Data.getPetSvg(def, entry.neonTier),
          borderCol: rar.color,
          btnText: !canGiftPet ? 'Посл.' : isBusy ? '...' : 'Подарить',
          disabled: isBusy || !canGiftPet,
          onSend: () => execSendGift({ type: 'adopt_pet', uid: entry.uid })
        }));
      });
      secPets.appendChild(pGrid);
    } else if (giftGameTab === 'ps99') {
      const psData = window.PS99Data;
      const ps = st.ps99;
      if (!ps || !psData) {
        const empty = document.createElement('div');
        empty.className = 'admin-player-empty';
        empty.textContent = 'Данные Pet Simulator 99 не найдены.';
        body.appendChild(empty);
        return;
      }

      const secCur = addSection('Валюта (Pet Simulator 99)');
      const cGrid = document.createElement('div');
      cGrid.className = 'gift-currency-grid';
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Монеты PS99',
        iconName: 'coin',
        balance: ps.coins || 0,
        defaultAmt: 1000,
        disabled: isBusy,
        presets: [
          { label: '1K', val: 1000 },
          { label: '100K', val: 100000 },
          { label: '10M', val: 10000000 },
          { label: '50%', fn: b => Math.floor(b * 0.5) }
        ],
        onSend: amt => execSendGift({ type: 'ps99_coins', amount: amt })
      }));
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Алмазы PS99',
        iconName: 'gem',
        balance: ps.diamonds || 0,
        defaultAmt: 100,
        disabled: isBusy,
        presets: [
          { label: '100', val: 100 },
          { label: '5K', val: 5000 },
          { label: '50K', val: 50000 },
          { label: '50%', fn: b => Math.floor(b * 0.5) }
        ],
        onSend: amt => execSendGift({ type: 'ps99_diamonds', amount: amt })
      }));
      secCur.appendChild(cGrid);

      const boards = Array.isArray(ps.ownedHoverboards) ? ps.ownedHoverboards : [];
      if (boards.length > 0) {
        const secHb = addSection(`Ховерборды PS99 (${boards.length})`);
        const hbGrid = document.createElement('div');
        hbGrid.className = 'gift-items-grid';
        boards.forEach(bid => {
          const hb = psData.HOVERBOARDS.find(b => b.id === bid);
          if (!hb) return;
          hbGrid.appendChild(makeGiftItemCard({
            title: hb.name,
            sub: `Скорость x${hb.speedMul.toFixed(2)}`,
            thumbHtml: psData.getHoverboardSvg(hb),
            borderCol: hb.accent,
            btnText: isBusy ? '...' : 'Подарить',
            disabled: isBusy,
            onSend: () => execSendGift({ type: 'ps99_hoverboard', boardId: bid })
          }));
        });
        secHb.appendChild(hbGrid);
      }

      const psPets = Array.isArray(ps.pets) ? ps.pets : [];
      const secPets = addSection(`Питомцы PS99 (${psPets.length})`);
      const pGrid = document.createElement('div');
      pGrid.className = 'gift-items-grid';
      const canGiftPsPet = psPets.length > 1;
      const vNames = ['', 'Золотой', 'Радужный', 'Тёмная Материя'];
      psPets.slice(0, 60).forEach(entry => {
        const def = psData.ALL_PETS_MAP[entry.petId] || psData.ALL_PETS[0];
        if (!def) return;
        const vTag = entry.variant ? ` • ${vNames[entry.variant] || ''}` : '';
        pGrid.appendChild(makeGiftItemCard({
          title: def.name,
          sub: `${def.rarity || 'Обычный'}${vTag}`,
          thumbHtml: psData.getPetSvg(def, entry.variant || 0),
          borderCol: def.acc || def.color,
          btnText: !canGiftPsPet ? 'Посл.' : isBusy ? '...' : 'Подарить',
          disabled: isBusy || !canGiftPsPet,
          onSend: () => execSendGift({ type: 'ps99_pet', uid: entry.uid })
        }));
      });
      secPets.appendChild(pGrid);
    } else if (giftGameTab === 'drive') {
      const DW = window.DriveWorld3D;
      const ds = st.drive;
      if (!ds || !DW) {
        const empty = document.createElement('div');
        empty.className = 'admin-player-empty';
        empty.textContent = 'Данные Мега Драйв 3D не найдены.';
        body.appendChild(empty);
        return;
      }

      const secCur = addSection('Монеты (Мега Драйв 3D)');
      const cGrid = document.createElement('div');
      cGrid.className = 'gift-currency-grid';
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Монеты',
        iconName: 'coin',
        balance: st.coins || 0,
        defaultAmt: 1000,
        disabled: isBusy,
        presets: [
          { label: '1K', val: 1000 },
          { label: '10K', val: 10000 },
          { label: '50K', val: 50000 },
          { label: '50%', fn: b => Math.floor(b * 0.5) }
        ],
        onSend: amt => execSendGift({ type: 'adopt_coins', amount: amt })
      }));
      secCur.appendChild(cGrid);

      const giftCars = (ds.ownedCars || []).filter(cid => cid !== 'street_hatch');
      const secCars = addSection(`Машины в гараже (${giftCars.length})`);
      if (giftCars.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'gift-friends-empty';
        empty.textContent = 'Только стартовая машина (её нельзя подарить). Купи авто в Гараже!';
        secCars.appendChild(empty);
      } else {
        const carGrid = document.createElement('div');
        carGrid.className = 'gift-items-grid';
        giftCars.forEach(cid => {
          const car = DW.getCarById(cid);
          if (!car) return;
          carGrid.appendChild(makeGiftItemCard({
            title: car.name,
            sub: `Класс ${car.cls} • Макс ${car.maxSpeed} км/ч`,
            thumbHtml: Icons.get('car'),
            borderCol: car.defaultColor,
            btnText: isBusy ? '...' : 'Подарить',
            disabled: isBusy,
            onSend: () => execSendGift({ type: 'drive_car', carId: cid })
          }));
        });
        secCars.appendChild(carGrid);
      }

      const giftPaints = (ds.ownedPaints || []).filter(pid => !['sky', 'crimson', 'amber'].includes(pid));
      if (giftPaints.length > 0) {
        const secPaints = addSection(`Премиум краски (${giftPaints.length})`);
        const ptGrid = document.createElement('div');
        ptGrid.className = 'gift-items-grid';
        giftPaints.forEach(pid => {
          const pt = DW.PAINTS.find(x => x.id === pid);
          if (!pt) return;
          ptGrid.appendChild(makeGiftItemCard({
            title: 'Краска «' + pt.name + '»',
            sub: 'Эксклюзивный цвет кузова',
            thumbHtml: `<div style="width:24px;height:24px;border-radius:50%;background:${pt.hex};border:2px solid #FFF;"></div>`,
            borderCol: pt.hex,
            btnText: isBusy ? '...' : 'Подарить',
            disabled: isBusy,
            onSend: () => execSendGift({ type: 'drive_paint', paintId: pid })
          }));
        });
        secPaints.appendChild(ptGrid);
      }
    } else if (giftGameTab === 'gorilla') {
      const GW = window.GorillaWorld3D;
      const gs = st.gorilla;
      if (!gs || !GW) {
        const empty = document.createElement('div');
        empty.className = 'admin-player-empty';
        empty.textContent = 'Данные Горилла 3D не найдены.';
        body.appendChild(empty);
        return;
      }

      const secCur = addSection('Бананы (Горилла 3D)');
      const cGrid = document.createElement('div');
      cGrid.className = 'gift-currency-grid';
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Бананы',
        iconName: 'banana',
        balance: gs.bananas || 0,
        defaultAmt: 50,
        disabled: isBusy,
        presets: [
          { label: '50', val: 50 },
          { label: '200', val: 200 },
          { label: '500', val: 500 },
          { label: '50%', fn: b => Math.floor(b * 0.5) }
        ],
        onSend: amt => execSendGift({ type: 'gorilla_bananas', amount: amt })
      }));
      secCur.appendChild(cGrid);

      const giftSkins = (gs.ownedSkins || []).filter(sid => sid !== 'classic');
      const secSkins = addSection(`Скины гориллы (${giftSkins.length})`);
      if (giftSkins.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'gift-friends-empty';
        empty.textContent = 'Только базовый скин. Купи новые скины в Горилла 3D!';
        secSkins.appendChild(empty);
      } else {
        const sGrid = document.createElement('div');
        sGrid.className = 'gift-items-grid';
        giftSkins.forEach(sid => {
          const sk = GW.SKINS.find(s => s.id === sid);
          if (!sk) return;
          sGrid.appendChild(makeGiftItemCard({
            title: sk.name,
            sub: sk.rarity || 'Скин',
            thumbHtml: `<div style="width:24px;height:24px;border-radius:7px;background:linear-gradient(135deg,${sk.fur},${sk.belly});border:2px solid ${sk.accent};"></div>`,
            borderCol: sk.accent,
            btnText: isBusy ? '...' : 'Подарить',
            disabled: isBusy,
            onSend: () => execSendGift({ type: 'gorilla_skin', skinId: sid })
          }));
        });
        secSkins.appendChild(sGrid);
      }

      const giftHats = (gs.ownedHats || []).filter(hid => hid !== 'none');
      if (giftHats.length > 0) {
        const secHats = addSection(`Шапки и украшения (${giftHats.length})`);
        const hGrid = document.createElement('div');
        hGrid.className = 'gift-items-grid';
        giftHats.forEach(hid => {
          const ht = GW.HATS.find(h => h.id === hid);
          if (!ht) return;
          hGrid.appendChild(makeGiftItemCard({
            title: ht.name,
            sub: ht.desc || 'Украшение',
            thumbHtml: Icons.get('crown'),
            borderCol: ht.color,
            btnText: isBusy ? '...' : 'Подарить',
            disabled: isBusy,
            onSend: () => execSendGift({ type: 'gorilla_hat', hatId: hid })
          }));
        });
        secHats.appendChild(hGrid);
      }
    } else if (giftGameTab === 'portal') {
      const secCur = addSection('Общая донатная валюта Портала');
      const cGrid = document.createElement('div');
      cGrid.className = 'gift-currency-grid';
      cGrid.appendChild(makeGiftCurrencyCard({
        title: 'Айсики',
        iconName: 'aisik',
        balance: st.aisiki || 0,
        defaultAmt: 50,
        disabled: isBusy,
        presets: [
          { label: '50', val: 50 },
          { label: '250', val: 250 },
          { label: '1K', val: 1000 },
          { label: '50%', fn: b => Math.floor(b * 0.5) }
        ],
        onSend: amt => execSendGift({ type: 'aisiki', amount: amt })
      }));
      secCur.appendChild(cGrid);
    }
  }

  function onGiftTxSettled() {
    if (activeModal === 'gift') renderGiftModal();
  }

  return {
    init, setMode, openModal, closeModal, getActiveModal,
    refreshAll, showToast, updateMovementHud, updatePortalPrompt,
    updateCareProgress, updateOverheadTag, drawMinimap, onGiftTxSettled
  };
})();
