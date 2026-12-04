/** Admission policy for the fixture-only inspector, not application authority. */
import { insist } from './model.ts';
import { encodeA23SyntheticBaseline } from './boundedComparator.node.ts';
import { BoundedV2PhysicalObservation,A23_REGISTRY_TOTALS } from './boundedObservation.node.ts';
import { V2_EXPECTED_PHYSICAL_CATALOG } from './sqlite.node.ts';
export type A24Stage='U2_PRE_ENFORCEMENT'|'U3_ENFORCED';
export const A24_SQL_LIMITS=Object.freeze([262144,65536,48,1000,500,250000000,1000,1,50000,32766,1000,0,1000,64,1000]);
const maxU64=(1n<<64n)-1n;
export function a24Add(a:bigint,b:bigint){insist(a>=0n&&b>=0n&&a<=maxU64-b,'A24_SIZE_OVERFLOW');return a+b;}
export function a24Mul(a:bigint,b:bigint){insist(a>=0n&&b>=0n&&a<=maxU64&&b<=maxU64&&(a===0n||b<=maxU64/a),'A24_SIZE_OVERFLOW');return a*b;}
function derive(){
  const fixture=encodeA23SyntheticBaseline();
  const o=BoundedV2PhysicalObservation.fromFixture(fixture.bytes,fixture.digest,fixture.bytes.length);
  let fixed=a24Add(a24Add(32n,a24Mul(86n,12n)),a24Mul(BigInt(A23_REGISTRY_TOTALS.cells),5n)),sqlFields=0n,variableMetadata=0n;
  for(let p=0;p<86;p++)for(let r=0;r<o.rows(p);r++)for(let c=0;c<o.columns(p);c++){
    const cell=o.cell(p,r,c);
    if(p===1&&c===3&&cell.tag===2)sqlFields++;
    else if(p===83&&(c===3||c===6))variableMetadata++;
    else fixed=a24Add(fixed,BigInt(cell.length));
  }
  const sql=a24Mul(sqlFields,BigInt(A24_SQL_LIMITS[1])),metadata=a24Mul(variableMetadata,BigInt(A24_SQL_LIMITS[0]));
  const independentFieldCeiling=a24Add(a24Add(fixed,sql),metadata);
  // a22_capture returns the COMPLETE encoded catalog as one SQLite BLOB.
  // SQLITE_LIMIT_LENGTH bounds that result too, not just individual cells.
  const captureBlobLimit=BigInt(A24_SQL_LIMITS[0]);
  const maximum=independentFieldCeiling<captureBlobLimit?independentFieldCeiling:captureBlobLimit;
  insist(maximum<=BigInt(Number.MAX_SAFE_INTEGER)&&maximum<=0xffffffffn,'A24_ENVELOPE_RANGE');
  return Object.freeze({stage:'U2_PRE_ENFORCEMENT' as const,...A23_REGISTRY_TOTALS,
    fixedBytes:fixed,variableSqlFields:sqlFields,sqlLengthLimit:BigInt(A24_SQL_LIMITS[1]),sqlBytes:sql,
    variableMetadataFields:variableMetadata,cellLengthLimit:BigInt(A24_SQL_LIMITS[0]),metadataBytes:metadata,
    independentFieldCeiling,captureBlobLimit,maximumPayload:maximum,outerHeaderBytes:192n,maximumFrame:a24Add(maximum,192n),
    interpretation:'U2 minimum of checked independent-field ceiling and whole-capture SQLite BLOB LENGTH; other catalog stages remain refused'});
}
export const A24_U2_ENVELOPE=derive();
export const A24_U3_CONSTRAINT=Object.freeze({
  acceptedEnvelope:false,profileSchemaLimit:A24_SQL_LIMITS[13],u2NamedObjects:63,implicitSchemaObject:1,
  draftGuardCount:V2_EXPECTED_PHYSICAL_CATALOG.guards.operational.definitions.length,
  draftSchemaObjectMinimum:64+V2_EXPECTED_PHYSICAL_CATALOG.guards.operational.definitions.length,
  draftInventoryComplete:false,
  reason:'U2 already occupies the unchanged SCHEMA=64 profile including SQLite internal schema; any additional trigger exceeds it. Retained U3 inventory is also incomplete and not installable. Owner specification required; no limit raised.',
});
export function a24Envelope(stage:A24Stage){
  // U3 is explicitly different and unavailable. Never silently reuse U2 counts.
  insist(stage==='U2_PRE_ENFORCEMENT','A24_U3_GUARD_INVENTORY_UNPROVED');
  return A24_U2_ENVELOPE;
}
