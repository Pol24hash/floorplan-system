alter table stations add column if not exists status text not null default 'active';
update stations set status = 'dead' where dead = true;
