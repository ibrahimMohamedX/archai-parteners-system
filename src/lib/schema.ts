export const SCHEMA_SQL = String.raw`-- Archai Partners - schema (idempotent, safe to run on every boot)

create table if not exists partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
  email text,
  code text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  name text not null,
  role text not null check (role in ('admin', 'partner')),
  partner_id uuid references partners(id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners(id) on delete cascade,
  name text not null,
  phone text not null,
  description text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'won', 'lost')),
  created_at timestamptz not null default now()
);

create index if not exists leads_partner_idx on leads (partner_id);
create index if not exists leads_created_idx on leads (created_at desc);
create index if not exists leads_phone_idx on leads (phone);
create index if not exists users_partner_idx on users (partner_id);
create index if not exists leads_status_idx on leads (status);
create index if not exists leads_partner_created_idx on leads (partner_id, created_at desc);
create index if not exists partners_active_idx on partners (active);
`;
