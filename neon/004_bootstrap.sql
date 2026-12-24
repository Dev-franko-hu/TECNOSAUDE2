-- Bootstrap the authenticated member's empty journal without exposing it.
-- ON CONFLICT(id) on a pending student's journal requires SELECT visibility,
-- which is deliberately denied by RLS. Keep initialization narrowly scoped.
CREATE OR REPLACE FUNCTION ritmo.ensure_own_journal() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF ritmo.actor() IS NULL OR NOT EXISTS (SELECT 1 FROM ritmo.members WHERE id=ritmo.actor()) THEN
  RAISE EXCEPTION 'Sessão inválida';
 END IF;
 INSERT INTO ritmo.journals(id) VALUES(ritmo.actor()) ON CONFLICT(id) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION ritmo.ensure_own_journal() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ritmo.ensure_own_journal() TO ritmo_app;
REVOKE INSERT(id) ON ritmo.journals FROM ritmo_app;
