'use strict';
const branches={
 '22':['stopping','audit-conflict','audit-foreign-conflict','prior-tombstone','prior-live','session-source','no-live-ride'],
 '23':['duplicate','saved-session','discarded-session','prior-required','prior-owner','prior-identity','no-deadline-reset'],
 '24':['delete','backdated','untrusted-time','future-time','event-conflict','prior-Y','metadata','before-end','microsecond-end'],
 '25':['duplicate','preserve-deadline','exact-purge','missing-half','expired','no-Y','no-domain'],
 '26':['restore','event-absent','event-foreign','local-lower-bound','local-upper-bound','server-grace-bound','server-grace-expired','prior-Y','full-payload','no-mileage'],
 '27':['start','pause','resume','stop','metadata','metadata-null','metadata-limit','startedAt','microseconds','distance','duration','invalid-transition','start-existing','start-tombstone','owner','boundary-values'],
 '28':['discard','finalize','undo','restore','discard-duplicate','future-discard','undo-expired','restore-expired','finalize-deadline','audit-conflict','no-finalizer-receipt'],
};
const attacks=['callback','operation','owner','epoch','motorcycle','branch','physical','child','Y','publication','receipt','generated','missing','duplicate','substitution','identity'];
function required(){
 return Object.fromEntries(Object.entries(branches).map(([id,rows])=>[id,[...rows.map(r=>'branch/'+r),'fields','independence',...attacks.map(x=>'attack/'+x),'full-input-and-capture-matrix',...require('./coverage-spec.cjs').names(id).map(x=>'complete/'+x)].map(name=>({id,requirement:name,testReference:id+'/'+name,assertionReference:id+'/'+name+'/assert',boundary:'contracts45/manifest.cjs'}))]));
}
function effects(){return {'22':['session','audit-condition','Y-condition','receipt'],'23':['no-domain','no-Y','acknowledgement'],'24':['ride','event-condition','Y','publication','receipt'],'25':['no-domain','no-Y','original-deadline','receipt'],'26':['restored-ride','event-removal','full-Y','receipt'],'27':['session','no-official-ride','no-Y','receipt'],'28':['recovery-overlay','conditional-audit','session','receipt-only-for-command']};}
module.exports={required,effects};
