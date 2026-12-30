# AceStrike Market — настройка Supabase (1 раз)

Рынок AceStrike умеет работать в двух режимах:

1. **Локальный (по умолчанию)** — открывается всегда, даже без интернета: боты-продавцы, твой прогресс хранится на устройстве. Отдельно настраивать ничего не нужно.
2. **Онлайн (настоящие игроки)** — лоты видны всем игрокам между собой. Для этого один раз выполни шаги ниже в своём проекте Supabase.

## Что сделать (по шагам)

1. Открой свой проект на [supabase.com](https://supabase.com) → раздел **SQL Editor** → **New query**.
2. Вставь SQL ниже целиком и нажми **Run**.
3. В игре открой настройки онлайна (кнопка «Настроить онлайн» на вкладке рынка или в общем онлайне) и укажи **Project URL** и **anon public key** своего проекта Supabase (они лежат в Settings → API).
4. Готово: перезайди на вкладку «Рынок» — если таблица создана правильно, плашка «локальный рынок» исчезнет и появятся настоящие онлайн-лоты. Если таблица не создана или Supabase недоступен, игра сама подставит локальный рынок, чтобы вкладка никогда не была пустой.

## SQL (скопировать целиком)

```sql
create table if not exists public.acestrike_market (
  id bigint generated always as identity primary key,
  seller_id text not null,
  seller_nick text not null default 'Игрок',
  item_kind text not null,
  item_id text not null,
  extra_id text not null default '',
  price_aisiki integer not null check (price_aisiki > 0),
  status text not null default 'active' check (status in ('active', 'sold', 'cancelled')),
  buyer_id text,
  buyer_nick text,
  seller_claimed boolean not null default false,
  created_at timestamptz not null default now(),
  sold_at timestamptz
);

create index if not exists acestrike_market_status_idx
  on public.acestrike_market (status, created_at desc);
create index if not exists acestrike_market_seller_idx
  on public.acestrike_market (seller_id);

alter table public.acestrike_market enable row level security;

drop policy if exists "anon read market" on public.acestrike_market;
drop policy if exists "anon insert market" on public.acestrike_market;
drop policy if exists "anon update market" on public.acestrike_market;

create policy "anon read market"
  on public.acestrike_market for select
  using (true);

create policy "anon insert market"
  on public.acestrike_market for insert
  with check (true);

create policy "anon update market"
  on public.acestrike_market for update
  using (true)
  with check (true);
```

## Почему так

- Игра ходит в Supabase по REST API с **anon key** (без логина), поэтому политики разрешают чтение/запись всем — как в клиентских демо. Покупка защищена логикой клиента: обновляется только строка со статусом `active`, которую ещё никто не купил, и нельзя купить собственный лот.
- Колонки должны совпадать с именами в коде 1-в-1: `seller_id`, `seller_nick`, `item_kind`, `item_id`, `extra_id`, `price_aisiki`, `status`, `buyer_id`, `buyer_nick`, `seller_claimed`, `created_at`, `sold_at`.
- Если позже захочешь настоящую защиту от накруток — это делается через Supabase Auth и серверные функции (RPC), но для игры с друзьями таблица выше полностью рабочая.
