/** Explicit phases, never infer enforcement from an empty physical inventory. */
import { freezeData } from '../serialization.ts';
import { A25_PROPOSAL_MATRIX } from './inspectionContractA25.node.ts';
import { insist } from './model.ts';
export type CatalogPhase28 =
  | Readonly<{phase:'U2_PRE_ENFORCEMENT_CATALOG';physicalTriggers:readonly [];proposals:typeof A25_PROPOSAL_MATRIX;enforced:false;schemaLimit:64}>
  | Readonly<{phase:'A20_FAIL_CLOSED_FALLBACK';enforced:false;reason:string}>
  | Readonly<{phase:'U3_OPERATIONAL_GUARD_SPECIFICATION';enforced:false;proposals:typeof A25_PROPOSAL_MATRIX;T:null;O:null}>
  | Readonly<{phase:'U3_ENFORCED';enforced:true;catalogDigest:string;physicalTriggers:readonly string[];T:number;O:number}>;
export const U2_CATALOG_PHASE28:Extract<CatalogPhase28,{phase:'U2_PRE_ENFORCEMENT_CATALOG'}>=freezeData({
  phase:'U2_PRE_ENFORCEMENT_CATALOG',physicalTriggers:[] as [],proposals:A25_PROPOSAL_MATRIX,enforced:false,schemaLimit:64,
});
export const U3_SPECIFICATION_PHASE28:Extract<CatalogPhase28,{phase:'U3_OPERATIONAL_GUARD_SPECIFICATION'}>=freezeData({
  phase:'U3_OPERATIONAL_GUARD_SPECIFICATION',enforced:false,proposals:A25_PROPOSAL_MATRIX,T:null,O:null,
});
export function assertU2Phase28(value:CatalogPhase28):void{
  insist(value.phase==='U2_PRE_ENFORCEMENT_CATALOG'&&value===U2_CATALOG_PHASE28,'A28_U2_PHASE_NOT_ISSUED');
  insist(value.physicalTriggers.length===0&&value.proposals.length===28,'A28_PHASE_INVENTORY');
}
/** No U3_ENFORCED issuer exists until exact final T/O/catalog are accepted. */
export function requireU3Enforced28():never{
  throw new Error('A28_U3_FINAL_CATALOG_T_O_AND_NATIVE_HOST_UNBOUND');
}
