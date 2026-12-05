-- CT Scanner Map schema. Idempotent: safe to run on every deploy.
-- Curated data (airports, checkpoints, sources) is overwritten from data/seed/*.json.
-- Community data (votes) and scraper history (scrape_runs) are never touched by the seed.

create table if not exists airports (
  icao        text primary key,
  iata        text not null unique,
  name        text not null,
  city        text not null,
  country     text not null,
  lat         double precision not null,
  lon         double precision not null,
  note        text,
  is_active   boolean not null default true,
  updated_at  timestamptz not null default now()
);

-- Added Dec 2026.
alter table airports add column if not exists official_url text;

create table if not exists checkpoints (
  id              text primary key,
  airport_icao    text not null references airports(icao) on delete cascade,
  terminal        text not null,
  terminal_sort   integer not null,
  area            text,
  name            text not null,
  type            text not null check (type in ('main', 'fastlane', 'smartlane', 'transfer')),
  sort            integer not null,
  ct_scanner      text not null check (ct_scanner in ('yes', 'no', 'unknown')),
  liquids_lifted  text not null check (liquids_lifted in ('yes', 'no', 'unknown')),
  notes           text,
  source_url      text,
  source_type     text not null,
  source_title    text not null,
  observed_at     text not null,
  is_active       boolean not null default true,
  updated_at      timestamptz not null default now()
);
create index if not exists checkpoints_airport_idx on checkpoints (airport_icao);

-- One vote per voter and checkpoint. voter_hash is an HMAC of an anonymous
-- cookie id, ip_hash an HMAC of the client IP used only for rate limiting.
create table if not exists votes (
  checkpoint_id  text not null references checkpoints(id) on delete cascade,
  voter_hash     text not null,
  ip_hash        text not null,
  value          smallint not null check (value in (-1, 1)),
  comment        text check (char_length(comment) <= 280),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  primary key (checkpoint_id, voter_hash)
);
create index if not exists votes_ip_time_idx on votes (ip_hash, updated_at);

create table if not exists sources (
  id            text primary key,
  airport_icao  text not null references airports(icao) on delete cascade,
  url           text not null,
  selector      text not null,
  is_active     boolean not null default true
);

create table if not exists scrape_runs (
  id           bigserial primary key,
  source_id    text not null references sources(id) on delete cascade,
  ran_at       timestamptz not null default now(),
  ok           boolean not null,
  http_status  integer,
  text_hash    text,
  changed      boolean,
  signals      jsonb,
  review       jsonb not null default '[]'::jsonb,
  error        text
);
create index if not exists scrape_runs_source_time_idx on scrape_runs (source_id, ran_at desc);

-- How often each airport page was opened. Feeds "most searched" on the landing page.
create table if not exists airport_views (
  icao        text primary key references airports(icao) on delete cascade,
  views       bigint not null default 0,
  updated_at  timestamptz not null default now()
);
