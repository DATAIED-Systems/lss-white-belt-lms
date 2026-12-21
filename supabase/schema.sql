-- Kaizen Trail LMS: database schema for Supabase (Postgres 15+).
-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- Then run supabase/bootstrap-admin.sql with your own email to create the first admin.
--
-- Security model
--   * Sign-up is invite-only: a trigger on auth.users refuses any email that is
--     not in public.invitations.
--   * Role (learner, coach, admin) and tier (newbie ... tenured) live on
--     public.profiles. Only admins can change them (enforced by a trigger).
--   * Row level security: learners see their own data, coaches see their team,
--     admins see everything.

create extension if not exists citext;

-- ---------------------------------------------------------------- types
do $$ begin
  create type public.app_role as enum ('learner', 'coach', 'admin');
exception when duplicate_object then null; end $$;
do $$ begin
  create type public.learner_tier as enum ('newbie', 'shifter', 'novice', 'experienced', 'tenured');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- tables
create table if not exists public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  email            citext unique not null,
  full_name        text,
  role             public.app_role not null default 'learner',
  tier             public.learner_tier not null default 'newbie',
  department       text,
  coach_id         uuid references public.profiles (id) on delete set null,
  years_experience numeric(4,1),
  active           boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.invitations (
  email            citext primary key,
  full_name        text,
  role             public.app_role not null default 'learner',
  tier             public.learner_tier not null default 'newbie',
  department       text,
  coach_id         uuid references public.profiles (id) on delete set null,
  years_experience numeric(4,1),
  invited_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  accepted_at      timestamptz
);

create table if not exists public.progress (
  user_id       uuid primary key references public.profiles (id) on delete cascade,
  state         jsonb not null default '{}'::jsonb,
  xp            integer not null default 0,
  badges        integer not null default 0,
  chapters_done integer not null default 0,
  final_passed  boolean not null default false,
  final_score   integer,
  attempts      integer not null default 0,
  updated_at    timestamptz not null default now()
);

create table if not exists public.settings (
  id         integer primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.settings (id) values (1) on conflict do nothing;

create table if not exists public.audit_log (
  id     bigserial primary key,
  at     timestamptz not null default now(),
  actor  uuid,
  action text not null,
  target text
);

create index if not exists profiles_coach_idx on public.profiles (coach_id);

-- ---------------------------------------------------------------- helpers
-- security definer so policies can ask "is the caller an admin?" without recursion.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and active);
$$;

create or replace function public.is_coach_of(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    join public.profiles me on me.id = auth.uid()
    where p.id = p_user and p.coach_id = me.id and me.role in ('coach', 'admin') and me.active
  );
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('coach', 'admin') and active);
$$;

-- Lets the sign-in page say "not invited" before sending a magic link.
create or replace function public.is_invited(p_email text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.invitations where email = p_email::citext)
      or exists (select 1 from public.profiles where email = p_email::citext and active);
$$;

create or replace function public.reset_attempts(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only administrators can reset attempts'; end if;
  update public.progress
     set attempts = 0, state = jsonb_set(state, '{attempts}', '0'::jsonb), updated_at = now()
   where user_id = p_user;
  insert into public.audit_log (actor, action, target) values (auth.uid(), 'reset final-check attempts', p_user::text);
end $$;

-- ---------------------------------------------------------------- triggers
-- Invite-only sign-up: create the profile from the invitation, or refuse.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare inv public.invitations;
begin
  select * into inv from public.invitations where email = new.email::citext;
  if not found then
    raise exception 'This email has not been invited to the Kaizen Trail LMS';
  end if;
  insert into public.profiles (id, email, full_name, role, tier, department, coach_id, years_experience)
  values (new.id, new.email, inv.full_name, inv.role, inv.tier, inv.department, inv.coach_id, inv.years_experience);
  insert into public.progress (user_id) values (new.id);
  update public.invitations set accepted_at = now() where email = inv.email;
  insert into public.audit_log (actor, action, target) values (new.id, 'accepted invite', new.email);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only admins may change role, tier, coach, department or active.
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.uid() is not null then
    new.role := old.role; new.tier := old.tier; new.coach_id := old.coach_id;
    new.department := old.department; new.active := old.active; new.email := old.email;
    new.years_experience := old.years_experience;
  end if;
  if public.is_admin() and new.id = auth.uid() and new.role <> 'admin' then
    raise exception 'Administrators cannot remove their own admin role';
  end if;
  new.updated_at := now();
  if auth.uid() is not null and (new.role, new.tier, new.coach_id, new.active) is distinct from (old.role, old.tier, old.coach_id, old.active) then
    insert into public.audit_log (actor, action, target)
    values (auth.uid(), 'updated role/tier/coach/active', new.email);
  end if;
  return new;
end $$;

drop trigger if exists guard_profile on public.profiles;
create trigger guard_profile before update on public.profiles
  for each row execute function public.guard_profile();

create or replace function public.log_invite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return coalesce(new, old); end if;
  if tg_op = 'UPDATE' and (new.role, new.tier) is not distinct from (old.role, old.tier) then return new; end if;
  if tg_op = 'DELETE' then
    insert into public.audit_log (actor, action, target) values (auth.uid(), 'revoked invite', old.email);
    return old;
  end if;
  insert into public.audit_log (actor, action, target) values (auth.uid(), 'invited ' || new.role || ' (' || new.tier || ')', new.email);
  return new;
end $$;

drop trigger if exists log_invite on public.invitations;
create trigger log_invite after insert or update or delete on public.invitations
  for each row execute function public.log_invite();

-- ---------------------------------------------------------------- row level security
alter table public.profiles    enable row level security;
alter table public.invitations enable row level security;
alter table public.progress    enable row level security;
alter table public.settings    enable row level security;
alter table public.audit_log   enable row level security;

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin() or public.is_coach_of(id)
         or (role in ('coach', 'admin') and public.is_staff()));
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

drop policy if exists invitations_admin on public.invitations;
create policy invitations_admin on public.invitations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists progress_read on public.progress;
create policy progress_read on public.progress for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.is_coach_of(user_id));
drop policy if exists progress_write on public.progress;
create policy progress_write on public.progress for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists progress_update on public.progress;
create policy progress_update on public.progress for update to authenticated
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

drop policy if exists settings_read on public.settings;
create policy settings_read on public.settings for select to authenticated using (true);
drop policy if exists settings_write on public.settings;
create policy settings_write on public.settings for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists audit_read on public.audit_log;
create policy audit_read on public.audit_log for select to authenticated using (public.is_admin());

create or replace function public.log_settings() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    insert into public.audit_log (actor, action, target) values (auth.uid(), 'changed settings', 'course');
  end if;
  return new;
end $$;
drop trigger if exists log_settings on public.settings;
create trigger log_settings after update on public.settings
  for each row execute function public.log_settings();

grant usage on schema public to anon, authenticated;
grant execute on function public.is_invited(text) to anon, authenticated;
grant execute on function public.reset_attempts(uuid) to authenticated;
grant select, insert, update, delete on public.profiles, public.invitations, public.progress, public.settings to authenticated;
grant select on public.audit_log to authenticated;
