-- À coller dans Supabase → SQL Editor → New query → Run
-- Crée la table qui stocke les données de chaque compte (profil, séances, cases perso…)

create table if not exists public.user_data (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Sécurité : chaque utilisateur ne peut lire et modifier QUE ses propres données
alter table public.user_data enable row level security;

drop policy if exists "lecture perso" on public.user_data;
drop policy if exists "creation perso" on public.user_data;
drop policy if exists "modif perso" on public.user_data;

create policy "lecture perso" on public.user_data
  for select using (auth.uid() = user_id);

create policy "creation perso" on public.user_data
  for insert with check (auth.uid() = user_id);

create policy "modif perso" on public.user_data
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
