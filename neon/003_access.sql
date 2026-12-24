-- Apply on preview before production. No changes to stored rows.
-- The connection owner grants a restricted NOLOGIN role; each API transaction
-- switches into that role and sets its verified session user locally.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='ritmo_app') THEN
    CREATE ROLE ritmo_app NOLOGIN NOINHERIT NOBYPASSRLS;
  END IF;
  EXECUTE format('GRANT ritmo_app TO %I', current_user);
END $$;
GRANT USAGE ON SCHEMA ritmo TO ritmo_app;
GRANT SELECT ON ritmo.members,ritmo.journals,ritmo.consultations,ritmo.branding,ritmo.photos TO ritmo_app;
GRANT INSERT(id,label),UPDATE(role,coach) ON ritmo.members TO ritmo_app;
GRANT INSERT(id),UPDATE(data,rev) ON ritmo.journals TO ritmo_app;
GRANT INSERT(student_id,plan,intake),UPDATE(status) ON ritmo.consultations TO ritmo_app;
GRANT UPDATE(data) ON ritmo.branding TO ritmo_app;
GRANT INSERT(owner_id,path,mime,content),DELETE ON ritmo.photos TO ritmo_app;
CREATE OR REPLACE FUNCTION ritmo.actor() RETURNS uuid LANGUAGE sql STABLE SET search_path='' AS $$
 SELECT nullif(current_setting('ritmo.actor_id',true),'')::uuid
$$;
CREATE OR REPLACE FUNCTION ritmo.actor_role() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT role FROM ritmo.members WHERE id=ritmo.actor()
$$;
CREATE OR REPLACE FUNCTION ritmo.staff_can(target uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce(ritmo.actor_role()='admin' OR (ritmo.actor_role()='profissional' AND
 (target=ritmo.actor() OR EXISTS(SELECT 1 FROM ritmo.members WHERE id=target AND role='aluno' AND coach=ritmo.actor()))),false)
$$;
CREATE OR REPLACE FUNCTION ritmo.active(target uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM ritmo.consultations WHERE student_id=target AND status='active')
$$;
CREATE OR REPLACE FUNCTION ritmo.actor_plan() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT plan FROM ritmo.consultations WHERE student_id=ritmo.actor() AND status='active'
$$;
REVOKE ALL ON FUNCTION ritmo.actor(),ritmo.actor_role(),ritmo.staff_can(uuid),ritmo.active(uuid),ritmo.actor_plan() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ritmo.actor(),ritmo.actor_role(),ritmo.staff_can(uuid),ritmo.active(uuid),ritmo.actor_plan() TO ritmo_app;
ALTER TABLE ritmo.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE ritmo.journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE ritmo.consultations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ritmo.branding ENABLE ROW LEVEL SECURITY;
ALTER TABLE ritmo.photos ENABLE ROW LEVEL SECURITY;
CREATE POLICY member_read ON ritmo.members FOR SELECT TO ritmo_app USING (id=ritmo.actor() OR ritmo.staff_can(id));
CREATE POLICY member_insert ON ritmo.members FOR INSERT TO ritmo_app WITH CHECK (id=ritmo.actor() AND role='aluno' AND coach IS NULL);
CREATE POLICY member_admin ON ritmo.members FOR UPDATE TO ritmo_app USING (ritmo.actor_role()='admin' AND id<>ritmo.actor()) WITH CHECK (ritmo.actor_role()='admin' AND id<>ritmo.actor());
CREATE POLICY journal_read ON ritmo.journals FOR SELECT TO ritmo_app USING (ritmo.staff_can(id) OR (id=ritmo.actor() AND ritmo.active(id)));
CREATE POLICY journal_insert ON ritmo.journals FOR INSERT TO ritmo_app WITH CHECK (id=ritmo.actor() AND data='{}'::jsonb AND rev=0);
CREATE POLICY journal_update ON ritmo.journals FOR UPDATE TO ritmo_app USING (ritmo.staff_can(id) OR (id=ritmo.actor() AND ritmo.active(id))) WITH CHECK (ritmo.staff_can(id) OR (id=ritmo.actor() AND ritmo.active(id)));
CREATE POLICY consult_read ON ritmo.consultations FOR SELECT TO ritmo_app USING (student_id=ritmo.actor() OR ritmo.staff_can(student_id));
CREATE POLICY consult_insert ON ritmo.consultations FOR INSERT TO ritmo_app WITH CHECK (student_id=ritmo.actor() AND ritmo.actor_role()='aluno' AND status='pending');
CREATE POLICY consult_admin ON ritmo.consultations FOR UPDATE TO ritmo_app USING (ritmo.actor_role()='admin') WITH CHECK (ritmo.actor_role()='admin');
CREATE POLICY brand_read ON ritmo.branding FOR SELECT TO ritmo_app USING (ritmo.actor() IS NOT NULL);
CREATE POLICY brand_admin ON ritmo.branding FOR UPDATE TO ritmo_app USING (ritmo.actor_role()='admin') WITH CHECK (ritmo.actor_role()='admin');
CREATE POLICY photo_read ON ritmo.photos FOR SELECT TO ritmo_app USING (owner_id=ritmo.actor() AND (ritmo.actor_role() IN ('admin','profissional') OR ritmo.active(owner_id)));
CREATE POLICY photo_insert ON ritmo.photos FOR INSERT TO ritmo_app WITH CHECK (owner_id=ritmo.actor() AND (ritmo.actor_role() IN ('admin','profissional') OR ritmo.active(owner_id)));
CREATE POLICY photo_delete ON ritmo.photos FOR DELETE TO ritmo_app USING (owner_id=ritmo.actor() AND (ritmo.actor_role() IN ('admin','profissional') OR ritmo.active(owner_id)));
-- Student journal field authorization independent of the API.
CREATE OR REPLACE FUNCTION ritmo.student_journal_guard() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE allowed text[];
BEGIN
 IF current_user='ritmo_app' AND ritmo.actor_role()='aluno' THEN
  IF new.id<>ritmo.actor() OR ritmo.actor_plan() IS NULL THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  allowed := CASE ritmo.actor_plan() WHEN 'treino' THEN ARRAY['history','metrics','water'] WHEN 'dieta' THEN ARRAY['metrics','water','food','checks','favorites','savedMeals'] ELSE ARRAY['history','metrics','water','food','checks','favorites','savedMeals'] END;
  IF old.data - allowed IS DISTINCT FROM new.data - allowed THEN RAISE EXCEPTION 'Plano reservado ao profissional'; END IF;
 END IF;
 RETURN new;
END $$;
CREATE TRIGGER student_journal_guard BEFORE UPDATE ON ritmo.journals FOR EACH ROW EXECUTE FUNCTION ritmo.student_journal_guard();
