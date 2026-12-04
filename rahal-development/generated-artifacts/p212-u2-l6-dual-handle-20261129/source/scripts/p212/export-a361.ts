/** Populated U2 matrices from current source and actual checkpoint receipts. */
import {readFileSync} from 'node:fs';
import {resourceProof34,phaseResourceMatrix35,diskObligationMatrix35} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
import {expectedCatalog36} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogManifestA36.node.ts';
import {V2_DESIGN_GUARD_SPECIFICATION} from '../../artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts';
const round=process.argv[2];
if(!/^generated-artifacts\/p212-a361\/round-[a-z0-9-]+$/.test(round))throw Error('A361_MATRIX_ROUND_REQUIRED');
const physical=JSON.parse(readFileSync(round+'/physical-catalog-backup.stdout','utf8'));
const native=JSON.parse(readFileSync(round+'/resource-layout.stdout','utf8'));
const guardian=JSON.parse(readFileSync(round+'/guardian-layout.stdout','utf8'));
const original=JSON.parse(readFileSync('generated-artifacts/p212-a35/final/reachable-copy-inventory.json','utf8'));
const copy=original.map((row:Record<string,unknown>)=>({...row,
  realActorQualification:'OPEN: diagnostic native reader and unlink helper are NOT retained Owner/Guardian lifecycle',
  a361Change:row.stage==='mapping-allocation'?'ALL selected Scratch file mmap/mmap64 refused, including readonly aliases':
    row.stage==='metadata'?'object ENOENT + directory fsync + checked Guardian FD close before completion journal':
    row.stage==='durability'?'existing COPY_VERIFIED data+directory durability retained':
    'A35 source preserved; full integrated actual-actor qualification outstanding'}));
const actors=['Owner','Guardian','Worker','tracer','broker','supervisor','recovery helper','Node',
  'PT_INTERP','libc','libatomic','libstdc++','libgcc_s','N-API addon','catalog reader DSO'];
console.log(JSON.stringify({
  memory:resourceProof34(),r3:phaseResourceMatrix35(),r5:diskObligationMatrix35(),
  actualStaticPayloads:{tracer:native,guardian,meaning:'sizeof payload only; not preventive whole-engine capacity'},
  r4:actors.map(actor=>({actor,preExecCausalTrace:'NOT_QUALIFIED',fdtableAndMMSharers:'NOT_QUALIFIED',
    backingIdentity:'UNKNOWN',privateCowRelocation:'NOT_QUALIFIED',allLifetimeClosure:false,
    diagnosticExecution:actor==='catalog reader DSO'||actor==='Node'?'actual file-backed diagnostic process only':'not used as actual production actor'})),
  catalog:{expected:expectedCatalog36(),observed:physical.cases[0].counts,
    foreignKeyColumnRows:physical.cases[0].foreignKeyColumnRows,
    exactDefinitions:physical.cases[0].comparison.status,
    nativeReader:physical.cases.find((c:{name:string})=>c.name==='actual-same-engine-native-row-reader'),
    all39ForeignKeyCommitInsertionScenarios:'NOT_QUALIFIED',actualSafeOwnerPath:'NOT_QUALIFIED'},
  guard:{phase:'U2_PRE_ENFORCEMENT_CATALOG',physicalTriggers:[],U3Enforced:false,
    historicalProposals:V2_DESIGN_GUARD_SPECIFICATION,notInstalled:true},
  copy,remainingAdmission:{memory:'REFUSED',disk:'NOT_RESERVED',runtime:'UNKNOWN',accountingComplete:false}
},null,2));
