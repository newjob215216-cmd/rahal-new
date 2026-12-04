from pathlib import Path
import json,re,hashlib,collections,subprocess,runpy
ROOT=Path.cwd();OUT=Path(__file__).resolve().parent;ATTEMPT=OUT/'attempt1'
RESULTS=OUT/'analysis-attempt2';RESULTS.mkdir(exist_ok=False)
def save(name,value):
 with(RESULTS/name).open('x')as f:json.dump(value,f,indent=2);f.write('\n')
sha=lambda b:hashlib.sha256(b).hexdigest()
stdout=(ATTEMPT/'full-r5-fixture.stdout').read_text()
names=re.findall(r'^ok \d+ - (.+)$',stdout,re.M)
counts={k:int(re.search(r'^# '+k+r' (\d+)$',stdout,re.M)[1])for k in ['tests','pass','fail','cancelled','skipped','todo']}
assert len(names)==counts['tests']==counts['pass']==30
assert all(counts[k]==0 for k in ['fail','cancelled','skipped','todo'])
save('TEST_RESULTS.json',{'names':names,'counts':counts,'wholeFile':True,'testNamePatternUsed':False,
 'firstExecutionPassed':True,'sourceRepairs':0,'rawReceipt':'attempt1/full-r5-fixture.json'})
witness=collections.defaultdict(list)
for line in stdout.splitlines():
 m=re.match(r'^# (R5_[A-Z_]+) (.+)$',line)
 # The TAP reporter escapes each backslash in console comment data. Undo
 # exactly that protocol layer, not JSON's own escaping of nested event IDs.
 if m:witness[m[1]].append(json.loads(m[2].replace('\\\\','\\')))
save('MAINTAINED_TEST_WITNESSES.json',dict(witness))
events=[];definitions={};summary=collections.Counter()
for file in sorted((ATTEMPT/'audit').glob('*.jsonl')):
 for text in file.open():
  e=json.loads(text);events.append(e);summary[e['kind']]+=1
  if e['kind']=='SQL_DEFINITION':definitions[(e['pid'],e['sqlId'])]=e['sql']
events.sort(key=lambda e:(e['pid'],e['sequence']))
sql=lambda e:definitions[(e['pid'],e['sqlId'])]
opens={e['connection']:e for e in events if e['kind']=='OPEN'}
closed={e['connection']:e for e in events if e['kind']=='CLOSE_OK'}
prepared={e['statement']for e in events if e['kind']=='PREPARE_OK'}
finalized=[e['statement']for e in events if e['kind']=='STATEMENT_CLOSE_OK']
assert set(opens)==set(closed) and len(opens)==74
assert prepared==set(finalized)and len(finalized)==len(set(finalized))==3097
errors=[e for e in events if e['kind'].endswith('_ERROR')]
assert len(errors)==len(witness['R5_FK_FAILURE'])==7
assert all(e['error']['errcode']==787 and e['error']['message']=='FOREIGN KEY constraint failed'for e in errors)
save('SQL_ERROR_MATRIX.json',{'expectedByMaintainedTests':witness['R5_FK_FAILURE'],
 'observed':[dict(e,sql=sql(e))for e in errors],'unexpectedErrors':[],
 'meaning':'These exact errors are required negative outcomes, not test failures.'})
tx=[]
for e in events:
 if e['kind']in ['EXEC_OK','EXEC_ERROR']and re.fullmatch(r'\s*(?:BEGIN IMMEDIATE|COMMIT|ROLLBACK)\s*;?\s*',sql(e),re.I):
  tx.append({**e,'sql':sql(e)})
txcounts=collections.Counter((' '.join(e['sql'].strip().upper().rstrip(';').split()),e['kind'])for e in tx)
assert txcounts[('BEGIN IMMEDIATE','EXEC_OK')]==29
assert txcounts[('COMMIT','EXEC_OK')]==22 and txcounts[('COMMIT','EXEC_ERROR')]==6
assert txcounts[('ROLLBACK','EXEC_OK')]==7
active={}
for e in tx:
 c=e['connection'];op=e['sql'].strip().upper().rstrip(';')
 if op=='BEGIN IMMEDIATE':assert not active.get(c,False);active[c]=True
 elif op=='COMMIT'and e['kind']=='EXEC_ERROR':assert active[c]
 else:assert active[c];active[c]=False
