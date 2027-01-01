// PLATFORMA Telegram bot — Vercel webhook (@BotFather), no dependencies.
// Env: TELEGRAM_BOT_TOKEN (required), ADMIN_TELEGRAM_ID, SUPABASE_ANON_KEY,
//      SUPABASE_URL (optional), TELEGRAM_WEBHOOK_SECRET (optional),
//      NOTIFY_SECRET (optional, for /api/telegram?notify=1 alerts), BOT_CHAT_IDS (optional).
const TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const ADMIN = String(process.env.ADMIN_TELEGRAM_ID || process.env.ADMIN_ID || '');
const GAME = 'https://citiciter18-cpu.github.io/Platforma/';
const SITE = 'https://platforma-game-two.vercel.app/';
const SB_URL = (process.env.SUPABASE_URL || 'https://khhnjppmwrughklyqcym.supabase.co').replace(/\/$/, '');
const SB_KEY = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_KEY || '';
const startedChats = new Set();

function tg(method, body) {
  return fetch('https://api.telegram.org/bot' + TOKEN + '/' + method, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  }).then(r => r.json().catch(() => ({}))).catch(() => ({}));
}
function send(chatId, text, extra) {
  return tg('sendMessage', Object.assign({ chat_id: chatId, text: text, disable_web_page_preview: true }, extra || {}));
}
function escHtml(s) {
  return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
function isAdmin(id) { return !!ADMIN && String(id) === ADMIN; }

function menuKeyboard() {
  return { inline_keyboard: [
    [{ text: '🎮 Играть — открыть игру', web_app: { url: GAME } }],
    [{ text: '🎲 Все 9 игр', callback_data: 'games' }, { text: '📊 Онлайн', callback_data: 'online' }],
    [{ text: '🆕 Что нового', callback_data: 'news' }, { text: '🛠️ Мастерская', callback_data: 'workshop' }],
    [{ text: '🎁 Промокод', callback_data: 'promo' }, { text: '🌐 Рекламный сайт', url: SITE }]
  ] };
}
function gamesKeyboard() {
  return { inline_keyboard: [
    [{ text: '🎮 Играть', web_app: { url: GAME } }],
    [{ text: '◀️ В меню', callback_data: 'start' }]
  ] };
}
const WELCOME = '🎮 PLATFORMA — 9 3D-игр в одном портале!\n\n🔫 AceStrike, 🐉 Драконий Край, 💎 PS99, 🎣 Рыбалка, 🪄 Чародеи, 🏎️ Мега Драйв, ⚔️ Albion MMO, 🦍 Горилла и ⛏️ Майнкрафт 3D.\n\n🆕 Новое уже внутри: игра «Чародеи 3D» и Мастерская с готовыми 3D-моделями! Команда /news расскажет всё.\n\nЖми «Играть» — игра откроется прямо здесь, в Telegram. Без скачивания!';
const GAMES_TEXT = [
  '🎲 Все 9 игр PLATFORMA:',
  '🔫 AceStrike — шутер: 23 пушки, ножи с трюками, рынок игроков',
  '🐉 Драконий Край — 35 питомцев и полёты на драконах',
  '💎 PS99 — 50 зон, ховерборды, HUGE и TITANIC',
  '🎣 Рыбалка 3D — 100 удочек, 3000 видов рыб, лодки',
  '🪄 Чародеи 3D — школа волшебства: дуэли с тёмными чародеями, босс Тёмный Лорд',
  '🏎️ Мега Драйв — мегаполис, дрифт и нитро',
  '⚔️ Albion 3D — MMORPG: данжи, PvP, 15 маунтов',
  '🦍 Горилла 3D — 4 карты и 4 режима паркура',
  '⛏️ Майнкрафт 3D — воксель-песочница',
  '',
  '🛠️ И кнопка «Мастерская» в хабе: готовые 3D-модели — мультяшный робот, Дед Мороз, Смерть с косой, дракон, сани и другие!'
].join('\n');

const NEWS_TEXT = [
  '🆕 Что нового в PLATFORMA:',
  '',
  '🪄 Новая игра «Чародеи 3D»!',
  'Школа волшебства в опасности: 3 сюжетные главы, заклинания луча, льда и огня, а в финале — босс Тёмный Лорд Морван. Полное мобильное управление.',
  '',
  '🎣 Рыбалка исправлена:',
  'лодку теперь можно найти у причала, рыбы стали разных размеров, натяжение лески работает честно, а чёрный экран убран.',
  '',
  '🛠️ Мастерская в хабе (кнопка вверху):',
  '10 готовых 3D-заготовок для других игр — мультяшный робот, Дед Мороз, сани, коса смерти, Смерть с косой, дракончик, машинка, сундук, ракета и ёлка. Любую можно покрутить и скачать её меш.',
  '',
  '🎮 Итого в портале: 9 полноценных 3D-игр!',
  'Жми «Играть» и заходи — обновление уже на сайте.'
].join('\n');

const WORKSHOP_TEXT = '🛠️ Мастерская PLATFORMA — кнопка вверху хаба в игре.\n\nТам лежат готовые 3D-модели для других игр: 🤖 мультяшный робот, 🎅 Дед Мороз, 💀 Смерть с косой, 🌙 коса смерти, 🛷 сани, 🐉 дракончик, 🚗 машинка, 💰 сундук, 🚀 ракета и 🌲 ёлка.\n\nКаждую можно вращать пальцем и скачать её меш JSON-кнопкой.\n\nЗаходи в игру — кнопка «Играть» ниже!';

async function sbCount(path) {
  if (!SB_KEY) return null;
  try {
    const r = await fetch(SB_URL + '/rest/v1/' + path, {
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, Prefer: 'count=exact', Range: '0-0' }
    });
    const cr = r.headers.get('content-range') || '';
    const m = cr.match(/\/(\d+)$/);
    return m ? parseInt(m[1], 10) : null;
  } catch (e) { return null; }
}
async function sbRow(path) {
  if (!SB_KEY) return null;
  try {
    const r = await fetch(SB_URL + '/rest/v1/' + path, {
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY }
    });
    if (!r.ok) return null;
    const j = await r.json();
    return (Array.isArray(j) && j.length) ? j[0] : null;
  } catch (e) { return null; }
}
async function statsText(admin) {
  const users = await sbCount('users?select=id');
  const players = await sbCount('online_players?select=id');
  const market = await sbCount('acestrike_market?select=id&status=eq.active');
  const lines = ['📊 PLATFORMA сейчас:',
    '👥 Игроков в базе: ' + (users != null ? users : '—'),
    '🟢 Онлайн сейчас: ' + (players != null ? players : '—'),
    '🏪 Активных лотов на рынке: ' + (market != null ? market : '—')];
  if (admin) {
    const g = await sbCount('player_grants?select=id&claimed=eq.false');
    lines.push('🎁 Выдач ждёт игроков: ' + (g != null ? g : '—'));
  }
  if (!SB_KEY) lines.push('⚠️ Статистика пока без данных: не задан SUPABASE_ANON_KEY в Vercel.');
  return lines.join('\n');
}

