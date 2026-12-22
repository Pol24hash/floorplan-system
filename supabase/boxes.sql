create table if not exists boxes (
  id text primary key,
  x numeric not null,
  y numeric not null,
  created_at timestamptz default now()
);

alter table boxes enable row level security;
