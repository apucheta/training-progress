create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  height_cm smallint not null check (height_cm between 120 and 230),
  range_min_kg numeric(5, 2) check (range_min_kg between 20 and 400),
  range_max_kg numeric(5, 2) check (range_max_kg between 20 and 400),
  check ((range_min_kg is null) = (range_max_kg is null)),
  check (range_min_kg < range_max_kg)
);

create table public.weight_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  started_on date not null,
  start_kg numeric(5, 2) not null check (start_kg between 20 and 400),
  target_kg numeric(5, 2) not null check (target_kg between 20 and 400),
  created_at timestamptz not null default now(),
  check (target_kg <> start_kg)
);

create index weight_goals_user_created on public.weight_goals (user_id, created_at);

alter table public.profiles enable row level security;
alter table public.weight_goals enable row level security;

revoke all on public.profiles, public.weight_goals from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert on public.weight_goals to authenticated;

create policy "own profile" on public.profiles
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own weight goals" on public.weight_goals
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

alter table public.training_sessions
  add column activity text not null default 'Boxeo'
  check (char_length(btrim(activity)) between 1 and 40);
