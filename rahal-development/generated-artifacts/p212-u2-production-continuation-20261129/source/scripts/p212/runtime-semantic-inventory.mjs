/** Source-only join. Semantic review never mutates the fixed approval list. */
import fs from 'node:fs';
import {inventory402} from './allocation-inventory-a402.mjs';
import {runtimeAllocationProof,RUNTIME_ALLOCATION_BINDINGS} from '../../artifacts/rahal/lib/rawEvidence/persistence/runtimeAllocationProof.node.ts';

export function runtimeSemanticInventory(){
  const prefix='artifacts/rahal/lib/rawEvidence/persistence/';
  const sources=Object.fromEntries(Object.keys(RUNTIME_ALLOCATION_BINDINGS)
    .map(file=>[file,fs.readFileSync(prefix+file,'utf8')]));
  const semantic=runtimeAllocationProof(sources),inventory=inventory402();
  const scanned=new Map(inventory.sites.map(s=>[s.site,s])),selected=new Map();
  for(const row of semantic.sites){
    const actual=scanned.get(row.site);
    if(!actual||actual.sha256!==row.producer.sha256||actual.at!==row.producer.offset||
      actual.line!==row.producer.line)throw Error('SEMANTIC_INVENTORY_BINDING:'+row.site);
    if(selected.has(row.site))throw Error('SEMANTIC_INVENTORY_DUPLICATE:'+row.site);
    selected.set(row.site,row);
  }
  return {
    ...inventory,semantic,
    sites:inventory.sites.map(s=>({...s,
      semanticDisposition:selected.has(s.site)?'SEMANTICALLY_REVIEWED_UNBOUNDED':'NOT_EXAMINED_BY_RUNTIME_REVIEW',
      semanticEvidence:selected.get(s.site)??null})),
    semanticCounts:{
      examined:semantic.sites.length,
      examinedAdmissible:semantic.sites.filter(s=>s.admissible).length,
      outsideRuntimeReview:inventory.sites.length-selected.size,
      fixedAllowlistMatches:inventory.sites.filter(s=>s.reviewed).length,
      reason:'Semantic review records evidence and unknowns; it does NOT promote an UNREVIEWED_SITE to allocation approval',
    },
    inventoryComplete:false,wholeEngineMaximum:null,admission:'REFUSED',
  };
}
