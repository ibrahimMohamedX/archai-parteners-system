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

-- ---------- commissions & projects ----------
alter table partners add column if not exists rate_override numeric(5, 2);

create table if not exists settings (
  id int primary key default 1,
  currency text not null default 'EGP',
  welcome_deals int not null default 3,
  welcome_rate numeric(5, 2) not null default 10,
  base_rate numeric(5, 2) not null default 5,
  plans jsonb,
  inactivity_months int not null default 2,
  message_template_ar text,
  message_template_en text,
  updated_at timestamptz not null default now()
);

alter table settings add column if not exists welcome_deals int not null default 3;
alter table settings add column if not exists welcome_rate numeric(5, 2) not null default 10;
alter table settings add column if not exists base_rate numeric(5, 2) not null default 5;
alter table settings add column if not exists plans jsonb;
alter table settings add column if not exists inactivity_months int not null default 2;
alter table settings add column if not exists message_template_ar text;
alter table settings add column if not exists message_template_en text;
alter table settings add column if not exists admin_message_template_ar text;
alter table settings add column if not exists admin_message_template_en text;
alter table settings add column if not exists vip_label_ar text;
alter table settings add column if not exists vip_label_en text;
alter table settings add column if not exists approval_message text;

insert into settings (id) values (1) on conflict (id) do nothing;

alter table partners add column if not exists facebook text;

create table if not exists partner_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  email text,
  facebook text,
  note text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  partner_id uuid references partners(id) on delete set null
);

create index if not exists partner_applications_status_idx on partner_applications (status, created_at desc);

create table if not exists password_resets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  delivered boolean not null default false,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists password_resets_user_idx on password_resets (user_id, created_at desc);
create index if not exists password_resets_open_idx on password_resets (consumed_at, expires_at desc);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners(id) on delete cascade,
  lead_id uuid references leads(id) on delete set null,
  title text not null default '',
  value numeric(12, 2),
  status text not null default 'open' check (status in ('open', 'won', 'lost')),
  closed_at timestamptz,
  rate_applied numeric(5, 2),
  commission_amount numeric(12, 2),
  created_at timestamptz not null default now()
);

create index if not exists projects_partner_idx on projects (partner_id);
create index if not exists projects_lead_idx on projects (lead_id);
create index if not exists projects_status_idx on projects (status);
create index if not exists projects_closed_idx on projects (closed_at desc);
create index if not exists projects_partner_closed_idx on projects (partner_id, closed_at desc);

-- ---------- admin-initiated contact changes ----------
create table if not exists partner_contact_changes (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references partners(id) on delete cascade,
  new_email text not null,
  code_hash text not null,
  attempts int not null default 0,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists partner_contact_changes_idx on partner_contact_changes (partner_id, created_at desc);

-- ---------- partner education + admin profile ----------
alter table partners add column if not exists faculty text;
alter table partners add column if not exists university text;
alter table partners add column if not exists password_change_allowed boolean not null default false;

alter table users add column if not exists phone text;
alter table users add column if not exists facebook text;
alter table users add column if not exists faculty text;
alter table users add column if not exists university text;

-- ---------- admin referral codes and admin-owned leads ----------
alter table partner_applications add column if not exists faculty text;
alter table partner_applications add column if not exists university text;

alter table users add column if not exists code text;
create unique index if not exists users_code_idx on users (lower(code)) where code is not null;

alter table leads add column if not exists admin_id uuid references users(id) on delete set null;
alter table leads add column if not exists email text;
alter table leads add column if not exists idea_type text;
alter table leads add column if not exists audience text;
alter table leads add column if not exists goals text;
alter table leads add column if not exists reference_url text;
alter table leads add column if not exists shape text;
alter table leads add column if not exists budget text;
alter table leads add column if not exists track text;

-- Session version: bumping it kills every existing cookie for that user.
alter table users add column if not exists session_version int not null default 0;

-- Durable counters, because serverless instances do not share memory.
create table if not exists rate_limits (
  key text primary key,
  count int not null default 0,
  window_start timestamptz not null default now(),
  locked_until timestamptz
);
-- Two admins closing the same lead at once must not produce two won deals.
-- Wrapped so a pre-existing duplicate cannot stop the app from starting.
do $$
begin
  create unique index if not exists projects_one_won_per_lead
    on projects (lead_id) where lead_id is not null and status = 'won';
exception when others then
  raise notice 'skipped projects_one_won_per_lead: %', sqlerrm;
end $$;
alter table leads alter column partner_id drop not null;

alter table projects add column if not exists admin_id uuid references users(id) on delete set null;
alter table projects alter column partner_id drop not null;

create index if not exists leads_admin_idx on leads (admin_id);
create index if not exists projects_admin_idx on projects (admin_id);
`;
