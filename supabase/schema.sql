-- ============================================================================
-- Tracker & Simulator IPK — SIAP UNDIP
-- Skema Database PostgreSQL & Row Level Security (RLS) untuk Supabase
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Tabel public.profiles
create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nama text not null default '',
  nim text not null default '',
  prodi text not null default '',
  universitas text not null default 'Universitas Diponegoro',
  target_ipk numeric(3, 2) not null default 3.51 check (target_ipk >= 0 and target_ipk <= 4.00),
  updated_at timestamptz not null default now()
);

-- 2. Tabel public.courses
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  semester int not null check (semester between 1 and 8),
  kode text not null default '',
  mata_kuliah text not null default '',
  sks int not null check (sks between 1 and 12),
  nilai_huruf text null check (
    nilai_huruf is null
    or nilai_huruf in ('A', 'AB', 'B', 'BC', 'C', 'D', 'E')
  ),
  status text not null default 'Final' check (status in ('Final', 'Proses')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Index untuk mempercepat query per user dan semester
create index if not exists idx_courses_user_semester
  on public.courses (user_id, semester, created_at);

-- Trigger fungsi untuk memperbarui updated_at secara otomatis
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.handle_updated_at();

drop trigger if exists set_courses_updated_at on public.courses;
create trigger set_courses_updated_at
  before update on public.courses
  for each row
  execute function public.handle_updated_at();

-- Trigger opsional: otomatis membuat baris profil saat user baru mendaftar
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, nama, universitas, target_ipk)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nama', ''),
    'Universitas Diponegoro',
    3.51
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ============================================================================
-- Row Level Security (RLS)
-- Setiap mahasiswa hanya dapat membaca dan mengubah datanya sendiri
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.courses enable row level security;

-- Policies untuk public.profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  using (auth.uid() = user_id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles
  for delete
  using (auth.uid() = user_id);

-- Policies untuk public.courses
drop policy if exists "courses_select_own" on public.courses;
create policy "courses_select_own"
  on public.courses
  for select
  using (auth.uid() = user_id);

drop policy if exists "courses_insert_own" on public.courses;
create policy "courses_insert_own"
  on public.courses
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "courses_update_own" on public.courses;
create policy "courses_update_own"
  on public.courses
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "courses_delete_own" on public.courses;
create policy "courses_delete_own"
  on public.courses
  for delete
  using (auth.uid() = user_id);
