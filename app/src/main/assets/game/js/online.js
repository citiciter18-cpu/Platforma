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
    chat: [],
    chatSent: [],
    cloudSave: []
  };

  let remotePlayers = [];
  let leaderboard = [];
  let chatMessages = [];
  let lastConnected = false;
  let lastError = null;
  let syncTimer = null;
  let chatTimer = null;
  let payloadProvider = null;

  function hasBridge() {
    return !!(window.AndroidBridge && typeof window.AndroidBridge.isSupabaseConfigured === 'function');
  }

  function isNativeBridge() {
    return hasBridge();
  }

  function normalizeUrl(raw) {
    const clean = String(raw || '').trim().replace(/\/+$/, '');
    if (!clean || clean.includes('YOUR_SUPABASE_URL')) return '';
    try {
      const u = new URL(clean);
      if (u.protocol !== 'https:') return '';
      return u.origin;
    } catch (e) {
      return '';
    }
  }

  function normalizeKey(raw) {
    const clean = String(raw || '').trim();
    if (!clean || clean.includes('YOUR_SUPABASE_ANON_KEY') || clean.length < 16) return '';
    return clean;
  }

  function readBrowserConfig() {
    let url = '';
    let key = '';
    try {
      url = normalizeUrl(localStorage.getItem(LS_URL));
      key = normalizeKey(localStorage.getItem(LS_KEY));
    } catch (e) {}

    // Allow optional one-time URL params (?sb_url=...&sb_key=...) in browser mode
    if ((!url || !key) && typeof window !== 'undefined' && window.location && window.location.search) {
      try {
        const sp = new URLSearchParams(window.location.search);
        const qUrl = normalizeUrl(sp.get('sb_url'));
        const qKey = normalizeKey(sp.get('sb_key'));
        if (qUrl && qKey) {
          url = qUrl;
          key = qKey;
          try {
            localStorage.setItem(LS_URL, url);
            localStorage.setItem(LS_KEY, key);
          } catch (e2) {}
        }
      } catch (e) {}
    }
    return { url, key };
  }

  function getBrowserConfig() {
    return readBrowserConfig();
  }

  function setBrowserConfig(rawUrl, rawKey) {
    const url = normalizeUrl(rawUrl);
    const key = normalizeKey(rawKey);
    if (!url) return { ok: false, msg: 'Укажите корректный https://...supabase.co URL' };
    if (!key) return { ok: false, msg: 'Укажите корректный Publishable / Anon ключ Supabase' };
    try {
      localStorage.setItem(LS_URL, url);
      localStorage.setItem(LS_KEY, key);
    } catch (e) {}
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
    try {
      localStorage.removeItem(LS_URL);
      localStorage.removeItem(LS_KEY);
    } catch (e) {}
    lastConnected = false;
    lastError = null;
    remotePlayers = [];
    if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
    if (chatTimer) { clearInterval(chatTimer); chatTimer = null; }
    emit('presence', { ok: false, configured: false, players: [], error: null });
  }

  function isConfigured() {
    if (hasBridge()) {
      try {
        return !!window.AndroidBridge.isSupabaseConfigured();
      } catch (e) {
        return false;
      }
    }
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
      lastConnected = !!data.ok;
      lastError = data.ok ? null : (data.error || 'offline');
      if (data.ok && Array.isArray(data.players)) {
        remotePlayers = data.players;
      }
      emit('presence', { ok: data.ok, configured: !!data.configured, players: remotePlayers, error: lastError });
    } else if (eventType === 'leaderboard') {
      if (data.ok && Array.isArray(data.leaders)) {
        leaderboard = data.leaders;
      }
      emit('leaderboard', { ok: data.ok, configured: !!data.configured, leaders: leaderboard, error: data.error || null });
    } else if (eventType === 'chat') {
      if (data.ok && Array.isArray(data.messages)) {
        chatMessages = data.messages.slice().reverse();
      }
      emit('chat', { ok: data.ok, configured: !!data.configured, messages: chatMessages, error: data.error || null });
    } else if (eventType === 'chatSent') {
      emit('chatSent', data);
    } else if (eventType === 'cloudSave') {
      emit('cloudSave', data);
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

  function browserSyncPresence(payload) {
    const cfg = readBrowserConfig();
    if (!cfg.url || !cfg.key || typeof fetch !== 'function') {
      _onNativeEvent('presence', { configured: false, ok: false, players: [] });
      return;
    }
    const allowedModes = { hub: 1, adopt: 1, ps99: 1 };
    const hexRe = /^#[0-9A-Fa-f]{6}$/;
    const body = {
      player_id: String(payload.playerId || '').trim().slice(0, 48),
      nickname: sanitizeText(payload.nickname, 20, 'Игрок'),
      game_mode: allowedModes[payload.gameMode] ? payload.gameMode : 'hub',
      x: Number.isFinite(payload.x) ? Math.max(-220, Math.min(220, payload.x)) : 0,
      y: Number.isFinite(payload.y) ? Math.max(-10, Math.min(120, payload.y)) : 0.25,
      z: Number.isFinite(payload.z) ? Math.max(-220, Math.min(220, payload.z)) : 22,
      yaw: Number.isFinite(payload.yaw) ? payload.yaw : 0,
      pet_id: sanitizeText(payload.petId, 32, 'starter_cat'),
      pet_neon: Math.max(0, Math.min(2, Number(payload.petNeon) || 0)),
      hero_outfit: hexRe.test(String(payload.heroOutfit || '')) ? payload.heroOutfit : '#38BDF8',
      hero_hat: sanitizeText(payload.heroHat, 24, 'none'),
      coins: Math.max(0, Math.floor(Number(payload.coins) || 0)),
      ps99_power: Math.max(0, Math.floor(Number(payload.ps99Power) || 1)),
      ps99_zone: Math.max(1, Math.min(10, Math.floor(Number(payload.ps99Zone) || 1))),
      updated_at: new Date().toISOString()
    };

    const upsertUrl = cfg.url + '/rest/v1/online_players?on_conflict=player_id';
    fetch(upsertUrl, {
      method: 'POST',
      headers: buildBrowserHeaders(cfg.key, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      }),
      body: JSON.stringify(body)
    })
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        const cutoff = new Date(Date.now() - 25000).toISOString();
        const selectUrl = cfg.url + '/rest/v1/online_players?select=player_id,nickname,game_mode,x,y,z,yaw,pet_id,pet_neon,hero_outfit,hero_hat,coins,ps99_power,ps99_zone,updated_at&updated_at=gte.' + encodeURIComponent(cutoff) + '&order=updated_at.desc&limit=30';
        return fetch(selectUrl, { headers: buildBrowserHeaders(cfg.key) });
      })
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        return resp.json();
      })
      .then(players => {
        _onNativeEvent('presence', { configured: true, ok: true, players: Array.isArray(players) ? players : [] });
      })
      .catch(err => {
        _onNativeEvent('presence', { configured: true, ok: false, error: (err && err.message) || 'network_error' });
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
    const allowedModes = { hub: 1, adopt: 1, ps99: 1 };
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

  function syncNow() {
    if (!isConfigured() || !payloadProvider) return;
    try {
      const payload = payloadProvider();
      if (!payload || !payload.playerId) return;
      if (hasBridge()) {
        window.AndroidBridge.supabaseSyncPresence(JSON.stringify(payload));
      } else {
        browserSyncPresence(payload);
      }
    } catch (e) {}
  }

  function fetchLeaderboard() {
    if (!isConfigured()) {
      emit('leaderboard', { ok: false, configured: false, leaders: [] });
      return;
    }
    try {
      if (hasBridge()) {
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
      if (hasBridge()) {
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
      if (hasBridge()) {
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
      if (hasBridge()) {
        window.AndroidBridge.supabasePushCloudSave(playerId, JSON.stringify(stateObj));
      } else {
        browserPushCloudSave(playerId, stateObj);
      }
    } catch (e) {}
  }

  function startLoop(getPayloadFn) {
    payloadProvider = getPayloadFn;
    if (syncTimer) clearInterval(syncTimer);
    if (chatTimer) clearInterval(chatTimer);
    if (!isConfigured()) return;

    syncNow();
    fetchLeaderboard();
    fetchChat();
    syncTimer = setInterval(syncNow, 2000);
    chatTimer = setInterval(fetchChat, 4500);
  }

  function getRemotePlayers(excludeId) {
    return remotePlayers.filter(p => p.player_id !== excludeId);
  }

  function getOnlineCount() {
    return remotePlayers.length;
  }

  function getStatus() {
    return {
      nativeBridge: hasBridge(),
      configured: isConfigured(),
      connected: lastConnected,
      onlineCount: remotePlayers.length,
      error: lastError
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
    fetchChat,
    sendChat,
    pushCloudSave,
    getRemotePlayers,
    getOnlineCount,
    getLeaderboard: () => leaderboard,
    getChatMessages: () => chatMessages,
    getStatus,
    on,
    _onNativeEvent
  };
})();
