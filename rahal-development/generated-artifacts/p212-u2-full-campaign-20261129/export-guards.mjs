import fs from 'node:fs';
import assert from 'node:assert/strict';
import {GUARD_DECISION_REGISTER as current} from '../../docs/authority/guardDecisionRegister.node.ts';
const out='generated-artifacts/p212-u2-full-campaign-20261129/';
const prior=JSON.parse(fs.readFileSync('generated-artifacts/p212-u2-authorized-catalog-20261128/GUARD_DECISION_REGISTER.json','utf8'));
assert.equal(current.total,76);assert.equal(current.installed,false);
assert.equal(current.operationallyAccepted,false);
const semantics=x=>x.entries.map(e=>({id:e.stableGuardId,name:e.candidateName,sql:e.exactSql,
 hash:e.definitionSHA256,family:e.family,approval:e.existingExactDefinitionApproval}));
assert.deepEqual(semantics(current),semantics(prior));
fs.writeFileSync(out+'GUARD_DECISION_REGISTER_CURRENT.json',JSON.stringify(current,null,2)+'\n',{flag:'wx'});
fs.writeFileSync(out+'guard-continuity.json',JSON.stringify({total:76,exactCandidateDefinitionsPreserved:true,
 operationallyAccepted:false,installed:false,nameConflict:current.unresolvedNameConflict,
 grouping:current.actualGrouping,source:'docs/authority/guardDecisionRegister.node.ts'},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({total:76,definitionsUnchanged:true,operationallyAccepted:false,sqliteOpens:0}));
