create table if not exists units (
  id bigint generated always as identity primary key,
  serial_no text not null unique,
  brand text,
  specs text,
  box_id text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- one system unit per workstation box
create unique index if not exists units_box_unique on units (box_id) where box_id is not null;

alter table units enable row level security;
