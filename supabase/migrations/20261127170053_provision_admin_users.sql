-- Existing deployments can have leads without the admissions user table.
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  nombre text not null,
  password_hash text not null,
  password_salt text not null,
  role text not null default 'advisor' check (role in ('super_admin', 'advisor')),
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists admin_users_email_idx on public.admin_users (lower(email));
create index if not exists admin_users_role_idx on public.admin_users (role);

alter table public.admin_users enable row level security;
revoke all on table public.admin_users from public, anon, authenticated;
grant select, insert, update, delete on table public.admin_users to service_role;

create or replace trigger admin_users_set_updated_at
before update on public.admin_users
for each row execute function public.set_updated_at();
