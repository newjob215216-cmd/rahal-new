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
  const { PassThrough } = require('node:stream');
  const feed = new PassThrough();
  const witness = require(path.join(root, '.qualification/phase4n9/lock-witness.cjs'))
    .lockWitness(feed, path.join(spec.evidence, 'diagnostic.jsonl'), 15000);
  let probeText = '';
  let probeResolve, probeReject;
  const probe = new Promise((resolve, reject) => { probeResolve = resolve; probeReject = reject; });
  const probeTimer = setTimeout(() => probeReject(Error('BLOCKED: live feed probe deadline')), 15000);
  process.on('message', message => {
    if (message?.diagnostic) {
      const bytes = Buffer.from(message.diagnostic, 'base64');
      feed.write(bytes); probeText = (probeText + bytes.toString()).slice(-65536);
      if (probeText.includes("LOG:  N15_LIVE_FEED_PROBE")) probeResolve();
    } else if (message?.feedFailure) feed.destroy(Error(message.feedFailure));
  });
  process.on('disconnect', () => feed.destroy(Error('parent diagnostic channel disconnected')));
  process.send({ feedReady: true });
  await probe; clearTimeout(probeTimer);
  witness.assertHealthy();
  save(path.join(spec.evidence, 'feed-probe.json'), { liveProbeReceived: true, beforeTarget: true });
  const observingWitness = { ...witness, persist(row) {
    witness.persist(row);
    if (row.event === 'native-validation') {
      save(path.join(spec.evidence, 'accounting-before-injection.json'), fixture.capture());
    }
  }};
  process.on('uncaughtExceptionMonitor', error => {
    save(path.join(spec.evidence, 'uncaught.json'), { error: error.stack,
      capture: fixture?.capture(), transport: transport?.log.entries });
  });
  await admin.connect();
  const observingAdmin = { async query(...args) {
    const result = await admin.query(...args);
    if (args[0] === 'SELECT pg_advisory_lock($1::bigint)') {
      const holder = (await admin.query(`SELECT pg_backend_pid() AS holder,
        l.database::int AS database_oid,l.classid::bigint AS classid,l.objid::bigint AS objid,
        l.objsubid,l.mode,l.granted FROM pg_locks l
        WHERE l.pid=pg_backend_pid() AND l.locktype='advisory'`)).rows;
      save(path.join(spec.evidence, 'holder-before-target.json'), holder);
      assert.equal(holder.length, 1); assert.equal(Number(holder[0].classid), 0);
      assert.equal(Number(holder[0].objid), 4121001); assert.equal(holder[0].objsubid, 1);
      assert.equal(holder[0].mode, 'ExclusiveLock'); assert.equal(holder[0].granted, true);
    }
    return result;
  }};
  transport = await prepareTransport(observingAdmin, { port: spec.port,
    database: 'phase4n_qualification', dataDirectory: spec.dir + '/data' }, observingWitness);
  // Child-local synthetic connectivity only; no workspace env or secrets read.
  process.env.DATABASE_URL = `postgresql://qualification@127.0.0.1:${transport.relay.port}/phase4n_qualification`;
  binding = await import(pathToFileURL(spec.bundle).href);
  fixture = transport.attach(binding);
  let result, error, status;
  try {
    result = await fixture.f1(4121001);
    status = 'CANDIDATE_PASS_REQUIRES_INDEPENDENT_ADJUDICATION';
  } catch (e) {
    error = { name: e.name, message: e.message, stack: e.stack, snapshot: e.snapshot, result: e.result };
    status = e.message.startsWith('BLOCKED:') ? 'BLOCKED' : 'UNADJUDICATED_STOP';
  }
  const capture = fixture.capture();
  const pid = capture.events.find(e => e.event === 'callback-start')?.original.pid;
  const independent = pid ? await transport.observer.snapshot(pid) : null;
  save(path.join(spec.evidence, 'case.json'), {
    caseId: 'N15-N10-F1', status, result, error, capture, independent,
    databaseIdentity: transport.observer.identity,
    executorTerminal: capture.events.find(e => e.event === 'executor-terminal') || null,
    beforeTeardown: true,
  });
  process.send({ captured: true, pid, status });
  // Teardown must follow the parent's separate backend observation and disk capture.
  process.on('message', message => {
    if (message !== 'evidence-captured-teardown') return;
    assert.equal(message, 'evidence-captured-teardown');
    save(path.join(spec.evidence, 'child-teardown.json'), {
      caseId: 'N15-N10-F1', status, action: 'exit private fixture process after evidence',
      notTransactionDispositionProof: true, capture: fixture.capture(),
    });
    witness.closeAfterEvidence();
    process.exit(status === 'CANDIDATE_PASS_REQUIRES_INDEPENDENT_ADJUDICATION' ? 0 : 2);
  });
}