async function handleMessage(msg) {
  const chatId = msg.chat && msg.chat.id;
  const fromId = msg.from && msg.from.id;
  const text = (msg.text || '').trim();
  if (!chatId || !text) return;
  const m = text.match(/^\/(\w+)(?:@\w+)?\s*([\s\S]*)$/);
  if (!m) { await send(chatId, '🤔 Напиши /help — покажу, что я умею.'); return; }
  const cmd = m[1].toLowerCase();
  const args = (m[2] || '').trim();

  if (cmd === 'start') {
    startedChats.add(chatId);
    await send(chatId, WELCOME, { reply_markup: menuKeyboard() });
  } else if (cmd === 'play') {
    await send(chatId, '🎮 Жми кнопку — игра откроется прямо в Telegram 👇', {
      reply_markup: { keyboard: [[{ text: '🎮 Играть', web_app: { url: GAME } }]], resize_keyboard: true, one_time_keyboard: false }
    });
  } else if (cmd === 'games') {
    await send(chatId, GAMES_TEXT, { reply_markup: gamesKeyboard() });
  } else if (cmd === 'news') {
    await send(chatId, NEWS_TEXT, { reply_markup: gamesKeyboard() });
  } else if (cmd === 'online') {
    await send(chatId, await statsText(false));
  } else if (cmd === 'promo') {
    const code = args.toUpperCase().split(/\s+/).filter(Boolean)[0] || '';
    if (!code) { await send(chatId, '🎁 Напиши так: /promo КОД\nНапример: /promo START2026'); return; }
    if (!SB_KEY) { await send(chatId, '⚠️ Проверка промокодов ещё не настроена (нужен SUPABASE_ANON_KEY в Vercel).'); return; }
    const row = await sbRow('promo_codes?select=*&code=eq.' + encodeURIComponent(code) + '&limit=1');
    if (!row) { await send(chatId, '❌ Промокод «' + code + '» не найден. Проверь написание — код вводится без пробелов.'); return; }
    const bits = [];
    const map = [['aisiki', 'айсиков'], ['reward_aisiki', 'айсиков'], ['coins', 'монет'], ['reward_coins', 'монет'], ['gems', 'алмазов'], ['reward_gems', 'алмазов'], ['diamonds', 'алмазов'], ['reward_diamonds', 'алмазов']];
    map.forEach(p => { if (row[p[0]] != null) bits.push(row[p[0]] + ' ' + p[1]); });
    if (row.description) bits.push(String(row.description));
    if (row.title) bits.push(String(row.title));
    if (row.reward) bits.push(String(row.reward));
    await send(chatId, '✅ Промокод «' + code + '» найден!' + (bits.length ? '\n🎁 В нём: ' + bits.join(', ') : '') +
      '\n\nАктивируй его в игре: открой PLATFORMA и введи код в поле промокода в хабе. Каждый код — один раз на игрока.');
  } else if (cmd === 'id') {
    await send(chatId, '🆔 Твой Telegram ID: ' + fromId + (isAdmin(fromId) ? '\n✅ Ты уже в списке админов.' : '\n\nЧтобы сделать тебя админом бота, добавь этот ID в Vercel: ADMIN_TELEGRAM_ID.'));
  } else if (cmd === 'admin') {
    if (!isAdmin(fromId)) { await send(chatId, '⛔ Нет доступа.'); return; }
    await send(chatId, await statsText(true) + '\n\n📣 Рассылка: /broadcast ТЕКСТ — отправит всем, кто нажимал /start, и чатам из BOT_CHAT_IDS.');
  } else if (cmd === 'broadcast') {
    if (!isAdmin(fromId)) { await send(chatId, '⛔ Нет доступа.'); return; }
    if (!args) { await send(chatId, '✏️ Напиши текст после команды: /broadcast Привет, игроки!'); return; }
    const extraIds = String(process.env.BOT_CHAT_IDS || '').split(',').map(s => s.trim()).filter(Boolean);
    const targets = Array.from(new Set([...startedChats, ...extraIds].map(String))).filter(id => id && id !== String(chatId));
    if (!targets.length) { await send(chatId, '📭 Пока некому отправлять: никто не нажимал /start и пуст BOT_CHAT_IDS.'); return; }
    let ok = 0;
    for (const t of targets) { const r = await tg('sendMessage', { chat_id: t, text: args, disable_web_page_preview: true }); if (r && r.ok) ok++; }
    await send(chatId, '📣 Рассылка готова: ' + ok + '/' + targets.length);
  } else if (cmd === 'help') {
    let h = '🤖 PLATFORMA-бот умеет:\n🎮 /play — играть\n🎲 /games — все 9 игр\n🆕 /news — что нового\n📊 /online — статистика\n🎁 /promo КОД — проверить промокод\n🆔 /id — твой Telegram ID';
    if (isAdmin(fromId)) h += '\n\n🔐 Админ: /admin — полная статистика, /broadcast ТЕКСТ — рассылка';
    await send(chatId, h);
  } else {
    await send(chatId, '🤔 Не понял команду. Напиши /help.');
  }
}