assert not any(active.values())
assert len(witness['R5_EDGE_ROLLBACK'])==5 and len(witness['R5_EDGE_COMMIT'])==10
assert len(witness['R5_FK_ROLLBACK_RETRY'])==1
save('TRANSACTION_MATRIX.json',{'observedCounts':{op+' / '+kind:n for(op,kind),n in txcounts.items()},
 'trace':tx,'deferredFailedCommitsLeavePrivateTransaction':True,
 'proof':'Failed COMMIT trace plus maintained pending FK and independent observer assertions before ROLLBACK',
 'retryWitnesses':witness['R5_FK_ROLLBACK_RETRY'],
 'fiveEdgeRollbacks':witness['R5_EDGE_ROLLBACK'],'fiveEdgeCommits':witness['R5_EDGE_COMMIT'],
 'allExplicitTransactionSequencesTerminated':True,'operationalAdmissionClaimed':False})
observer={c:e for c,e in opens.items()if e['options']and e['options'][0].get('readOnly')is True}
assert len(observer)==13
snapshots=[];pending={}
for e in events:
 if e.get('connection')not in observer:continue
 key=(e.get('connection'),e.get('statement'))
 if e['kind']=='ITERATE_ATTEMPT':pending[key]={'connection':e['connection'],'path':e['path'],
  'statement':e['statement'],'sql':sql(e),'beginSequence':e['sequence'],'rows':[]}
 if e['kind']=='ROW':pending[key]['rows'].append(e['row'])
 if e['kind']=='ITERATE_OK':
  record=pending.pop(key);record['endSequence']=e['sequence'];snapshots.append(record)
assert not pending
save('OBSERVER_SNAPSHOTS.json',{'readOnlyObserverConnections':list(observer),
 'querySnapshots':snapshots,'meaning':'Actual rows yielded by independent read-only Scratch connections; synthetic fixture content only.'})
root=Path(json.loads((ATTEMPT/'private-root.json').read_text())['path'])
assert all(Path(e['path']).is_relative_to(root)for e in opens.values())
targets=[json.loads(s)for s in(ATTEMPT/'sqlite-targets.jsonl').read_text().splitlines()]
assert all(e['insideRoot']is True and Path(e['path']).is_relative_to(root)for e in targets)
save('ISOLATION_AND_HANDLES.json',{'allOpensInsidePrivateRoot':True,'opened':len(opens),'closed':len(closed),
 'suiteConnections':sum(not e['path'].endswith('/runtime-identity.sqlite')for e in opens.values()),
 'preflightIdentityConnections':1,'readOnlyObserverConnections':len(observer),'explicitStatementsPrepared':len(prepared),
 'explicitStatementsClosed':len(finalized),'authorizationRecords':len(targets),'uniquePaths':len({e['path']for e in opens.values()}),
 'isolationHelperSHA256':sha(Path('scripts/p212/sqlite-isolation.mjs').read_bytes()),
 'attachVacuumGuardUnmodified':True,'sourceStatement':'Unchanged helper delegates all opens and refuses ATTACH/VACUUM in exec/prepare',
 'networkOrProductionPaths':[],'GuardianOwnerOrProductionSessions':0,'A22Bypasses':0})
metadata=[]
for original in[e for e in opens.values()if e['path'].endswith('/original.sqlite')]:
 source=original['path'];directory=Path(source).parent;scratch=str(directory/'scratch.sqlite')
 def find(files,path):return next(row for row in files if row['path']==path)
 before=find(closed[original['connection']]['files'],source)
 scratch_opens=[e for e in opens.values()if e['path']==scratch]
 first=min(scratch_opens,key=lambda e:e['sequence'])
 last=max([e for e in closed.values()if e['path']==scratch],key=lambda e:e['sequence'])
 after=find(last['files'],source);assert before==after
 metadata.append({'fixtureDirectory':str(directory),'originalAfterWriterClose':before,'originalAfterAllScratchCloses':after,
  'originalBytesAndMetadataPreserved':True,'scratchBeforeUse':find(first['files'],scratch),
  'scratchAfterAllConnectionsClose':find(last['files'],scratch),'fixtureDirectoryRemoved':not directory.exists()})
