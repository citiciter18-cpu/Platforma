/* AceStrike 3D — Standoff 2 Style Player-to-Player Market (Aisiki Currency via Supabase) */
window.AceStrikeMarket = (function () {
  const Data = window.AceStrikeData;

  let cfg = null;
  let marketTab = 'browse'; // 'browse' | 'sell' | 'mine' | 'history'
  let categoryFilter = 'all';
  let sortMode = 'price_asc';
  let searchQuery = '';
  let listings = [];
  let myListings = [];
  let history = [];
  let loading = false;
  let lastError = '';
  let busy = false;
  let selectedSellKey = '';
  let sellPriceDraft = '150';
  let pendingAction = null;
  let boundEvents = false;

  const FEE_RATE = 0.10; // 10% Standoff 2 style market commission

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isOnlineReady() {
    return !!(window.SupabaseOnline && ((window.SupabaseOnline.isConfigured && window.SupabaseOnline.isConfigured()) || (window.SupabaseOnline.isMarketLocal && window.SupabaseOnline.isMarketLocal())));
  }

  function fmtNum(n) {
    return cfg && cfg.fmt ? cfg.fmt(n) : String(Math.floor(Number(n) || 0));
  }

  function getSellerPayout(price) {
    const p = Math.max(1, Math.floor(Number(price) || 0));
    return Math.max(1, Math.floor(p * (1 - FEE_RATE)));
  }

  function formatDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const mo = String(d.getMonth() + 1).padStart(2, '0');
      return `${dd}.${mo} ${hh}:${mm}`;
    } catch (_) {
      return '';
    }
  }

  /* ==================== INVENTORY GRANT / ESCROW HELPERS ==================== */
  function grantItemToInventory(kind, itemId, extraId) {
    const as = cfg.getAsState();
    if (!as) return;
    if (kind === 'weaponSkin') {
      if (!as.ownedWeaponSkins.includes(itemId)) as.ownedWeaponSkins.push(itemId);
    } else if (kind === 'knife') {
      if (!as.ownedKnives.includes(itemId)) as.ownedKnives.push(itemId);
      const finId = extraId || Data.getKnifeById(itemId).defaultFinish;
      if (finId && !as.ownedKnifeFinishes.includes(finId)) as.ownedKnifeFinishes.push(finId);
      as.knifeFinishMap[itemId] = finId;
    } else if (kind === 'knifeFinish') {
      if (!as.ownedKnifeFinishes.includes(itemId)) as.ownedKnifeFinishes.push(itemId);
    } else if (kind === 'glove') {
      if (!as.ownedGloves.includes(itemId)) as.ownedGloves.push(itemId);
    } else if (kind === 'grenadeSkin') {
      if (!as.ownedGrenadeSkins.includes(itemId)) as.ownedGrenadeSkins.push(itemId);
    } else if (kind === 'char') {
      if (!as.ownedChars.includes(itemId)) as.ownedChars.push(itemId);
    }
    cfg.onInventoryChanged();
  }

  function escrowRemoveFromInventory(kind, itemId) {
    const as = cfg.getAsState();
    if (!as || Data.isStarterCosmetic(kind, itemId)) return false;

    if (kind === 'weaponSkin') {
      const idx = as.ownedWeaponSkins.indexOf(itemId);
      if (idx < 0) return false;
      as.ownedWeaponSkins.splice(idx, 1);
      Object.keys(as.weaponSkinMap || {}).forEach(wId => {
        if (as.weaponSkinMap[wId] === itemId) delete as.weaponSkinMap[wId];
      });
    } else if (kind === 'knife') {
      const idx = as.ownedKnives.indexOf(itemId);
      if (idx < 0) return false;
      as.ownedKnives.splice(idx, 1);
      if (as.equippedKnife === itemId) as.equippedKnife = as.ownedKnives[0] || 'knf_kitchen';
    } else if (kind === 'knifeFinish') {
      const idx = as.ownedKnifeFinishes.indexOf(itemId);
      if (idx < 0) return false;
      as.ownedKnifeFinishes.splice(idx, 1);
      Object.keys(as.knifeFinishMap || {}).forEach(kId => {
        if (as.knifeFinishMap[kId] === itemId) as.knifeFinishMap[kId] = 'steel_classic';
      });
    } else if (kind === 'glove') {
      const idx = as.ownedGloves.indexOf(itemId);
      if (idx < 0) return false;
      as.ownedGloves.splice(idx, 1);
      if (as.equippedGlove === itemId) as.equippedGlove = as.ownedGloves[0] || 'glv_tactical';
    } else if (kind === 'grenadeSkin') {
      const idx = as.ownedGrenadeSkins.indexOf(itemId);
      if (idx < 0) return false;
      as.ownedGrenadeSkins.splice(idx, 1);
      Object.keys(as.grenadeSkinMap || {}).forEach(gId => {
        if (as.grenadeSkinMap[gId] === itemId) as.grenadeSkinMap[gId] = 'grd_cs2';
      });
    } else if (kind === 'char') {
      const idx = as.ownedChars.indexOf(itemId);
      if (idx < 0) return false;
      as.ownedChars.splice(idx, 1);
      if (as.equippedChar === itemId) as.equippedChar = as.ownedChars[0] || 'specops_blue';
    } else {
      return false;
    }

    cfg.onInventoryChanged();
    return true;
  }

  function hasItemInInventory(kind, itemId) {
    const as = cfg.getAsState();
    if (!as) return false;
    if (kind === 'weaponSkin') return as.ownedWeaponSkins.includes(itemId);
    if (kind === 'knife') return as.ownedKnives.includes(itemId);
    if (kind === 'knifeFinish') return as.ownedKnifeFinishes.includes(itemId);
    if (kind === 'glove') return as.ownedGloves.includes(itemId);
    if (kind === 'grenadeSkin') return as.ownedGrenadeSkins.includes(itemId);
    if (kind === 'char') return as.ownedChars.includes(itemId);
    return false;
  }

  function getSellableItems() {
    const as = cfg.getAsState();
    if (!as) return [];
    const items = [];
    (as.ownedWeaponSkins || []).forEach(id => {
      if (!Data.isStarterCosmetic('weaponSkin', id)) {
        const meta = Data.getMarketItemMeta('weaponSkin', id, 'ak47');
        items.push({ key: `weaponSkin:${id}`, kind: 'weaponSkin', itemId: id, extraId: 'ak47', meta });
      }
    });
    (as.ownedKnives || []).forEach(id => {
      if (!Data.isStarterCosmetic('knife', id)) {
        const extraId = (as.knifeFinishMap && as.knifeFinishMap[id]) || Data.getKnifeById(id).defaultFinish;
        const meta = Data.getMarketItemMeta('knife', id, extraId);
        items.push({ key: `knife:${id}`, kind: 'knife', itemId: id, extraId, meta });
      }
    });
    (as.ownedGloves || []).forEach(id => {
      if (!Data.isStarterCosmetic('glove', id)) {
        const meta = Data.getMarketItemMeta('glove', id, '');
        items.push({ key: `glove:${id}`, kind: 'glove', itemId: id, extraId: '', meta });
      }
    });
    (as.ownedGrenadeSkins || []).forEach(id => {
      if (!Data.isStarterCosmetic('grenadeSkin', id)) {
        const meta = Data.getMarketItemMeta('grenadeSkin', id, '');
        items.push({ key: `grenadeSkin:${id}`, kind: 'grenadeSkin', itemId: id, extraId: '', meta });
      }
    });
    (as.ownedChars || []).forEach(id => {
      if (!Data.isStarterCosmetic('char', id)) {
        const meta = Data.getMarketItemMeta('char', id, '');
        items.push({ key: `char:${id}`, kind: 'char', itemId: id, extraId: '', meta });
      }
    });
    return items;
  }

  /* ==================== SUPABASE EVENT WIRING ==================== */
  function bindSupabaseEvents() {
    if (boundEvents || !window.SupabaseOnline || !window.SupabaseOnline.on) return;
    boundEvents = true;

    window.SupabaseOnline.on('marketListings', data => {
      loading = false;
      if (data && data.ok) {
        lastError = '';
        listings = Array.isArray(data.listings) ? data.listings : [];
        myListings = Array.isArray(data.myListings) ? data.myListings : [];
        history = Array.isArray(data.history) ? data.history : [];
      } else {
        lastError = (data && data.error) || 'Не удалось загрузить рынок. Проверь таблицу acestrike_market в Supabase.';
      }
      if (cfg && cfg.rerenderModal) cfg.rerenderModal();
    });

    window.SupabaseOnline.on('marketPayouts', data => {
      const list = data && (Array.isArray(data.payouts) ? data.payouts : Array.isArray(data.items) ? data.items : null);
      if (!data || !data.ok || !list || !list.length) return;
      const host = cfg && cfg.getHostApi ? cfg.getHostApi() : null;
      let totalNet = 0;
      list.forEach(row => {
        totalNet += getSellerPayout(row.price_aisiki);
      });
      if (totalNet > 0 && host && host.addAisiki) {
        host.addAisiki(totalNet);
        if (host.showToast) {
          host.showToast(`Рынок: продано лотов (${list.length})! +${fmtNum(totalNet)} Айсиков`);
        }
        if (cfg && cfg.onInventoryChanged) cfg.onInventoryChanged();
        if (cfg && cfg.rerenderModal) cfg.rerenderModal();
      }
    });

    window.SupabaseOnline.on('marketAction', data => {
      busy = false;
      const act = pendingAction;
      pendingAction = null;
      const host = cfg && cfg.getHostApi ? cfg.getHostApi() : null;

      if (!data || !data.ok) {
        // Roll back optimistic escrow/payment on failure
        if (act && act.type === 'create') {
          grantItemToInventory(act.kind, act.itemId, act.extraId);
        } else if (act && act.type === 'buy' && host && host.addAisiki) {
          host.addAisiki(act.price);
        }
        const msg = (data && data.error) || 'Ошибка операции на Рынке';
        if (host && host.showToast) host.showToast(msg);
        refresh();
        return;
      }

      const row = data.listing || {};
      if (data.action === 'listed' || data.action === 'create') {
        if (host && host.showToast) host.showToast('Лот выставлен на Рынок за Айсики!');
        marketTab = 'mine';
        refresh();
      } else if (data.action === 'bought' || data.action === 'buy') {
        const k = row.item_kind || (act && act.kind);
        const id = row.item_id || (act && act.itemId);
        const ex = row.extra_id || (act && act.extraId) || '';
        grantItemToInventory(k, id, ex);
        const meta = Data.getMarketItemMeta(k, id, ex);
        if (host && host.showToast) host.showToast(`Куплено на Рынке: ${meta.title}!`);
        refresh();
      } else if (data.action === 'cancelled' || data.action === 'cancel') {
        const k = row.item_kind || (act && act.kind);
        const id = row.item_id || (act && act.itemId);
        const ex = row.extra_id || (act && act.extraId) || '';
        grantItemToInventory(k, id, ex);
        if (host && host.showToast) host.showToast('Лот снят с продажи и возвращён в Инвентарь.');
        refresh();
      }
    });
  }

  function checkPayouts() {
    if (!cfg || !isOnlineReady()) return;
    bindSupabaseEvents();
    const pid = cfg.getPlayerId();
    if (pid && window.SupabaseOnline.claimMarketPayouts) {
      window.SupabaseOnline.claimMarketPayouts(pid);
    }
  }

  function refresh() {
    if (!cfg) return;
    bindSupabaseEvents();
    if (!isOnlineReady()) {
      loading = false;
      lastError = '';
      if (cfg.rerenderModal) cfg.rerenderModal();
      return;
    }
    loading = true;
    const pid = cfg.getPlayerId();
    window.SupabaseOnline.fetchMarketListings(pid);
    window.SupabaseOnline.claimMarketPayouts(pid);
    if (cfg.rerenderModal) cfg.rerenderModal();
  }

  function handleBuy(row) {
    if (busy || !row || !row.id) return;
    const host = cfg.getHostApi();
    const pid = cfg.getPlayerId();
    const pnick = cfg.getPlayerNick();
    const price = Math.max(1, Math.floor(Number(row.price_aisiki) || 0));

    if (row.seller_id === pid) {
      if (host && host.showToast) host.showToast('Нельзя купить собственный лот.');
      return;
    }
    if (hasItemInInventory(row.item_kind, row.item_id)) {
      if (host && host.showToast) host.showToast('Этот предмет уже есть у тебя в инвентаре!');
      return;
    }
    const bal = host && host.getAisiki ? host.getAisiki() : 0;
    if (bal < price) {
      if (host && host.showToast) host.showToast(`Не хватает Айсиков! Нужно ${fmtNum(price)}, у тебя ${fmtNum(bal)}.`);
      return;
    }
    if (!host.spendAisiki(price)) {
      if (host && host.showToast) host.showToast('Недостаточно Айсиков.');
      return;
    }
    busy = true;
    pendingAction = { type: 'buy', listingId: row.id, price, kind: row.item_kind, itemId: row.item_id, extraId: row.extra_id || '' };
    if (cfg.onInventoryChanged) cfg.onInventoryChanged();
    if (cfg.rerenderModal) cfg.rerenderModal();
    window.SupabaseOnline.buyMarketListing(row.id, pid, pnick);
  }

  function handleCancel(row) {
    if (busy || !row || !row.id) return;
    const pid = cfg.getPlayerId();
    busy = true;
    pendingAction = { type: 'cancel', listingId: row.id, kind: row.item_kind, itemId: row.item_id, extraId: row.extra_id || '' };
    if (cfg.rerenderModal) cfg.rerenderModal();
    window.SupabaseOnline.cancelMarketListing(row.id, pid);
  }

  function handleCreateListing(item, priceNum) {
    const host = cfg.getHostApi();
    if (busy || !item) return;
    const price = Math.floor(Number(priceNum) || 0);
    if (price < 10 || price > 9999999) {
      if (host && host.showToast) host.showToast('Укажи цену от 10 до 9 999 999 Айсиков.');
      return;
    }
    if (!escrowRemoveFromInventory(item.kind, item.itemId)) {
      if (host && host.showToast) host.showToast('Предмет нельзя выставить на продажу.');
      return;
    }
    busy = true;
    pendingAction = { type: 'create', kind: item.kind, itemId: item.itemId, extraId: item.extraId || '' };
    if (cfg.rerenderModal) cfg.rerenderModal();
    window.SupabaseOnline.createMarketListing(
      cfg.getPlayerId(),
      cfg.getPlayerNick(),
      item.kind,
      item.itemId,
      item.extraId || '',
      price
    );
  }

  /* ==================== RENDER STANDOFF 2 MARKET UI ==================== */
  function render(body) {
    if (!cfg || !body) return;
    bindSupabaseEvents();
    const host = cfg.getHostApi();
    const aisikiBal = host && host.getAisiki ? host.getAisiki() : 0;
    const pid = cfg.getPlayerId();
    const onlineOk = isOnlineReady();

    if (!onlineOk) {
      body.innerHTML = `
        <div class="as-market-offline">
          <div class="as-market-offline-badge">РЫНОК ИГРОКОВ • АЙСИКИ</div>
          <h3>Подключи Supabase Онлайн для торговли</h3>
          <p>Рынок AceStrike работает между реальными игроками в реальном времени (как в Standoff 2): выставляй выбитые из кейсов скины, ножи и перчатки за Айсики и покупай редкие лоты у других игроков.</p>
          <div class="as-market-offline-actions">
            <button id="btnAsMktConnect" class="as-primary-cta">Настроить Supabase Онлайн</button>
            <button id="btnAsMktGoCases" class="as-primary-cta is-case-cta">Открыть Кейсы</button>
          </div>
        </div>
      `;
      const btnCon = document.getElementById('btnAsMktConnect');
      if (btnCon) btnCon.onclick = () => { if (host && host.openOnlineModal) host.openOnlineModal(); };
      const btnCs = document.getElementById('btnAsMktGoCases');
      if (btnCs) btnCs.onclick = () => cfg.openCases();
      return;
    }

    const tabs = [
      { id: 'browse', label: `Рынок (${listings.length})` },
      { id: 'sell', label: 'Продать' },
      { id: 'mine', label: `Мои лоты (${myListings.length})` },
      { id: 'history', label: `История (${history.length})` }
    ];

    let contentHtml = '';
    const so = window.SupabaseOnline;
    const mktConfigured = !!(so && so.isConfigured && so.isConfigured());
    const mktLocalRows = listings.some(r => r && typeof r.id === 'string' && r.id.indexOf('local_') === 0);
    if (!mktConfigured || mktLocalRows) {
      contentHtml += `<div class="as-market-local-note">Сейчас открыт <b>локальный рынок</b> с ботами-продавцами — он работает всегда, даже без интернета. Для торговли с настоящими игроками создай в Supabase таблицу <b>acestrike_market</b> (SQL-инструкция — в файле docs/ACESTRIKE_MARKET_SUPABASE.md в репозитории) и укажи URL и anon-ключ в настройках онлайна. <button id="btnAsMktLocalSetup" class="as-sec-btn" type="button">Настроить онлайн</button></div>`;
    }
    if (lastError) {
      contentHtml += `<div class="as-market-error">${escHtml(lastError)}</div>`;
    }

    if (marketTab === 'browse') {
      const cats = [
        { id: 'all', label: 'Все' },
        { id: 'weaponSkin', label: 'Скины' },
        { id: 'knife', label: 'Ножи' },
        { id: 'glove', label: 'Перчатки' },
        { id: 'grenadeSkin', label: 'Гранаты' },
        { id: 'char', label: 'Бойцы' }
      ];
      let filtered = listings.filter(r => {
        if (categoryFilter !== 'all' && r.item_kind !== categoryFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          const meta = Data.getMarketItemMeta(r.item_kind, r.item_id, r.extra_id);
          const hay = `${meta.title} ${meta.kindLabel} ${r.seller_nick || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      if (sortMode === 'price_asc') filtered.sort((a, b) => (a.price_aisiki || 0) - (b.price_aisiki || 0));
      else if (sortMode === 'price_desc') filtered.sort((a, b) => (b.price_aisiki || 0) - (a.price_aisiki || 0));
      else filtered.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));

      contentHtml += `
        <div class="as-market-toolbar">
          <div class="as-market-filters">
            ${cats.map(c => `<button class="as-mkt-pill ${categoryFilter === c.id ? 'active' : ''}" data-mcat="${c.id}">${c.label}</button>`).join('')}
          </div>
          <div class="as-market-controls">
            <input id="asMktSearch" class="as-mkt-search" type="text" placeholder="Поиск скина или игрока..." value="${escHtml(searchQuery)}" />
            <select id="asMktSort" class="as-mkt-select">
              <option value="price_asc" ${sortMode === 'price_asc' ? 'selected' : ''}>Сначала дешевле</option>
              <option value="price_desc" ${sortMode === 'price_desc' ? 'selected' : ''}>Сначала дороже</option>
              <option value="newest" ${sortMode === 'newest' ? 'selected' : ''}>Новые лоты</option>
            </select>
            <button id="btnAsMktRefresh" class="as-mkt-refresh" ${loading ? 'disabled' : ''}>${loading ? '...' : 'Обновить'}</button>
          </div>
        </div>
        <div class="as-market-grid">
          ${filtered.length ? filtered.map(row => {
            const meta = Data.getMarketItemMeta(row.item_kind, row.item_id, row.extra_id);
            const rar = Data.RARITIES[meta.rarity] || Data.RARITIES.common;
            const isMine = row.seller_id === pid;
            const ownedAlready = hasItemInInventory(row.item_kind, row.item_id);
            const canAfford = aisikiBal >= (row.price_aisiki || 0);
            const btnLabel = isMine ? 'Ваш лот' : ownedAlready ? 'Уже есть' : `Купить • ${fmtNum(row.price_aisiki)} Айс.`;
            const disabled = busy || isMine || ownedAlready || !canAfford;
            return `
              <div class="as-mkt-card" style="--rar-col:${rar.color}">
                <div class="as-mkt-card-top">
                  <span class="as-mkt-kind">${escHtml(meta.kindLabel)}</span>
                  <span class="as-mkt-rar" style="color:${rar.color}">${rar.label}</span>
                </div>
                <div class="as-mkt-art">${meta.art}</div>
                <div class="as-mkt-title">${escHtml(meta.title)}</div>
                <div class="as-mkt-seller">Продавец: <b>${escHtml(row.seller_nick || 'Игрок')}</b></div>
                <button class="as-mkt-buy-btn ${isMine ? 'is-mine' : ''}" data-buy-id="${row.id}" ${disabled ? 'disabled' : ''}>${btnLabel}</button>
              </div>
            `;
          }).join('') : `
            <div class="as-market-empty">
              <strong>${loading ? 'Загрузка лотов игроков...' : 'Активных лотов пока нет'}</strong>
              <span>Выбей редкие скины, ножи или перчатки из Кейсов и первым выставь их на Рынок за Айсики!</span>
            </div>
          `}
        </div>
      `;
    } else if (marketTab === 'sell') {
      const sellables = getSellableItems();
      if (!sellables.some(it => it.key === selectedSellKey)) {
        selectedSellKey = sellables[0] ? sellables[0].key : '';
      }
      const selItem = sellables.find(it => it.key === selectedSellKey) || null;
      const draftPrice = Math.max(0, Math.floor(Number(sellPriceDraft) || 0));
      const netGain = draftPrice >= 10 ? getSellerPayout(draftPrice) : 0;

      contentHtml += `
        <div class="as-market-sell-layout">
          <div class="as-market-sell-list">
            ${sellables.length ? sellables.map(it => {
              const rar = Data.RARITIES[it.meta.rarity] || Data.RARITIES.common;
              return `
                <button class="as-mkt-sell-card ${it.key === selectedSellKey ? 'active' : ''}" data-skey="${escHtml(it.key)}" style="--rar-col:${rar.color}">
                  <div class="as-mkt-art is-sm">${it.meta.art}</div>
                  <div class="as-mkt-title">${escHtml(it.meta.title)}</div>
                  <small style="color:${rar.color}">${it.meta.kindLabel} • ${rar.label}</small>
                </button>
              `;
            }).join('') : `
              <div class="as-market-empty">
                <strong>Нет предметов для продажи</strong>
                <span>Стартовые предметы продавать нельзя. Выбей скины, ножи или перчатки в Кейсах!</span>
                <button id="btnAsSellOpenCases" class="as-primary-cta is-case-cta" style="max-width:220px">Открыть Кейсы</button>
              </div>
            `}
          </div>
          <div class="as-market-sell-panel">
            ${selItem ? `
              <div class="as-mkt-preview-art">${selItem.meta.art}</div>
              <h3>${escHtml(selItem.meta.title)}</h3>
              <div class="as-mkt-preview-sub">${escHtml(selItem.meta.kindLabel)} • ${escHtml(selItem.meta.subtitle)}</div>
              <label class="as-mkt-price-label">
                <span>Цена продажи (в Айсиках)</span>
                <input id="asMktPriceInput" class="as-mkt-price-input" type="number" min="10" max="9999999" step="10" value="${escHtml(sellPriceDraft)}" />
              </label>
              <div class="as-mkt-fee-box">
                <span>Комиссия рынка: <b>10%</b></span>
                <span>Вы получите: <b id="asMktNetPreview">${fmtNum(netGain)} Айсиков</b></span>
              </div>
              <button id="btnAsMktPublish" class="as-primary-cta" ${busy ? 'disabled' : ''}>${busy ? 'Выставляем...' : 'Выставить на Рынок'}</button>
              <small class="as-mkt-escrow-note">Пока лот на Рынке, предмет хранится на площадке. Снять можно в любой момент во вкладке «Мои лоты».</small>
            ` : `
              <div class="as-market-empty">
                <strong>Выбери предмет слева</strong>
                <span>Укажи свою цену в Айсиках и продай скин другим игрокам!</span>
              </div>
            `}
          </div>
        </div>
      `;
    } else if (marketTab === 'mine') {
      contentHtml += `
        <div class="as-market-grid">
          ${myListings.length ? myListings.map(row => {
            const meta = Data.getMarketItemMeta(row.item_kind, row.item_id, row.extra_id);
            const rar = Data.RARITIES[meta.rarity] || Data.RARITIES.common;
            return `
              <div class="as-mkt-card" style="--rar-col:${rar.color}">
                <div class="as-mkt-card-top">
                  <span class="as-mkt-kind">${escHtml(meta.kindLabel)}</span>
                  <span class="as-mkt-rar" style="color:${rar.color}">${rar.label}</span>
                </div>
                <div class="as-mkt-art">${meta.art}</div>
                <div class="as-mkt-title">${escHtml(meta.title)}</div>
                <div class="as-mkt-seller">Цена: <b>${fmtNum(row.price_aisiki)} Айс.</b> • На руки: ${fmtNum(getSellerPayout(row.price_aisiki))}</div>
                <button class="as-mkt-cancel-btn" data-cancel-id="${row.id}" ${busy ? 'disabled' : ''}>Снять с продажи</button>
              </div>
            `;
          }).join('') : `
            <div class="as-market-empty">
              <strong>У вас нет активных лотов</strong>
              <span>Перейди во вкладку «Продать», чтобы выставить скины, ножи или перчатки за Айсики.</span>
            </div>
          `}
        </div>
      `;
    } else {
      contentHtml += `
        <div class="as-market-history">
          ${history.length ? history.map(row => {
            const meta = Data.getMarketItemMeta(row.item_kind, row.item_id, row.extra_id);
            const isSeller = row.seller_id === pid;
            const statusText = row.status === 'cancelled'
              ? 'Снят'
              : isSeller ? `Продано игроку ${row.buyer_nick || 'Игрок'}` : `Куплено у ${row.seller_nick || 'Игрок'}`;
            const amountText = row.status === 'cancelled'
              ? 'Возврат'
              : isSeller ? `+${fmtNum(getSellerPayout(row.price_aisiki))} Айс.` : `-${fmtNum(row.price_aisiki)} Айс.`;
            const cls = row.status === 'cancelled' ? 'is-neutral' : isSeller ? 'is-plus' : 'is-minus';
            return `
              <div class="as-mkt-hist-row">
                <div class="as-mkt-hist-art">${meta.art}</div>
                <div class="as-mkt-hist-info">
                  <strong>${escHtml(meta.title)}</strong>
                  <small>${escHtml(statusText)} • ${formatDate(row.sold_at || row.created_at)}</small>
                </div>
                <div class="as-mkt-hist-amt ${cls}">${amountText}</div>
              </div>
            `;
          }).join('') : `
            <div class="as-market-empty">
              <strong>История сделок пуста</strong>
              <span>Здесь будут отображаться все ваши покупки и продажи на Рынке.</span>
            </div>
          `}
        </div>
      `;
    }

    body.innerHTML = `
      <div class="as-market-layout">
        <div class="as-market-sidebar">
          <div class="as-mkt-bal-box">
            <small>ВАШИ АЙСИКИ</small>
            <strong>${fmtNum(aisikiBal)}</strong>
          </div>
          ${tabs.map(t => `<button class="as-side-tab ${marketTab === t.id ? 'active' : ''}" data-mtab="${t.id}">${t.label}</button>`).join('')}
        </div>
        <div class="as-market-main">${contentHtml}</div>
      </div>
    `;

    // Bind tab & action handlers
    body.querySelectorAll('[data-mtab]').forEach(btn => {
      btn.onclick = () => {
        marketTab = btn.dataset.mtab;
        if (marketTab === 'browse' || marketTab === 'mine' || marketTab === 'history') refresh();
        else render(body);
      };
    });
    body.querySelectorAll('[data-mcat]').forEach(btn => {
      btn.onclick = () => { categoryFilter = btn.dataset.mcat; render(body); };
    });
    const searchEl = document.getElementById('asMktSearch');
    if (searchEl) {
      searchEl.oninput = () => {
        searchQuery = searchEl.value;
        const pos = searchEl.selectionStart;
        render(body);
        const nextEl = document.getElementById('asMktSearch');
        if (nextEl) { nextEl.focus(); nextEl.setSelectionRange(pos, pos); }
      };
    }
    const sortEl = document.getElementById('asMktSort');
    if (sortEl) sortEl.onchange = () => { sortMode = sortEl.value; render(body); };
    const refBtn = document.getElementById('btnAsMktRefresh');
    if (refBtn) refBtn.onclick = () => refresh();

    body.querySelectorAll('[data-buy-id]').forEach(btn => {
      btn.onclick = () => {
        const id = Number(btn.dataset.buyId);
        const row = listings.find(r => Number(r.id) === id);
        if (row) handleBuy(row);
      };
    });
    const btnLocalSetup = body.querySelector('#btnAsMktLocalSetup');
    if (btnLocalSetup) btnLocalSetup.onclick = () => { if (host && host.openOnlineModal) host.openOnlineModal(); };
    body.querySelectorAll('[data-cancel-id]').forEach(btn => {
      btn.onclick = () => {
        const id = Number(btn.dataset.cancelId);
        const row = myListings.find(r => Number(r.id) === id);
        if (row) handleCancel(row);
      };
    });
    body.querySelectorAll('[data-skey]').forEach(btn => {
      btn.onclick = () => { selectedSellKey = btn.dataset.skey; render(body); };
    });
    const priceIn = document.getElementById('asMktPriceInput');
    if (priceIn) {
      priceIn.oninput = () => {
        sellPriceDraft = priceIn.value;
        const p = Math.max(0, Math.floor(Number(sellPriceDraft) || 0));
        const netEl = document.getElementById('asMktNetPreview');
        if (netEl) netEl.textContent = `${fmtNum(p >= 10 ? getSellerPayout(p) : 0)} Айсиков`;
      };
    }
    const pubBtn = document.getElementById('btnAsMktPublish');
    if (pubBtn) {
      pubBtn.onclick = () => {
        const sellables = getSellableItems();
        const item = sellables.find(it => it.key === selectedSellKey);
        handleCreateListing(item, sellPriceDraft);
      };
    }
    const csBtn = document.getElementById('btnAsSellOpenCases');
    if (csBtn) csBtn.onclick = () => cfg.openCases();
  }

  function init(options) {
    cfg = options;
    bindSupabaseEvents();
  }

  return {
    init,
    render,
    refresh,
    checkPayouts,
    openBrowse() { marketTab = 'browse'; refresh(); }
  };
})();
