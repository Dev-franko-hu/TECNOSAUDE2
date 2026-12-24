-- New consultation workflow. Apply after 001 and 002 on a dedicated or compatible project.
begin;
create table public.consultations(
 student_id uuid primary key references public.members(id) on delete cascade,
 plan text not null check(plan in ('treino','dieta','completo')),
 status text not null default 'pending' check(status in ('pending','preparing','active','suspended')),
 intake jsonb not null check(jsonb_typeof(intake)='object' and octet_length(intake::text)<=16000 and length(trim(coalesce(intake->>'nome',''))) between 3 and 500 and length(trim(coalesce(intake->>'whatsapp',''))) between 10 and 500 and length(trim(coalesce(intake->>'objetivo',''))) between 1 and 500),
 consent_at timestamptz not null default now(),
 created_at timestamptz not null default now()
);
alter table public.consultations enable row level security;
revoke all on public.consultations from anon, authenticated;
grant select on public.consultations to authenticated;
grant insert(student_id,plan,intake) on public.consultations to authenticated;
grant update(status) on public.consultations to authenticated;
create policy consultation_read on public.consultations for select to authenticated using(exists(select 1 from public.members m where m.id=student_id));
create policy consultation_request on public.consultations for insert to authenticated with check(student_id=auth.uid() and public.my_role()='aluno' and status='pending');
create policy consultation_admin_status on public.consultations for update to authenticated using(public.my_role()='admin') with check(public.my_role()='admin');
create function public.has_active_consultation(student uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.consultations c where c.student_id=student and student=auth.uid() and c.status='active')
$$;
revoke all on function public.has_active_consultation(uuid) from public;
grant execute on function public.has_active_consultation(uuid) to authenticated;
-- Staff may prepare a plan before publication. Students may only see their own published plan.
drop policy access_log on public.journals;
create policy journal_read on public.journals for select to authenticated using(exists(select 1 from public.members m where m.id=journals.id) and (public.my_role() in ('admin','profissional') or (id=auth.uid() and public.has_active_consultation(id))));
create policy journal_write on public.journals for update to authenticated using(exists(select 1 from public.members m where m.id=journals.id) and (public.my_role() in ('admin','profissional') or (id=auth.uid() and public.has_active_consultation(id)))) with check(exists(select 1 from public.members m where m.id=journals.id) and (public.my_role() in ('admin','profissional') or (id=auth.uid() and public.has_active_consultation(id))));
-- Students can record progress without modifying the professional prescription.
create function public.protect_consultation_plan() returns trigger language plpgsql set search_path='' as $$
declare allowed text[] := array['history','metrics','water','food','checks','favorites','savedMeals']; chosen text;
begin
 if public.my_role()='aluno' then
  select c.plan into chosen from public.consultations c where c.student_id=auth.uid();
  if chosen='treino' then allowed:=array['history','metrics','water']; end if;
  if chosen='dieta' then allowed:=array['metrics','water','food','checks','favorites','savedMeals']; end if;
  if (new.data - allowed) is distinct from (old.data - allowed) then raise exception 'Somente a equipe pode alterar o plano profissional'; end if;
 end if;
 return new;
end $$;
create trigger protect_consultation_plan before update on public.journals for each row execute function public.protect_consultation_plan();
-- Publication requires the professional to prepare the relevant plan first.
create function public.check_consultation_publication() returns trigger language plpgsql set search_path='' as $$
declare doc jsonb;
begin
 if new.status='active' and old.status is distinct from 'active' then
   select data into doc from public.journals where id=new.student_id;
   if new.plan in ('treino','completo') and (jsonb_typeof(doc->'ex') is distinct from 'array' or coalesce(jsonb_array_length(doc->'ex'),0)=0) then raise exception 'Cadastre a ficha de treino antes de liberar'; end if;
   if new.plan in ('dieta','completo') and (jsonb_typeof(doc->'meals') is distinct from 'array' or coalesce(jsonb_array_length(doc->'meals'),0)=0) then raise exception 'Cadastre o plano alimentar antes de liberar'; end if;
 end if;
 return new;
end $$;
create trigger verify_publication before update on public.consultations for each row execute function public.check_consultation_publication();
-- Protect uploads as well. Photos are always private to their owner.
drop policy personal_media on storage.objects;
create policy personal_media on storage.objects for all to authenticated using(bucket_id='ritmo-private' and (storage.foldername(name))[1]=auth.uid()::text and (public.my_role() in ('admin','profissional') or public.has_active_consultation(auth.uid()))) with check(bucket_id='ritmo-private' and (storage.foldername(name))[1]=auth.uid()::text and (public.my_role() in ('admin','profissional') or public.has_active_consultation(auth.uid())));
commit;
