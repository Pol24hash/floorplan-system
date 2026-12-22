create table if not exists projects (
  id bigint generated always as identity primary key,
  name text not null unique
);

create table if not exists stations (
  box_id text primary key,
  workstation_no text not null,
  project text,
  mac text default '',
  ip text default '',
  specs text default '',
  updated_at timestamptz default now()
);

create table if not exists remarks (
  id uuid primary key default gen_random_uuid(),
  box_id text not null references stations(box_id) on delete cascade,
  date date not null,
  text text not null,
  created_at timestamptz default now()
);

-- Lock the tables: only our server (secret key) can read/write them.
alter table projects enable row level security;
alter table stations enable row level security;
alter table remarks enable row level security;
