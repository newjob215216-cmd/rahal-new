-- LOCAL EXPERIMENT ONLY. Applied after transaction-grant.sql on a fresh cluster.
-- Original public migrations, triggers and constraints are never replaced.
BEGIN;
ALTER TABLE grant_lab.challenge_state ADD COLUMN operation text;
ALTER TABLE grant_lab.challenge_state ADD COLUMN target text;
ALTER TABLE grant_lab.challenge_state ADD COLUMN owner_id text;
ALTER TABLE grant_lab.challenge_state ADD COLUMN expected_revision integer;
ALTER TABLE grant_lab.challenge_state ADD COLUMN tombstone timestamptz;
ALTER TABLE grant_lab.challenge_state ADD COLUMN expiry timestamptz;
GRANT SELECT ON public.motorcycles,public.health_snapshots,public.health_category_results TO grant_lab_owner;
-- PostgreSQL row-lock SELECT needs UPDATE privilege; no UPDATE privilege on Health.
GRANT UPDATE(id) ON public.motorcycles TO grant_lab_owner;
GRANT DELETE ON public.health_category_results TO grant_lab_owner;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO qual_app;
GRANT UPDATE ON public.motorcycles,public.sync_owner_state TO qual_app;
GRANT DELETE ON public.motorcycles,public.motorcycle_ownerships,public.motorcycle_history_events TO qual_app;
GRANT INSERT ON public.private_object_cleanup_jobs TO qual_app;
REVOKE ALL ON FUNCTION grant_lab.challenge(),grant_lab.consume(jsonb,bytea) FROM qual_app;
DROP FUNCTION grant_lab.challenge();
DROP FUNCTION grant_lab.consume(jsonb,bytea);

