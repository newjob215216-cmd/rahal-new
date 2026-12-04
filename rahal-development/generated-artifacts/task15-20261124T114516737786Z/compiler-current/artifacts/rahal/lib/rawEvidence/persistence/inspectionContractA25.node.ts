/** Read-only candidate contract. No connection, allocation, attachment or install API. */
import { createHash } from 'node:crypto';
import { freezeData } from '../serialization.ts';
import { insist } from './model.ts';
import { OPERATIONAL_PROPOSAL_RECONCILIATION } from './operationalGuards.node.ts';
import { HISTORICAL_GUARD_BODY_EVIDENCE,G1_G10_RESPONSIBILITIES } from './guardResponsibilities.node.ts';
import { RECONCILED_GUARD_DRAFTS,HISTORICAL_PERMIT_GUARD_DISPOSITIONS } from './guardCatalog.node.ts';
import { V2_CATALOG_SQL_PLAN,V2_COLUMNS,V2_TABLE_SQL,V2_INDEXES,V2_AUTOINDEXES,V2_FOREIGN_KEYS,V2_METADATA } from './sqlite.node.ts';
const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
export const A25_PROPOSAL_MATRIX=freezeData(OPERATIONAL_PROPOSAL_RECONCILIATION.map(g=>{
  insist(sha(g.normalizedDefinition)===g.sha256&&g.normalizedDefinition===g.sql
    &&g.sql===`CREATE TRIGGER ${g.name} ${g.timing} ${g.event} ON ${g.table} BEGIN ${g.body} END`
    &&g.when===null,'A25_PROPOSAL_DEFINITION_CHANGED');
  insist(g.invariants.every(id=>G1_G10_RESPONSIBILITIES.some(r=>r.id===id)),'A25_UNKNOWN_INVARIANT');
  const conditional=g.coverage==='OPERATION_SPECIFIC_CONDITIONAL';
  return {
    proposalId:g.id,name:g.name,target:g.table,event:g.event,timing:g.timing,when:g.when,
    body:g.body,canonicalDefinition:g.normalizedDefinition,sha256:g.sha256,invariants:g.invariants,
    eventScheduleReferences:conditional?
      ['Existing admitted Invocation only','INVOCATION_FAILURE_OBSERVED','BEFORE Journal validation -> AFTER Journal projection -> BEFORE Ledger authority',
        ...g.transactionDependencies]:['No successful mutation schedule authorized',...g.transactionDependencies],
    coreAuthority:g.coreAuthority,resourceEffects:conditional?
      'One reserved evidence event and exact canonical Journal byte cost; zero grant; no initial allocation, publication or terminal release authority':
      'No successful mutation/resource effect authorized',
    fkDependencies:g.foreignKeyDependencies,
    exactFkRows:V2_FOREIGN_KEYS.filter(f=>f.table===g.table),
    replayAndAmbiguousCommit:{replay:'Requires actual Journal/Ledger identity and exact retained replay proof; catalog match is not replay authority',
      ambiguousCommit:'Quarantine connection; do not infer rollback or retry a successful mutation'},
    classification:g.coverage,proposalDisposition:g.disposition,proposalReason:g.reason,
    proposedPhysicalMechanism:'SQLITE_TRIGGER',
    constraintAlternative:g.coverage==='PERMANENT_DENIAL'?
      'A table CHECK does not enforce DELETE/Journal UPDATE prohibition. A trusted authorizer alternative would need separate approval.':
      'Field-domain/generated/FK constraints are complementary; they do not implement this transition or its Core authority.',
    loaderAndCoreBoundary:g.directSqlBypass,
    finalDisposition:'UNBOUND_REQUIRES_R3_LOCKSTEP',
    expectedPhysicalPresence:'UNBOUND_NOT_ABSENT_NOT_APPROVED',
    requiresPhysicalTriggerInFinalInventory:null,
    explicitNonMaterializationReason:null,
    currentNonMaterializationReason:'U3 is not activated. No proposal is an accepted final physical object; this does not bind final T or expected absence.',
    replacedHistoricalDefinitions:HISTORICAL_GUARD_BODY_EVIDENCE.editions.filter(e=>g.table==='permits'
      &&e.name===`permits_${g.event.toLowerCase()}_guard`),
    historicalDraftReconciliation:RECONCILED_GUARD_DRAFTS.filter(e=>e.draft.table===g.table),
    acceptedFinalDefinition:false,installed:false,
  };
}));
const classes=A25_PROPOSAL_MATRIX.reduce<Record<string,number>>((r,g)=>{r[g.classification]=(r[g.classification]??0)+1;return r;},{});
insist(A25_PROPOSAL_MATRIX.length===28&&classes.OPERATION_SPECIFIC_CONDITIONAL===3
  &&classes.PERMANENT_DENIAL===10&&classes.UNRESOLVED_SURFACE_DENIAL===15,'A25_PROPOSAL_CLASSIFICATION');
