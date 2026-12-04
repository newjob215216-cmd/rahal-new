// Recorded invocation of the retained public Phase 4N.9 interface.
// No fault implementation, fixture patch, retry, timeout or campaign progression.
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const cp = require('node:child_process');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');
const root = process.cwd();
const req = createRequire(path.join(root, 'artifacts/api-server/package.json'));
const pg = req('pg');
const bin = '/nix/store/bgwr5i8jf8jpg75rr53rz3fqv5k8yrwp-postgresql-16.10/bin';
const sha = p => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const save = (p, value) => fs.writeFileSync(p, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
const baseline = JSON.parse(fs.readFileSync(path.join(__dirname, 'protected-entry-manifest.json'), 'utf8'));

async function child(spec) {
  const { prepareTransport } = require(path.join(root, '.qualification/phase4n9/fixture.cjs'));
  const admin = new pg.Client({ host: '127.0.0.1', port: spec.port,
    user: 'qualification', database: 'phase4n_qualification' });
  let fixture, transport, binding;
  process.on('uncaughtExceptionMonitor', error => {
    save(path.join(spec.evidence, 'uncaught.json'), { error: error.stack,
      capture: fixture?.capture(), transport: transport?.log.entries });
  });
  await admin.connect();
  transport = await prepareTransport(admin, { port: spec.port,
    database: 'phase4n_qualification', dataDirectory: spec.dir + '/data' });
  await transport.observer.prepareMarkerTable();
  // Child-local synthetic connectivity only; no workspace env or secrets read.
  process.env.DATABASE_URL = `postgresql://qualification@127.0.0.1:${transport.relay.port}/phase4n_qualification`;
  binding = await import(pathToFileURL(spec.bundle).href);
  fixture = transport.attach(binding);
  let result, error, status;
  try {
    result = await fixture.ack({ marker: spec.caseId, action: spec.action });
    status = 'CANDIDATE_PASS_REQUIRES_INDEPENDENT_ADJUDICATION';
  } catch (e) {
    error = { name: e.name, message: e.message, stack: e.stack, snapshot: e.snapshot, result: e.result };
    status = e.message.startsWith('BLOCKED:') ? 'BLOCKED' : 'UNADJUDICATED_STOP';
  }
  const capture = fixture.capture();
  const pid = capture.events.find(e => e.event === 'acquire')?.pid;
  const independent = pid ? await transport.observer.snapshot(pid) : null;
  save(path.join(spec.evidence, 'case.json'), {
    caseId: spec.caseId, status, result, error, capture, independent,
    databaseIdentity: transport.observer.identity,
    executorTerminal: capture.events.find(e => e.event === 'executor-terminal') || null,
    beforeTeardown: true,
  });
  process.send({ captured: true, pid, status });
  // Teardown must follow the parent's separate backend observation and disk capture.
  process.once('message', message => {
    assert.equal(message, 'evidence-captured-teardown');
    save(path.join(spec.evidence, 'child-teardown.json'), {
      caseId: spec.caseId, status, action: 'exit private fixture process after evidence',
      notTransactionDispositionProof: true, capture: fixture.capture(),
    });
    process.exit(status === 'CANDIDATE_PASS_REQUIRES_INDEPENDENT_ADJUDICATION' ? 0 : 2);
  });
}

async function parent() {
  const action = process.argv[2];
  assert(['release', 'drop-and-disconnect'].includes(action), 'explicit single ACK action required');
  const caseId = action === 'release' ? 'N16-ACK-HOLD-RELEASE' : 'N16-ACK-DROP';
  if (action === 'drop-and-disconnect') {
    const prior = JSON.parse(fs.readFileSync(path.join(__dirname, 'N16-ACK-HOLD-RELEASE/adjudication.json')));
    assert.equal(prior.hold, 'PASS'); assert.equal(prior.release, 'PASS');
  }
  const evidence = path.join(__dirname, caseId);
  fs.mkdirSync(evidence); // refuse overwrite/rerun of the immutable case
  for (const [p, h] of Object.entries(baseline.hashes)) assert.equal(sha(p), h, p);
  const dir = fs.mkdtempSync('/tmp/phase4n16-ACK-');
  const socket = fs.mkdtempSync('/tmp/n16-');
  const env = { PATH: `${bin}:/usr/bin:/bin`, HOME: dir, LANG: 'C', NODE_ENV: 'test' };
  const tools = [];
  const native = (name, args) => {
    const r = cp.spawnSync(`${bin}/${name}`, args, { env, encoding: 'utf8' });
    const record = { name, args, status: r.status, signal: r.signal, stdout: r.stdout, stderr: r.stderr };
    tools.push(record); save(path.join(evidence, `native-tool-${tools.length}.json`), record);
    assert.equal(r.status, 0, `${name} failed; do not retry`);
  };
  let started = false, admin, worker, identity, port, childExit, parentFailure;
  try {
    const reservation = net.createServer();
    await new Promise((resolve, reject) => {
      reservation.once('error', reject); reservation.listen(0, '127.0.0.1', resolve);
    });
    port = reservation.address().port;
    await new Promise(resolve => reservation.close(resolve));
    assert(Buffer.byteLength(`${socket}/.s.PGSQL.${port}`) <= 107);
    native('initdb', ['-D', `${dir}/data`, '-U', 'qualification', '-A', 'trust', '--no-locale', '--encoding=UTF8']);
    native('pg_ctl', ['-D', `${dir}/data`, '-l', `${dir}/postgres.log`, '-w', 'start',
      '-o', `-h 127.0.0.1 -p ${port} -k ${socket} -c log_statement=all -c log_line_prefix=%m[%p]`]);
    started = true;
    admin = new pg.Client({ host: '127.0.0.1', port, user: 'qualification', database: 'postgres' });
    await admin.connect(); await admin.query('CREATE DATABASE phase4n_qualification'); await admin.end();
    admin = new pg.Client({ host: '127.0.0.1', port, user: 'qualification', database: 'phase4n_qualification' });
    await admin.connect();
    identity = (await admin.query(`SELECT current_database() AS database,current_user AS role,
      version() AS version,inet_server_addr()::text AS address,inet_server_port() AS port,
      pg_backend_pid() AS observer_pid,current_setting('data_directory') AS directory,
      current_setting('transaction_isolation') AS isolation`)).rows[0];
    const bundle = dir + '/binding.mjs';
    const built = require(path.join(root, '.qualification/phase4n9/build.cjs')).buildBinding();
    fs.writeFileSync(bundle, built.outputFiles[0].contents, { flag: 'wx' });
    const fixtureHashes = Object.fromEntries(fs.readdirSync('.qualification/phase4n9')
      .sort().map(name => [name, sha('.qualification/phase4n9/' + name)]));
    save(path.join(evidence, 'manifest.json'), {
      caseId, action, head: baseline.head, fixtureHashes,
      productionBindingHash: sha('.qualification/phase4n9/bind-production.ts'),
      executorHash: sha('lib/db/src/transactionDisposition.ts'),
      bootstrapHash: sha('lib/db/src/index.ts'), compiledBindingHash: sha(bundle),
      invocationHash: sha(__filename), identity, dir, socket, port,
      startedAt: new Date().toISOString(), node: process.version,
      versions: {
        pg: JSON.parse(fs.readFileSync(path.join(root, 'node_modules/.pnpm/pg@8.22.0/node_modules/pg/package.json'))).version,
        pool: JSON.parse(fs.readFileSync(path.join(root, 'node_modules/.pnpm/pg-pool@3.14.0_pg@8.22.0/node_modules/pg-pool/package.json'))).version,
        drizzle: JSON.parse(fs.readFileSync(path.join(root, 'node_modules/.pnpm/drizzle-orm@0.45.2_@types+pg@8.20.0_pg@8.22.0/node_modules/drizzle-orm/package.json'))).version,
      },
    });
    worker = cp.spawn(process.execPath, [__filename, '--child', JSON.stringify({ dir, port, bundle, evidence, caseId, action })],
      { env, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    const stdout = fs.createWriteStream(path.join(evidence, 'child.stdout'), { flags: 'wx' });
    const stderr = fs.createWriteStream(path.join(evidence, 'child.stderr'), { flags: 'wx' });
    worker.stdout.pipe(stdout); worker.stderr.pipe(stderr);
    const exit = new Promise((resolve, reject) => {
      worker.once('error', reject); worker.once('exit', (code, signal) => resolve({ code, signal }));
    });
    await Promise.race([
      new Promise((resolve, reject) => worker.once('message', async message => {
        try {
          assert.equal(message.captured, true);
          const sessions = (await admin.query(`SELECT pid,state,xact_start,backend_xid,
            wait_event_type,wait_event,query FROM pg_stat_activity
            WHERE datname=current_database() AND pid<>pg_backend_pid() ORDER BY pid`)).rows;
          const locks = message.pid ? (await admin.query(
            'SELECT pid,locktype,mode,granted FROM pg_locks WHERE pid=$1 ORDER BY locktype,mode', [message.pid])).rows : [];
          const markerRows = (await admin.query('SELECT marker FROM qualification_markers WHERE marker=$1', [caseId])).rows;
          save(path.join(evidence, 'parent-observer-before-teardown.json'), { message, identity, sessions, locks, markerRows });
          worker.send('evidence-captured-teardown'); resolve();
        } catch (e) { reject(e); }
      })),
      exit.then(value => { throw Error(`Child exited before capture: ${JSON.stringify(value)}`); }),
    ]);
    childExit = await exit;
    await Promise.all([new Promise(r => stdout.closed ? r() : stdout.once('close', r)),
      new Promise(r => stderr.closed ? r() : stderr.once('close', r))]);
    save(path.join(evidence, 'child-exit.json'), childExit);
  } catch (error) {
    parentFailure = error.stack;
    save(path.join(evidence, 'parent-failure.json'), { error: error.stack, identity, dir, socket });
    if (worker && worker.exitCode === null && worker.signalCode === null) {
      const ended = new Promise(r => worker.once('exit', r));
      worker.kill('SIGTERM'); await ended;
    }
  } finally {
    if (admin) await admin.end().catch(error => {
      save(path.join(evidence, 'observer-close-error.json'), { message: error.message });
    });
    if (started) native('pg_ctl', ['-D', `${dir}/data`, '-m', 'fast', '-w', 'stop']);
    if (fs.existsSync(dir + '/postgres.log')) fs.copyFileSync(dir + '/postgres.log', path.join(evidence, 'postgres.log'));
    const changed = Object.entries(baseline.hashes).filter(([p, h]) => sha(p) !== h).map(([p]) => p);
    save(path.join(evidence, 'teardown-integrity.json'), {
      caseId, childExit, parentFailure, dir, socket,
      serverStarted: started, postmasterPidFileAbsent: !fs.existsSync(dir + '/data/postmaster.pid'),
      protectedCount: Object.keys(baseline.hashes).length, changed, endedAt: new Date().toISOString(),
      teardownIsNotRequestCompletion: true,
    });
    console.log(JSON.stringify({ evidence, childExit, parentFailure, changed, privateClusterStopped: started }));
    process.exitCode = parentFailure || changed.length || childExit?.code !== 0 ? 2 : 0;
  }
}
if (process.argv[2] === '--child') child(JSON.parse(process.argv[3])).catch(error => {
  console.error(error.stack); process.exit(1);
});
else parent().catch(error => { console.error(error.stack); process.exitCode = 1; });
