/** Source-derived U2 matrices; unknown terms remain explicit nulls. */
import {readFileSync} from 'node:fs';
import {resourceProof34,phaseResourceMatrix35,diskObligationMatrix35} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
import {expectedCatalog36} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogManifestA36.node.ts';
import {V2_DESIGN_GUARD_SPECIFICATION} from '../../artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts';
const round=process.argv[2];
if(!/^generated-artifacts\/p212-a37\/round-[a-z0-9-]+$/.test(round))throw Error('A37_MATRIX_ROUND_REQUIRED');
const read=(name:string)=>JSON.parse(readFileSync(round+'/'+name,'utf8'));
const physical=read('physical-catalog.stdout');
const prior=JSON.parse(readFileSync('generated-artifacts/p212-a35/final/reachable-copy-inventory.json','utf8'));
console.log(JSON.stringify({
  memory:resourceProof34(),r3:phaseResourceMatrix35(),r5:diskObligationMatrix35(),
  a37AdditionalAllocationObligations:[
    {source:'scratchRegistryA30.node.h',site:'object_close_uncertain37',instancesPerGuardian:1,payloadBytes:16,
      maximumGuardians:null,allocatorOverhead:null,peakAcrossActors:null,status:'NOT_WHOLE_ENGINE_BOUNDED'},
    {source:'storeOwnership.node.ts',site:'closeFiles/failures',entriesPerCallAtMost:3,
      retainedErrorGraphBytes:null,allocatorOverhead:null,release:'GC not a proved release event',status:'UNKNOWN'}
  ],
  actualStaticPayloads:{tracer:read('layout-check.stdout'),guardian:read('guardian-layout-check.stdout'),
    meaning:'sizeof payload only; not preventive whole-engine capacity'},
  r4:['Owner','Guardian','Worker','tracer','broker','supervisor','recovery helper','Node','PT_INTERP',
    'libc','libatomic','libstdc++','libgcc_s','N-API addon','catalog reader DSO'].map(actor=>({
      actor,preExecCausalTrace:'NOT_QUALIFIED',fdtableAndMMSharers:'NOT_QUALIFIED',
      backingIdentity:'UNKNOWN',privateCowRelocation:'NOT_QUALIFIED',allLifetimeClosure:false})),
  catalog:{expected:expectedCatalog36(),observed:physical.cases[0].counts,
    foreignKeyColumnRows:physical.cases[0].foreignKeyColumnRows,
    exactDefinitions:physical.cases[0].comparison.status,
    nativeReader:physical.cases.find((c:{name:string})=>c.name==='actual-same-engine-native-row-reader'),
    all39ForeignKeyCommitInsertionScenarios:'NOT_QUALIFIED',actualSafeOwnerPath:'NOT_QUALIFIED'},
  guard:{phase:'U2_PRE_ENFORCEMENT_CATALOG',physicalTriggers:[],U3Enforced:false,
    historicalProposals:V2_DESIGN_GUARD_SPECIFICATION,notInstalled:true},
  copy:prior.map((row:Record<string,unknown>)=>({...row,
    realActorQualification:'OPEN: no integrated retained Owner/Guardian lifecycle receipt',
    a37Change:row.stage==='metadata'?'uncertain own-FD close cannot be retried into release; restored released-root absence/parent checked':
      row.stage==='durability'?'bounded fixed-size registry pwrite/pread; actual creation parent fsync after registration':
      'existing route preserved; helpers and reader regressions do not qualify actual actor route'})),
  remainingAdmission:{memory:'REFUSED',disk:'NOT_RESERVED',runtime:'UNKNOWN',accountingComplete:false}
},null,2));
