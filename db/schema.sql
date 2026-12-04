-- Run once against your Postgres database (Neon, Supabase, ...).

create table if not exists teams (
  id          text primary key,
  tz          text not null,
  created_at  timestamptz not null default now()
);

create table if not exists rotas (
  id            text primary key,
  team_id       text not null references teams(id) on delete cascade,
  title         text,
  period_start  text not null,   -- YYYY-MM-DD
  period_end    text not null,
  people        jsonb not null,
  created_at    timestamptz not null default now()
);
create index if not exists rotas_team on rotas (team_id, created_at desc);

create table if not exists shifts (
  id           text primary key,
  rota_id      text not null references rotas(id) on delete cascade,
  team_id      text not null references teams(id) on delete cascade,
  person_key   text not null,
  person_name  text not null,
  date         text not null,    -- YYYY-MM-DD, day the shift starts
  start_time   text,             -- HH:MM local wall time, null for all-day
  end_time     text,
  kind         text not null default 'work',
  label        text,
  confidence   text not null default 'high',
  note         text
);
create index if not exists shifts_person on shifts (team_id, person_key);

create table if not exists feeds (
  token        text primary key,
  team_id      text not null references teams(id) on delete cascade,
  person_key   text not null,
  person_name  text not null,
  created_at   timestamptz not null default now(),
  unique (team_id, person_key)
);

-- Upload rate limits (fixed windows). Old rows are cleared automatically.
create table if not exists rate_limits (
  key         text not null,
  window_id   bigint not null,
  count       integer not null default 0,
  updated_at  timestamptz not null default now(),
  primary key (key, window_id)
);
