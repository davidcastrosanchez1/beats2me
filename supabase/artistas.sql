-- Beats2me — solicitudes de artistas (formulario /artistas)
-- Ejecutar una vez en Supabase: SQL Editor → New query → pegar → Run.
-- Requiere haber ejecutado antes supabase/escucha.sql (usa public.is_admin()).
-- Seguridad: la web (anon) SOLO puede insertar solicitudes; solo los admins las leen y gestionan.

create table if not exists public.artist_requests (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  artist_name    text not null check (char_length(artist_name) between 1 and 120),
  contact_name   text check (char_length(contact_name) <= 120),
  email          text not null check (char_length(email) <= 320 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  whatsapp       text check (char_length(whatsapp) <= 40),
  country        text check (char_length(country) <= 80),
  artist_type    text check (artist_type in ('solista', 'banda', 'productor', 'otro')),
  instagram      text check (char_length(instagram) <= 200),
  tiktok         text check (char_length(tiktok) <= 200),
  spotify        text check (char_length(spotify) <= 300),
  youtube        text check (char_length(youtube) <= 300),
  genres         text[] check (cardinality(genres) <= 15),
  energy         text check (energy in ('lenta', 'media', 'bailable', 'varias')),
  refs           text check (char_length(refs) <= 1000),
  mode           text not null check (mode in ('catalogo', 'cocomposicion', 'llave-en-mano', 'no-se')),
  song_wish      text check (char_length(song_wish) <= 2000),
  session_type   text check (session_type in ('online', 'presencial')),
  timing         text check (timing in ('pronto', '1-3', '3-6', 'sin-fecha')),
  message        text check (char_length(message) <= 3000),
  lang           text check (lang in ('es', 'en')),
  status         text not null default 'nuevo' check (status in ('nuevo', 'agendado', 'en-proceso', 'cerrado', 'descartado')),
  admin_notes    text check (char_length(admin_notes) <= 5000)
);

create index if not exists artist_requests_created_idx on public.artist_requests (created_at desc);

alter table public.artist_requests enable row level security;

revoke all on table public.artist_requests from anon, authenticated;
grant insert (artist_name, contact_name, email, whatsapp, country, artist_type, instagram, tiktok, spotify, youtube,
              genres, energy, refs, mode, song_wish, session_type, timing, message, lang)
  on table public.artist_requests to anon;
grant select, update, delete on table public.artist_requests to authenticated;

drop policy if exists "web envia solicitudes de artistas" on public.artist_requests;
create policy "web envia solicitudes de artistas" on public.artist_requests
  for insert to anon with check (true);

drop policy if exists "admin gestiona solicitudes de artistas" on public.artist_requests;
create policy "admin gestiona solicitudes de artistas" on public.artist_requests
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
