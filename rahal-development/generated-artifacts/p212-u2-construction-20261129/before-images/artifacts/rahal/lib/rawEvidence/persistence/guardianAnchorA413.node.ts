/** One registration-only anchor per process. It never receives RAHAL data.
 * Native authentication/registration must succeed inside the initializer.
 * Selecting a file URI later does not constitute proof of that authority. */
// The frozen Node 26.13.0 exports DatabaseSync as the retained alias. Use
// that runtime export rather than making the older installed types lie.
import {DatabaseSync as Database} from 'node:sqlite';
import {pinImage415,verifyPin415} from './pinnedImageA415.node.ts';

type AnchorState='unused'|'loading'|'closed'|'quarantined';
/** Frozen Node's extension entry-point overload is newer than the retained
 * Node 25 declarations. This is deliberately local to the registration
 * anchor, not a global augmentation or a second engine/opening capability. */
interface RegistrationAnchor413 extends Database{
  loadExtension(path:string,entryPoint?:string):void;
}
let state:AnchorState='unused';
let installed:Readonly<{path:string;digest:string}>|undefined;
let retained:RegistrationAnchor413|undefined;
export function registerGuardianAnchor413(path:string,digest:string):void{
  if(state==='closed'&&installed?.path===path&&installed.digest===digest){
    // A cached registration is not continued image/backing evidence. Recheck
    // the retained inherited pin without creating a second SQLite anchor.
    try{verifyPin415(pinImage415('/proc/self/fd/22',digest));}
    catch(error){state='quarantined';throw error;}
    return;
  }
  if(state!=='unused')throw new Error('A413_SINGLE_REGISTRATION_ANCHOR_OR_QUARANTINE');
  const image=pinImage415('/proc/self/fd/22',digest);
  state='loading';
  let failed=false,failure:unknown;
  const record=(error:unknown)=>{
    failure=failed?new AggregateError([failure,error],'A413_ANCHOR_CLEANUP_FAILED'):error;
    failed=true;
  };
  try{
    retained=new Database(':memory:',{
      allowExtension:true,defensive:true,enableDoubleQuotedStringLiterals:false,
    });
    // The exact existing entry receives node:sqlite's own API table. It must
    // return permanent-load status only after real native host registration.
    retained.loadExtension(image.loaderPath,'sqlite3_catalogreader28_init');
    verifyPin415(image);
    retained.enableLoadExtension(false);
  }catch(error){record(error);}
  // Even failed initialization must attempt disable and close. Never create
  // a second anchor after uncertainty, and never substitute a file database.
  if(retained){
    try{retained.enableLoadExtension(false);}catch(error){record(error);}
    try{retained.close();retained=undefined;}catch(error){record(error);}
  }
  if(failed||retained){
    state='quarantined';
    if(failed)throw failure;
    throw new Error('A413_ANCHOR_CLOSE_UNCERTAIN');
  }
  // A permanent extension image is still a charged process-lifetime DSO.
  // This state does not grant application admission or release capacity.
  installed=Object.freeze({path,digest});state='closed';
}