async function handleCallback(cq) {
  const data = cq.data || '';
  const chatId = cq.message && cq.message.chat && cq.message.chat.id;
  const mid = cq.message && cq.message.message_id;
  if (!chatId || !mid) { await tg('answerCallbackQuery', { callback_query_id: cq.id }); return; }
  if (data === 'promo') {
    await tg('answerCallbackQuery', { callback_query_id: cq.id, text: '🎁 Напиши боту:\n/promo КОД\nНапример: /promo START2026', show_alert: true });
    return;
  }
  await tg('answerCallbackQuery', { callback_query_id: cq.id });
  if (data === 'games') {
    await tg('editMessageText', { chat_id: chatId, message_id: mid, text: GAMES_TEXT, disable_web_page_preview: true, reply_markup: gamesKeyboard() });
  } else if (data === 'news') {
    await tg('editMessageText', { chat_id: chatId, message_id: mid, text: NEWS_TEXT, disable_web_page_preview: true, reply_markup: gamesKeyboard() });
  } else if (data === 'workshop') {
    await tg('editMessageText', { chat_id: chatId, message_id: mid, text: WORKSHOP_TEXT, disable_web_page_preview: true, reply_markup: gamesKeyboard() });
  } else if (data === 'online') {
    await tg('editMessageText', { chat_id: chatId, message_id: mid, text: await statsText(false), disable_web_page_preview: true, reply_markup: gamesKeyboard() });
  } else {
    await tg('editMessageText', { chat_id: chatId, message_id: mid, text: WELCOME, disable_web_page_preview: true, reply_markup: menuKeyboard() });
  }
}

