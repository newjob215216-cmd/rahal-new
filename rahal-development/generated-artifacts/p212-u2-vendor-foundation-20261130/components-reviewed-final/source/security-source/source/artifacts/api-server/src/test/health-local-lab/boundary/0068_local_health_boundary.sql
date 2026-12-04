-- DISPOSABLE LOCAL PROTOTYPE ONLY. Deliberately NOT in the migration journal.
-- Install after the unchanged 68 migrations and the retained V2 experiment.
CREATE ROLE health_boundary_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
CREATE SCHEMA health_private AUTHORIZATION health_boundary_owner;
GRANT USAGE ON SCHEMA public, lease_crypto TO health_boundary_owner;
GRANT EXECUTE ON FUNCTION lease_crypto.hmac(bytea,bytea,text) TO health_boundary_owner;
DO $$ BEGIN EXECUTE format('GRANT TEMP ON DATABASE %I TO health_boundary_owner',current_database()); END $$;
SET ROLE health_boundary_owner;
ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
CREATE TABLE health_private.global_guard(id integer PRIMARY KEY CHECK(id=1), revision bigint NOT NULL);
INSERT INTO health_private.global_guard VALUES(1,0);
CREATE TABLE health_private.motorcycle_guard(motorcycle_id text PRIMARY KEY, revision bigint NOT NULL);
CREATE TABLE health_private.authority_key(key bytea NOT NULL, target text NOT NULL, namespace_owner oid NOT NULL);
RESET ROLE;
INSERT INTO health_private.authority_key
 SELECT lease_crypto.gen_random_bytes(32), (pg_control_system()).system_identifier::text, current_user::regrole::oid;
GRANT SELECT ON public.motorcycles, public.motorcycle_ownerships TO health_boundary_owner;
GRANT SELECT,INSERT,DELETE ON public.health_snapshots, public.health_category_results TO health_boundary_owner;
INSERT INTO health_private.motorcycle_guard SELECT id,0 FROM public.motorcycles;
SET ROLE health_boundary_owner;