export const A25_U3_CONTRACT=freezeData({
  stage:'U3_ENFORCED',kind:'READ_ONLY_CANDIDATE_NOT_ACCEPTED_OR_INSTALLABLE',
  base:{tables:V2_COLUMNS,ddl:V2_TABLE_SQL,explicitIndexes:V2_INDEXES,pkAutoindexes:V2_AUTOINDEXES,
    foreignKeys:V2_FOREIGN_KEYS,metadata:V2_METADATA},
  forbiddenInference:'28 proposals are not T; absence of final inventory is not T=0 or O=0',
  finalExpectedInventory:null,T:null,O:null,schemaLimit:null,
  obsoletePermitEvidence:HISTORICAL_GUARD_BODY_EVIDENCE,
  obsoletePermitDispositions:HISTORICAL_PERMIT_GUARD_DISPOSITIONS,
  schemaFormula:'1 + 9 + 46 + 8 + T + O = 64 + T + O',
  illustrativeOnly:{ifEveryProposalWereApprovedPhysicalTrigger:28,ifOtherObjects:0,illustrativeSchemaLimit:92,approved:false},
  u2Unchanged:{stage:'U2_PRE_ENFORCEMENT',abi:'RAHAL22/V1',projections:86,schemaLimit:64},
  candidateAbi:{
    name:'RAHAL25/U3-CANDIDATE/1',accepted:false,implemented:false,
    immutablePrefixRegistry:V2_CATALOG_SQL_PLAN,
    immutablePrefixRegistrySha256:sha(JSON.stringify(V2_CATALOG_SQL_PLAN)),
    append:[
      {id:86,name:'COMPLETE_SCHEMA_OBJECTS',fields:['type','name','tbl_name','sql']},
      {id:87,name:'EXACT_TRIGGER_DEFINITIONS',fields:['name','target','event','timing','when','body','canonical_sha256']},
      {id:88,name:'APPROVED_DEFINITION_BINDINGS',fields:['name','invariants','event_schedule','core_authority',
        'resource_effects','fk_dependencies','replay_commit','disposition','expected_presence']},
    ],
    prefixAcquisitionUnresolved:'U2 schema projection includes all 63 objects. A U3 baseline-subset acquisition adapter plus complete appended schema check requires explicit review; never fabricate U2 rows or silently reinterpret V1 cardinalities.',
    rowCardinalities:null,payloadMaximum:null,outerFrameMaximum:null,sqliteLength:null,sqliteSqlLength:null,
    envelopeDerivation:'Checked header + prefix fields + exact approved schema/trigger SQL + every binding payload; whole SQLite result constraints and per-row constraints qualified independently. No inherited 262144 proof.',
    framing:'Separate ABI/version and stage, manifest digest, identity/nonce, checked counts/lengths, reserved-zero fields, incremental digest, bounded reads, exact EOF. No allocation until final inventory and derived profile exist.',
  },
  exactComparisonRequirements:['Full baseline names/definitions/columns/generated expressions/indexes/FKs/timing/metadata/headers',
    'Exact physical presence and explicit absence for every approved disposition',
    'No unexpected views/triggers/indexes/other schema objects',
    'Reject duplicate, missing or altered definitions and stale historical Permit bodies'],
  unexecutedFinalFixtureTests:['Exact final schema limit','One object over','Missing object','Duplicate definition','Altered trigger body'],
  gates:{R3:'OPEN',R4:'REFUSED',U2:'OPEN',applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',
    capacityStatus:'NOT_RESERVED',accountingComplete:false,U3:'NOT_ACTIVATED',U4:'NOT_ACTIVATED'},
});
/** No argument can manufacture approval. Refuses before touching any DB or payload. */
export function prepareA25U3Inspection():never{
  throw new Error('A25_U3_FINAL_INVENTORY_T_O_PROFILE_AND_PREFIX_BINDING_UNBOUND');
}