CREATE FUNCTION grant_lab.challenge(op text,bike_id text,admitted_owner text,revision integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $body$
DECLARE tx xid8; pid integer; n text; seq regclass; b public.motorcycles%ROWTYPE; auth text;
BEGIN
  IF session_user<>'qual_app' OR op IS NULL OR op NOT IN ('OWNER_PERMANENT','RETENTION_EXPIRED')
    OR bike_id IS NULL OR admitted_owner IS NULL THEN
    RAISE EXCEPTION 'Workflow challenge denied' USING ERRCODE='42501';
  END IF;
  -- Parameters/role/marker alone do not authorize anything: issuance of a MAC is
  -- a separate application admission. This protects/stabilizes the DB context.
  SELECT * INTO b FROM public.motorcycles WHERE id=bike_id FOR UPDATE NOWAIT;
  IF NOT FOUND OR b.owner_id<>admitted_owner OR b.deleted_at IS NULL THEN
    RAISE EXCEPTION 'Lifecycle denied' USING ERRCODE='42501';
  END IF;
  IF op='OWNER_PERMANENT' THEN
    IF revision IS NULL OR revision<1 OR b.revision<>revision THEN
      RAISE EXCEPTION 'Revision denied' USING ERRCODE='42501';
    END IF;
    auth:='LOCAL_OWNER_ADMISSION';
  ELSE
    IF revision IS NOT NULL OR b.purge_at IS NULL OR b.purge_at>pg_catalog.now() THEN
      RAISE EXCEPTION 'Retention denied' USING ERRCODE='42501';
    END IF;
    auth:='LOCAL_RETENTION_ADMISSION';
  END IF;
  tx:=pg_catalog.pg_current_xact_id(); pid:=pg_catalog.pg_backend_pid();
  IF EXISTS(SELECT 1 FROM grant_lab.challenge_state WHERE backend_pid=pid AND tx_id=tx) THEN
    RAISE EXCEPTION 'One challenge per transaction' USING ERRCODE='42501';
  END IF;
  n:=pg_catalog.encode(grant_crypto.gen_random_bytes(32),'hex');
  EXECUTE pg_catalog.format('CREATE SEQUENCE grant_lab.%I START 1 CACHE 1 NO CYCLE','s_'||pg_catalog.substr(n,1,48));
  seq:=pg_catalog.to_regclass('grant_lab.s_'||pg_catalog.substr(n,1,48));
  INSERT INTO grant_lab.challenge_state
    (backend_pid,tx_id,nonce,consume_sequence,operation,target,owner_id,expected_revision,tombstone,expiry)
    VALUES(pid,tx,n,seq,op,b.id,b.owner_id,b.revision,b.deleted_at,b.purge_at);
  RETURN pg_catalog.jsonb_build_object('version','rahal-local-purge-grant-v1',
    'operation',op,'target',b.id,'authority',auth,'transaction',tx::text,
    'backend',pid::text,'nonce',n,'invoker',session_user::text);
END $body$;

CREATE FUNCTION grant_lab.consume(p jsonb,tag bytea,required_operation text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $body$
DECLARE ks text[]; f text; k bytea; mac bytea; difference integer:=0; i integer;
  tx xid8; pid integer; ctx grant_lab.challenge_state%ROWTYPE;
  b public.motorcycles%ROWTYPE; prior text; cats integer; snaps integer; auth text;
BEGIN
  IF session_user<>'qual_app' OR p IS NULL OR tag IS NULL
    OR pg_catalog.jsonb_typeof(p)<>'object' OR pg_catalog.octet_length(tag)<>32
    OR required_operation IS NULL OR required_operation NOT IN ('OWNER_PERMANENT','RETENTION_EXPIRED') THEN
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
  auth:=CASE required_operation WHEN 'OWNER_PERMANENT' THEN 'LOCAL_OWNER_ADMISSION' ELSE 'LOCAL_RETENTION_ADMISSION' END;
  IF p->>'version'<>'rahal-local-purge-grant-v1' OR p->>'invoker'<>session_user::text
    OR p->>'operation'<>required_operation OR p->>'authority'<>auth THEN
    RAISE EXCEPTION 'Operation rejected' USING ERRCODE='42501';
  END IF;
  SELECT key_bytes INTO STRICT k FROM grant_lab.verification_key WHERE key_id='v1';
  mac:=grant_crypto.hmac(grant_lab.canonical(p),k,'sha256');
  FOR i IN 0..31 LOOP difference:=difference | (pg_catalog.get_byte(mac,i) # pg_catalog.get_byte(tag,i)); END LOOP;
  IF difference<>0 THEN RAISE EXCEPTION 'MAC rejected' USING ERRCODE='42501'; END IF;
  tx:=pg_catalog.pg_current_xact_id(); pid:=pg_catalog.pg_backend_pid();
  SELECT * INTO ctx FROM grant_lab.challenge_state WHERE backend_pid=pid AND tx_id=tx;
  IF NOT FOUND OR p->>'transaction'<>tx::text OR p->>'backend'<>pid::text
    OR p->>'nonce'<>ctx.nonce OR p->>'target'<>ctx.target OR p->>'operation'<>ctx.operation THEN
    RAISE EXCEPTION 'Context rejected' USING ERRCODE='42501';
  END IF;
  SELECT * INTO b FROM public.motorcycles WHERE id=ctx.target FOR UPDATE NOWAIT;
  IF NOT FOUND OR b.owner_id<>ctx.owner_id OR b.deleted_at IS NULL
    OR b.revision<>ctx.expected_revision OR b.deleted_at IS DISTINCT FROM ctx.tombstone
    OR b.purge_at IS DISTINCT FROM ctx.expiry THEN
    RAISE EXCEPTION 'Protected lifecycle changed' USING ERRCODE='42501';
  END IF;
  IF required_operation='RETENTION_EXPIRED' AND (b.purge_at IS NULL OR b.purge_at>pg_catalog.now()) THEN
    RAISE EXCEPTION 'Protected expiry denied' USING ERRCODE='42501';
  END IF;
  IF pg_catalog.nextval(ctx.consume_sequence)<>1 THEN
    RAISE EXCEPTION 'Grant consumed' USING ERRCODE='42501';
  END IF;
  prior:=pg_catalog.current_setting('rahal.allow_health_snapshot_purge',true);
  PERFORM pg_catalog.set_config('rahal.allow_health_snapshot_purge','on',true);
  DELETE FROM public.health_category_results WHERE snapshot_id IN
    (SELECT id FROM public.health_snapshots WHERE motorcycle_id=ctx.target);
  GET DIAGNOSTICS cats=ROW_COUNT;
  DELETE FROM public.health_snapshots WHERE motorcycle_id=ctx.target;
  GET DIAGNOSTICS snaps=ROW_COUNT;
  PERFORM pg_catalog.set_config('rahal.allow_health_snapshot_purge',coalesce(prior,''),true);
  RETURN pg_catalog.jsonb_build_object('categories',cats,'snapshots',snaps,
    'effective_role',current_user,'target',ctx.target);
END $body$;
ALTER FUNCTION grant_lab.challenge(text,text,text,integer) OWNER TO grant_lab_owner;
ALTER FUNCTION grant_lab.consume(jsonb,bytea,text) OWNER TO grant_lab_owner;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA grant_lab FROM PUBLIC;
GRANT EXECUTE ON FUNCTION grant_lab.challenge(text,text,text,integer),grant_lab.consume(jsonb,bytea,text) TO qual_app;
COMMIT;
