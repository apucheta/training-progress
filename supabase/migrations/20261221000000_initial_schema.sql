create table public.weight_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  measured_on date not null,
  weight_kg numeric(5, 2) not null check (weight_kg between 20 and 400),
  created_at timestamptz not null default now(),
  unique (user_id, measured_on)
);

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  taken_on date not null,
  note text not null default '' check (char_length(note) <= 500),
  photo_path text not null unique check (split_part(photo_path, '/', 1) = user_id::text),
  created_at timestamptz not null default now()
);

create table public.training_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  trained_on date not null,
  duration_minutes integer not null check (duration_minutes between 1 and 600),
  feeling smallint not null check (feeling between 1 and 5),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);

create index check_ins_user_date on public.check_ins (user_id, taken_on);
create index training_sessions_user_date on public.training_sessions (user_id, trained_on);

alter table public.weight_entries enable row level security;
alter table public.check_ins enable row level security;
alter table public.training_sessions enable row level security;

revoke all on public.weight_entries, public.check_ins, public.training_sessions from anon, authenticated;
grant select, insert, update, delete
  on public.weight_entries, public.check_ins, public.training_sessions to authenticated;

create policy "own weight entries" on public.weight_entries
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own check ins" on public.check_ins
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "own training sessions" on public.training_sessions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('progress-photos', 'progress-photos', false, 5242880, array['image/jpeg']);

create policy "read own progress photos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "upload own progress photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "delete own progress photos" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
