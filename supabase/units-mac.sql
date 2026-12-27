alter table units add column if not exists mac text;
alter table units add column if not exists auto boolean not null default false;
alter table units alter column serial_no drop not null;
create unique index if not exists units_mac_unique on units (mac) where mac is not null;
