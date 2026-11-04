-- Supabase (demo): run AFTER every `dotnet ef database update`, as dbp_owner (it owns the tables). Safe to run again; it covers every
-- table that exists now, so re-run it after any migration that adds a table.
--
--   export PGHOST='<host from the Connect page>' PGPORT=5432 PGDATABASE=postgres PGUSER='<dbp_owner, with the project suffix the Connect page shows if any>' PGPASSWORD="$DBP_OWNER_PASSWORD" PGSSLMODE=verify-full PGSSLROOTCERT='<path to Supabase CA certificate>'
--   psql -f db/supabase/02-harden.sql
--
-- What it does, as defence in depth (the Data API must ALSO be switched off in the project settings):
--   1. Removes every right on tables, sequences and functions in schema public from anon, authenticated and service_role (when they exist).
--   2. Turns row level security ON for every table. Owners bypass it (migrations keep working); the API role dbp_app is not an owner, so it
--      gets ONE policy per table that allows everything it is already granted (grants still decide: audit_log stays insert and select only).
--      Row level security with no policy at all would leave dbp_app seeing zero rows and break the API, so dbp_app gets the policy and
--      anon, authenticated and every other role get none (they hold no rights either).
--   3. __EFMigrationsHistory gets row level security and no policy: only the owner reads it.
\set ON_ERROR_STOP on

DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated', 'service_role'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', r);
      EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %I', r);
    END IF;
  END LOOP;
END $$;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC;

DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.relname);
    EXECUTE format('DROP POLICY IF EXISTS dbp_app_all ON public.%I', t.relname);
    IF t.relname <> '__EFMigrationsHistory' THEN
      EXECUTE format('CREATE POLICY dbp_app_all ON public.%I FOR ALL TO dbp_app USING (true) WITH CHECK (true)', t.relname);
    END IF;
  END LOOP;
END $$;

-- Report: every public table, its row level security flag and who holds rights. Read it.
SELECT c.relname AS table_name, c.relrowsecurity AS rls_on,
       (SELECT string_agg(DISTINCT g.grantee, ',' ORDER BY g.grantee) FROM information_schema.role_table_grants g WHERE g.table_schema = 'public' AND g.table_name = c.relname) AS roles_with_rights
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p') ORDER BY 1;
