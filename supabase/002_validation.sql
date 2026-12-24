-- Incremental: no deletion or rewriting of existing user records.
begin;
create or replace function public.validate_ritmo_journal() returns trigger
language plpgsql set search_path='' as $$
declare pair record; item jsonb; field text; value jsonb;
begin
  if new.rev <> old.rev + 1 then raise exception 'Versão de diário inválida'; end if;
  if jsonb_typeof(new.data) <> 'object' then raise exception 'Diário inválido'; end if;
  if new.data ? 'food' then
    if jsonb_typeof(new.data->'food') <> 'object' then raise exception 'Diário alimentar inválido'; end if;
    for pair in select * from jsonb_each(new.data->'food') loop
      if pair.key !~ '^\d{4}-\d{2}-\d{2}$' or jsonb_typeof(pair.value) <> 'array' then raise exception 'Dia alimentar inválido'; end if;
      for item in select * from jsonb_array_elements(pair.value) loop
        if jsonb_typeof(item) <> 'object' or coalesce(length(item->>'name'),0) not between 1 and 400 then raise exception 'Alimento inválido'; end if;
        foreach field in array array['kcal','Proteína (g)','Carboidratos (g)','Gordura (g)','Fibras (g)','Açúcares (g)','Sódio (mg)','grams'] loop
          value := item->field;
          if value is null or value='null'::jsonb or value='""'::jsonb then continue; end if;
          if jsonb_typeof(value)<>'number' then raise exception 'Valor nutricional inválido'; end if;
          if (value::text)::numeric < 0 or (value::text)::numeric > 100000000 then raise exception 'Valor nutricional fora do limite'; end if;
          if field='grams' and ((value::text)::numeric<=0 or (value::text)::numeric>10000) then raise exception 'Porção inválida'; end if;
        end loop;
      end loop;
    end loop;
  end if;
  if new.data ? 'ex' then
    if jsonb_typeof(new.data->'ex') <> 'array' then raise exception 'Ficha inválida'; end if;
    for item in select * from jsonb_array_elements(new.data->'ex') loop
      if jsonb_typeof(item->'sets') is distinct from 'number' or (item->>'sets')::numeric not between 1 and 30 or (item->>'sets')::numeric<>trunc((item->>'sets')::numeric) then raise exception 'Número de séries inválido'; end if;
      if jsonb_typeof(item->'day') is distinct from 'number' or (item->>'day')::numeric not between 0 and 6 or (item->>'day')::numeric<>trunc((item->>'day')::numeric) then raise exception 'Dia inválido'; end if;
    end loop;
  end if;
  return new;
end $$;
drop trigger if exists validate_ritmo_journal on public.journals;
create trigger validate_ritmo_journal before update on public.journals for each row execute function public.validate_ritmo_journal();
commit;
