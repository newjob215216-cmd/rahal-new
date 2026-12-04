'use strict';
const assert=require('node:assert/strict');
const branches={'22':['NO_ROW_STOPPING'],'23':['NO_ROW_DUPLICATE'],'24':['SAVED_DELETE'],'25':['SAVED_DUPLICATE'],'26':['SAVED_RESTORE'],'27':['START','PAUSE','RESUME','STOP'],'28':['DISCARD','DISCARD_DUPLICATE','FINALIZE_BOUNDARY','UNDO','RESTORE']};
function classify(i){
 const cmd=typeof i.body?.command==='string'?i.body.command.toUpperCase():null;
 if(cmd==='FINALIZE')return 'FINALIZE_BOUNDARY';
 if(cmd==='RESTORE_SAVED')return 'SAVED_RESTORE';
 if(cmd==='DELETE_SAVED'){
  if(i.ride)return i.ride.deletedAt||i.ride.purgeAt?'SAVED_DUPLICATE':'SAVED_DELETE';
  return i.session?.state==='STOPPING'?'NO_ROW_STOPPING':'NO_ROW_DUPLICATE';
 }
 if(cmd==='DISCARD'&&i.session?.state==='DISCARDED')return 'DISCARD_DUPLICATE';
 return cmd;
}
function bind(id,i,a,negative=false){
 assert(branches[id],'UNKNOWN_INVENTORY_ID');
 // Negative cases may intentionally corrupt the branch's source discriminator
 // OR its expected label, but never substitute a valid unrelated branch.
 assert(branches[id].includes(classify(i))||(negative&&branches[id].includes(a?.branch)),'WRONG_INVENTORY_BRANCH');
 if(!negative)assert(branches[id].includes(a?.branch),'WRONG_EXPECTED_BRANCH');
}
module.exports={bind,branches};
