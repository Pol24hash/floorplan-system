alter table stations add column if not exists team_leader text;
alter table stations add column if not exists client text;

create table if not exists options (
  id bigint generated always as identity primary key,
  kind text not null,
  name text not null,
  unique (kind, name)
);

create table if not exists hidden_boxes (
  id text primary key,
  created_at timestamptz default now()
);

alter table options enable row level security;
alter table hidden_boxes enable row level security;
