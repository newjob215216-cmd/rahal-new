-- Disposable local experiment ONLY. All objects live in fresh local clusters.
CREATE ROLE lease_guard_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE
  NOINHERIT NOREPLICATION NOBYPASSRLS;
CREATE SCHEMA lease_guard AUTHORIZATION lease_guard_owner;
CREATE SCHEMA lease_crypto;
CREATE EXTENSION pgcrypto WITH SCHEMA lease_crypto;
GRANT USAGE ON SCHEMA lease_crypto TO lease_guard_owner;
GRANT EXECUTE ON FUNCTION lease_crypto.hmac(bytea,bytea,text) TO lease_guard_owner;
DO $$ BEGIN
  EXECUTE format('GRANT TEMP ON DATABASE %I TO lease_guard_owner',current_database());
END $$;
SET ROLE lease_guard_owner;
CREATE TABLE lease_guard.key(bytes bytea NOT NULL);
CREATE TABLE lease_guard.effects(lease text PRIMARY KEY, target integer NOT NULL);

CREATE FUNCTION lease_guard.verify(token text, tag bytea, purpose text)
RETURNS text[] LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,pg_temp AS $$
DECLARE a text[]; k bytea;
BEGIN
  a:=pg_catalog.string_to_array(token,'|');
  SELECT bytes INTO STRICT k FROM lease_guard.key;
  IF tag IS NULL OR token IS NULL OR array_length(a,1)<>9
    OR tag IS DISTINCT FROM lease_crypto.hmac(convert_to(token,'UTF8'),k,'sha256')
    OR a[1]<>'lease-v1' OR a[2]<>purpose
    OR a[3]!~'^[0-9a-f-]{36}$' OR a[4] NOT IN ('DEMO_A','DEMO_B')
    OR a[5]<>pg_backend_pid()::text OR a[6]<>pg_current_xact_id()::text
    OR a[7]!~'^[0-9a-f]{64}$'
  THEN RAISE EXCEPTION 'Authority rejected' USING ERRCODE='42501'; END IF;
  RETURN a;
END $$;

CREATE FUNCTION lease_guard.setup(token text, tag bytea)
RETURNS oid LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,pg_temp AS $$
DECLARE a text[]; o oid;
BEGIN
  a:=lease_guard.verify(token,tag,'SETUP');
  IF a[8]<>'0' OR a[9]<>'0' THEN
    RAISE EXCEPTION 'Wrong setup scope' USING ERRCODE='42501';
  END IF;
  -- Reinitialization is authorized ONLY by the fixture API issuer after observed
  -- terminal disposition. No caller-controlled reset flag or cleanup function.
  IF to_regclass('pg_temp.lease_guard_context') IS NOT NULL THEN
    IF (SELECT relowner<>current_user::regrole FROM pg_class
      WHERE oid=to_regclass('pg_temp.lease_guard_context')) THEN
      RAISE EXCEPTION 'Context collision' USING ERRCODE='42501';
    END IF;
    IF EXISTS(SELECT 1 FROM pg_temp.lease_guard_context WHERE lease=a[3]) THEN
      RAISE EXCEPTION 'Same lease reset' USING ERRCODE='42501';
    END IF;
    DROP TABLE pg_temp.lease_guard_context;
  END IF;
  IF to_regclass('pg_temp.lease_guard_once') IS NOT NULL THEN
    IF (SELECT relowner<>current_user::regrole FROM pg_class
      WHERE oid=to_regclass('pg_temp.lease_guard_once')) THEN
      RAISE EXCEPTION 'Guard collision' USING ERRCODE='42501';
    END IF;
    DROP SEQUENCE pg_temp.lease_guard_once;
  END IF;
  CREATE TEMP SEQUENCE lease_guard_once START 1 CACHE 1 NO CYCLE;
  o:=to_regclass('pg_temp.lease_guard_once');
  CREATE TEMP TABLE lease_guard_context(lease text, family text, nonce text, guard oid);
  INSERT INTO pg_temp.lease_guard_context VALUES(a[3],a[4],a[7],o);
  RETURN o;
END $$;

CREATE FUNCTION lease_guard.apply(token text, tag bytea)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,pg_temp AS $$
DECLARE a text[]; c record; o oid;
BEGIN
  a:=lease_guard.verify(token,tag,'APPLY');
  o:=to_regclass('pg_temp.lease_guard_once');
  IF o IS NULL OR to_regclass('pg_temp.lease_guard_context') IS NULL THEN
    RAISE EXCEPTION 'Missing guard' USING ERRCODE='42501';
  END IF;
  IF (SELECT relowner<>current_user::regrole OR relkind<>'S' FROM pg_class WHERE oid=o)
    OR (SELECT relowner<>current_user::regrole FROM pg_class
      WHERE oid=to_regclass('pg_temp.lease_guard_context')) THEN
    RAISE EXCEPTION 'Object identity rejected' USING ERRCODE='42501';
  END IF;
  SELECT * INTO STRICT c FROM pg_temp.lease_guard_context;
  IF c.lease<>a[3] OR c.family<>a[4] OR c.nonce<>a[7]
    OR c.guard::text<>a[8] OR c.guard<>o THEN
    RAISE EXCEPTION 'Scope rejected' USING ERRCODE='42501';
  END IF;
  IF pg_catalog.nextval(o)<>1 THEN
    RAISE EXCEPTION 'Attempt spent' USING ERRCODE='42501';
  END IF;
  INSERT INTO lease_guard.effects VALUES(a[3],a[9]::integer);
  IF a[9]::integer<0 THEN
    RAISE EXCEPTION 'Injected failure after protected write' USING ERRCODE='P0001';
  END IF;
  RETURN 'COMPLETE';
END $$;
REVOKE ALL ON ALL TABLES IN SCHEMA lease_guard FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA lease_guard FROM PUBLIC;
GRANT USAGE ON SCHEMA lease_guard TO qual_app;
GRANT EXECUTE ON FUNCTION lease_guard.setup(text,bytea),
  lease_guard.apply(text,bytea) TO qual_app;
RESET ROLE;
