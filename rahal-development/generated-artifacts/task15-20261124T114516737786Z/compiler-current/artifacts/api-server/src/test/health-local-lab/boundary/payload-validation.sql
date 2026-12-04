-- Disposable local V9 validation only. No scoring or fingerprint computation.
SET ROLE health_boundary_owner;
CREATE FUNCTION health_private.v9_codes(v jsonb, maximum integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
BEGIN
 IF jsonb_typeof(v) IS DISTINCT FROM 'array' THEN
   RAISE EXCEPTION 'Code array required' USING ERRCODE='22023'; END IF;
 IF jsonb_array_length(v)>maximum OR EXISTS(SELECT 1 FROM jsonb_array_elements(v) x
   WHERE jsonb_typeof(x)<>'string' OR x#>>'{}' NOT IN(
    'NO_MEANINGFUL_EVIDENCE','MAINTENANCE_SCHEDULE_UPCOMING','MAINTENANCE_SCHEDULE_APPROACHING',
    'MAINTENANCE_SCHEDULE_DUE','MAINTENANCE_SCHEDULE_OVERDUE','MAINTENANCE_SCHEDULE_COMPLETED',
    'COMPONENT_SERVICE_RECORDED','SERVICE_HISTORY_RECORDED','EVIDENCE_COVERAGE_PRESENT',
    'CONFLICTING_EVIDENCE','DAMAGE_REPORTED','INCIDENT_REPORTED'))
   OR (SELECT count(DISTINCT x) FROM jsonb_array_elements(v) x)<>jsonb_array_length(v) THEN
   RAISE EXCEPTION 'Code domain or bound rejected' USING ERRCODE='22023'; END IF;
END $$;

