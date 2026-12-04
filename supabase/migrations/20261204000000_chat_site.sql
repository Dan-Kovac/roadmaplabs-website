-- Chat site: site words, the live chat's records, spend tracking and the off switch (4 Dec 2026).
-- Run once in the Supabase SQL editor, then run supabase/seed/site_content.sql.
-- The anon (publishable) key can only read published site_content rows. Everything else is service role only:
-- RLS is on with no policies, so only the server (SUPABASE_SERVICE_ROLE_KEY, set in Vercel) can read or write it.

-- ---- site words --------------------------------------------------------------
create table if not exists public.site_content (
  id         uuid primary key default gen_random_uuid(),
  slug       text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind       text not null check (kind in ('fact','agent_knowledge','page','guide')),
  title      text not null,
  body_md    text not null default '',
  data       jsonb not null default '{}'::jsonb,
  status     text not null default 'draft' check (status in ('draft','published')),
  sort       int not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists site_content_kind on public.site_content (kind, sort);
drop trigger if exists site_content_touch on public.site_content;
create trigger site_content_touch before update on public.site_content
  for each row execute function public.touch_updated_at();
alter table public.site_content enable row level security;
drop policy if exists "public reads published site content" on public.site_content;
create policy "public reads published site content" on public.site_content
  for select to anon, authenticated using (status = 'published');

-- ---- settings (the off switch) -------------------------------------------------
create table if not exists public.site_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
insert into public.site_settings (key, value) values
  ('chat_enabled', 'true'::jsonb),
  ('alert_sent_month', '""'::jsonb)
on conflict (key) do nothing;

-- ---- chat records (deleted after 90 days, see purge_old_chats) ------------------------
create table if not exists public.chat_sessions (
  id            uuid primary key,
  visitor       text not null,              -- salted hash of the IP, never the IP itself
  created_at    timestamptz not null default now(),
  last_at       timestamptz not null default now(),
  questions     int not null default 0,
  booked        boolean not null default false,
  sent_to_dan   boolean not null default false,
  topics        text[] not null default '{}'
);
create index if not exists chat_sessions_created on public.chat_sessions (created_at);
alter table public.chat_sessions enable row level security;

create table if not exists public.chat_messages (
  id          bigint generated always as identity primary key,
  session_id  uuid not null references public.chat_sessions(id) on delete cascade,
  role        text not null check (role in ('user','assistant')),
  content     text not null,
  feedback    smallint,                      -- 1 helpful, -1 not helpful (assistant rows)
  feedback_reason text,
  created_at  timestamptz not null default now()
);
create index if not exists chat_messages_session on public.chat_messages (session_id, id);
create index if not exists chat_messages_created on public.chat_messages (created_at);
alter table public.chat_messages enable row level security;

-- Questions the chat couldn't answer well: drives new content. No link to who asked. Deleted after 90 days like the rest.
create table if not exists public.chat_gaps (
  id          bigint generated always as identity primary key,
  question    text not null,
  reason      text not null,                 -- not_covered | thumbs_down | off_topic
  resolved    boolean not null default false,
  created_at  timestamptz not null default now()
);
alter table public.chat_gaps enable row level security;

-- Follow-ups people asked for, with the consent wording they agreed to.
create table if not exists public.chat_leads (
  id           bigint generated always as identity primary key,
  session_id   uuid references public.chat_sessions(id) on delete set null,
  kind         text not null check (kind in ('question','booking')),
  name         text,
  email        text not null,
  business     text,
  question     text,
  consent_text text not null,
  created_at   timestamptz not null default now()
);
alter table public.chat_leads enable row level security;

-- Anonymous monthly summary kept after the records are deleted.
create table if not exists public.chat_summaries (
  month        date primary key,
  sessions     int not null default 0,
  questions    int not null default 0,
  bookings     int not null default 0,
  sent_to_dan  int not null default 0,
  topics       jsonb not null default '{}'::jsonb
);
alter table public.chat_summaries enable row level security;

-- ---- spend ---------------------------------------------------------------------
create table if not exists public.chat_usage (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  model         text not null,
  input_tokens  int not null default 0,
  cache_read    int not null default 0,
  cache_write   int not null default 0,
  output_tokens int not null default 0,
  cost_usd      numeric(10,5) not null default 0
);
create index if not exists chat_usage_created on public.chat_usage (created_at);
alter table public.chat_usage enable row level security;

create or replace function public.chat_month_spend() returns numeric
language sql stable as $$
  select coalesce(sum(cost_usd), 0) from public.chat_usage
  where created_at >= date_trunc('month', now() at time zone 'Australia/Melbourne') at time zone 'Australia/Melbourne'
$$;

-- ---- 90-day retention ------------------------------------------------------------
create or replace function public.jsonb_add_counts(a jsonb, b jsonb) returns jsonb
language sql immutable as $$
  select coalesce(jsonb_object_agg(k, coalesce((a->>k)::int, 0) + coalesce((b->>k)::int, 0)), '{}'::jsonb)
  from (select jsonb_object_keys(coalesce(a, '{}'::jsonb)) k union select jsonb_object_keys(coalesce(b, '{}'::jsonb))) keys
$$;

-- Rolls sessions older than 90 days into chat_summaries, then deletes them (their messages go with them) and old leads.
-- Called daily by the Vercel cron at /api/cron/cleanup.
create or replace function public.purge_old_chats() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with old as (
    select date_trunc('month', created_at)::date as month, * from chat_sessions
    where created_at < now() - interval '90 days'
  ), tops as (
    select month, jsonb_object_agg(t, c) as topics
    from (select month, t, count(*) as c from old, unnest(old.topics) as t group by month, t) x
    group by month
  ), agg as (
    select month, count(*) as sessions, coalesce(sum(questions), 0) as questions,
           count(*) filter (where booked) as bookings, count(*) filter (where sent_to_dan) as sent_to_dan
    from old group by month
  )
  insert into chat_summaries (month, sessions, questions, bookings, sent_to_dan, topics)
  select agg.month, agg.sessions, agg.questions, agg.bookings, agg.sent_to_dan, coalesce(tops.topics, '{}'::jsonb)
  from agg left join tops using (month)
  on conflict (month) do update set
    sessions = chat_summaries.sessions + excluded.sessions,
    questions = chat_summaries.questions + excluded.questions,
    bookings = chat_summaries.bookings + excluded.bookings,
    sent_to_dan = chat_summaries.sent_to_dan + excluded.sent_to_dan,
    topics = public.jsonb_add_counts(chat_summaries.topics, excluded.topics);
  delete from chat_sessions where created_at < now() - interval '90 days';
  get diagnostics n = row_count;
  delete from chat_leads where created_at < now() - interval '90 days';
  delete from chat_gaps where created_at < now() - interval '90 days';
  delete from chat_usage where created_at < now() - interval '400 days';
  return n;
end $$;
revoke all on function public.purge_old_chats() from public, anon, authenticated;
