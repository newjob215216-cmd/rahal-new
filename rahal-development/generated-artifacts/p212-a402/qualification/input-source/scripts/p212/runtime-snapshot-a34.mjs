// Actual executed image snapshot; explicitly NOT a pre-exec tracing replacement.
import {readFileSync} from 'node:fs';
const events=[{event:'observer-start',actor:'isolated-Node-diagnostic',time:process.hrtime.bigint().toString()}];
const before=readFileSync('/proc/self/smaps','utf8');
events.push({event:'A35-supplementary-observation',addonReloaded:false,time:process.hrtime.bigint().toString()});
console.log(JSON.stringify({runtime:{version:process.version,execPath:process.execPath,arch:process.arch},
  actor:'isolated-Node-diagnostic-NOT-Owner',events,beforeSmaps:before,afterSmaps:readFileSync('/proc/self/smaps','utf8'),
  loadedObjects:process.report.getReport().sharedObjects,
  sourceModules:[import.meta.url],runtimeClosureComplete:false,causalSyscallEvidence:false,
  privateCowClosure:false,applicationAdmission:'CLOSED'}));
