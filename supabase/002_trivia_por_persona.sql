-- Trivia por persona: cada tripulante guarda sus propias respuestas.
-- Pegar en Supabase > SQL Editor > Run. Es seguro ejecutarlo más de una vez.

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
