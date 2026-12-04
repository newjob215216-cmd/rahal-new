// Source discovery only; never loads an application/native module or provider.
import fs from 'node:fs';
import {inventory402,bindingHeader402} from '../../scripts/p212/allocation-inventory-a402.mjs';
const inventory=inventory402();
if(inventory.errors.length)throw new Error(JSON.stringify(inventory.errors));
const directory=new URL(process.argv[2]??'./',import.meta.url);
fs.writeFileSync(new URL('current-allocation-inventory.json',directory),JSON.stringify(inventory,null,2)+'\n',{flag:'wx'});
fs.writeFileSync(new URL('source-bindings.h',directory),bindingHeader402(inventory)
 .replace('r402_source_bindings[]=','r402_source_bindings[] __attribute__((unused))=')
 .replace('r403_all_sources[]=','r403_all_sources[] __attribute__((unused))='),{flag:'wx'});
console.log(JSON.stringify({sourceSHA256:inventory.sourceSHA256,sites:inventory.sites.length,
 semanticReviewComplete:false,productionAdmission:false}));
