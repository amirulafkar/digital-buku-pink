-- Supabase (demo): create the two application roles once and close the schema to Supabase's built-in API roles.
-- Run from your PC as Supabase's `postgres` role (the owner role of a new project). Use the connection the project's
-- Connect page gives you for a SESSION (not transaction) connection; read that page, do not guess the host or user format.
--
--   export PGHOST='<host from the Connect page>' PGPORT=5432 PGDATABASE=postgres PGUSER='<postgres user, may look like postgres.<project-ref>>' PGPASSWORD='<database password>' PGSSLMODE=verify-full PGSSLROOTCERT='<path to Supabase CA certificate, downloaded from the dashboard>'
--   export DBP_OWNER_PASSWORD='<new strong password, 16+ characters>' DBP_APP_PASSWORD='<a different strong password, 16+ characters>'
--   psql -f db/supabase/01-roles.sql
--
-- Passwords come from the psql variables owner_pw and app_pw, or (if not passed with -v) the environment variables above through \getenv,
-- so they never appear on a command line. This file holds no secret. Safe to run again.
--
-- dbp_owner : runs migrations and the one-off seed from your PC. Owns the tables. Never used by the API.
-- dbp_app   : what the API uses. DML only; the S1_Init migration grants table rights, removes UPDATE, DELETE and TRUNCATE on audit_log
--             and installs the append-only trigger. A table owner can drop triggers, so the API must never run as dbp_owner.
-- Run this BEFORE `dotnet ef database update` (the migration only grants rights if dbp_app exists), and run 02-harden.sql AFTER it.
--
-- Hardening part (Supabase only): a Supabase project ships a Data API (PostgREST) and the roles anon and authenticated, and default
-- privileges that can give them rights on new tables. These tables must never be reachable that way. This script removes the schema
-- rights of those roles and the default privileges (for tables created by dbp_owner, postgres and supabase_admin, whichever exist); 02-harden.sql then strips table rights and turns on
-- row level security. ALSO switch the Data API off in the project settings (the exact setting name may differ; read the live page).
-- TLS: verify-full checks the server certificate against Supabase's CA and the host name. If your host name does not verify (read the Supabase
-- SSL page; the pooler host may differ from the certificate), the KNOWN WEAKER fallback is PGSSLMODE=require, which encrypts but does not prove who answered.
-- Each REVOKE below is wrapped so a managed-platform restriction prints a NOTICE instead of stopping the script; read any NOTICE.

\set ON_ERROR_STOP on
\if :{?owner_pw}
\else
  \getenv owner_pw DBP_OWNER_PASSWORD
\endif
\if :{?app_pw}
\else
  \getenv app_pw DBP_APP_PASSWORD
\endif
\if :{?owner_pw}
\else
  \echo 'owner_pw is not set (use -v owner_pw=... or DBP_OWNER_PASSWORD)'
  \quit
\endif
\if :{?app_pw}
\else
  \echo 'app_pw is not set (use -v app_pw=... or DBP_APP_PASSWORD)'
  \quit
\endif

SELECT (length(:'owner_pw') < 16 OR length(:'app_pw') < 16 OR :'owner_pw' = :'app_pw') AS weak \gset
\if :weak
  \echo 'Passwords must be at least 16 characters and different from each other.'
  \quit
\endif

SELECT 'CREATE ROLE dbp_owner LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE'
  WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dbp_owner') \gexec
SELECT 'CREATE ROLE dbp_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE'
  WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dbp_app') \gexec
SELECT format('ALTER ROLE dbp_owner PASSWORD %L', :'owner_pw') \gexec
SELECT format('ALTER ROLE dbp_app PASSWORD %L', :'app_pw') \gexec

SELECT format('GRANT CONNECT ON DATABASE %I TO dbp_owner, dbp_app', current_database()) \gexec
GRANT USAGE, CREATE ON SCHEMA public TO dbp_owner;
GRANT USAGE ON SCHEMA public TO dbp_app;

-- Close the schema to the Data API roles (only the roles that exist: a plain Postgres has none of them).
DO $$
DECLARE r text; c text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon', 'authenticated', 'service_role'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
      BEGIN
        EXECUTE format('REVOKE ALL ON SCHEMA public FROM %I', r);
      EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'could not revoke schema public from %: %', r, SQLERRM;
      END;
      -- Tables, sequences and functions created later (by dbp_owner, and by the platform roles whose default privileges Supabase sets up)
      -- must not inherit grants for these roles. Check the result with ddp (see docs/deploy-demo.md).
      FOREACH c IN ARRAY ARRAY['dbp_owner', 'postgres', 'supabase_admin'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = c) THEN
          BEGIN
            EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON TABLES FROM %I', c, r);
            EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', c, r);
            EXECUTE format('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', c, r);
          EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'could not change default privileges for % vs %: % (02-harden.sql still revokes on the real tables)', c, r, SQLERRM;
          END;
        END IF;
      END LOOP;
    END IF;
  END LOOP;
END $$;

\echo 'Roles ready: dbp_owner (migrations, seed) and dbp_app (API, DML only). Next: dotnet ef database update as dbp_owner, then db/supabase/02-harden.sql as dbp_owner.'
