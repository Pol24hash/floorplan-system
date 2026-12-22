create table if not exists zones (
  id bigint generated always as identity primary key,
  project text not null,
  x numeric not null,
  y numeric not null,
  w numeric not null,
  h numeric not null,
  created_at timestamptz default now()
);

alter table zones enable row level security;
