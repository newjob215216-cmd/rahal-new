-- Disposable prototype only; not an application migration.
BEGIN;
CREATE ROLE grant_lab_owner NOLOGIN NOSUPERUSER NOINHERIT NOCREATEROLE NOCREATEDB NOREPLICATION NOBYPASSRLS;
CREATE SCHEMA grant_lab AUTHORIZATION lab_admin;
REVOKE ALL ON SCHEMA grant_lab FROM PUBLIC;
GRANT USAGE ON SCHEMA grant_lab TO qual_app,grant_lab_owner;
-- CREATE is needed solely for internally named per-challenge consumption sequences.
GRANT CREATE ON SCHEMA grant_lab TO grant_lab_owner;
REVOKE ALL ON SCHEMA grant_crypto FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA grant_crypto FROM PUBLIC;
GRANT USAGE ON SCHEMA grant_crypto TO grant_lab_owner;
GRANT EXECUTE ON FUNCTION grant_crypto.hmac(bytea,bytea,text),grant_crypto.gen_random_bytes(integer) TO grant_lab_owner;
CREATE TABLE grant_lab.verification_key (
  key_id text PRIMARY KEY,
  key_bytes bytea NOT NULL CHECK (octet_length(key_bytes)=32)
);
CREATE TABLE grant_lab.challenge_state (
  backend_pid integer NOT NULL,
  tx_id xid8 NOT NULL,
  nonce text NOT NULL CHECK (nonce ~ '^[a-f0-9]{64}$'),
  consume_sequence regclass NOT NULL,
  PRIMARY KEY(backend_pid,tx_id)
);
GRANT SELECT ON grant_lab.verification_key TO grant_lab_owner;
GRANT SELECT,INSERT ON grant_lab.challenge_state TO grant_lab_owner;
GRANT SELECT(id) ON public.health_snapshots TO qual_app,grant_lab_owner;
GRANT DELETE ON public.health_snapshots TO grant_lab_owner;

CREATE FUNCTION grant_lab.canonical(p jsonb) RETURNS bytea
LANGUAGE sql IMMUTABLE SECURITY INVOKER SET search_path=pg_catalog,pg_temp AS $codec$
  SELECT pg_catalog.convert_to(pg_catalog.string_agg(
    pg_catalog.octet_length(pg_catalog.convert_to(p->>f.name,'UTF8'))::text
      || ':' || (p->>f.name), '' ORDER BY f.ord),'UTF8')
  FROM pg_catalog.unnest(ARRAY['version','operation','target','authority',
    'transaction','backend','nonce','invoker']) WITH ORDINALITY AS f(name,ord)
$codec$;

CREATE FUNCTION grant_lab.challenge() RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $challenge$
DECLARE tx xid8; pid integer; n text; seq regclass;
BEGIN
  IF session_user <> 'qual_app' THEN
    RAISE EXCEPTION 'Challenge denied' USING ERRCODE='42501';
  END IF;
  tx := pg_catalog.pg_current_xact_id();
  pid := pg_catalog.pg_backend_pid();
  IF EXISTS(SELECT 1 FROM grant_lab.challenge_state WHERE backend_pid=pid AND tx_id=tx) THEN
    RAISE EXCEPTION 'Challenge already issued for this transaction' USING ERRCODE='42501';
  END IF;
  n := pg_catalog.encode(grant_crypto.gen_random_bytes(32),'hex');
  EXECUTE pg_catalog.format('CREATE SEQUENCE grant_lab.%I START 1 CACHE 1 NO CYCLE','s_'||pg_catalog.substr(n,1,48));
  seq := pg_catalog.to_regclass('grant_lab.'||'s_'||pg_catalog.substr(n,1,48));
  INSERT INTO grant_lab.challenge_state VALUES(pid,tx,n,seq);
  RETURN pg_catalog.jsonb_build_object(
    'version','rahal-local-purge-grant-v1','operation','DELETE_FIXED_HEALTH_SNAPSHOT',
    'target','tx-grant-purge-target','authority','LOCAL_ISSUER_TEST_ONLY',
    'transaction',tx::text,'backend',pid::text,'nonce',n,'invoker',session_user::text);
END;
$challenge$;

CREATE FUNCTION grant_lab.consume(p jsonb,tag bytea) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $consume$
DECLARE f text; ks text[]; k bytea; expected bytea; difference integer:=0; i integer;
  tx xid8; pid integer; ctx grant_lab.challenge_state%ROWTYPE; prior text; deleted_id text;
