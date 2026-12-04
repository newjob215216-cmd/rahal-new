/** Source matrices and filesystem metadata only. No SQLite connection/fixture. */
import {readFileSync,statfsSync} from 'node:fs';
import {resourceProof34,phaseResourceMatrix35,diskObligationMatrix35} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
import {CATALOG_DECLARATIONS34} from '../../artifacts/rahal/lib/rawEvidence/persistence/boundedComparator.node.ts';
import {V2_DESIGN_GUARD_SPECIFICATION} from '../../artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts';
const parent='/tmp',decode=(s:string)=>s.replace(/\\([0-7]{3})/g,(_,octal:string)=>String.fromCharCode(parseInt(octal,8)));
const mounts=readFileSync('/proc/self/mountinfo','utf8').trim().split('\n').map(line=>{
  const [left,right]=line.split(' - '),a=left.split(' '),b=right.split(' ');
  return {id:a[0],device:a[2],mountpoint:decode(a[4]),options:a[5],filesystem:b[0],superOptions:b[2]};
}).filter(m=>parent===m.mountpoint||parent.startsWith(m.mountpoint.replace(/\/$/,'')+'/'));
const resources=resourceProof34();
const build=process.argv[2]??'generated-artifacts/p212-a35/build-final';
if(!/^generated-artifacts\/p212-a35\/build-[a-z0-9-]+$/.test(build))throw Error('A35_MATRIX_BUILD_PATH');
console.log(JSON.stringify({resources,memoryPhaseMatrix:phaseResourceMatrix35(),diskPhaseMatrix:diskObligationMatrix35(),
  catalog:{declarations:CATALOG_DECLARATIONS34,
  physicalObservedCounts:{tables:null,explicitIndexes:null,primaryKeyAutoindexes:null,foreignKeys:null,triggers:null},
  physicalFixtureOpened:false,guardDesign:V2_DESIGN_GUARD_SPECIFICATION,
  guardDesignOperationallyInstallable:false,physicalGuardInventoryComplete:false,
  expectedU2GuardCount:0,sourceComparedToSyntheticFixtureOnly:true},
  nativeStaticPayloads:{guardian:JSON.parse(readFileSync(build+'/guardian-layout.stdout','utf8')),
    tracer:JSON.parse(readFileSync(build+'/tracer-layout.stdout','utf8'))},
  filesystem:{scope:'metadata of /tmp parent only; no scratch/DB opened',mounts,
    statfs:statfsSync(parent,{bigint:true}),quotaAdmission:null,cowReservation:null,
    fileBlockAllocationUnits:'Guardian st_blocks records use Linux 512-byte units, not reservation guarantees',
    directoryMetadataMaximum:null,filesystemQualified:false},
  U1:'CLOSED',U2:'OPEN',U3:'NOT_ACTIVATED',U4:'NOT_ACTIVATED',
  applicationAdmission:'CLOSED',nativeMaterialization:'REFUSED',capacityStatus:'NOT_RESERVED',
  accounting:{complete:false}},(_,value)=>typeof value==='bigint'?value.toString():value,2));
