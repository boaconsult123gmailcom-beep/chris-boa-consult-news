-- CHRIS BOA CONSULT: Supabase database and security setup
-- Run this whole script in Supabase Dashboard > SQL Editor.
-- Then create an Auth user and add that user's UUID to public.admin_users.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text not null,
  excerpt text not null,
  body text not null,
  image_url text,
  author text not null default 'Chris Boa Consult',
  featured boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists articles_published_created_idx
  on public.articles (published, created_at desc);
create index if not exists articles_slug_idx on public.articles (slug);

alter table public.admin_users enable row level security;
alter table public.articles enable row level security;

-- Admin membership can only be read by the signed-in user whose ID matches.
drop policy if exists "Admins can read own admin record" on public.admin_users;
create policy "Admins can read own admin record"
on public.admin_users for select to authenticated
using (user_id = auth.uid());

drop policy if exists "Public can read published articles" on public.articles;
create policy "Public can read published articles"
on public.articles for select to anon, authenticated
using (published = true);

drop policy if exists "Admins can read all articles" on public.articles;
create policy "Admins can read all articles"
on public.articles for select to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "Admins can insert articles" on public.articles;
create policy "Admins can insert articles"
on public.articles for insert to authenticated
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "Admins can update articles" on public.articles;
create policy "Admins can update articles"
on public.articles for update to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "Admins can delete articles" on public.articles;
create policy "Admins can delete articles"
on public.articles for delete to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- Public image bucket. Upload/delete is restricted to authenticated admins.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('news-images', 'news-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view news images" on storage.objects;
create policy "Public can view news images"
on storage.objects for select
using (bucket_id = 'news-images');

drop policy if exists "Admins can upload news images" on storage.objects;
create policy "Admins can upload news images"
on storage.objects for insert to authenticated
with check (bucket_id = 'news-images' and exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "Admins can update news images" on storage.objects;
create policy "Admins can update news images"
on storage.objects for update to authenticated
using (bucket_id = 'news-images' and exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (bucket_id = 'news-images' and exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "Admins can delete news images" on storage.objects;
create policy "Admins can delete news images"
on storage.objects for delete to authenticated
using (bucket_id = 'news-images' and exists (select 1 from public.admin_users a where a.user_id = auth.uid()));


-- Keep updated_at current whenever an article is edited.
create or replace function public.set_article_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists articles_set_updated_at on public.articles;
create trigger articles_set_updated_at
before update on public.articles
for each row execute function public.set_article_updated_at();