BEGIN
  IF session_user <> 'qual_app' OR p IS NULL OR tag IS NULL
    OR pg_catalog.jsonb_typeof(p)<>'object' OR pg_catalog.octet_length(tag)<>32 THEN
    RAISE EXCEPTION 'Grant rejected' USING ERRCODE='42501';
  END IF;
  SELECT pg_catalog.array_agg(x ORDER BY x) INTO ks FROM pg_catalog.jsonb_object_keys(p) AS t(x);
  IF ks IS DISTINCT FROM ARRAY['authority','backend','invoker','nonce','operation','target','transaction','version'] THEN
    RAISE EXCEPTION 'Grant rejected' USING ERRCODE='42501';
  END IF;
  FOREACH f IN ARRAY ks LOOP
    IF pg_catalog.jsonb_typeof(p->f)<>'string' OR pg_catalog.octet_length(p->>f)>128 THEN
      RAISE EXCEPTION 'Grant rejected' USING ERRCODE='42501';
    END IF;
  END LOOP;
  IF p->>'version'<>'rahal-local-purge-grant-v1'
    OR p->>'operation'<>'DELETE_FIXED_HEALTH_SNAPSHOT'
    OR p->>'target'<>'tx-grant-purge-target'
    OR p->>'authority'<>'LOCAL_ISSUER_TEST_ONLY'
    OR p->>'invoker'<>session_user::text THEN
    RAISE EXCEPTION 'Grant rejected' USING ERRCODE='42501';
  END IF;
  SELECT key_bytes INTO STRICT k FROM grant_lab.verification_key WHERE key_id='v1';
  expected := grant_crypto.hmac(grant_lab.canonical(p),k,'sha256');
  -- Fixed 32-byte comparison; no claim of independently audited timing resistance.
  FOR i IN 0..31 LOOP
    difference := difference | (pg_catalog.get_byte(expected,i) # pg_catalog.get_byte(tag,i));
  END LOOP;
  IF difference<>0 THEN RAISE EXCEPTION 'Grant rejected' USING ERRCODE='42501'; END IF;
  tx := pg_catalog.pg_current_xact_id();
  pid := pg_catalog.pg_backend_pid();
  SELECT * INTO ctx FROM grant_lab.challenge_state
    WHERE backend_pid=pid AND tx_id=tx;
  IF NOT FOUND OR p->>'transaction'<>tx::text OR p->>'backend'<>pid::text OR p->>'nonce'<>ctx.nonce THEN
    RAISE EXCEPTION 'Grant context rejected' USING ERRCODE='42501';
  END IF;
  -- nextval is not undone by a savepoint rollback. A transactional boolean alone
  -- would permit the same grant to be used again after rolling back its deletion.
  IF pg_catalog.nextval(ctx.consume_sequence)<>1 THEN
    RAISE EXCEPTION 'Grant already consumed' USING ERRCODE='42501';
  END IF;
  prior := pg_catalog.current_setting('rahal.allow_health_snapshot_purge',true);
  PERFORM pg_catalog.set_config('rahal.allow_health_snapshot_purge','on',true);
  DELETE FROM public.health_snapshots WHERE id='tx-grant-purge-target' RETURNING id INTO deleted_id;
  IF deleted_id IS NULL THEN RAISE EXCEPTION 'Fixed target absent' USING ERRCODE='P0002'; END IF;
  PERFORM pg_catalog.set_config('rahal.allow_health_snapshot_purge',coalesce(prior,''),true);
  RETURN pg_catalog.jsonb_build_object('deleted_id',deleted_id,'effective_role',current_user,
    'authenticated_session',session_user,'transaction',tx::text,'backend',pid::text);
END;
$consume$;
ALTER FUNCTION grant_lab.canonical(jsonb) OWNER TO grant_lab_owner;
ALTER FUNCTION grant_lab.challenge() OWNER TO grant_lab_owner;
ALTER FUNCTION grant_lab.consume(jsonb,bytea) OWNER TO grant_lab_owner;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA grant_lab FROM PUBLIC;
GRANT EXECUTE ON FUNCTION grant_lab.challenge(),grant_lab.consume(jsonb,bytea) TO qual_app;
COMMIT;
