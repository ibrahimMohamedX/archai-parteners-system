-- Archai Partners database schema
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'partner' check (role in ('admin','partner')),
  created_at timestamptz not null default now()
);

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  email text not null unique,
  phone text not null default '',
  university text not null default '',
  major text not null default '',
  code text not null unique,
  slug text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id),
  name text not null,
  phone text not null,
  service text not null,
  description text not null default '',
  status text not null default 'New' check (status in ('New','Contacted','Negotiation','Won','Lost')),
  created_at timestamptz not null default now()
);
create index if not exists leads_partner_id_idx on public.leads(partner_id);
create unique index if not exists leads_phone_unique_idx on public.leads(phone);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin'); $$;

alter table public.profiles enable row level security;
alter table public.partners enable row level security;
alter table public.leads enable row level security;

create policy "profile read self or admin" on public.profiles for select to authenticated using (id=auth.uid() or public.is_admin());
create policy "admin manage profiles" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "partner read own or admin" on public.partners for select to authenticated using (user_id=auth.uid() or public.is_admin());
create policy "admin manage partners" on public.partners for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "partner read own leads or admin" on public.leads for select to authenticated using (exists(select 1 from public.partners p where p.id=partner_id and p.user_id=auth.uid()) or public.is_admin());
create policy "partner update own lead status or admin" on public.leads for update to authenticated using (exists(select 1 from public.partners p where p.id=partner_id and p.user_id=auth.uid()) or public.is_admin()) with check (exists(select 1 from public.partners p where p.id=partner_id and p.user_id=auth.uid()) or public.is_admin());

-- After creating your own Auth user, promote it to admin:
-- insert into public.profiles(id, role) values ('YOUR-AUTH-USER-UUID','admin')
-- on conflict (id) do update set role='admin';
