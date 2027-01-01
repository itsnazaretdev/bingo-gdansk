-- Bingo Gdańsk: base de datos y almacenamiento de fotos en Supabase.
-- Pegar entero en Supabase > SQL Editor > New query > Run.
-- Es seguro ejecutarlo más de una vez.

-- ───────────── Tablas ─────────────
create table if not exists public.trips (
  id          uuid primary key default gen_random_uuid(),
  code_hash   text unique not null,          -- sha256 del código de vuelo; el código nunca se guarda
  name        text not null default 'Viaje',
  created_at  timestamptz not null default now()
);

create table if not exists public.members (
  trip_id    uuid not null references public.trips(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (trip_id, user_id)
);

create table if not exists public.progress (
  trip_id     uuid primary key references public.trips(id) on delete cascade,
  bingo       int[]  not null default '{}',
  retos       text[] not null default '{}',
  quiz        jsonb  not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  constraint bingo_max check (cardinality(bingo) <= 9),
  constraint retos_max check (cardinality(retos) <= 5),
  constraint quiz_small check (pg_column_size(quiz) < 1000)
);

create table if not exists public.photos (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips(id) on delete cascade,
  cell        int  not null check (cell between 0 and 8),
  path        text not null unique,
  created_by  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);
create index if not exists photos_trip_idx on public.photos(trip_id, cell);

-- ───────────── Permisos mínimos ─────────────
-- El proyecto se crea sin "Grant API access to new tables automatically",
-- así que se conceden a mano solo los permisos que usa la app.
revoke all on public.trips, public.members, public.progress, public.photos from anon, authenticated;
grant usage on schema public to authenticated;
grant select on public.trips, public.members, public.progress, public.photos to authenticated;
grant insert, delete on public.photos to authenticated;

-- ───────────── Seguridad por filas (RLS) ─────────────
alter table public.trips    enable row level security;
alter table public.members  enable row level security;
alter table public.progress enable row level security;
alter table public.photos   enable row level security;

create or replace function public.is_member(p_trip uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where trip_id = p_trip and user_id = auth.uid());
$$;

drop policy if exists "ver mi viaje"      on public.trips;
drop policy if exists "ver mis viajes"    on public.members;
drop policy if exists "ver progreso"      on public.progress;
drop policy if exists "ver fotos"         on public.photos;
drop policy if exists "subir fotos"       on public.photos;
drop policy if exists "borrar fotos"      on public.photos;

create policy "ver mi viaje"   on public.trips    for select to authenticated using (public.is_member(id));
create policy "ver mis viajes" on public.members  for select to authenticated using (user_id = auth.uid());
create policy "ver progreso"   on public.progress for select to authenticated using (public.is_member(trip_id));
create policy "ver fotos"      on public.photos   for select to authenticated using (public.is_member(trip_id));
create policy "subir fotos"    on public.photos   for insert to authenticated
  with check (public.is_member(trip_id) and created_by = auth.uid()
              and path like trip_id::text || '/' || cell::text || '/%');
create policy "borrar fotos"   on public.photos   for delete to authenticated using (public.is_member(trip_id));

-- El progreso solo se cambia con estas funciones (no hay política de update directa).

-- ───────────── Funciones ─────────────
create or replace function public.join_trip(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_trip uuid;
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  select id into v_trip from public.trips
   where code_hash = encode(sha256(convert_to(upper(trim(p_code)), 'UTF8')), 'hex');
  if v_trip is null then raise exception 'Código de vuelo incorrecto' using errcode = 'P0002'; end if;
  insert into public.members(trip_id, user_id) values (v_trip, auth.uid()) on conflict do nothing;
  insert into public.progress(trip_id) values (v_trip) on conflict do nothing;
  return v_trip;
end $$;

create or replace function public.toggle_bingo(p_trip uuid, p_cell int, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member(p_trip) then raise exception 'No autorizado' using errcode = '42501'; end if;
  if p_cell not between 0 and 8 then raise exception 'Casilla no válida'; end if;
  update public.progress
     set bingo = case when p_on then array_append(array_remove(bingo, p_cell), p_cell)
                      else array_remove(bingo, p_cell) end,
         updated_at = now()
   where trip_id = p_trip;
end $$;

create or replace function public.toggle_reto(p_trip uuid, p_reto text, p_on boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member(p_trip) then raise exception 'No autorizado' using errcode = '42501'; end if;
  if p_reto !~ '^0-[0-4]$' then raise exception 'Reto no válido'; end if;
  update public.progress
     set retos = case when p_on then array_append(array_remove(retos, p_reto), p_reto)
                      else array_remove(retos, p_reto) end,
         updated_at = now()
   where trip_id = p_trip;
end $$;

create or replace function public.answer_quiz(p_trip uuid, p_q int, p_opt int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member(p_trip) then raise exception 'No autorizado' using errcode = '42501'; end if;
  if p_q not between 0 and 4 or p_opt not between 0 and 2 then raise exception 'Respuesta no válida'; end if;
  update public.progress
     set quiz = case when quiz ? p_q::text then quiz else quiz || jsonb_build_object(p_q::text, p_opt) end,
         updated_at = now()
   where trip_id = p_trip;
end $$;

create or replace function public.reset_progress(p_trip uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member(p_trip) then raise exception 'No autorizado' using errcode = '42501'; end if;
  update public.progress set bingo = '{}', retos = '{}', quiz = '{}'::jsonb, updated_at = now()
   where trip_id = p_trip;
end $$;

revoke all on function public.join_trip(text), public.toggle_bingo(uuid,int,boolean),
  public.toggle_reto(uuid,text,boolean), public.answer_quiz(uuid,int,int),
  public.reset_progress(uuid), public.is_member(uuid) from public, anon;
grant execute on function public.join_trip(text), public.toggle_bingo(uuid,int,boolean),
  public.toggle_reto(uuid,text,boolean), public.answer_quiz(uuid,int,int),
  public.reset_progress(uuid), public.is_member(uuid) to authenticated;

-- ───────────── Tiempo real ─────────────
do $$ begin
  begin alter publication supabase_realtime add table public.progress; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.photos;   exception when duplicate_object then null; end;
end $$;

-- ───────────── Fotos (Storage) ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg'];

drop policy if exists "fotos: ver"    on storage.objects;
drop policy if exists "fotos: subir"  on storage.objects;
drop policy if exists "fotos: borrar" on storage.objects;

create policy "fotos: ver" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and exists (
    select 1 from public.members m
     where m.trip_id::text = (storage.foldername(name))[1] and m.user_id = auth.uid()));
create policy "fotos: subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and exists (
    select 1 from public.members m
     where m.trip_id::text = (storage.foldername(name))[1] and m.user_id = auth.uid()));
create policy "fotos: borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and exists (
    select 1 from public.members m
     where m.trip_id::text = (storage.foldername(name))[1] and m.user_id = auth.uid()));

-- ───────────── Trivia por persona (002_trivia_por_persona.sql) ─────────────

alter table public.progress add column if not exists quiz_by jsonb not null default '{}'::jsonb;
alter table public.progress drop constraint if exists quiz_by_small;
alter table public.progress add constraint quiz_by_small check (pg_column_size(quiz_by) < 2000);

create or replace function public.answer_quiz_by(p_trip uuid, p_person text, p_q int, p_opt int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member(p_trip) then raise exception 'No autorizado' using errcode = '42501'; end if;
  if p_person not in ('adrian', 'antonio', 'mari') then raise exception 'Tripulante no válido'; end if;
  if p_q not between 0 and 4 or p_opt not between 0 and 2 then raise exception 'Respuesta no válida'; end if;
  update public.progress
     set quiz_by = case
           when (quiz_by -> p_person) ? p_q::text then quiz_by   -- no se cambia una respuesta ya dada
           else jsonb_set(quiz_by, array[p_person],
                          coalesce(quiz_by -> p_person, '{}'::jsonb) || jsonb_build_object(p_q::text, p_opt), true)
         end,
         updated_at = now()
   where trip_id = p_trip;
end $$;

create or replace function public.reset_progress(p_trip uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member(p_trip) then raise exception 'No autorizado' using errcode = '42501'; end if;
  update public.progress
     set bingo = '{}', retos = '{}', quiz = '{}'::jsonb, quiz_by = '{}'::jsonb, updated_at = now()
   where trip_id = p_trip;
end $$;

revoke all on function public.answer_quiz_by(uuid, text, int, int) from public, anon;
grant execute on function public.answer_quiz_by(uuid, text, int, int) to authenticated;
