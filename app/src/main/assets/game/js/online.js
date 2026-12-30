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
    grantSent: [],
    nickCheck: [],
    friends: [],
    friendAction: [],
    dmMessages: [],
    dmSent: [],
    marketListings: [],
    marketAction: [],
    marketPayouts: []
  };

  let remotePlayers = [];
  let allPlayers = [];
  let leaderboard = [];
  let chatMessages = [];
  let friendsList = [];
  let recentIncomingDms = [];
  let dmByFriend = {};
  let pendingNickResolver = null;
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

  function isBlockedHost(hostRaw) {
    const h = String(hostRaw || '').toLowerCase().trim().replace(/^\[|\]$/g, '');
    if (!h || h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h === '::1' || h === '0.0.0.0') return true;
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
    if (m) {
      const a = Number(m[1]), b = Number(m[2]);
      if (a === 127 || a === 10 || a === 0) return true;
      if (a === 169 && b === 254) return true;
      if (a === 192 && b === 168) return true;
      if (a === 172 && b >= 16 && b <= 31) return true;
      if (a === 100 && b >= 64 && b <= 127) return true;
    }
    return !h.includes('.');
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
      if (isBlockedHost(u.hostname)) return '';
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
    const cfg = readBrowserConfig();
    if (!cfg.url && hasBridge() && typeof window.AndroidBridge.getSavedSupabaseUrl === 'function') {
      try {
        const nativeUrl = normalizeUrl(window.AndroidBridge.getSavedSupabaseUrl());
        if (nativeUrl) return { url: nativeUrl, key: '' };
      } catch (e) {}
    }
    return cfg;
  }

  function setBrowserConfig(rawUrl, rawKey) {
    const url = normalizeUrl(rawUrl);
    const key = normalizeKey(rawKey);
    if (!url) return { ok: false, msg: 'Укажите корректный https://...supabase.co URL' };
    if (!key) return { ok: false, msg: 'Укажите корректный Publishable / Anon ключ Supabase' };
    if (key.startsWith('sb_secret_')) {
      return { ok: false, msg: 'Нужен Publishable (sb_publishable_...) или anon ключ, а не sb_secret_!' };
    }
    if (hasBridge() && typeof window.AndroidBridge.setSupabaseConfig === 'function') {
      try {
        const rawRes = window.AndroidBridge.setSupabaseConfig(url, key);
        const parsed = JSON.parse(rawRes || '{}');
        if (!parsed.ok) {
          return { ok: false, msg: parsed.msg || 'Некорректные данные Supabase' };
        }
        memBrowserConfig = { url, key };
        lastConfigSource = 'bridge';
        preferBrowserOverride = false;
        try {
          localStorage.setItem(LS_URL, url);
          localStorage.setItem(LS_KEY, key);
        } catch (e2) {}
        lastError = null;
        lastConnected = false;
        if (payloadProvider) {
          startLoop(payloadProvider);
        } else {
          fetchLeaderboard();
          fetchChat();
        }
        return { ok: true, msg: parsed.msg || 'Подключаемся к Supabase...' };
      } catch (e) {}
    }
    memBrowserConfig = { url, key };
    lastConfigSource = 'manual';
    try {
      localStorage.setItem(LS_URL, url);
      localStorage.setItem(LS_KEY, key);
    } catch (e) {}
    preferBrowserOverride = !hasBridge();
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
    if (hasBridge() && typeof window.AndroidBridge.clearSupabaseConfig === 'function') {
      try { window.AndroidBridge.clearSupabaseConfig(); } catch (e) {}
    }
    try {
      localStorage.removeItem(LS_URL);
      localStorage.removeItem(LS_KEY);
    } catch (e) {}
    preferBrowserOverride = false;
    lastConnected = false;
    lastError = null;
    remotePlayers = [];
    if (syncTimer) { clearTimeout(syncTimer); syncTimer = null; }
    if (chatTimer) { clearInterval(chatTimer); chatTimer = null; }
    if (leaderboardTimer) { clearInterval(leaderboardTimer); leaderboardTimer = null; }
    emit('presence', { ok: false, configured: false, players: [], error: null });
  }

  function syncStoredConfigToBridgeIfNeeded() {
    if (!hasBridge() || typeof window.AndroidBridge.setSupabaseConfig !== 'function') return;
    try {
      if (window.AndroidBridge.isSupabaseConfigured()) return;
      const cfg = readBrowserConfig();
      if (cfg.url && cfg.key && !cfg.key.startsWith('sb_secret_')) {
        window.AndroidBridge.setSupabaseConfig(cfg.url, cfg.key);
        preferBrowserOverride = false;
      }
    } catch (e) {}
  }

  function isConfigured() {
    syncStoredConfigToBridgeIfNeeded();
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
    } else if (eventType === 'nickCheck') {
      if (pendingNickResolver) {
        const fn = pendingNickResolver;
        pendingNickResolver = null;
        try { fn(data); } catch (e) {}
      }
      emit('nickCheck', data);
    } else if (eventType === 'friends') {
      if (data.ok && Array.isArray(data.friends)) {
        friendsList = data.friends;
      }
      if (data.ok && Array.isArray(data.recentIncomingDms)) {
        recentIncomingDms = data.recentIncomingDms;
      }
      emit('friends', {
        ok: !!data.ok,
        configured: !!data.configured,
        friends: friendsList,
        recentIncomingDms: recentIncomingDms,
        error: data.error || null
      });
    } else if (eventType === 'friendAction') {
      emit('friendAction', data);
    } else if (eventType === 'dmMessages') {
      if (data.ok && data.friendId && Array.isArray(data.messages)) {
        dmByFriend[data.friendId] = data.messages.slice().reverse();
      }
      emit('dmMessages', {
        ok: !!data.ok,
        configured: !!data.configured,
        friendId: data.friendId || '',
        messages: data.friendId ? (dmByFriend[data.friendId] || []) : [],
        error: data.error || null
      });
    } else if (eventType === 'dmSent') {
      emit('dmSent', data);
    } else if (eventType === 'marketListings') {
      emit('marketListings', {
        ok: !!data.ok,
        configured: !!data.configured,
        listings: Array.isArray(data.listings) ? data.listings : [],
        myListings: Array.isArray(data.myListings) ? data.myListings : [],
        history: Array.isArray(data.history) ? data.history : [],
        error: data.error || null
      });
    } else if (eventType === 'marketAction') {
      emit('marketAction', data);
    } else if (eventType === 'marketPayouts') {
      emit('marketPayouts', {
        ok: !!data.ok,
        configured: !!data.configured,
        payouts: Array.isArray(data.payouts) ? data.payouts : [],
        error: data.error || null
      });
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
    const allowedModes = { hub: 1, adopt: 1, ps99: 1, gorilla: 1, drive: 1, mmorpg: 1, acestrike: 1, minecraft: 1 };
    const hexRe = /^#[0-9A-Fa-f]{6}$/;
    const round2 = v => Math.round(v * 100) / 100;
    const body = {
      player_id: String(payload.playerId || '').trim().slice(0, 48),
      nickname: sanitizeText(payload.nickname, 20, 'Игрок'),
      game_mode: allowedModes[payload.gameMode] ? payload.gameMode : 'hub',
      x: Number.isFinite(payload.x) ? round2(Math.max(-340, Math.min(340, payload.x))) : 0,
      y: Number.isFinite(payload.y) ? round2(Math.max(-10, Math.min(140, payload.y))) : 0.25,
      z: Number.isFinite(payload.z) ? round2(Math.max(-340, Math.min(340, payload.z))) : 22,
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

    const sendUpsert = payloadBody => fetchWithTimeout(upsertUrl, {
      method: 'POST',
      headers: buildBrowserHeaders(cfg.key, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal'
      }),
      body: JSON.stringify(payloadBody)
    }, 5000);

    const postPromise = sendUpsert(body).then(resp => {
      if (resp.status === 400 && body.game_mode !== 'hub') {
        return sendUpsert(Object.assign({}, body, { game_mode: 'hub' })).then(r2 => {
          if (!r2.ok) throw new Error('http_' + r2.status);
          return true;
        });
      }
      if (!resp.ok) throw new Error('http_' + resp.status);
      return true;
    });

    const getPromise = fetchWithTimeout(selectUrl, {
      headers: buildBrowserHeaders(cfg.key)
    }, 5000).then(resp => {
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
    const allowedModes = { hub: 1, adopt: 1, ps99: 1, gorilla: 1, drive: 1, mmorpg: 1, acestrike: 1, minecraft: 1 };
    const body = {
      player_id: String(playerId || '').trim().slice(0, 48),
      nickname: sanitizeText(nickname, 20, 'Игрок'),
      game_mode: allowedModes[gameMode] ? gameMode : 'hub',
      message: sanitizeText(message, 120, '')
    };
    const postChat = b => fetch(cfg.url + '/rest/v1/online_chat', {
      method: 'POST',
      headers: buildBrowserHeaders(cfg.key, {
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      }),
      body: JSON.stringify(b)
    });
    postChat(body)
      .then(resp => {
        if (resp.status === 400 && body.game_mode !== 'hub') {
          return postChat(Object.assign({}, body, { game_mode: 'hub' })).then(r2 => {
            if (!r2.ok) throw new Error('http_' + r2.status);
          });
        }
        if (!resp.ok) throw new Error('http_' + resp.status);
      })
      .then(() => {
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

  function sanitizeId(raw) {
    const clean = String(raw || '').trim();
    return /^[a-zA-Z0-9_-]{6,48}$/.test(clean) ? clean : '';
  }

  function browserCheckNicknameAvailable(playerId, nickname) {
    const cfg = readBrowserConfig();
    const cleanNick = sanitizeText(nickname, 20, '');
    if (cleanNick.length < 2) {
      _onNativeEvent('nickCheck', { configured: !!cfg.url, ok: false, available: false, error: 'nick_too_short', nickname: cleanNick });
      return;
    }
    if (!cfg.url || !cfg.key || typeof fetch !== 'function') {
      _onNativeEvent('nickCheck', { configured: false, ok: false, available: false, error: 'not_configured', nickname: cleanNick });
      return;
    }
    const filterNick = cleanNick.replace(/[%*]/g, '');
    const url = cfg.url + '/rest/v1/online_players?select=player_id,nickname&nickname=ilike.' + encodeURIComponent(filterNick) + '&limit=25';
    fetchWithTimeout(url, { headers: buildBrowserHeaders(cfg.key) }, 5000)
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        return resp.json();
      })
      .then(arr => {
        const lowerTarget = cleanNick.toLowerCase();
        let conflictPlayerId = '';
        if (Array.isArray(arr)) {
          for (let i = 0; i < arr.length; i++) {
            const r = arr[i];
            if (!r) continue;
            const rn = String(r.nickname || '').trim().toLowerCase();
            if (rn === lowerTarget && r.player_id && r.player_id !== playerId) {
              conflictPlayerId = r.player_id;
              break;
            }
          }
        }
        _onNativeEvent('nickCheck', {
          configured: true,
          ok: true,
          available: !conflictPlayerId,
          conflictPlayerId: conflictPlayerId,
          nickname: cleanNick
        });
      })
      .catch(err => {
        _onNativeEvent('nickCheck', { configured: true, ok: false, available: false, error: (err && err.message) || 'network_error', nickname: cleanNick });
      });
  }

  function browserFetchFriends(playerId) {
    const cfg = readBrowserConfig();
    const pid = sanitizeId(playerId);
    if (!cfg.url || !cfg.key || !pid || typeof fetch !== 'function') {
      _onNativeEvent('friends', { configured: false, ok: false, friends: [] });
      return;
    }
    const fUrl = cfg.url + '/rest/v1/player_friends?select=id,requester_id,target_id,requester_nick,target_nick,status,created_at,updated_at&or=' +
      encodeURIComponent(`(requester_id.eq.${pid},target_id.eq.${pid})`) + '&order=updated_at.desc&limit=100';
    const dUrl = cfg.url + '/rest/v1/private_messages?select=id,sender_id,sender_nick,created_at&receiver_id=eq.' +
      encodeURIComponent(pid) + '&order=created_at.desc&limit=30';

    Promise.all([
      fetchWithTimeout(fUrl, { headers: buildBrowserHeaders(cfg.key) }, 5000).then(r => { if (!r.ok) throw new Error('http_' + r.status); return r.json(); }),
      fetchWithTimeout(dUrl, { headers: buildBrowserHeaders(cfg.key) }, 5000).then(r => r.ok ? r.json() : []).catch(() => [])
    ])
      .then(([friends, recent]) => {
        _onNativeEvent('friends', {
          configured: true,
          ok: true,
          friends: Array.isArray(friends) ? friends : [],
          recentIncomingDms: Array.isArray(recent) ? recent : []
        });
      })
      .catch(err => {
        _onNativeEvent('friends', { configured: true, ok: false, error: (err && err.message) || 'network_error' });
      });
  }

  async function browserSendFriendRequest(requesterId, requesterNick, queryRaw) {
    const cfg = readBrowserConfig();
    const reqId = sanitizeId(requesterId);
    if (!cfg.url || !cfg.key || !reqId || typeof fetch !== 'function') {
      _onNativeEvent('friendAction', { configured: false, ok: false, error: 'not_configured' });
      return;
    }
    const reqNick = sanitizeText(requesterNick, 20, 'Игрок');
    const query = sanitizeText(queryRaw, 48, '');
    if (query.length < 2) {
      _onNativeEvent('friendAction', { configured: true, ok: false, error: 'empty_query' });
      return;
    }
    try {
      let targetId = '';
      let targetNick = '';
      const maybeId = sanitizeId(query);
      if (maybeId) {
        const idUrl = cfg.url + '/rest/v1/online_players?select=player_id,nickname&player_id=eq.' + encodeURIComponent(maybeId) + '&limit=1';
        const r = await fetchWithTimeout(idUrl, { headers: buildBrowserHeaders(cfg.key) }, 5000);
        if (r.ok) {
          const arr = await r.json();
          if (Array.isArray(arr) && arr.length > 0) {
            targetId = arr[0].player_id || '';
            targetNick = arr[0].nickname || 'Игрок';
          }
        }
      }
      if (!targetId) {
        const cleanNick = query.slice(0, 20).replace(/[%*]/g, '');
        const nUrl = cfg.url + '/rest/v1/online_players?select=player_id,nickname&nickname=ilike.' + encodeURIComponent(cleanNick) + '&limit=20';
        const r = await fetchWithTimeout(nUrl, { headers: buildBrowserHeaders(cfg.key) }, 5000);
        if (!r.ok) throw new Error('http_' + r.status);
        const arr = await r.json();
        const lowerQ = cleanNick.toLowerCase();
        if (Array.isArray(arr)) {
          for (let i = 0; i < arr.length; i++) {
            const rn = String(arr[i].nickname || '').trim();
            if (rn.toLowerCase() === lowerQ) {
              targetId = arr[i].player_id || '';
              targetNick = rn;
              break;
            }
          }
        }
      }
      if (!targetId) {
        _onNativeEvent('friendAction', { configured: true, ok: false, error: 'player_not_found' });
        return;
      }
      if (targetId === reqId) {
        _onNativeEvent('friendAction', { configured: true, ok: false, error: 'self_friend' });
        return;
      }

      const chkUrl = cfg.url + '/rest/v1/player_friends?select=id,requester_id,target_id,status&or=' +
        encodeURIComponent(`(and(requester_id.eq.${reqId},target_id.eq.${targetId}),and(requester_id.eq.${targetId},target_id.eq.${reqId}))`) + '&limit=2';
      const chkResp = await fetchWithTimeout(chkUrl, { headers: buildBrowserHeaders(cfg.key) }, 5000);
      if (!chkResp.ok) throw new Error('http_' + chkResp.status);
      const existing = await chkResp.json();
      if (Array.isArray(existing) && existing.length > 0) {
        const rel = existing[0];
        if (rel.status === 'accepted') {
          _onNativeEvent('friendAction', { configured: true, ok: false, error: 'already_friends' });
          return;
        }
        if (rel.requester_id === reqId) {
          _onNativeEvent('friendAction', { configured: true, ok: false, error: 'already_sent' });
          return;
        }
        const pResp = await fetchWithTimeout(cfg.url + '/rest/v1/player_friends?id=eq.' + encodeURIComponent(String(rel.id)), {
          method: 'PATCH',
          headers: buildBrowserHeaders(cfg.key, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
          body: JSON.stringify({ status: 'accepted', updated_at: new Date().toISOString() })
        }, 5000);
        if (!pResp.ok) throw new Error('http_' + pResp.status);
        _onNativeEvent('friendAction', { configured: true, ok: true, action: 'accepted', targetId, targetNick });
        browserFetchFriends(reqId);
        return;
      }

      const insResp = await fetchWithTimeout(cfg.url + '/rest/v1/player_friends', {
        method: 'POST',
        headers: buildBrowserHeaders(cfg.key, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify({
          requester_id: reqId,
          target_id: targetId,
          requester_nick: reqNick,
          target_nick: targetNick || 'Игрок',
          status: 'pending',
          updated_at: new Date().toISOString()
        })
      }, 5000);
      if (!insResp.ok) throw new Error('http_' + insResp.status);
      _onNativeEvent('friendAction', { configured: true, ok: true, action: 'sent', targetId, targetNick });
      browserFetchFriends(reqId);
    } catch (err) {
      _onNativeEvent('friendAction', { configured: true, ok: false, error: (err && err.message) || 'network_error' });
    }
  }

  function browserRespondFriendRequest(requestId, playerId, accept) {
    const cfg = readBrowserConfig();
    const pid = sanitizeId(playerId);
    const rid = Number(requestId);
    if (!cfg.url || !cfg.key || !pid || !rid || typeof fetch !== 'function') {
      _onNativeEvent('friendAction', { configured: false, ok: false, error: 'invalid_request' });
      return;
    }
    const url = cfg.url + '/rest/v1/player_friends?id=eq.' + encodeURIComponent(String(rid)) +
      '&or=' + encodeURIComponent(`(requester_id.eq.${pid},target_id.eq.${pid})`);
    const opts = accept
      ? {
          method: 'PATCH',
          headers: buildBrowserHeaders(cfg.key, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
          body: JSON.stringify({ status: 'accepted', updated_at: new Date().toISOString() })
        }
      : {
          method: 'DELETE',
          headers: buildBrowserHeaders(cfg.key, { Prefer: 'return=minimal' })
        };
    fetchWithTimeout(url, opts, 5000)
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        _onNativeEvent('friendAction', { configured: true, ok: true, action: accept ? 'accepted' : 'removed', requestId: rid });
        browserFetchFriends(pid);
      })
      .catch(err => {
        _onNativeEvent('friendAction', { configured: true, ok: false, error: (err && err.message) || 'network_error' });
      });
  }

  function browserFetchPrivateMessages(playerId, friendId) {
    const cfg = readBrowserConfig();
    const pid = sanitizeId(playerId);
    const fid = sanitizeId(friendId);
    if (!cfg.url || !cfg.key || !pid || !fid || typeof fetch !== 'function') {
      _onNativeEvent('dmMessages', { configured: false, ok: false, friendId: fid || '', messages: [] });
      return;
    }
    const url = cfg.url + '/rest/v1/private_messages?select=id,sender_id,receiver_id,sender_nick,message,created_at&or=' +
      encodeURIComponent(`(and(sender_id.eq.${pid},receiver_id.eq.${fid}),and(sender_id.eq.${fid},receiver_id.eq.${pid}))`) +
      '&order=created_at.desc&limit=60';
    fetchWithTimeout(url, { headers: buildBrowserHeaders(cfg.key) }, 5000)
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        return resp.json();
      })
      .then(arr => {
        _onNativeEvent('dmMessages', { configured: true, ok: true, friendId: fid, messages: Array.isArray(arr) ? arr : [] });
      })
      .catch(err => {
        _onNativeEvent('dmMessages', { configured: true, ok: false, friendId: fid, error: (err && err.message) || 'network_error' });
      });
  }

  function browserSendPrivateMessage(senderId, senderNick, receiverId, message) {
    const cfg = readBrowserConfig();
    const sid = sanitizeId(senderId);
    const rid = sanitizeId(receiverId);
    const msg = sanitizeText(message, 200, '');
    if (!cfg.url || !cfg.key || !sid || !rid || !msg || typeof fetch !== 'function') {
      _onNativeEvent('dmSent', { configured: !!cfg.url, ok: false, error: msg ? 'not_configured' : 'empty_message' });
      return;
    }
    const body = {
      sender_id: sid,
      receiver_id: rid,
      sender_nick: sanitizeText(senderNick, 20, 'Игрок'),
      message: msg
    };
    fetchWithTimeout(cfg.url + '/rest/v1/private_messages', {
      method: 'POST',
      headers: buildBrowserHeaders(cfg.key, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
      body: JSON.stringify(body)
    }, 5000)
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        _onNativeEvent('dmSent', { configured: true, ok: true, friendId: rid });
        browserFetchPrivateMessages(sid, rid);
      })
      .catch(err => {
        _onNativeEvent('dmSent', { configured: true, ok: false, error: (err && err.message) || 'network_error' });
      });
  }

  function browserFetchMarket(playerId) {
    const cfg = readBrowserConfig();
    const pid = sanitizeId(playerId);
    if (!cfg.url || !cfg.key || typeof fetch !== 'function') {
      _onNativeEvent('marketListings', { configured: false, ok: false, listings: [], myListings: [], history: [] });
      return;
    }
    const cols = 'id,seller_id,seller_nick,item_kind,item_id,extra_id,price_aisiki,status,buyer_id,buyer_nick,seller_claimed,created_at,sold_at';
    const actUrl = cfg.url + '/rest/v1/acestrike_market?select=' + cols + '&status=eq.active&order=created_at.desc&limit=120';
    const mineUrl = pid
      ? (cfg.url + '/rest/v1/acestrike_market?select=' + cols + '&or=' + encodeURIComponent(`(seller_id.eq.${pid},buyer_id.eq.${pid})`) + '&order=created_at.desc&limit=80')
      : null;

    Promise.all([
      fetchWithTimeout(actUrl, { headers: buildBrowserHeaders(cfg.key) }, 6000).then(r => { if (!r.ok) throw new Error('http_' + r.status); return r.json(); }),
      mineUrl
        ? fetchWithTimeout(mineUrl, { headers: buildBrowserHeaders(cfg.key) }, 6000).then(r => r.ok ? r.json() : []).catch(() => [])
        : Promise.resolve([])
    ])
      .then(([activeArr, mineArr]) => {
        const myListings = [];
        const history = [];
        if (Array.isArray(mineArr)) {
          mineArr.forEach(row => {
            if (!row) return;
            if (row.seller_id === pid && row.status === 'active') myListings.push(row);
            else if (row.status === 'sold' || row.status === 'cancelled') history.push(row);
          });
        }
        _onNativeEvent('marketListings', {
          configured: true,
          ok: true,
          listings: Array.isArray(activeArr) ? activeArr : [],
          myListings,
          history
        });
      })
      .catch(err => {
        _onNativeEvent('marketListings', { configured: true, ok: false, listings: [], myListings: [], history: [], error: (err && err.message) || 'network_error' });
      });
  }

  function browserCreateMarketListing(sellerId, sellerNick, itemKind, itemId, extraId, priceAisiki) {
    const cfg = readBrowserConfig();
    const sid = sanitizeId(sellerId);
    if (!cfg.url || !cfg.key || !sid || typeof fetch !== 'function') {
      _onNativeEvent('marketAction', { configured: !!cfg.url, ok: false, action: 'list', error: 'not_configured' });
      return;
    }
    const price = Math.max(1, Math.min(1000000, Math.floor(Number(priceAisiki) || 1)));
    const body = {
      seller_id: sid,
      seller_nick: sanitizeText(sellerNick, 20, 'Игрок'),
      item_kind: sanitizeText(itemKind, 24, ''),
      item_id: sanitizeText(itemId, 48, ''),
      extra_id: sanitizeText(extraId || '', 48, ''),
      price_aisiki: price,
      status: 'active',
      seller_claimed: false
    };
    fetchWithTimeout(cfg.url + '/rest/v1/acestrike_market', {
      method: 'POST',
      headers: buildBrowserHeaders(cfg.key, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
      body: JSON.stringify(body)
    }, 6000)
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        return resp.json();
      })
      .then(arr => {
        const row = Array.isArray(arr) && arr.length ? arr[0] : body;
        _onNativeEvent('marketAction', { configured: true, ok: true, action: 'listed', listing: row });
        browserFetchMarket(sid);
      })
      .catch(err => {
        _onNativeEvent('marketAction', { configured: true, ok: false, action: 'list', error: (err && err.message) || 'network_error' });
      });
  }

  function browserBuyMarketListing(listingId, buyerId, buyerNick) {
    const cfg = readBrowserConfig();
    const bid = sanitizeId(buyerId);
    const lid = Number(listingId);
    if (!cfg.url || !cfg.key || !bid || !lid || typeof fetch !== 'function') {
      _onNativeEvent('marketAction', { configured: !!cfg.url, ok: false, action: 'buy', listingId: lid, error: 'not_configured' });
      return;
    }
    const url = cfg.url + '/rest/v1/acestrike_market?id=eq.' + encodeURIComponent(String(lid)) +
      '&status=eq.active&seller_id=neq.' + encodeURIComponent(bid);
    fetchWithTimeout(url, {
      method: 'PATCH',
      headers: buildBrowserHeaders(cfg.key, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
      body: JSON.stringify({
        status: 'sold',
        buyer_id: bid,
        buyer_nick: sanitizeText(buyerNick, 20, 'Игрок'),
        sold_at: new Date().toISOString()
      })
    }, 6000)
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        return resp.json();
      })
      .then(arr => {
        if (!Array.isArray(arr) || arr.length === 0) {
          _onNativeEvent('marketAction', { configured: true, ok: false, action: 'buy', listingId: lid, error: 'already_sold' });
        } else {
          _onNativeEvent('marketAction', { configured: true, ok: true, action: 'bought', listing: arr[0] });
        }
        browserFetchMarket(bid);
      })
      .catch(err => {
        _onNativeEvent('marketAction', { configured: true, ok: false, action: 'buy', listingId: lid, error: (err && err.message) || 'network_error' });
      });
  }

  function browserCancelMarketListing(listingId, sellerId) {
    const cfg = readBrowserConfig();
    const sid = sanitizeId(sellerId);
    const lid = Number(listingId);
    if (!cfg.url || !cfg.key || !sid || !lid || typeof fetch !== 'function') {
      _onNativeEvent('marketAction', { configured: !!cfg.url, ok: false, action: 'cancel', listingId: lid, error: 'not_configured' });
      return;
    }
    const url = cfg.url + '/rest/v1/acestrike_market?id=eq.' + encodeURIComponent(String(lid)) +
      '&seller_id=eq.' + encodeURIComponent(sid) + '&status=eq.active';
    fetchWithTimeout(url, {
      method: 'PATCH',
      headers: buildBrowserHeaders(cfg.key, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
      body: JSON.stringify({ status: 'cancelled' })
    }, 6000)
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        return resp.json();
      })
      .then(arr => {
        if (!Array.isArray(arr) || arr.length === 0) {
          _onNativeEvent('marketAction', { configured: true, ok: false, action: 'cancel', listingId: lid, error: 'not_active' });
        } else {
          _onNativeEvent('marketAction', { configured: true, ok: true, action: 'cancelled', listing: arr[0] });
        }
        browserFetchMarket(sid);
      })
      .catch(err => {
        _onNativeEvent('marketAction', { configured: true, ok: false, action: 'cancel', listingId: lid, error: (err && err.message) || 'network_error' });
      });
  }

  function browserClaimMarketPayouts(sellerId) {
    const cfg = readBrowserConfig();
    const sid = sanitizeId(sellerId);
    if (!cfg.url || !cfg.key || !sid || typeof fetch !== 'function') {
      _onNativeEvent('marketPayouts', { configured: false, ok: false, payouts: [] });
      return;
    }
    const url = cfg.url + '/rest/v1/acestrike_market?seller_id=eq.' + encodeURIComponent(sid) +
      '&status=eq.sold&seller_claimed=eq.false';
    fetchWithTimeout(url, {
      method: 'PATCH',
      headers: buildBrowserHeaders(cfg.key, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
      body: JSON.stringify({ seller_claimed: true })
    }, 6000)
      .then(resp => {
        if (!resp.ok) throw new Error('http_' + resp.status);
        return resp.json();
      })
      .then(arr => {
        _onNativeEvent('marketPayouts', { configured: true, ok: true, payouts: Array.isArray(arr) ? arr : [] });
      })
      .catch(err => {
        _onNativeEvent('marketPayouts', { configured: true, ok: false, payouts: [], error: (err && err.message) || 'network_error' });
      });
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

  function checkNicknameAvailable(playerId, nickname) {
    return new Promise(resolve => {
      if (!isConfigured()) {
        resolve({ configured: false, ok: false, available: false, error: 'not_configured', nickname });
        return;
      }
      pendingNickResolver = resolve;
      setTimeout(() => {
        if (pendingNickResolver === resolve) {
          pendingNickResolver = null;
          resolve({ configured: true, ok: false, available: false, error: 'timeout', nickname });
        }
      }, 6500);
      try {
        if (useBridge() && typeof window.AndroidBridge.supabaseCheckNicknameAvailable === 'function') {
          window.AndroidBridge.supabaseCheckNicknameAvailable(String(playerId || ''), String(nickname || ''));
        } else {
          browserCheckNicknameAvailable(playerId, nickname);
        }
      } catch (e) {
        if (pendingNickResolver === resolve) pendingNickResolver = null;
        resolve({ configured: true, ok: false, available: false, error: 'error', nickname });
      }
    });
  }

  function fetchFriends(playerId) {
    if (!isConfigured() || !playerId) {
      emit('friends', { ok: false, configured: false, friends: [] });
      return;
    }
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseFetchFriends === 'function') {
        window.AndroidBridge.supabaseFetchFriends(String(playerId));
      } else {
        browserFetchFriends(playerId);
      }
    } catch (e) {}
  }

  function sendFriendRequest(requesterId, requesterNick, targetIdOrNick) {
    const q = String(targetIdOrNick || '').trim();
    if (q.length < 2) return { ok: false, msg: 'Введи ID игрока или его никнейм!' };
    if (!isConfigured()) return { ok: false, msg: 'Сначала подключи Supabase!' };
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseSendFriendRequest === 'function') {
        window.AndroidBridge.supabaseSendFriendRequest(String(requesterId || ''), String(requesterNick || 'Игрок'), q);
      } else {
        browserSendFriendRequest(requesterId, requesterNick, q);
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, msg: 'Ошибка отправки заявки' };
    }
  }

  function respondFriendRequest(requestId, playerId, accept) {
    if (!isConfigured() || !requestId || !playerId) return;
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseRespondFriendRequest === 'function') {
        window.AndroidBridge.supabaseRespondFriendRequest(Number(requestId), String(playerId), !!accept);
      } else {
        browserRespondFriendRequest(requestId, playerId, !!accept);
      }
    } catch (e) {}
  }

  function fetchPrivateMessages(playerId, friendId) {
    if (!isConfigured() || !playerId || !friendId) return;
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseFetchPrivateMessages === 'function') {
        window.AndroidBridge.supabaseFetchPrivateMessages(String(playerId), String(friendId));
      } else {
        browserFetchPrivateMessages(playerId, friendId);
      }
    } catch (e) {}
  }

  function sendPrivateMessage(senderId, senderNick, receiverId, message) {
    const clean = String(message || '').trim().slice(0, 200);
    if (!clean) return { ok: false, msg: 'Введи сообщение!' };
    if (!isConfigured()) return { ok: false, msg: 'Сначала подключи Supabase!' };
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseSendPrivateMessage === 'function') {
        window.AndroidBridge.supabaseSendPrivateMessage(String(senderId || ''), String(senderNick || 'Игрок'), String(receiverId || ''), clean);
      } else {
        browserSendPrivateMessage(senderId, senderNick, receiverId, clean);
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, msg: 'Ошибка отправки ЛС' };
    }
  }


  /* ==================== LOCAL MARKET FALLBACK (без Supabase) ==================== */
  const LOCAL_MKT_KEY = 'acestrike_market_local_v1';
  function localMktLoad() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_MKT_KEY) || 'null');
      if (raw && Array.isArray(raw.listings)) return raw;
    } catch (e) {}
    return null;
  }
  function localMktSave(data) { try { localStorage.setItem(LOCAL_MKT_KEY, JSON.stringify(data)); } catch (e) {} }
  function localMktSeeds() {
    const D = window.AceStrikeData;
    const out = [];
    const now = Date.now();
    const sellers = [['bot_seller_1', 'ShadowFox'], ['bot_seller_2', 'NoScope_Nik'], ['bot_seller_3', 'LadyViper'], ['bot_seller_4', 'xX_Sniper_Xx'], ['bot_seller_5', 'DarkWolf']];
    const push = (kind, itemId, extraId, price, si, daysAgo) => {
      if (!itemId) return;
      const s = sellers[si % sellers.length];
      out.push({
        id: 'seed_' + out.length, seller_id: s[0], seller_nick: s[1],
        item_kind: kind, item_id: itemId, extra_id: extraId || '',
        price_aisiki: price, status: 'active', buyer_id: '', buyer_nick: '',
        seller_claimed: false, created_at: new Date(now - daysAgo * 86400000).toISOString(), sold_at: null
      });
    };
    try {
      if (D) {
        const pick = (arr, i) => (Array.isArray(arr) && arr.length) ? arr[Math.min(i, arr.length - 1)] : null;
        const kKukri = pick(D.KNIVES, 2), kKara = pick(D.KNIVES, 4), kFly = pick(D.KNIVES, 5);
        if (kKukri) push('knife', kKukri.id, kKukri.defaultFinish, 650, 0, 2);
        if (kKara) push('knife', kKara.id, kKara.defaultFinish, 1400, 2, 5);
        if (kFly) push('knife', kFly.id, kFly.defaultFinish, 2200, 4, 1);
        const skA = pick(D.WEAPON_SKINS, 2), skB = pick(D.WEAPON_SKINS, 5), skC = pick(D.WEAPON_SKINS, 8);
        if (skA) push('weaponSkin', skA.id, 'ak47', 420, 1, 3);
        if (skB) push('weaponSkin', skB.id, 'awp', 890, 3, 6);
        if (skC) push('weaponSkin', skC.id, 'deagle', 260, 0, 8);
        const glA = pick(D.GLOVE_SKINS, 1), glB = pick(D.GLOVE_SKINS, 99);
        if (glA) push('glove', glA.id, '', 1750, 2, 4);
        if (glB && glB !== glA) push('glove', glB.id, '', 980, 4, 7);
        const gsA = pick(D.GRENADE_SKINS, 1);
        if (gsA) push('grenadeSkin', gsA.id, '', 340, 1, 2);
        const chA = pick(D.CHARACTER_SKINS, 1), chB = pick(D.CHARACTER_SKINS, 99);
        if (chA) push('char', chA.id, '', 560, 3, 3);
        if (chB && chB !== chA) push('char', chB.id, '', 760, 0, 9);
      }
    } catch (e) {}
    if (!out.length) {
      push('knife', 'knf_flip', 'violet_crystal', 900, 0, 2);
      push('knife', 'knf_karambit', 'crimson_fade', 1800, 1, 4);
    }
    return out;
  }
  function localMktData() {
    let d = localMktLoad();
    if (!d || !Array.isArray(d.listings) || !d.listings.length) {
      d = { listings: localMktSeeds() };
      localMktSave(d);
    }
    return d;
  }
  function localMktEmitListings(pid) {
    const d = localMktData();
    const sid = sanitizeId(pid);
    const active = d.listings.filter(r => r.status === 'active');
    const myListings = [];
    const history = [];
    if (sid) {
      d.listings.forEach(r => {
        if (String(r.seller_id) === String(sid) && r.status === 'active') myListings.push(r);
        else if ((String(r.seller_id) === String(sid) || String(r.buyer_id) === String(sid)) && (r.status === 'sold' || r.status === 'cancelled')) history.push(r);
      });
    }
    emit('marketListings', { configured: false, local: true, ok: true, listings: active, myListings, history });
  }
  function localMktCreate(sellerId, sellerNick, itemKind, itemId, extraId, priceAisiki) {
    const sid = sanitizeId(sellerId);
    if (!sid || !itemKind || !itemId) { emit('marketAction', { ok: false, action: 'list', error: 'Некорректный лот.' }); return; }
    const d = localMktData();
    const row = {
      id: 'local_' + Date.now() + '_' + Math.floor(Math.random() * 1000000),
      seller_id: sid, seller_nick: sanitizeText(sellerNick, 20, 'Игрок'),
      item_kind: itemKind, item_id: itemId, extra_id: extraId || '',
      price_aisiki: Math.max(1, Math.min(1000000, Math.floor(Number(priceAisiki) || 1))),
      status: 'active', buyer_id: '', buyer_nick: '', seller_claimed: false,
      created_at: new Date().toISOString(), sold_at: null
    };
    d.listings.unshift(row);
    localMktSave(d);
    emit('marketAction', { configured: false, local: true, ok: true, action: 'listed', listing: row });
  }
  function localMktBuy(listingId, buyerId, buyerNick) {
    const bid = sanitizeId(buyerId);
    const d = localMktData();
    const row = d.listings.find(r => String(r.id) === String(listingId) && r.status === 'active');
    if (!row || !bid) { emit('marketAction', { ok: false, action: 'buy', error: 'Лот уже продан или недоступен.' }); return; }
    if (String(row.seller_id) === String(bid)) { emit('marketAction', { ok: false, action: 'buy', error: 'Нельзя купить собственный лот.' }); return; }
    row.status = 'sold'; row.buyer_id = bid; row.buyer_nick = sanitizeText(buyerNick, 20, 'Игрок');
    row.sold_at = new Date().toISOString(); row.seller_claimed = false;
    localMktSave(d);
    emit('marketAction', { configured: false, local: true, ok: true, action: 'bought', listing: row });
  }
  function localMktCancel(listingId, sellerId) {
    const sid = sanitizeId(sellerId);
    const d = localMktData();
    const row = d.listings.find(r => String(r.id) === String(listingId) && r.status === 'active' && String(r.seller_id) === String(sid));
    if (!row) { emit('marketAction', { ok: false, action: 'cancel', error: 'Лот не найден.' }); return; }
    row.status = 'cancelled';
    localMktSave(d);
    emit('marketAction', { configured: false, local: true, ok: true, action: 'cancelled', listing: row });
  }
  function localMktClaim(sellerId) {
    const sid = sanitizeId(sellerId);
    if (!sid) return;
    const d = localMktData();
    const payouts = [];
    d.listings.forEach(r => {
      if (r.status === 'sold' && String(r.seller_id) === String(sid) && !r.seller_claimed) {
        payouts.push({ id: r.id, price_aisiki: r.price_aisiki });
        r.seller_claimed = true;
      }
    });
    if (payouts.length) {
      localMktSave(d);
      emit('marketPayouts', { configured: false, local: true, ok: true, payouts });
    }
  }
  function isMarketLocal() { return true; }

  function fetchMarketListings(playerId) {
    if (!isConfigured()) {
      localMktEmitListings(playerId);
      return;
    }
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseFetchMarket === 'function') {
        window.AndroidBridge.supabaseFetchMarket(String(playerId || ''));
      } else {
        browserFetchMarket(playerId);
      }
    } catch (e) {}
  }

  function createMarketListing(sellerId, sellerNick, itemKind, itemId, extraId, priceAisiki) {
    if (!isConfigured()) { localMktCreate(sellerId, sellerNick, itemKind, itemId, extraId, priceAisiki); return { ok: true }; }
    const price = Math.max(1, Math.min(1000000, Math.floor(Number(priceAisiki) || 0)));
    if (!price || price < 1) return { ok: false, msg: 'Укажи цену в Айсиках!' };
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseCreateMarketListing === 'function') {
        window.AndroidBridge.supabaseCreateMarketListing(
          String(sellerId || ''),
          String(sellerNick || 'Игрок'),
          String(itemKind || ''),
          String(itemId || ''),
          String(extraId || ''),
          price
        );
      } else {
        browserCreateMarketListing(sellerId, sellerNick, itemKind, itemId, extraId || '', price);
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, msg: 'Ошибка публикации лота' };
    }
  }

  function buyMarketListing(listingId, buyerId, buyerNick) {
    if (!isConfigured()) { localMktBuy(listingId, buyerId, buyerNick); return { ok: true }; }
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseBuyMarketListing === 'function') {
        window.AndroidBridge.supabaseBuyMarketListing(Number(listingId), String(buyerId || ''), String(buyerNick || 'Игрок'));
      } else {
        browserBuyMarketListing(listingId, buyerId, buyerNick);
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, msg: 'Ошибка покупки лота' };
    }
  }

  function cancelMarketListing(listingId, sellerId) {
    if (!isConfigured()) { localMktCancel(listingId, sellerId); return { ok: true }; }
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseCancelMarketListing === 'function') {
        window.AndroidBridge.supabaseCancelMarketListing(Number(listingId), String(sellerId || ''));
      } else {
        browserCancelMarketListing(listingId, sellerId);
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, msg: 'Ошибка снятия лота' };
    }
  }

  function claimMarketPayouts(sellerId) {
    if (!sellerId) return;
    if (!isConfigured()) { localMktClaim(sellerId); return; }
    try {
      if (useBridge() && typeof window.AndroidBridge.supabaseClaimMarketPayouts === 'function') {
        window.AndroidBridge.supabaseClaimMarketPayouts(String(sellerId));
      } else {
        browserClaimMarketPayouts(sellerId);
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
      if (initPayload && initPayload.playerId) {
        fetchPendingGrants(initPayload.playerId);
        fetchFriends(initPayload.playerId);
      }
    } catch (e) {}

    chatTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchChat();
      try {
        const p = payloadProvider ? payloadProvider() : null;
        if (p && p.playerId) {
          fetchPendingGrants(p.playerId);
          fetchFriends(p.playerId);
        }
      } catch (e) {}
    }, 6500);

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
    isMarketLocal,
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
    checkNicknameAvailable,
    fetchFriends,
    sendFriendRequest,
    respondFriendRequest,
    fetchPrivateMessages,
    sendPrivateMessage,
    fetchMarketListings,
    createMarketListing,
    buyMarketListing,
    cancelMarketListing,
    claimMarketPayouts,
    getFriends: () => friendsList,
    getRecentIncomingDms: () => recentIncomingDms,
    getDirectMessages: friendId => (friendId ? (dmByFriend[friendId] || []) : []),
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