assert len(metadata)==30 and all(e['fixtureDirectoryRemoved']for e in metadata)
save('SOURCE_SCRATCH_METADATA.json',metadata)
save('OBSERVATION_SUMMARY.json',{'auditEventCounts':dict(summary),'sourceAndScratchFixtures':len(metadata),
 'sourcePreservationAllThirty':True,'readOnlyObserverQuerySnapshots':len(snapshots),
 'unexpectedSQLFailures':0,'noGateAcceptanceInferred':True})
M=runpy.run_path('scripts/rahal_source_manifest.py');git=lambda *a:subprocess.check_output(M['GIT']+list(a))
entry=json.loads((OUT/'before-identity.json').read_text());end=json.loads((OUT/'after-identity.json').read_text())
assert entry['head_commit']==end['head_commit']and entry['head_tree']==end['head_tree']and entry['index_sha256']==end['index_sha256']
assert json.loads((OUT/'before-source-manifest.json').read_text())==json.loads((OUT/'after-source-manifest.json').read_text())
for suffix in ['refs.txt','index-entries.bin','index-flags.txt','staged.diff','working.diff','untracked.bin']:
 assert(OUT/('before-'+suffix)).read_bytes()==(OUT/('after-'+suffix)).read_bytes()
assert git('status','--porcelain')==b''
save('PRESERVATION.json',{'HEAD':end['head_commit'],'parent':end['parent'],'tree':end['head_tree'],
 'indexSHA256':end['index_sha256'],'all4784SourceEntriesUnchanged':True,'refsIndexStagedAndWorkingUnchanged':True,
 'workingTreeClean':True,'originalElevenPathsPreserved':True,'sourceChangesThisRun':0,'GitWritesAttempted':False,
 'productionHealthTask8APIWorkflowRuntimeConfigChanges':False,'R3':'OPEN','R4':'OPEN','R5':'OPEN','U2':'OPEN',
 'U3':'NOT_ACTIVATED','U4':'NOT_ACTIVATED','applicationAdmission':'CLOSED','nativeMaterialization':'REFUSED',
 'capacityStatus':'NOT_RESERVED','accountingComplete':False})
prior=Path('generated-artifacts/p212-u2-main-continuation-20261128')
publication=json.loads((prior/'CHANGED_FILES.json').read_text())
for row in publication:
 assert sha(Path(row['path']).read_bytes())==row['afterSHA256']
 row['currentlyCommitted']=True
save('GIT_PANE_PUBLICATION_LIST.json',{'targetBranch':'chore/dev-workspace-auth-hardening','candidateCommit':end['head_commit'],
 'parentCommit':end['parent'],'paths':publication,'count':11,'alreadyCommitted':True,
 'instruction':'Do not stage or recreate this commit. Review existing committed candidate in Git Pane; no push authorized/performed by this run.',
 'currentStagedChanges':[],'pushPerformed':False,'GitHubMainPermitted':False})
(RESULTS/'GIT_PANE_PUBLICATION_LIST.txt').write_text(
 'Target: chore/dev-workspace-auth-hardening\nCandidate: '+end['head_commit']+
 '\nAll 11 paths are ALREADY COMMITTED in this descendant. Do not stage/recreate the commit.\n\n'+
 '\n'.join(f'{i+1}. {row["path"]}'for i,row in enumerate(publication))+
 '\n\nNo push was performed. Review complete outgoing history before any later Development publication. Never push GitHub Main.\n')
(RESULTS/'existing-eleven-file-candidate.diff').write_bytes(git('diff','--binary','--no-ext-diff',end['parent'],end['head_commit']))
(RESULTS/'source-changes-this-run.diff').write_bytes(git('diff','--binary','--no-ext-diff'))
print(json.dumps({'tests':counts,'connections':len(opens),'statements':len(prepared),'metadataFixtures':len(metadata),
 'observerSnapshots':len(snapshots),'transactions':{op+' / '+kind:n for(op,kind),n in txcounts.items()},
 'sourceChanges':0,'publicationCandidateAlreadyCommitted':end['head_commit']},indent=2))
