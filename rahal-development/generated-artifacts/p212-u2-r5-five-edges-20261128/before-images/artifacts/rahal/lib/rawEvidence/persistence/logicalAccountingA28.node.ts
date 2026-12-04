import { createHash } from 'node:crypto';
import { insist,logicalImageComponents,invocationProjectionImage,journalImage,
  INVOCATION_FIELDS,JOURNAL_FIELDS,PERMIT_FIELDS,type InvocationEvent,type InvocationProjection } from './model.ts';
export const ACCOUNTING_DIMENSIONS28=Object.freeze([
  'canonical_payloads','record_fields','generated_values','full_index_entries','partial_index_entries',
  'journal_images','permit_replacement','invocation_replacement','projection_application',
  'prepare_ride','publication_receipts','D8_nonowner','duplicate_retry','survivor_reserves',
  'close_finalization','ambiguous_commit','transient_buffers',
] as const);
type Dimension=typeof ACCOUNTING_DIMENSIONS28[number];
/** Typed incomplete proof is not a zero price or releasable hold. */
export type ExactEffect28=Readonly<{dimension:Dimension;before:bigint;after:bigint;usedDelta:bigint;holdDelta:bigint;proof:string}>;
export function conservation28(effects:readonly ExactEffect28[]){
  const seen=new Set<Dimension>();let used=0n,holds=0n;
  for(const e of effects){
    insist(ACCOUNTING_DIMENSIONS28.includes(e.dimension)&&!seen.has(e.dimension),'A28_DUPLICATE_ACCOUNTING_COMPONENT');seen.add(e.dimension);
    insist(e.before>=0n&&e.after>=0n&&e.after-e.before===e.usedDelta&&e.proof.length>0,'A28_ACCOUNTING_EQUATION');
    used+=e.usedDelta;holds+=e.holdDelta;
  }
  const missing=ACCOUNTING_DIMENSIONS28.filter(d=>!seen.has(d));
  return Object.freeze({complete:missing.length===0,missing,usedDelta:used,holdDelta:holds,
    conservationDelta:used+holds,releaseAuthorized:false as const});
}
export function ordinaryLogicalImages28(prior:InvocationProjection,event:InvocationEvent,next:InvocationProjection){
  const components=logicalImageComponents(event,next);
  const before=invocationProjectionImage(prior),after=invocationProjectionImage(next),journal=journalImage(event);
  const utf8=(s:string)=>BigInt(Buffer.byteLength(s,'utf8'));
  return Object.freeze({components,before,after,journal,ledgerReplacementDelta:utf8(after)-utf8(before),
    journalStoredBytes:utf8(journal),layout:Object.freeze({invocation:INVOCATION_FIELDS.length,journal:JOURNAL_FIELDS.length,permit:PERMIT_FIELDS.length}),
    digest:createHash('sha256').update(JSON.stringify([before,journal,after])).digest('hex'),
    missing:Object.freeze(['EXACT_INDEX_ENTRY_IMAGE_ENCODING','EXACT_GENERATED_METADATA_PRICING','ALL_NATIVE_JS_TRANSIENT_ADMISSION']),
    complete:false as const,releaseAuthorized:false as const,capacityStatus:'NOT_RESERVED' as const});
}
export function authorizeAccounting28(effects:readonly ExactEffect28[]):never{
  const result=conservation28(effects);
  insist(result.complete,'A28_INCOMPLETE_ACCOUNTING_NOT_ZERO');
  // Numerical coverage alone is not an authoritative reservation, native
  // resource grant, original ownership proof or ambiguous-COMMIT resolution.
  throw new Error('A28_NATIVE_RESOURCE_OWNER_AND_RESERVATION_BINDING_REQUIRED');
}
