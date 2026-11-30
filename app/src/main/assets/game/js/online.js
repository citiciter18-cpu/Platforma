/* Supabase Online Multiplayer, Chat, Leaderboard & Cloud Sync Client
 * Dual transport:
 * 1) Android APK / WebView: uses window.AndroidBridge (OkHttp + BuildConfig secrets from AI Studio)
 * 2) Direct Browser (Chrome / ZIP viewer): uses direct HTTPS fetch() with user-entered URL & Publishable Key stored in localStorage
 */
window.SupabaseOnline = (function () {
  const LS_URL = 'dr_supabase_url_v1';
  const LS_KEY = 'dr_supabase_key_v1';

  const listeners = {
    presence: [],
    leaderboard: [],
    allPlayers: [],
    chat: [],
    chatSent: [],
    cloudSave: [],
    grants: [],
    grantSent: []
  };

  let remotePlayers = [];
  let allPlayers = [];
  let leaderboard = [];
  let chatMessages = [];
  let lastConnected = false;
  let lastError = null;
  let syncTimer = null;
  let chatTimer = null;
  let leaderboardTimer = null;
  let payloadProvider = null;
  let syncInFlight = false;
  let syncStartedAt = 0;
  let lastSentPosSig = '';
  let lastMovementAt = 0;

  let preferBrowserOverride = false;
  let memBrowserConfig = { url: '', key: '' };
  let lastConfigSource = 'none';

  function hasBridge() {
    return !!(window.AndroidBridge && typeof window.AndroidBridge.isSupabaseConfigured === 'function');
  }

  function getBridgeDiagnostic() {
    if (!hasBridge() || typeof window.AndroidBridge.getSupabaseDiagnostic !== 'function') {
      return { configured: false, hasUrl: false, keyKind: 'empty' };
    }
    try {
      const parsed = JSON.parse(window.AndroidBridge.getSupabaseDiagnostic() || '{}');
      return parsed && typeof parsed === 'object' ? parsed : { configured: false, hasUrl: false, keyKind: 'empty' };
    } catch (e) {
      return { configured: false, hasUrl: false, keyKind: 'empty' };
    }
  }

  function useBridge() {
    if (!hasBridge()) return false;
    if (preferBrowserOverride) {
      const cfg = readBrowserConfig();
      if (cfg.url && cfg.key) return false;
    }
    try {
      return !!window.AndroidBridge.isSupabaseConfigured();
    } catch (e) {
      return false;
    }
  }

  function isNativeBridge() {
    return hasBridge();
  }

  function stripQuotesAndSpaces(raw) {
    return String(raw || '').trim().replace(/^["'\s]+|["'\s]+$/g, '');
  }

  function normalizeUrl(raw) {
    let clean = stripQuotesAndSpaces(raw).replace(/\/+$/, '');
    if (!clean || clean.includes('YOUR_SUPABASE_URL')) return '';
    if (!/^https?:\/\//i.test(clean) && /^[a-z0-9.-]+\.[a-z]{2,}/i.test(clean)) {
      clean = 'https://' + clean;
    }
    try {
      const u = new URL(clean);
      if (u.protocol !== 'https:') return '';
      return u.origin;
    } catch (e) {
      return '';
    }
  }

  function normalizeKey(raw) {
    const clean = stripQuotesAndSpaces(raw);
    if (!clean || clean.includes('YOUR_SUPABASE_ANON_KEY') || clean.length < 16) return '';
    return clean;
  }

  function extractParamsFromLocation() {
    const sources = [];
    if (typeof window !== 'undefined' && window.location) {
      if (window.location.search) sources.push(window.location.search);
      if (window.location.hash) {
        const rawHash = window.location.hash.replace(/^#/, '');
        const qIdx = rawHash.indexOf('?');
        sources.push(qIdx >= 0 ? rawHash.slice(qIdx) : rawHash);
      }
    }
    for (let i = 0; i < sources.length; i++) {
      try {
        const sp = new URLSearchParams(sources[i]);
        const qUrl = normalizeUrl(sp.get('sb_url') || sp.get('supabase_url'));
        const qKey = normalizeKey(sp.get('sb_key') || sp.get('supabase_key'));
        if (qUrl && qKey && !qKey.startsWith('sb_secret_')) {
          return { url: qUrl, key: qKey };
        }
      } catch (e) {}
    }
    return null;
  }

  function readBrowserConfig() {
    const fromLoc = extractParamsFromLocation();
    if (fromLoc) {
      memBrowserConfig = { url: fromLoc.url, key: fromLoc.key };
      lastConfigSource = 'url';
      try {
        localStorage.setItem(LS_URL, fromLoc.url);
        localStorage.setItem(LS_KEY, fromLoc.key);
      } catch (e2) {}
      return { url: fromLoc.url, key: fromLoc.key };
    }
    if (memBrowserConfig.url && memBrowserConfig.key) {
      lastConfigSource = 'memory';
      return { url: memBrowserConfig.url, key: memBrowserConfig.key };
    }
    let url = '';
    let key = '';
    try {
      url = normalizeUrl(localStorage.getItem(LS_URL));
      key = normalizeKey(localStorage.getItem(LS_KEY));
      if (key && key.startsWith('sb_secret_')) key = '';
    } catch (e) {}
    if (url && key) {
      memBrowserConfig = { url, key };
      lastConfigSource = 'storage';
      return { url, key };
    }
    lastConfigSource = 'none';
    return { url: '', key: '' };
  }

  function getBrowserConfig() {
    return readBrowserConfig();
  }

  function setBrowserConfig(rawUrl, rawKey) {
    const url = normalizeUrl(rawUrl);
    const key = normalizeKey(rawKey);
    if (!url) return { ok: false, msg: 'Укажите корректный https://...supabase.co URL' };
    if (!key) return { ok: false, msg: 'Укажите корректный Publishable / Anon ключ Supabase' };
    if (key.startsWith('sb_secret_')) {
      return { ok: false, msg: 'Нужен Publishable (sb_publishable_...) или anon ключ, а не sb_secret_!' };
    }
    memBrowserConfig = { url, key };
    lastConfigSource = 'manual';
    try {
      localStorage.setItem(LS_URL, url);
      localStorage.setItem(LS_KEY, key);
    } catch (e) {}
    preferBrowserOverride = true;
    lastError = null;
    if (payloadProvider) {
      startLoop(payloadProvider);
    } else {
      fetchLeaderboard();
      fetchChat();
    }
    return { ok: true, msg: 'Подключаемся к Supabase...' };
  }

  function clearBrowserConfig() {
    memBrowserConfig = { url: '', key: '' };
    lastConfigSource = 'none';
    try {
      localStorage.removeItem(LS_URL);
      localStorage.removeItem(LS_KEY);
    } catch (e) {}
    preferBrowserOverride = false;
    lastConnected = false;
    lastError = null;
    remotePlayers = [];
    if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
    if (chatTimer) { clearInterval(chatTimer); chatTimer = null; }
    emit('presence', { ok: false, configured: false, players: [], error: null });
  }

  function isConfigured() {
    if (useBridge()) return true;
    const cfg = readBrowserConfig();
    return !!(cfg.url && cfg.key);
  }

  function on(event, fn) {
    if (listeners[event]) listeners[event].push(fn);
  }

  function emit(event, data) {
    (listeners[event] || []).forEach(fn => {
      try { fn(data); } catch (e) {}
    });
  }

  function _onNativeEvent(eventType, jsonStr) {
    let data = null;
    try {
      data = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
    } catch (e) {
      return;
    }
    if (!data) return;

    if (eventType === 'presence') {
      syncInFlight = false;
      lastConnected = !!data.ok;
      lastError = data.ok ? null : (data.error || 'offline');
      if (!data.ok && lastError === 'http_403_secret_key' && !preferBrowserOverride) {
        const cfg = readBrowserConfig();
        if (cfg.url && cfg.key && !cfg.key.startsWith('sb_secret_')) {
          preferBrowserOverride = true;
          setTimeout(syncNow, 50);
          return;
        }
      }
      if (data.ok && Array.isArray(data.players)) {
        const nowMs = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        remotePlayers = data.players;
        for (let i = 0; i < remotePlayers.length; i++) {
          remotePlayers[i]._recvAt = nowMs;
        }
      }
      emit('presence', { ok: data.ok, configured: !!data.configured, players: remotePlayers, error: lastError });
      scheduleNextSync();
    } else if (eventType === 'leaderboard') {
      if (data.ok && Array.isArray(data.leaders)) {
        leaderboard = data.leaders;
      }
      emit('leaderboard', { ok: data.ok, configured: !!data.configured, leaders: leaderboard, error: data.error || null });
    } else if (eventType === 'allPlayers') {
      if (data.ok && Array.isArray(data.players)) {
        allPlayers = data.players;
      }
      emit('allPlayers', { ok: data.ok, configured: !!data.configured, players: allPlayers, error: data.error || null });
    } else if (eventType === 'chat') {
      if (data.ok && Array.isArray(data.messages)) {
        chatMessages = data.messages.slice().reverse();
      }
      emit('chat', { ok: data.ok, configured: !!data.configured, messages: chatMessages, error: data.error || null });
    } else if (eventType === 'chatSent') {
      emit('chatSent', data);
    } else if (eventType === 'cloudSave') {
      emit('cloudSave', data);
    } else if (eventType === 'grants') {
      emit('grants', { ok: !!data.ok, configured: !!data.configured, grants: Array.isArray(data.grants) ? data.grants : [], error: data.error || null });
    } else if (eventType === 'grantSent') {
      emit('grantSent', data);
    }
  }

  function buildBrowserHeaders(key, extra) {
    const h = Object.assign({
      apikey: key,
      Accept: 'application/json'
    }, extra || {});
    if (!key.startsWith('sb_publishable_') && key.split('.').length === 3) {
      h.Authorization = 'Bearer ' + key;
    }
    return h;
  }

  function sanitizeText(raw, maxLen, fallback) {
    const cleaned = String(raw || '').replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, maxLen);
    return cleaned || fallback;
  }

  function fetchWithTimeout(url, options, timeoutMs) {
    if (typeof AbortController !== 'function') {
      return fetch(url, options);
    }
    const ctrl = new AbortController();
    const tid = setTimeout(() => { try { ctrl.abort(); } catch (e) {} }, timeoutMs || 5000);
    const merged = Object.assign({ signal: ctrl.signal, cache: 'no-store' }, options || {});
    return fetch(url, merged).finally(() => clearTimeout(tid));
  }

  function browserSyncPresence(payload) {
    const cfg = readBrowserConfig();
    if (!cfg.url || !cfg.key || typeof fetch !== 'function') {
      _onNativeEvent('presence', { configured: false, ok: false, players: [] });
      return;
    }
    const allowedModes = { hub: 1, adopt: 1, ps99: 1, gorilla: 1, drive: 1 };
    const hexRe = /^#[0-9A-Fa-f]{6}$/;
    const round2 = v => Math.round(v * 100) / 100;
    const body = {
      player_id: String(payload.playerId || '').trim().slice(0, 48),
      nickname: sanitizeText(payload.nickname, 20, 'Игрок'),
      game_mode: allowedModes[payload.gameMode] ? payload.gameMode : 'hub',
      x: Number.isFinite(payload.x) ? round2(Math.max(-220, Math.min(220, payload.x))) : 0,
      y: Number.isFinite(payload.y) ? round2(Math.max(-10, Math.min(120, payload.y))) : 0.25,
      z: Number.isFinite(payload.z) ? round2(Math.max(-220, Math.min(220, payload.z))) : 22,
      yaw: Number.isFinite(payload.yaw) ? Math.round(payload.yaw * 1000) / 1000 : 0,
      pet_id: sanitizeText(payload.petId, 32, 'starter_cat'),
      pet_neon: Math.max(0, Math.min(2, Number(payload.petNeon) || 0)),
      hero_outfit: hexRe.test(String(payload.heroOutfit || '')) ? payload.heroOutfit : '#38BDF8',
      hero_hat: sanitizeText(payload.heroHat, 24, 'none'),
      coins: Math.max(0, Math.floor(Number(payload.coins) || 0)),
      ps99_power: Math.max(0, Math.floor(Number(payload.ps99Power) || 1)),
      ps99_zone: Math.max(1, Math.min(50, Math.floor(Number(payload.ps99Zone) || 1))),
      updated_at: new Date().toISOString()
    };

    const upsertUrl = cfg.url + '/rest/v1/online_players?on_conflict=player_id';
    const cutoff = new Date(Date.now() - 20000).toISOString();
    const selectUrl = cfg.url + '/rest/v1/online_players?select=player_id,nickname,game_mode,x,y,z,yaw,pet_id,pet_neon,hero_outfit,hero_hat,coins,ps99_power,ps99_zone,updated_at&updated_at=gte.' + encodeURIComponent(cutoff) + '&order=updated_at.desc&limit=30';

    const postPromise = fetchWithTimeout(upsertUrl, {
      method: 'POST',
      headers: buildBrowserHeaders(cfg.key, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      }),
      body: JSON.stringify(body)
    }, 4500).then(resp => {
      if (!resp.ok) throw new Error('http_' + resp.status);
      return true;
    });

    const getPromise = fetchWithTimeout(selectUrl, {
      headers: buildBrowserHeaders(cfg.key)
    }, 4500).then(resp => {
      if (!resp.ok) throw new Error('http_' + resp.status);
      return resp.json();
    });

    Promise.all([postPromise, getPromise])
      .then(([, players]) => {
        _onNativeEvent('presence', { configured: true, ok: true, players: Array.isArray(players) ? players : [] });
      })
      .catch(err => {
        const msg = (err && err.name === 'AbortError') ? 'timeout' : ((err && err.message) || 'network_error');
        _onNativeEvent('presence', { configured: true, ok: false, error: msg });
      });
  }

  function browserFetchLeaderboard() {
    const cfg = readBrowserConfig();
    if (!cfg.url || !cfg.key || typeof fetch !== 'function') {
      _onNativeEvent('leaderboard', { configured: false, ok: false, leaders: [] });
      return;
    }
    const url = cfg.url + '/rest/v1/online_players?select=player_id,nickname,game_mode,coins,ps99_power,ps99_zone,updated_at&order=ps99_power.desc,coins.desc&limit=20';
    fetch(url, { headers: buildBrowserHeaders(cfg.key) })
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        return resp.json();
      })
      .then(leaders => {
        _onNativeEvent('leaderboard', { configured: true, ok: true, leaders: Array.isArray(leaders) ? leaders : [] });
      })
      .catch(err => {
        _onNativeEvent('leaderboard', { configured: true, ok: false, error: (err && err.message) || 'network_error' });
      });
  }

  function browserFetchChat() {
    const cfg = readBrowserConfig();
    if (!cfg.url || !cfg.key || typeof fetch !== 'function') {
      _onNativeEvent('chat', { configured: false, ok: false, messages: [] });
      return;
    }
    const url = cfg.url + '/rest/v1/online_chat?select=id,player_id,nickname,game_mode,message,created_at&order=created_at.desc&limit=25';
    fetch(url, { headers: buildBrowserHeaders(cfg.key) })
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        return resp.json();
      })
      .then(messages => {
        _onNativeEvent('chat', { configured: true, ok: true, messages: Array.isArray(messages) ? messages : [] });
      })
      .catch(err => {
        _onNativeEvent('chat', { configured: true, ok: false, error: (err && err.message) || 'network_error' });
      });
  }

  function browserSendChat(playerId, nickname, gameMode, message) {
    const cfg = readBrowserConfig();
    if (!cfg.url || !cfg.key || typeof fetch !== 'function') {
      _onNativeEvent('chatSent', { configured: false, ok: false, error: 'not_configured' });
      return;
    }
    const allowedModes = { hub: 1, adopt: 1, ps99: 1, gorilla: 1, drive: 1 };
    const body = {
      player_id: String(playerId || '').trim().slice(0, 48),
      nickname: sanitizeText(nickname, 20, 'Игрок'),
      game_mode: allowedModes[gameMode] ? gameMode : 'hub',
      message: sanitizeText(message, 120, '')
    };
    fetch(cfg.url + '/rest/v1/online_chat', {
      method: 'POST',
      headers: buildBrowserHeaders(cfg.key, {
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      }),
      body: JSON.stringify(body)
    })
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        _onNativeEvent('chatSent', { configured: true, ok: true });
        browserFetchChat();
      })
      .catch(err => {
        _onNativeEvent('chatSent', { configured: true, ok: false, error: (err && err.message) || 'network_error' });
      });
  }

  function browserPushCloudSave(playerId, stateObj) {
    const cfg = readBrowserConfig();
    if (!cfg.url || !cfg.key || typeof fetch !== 'function') {
      _onNativeEvent('cloudSave', { configured: false, ok: false, error: 'not_configured' });
      return;
    }
    const body = {
      player_id: String(playerId || '').trim().slice(0, 48),
      save_json: stateObj,
      updated_at: new Date().toISOString()
    };
    fetch(cfg.url + '/rest/v1/player_saves?on_conflict=player_id', {
      method: 'POST',
      headers: buildBrowserHeaders(cfg.key, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      }),
      body: JSON.stringify(body)
    })
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        _onNativeEvent('cloudSave', { configured: true, ok: true });
      })
      .catch(err => {
        _onNativeEvent('cloudSave', { configured: true, ok: false, error: (err && err.message) || 'network_error' });
      });
  }

  function browserFetchAllPlayers() {
    const cfg = readBrowserConfig();
    if (!cfg.url || !cfg.key || typeof fetch !== 'function') {
      _onNativeEvent('allPlayers', { configured: false, ok: false, players: [] });
      return;
    }
    const url = cfg.url + '/rest/v1/online_players?select=player_id,nickname,game_mode,coins,ps99_power,ps99_zone,updated_at&order=updated_at.desc&limit=200';
    fetch(url, { headers: buildBrowserHeaders(cfg.key) })
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        return resp.json();
      })
      .then(players => {
        _onNativeEvent('allPlayers', { configured: true, ok: true, players: Array.isArray(players) ? players : [] });
      })
      .catch(err => {
        _onNativeEvent('allPlayers', { configured: true, ok: false, error: (err && err.message) || 'network_error' });
      });
  }

  function browserSendAdminGrant(targetPlayerId, grantType, payloadObj, grantedBy) {
    const cfg = readBrowserConfig();
    if (!cfg.url || !cfg.key || typeof fetch !== 'function') {
      _onNativeEvent('grantSent', { configured: false, ok: false, error: 'not_configured' });
      return;
    }
    const body = {
      target_player_id: String(targetPlayerId || '').trim().slice(0, 48),
      grant_type: sanitizeText(grantType, 40, ''),
      grant_payload: payloadObj || {},
      granted_by: sanitizeText(grantedBy, 48, 'admin'),
      claimed: false
    };
    fetch(cfg.url + '/rest/v1/player_grants', {
      method: 'POST',
      headers: buildBrowserHeaders(cfg.key, {
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      }),
      body: JSON.stringify(body)
    })
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        _onNativeEvent('grantSent', { configured: true, ok: true, targetPlayerId: body.target_player_id, grantType: body.grant_type });
      })
      .catch(err => {
        _onNativeEvent('grantSent', { configured: true, ok: false, error: (err && err.message) || 'network_error' });
      });
  }

  function browserFetchPendingGrants(playerId) {
    const cfg = readBrowserConfig();
    if (!cfg.url || !cfg.key || typeof fetch !== 'function' || !playerId) {
      return;
    }
    const url = cfg.url + '/rest/v1/player_grants?select=id,target_player_id,grant_type,grant_payload,granted_by,created_at&target_player_id=eq.' +
      encodeURIComponent(playerId) + '&claimed=eq.false&order=created_at.asc&limit=25';
    fetch(url, { headers: buildBrowserHeaders(cfg.key) })
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        return resp.json();
      })
      .then(grants => {
        _onNativeEvent('grants', { configured: true, ok: true, grants: Array.isArray(grants) ? grants : [] });
      })
      .catch(() => {});
  }

  function browserMarkGrantClaimed(grantId) {
    const cfg = readBrowserConfig();
    if (!cfg.url || !cfg.key || typeof fetch !== 'function' || !grantId) return;
    fetch(cfg.url + '/rest/v1/player_grants?id=eq.' + encodeURIComponent(String(grantId)), {
      method: 'PATCH',
      headers: buildBrowserHeaders(cfg.key, {
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      }),
      body: JSON.stringify({ claimed: true })
    }).catch(() => {});
  }

  function computeSyncDelayMs() {
    if (typeof document !== 'undefined' && document.hidden) return 4500;
    if (!lastConnected && lastError) return 2200;
    const now = Date.now();
    let inWorld = false;
    try {
      const p = payloadProvider ? payloadProvider() : null;
      if (p) {
        const pid = String(p.petId || '');
        inWorld = (p.gameMode && p.gameMode !== 'hub') ||
          pid.startsWith('gorilla_tag:') ||
          pid.startsWith('drive_car:');
      }
    } catch (e) {}
    if (!inWorld) return 1500;
    if (now - lastMovementAt < 2500 || remotePlayers.length > 1) return 90;
    return 700;
  }

  function scheduleNextSync(customMs) {
    if (syncTimer) clearTimeout(syncTimer);
    if (!isConfigured() || !payloadProvider) return;
    const delay = typeof customMs === 'number' ? customMs : computeSyncDelayMs();
    syncTimer = setTimeout(syncNow, delay);
  }

  function syncNow() {
    if (!isConfigured() || !payloadProvider) return;
    const now = Date.now();
    if (syncInFlight && (now - syncStartedAt) < 7500) {
      return;
    }
    try {
      const payload = payloadProvider();
      if (!payload || !payload.playerId) return;
      const sig = `${Math.round((payload.x || 0) * 10)}|${Math.round((payload.y || 0) * 10)}|${Math.round((payload.z || 0) * 10)}|${Math.round((payload.yaw || 0) * 20)}|${payload.gameMode}|${payload.petId}`;
      if (sig !== lastSentPosSig) {
        lastSentPosSig = sig;
        lastMovementAt = now;
      }
      syncInFlight = true;
      syncStartedAt = now;
      if (useBridge()) {
        window.AndroidBridge.supabaseSyncPresence(JSON.stringify(payload));
      } else {
        browserSyncPresence(payload);
      }
    } catch (e) {
      syncInFlight = false;
      scheduleNextSync(1200);
    }
  }

  function fetchLeaderboard() {
    if (!isConfigured()) {
      emit('leaderboard', { ok: false, configured: false, leaders: [] });
      return;
    }
    try {
      if (useBridge()) {
        window.AndroidBridge.supabaseFetchLeaderboard();
      } else {
        browserFetchLeaderboard();
      }
    } catch (e) {}
  }

  function fetchChat() {
    if (!isConfigured()) {
      emit('chat', { ok: false, configured: false, messages: [] });
      return;
    }
    try {
      if (useBridge()) {
        window.AndroidBridge.supabaseFetchChat();
      } else {
        browserFetchChat();
      }
    } catch (e) {}
  }

  function sendChat(playerId, nickname, gameMode, message) {
    const clean = String(message || '').trim().slice(0, 120);
    if (!clean) return { ok: false, msg: 'Введите сообщение' };
    if (!isConfigured()) return { ok: false, msg: 'Сначала подключите Supabase' };
    try {
      if (useBridge()) {
        window.AndroidBridge.supabaseSendChat(playerId, nickname, gameMode, clean);
      } else {
        browserSendChat(playerId, nickname, gameMode, clean);
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, msg: 'Ошибка отправки' };
    }
  }

  function pushCloudSave(playerId, stateObj) {
    if (!isConfigured() || !playerId || !stateObj) return;
    try {
      if (useBridge()) {
        window.AndroidBridge.supabasePushCloudSave(playerId, JSON.stringify(stateObj));
      } else {
        browserPushCloudSave(playerId, stateObj);
      }
    } catch (e) {}
  }

  function fetchAllPlayers() {
    if (!isConfigured()) {
      emit('allPlayers', { ok: false, configured: false, players: [] });
      return;
    }
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseFetchAllPlayers === 'function') {
        window.AndroidBridge.supabaseFetchAllPlayers();
      } else {
        browserFetchAllPlayers();
      }
    } catch (e) {}
  }

  function sendAdminGrant(targetPlayerId, grantType, payloadObj, grantedBy) {
    const cleanTarget = String(targetPlayerId || '').trim();
    if (!/^[a-zA-Z0-9_-]{6,48}$/.test(cleanTarget)) {
      return { ok: false, msg: 'Некорректный ID игрока (6-48 латинских символов, цифр, _ или -)' };
    }
    if (!isConfigured()) {
      return { ok: false, msg: 'Supabase не подключён — удалённая выдача недоступна' };
    }
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseSendAdminGrant === 'function') {
        window.AndroidBridge.supabaseSendAdminGrant(
          cleanTarget,
          String(grantType || ''),
          JSON.stringify(payloadObj || {}),
          String(grantedBy || 'admin')
        );
      } else {
        browserSendAdminGrant(cleanTarget, grantType, payloadObj, grantedBy);
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, msg: 'Ошибка отправки награды' };
    }
  }

  function fetchPendingGrants(playerId) {
    if (!isConfigured() || !playerId) return;
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseFetchPendingGrants === 'function') {
        window.AndroidBridge.supabaseFetchPendingGrants(playerId);
      } else {
        browserFetchPendingGrants(playerId);
      }
    } catch (e) {}
  }

  function markGrantClaimed(grantId) {
    if (!isConfigured() || !grantId) return;
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseMarkGrantClaimed === 'function') {
        window.AndroidBridge.supabaseMarkGrantClaimed(Number(grantId));
      } else {
        browserMarkGrantClaimed(grantId);
      }
    } catch (e) {}
  }

  function startLoop(getPayloadFn) {
    payloadProvider = getPayloadFn;
    if (syncTimer) clearTimeout(syncTimer);
    if (chatTimer) clearInterval(chatTimer);
    if (leaderboardTimer) clearInterval(leaderboardTimer);
    syncInFlight = false;
    if (!isConfigured()) return;

    syncNow();
    fetchLeaderboard();
    fetchChat();
    try {
      const initPayload = payloadProvider();
      if (initPayload && initPayload.playerId) fetchPendingGrants(initPayload.playerId);
    } catch (e) {}

    chatTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchChat();
      try {
        const p = payloadProvider ? payloadProvider() : null;
        if (p && p.playerId) fetchPendingGrants(p.playerId);
      } catch (e) {}
    }, 5500);

    leaderboardTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchLeaderboard();
    }, 18000);
  }

  function wrapAngleDelta(delta) {
    const twoPi = Math.PI * 2;
    let d = (delta + Math.PI) % twoPi;
    if (d < 0) d += twoPi;
    return d - Math.PI;
  }

  /* Smooth velocity dead-reckoning using sender server timestamps + monotonic prediction */
  function stepRemoteInterp(cacheObj, list, dt, opts) {
    const o = opts || {};
    const minX = o.minX !== undefined ? o.minX : -175;
    const maxX = o.maxX !== undefined ? o.maxX : 175;
    const minY = o.minY !== undefined ? o.minY : 0.12;
    const maxY = o.maxY !== undefined ? o.maxY : 80;
    const minZ = o.minZ !== undefined ? o.minZ : -175;
    const maxZ = o.maxZ !== undefined ? o.maxZ : 175;
    const maxSpeed = o.maxSpeed || 36;
    const teleportDist = o.teleportDist || 48;
    const smoothRate = o.smoothRate || 12.5;
    const yawRate = o.yawRate || 14.0;
    const nowMs = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    const posAlpha = 1 - Math.exp(-smoothRate * safeDt);
    const yawAlpha = 1 - Math.exp(-yawRate * safeDt);

    for (let i = 0; i < list.length; i++) {
      const rp = list[i];
      const id = rp.player_id;
      const tx = Math.max(minX, Math.min(maxX, Number(rp.x) || 0));
      const ty = Math.max(minY, Math.min(maxY, Number(rp.y) || minY));
      const tz = Math.max(minZ, Math.min(maxZ, Number(rp.z) || 0));
      const tyaw = Number(rp.yaw) || 0;
      const recvAt = rp._recvAt || nowMs;
      const srvMs = rp.updated_at ? Date.parse(rp.updated_at) : NaN;
      const srvStamp = (rp.updated_at || '') + '|' + tx + '|' + ty + '|' + tz;

      let ri = cacheObj[id];
      if (!ri) {
        ri = {
          x: tx, y: ty, z: tz, yaw: tyaw,
          tx: tx, ty: ty, tz: tz, tyaw: tyaw,
          vx: 0, vy: 0, vz: 0, vyaw: 0,
          speed: 0, armCycle: 0, wheelSpin: 0,
          predTime: 0,
          packetAt: recvAt, seenAt: nowMs,
          srvStamp: srvStamp, srvMs: Number.isFinite(srvMs) ? srvMs : 0
        };
        cacheObj[id] = ri;
      } else {
        ri.seenAt = nowMs;
        if (srvStamp !== ri.srvStamp) {
          let pDt = Math.max(0.09, Math.min(2.0, (recvAt - ri.packetAt) / 1000));
          if (Number.isFinite(srvMs) && ri.srvMs > 0 && srvMs > ri.srvMs) {
            pDt = Math.max(0.08, Math.min(2.0, (srvMs - ri.srvMs) / 1000));
          }
          const dx = tx - ri.tx;
          const dy = ty - ri.ty;
          const dz = tz - ri.tz;
          const jumpDist = Math.hypot(dx, dy, dz);
          if (jumpDist > teleportDist) {
            ri.x = tx; ri.y = ty; ri.z = tz; ri.yaw = tyaw;
            ri.vx = 0; ri.vy = 0; ri.vz = 0; ri.vyaw = 0;
          } else {
            let nvx = dx / pDt;
            let nvy = dy / pDt;
            let nvz = dz / pDt;
            const nspd = Math.hypot(nvx, nvz);
            if (nspd > maxSpeed) {
              const s = maxSpeed / nspd;
              nvx *= s; nvz *= s;
            }
            ri.vx = ri.vx * 0.25 + nvx * 0.75;
            ri.vy = ri.vy * 0.25 + Math.max(-25, Math.min(25, nvy)) * 0.75;
            ri.vz = ri.vz * 0.25 + nvz * 0.75;
            const dYaw = wrapAngleDelta(tyaw - ri.tyaw);
            ri.vyaw = Math.max(-6, Math.min(6, dYaw / pDt));
          }
          ri.tx = tx; ri.ty = ty; ri.tz = tz; ri.tyaw = tyaw;
          ri.predTime = 0;
          ri.packetAt = recvAt;
          ri.srvStamp = srvStamp;
          if (Number.isFinite(srvMs)) ri.srvMs = srvMs;
        }
        const ageSec = Math.max(0, (nowMs - ri.packetAt) / 1000);
        // Monotonic forward extrapolation (never pulls backward between packets!)
        if (ageSec < 0.85) {
          ri.predTime = Math.min(0.45, ri.predTime + safeDt * Math.exp(-2.1 * ageSec));
        }
        const targetX = Math.max(minX, Math.min(maxX, ri.tx + ri.vx * ri.predTime));
        const targetY = Math.max(minY, Math.min(maxY, ri.ty + ri.vy * ri.predTime));
        const targetZ = Math.max(minZ, Math.min(maxZ, ri.tz + ri.vz * ri.predTime));
        const targetYaw = ri.tyaw + ri.vyaw * ri.predTime;

        const prevX = ri.x, prevZ = ri.z;
        ri.x += (targetX - ri.x) * posAlpha;
        ri.y += (targetY - ri.y) * posAlpha;
        ri.z += (targetZ - ri.z) * posAlpha;
        ri.yaw += wrapAngleDelta(targetYaw - ri.yaw) * yawAlpha;
        ri.speed = Math.hypot(ri.x - prevX, ri.z - prevZ) / safeDt;
        ri.armCycle += safeDt * (ri.speed > 0.6 ? Math.min(13, 5 + ri.speed * 0.45) : 2.2);
        ri.wheelSpin += ri.speed * safeDt * 1.9;
      }
    }

    const keys = Object.keys(cacheObj);
    for (let i = 0; i < keys.length; i++) {
      if (nowMs - cacheObj[keys[i]].seenAt > 6000) {
        delete cacheObj[keys[i]];
      }
    }
  }

  function getRemotePlayers(excludeId) {
    return remotePlayers.filter(p => p.player_id !== excludeId);
  }

  function getOnlineCount() {
    return remotePlayers.length;
  }

  function getStatus() {
    const diag = getBridgeDiagnostic();
    const bridgeActive = useBridge();
    const configured = isConfigured();
    return {
      nativeBridge: hasBridge(),
      usingBridge: bridgeActive,
      configured: configured,
      connected: lastConnected,
      onlineCount: remotePlayers.length,
      error: lastError,
      keyKind: diag.keyKind || 'empty',
      configSource: bridgeActive ? 'bridge' : lastConfigSource
    };
  }

  return {
    isConfigured,
    isNativeBridge,
    getBrowserConfig,
    setBrowserConfig,
    clearBrowserConfig,
    startLoop,
    syncNow,
    fetchLeaderboard,
    fetchAllPlayers,
    fetchChat,
    sendChat,
    pushCloudSave,
    sendAdminGrant,
    fetchPendingGrants,
    markGrantClaimed,
    getRemotePlayers,
    getAllPlayers: () => allPlayers,
    getOnlineCount,
    getLeaderboard: () => leaderboard,
    getChatMessages: () => chatMessages,
    getStatus,
    stepRemoteInterp,
    on,
    _onNativeEvent
  };
})();
