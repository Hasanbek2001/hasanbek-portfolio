-- Hasanbek Portfolio: Supabase sozlamasi (bir marta ishga tushiring; qayta ishga tushirsa ham xavfsiz)

-- 1) Admin ro'yxati va tekshiruv funksiyasi (siyosatlardan OLDIN yaratilishi shart)
create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.portfolio_admins enable row level security;

create or replace function public.is_portfolio_admin()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.portfolio_admins where user_id = auth.uid()); $$;

drop policy if exists "Admins can read admin list" on public.portfolio_admins;
create policy "Admins can read admin list" on public.portfolio_admins
for select using (public.is_portfolio_admin());

-- 2) Loyihalar jadvali
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('Interior','Exterior')),
  type text,
  location text,
  year text,
  description text,
  cover_url text,
  gallery_urls jsonb not null default '[]'::jsonb,
  video_url text,
  animation_url text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.projects enable row level security;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;
drop trigger if exists projects_touch on public.projects;
create trigger projects_touch before update on public.projects
for each row execute function public.touch_updated_at();

drop policy if exists "Public can view published projects" on public.projects;
create policy "Public can view published projects" on public.projects
for select using (published = true or public.is_portfolio_admin());

drop policy if exists "Admins can insert projects" on public.projects;
create policy "Admins can insert projects" on public.projects
for insert with check (public.is_portfolio_admin());

drop policy if exists "Admins can update projects" on public.projects;
create policy "Admins can update projects" on public.projects
for update using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

drop policy if exists "Admins can delete projects" on public.projects;
create policy "Admins can delete projects" on public.projects
for delete using (public.is_portfolio_admin());

-- 3) Rasm/video uchun xotira (bucket)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-media', 'project-media', true, 52428800,
  array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm','video/quicktime'])
on conflict (id) do update set public = true, file_size_limit = 52428800;

drop policy if exists "Public can view project media" on storage.objects;
create policy "Public can view project media" on storage.objects
for select using (bucket_id = 'project-media');

drop policy if exists "Admins can upload project media" on storage.objects;
create policy "Admins can upload project media" on storage.objects
for insert with check (bucket_id = 'project-media' and public.is_portfolio_admin());

drop policy if exists "Admins can update project media" on storage.objects;
create policy "Admins can update project media" on storage.objects
for update using (bucket_id = 'project-media' and public.is_portfolio_admin())
with check (bucket_id = 'project-media' and public.is_portfolio_admin());

drop policy if exists "Admins can delete project media" on storage.objects;
create policy "Admins can delete project media" on storage.objects
for delete using (bucket_id = 'project-media' and public.is_portfolio_admin());
