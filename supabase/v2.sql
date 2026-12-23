-- 1) More station fields
alter table stations
  add column if not exists asset_tag text,
  add column if not exists serial_no text,
  add column if not exists hostname text,
  add column if not exists os text,
  add column if not exists warranty_date date,
  add column if not exists monitor text,
  add column if not exists peripherals text,
  add column if not exists switch_name text,
  add column if not exists patch_port text,
  add column if not exists vlan text;

-- 2) Remark details
alter table remarks
  add column if not exists author text,
  add column if not exists category text not null default 'general',
  add column if not exists status text not null default 'closed';

-- 3) User accounts
create table if not exists app_users (
  id bigint generated always as identity primary key,
  username text not null unique,
  password_hash text not null,
  role text not null default 'viewer',
  created_at timestamptz default now()
);

-- 4) Change history
create table if not exists history (
  id bigint generated always as identity primary key,
  at timestamptz default now(),
  username text,
  box_id text,
  action text not null,
  details text
);
create index if not exists history_box_idx on history (box_id, at desc);

alter table app_users enable row level security;
alter table history enable row level security;
