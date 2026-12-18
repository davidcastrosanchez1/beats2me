-- Beats2me — pestaña Marketing del panel /admin (calendario de contenido y publicación en Instagram)
-- Ejecutar una vez en Supabase: SQL Editor → New query → pegar → Run.
-- Requiere haber ejecutado antes supabase/escucha.sql (usa public.is_admin()).
-- Seguridad: solo los admins leen y escriben. Las imágenes y videos van al bucket público «marketing»
-- porque Instagram necesita una URL pública para descargarlos al publicar; solo los admins pueden subirlos.

-- ---------- Publicaciones (ideas, borradores, programadas y publicadas) ----------
create table if not exists public.mk_posts (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  title           text not null check (char_length(title) between 1 and 200),
  kind            text not null default 'post' check (kind in ('post', 'carrusel', 'story', 'reel')),
  status          text not null default 'idea' check (status in ('idea', 'borrador', 'aprobado', 'programado', 'procesando', 'publicado', 'error')),
  campaign        text check (char_length(campaign) <= 100),
  caption         text check (char_length(caption) <= 2200),
  media           jsonb not null default '[]'::jsonb check (jsonb_typeof(media) = 'array' and jsonb_array_length(media) <= 10),
  scheduled_at    timestamptz,
  published_at    timestamptz,
  notes           text check (char_length(notes) <= 5000),
  ig_container_id text,
  ig_media_id     text,
  ig_permalink    text,
  last_error      text check (char_length(last_error) <= 2000),
  attempts        int not null default 0
);

create index if not exists mk_posts_sched_idx on public.mk_posts (scheduled_at);
create index if not exists mk_posts_status_idx on public.mk_posts (status);

create or replace function public.mk_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists mk_posts_touch on public.mk_posts;
create trigger mk_posts_touch before update on public.mk_posts for each row execute function public.mk_touch();

alter table public.mk_posts enable row level security;
revoke all on table public.mk_posts from anon, authenticated;
grant select, insert, update, delete on table public.mk_posts to authenticated;

drop policy if exists "admin gestiona marketing" on public.mk_posts;
create policy "admin gestiona marketing" on public.mk_posts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Archivos (bucket público de solo lectura) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('marketing', 'marketing', true, 52428800, array['image/jpeg', 'image/png', 'video/mp4', 'video/quicktime'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin sube marketing" on storage.objects;
create policy "admin sube marketing" on storage.objects
  for insert to authenticated with check (bucket_id = 'marketing' and public.is_admin());
drop policy if exists "admin edita marketing" on storage.objects;
create policy "admin edita marketing" on storage.objects
  for update to authenticated using (bucket_id = 'marketing' and public.is_admin());
drop policy if exists "admin borra marketing" on storage.objects;
create policy "admin borra marketing" on storage.objects
  for delete to authenticated using (bucket_id = 'marketing' and public.is_admin());
drop policy if exists "admin lista marketing" on storage.objects;
create policy "admin lista marketing" on storage.objects
  for select to authenticated using (bucket_id = 'marketing' and public.is_admin());

-- ---------- Contactos de la web en el resumen de Marketing ----------
-- Los admins pueden leer y marcar los contactos del formulario de la portada (tabla leads).
grant select, update (status) on table public.leads to authenticated;
drop policy if exists "admin lee contactos" on public.leads;
create policy "admin lee contactos" on public.leads
  for select to authenticated using (public.is_admin());
drop policy if exists "admin marca contactos" on public.leads;
create policy "admin marca contactos" on public.leads
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Token de Instagram renovado automáticamente (solo lo lee el servidor) ----------
-- Sin permisos para anon ni authenticated: solo la clave secreta de Supabase (funciones de Vercel) lo usa.
create table if not exists public.mk_secrets (
  name       text primary key,
  value      text not null,
  seed       text,
  updated_at timestamptz not null default now()
);
alter table public.mk_secrets enable row level security;
revoke all on table public.mk_secrets from anon, authenticated;