module.exports = async (req, res) => {
  const url = new URL(req.url || '/', 'https://bot.local');

  // Admin notifications from game/other services: ?notify=1&type=player|market|grant&name=..&text=..&secret=NOTIFY_SECRET
  if (url.searchParams.get('notify') === '1') {
    const secret = process.env.NOTIFY_SECRET || '';
    if (!secret || url.searchParams.get('secret') !== secret) { res.statusCode = 403; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ ok: false, error: 'forbidden' })); return; }
    if (!ADMIN) { res.statusCode = 500; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ ok: false, error: 'ADMIN_TELEGRAM_ID not set' })); return; }
    const type = url.searchParams.get('type') || 'custom';
    const name = escHtml((url.searchParams.get('name') || '').slice(0, 80));
    const text = escHtml((url.searchParams.get('text') || '').slice(0, 500));
    let msg;
    if (type === 'player') msg = '🆕 Новый игрок в PLATFORMA: <b>' + name + '</b>';
    else if (type === 'market') msg = '🏪 Событие рынка: <b>' + name + '</b> ' + text;
    else if (type === 'grant') msg = '🎁 Выдача игроку <b>' + name + '</b>: ' + text;
    else msg = escHtml(text || name) || '🔔 Уведомление PLATFORMA';
    await tg('sendMessage', { chat_id: ADMIN, text: msg, parse_mode: 'HTML', disable_web_page_preview: true });
    res.statusCode = 200; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (req.method === 'GET') {
    res.statusCode = 200; res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ ok: true, service: 'platforma-bot', botConfigured: !!TOKEN }));
    return;
  }
  if (req.method !== 'POST') { res.statusCode = 405; res.end('Method Not Allowed'); return; }

  const hookSecret = process.env.TELEGRAM_WEBHOOK_SECRET || '';
  if (hookSecret && req.headers['x-telegram-bot-webhook-secret'] !== hookSecret) {
    res.statusCode = 401; res.end('unauthorized'); return;
  }
  if (!TOKEN) { res.statusCode = 500; res.end('TELEGRAM_BOT_TOKEN not set'); return; }

  let update = req.body;
  if (typeof update === 'string') { try { update = JSON.parse(update); } catch (e) { update = {}; } }
  try {
    if (update && update.message) await handleMessage(update.message);
    else if (update && update.callback_query) await handleCallback(update.callback_query);
  } catch (e) {
    console.error('bot handler error:', e && e.message);
  }
  res.statusCode = 200; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ ok: true }));
};
