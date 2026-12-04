/* Static first-effect wiring checks. No Guardian, provider or filesystem
 * operation is performed; compiled predicate coverage is a separate fixture. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../../artifacts/rahal/lib/rawEvidence/persistence/',import.meta.url);
test('actual local create validates category and bounded native leaf before reserve or journal effects',()=>{
  const source=readFileSync(new URL('localStorageA40.node.h',root),'utf8');
  const begin=source.indexOf('static inline int r420_local_create_kind(');
  const body=source.slice(begin,source.indexOf('static inline int r40_local_create(',begin));
  assert.ok(begin>=0);
  const reserve=body.indexOf('r39_reserve('),journal=body.indexOf('l->durable(l,o,R402_INTENT)');
  for(const guard of ['!l||!l->initialized','plan->category!=category',
    'strnlen(plan->leaf,sizeof(l->objects[0].name))','leafBytes==sizeof(l->objects[0].name)',
    'strcmp(plan->sourceHash,r403_site_hash(site))']){
    const at=body.indexOf(guard);
    assert.ok(at>=0&&at<reserve&&at<journal,guard);
  }
  assert.ok(!body.includes('strlen(plan->leaf)'));
  assert.ok(reserve<journal&&journal<body.indexOf('openat('));
});
test('dynamic name generation cannot bypass the canonical named-producer validator',()=>{
  const source=readFileSync(new URL('storageSitesA403.node.h',root),'utf8');
  const body=source.slice(source.indexOf('static inline int r408_dynamic_leaf('));
  assert.ok(body.indexOf('r408_dynamic_site(s->category,s->token,s->scope,R403_CREATE)!=s')<
    body.indexOf('snprintf('));
  assert.ok(source.includes('!strcmp(s->function,"<module>")'));
});
test('metadata plan rejects placeholder producers and non-binary modes before any pending intent',()=>{
  const source=readFileSync(new URL('metadataLifecycleWave2.node.h',root),'utf8');
  const start=source.indexOf('static int r422_plan(');
  const body=source.slice(start,source.indexOf('static void r422_cancel_unissued(',start));
  const effect=body.indexOf('p->pending=next;'),verification=body.indexOf('r422_metadata_verify(');
  for(const guard of ['anonymous!=0&&anonymous!=1','!strcmp(site->function,"<module>")']){
    const at=body.indexOf(guard);
    assert.ok(at>=0&&at<verification&&at<effect,guard);
  }
  // SOURCE control metadata legitimately includes an anonymous sealed
  // baseline as well as named marker/refusal objects. Preserve that caller.
  const marker=readFileSync(new URL('markerLifecycleWave3.node.h',root),'utf8');
  assert.ok(marker.includes('r422_plan(l,R39_RECOVERY,l->sequence+1,sizeof(A27Marker),anonymous)'));
});