async function parent() {
  const evidence = path.join(__dirname, 'N15-N10-F1');
  fs.mkdirSync(evidence); // refuse overwrite/rerun of the immutable case
  for (const [p, h] of Object.entries(baseline.hashes)) assert.equal(sha(p), h, p);
  const dir = fs.mkdtempSync('/tmp/phase4n15-N10-F1-');
  const socket = fs.mkdtempSync('/tmp/n15-');
  const env = { PATH: `${bin}:/usr/bin:/bin`, HOME: dir, LANG: 'C', NODE_ENV: 'test' };
  const tools = [];
  const native = (name, args) => {
    const r = cp.spawnSync(`${bin}/${name}`, args, { env, encoding: 'utf8' });
    const record = { name, args, status: r.status, signal: r.signal, stdout: r.stdout, stderr: r.stderr };
    tools.push(record); save(path.join(evidence, `native-tool-${tools.length}.json`), record);
    assert.equal(r.status, 0, `${name} failed; do not retry`);
  };
  let started = false, admin, worker, identity, port, childExit, parentFailure, server, serverClosed;
  try {
    const reservation = net.createServer();
    await new Promise((resolve, reject) => {
      reservation.once('error', reject); reservation.listen(0, '127.0.0.1', resolve);
    });
    port = reservation.address().port;
    await new Promise(resolve => reservation.close(resolve));
    assert(Buffer.byteLength(`${socket}/.s.PGSQL.${port}`) <= 107);
    native('initdb', ['-D', `${dir}/data`, '-U', 'qualification', '-A', 'trust', '--no-locale', '--encoding=UTF8']);
    const logFd = fs.openSync(dir + '/postgres.log', 'wx');
    server = cp.spawn(`${bin}/postgres`, ['-D', dir+'/data', '-h', '127.0.0.1',
      '-p', String(port), '-k', socket, '-c', 'log_statement=all', '-c', 'log_lock_waits=on',
      '-c', 'log_line_prefix=N14:%p ', '-c', 'lc_messages=C', '-c', 'logging_collector=off',
      '-c', 'log_destination=stderr'], { env, stdio: ['ignore', 'ignore', 'pipe'] });
    serverClosed = new Promise(resolve => server.once('close', (code, signal) => {
      fs.closeSync(logFd); resolve({code, signal});
    }));
    let startupText = '';
    await new Promise((resolve, reject) => {
      const deadline = setTimeout(() => reject(Error('BLOCKED: private server startup deadline')), 30000);
      server.once('error', reject);
      server.once('exit', () => { clearTimeout(deadline); reject(Error('private server ended')); });
      server.stderr.on('data', bytes => {
        fs.writeSync(logFd, bytes); fs.fsyncSync(logFd);
        if (worker?.connected) worker.send({diagnostic: bytes.toString('base64')});
        startupText = (startupText + bytes.toString()).slice(-65536);
        if (startupText.includes('database system is ready to accept connections')) {
          clearTimeout(deadline); resolve();
        }
      });
      server.stderr.on('error', error => {
        if (worker?.connected) worker.send({feedFailure: error.message});
        reject(error);
      });
      server.stderr.on('end', () => {
        if (worker?.connected) worker.send({feedFailure: 'private server stderr ended'});
      });
    });
    started = true;
    admin = new pg.Client({ host: '127.0.0.1', port, user: 'qualification', database: 'postgres' });
    await admin.connect(); await admin.query('CREATE DATABASE phase4n_qualification'); await admin.end();
    admin = new pg.Client({ host: '127.0.0.1', port, user: 'qualification', database: 'phase4n_qualification' });
    await admin.connect();
    identity = (await admin.query(`SELECT current_database() AS database,current_user AS role,
      version() AS version,inet_server_addr()::text AS address,inet_server_port() AS port,
      pg_backend_pid() AS observer_pid,current_setting('data_directory') AS directory,
      current_setting('transaction_isolation') AS isolation`)).rows[0];
    const configuration = (await admin.query(`SELECT current_setting('log_lock_waits') AS waits,
      current_setting('log_line_prefix') AS prefix,current_setting('lc_messages') AS language,
      current_setting('logging_collector') AS collector,current_setting('log_destination') AS destination,
      current_setting('deadlock_timeout') AS diagnostic_threshold,
      (SELECT oid::int FROM pg_database WHERE datname=current_database()) AS database_oid`)).rows[0];
    assert.equal(configuration.waits, 'on'); assert.equal(configuration.prefix, 'N14:%p ');
    assert.equal(configuration.language, 'C'); assert.equal(configuration.collector, 'off');
    assert.equal(configuration.destination, 'stderr');
    save(path.join(evidence, 'diagnostic-configuration.json'), configuration);
    const bundle = dir + '/binding.mjs';
    const built = require(path.join(root, '.qualification/phase4n9/build.cjs')).buildBinding();
    fs.writeFileSync(bundle, built.outputFiles[0].contents, { flag: 'wx' });
    const fixtureHashes = Object.fromEntries(fs.readdirSync('.qualification/phase4n9')
      .sort().map(name => [name, sha('.qualification/phase4n9/' + name)]));
    save(path.join(evidence, 'manifest.json'), {
      caseId: 'N15-N10-F1', head: baseline.head, fixtureHashes,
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
    worker = cp.spawn(process.execPath, [__filename, '--child', JSON.stringify({ dir, port, bundle, evidence })],
      { env, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    const stdout = fs.createWriteStream(path.join(evidence, 'child.stdout'), { flags: 'wx' });
    const stderr = fs.createWriteStream(path.join(evidence, 'child.stderr'), { flags: 'wx' });
    worker.stdout.pipe(stdout); worker.stderr.pipe(stderr);
    const exit = new Promise((resolve, reject) => {
      worker.once('error', reject); worker.once('exit', (code, signal) => resolve({ code, signal }));
    });
    await Promise.race([
      new Promise((resolve, reject) => worker.on('message', async message => {
        try {
          if (message.feedReady) {
            await admin.query("DO $$ BEGIN RAISE LOG 'N15_LIVE_FEED_PROBE'; END $$");
            return;
          }
          assert.equal(message.captured, true);
          const sessions = (await admin.query(`SELECT pid,state,xact_start,backend_xid,
            wait_event_type,wait_event,query FROM pg_stat_activity
            WHERE datname=current_database() AND pid<>pg_backend_pid() ORDER BY pid`)).rows;
          const locks = message.pid ? (await admin.query(
            'SELECT pid,locktype,mode,granted FROM pg_locks WHERE pid=$1 ORDER BY locktype,mode', [message.pid])).rows : [];
          save(path.join(evidence, 'parent-observer-before-teardown.json'), { message, identity, sessions, locks });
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
    else if (server && server.exitCode === null) server.kill('SIGTERM');
    if (serverClosed) save(path.join(evidence, 'server-exit.json'), await serverClosed);
    if (fs.existsSync(dir + '/postgres.log')) fs.copyFileSync(dir + '/postgres.log', path.join(evidence, 'postgres.log'));
    const changed = Object.entries(baseline.hashes).filter(([p, h]) => sha(p) !== h).map(([p]) => p);
    save(path.join(evidence, 'teardown-integrity.json'), {
      caseId: 'N15-N10-F1', childExit, parentFailure, dir, socket,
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