CREATE FUNCTION health_private.guard(ids text[], mutation boolean, global_write boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,pg_temp AS $$
DECLARE k text; g bigint; m bigint; values_json jsonb:='{}';
BEGIN
 IF global_write THEN
   SELECT revision INTO STRICT g FROM health_private.global_guard WHERE id=1 FOR UPDATE NOWAIT;
   UPDATE health_private.global_guard SET revision=revision+1 WHERE id=1 RETURNING revision INTO g;
 ELSE
   SELECT revision INTO STRICT g FROM health_private.global_guard WHERE id=1 FOR SHARE NOWAIT;
 END IF;
 FOR k IN SELECT DISTINCT x FROM unnest(ids) x WHERE x IS NOT NULL ORDER BY x LOOP
   SELECT revision INTO m FROM health_private.motorcycle_guard WHERE motorcycle_id=k FOR UPDATE NOWAIT;
   IF NOT FOUND THEN RAISE EXCEPTION 'Missing source guard' USING ERRCODE='55000'; END IF;
   IF mutation THEN
     UPDATE health_private.motorcycle_guard SET revision=revision+1 WHERE motorcycle_id=k RETURNING revision INTO m;
   END IF;
   values_json:=values_json || jsonb_build_object(k,m::text);
 END LOOP;
 RETURN jsonb_build_object('g',g::text,'m',values_json);
END $$;

CREATE FUNCTION health_private.source_mutation()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,pg_temp AS $$
DECLARE a jsonb; b jsonb; ids text[]; global_write boolean;
BEGIN
 IF TG_OP<>'INSERT' THEN a:=to_jsonb(OLD); END IF;
 IF TG_OP<>'DELETE' THEN b:=to_jsonb(NEW); END IF;
 global_write:=TG_TABLE_NAME IN('motorcycle_configurations','manufacturer_facts',
   'motorcycle_sources','manufacturer_source_versions','manufacturer_fact_conflicts',
   'motorcycle_ownerships','billing_entitlements','billing_subscriptions');
 IF TG_TABLE_NAME='motorcycles' THEN
   global_write:=TG_OP<>'UPDATE' OR
    (a->'owner_id',a->'deleted_at',a->'created_at',a->'garage_access_type',a->'id') IS DISTINCT FROM
    (b->'owner_id',b->'deleted_at',b->'created_at',b->'garage_access_type',b->'id');
   ids:=ARRAY[a->>'id',b->>'id'];
   IF TG_OP='INSERT' THEN
     -- Root creation only, never a repair performed by publication.
     PERFORM revision FROM health_private.global_guard WHERE id=1 FOR UPDATE NOWAIT;
     INSERT INTO health_private.motorcycle_guard VALUES(NEW.id,0);
   END IF;
 ELSIF TG_TABLE_NAME IN('maintenance_records','motorcycle_history_events','motorcycle_ownerships') THEN
   ids:=ARRAY[a->>'motorcycle_id',b->>'motorcycle_id'];
 ELSE ids:=ARRAY[]::text[];
 END IF;
 PERFORM health_private.guard(ids,true,global_write);
 IF TG_OP='DELETE' THEN RETURN OLD; ELSE RETURN NEW; END IF;
END $$;

CREATE FUNCTION health_private.root_removed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,pg_temp AS $$
BEGIN DELETE FROM health_private.motorcycle_guard WHERE motorcycle_id=OLD.id; RETURN OLD; END $$;

CREATE FUNCTION health_private.identity()
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
 SELECT jsonb_build_object('backend',pg_backend_pid()::text,'xid',pg_current_xact_id()::text,
   'database',current_database(),'target',target) FROM health_private.authority_key
$$;

CREATE FUNCTION health_private.acquire(ids text[])
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
 SELECT health_private.guard(ids,false,false)
$$;

CREATE FUNCTION health_private.verify(token text, tag bytea, purpose text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE c jsonb; secret bytea; instance text;
BEGIN
 SELECT key,target INTO STRICT secret,instance FROM health_private.authority_key;
 IF tag IS NULL OR token IS NULL OR tag IS DISTINCT FROM
   lease_crypto.hmac(convert_to(token,'UTF8'),secret,'sha256') THEN
   RAISE EXCEPTION 'Authority rejected' USING ERRCODE='42501';
 END IF;
 c:=token::jsonb;
  IF c->>'protocol' IS DISTINCT FROM 'local-health-v2' OR c->>'purpose' IS DISTINCT FROM purpose
   OR c->>'target' IS DISTINCT FROM instance OR c->>'database' IS DISTINCT FROM current_database()
   OR c->>'backend' IS DISTINCT FROM pg_backend_pid()::text
   OR c->>'xid' IS DISTINCT FROM pg_current_xact_id()::text
   OR length(c->>'nonce') IS DISTINCT FROM 64 OR length(c->>'lease') IS DISTINCT FROM 36 THEN
   RAISE EXCEPTION 'Authority scope rejected' USING ERRCODE='42501';
 END IF;
 RETURN c;
END $$;

CREATE FUNCTION health_private.objects()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE b record; o oid; n text; s bigint; p bigint; sc boolean; pc boolean;
BEGIN
 IF to_regclass('pg_temp.health_boot') IS NULL THEN
   RAISE EXCEPTION 'Acknowledged bootstrap required' USING ERRCODE='42501'; END IF;
 FOREACH n IN ARRAY ARRAY['health_boot','health_context','health_setup_once','health_publish_once'] LOOP
   o:=to_regclass('pg_temp.'||n);
   IF o IS NULL OR (SELECT relowner<>current_user::regrole OR
     relkind<>CASE WHEN n LIKE '%_once' THEN 'S'::"char" ELSE 'r'::"char" END
     FROM pg_class WHERE oid=o) THEN
     RAISE EXCEPTION 'Guard object rejected' USING ERRCODE='42501'; END IF;
 END LOOP;
 SELECT * INTO STRICT b FROM pg_temp.health_boot;
 IF b.setup_oid<>'pg_temp.health_setup_once'::regclass OR b.publish_oid<>'pg_temp.health_publish_once'::regclass
   OR b.context_oid<>'pg_temp.health_context'::regclass OR b.backend<>pg_backend_pid()
   OR has_schema_privilege(session_user,pg_my_temp_schema(),'CREATE')
   OR has_sequence_privilege(session_user,b.setup_oid,'USAGE,SELECT,UPDATE')
   OR has_sequence_privilege(session_user,b.publish_oid,'USAGE,SELECT,UPDATE') THEN
   RAISE EXCEPTION 'Guard identity or privilege rejected' USING ERRCODE='42501'; END IF;
 SELECT last_value,is_called INTO s,sc FROM pg_temp.health_setup_once;
 SELECT last_value,is_called INTO p,pc FROM pg_temp.health_publish_once;
 RETURN jsonb_build_object('setupOid',b.setup_oid::text,'publishOid',b.publish_oid::text,
   'contextOid',b.context_oid::text,'bootLease',b.lease,'bootXid',b.xid,
   'setupValue',s::text,'publishValue',p::text,'setupCalled',sc,'publishCalled',pc,
   'setupNext',(s+CASE WHEN sc THEN 1 ELSE 0 END)::text,
   'publishNext',(p+CASE WHEN pc THEN 1 ELSE 0 END)::text);
END $$;

CREATE FUNCTION health_private.bootstrap(token text, tag bytea)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE c jsonb;
BEGIN
 c:=health_private.verify(token,tag,'BOOTSTRAP');
 IF pg_my_temp_schema()<>0 AND
   ((SELECT nspowner NOT IN(current_user::regrole::oid,
      (SELECT namespace_owner FROM health_private.authority_key))
      FROM pg_namespace WHERE oid=pg_my_temp_schema())
    OR has_schema_privilege(session_user,pg_my_temp_schema(),'CREATE')) THEN
   RAISE EXCEPTION 'Untrusted temporary namespace' USING ERRCODE='42501';
 END IF;
 IF to_regclass('pg_temp.health_boot') IS NOT NULL THEN RETURN health_private.objects(); END IF;
 IF to_regclass('pg_temp.health_context') IS NOT NULL OR
   to_regclass('pg_temp.health_setup_once') IS NOT NULL OR to_regclass('pg_temp.health_publish_once') IS NOT NULL THEN
   RAISE EXCEPTION 'Partial bootstrap cannot be repaired' USING ERRCODE='42501';
 END IF;
 CREATE TEMP SEQUENCE health_setup_once START 1 CACHE 1 NO CYCLE;
 CREATE TEMP SEQUENCE health_publish_once START 1 CACHE 1 NO CYCLE;
 CREATE TEMP TABLE health_context(lease text,nonce text,xid text,setup_ticket bigint,publish_ticket bigint);
 CREATE TEMP TABLE health_boot(lease text,xid text,backend integer,setup_oid oid,publish_oid oid,context_oid oid);
 INSERT INTO pg_temp.health_boot VALUES(c->>'lease',c->>'xid',pg_backend_pid(),
   'pg_temp.health_setup_once'::regclass,'pg_temp.health_publish_once'::regclass,'pg_temp.health_context'::regclass);
 RETURN health_private.objects();
END $$;

CREATE FUNCTION health_private.reserve(token text, tag bytea)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE c jsonb; o jsonb; s bigint; p bigint;
BEGIN
 c:=health_private.verify(token,tag,'RESERVE'); o:=health_private.objects();
 IF c->>'setupOid' IS DISTINCT FROM o->>'setupOid' OR c->>'publishOid' IS DISTINCT FROM o->>'publishOid'
   OR c->>'bootLease' IS DISTINCT FROM o->>'bootLease' THEN
   RAISE EXCEPTION 'Reservation object rejected' USING ERRCODE='42501'; END IF;
 s:=nextval('pg_temp.health_setup_once'); p:=nextval('pg_temp.health_publish_once');
 IF s::text IS DISTINCT FROM c->>'setupNext' OR p::text IS DISTINCT FROM c->>'publishNext' THEN
   RAISE EXCEPTION 'Reservation stale' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('setupTicket',(s+1)::text,'publishTicket',(p+1)::text);
END $$;

CREATE FUNCTION health_private.setup(token text, tag bytea)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE c jsonb; o jsonb; ticket bigint;
BEGIN
 c:=health_private.verify(token,tag,'SETUP'); o:=health_private.objects();
 ticket:=nextval('pg_temp.health_setup_once');
 IF c->>'setupOid' IS DISTINCT FROM o->>'setupOid' OR c->>'publishOid' IS DISTINCT FROM o->>'publishOid'
   OR c->>'bootLease' IS DISTINCT FROM o->>'bootLease'
   OR ticket::text IS DISTINCT FROM c->>'setupTicket'
   OR o->>'publishNext' IS DISTINCT FROM c->>'publishTicket' THEN
   RAISE EXCEPTION 'Setup ticket rejected' USING ERRCODE='42501'; END IF;
 DELETE FROM pg_temp.health_context;
 INSERT INTO pg_temp.health_context VALUES(c->>'lease',c->>'nonce',c->>'xid',
   ticket,(c->>'publishTicket')::bigint);
END $$;

CREATE FUNCTION health_private.consume(payload text, token text, tag bytea, purpose text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE c jsonb; ctx record; o jsonb; ticket bigint;
BEGIN
 c:=health_private.verify(token,tag,purpose);
 o:=health_private.objects();
 ticket:=nextval('pg_temp.health_publish_once');
 IF c->>'setupOid' IS DISTINCT FROM o->>'setupOid' OR c->>'publishOid' IS DISTINCT FROM o->>'publishOid'
   OR c->>'bootLease' IS DISTINCT FROM o->>'bootLease'
   OR ticket::text IS DISTINCT FROM c->>'publishTicket' OR o->>'setupValue' IS DISTINCT FROM c->>'setupTicket' THEN
   RAISE EXCEPTION 'Publication ticket rejected' USING ERRCODE='42501'; END IF;
 IF c->>'digest' IS DISTINCT FROM encode(sha256(convert_to(payload,'UTF8')),'hex') THEN
   RAISE EXCEPTION 'Payload rejected' USING ERRCODE='42501';
 END IF;
 SELECT * INTO ctx FROM pg_temp.health_context;
 IF ctx.lease IS DISTINCT FROM c->>'lease' OR ctx.nonce IS DISTINCT FROM c->>'nonce'
   OR ctx.xid IS DISTINCT FROM c->>'xid'
   OR ctx.setup_ticket::text IS DISTINCT FROM c->>'setupTicket'
   OR ctx.publish_ticket::text IS DISTINCT FROM c->>'publishTicket' THEN
   RAISE EXCEPTION 'Admission scope rejected' USING ERRCODE='42501'; END IF;
 RETURN c;
END $$;

CREATE FUNCTION health_private.check_frame(p jsonb, c jsonb, purge boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE w jsonb; n integer;
BEGIN
 w:=health_private.guard(ARRAY[p->>'motorcycleId'],false,false);
 IF c->>'motorcycleId' IS DISTINCT FROM p->>'motorcycleId'
   OR c->>'ownerId' IS DISTINCT FROM p->>'ownerId' OR c->>'epoch' IS DISTINCT FROM p->>'epoch'
   OR c->'witness' IS DISTINCT FROM w THEN
   RAISE EXCEPTION 'Freshness rejected' USING ERRCODE='42501'; END IF;
 SELECT count(*) INTO n FROM public.motorcycles WHERE id=p->>'motorcycleId'
   AND owner_id=p->>'ownerId' AND ((deleted_at IS NOT NULL)=purge);
 IF n<>1 THEN RAISE EXCEPTION 'Target rejected' USING ERRCODE='42501'; END IF;
 SELECT count(*) INTO n FROM public.motorcycle_ownerships
   WHERE motorcycle_id=p->>'motorcycleId' AND owner_id=p->>'ownerId'
   AND status='CURRENT' AND id=p->>'epoch';
 IF purge AND p->>'epoch' IS NULL THEN
   IF EXISTS(SELECT 1 FROM public.motorcycle_ownerships WHERE motorcycle_id=p->>'motorcycleId' AND status='CURRENT') THEN
     RAISE EXCEPTION 'Legacy purge epoch changed' USING ERRCODE='42501'; END IF;
 ELSIF n<>1 OR (SELECT count(*) FROM public.motorcycle_ownerships
   WHERE motorcycle_id=p->>'motorcycleId' AND status='CURRENT')<>1 THEN
   RAISE EXCEPTION 'Epoch rejected' USING ERRCODE='42501'; END IF;
END $$;

CREATE FUNCTION health_private.publish_v9(payload text, token text, tag bytea)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE p jsonb; c jsonb; r jsonb; item jsonb; winner text; actual text[]; expected text[]; stored record; historical jsonb;
BEGIN
 c:=health_private.consume(payload,token,tag,'PUBLISH');
 p:=payload::jsonb; r:=p->'result';
 PERFORM health_private.check_frame(p,c,false);
  PERFORM health_private.validate_v9(p,c);
 expected:=ARRAY['brakes','chain_final_drive','electrical_battery','engine_drivetrain',
   'evidence_coverage','fluids','maintenance','service_history','suspension','tires'];
 SELECT array_agg(x->>'id' ORDER BY x->>'id') INTO actual FROM jsonb_array_elements(r->'categories') x;
 IF actual IS DISTINCT FROM expected OR r->>'calculationVersion' IS DISTINCT FROM '9.0.0'
   OR p->>'fingerprint' IS NULL OR (r->>'calculatedAt')::timestamptz IS DISTINCT FROM (p->>'asOf')::timestamptz
   OR (SELECT started_at FROM public.motorcycle_ownerships WHERE id=p->>'epoch')
      IS DISTINCT FROM (p->>'epochStartedAtNative')::timestamptz THEN
   RAISE EXCEPTION 'Publication shape rejected' USING ERRCODE='22023'; END IF;
 SELECT id INTO winner FROM public.health_snapshots
  WHERE motorcycle_id=p->>'motorcycleId' AND calculation_version='9.0.0' AND input_fingerprint=p->>'fingerprint';
 IF winner IS NULL THEN
   -- Admit the existing FK parent without waiting while O/G/M are held.
   -- Only new insertion needs this: immutable winner reuse has no FK INSERT.
   PERFORM health_private.lock_snapshot_parent(p->>'motorcycleId');
   winner:=p->>'snapshotId';
   INSERT INTO public.health_snapshots(id,motorcycle_id,ownership_epoch,ownership_started_at,
     calculation_version,input_fingerprint,calculated_at,overall_score,overall_status,evidence_coverage,
     confidence,warnings,positive_factors,negative_factors,missing_evidence,source_references)
   VALUES(winner,p->>'motorcycleId',p->>'epoch',(p->>'epochStartedAt')::timestamptz,'9.0.0',
     p->>'fingerprint',(r->>'calculatedAt')::timestamptz,(r->>'overallScore')::integer,r->>'overallStatus',
     (r->>'evidenceCoverage')::integer,(r->>'confidence')::integer,r->'warnings',r->'positiveFactors',
     r->'negativeFactors',r->'missingEvidence','["PHASE7_MAINTENANCE","PHASE8_HISTORY"]');
   FOR item IN SELECT * FROM jsonb_array_elements(r->'categories') LOOP
     INSERT INTO public.health_category_results(id,snapshot_id,category_id,score,status,confidence,
       evidence_coverage,positive_factors,negative_factors,warnings,missing_evidence,evidence_count)
     VALUES(winner||':'||(item->>'id'),winner,item->>'id',(item->>'score')::integer,item->>'status',
       (item->>'confidence')::integer,(item->>'evidenceCoverage')::integer,item->'positiveFactors',
       item->'negativeFactors',item->'warnings',item->'missingEvidence',(item->>'evidenceCount')::integer);
   END LOOP;
 END IF;
 SELECT array_agg(category_id ORDER BY category_id) INTO actual FROM public.health_category_results WHERE snapshot_id=winner;
 IF actual IS DISTINCT FROM expected OR NOT EXISTS(SELECT 1 FROM public.health_snapshots WHERE id=winner
   AND ownership_epoch=p->>'epoch')
   OR EXISTS(SELECT 1 FROM public.health_snapshots WHERE id=winner AND
     (overall_status NOT IN('EXCELLENT','GOOD','FAIR','ATTENTION_REQUIRED','CRITICAL','INSUFFICIENT_EVIDENCE')
      OR jsonb_typeof(warnings)<>'array' OR jsonb_typeof(positive_factors)<>'array'
      OR jsonb_typeof(negative_factors)<>'array' OR jsonb_typeof(missing_evidence)<>'array'))
   OR EXISTS(SELECT 1 FROM public.health_category_results WHERE snapshot_id=winner AND
     (status NOT IN('EXCELLENT','GOOD','FAIR','ATTENTION_REQUIRED','CRITICAL','INSUFFICIENT_EVIDENCE')
      OR evidence_count<0 OR jsonb_typeof(warnings)<>'array' OR jsonb_typeof(positive_factors)<>'array'
      OR jsonb_typeof(negative_factors)<>'array' OR jsonb_typeof(missing_evidence)<>'array')) THEN
   RAISE EXCEPTION 'Historical winner incomplete' USING ERRCODE='22023'; END IF;
  SELECT * INTO STRICT stored FROM public.health_snapshots WHERE id=winner;
  IF stored.source_references IS DISTINCT FROM '["PHASE7_MAINTENANCE","PHASE8_HISTORY"]'::jsonb THEN
    RAISE EXCEPTION 'Historical source contract rejected' USING ERRCODE='22023'; END IF;
  SELECT jsonb_build_object('calculationVersion',stored.calculation_version,'overallScore',stored.overall_score,
    'overallStatus',stored.overall_status,'confidence',stored.confidence,'evidenceCoverage',stored.evidence_coverage,
    'calculatedAt',stored.calculated_at,'warnings',stored.warnings,'positiveFactors',stored.positive_factors,
    'negativeFactors',stored.negative_factors,'missingEvidence',stored.missing_evidence,
    'categories',jsonb_agg(jsonb_build_object('id',category_id,'score',score,'status',status,'confidence',confidence,
      'evidenceCoverage',evidence_coverage,'warnings',warnings,'positiveFactors',positive_factors,
      'negativeFactors',negative_factors,'missingEvidence',missing_evidence,'evidenceCount',evidence_count) ORDER BY category_id))
    INTO historical FROM public.health_category_results WHERE snapshot_id=winner;
  -- A valid older winner retains its own T within the existing V9 bucket.
  -- Validation never recalculates, updates or repairs it.
  PERFORM health_private.validate_v9(p||jsonb_build_object('snapshotId',stored.id,
    'epochStartedAt',stored.ownership_started_at,'asOf',stored.calculated_at,'result',historical),
    c||jsonb_build_object('evaluationAt',stored.calculated_at));
 RETURN winner;
END $$;

CREATE FUNCTION health_private.purge_v9(payload text, token text, tag bytea)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE c jsonb; p jsonb; old_flag text;
BEGIN
 c:=health_private.consume(payload,token,tag,'PURGE'); p:=payload::jsonb;
 PERFORM health_private.check_frame(p,c,true);
 IF p->>'reason' NOT IN('EXPLICIT','EXPIRED') OR p->>'reason' IS NULL OR
  (p->>'reason'='EXPIRED' AND NOT EXISTS(SELECT 1 FROM public.motorcycles
   WHERE id=p->>'motorcycleId' AND purge_at<=(p->>'asOf')::timestamptz)) THEN
   RAISE EXCEPTION 'Purge authority rejected' USING ERRCODE='42501'; END IF;
 old_flag:=current_setting('rahal.allow_health_snapshot_purge',true);
 PERFORM set_config('rahal.allow_health_snapshot_purge','on',true);
 DELETE FROM public.health_category_results WHERE snapshot_id IN
   (SELECT id FROM public.health_snapshots WHERE motorcycle_id=p->>'motorcycleId');
 DELETE FROM public.health_snapshots WHERE motorcycle_id=p->>'motorcycleId';
 PERFORM set_config('rahal.allow_health_snapshot_purge',coalesce(old_flag,'off'),true);
END $$;

REVOKE ALL ON ALL TABLES IN SCHEMA health_private FROM PUBLIC,qual_app;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA health_private FROM PUBLIC,qual_app;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA health_private FROM PUBLIC,qual_app;
GRANT USAGE ON SCHEMA health_private TO qual_app;
GRANT EXECUTE ON FUNCTION health_private.acquire(text[]),
 health_private.objects(),health_private.bootstrap(text,bytea),health_private.reserve(text,bytea),
 health_private.identity(),health_private.setup(text,bytea),
 health_private.publish_v9(text,text,bytea),health_private.purge_v9(text,text,bytea) TO qual_app;
RESET ROLE;
-- Only acquisition is callable; mutation/counter advancement is trigger-private.
REVOKE INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER ON public.health_snapshots,public.health_category_results FROM PUBLIC,qual_app;
REVOKE TRUNCATE,TRIGGER ON ALL TABLES IN SCHEMA public FROM PUBLIC,qual_app;
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['motorcycles','motorcycle_configurations','manufacturer_facts',
  'motorcycle_sources','manufacturer_source_versions','manufacturer_fact_conflicts',
  'maintenance_records','motorcycle_history_events','motorcycle_ownerships',
  'billing_entitlements','billing_subscriptions'] LOOP
   EXECUTE format('CREATE TRIGGER health_source_guard BEFORE INSERT OR UPDATE OR DELETE ON public.%I
     FOR EACH ROW EXECUTE FUNCTION health_private.source_mutation()',t);
 END LOOP;
END $$;
CREATE TRIGGER health_root_removed AFTER DELETE ON public.motorcycles
 FOR EACH ROW EXECUTE FUNCTION health_private.root_removed();

-- Disposable lock-only authority. No membership and no direct UPDATE granted
-- to the publisher. PostgreSQL needs one UPDATE column privilege for row locks;
-- color is cosmetic, not an identity, ownership, mileage or calculation input.
CREATE ROLE health_parent_lock_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO health_parent_lock_owner;
GRANT SELECT(id), UPDATE(color) ON public.motorcycles TO health_parent_lock_owner;
ALTER DEFAULT PRIVILEGES FOR ROLE health_parent_lock_owner REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
CREATE FUNCTION health_private.lock_snapshot_parent(p_motorcycle_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 PERFORM m.id FROM public.motorcycles AS m WHERE m.id=p_motorcycle_id FOR KEY SHARE NOWAIT;
 IF NOT FOUND THEN RAISE EXCEPTION 'Snapshot parent missing' USING ERRCODE='23503'; END IF;
END $$;
REVOKE ALL ON FUNCTION health_private.lock_snapshot_parent(text) FROM PUBLIC,qual_app;
ALTER FUNCTION health_private.lock_snapshot_parent(text) OWNER TO health_parent_lock_owner;
GRANT EXECUTE ON FUNCTION health_private.lock_snapshot_parent(text) TO health_boundary_owner;
