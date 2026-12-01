-- Beats2me Escucha — plataforma privada para compartir canciones (SoundCloud) con clientes.
-- Ejecutar una vez en Supabase: SQL Editor → New query → pegar → Run.
-- Antes de ejecutar: cambia CAMBIA_ESTE_CORREO@ejemplo.com (al final) por el correo con el que entrarás al panel.
--
-- Seguridad:
--  * El cliente (rol anon) NO tiene acceso directo a las tablas. Solo puede usar 4 funciones
--    y siempre con el código secreto del enlace: ver el proyecto, comentar, aprobar/pedir cambios
--    y registrar reproducciones.
--  * El panel /admin solo funciona para correos que estén en public.admins.

-- ---------- Tablas ----------
create table if not exists public.admins (
  email text primary key
);

create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  title       text not null check (char_length(title) between 1 and 200),
  client_name text check (char_length(client_name) <= 200),
  notes       text check (char_length(notes) <= 5000),
  share_code  text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 16),
  active      boolean not null default true
);

create table if not exists public.versions (
  id             uuid primary key default gen_random_uuid(),
  project_id     uuid not null references public.projects(id) on delete cascade,
  created_at     timestamptz not null default now(),
  label          text not null check (char_length(label) between 1 and 100),
  soundcloud_url text not null check (char_length(soundcloud_url) <= 500 and soundcloud_url ~ '^https://(on\.)?soundcloud\.com/'),
  notes          text check (char_length(notes) <= 5000),
  status         text not null default 'pendiente' check (status in ('pendiente', 'aprobada', 'cambios')),
  status_at      timestamptz
);

create table if not exists public.comments (
  id          uuid primary key default gen_random_uuid(),
  version_id  uuid not null references public.versions(id) on delete cascade,
  created_at  timestamptz not null default now(),
  author      text not null check (author in ('cliente', 'beats2me')),
  name        text check (char_length(name) <= 100),
  body        text not null check (char_length(body) between 1 and 3000),
  at_seconds  numeric check (at_seconds is null or (at_seconds >= 0 and at_seconds < 36000))
);

create table if not exists public.plays (
  version_id  uuid not null references public.versions(id) on delete cascade,
  session     text not null check (char_length(session) between 8 and 64),
  started_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  max_seconds numeric not null default 0 check (max_seconds >= 0 and max_seconds < 36000),
  primary key (version_id, session)
);

create index if not exists versions_project_idx on public.versions (project_id);
create index if not exists comments_version_idx on public.comments (version_id);

-- ---------- Quién es admin ----------
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------- Permisos y RLS ----------
alter table public.admins   enable row level security;
alter table public.projects enable row level security;
alter table public.versions enable row level security;
alter table public.comments enable row level security;
alter table public.plays    enable row level security;

revoke all on public.admins, public.projects, public.versions, public.comments, public.plays from anon, authenticated;
grant select, insert, update, delete on public.projects, public.versions, public.comments, public.plays to authenticated;

drop policy if exists "admin projects" on public.projects;
create policy "admin projects" on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin versions" on public.versions;
create policy "admin versions" on public.versions for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin comments" on public.comments;
create policy "admin comments" on public.comments for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin plays" on public.plays;
create policy "admin plays" on public.plays for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Funciones para el cliente (con el código del enlace) ----------
create or replace function public.escucha_get(p_code text)
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_build_object(
    'title', p.title,
    'client', p.client_name,
    'notes', p.notes,
    'versions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', v.id, 'label', v.label, 'url', v.soundcloud_url, 'notes', v.notes,
        'status', v.status, 'status_at', v.status_at, 'created_at', v.created_at,
        'comments', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', c.id, 'author', c.author, 'name', c.name, 'body', c.body,
            'at', c.at_seconds, 'created_at', c.created_at) order by c.created_at)
          from public.comments c where c.version_id = v.id), '[]'::jsonb)
      ) order by v.created_at desc)
      from public.versions v where v.project_id = p.id), '[]'::jsonb)
  )
  from public.projects p
  where p.share_code = p_code and p.active;
$$;

create or replace function public._escucha_version_ok(p_code text, p_version uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.versions v join public.projects p on p.id = v.project_id
    where v.id = p_version and p.share_code = p_code and p.active
  );
$$;

create or replace function public.escucha_comment(p_code text, p_version uuid, p_name text, p_body text, p_at numeric)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare r public.comments;
begin
  if not public._escucha_version_ok(p_code, p_version) then
    raise exception 'enlace no válido';
  end if;
  insert into public.comments (version_id, author, name, body, at_seconds)
  values (p_version, 'cliente', nullif(left(trim(p_name), 100), ''), left(trim(p_body), 3000),
          case when p_at is null then null else round(greatest(p_at, 0), 1) end)
  returning * into r;
  return jsonb_build_object('id', r.id, 'author', r.author, 'name', r.name, 'body', r.body,
                            'at', r.at_seconds, 'created_at', r.created_at);
end;
$$;

create or replace function public.escucha_status(p_code text, p_version uuid, p_status text, p_name text, p_note text)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if p_status not in ('aprobada', 'cambios') then
    raise exception 'estado no válido';
  end if;
  if not public._escucha_version_ok(p_code, p_version) then
    raise exception 'enlace no válido';
  end if;
  update public.versions set status = p_status, status_at = now() where id = p_version;
  insert into public.comments (version_id, author, name, body)
  values (p_version, 'cliente', nullif(left(trim(p_name), 100), ''),
          left(case when p_status = 'aprobada' then '✅ Versión aprobada' else '✏️ Pidió cambios' end
               || coalesce(': ' || nullif(trim(p_note), ''), ''), 3000));
end;
$$;

create or replace function public.escucha_play(p_code text, p_version uuid, p_session text, p_seconds numeric)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if not public._escucha_version_ok(p_code, p_version) then
    return;
  end if;
  insert into public.plays (version_id, session, max_seconds)
  values (p_version, left(p_session, 64), least(greatest(coalesce(p_seconds, 0), 0), 35999))
  on conflict (version_id, session) do update
    set max_seconds = greatest(public.plays.max_seconds, excluded.max_seconds),
        updated_at = now();
end;
$$;

revoke all on function public.is_admin() from public, anon;
revoke all on function public._escucha_version_ok(text, uuid) from public, anon, authenticated;
revoke all on function public.escucha_get(text) from public;
revoke all on function public.escucha_comment(text, uuid, text, text, numeric) from public;
revoke all on function public.escucha_status(text, uuid, text, text, text) from public;
revoke all on function public.escucha_play(text, uuid, text, numeric) from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.escucha_get(text) to anon, authenticated;
grant execute on function public.escucha_comment(text, uuid, text, text, numeric) to anon, authenticated;
grant execute on function public.escucha_status(text, uuid, text, text, text) to anon, authenticated;
grant execute on function public.escucha_play(text, uuid, text, numeric) to anon, authenticated;

-- ---------- Tu correo de administrador ----------
insert into public.admins (email) values ('CAMBIA_ESTE_CORREO@ejemplo.com')
on conflict (email) do nothing;
