-- Beats2me — tabla de solicitudes del formulario de contacto
-- Ejecutar una sola vez en Supabase: SQL Editor → New query → pegar → Run.
-- Seguridad: la web (rol "anon") SOLO puede insertar filas nuevas.
-- No puede leer, editar ni borrar nada. Tú ves los datos en Table Editor.

create table if not exists public.leads (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 1 and 200),
  email       text not null check (char_length(email) <= 320 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  project     text check (char_length(project) <= 100),
  message     text not null check (char_length(message) between 1 and 5000),
  lang        text check (lang in ('es', 'en')),
  page        text check (char_length(page) <= 300),
  status      text not null default 'nuevo' check (status in ('nuevo', 'contactado', 'cerrado', 'spam'))
);

alter table public.leads enable row level security;

-- Solo inserción desde la web; ninguna lectura pública.
revoke all on table public.leads from anon, authenticated;
grant insert (name, email, project, message, lang, page) on table public.leads to anon;

drop policy if exists "web puede enviar solicitudes" on public.leads;
create policy "web puede enviar solicitudes"
  on public.leads
  for insert
  to anon
  with check (true);

create index if not exists leads_created_at_idx on public.leads (created_at desc);