CREATE FUNCTION health_private.v9_integer(v jsonb, nullable boolean, maximum numeric)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE n numeric;
BEGIN
 IF nullable AND v='null'::jsonb THEN RETURN; END IF;
 IF jsonb_typeof(v) IS DISTINCT FROM 'number' THEN
   RAISE EXCEPTION 'Integer required' USING ERRCODE='22023'; END IF;
 n:=(v#>>'{}')::numeric;
 IF n<>trunc(n) OR n<0 OR n>maximum THEN
   RAISE EXCEPTION 'Integer domain rejected' USING ERRCODE='22023'; END IF;
END $$;

CREATE FUNCTION health_private.v9_status(q jsonb, overall boolean, supported integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE s integer; coverage integer; confidence integer; expected text;
BEGIN
 PERFORM health_private.v9_integer(q->'score',true,100);
 PERFORM health_private.v9_integer(q->'confidence',false,100);
 PERFORM health_private.v9_integer(q->'evidenceCoverage',false,100);
 s:=(q->>'score')::integer; coverage:=(q->>'evidenceCoverage')::integer; confidence:=(q->>'confidence')::integer;
 IF coverage<35 OR (overall AND supported<3) THEN
   expected:='INSUFFICIENT_EVIDENCE';
   IF s IS NOT NULL THEN RAISE EXCEPTION 'Insufficient score must be null' USING ERRCODE='22023'; END IF;
 ELSE
   IF s IS NULL THEN RAISE EXCEPTION 'Supported score required' USING ERRCODE='22023'; END IF;
   expected:=CASE WHEN s>=90 AND coverage>=80 AND confidence>=80 THEN 'EXCELLENT'
     WHEN s>=75 THEN 'GOOD' WHEN s>=55 THEN 'FAIR'
     WHEN s>=30 THEN 'ATTENTION_REQUIRED' ELSE 'CRITICAL' END;
 END IF;
 IF jsonb_typeof(q->'status') IS DISTINCT FROM 'string' OR q->>'status' IS DISTINCT FROM expected THEN
   RAISE EXCEPTION 'Status/score relationship rejected' USING ERRCODE='22023'; END IF;
 PERFORM health_private.v9_codes(q->'warnings',20);
 PERFORM health_private.v9_codes(q->'positiveFactors',10);
 PERFORM health_private.v9_codes(q->'negativeFactors',10);
 PERFORM health_private.v9_codes(q->'missingEvidence',20);
END $$;

CREATE FUNCTION health_private.validate_v9(p jsonb,c jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $$
DECLARE r jsonb; q jsonb; k text; actual text[]; supported integer:=0; a timestamptz; t timestamptz; e timestamptz;
BEGIN
 IF jsonb_typeof(p) IS DISTINCT FROM 'object' OR NOT p ?& ARRAY[
   'ownerId','motorcycleId','epoch','epochStartedAt','epochStartedAtNative','snapshotId',
   'fingerprint','asOf','authorizationAt','result'] THEN
   RAISE EXCEPTION 'Publication frame required' USING ERRCODE='22023'; END IF;
 FOREACH k IN ARRAY ARRAY['ownerId','motorcycleId','epoch','snapshotId','fingerprint',
   'asOf','authorizationAt','epochStartedAt','epochStartedAtNative'] LOOP
   IF jsonb_typeof(p->k) IS DISTINCT FROM 'string' OR length(p->>k)=0 THEN
     RAISE EXCEPTION 'Frame field rejected' USING ERRCODE='22023'; END IF;
 END LOOP;
 IF p->>'fingerprint' !~ '^[0-9a-f]{64}$' OR
   p->>'fingerprint' IS DISTINCT FROM c->>'expectedFingerprint' THEN
   RAISE EXCEPTION 'Fingerprint rejected' USING ERRCODE='22023'; END IF;
 r:=p->'result';
 IF jsonb_typeof(r) IS DISTINCT FROM 'object' OR NOT r ?& ARRAY[
   'calculationVersion','overallScore','overallStatus','confidence','evidenceCoverage','calculatedAt',
   'categories','warnings','positiveFactors','negativeFactors','missingEvidence'] OR
   r->>'calculationVersion' IS DISTINCT FROM '9.0.0' OR jsonb_typeof(r->'categories') IS DISTINCT FROM 'array' THEN
   RAISE EXCEPTION 'V9 result required' USING ERRCODE='22023'; END IF;
 FOREACH k IN ARRAY ARRAY['asOf','authorizationAt'] LOOP
   IF p->>k !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}[T ][0-9]{2}:[0-9]{2}:[0-9]{2}([.][0-9]{1,6})?(Z|[+-][0-9]{2}(:[0-9]{2})?)$' THEN
     RAISE EXCEPTION 'Evaluation time format rejected' USING ERRCODE='22023'; END IF;
 END LOOP;
 IF jsonb_typeof(r->'calculatedAt') IS DISTINCT FROM 'string' THEN
   RAISE EXCEPTION 'Calculation time required' USING ERRCODE='22023'; END IF;
 a:=(p->>'asOf')::timestamptz; t:=(r->>'calculatedAt')::timestamptz; e:=(p->>'epochStartedAtNative')::timestamptz;
 IF NOT isfinite(a) OR NOT isfinite(t) OR NOT isfinite(e) OR NOT isfinite((p->>'authorizationAt')::timestamptz)
   OR a IS DISTINCT FROM t OR a IS DISTINCT FROM (c->>'evaluationAt')::timestamptz THEN
   RAISE EXCEPTION 'Evaluation time rejected' USING ERRCODE='22023'; END IF;
 IF (p->>'epochStartedAt')::timestamptz IS DISTINCT FROM e THEN
   RAISE EXCEPTION 'Decoded epoch time rejected' USING ERRCODE='22023'; END IF;
 SELECT array_agg(x->>'id' ORDER BY x->>'id') INTO actual FROM jsonb_array_elements(r->'categories') x;
 IF actual IS DISTINCT FROM ARRAY['brakes','chain_final_drive','electrical_battery','engine_drivetrain',
   'evidence_coverage','fluids','maintenance','service_history','suspension','tires'] THEN
   RAISE EXCEPTION 'Category set rejected' USING ERRCODE='22023'; END IF;
 FOR q IN SELECT * FROM jsonb_array_elements(r->'categories') LOOP
   IF jsonb_typeof(q) IS DISTINCT FROM 'object' OR NOT q ?& ARRAY[
     'id','score','status','confidence','evidenceCoverage','warnings','positiveFactors','negativeFactors','missingEvidence','evidenceCount'] THEN
     RAISE EXCEPTION 'Category shape rejected' USING ERRCODE='22023'; END IF;
   PERFORM health_private.v9_integer(q->'evidenceCount',false,2147483647);
   PERFORM health_private.v9_status(q,false,0);
   IF q->'score'<>'null'::jsonb THEN supported:=supported+1; END IF;
 END LOOP;
 PERFORM health_private.v9_status(r||jsonb_build_object('score',r->'overallScore','status',r->'overallStatus'),true,supported);
EXCEPTION WHEN OTHERS THEN
 RAISE EXCEPTION 'V9 publication validation rejected' USING ERRCODE='22023',
   DETAIL=CASE WHEN SQLERRM ~ '^[A-Za-z/ ]{1,80}$'
    THEN 'V9_RULE_'||replace(SQLERRM,' ','_') ELSE 'V9_RULE_FIELD_CONVERSION' END;
END $$;
RESET ROLE;
