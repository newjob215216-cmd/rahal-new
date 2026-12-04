/* Actual adapter restart machine; fixture-only authenticated journal and
 * provider verifier, never installed in the production Guardian. No files,
 * network, actors or provider capacity. The journal view is NOT a disk format. */
#define main retained_provider_fixture_main
#include "provider-lifecycle-contract.test.c"
#undef main
static R429ProviderRecovery saved;
static unsigned loads,authentications;
static int loadOK=1,authOK=1,nested;
static R40Provider nestedProvider;
static int journal_load(R429ProviderRecovery *out){
 loads++;
 if(nested)assert(!r429_provider_recover(&nestedProvider,20));
 *out=saved;return loadOK;
}
static int journal_auth(const R429ProviderRecovery *r,const R427ProviderConfiguration *c){
 authentications++;
 assert(r==&provider_recovery429&&!strcmp(c->workspace,"FIXTURE_ONLY"));
 return authOK;
}
static R40Provider restart(void){
 R40Provider p=configured();
 p.journal=(R429ProviderJournal){journal_load,journal_auth};
 return p;
}
static void intent(unsigned phase){
 saved=(R429ProviderRecovery){.intent=request(),.phase=phase,.known=0x3ff,.sequence=17};
 loadOK=authOK=persist=signatureValid=transport=1;reenter=nested=0;
 submits=lookups=checkpoints=loads=authentications=0;active=NULL;
}
static void grant(void){
 saved.reservation=body(&saved.intent);
 saved.reservationCanonical[0]=7;saved.reservationBytes=1;
 saved.reservationSignature[0]=9;saved.reservationSignatureBytes=1;
 memcpy(saved.outcomeHash,hashB,65);
}
static void release_intent(unsigned phase){
 intent(R427_CONFIRMED);grant();
 saved.phase=phase;saved.intent.kind=R427_RELEASE;
 memcpy(saved.intent.idempotency,hashC,65);
 memcpy(saved.intent.reservationHash,hashB,65);
 memcpy(saved.priorReservationHash,hashB,65);
 memset(saved.outcomeHash,0,65);
 if(phase==R427_DONE){
  saved.release=body(&saved.intent);saved.release.issued=101;saved.release.expires=200;
  saved.releaseCanonical[0]=7;saved.releaseBytes=1;
  saved.releaseSignature[0]=9;saved.releaseSignatureBytes=1;
  memcpy(saved.outcomeHash,hashC,65);
 }
}
int main(void){
 CHECK(!retained_provider_fixture_main()); /* changed actual dependency */
 checks=0;
 R40Provider p;
 intent(R427_PENDING);p=restart();
 CHECK(r429_provider_recover(&p,20)&&p.phase==R427_UNCERTAIN);
 CHECK(!submits&&loads==1&&authentications==1&&p.recoveryOnly&&p.recoverySequence==17);
 CHECK(!r40_provider_reserved(&p,20)&&!r427_request_begin(&p,&saved.intent,0x3ff));
 CHECK(!r429_provider_recover(&p,20)&&loads==1);
 submitted=saved.intent;
 CHECK(r427_request_reconcile(&p,&saved.intent)&&lookups==1&&!submits);
 R427ProviderRequest altered=saved.intent;altered.object++;
 CHECK(!r427_request_retry(&p,&altered)&&!submits);
 CHECK(r427_request_retry(&p,&saved.intent)&&submits==1);
 CHECK(r427_request_same(&submitted,&saved.intent)); /* EXACT same key and dimensions */
 intent(R427_UNCERTAIN);p=restart();
 CHECK(r429_provider_recover(&p,20)&&!submits);
 intent(R427_CONFIRMED);grant();p=restart();
 CHECK(r429_provider_recover(&p,20)&&p.phase==R427_CONFIRMED);
 CHECK(p.state==R40_PROVIDER_RESERVED&&!r40_provider_reserved(&p,20)); /* old actor */
 CHECK(r429_authenticated_reservation(&p,20)&&!submits);
 CHECK(r427_release_begin(&p,hashC,200)); /* expired grant cleanup */
 intent(R427_CONFIRMED);grant();p=restart();
 CHECK(r429_provider_recover(&p,200)&&!r40_provider_reserved(&p,20));
 CHECK(r427_release_begin(&p,hashC,200)&&!submits);
 for(unsigned phase=R427_RELEASE_PENDING;phase<=R427_RELEASE_UNCERTAIN;phase++){
  release_intent(phase);p=restart();
  CHECK(r429_provider_recover(&p,200)&&p.phase==R427_RELEASE_UNCERTAIN);
  CHECK(checkpoints==1&&!p.recoveryReplaying); /* never overwrite pending release mid-replay */
  CHECK(!submits&&r427_request_same(&p.intent,&saved.intent));
  submitted=saved.intent;
  CHECK(r427_request_reconcile(&p,&saved.intent)&&!submits);
 }
 release_intent(R427_DONE);p=restart();
 CHECK(r429_provider_recover(&p,300)&&p.phase==R427_DONE&&r424_provider_released(&p));
 CHECK(checkpoints==1&&!p.recoveryReplaying);
 CHECK(!submits&&!lookups&&!r40_provider_reserved(&p,20));
 intent(R427_QUARANTINED);p=restart();
 CHECK(r429_provider_recover(&p,20)&&p.recoveryOnly&&!submits);
 intent(R427_PENDING);loadOK=0;p=restart();
 CHECK(!r429_provider_recover(&p,20)&&p.phase==R427_QUARANTINED&&!checkpoints&&!submits);
 intent(R427_PENDING);authOK=0;p=restart();
 CHECK(!r429_provider_recover(&p,20)&&!checkpoints&&!submits);
 for(unsigned dimension=0;dimension<10;dimension++){
  intent(R427_CONFIRMED);grant();saved.intent.categories[dimension].inodes++;p=restart();
  CHECK(!r429_provider_recover(&p,20)&&p.phase==R427_QUARANTINED&&!submits);
 }
 intent(R427_PENDING);saved.known=0x1ff;p=restart();
 CHECK(!r429_provider_recover(&p,20)&&!authentications&&!submits);
 intent(R427_PENDING);saved.sequence=0;p=restart();
 CHECK(!r429_provider_recover(&p,20)&&!submits);
 intent(R427_PENDING);saved.intent.reservationHash[64]=1;p=restart();
 CHECK(!r429_provider_recover(&p,20)&&!submits); /* full canonical empty field */
 intent(R427_CONFIRMED);grant();saved.reservationSignature[0]=0;p=restart();
 CHECK(!r429_provider_recover(&p,20)&&!checkpoints&&!submits);
 intent(R427_CONFIRMED);grant();memcpy(saved.outcomeHash,hashC,65);p=restart();
 CHECK(!r429_provider_recover(&p,20)&&!checkpoints&&!submits);
 intent(R427_CONFIRMED);grant();saved.reservationBytes=65537;p=restart();
 CHECK(!r429_provider_recover(&p,20)&&!checkpoints&&!submits);
 release_intent(R427_RELEASE_PENDING);saved.intent.reservationHash[0]='f';p=restart();
 CHECK(!r429_provider_recover(&p,200)&&!checkpoints&&!submits);
 release_intent(R427_DONE);saved.releaseSignature[0]=0;p=restart();
 CHECK(!r429_provider_recover(&p,300)&&p.phase==R427_QUARANTINED&&!submits);
 intent(R427_PENDING);saved.phase=R427_DONE;p=restart();
 CHECK(!r429_provider_recover(&p,20)&&!checkpoints&&!submits);
 intent(R427_PENDING);persist=0;p=restart();
 CHECK(!r429_provider_recover(&p,20)&&p.phase==R427_QUARANTINED&&!submits);
 intent(R427_PENDING);p=restart();nestedProvider=restart();nested=1;
 CHECK(r429_provider_recover(&p,20)&&loads==1&&!nestedProvider.recoveryAttempted);
 intent(R427_PENDING);p=restart();p.journal.authenticate=NULL;
 CHECK(!r429_provider_recover(&p,20)&&!loads&&!submits);
 p=(R40Provider){0};
 CHECK(!r429_provider_recover(&p,20)&&!loads&&!submits);
 printf("{\"checks\":%u,\"failed\":0,\"scope\":\"LOCAL_AUTHENTICATED_JOURNAL_DECODER_CONTRACT\","
  "\"liveProviderCalls\":0,\"productionJournalBackendInstalled\":false}\n",checks);
 return 0;
}
