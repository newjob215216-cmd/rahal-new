/** Preserve every A37 row. Unknown whole-engine quantities remain unknown. */
import {readFileSync} from 'node:fs';
import {resourceProof34,phaseResourceMatrix35,diskObligationMatrix35} from '../../artifacts/rahal/lib/rawEvidence/persistence/resourceProofA34.node.ts';
import {expectedCatalog36} from '../../artifacts/rahal/lib/rawEvidence/persistence/catalogManifestA36.node.ts';
import {V2_DESIGN_GUARD_SPECIFICATION} from '../../artifacts/rahal/lib/rawEvidence/persistence/guardSpecification.node.ts';
const round=process.argv[2];
if(!/^generated-artifacts\/p212-a38\/round-[a-z0-9-]+$/.test(round))throw Error('A38_MATRIX_ROUND_REQUIRED');
const read=(name:string)=>JSON.parse(readFileSync(round+'/'+name,'utf8'));
const prior=JSON.parse(readFileSync('generated-artifacts/p212-a37/final/matrices.json','utf8'));
const physical=read('physical-catalog.stdout');
console.log(JSON.stringify({
  memory:resourceProof34(),r3:phaseResourceMatrix35(),r5:diskObligationMatrix35(),
  a37AdditionalAllocationObligations:prior.a37AdditionalAllocationObligations,
  a38AdditionalAllocationObligations:[
    {source:'catalogLimitsA38.node.h',site:'catalog_limits38',allocationClass:'static const',
      maximumPayloadBytesPerDSO:read('catalog-layout-check.stdout').staticProfileBytes,maximumInstances:null,metadataBytes:null,
      overlap:'all Reader lifetimes; DSO count not proven',status:'NOT_WHOLE_ENGINE_BOUNDED'},
    {source:'scratchRegistryA30.node.h',site:'copy_progress34',allocationClass:'stack locals',
      existingUncertaintyArrayReused:true,maximumStackOverheadBytes:null,maximumInstances:null,
      status:'UNKNOWN_WHOLE_ENGINE_OVERHEAD'},
    {source:'inspectionBrokerA27.node.h',site:'a27_recv_mode/received',allocationClass:'stack int arena',
      capacity:'sizeof(CMSG_SPACE(3*sizeof(int)))/sizeof(int) entries; sizeof captured by build inputs',
      maximumInstances:null,maximumStackOverheadBytes:null,
      release:'Visible rejected rights closed once; ambiguous cleanup close remains failure',
      status:'UNKNOWN_WHOLE_ENGINE_OVERHEAD'}
  ],
  actualStaticPayloads:{tracer:read('layout-check.stdout'),guardian:read('guardian-layout-check.stdout'),
    meaning:'sizeof payload only; not preventive whole-engine admission'},
  r4:prior.r4,catalog:{expected:expectedCatalog36(),observed:physical.cases[0].counts,
    foreignKeyColumnRows:physical.cases[0].foreignKeyColumnRows,exactDefinitions:physical.cases[0].comparison.status,
    actualSafeOwnerPath:'NOT_QUALIFIED',all39ForeignKeyCommitInsertionScenarios:'NOT_QUALIFIED'},
  guard:{phase:'U2_PRE_ENFORCEMENT_CATALOG',physicalTriggers:[],U3Enforced:false,
    historicalProposals:V2_DESIGN_GUARD_SPECIFICATION,notInstalled:true},
  copy:prior.copy.map((r:Record<string,unknown>)=>({...r,a38Change:
    'actual copy-progress helper now persists transferred-FD close uncertainty and refuses ACK/release; actor suite still open'})),
  wholeEngineFormula:{expression:'fixed_runtime_and_engine_base + max_over_reachable_phase_overlaps(sum(payload_max_i * enforced_instance_max_i + metadata_max_i))',
    peakBytes:null,finite:false,admission:'REFUSED',unknowns:'actor maxima, allocator/kernel overhead, runtime/COW and lifetimes'},
  remainingAdmission:{memory:'REFUSED',disk:'NOT_RESERVED',runtime:'UNKNOWN',accountingComplete:false}
},null,2));
