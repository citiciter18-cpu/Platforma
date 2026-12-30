# PLATFORMA Telegram Bot

Webhook-бот для Vercel (без зависимостей): `/api/telegram`.

## Команды
- `/start` — меню с WebApp-кнопкой «Играть» и кнопками разделов
- `/play` — открыть игру прямо в Telegram (WebApp)
- `/games` — список 8 игр портала
- `/online` — статистика из Supabase (игроки, онлайн, лоты рынка)
- `/promo КОД` — проверка промокода в таблице `promo_codes`
- `/id` — твой Telegram ID (нужен для админ-доступа)
- `/admin` — только админ: полная статистика (+ незабранные выдачи)
- `/broadcast ТЕКСТ` — только админ: рассылка всем, кто нажимал /start, и чатам из `BOT_CHAT_IDS`

## Переменные окружения (Vercel → Settings → Environment Variables)
| Имя | Обязательно | Что это |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | да | токен от @BotFather. **Никогда не пиши его в чат и не коммить в Git** |
| `ADMIN_TELEGRAM_ID` | для админ-функций | твой ID из команды `/id` боту |
| `SUPABASE_ANON_KEY` | для /online и /promo | publishable/anon ключ Supabase (Settings → API) |
| `SUPABASE_URL` | нет | по умолчанию `https://khhnjppmwrughklyqcym.supabase.co` |
| `TELEGRAM_WEBHOOK_SECRET` | нет | секрет заголовка вебхука (задаётся в setWebhook как secret_token) |
| `NOTIFY_SECRET` | нет | секрет для админ-уведомлений `?notify=1` |
| `BOT_CHAT_IDS` | нет | доп. chat_id через запятую для /broadcast |

## Подключение вебхука (один раз, токен только в твоём браузере)
1. Добавь переменные выше в Vercel (проект `platforma-bot`) и сделай Redeploy.
2. Открой в браузере (подставь свой токен и адрес проекта):
   `https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://platforma-bot...vercel.app/api/telegram&secret_token=<придумай секрет>`
   Тот же секрет пропиши в `TELEGRAM_WEBHOOK_SECRET` и сделай Redeploy ещё раз.
3. Напиши боту `/start` и `/id`; ID из ответа впиши в `ADMIN_TELEGRAM_ID`.

Проверка: открыть `https://<проект>.vercel.app/api/telegram` — должен быть JSON `{ok:true,...}`.

## Админ-уведомления от игры/сервисов
`GET /api/telegram?notify=1&type=player&name=Nick&secret=<NOTIFY_SECRET>`
Типы: `player` (новый игрок), `market` (рынок), `grant` (выдача), иначе `text` — произвольный текст.
Уведомления уходят на `ADMIN_TELEGRAM_ID`.
