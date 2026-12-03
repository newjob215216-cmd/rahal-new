// Disposable qualification fixture, not application source.
// One K-POOL blocking fault is run after one acknowledged-rollback control.
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const cp = require('node:child_process');
const { createRequire } = require('node:module');
const root = process.cwd();
const req = createRequire(path.join(root, 'artifacts/api-server/package.json'));
const pg = req('pg');
const esbuild = req('esbuild');
const bin = '/nix/store/bgwr5i8jf8jpg75rr53rz3fqv5k8yrwp-postgresql-16.10/bin';
const dir = fs.mkdtempSync('/tmp/phase4n-');
const socket = fs.mkdtempSync('/tmp/n4n-');
const events = [];
const env = { PATH: `${bin}:/usr/bin:/bin`, HOME: dir, LANG: 'C' };
let mode = 'control', injected = false, started = false, relay, admin;
const stamp = () => Number(process.hrtime.bigint() / 1000n);
const event = (v) => events.push({ us: stamp(), mode, ...v });
const run = (name, args) => {
  const r = cp.spawnSync(`${bin}/${name}`, args, { env, encoding: 'utf8' });
  fs.writeFileSync(`${dir}/${name}-${events.length}.log`, `${r.stdout || ''}${r.stderr || ''}`);
  if (r.status !== 0) throw Error(`${name} failed: ${r.status}`);
};
async function freePort() {
  const s = net.createServer(); await new Promise(r => s.listen(0, '127.0.0.1', r));
  const p = s.address().port; await new Promise(r => s.close(r)); return p;
}
function parseTyped(consume) {
  let pending = Buffer.alloc(0);
  return b => {
    pending = Buffer.concat([pending, b]);
    while (pending.length >= 5) {
      const size = 1 + pending.readInt32BE(1);
      if (pending.length < size) break;
      const frame = pending.subarray(0, size);
      pending = pending.subarray(size); consume(frame);
    }
  };
}
async function main() {
  const pgPort = await freePort();
  if (Buffer.byteLength(`${socket}/.s.PGSQL.${pgPort}`) > 107) throw Error('socket pathname');
  run('initdb', ['-D', `${dir}/data`, '-U', 'qualification', '-A', 'trust', '--no-locale', '--encoding=UTF8']);
  run('pg_ctl', ['-D', `${dir}/data`, '-l', `${dir}/postgres.log`, '-w', 'start',
    '-o', `-h 127.0.0.1 -p ${pgPort} -k ${socket} -c log_statement=all -c log_line_prefix=%m[%p]`]);
  started = true;
  const direct = { host: '127.0.0.1', port: pgPort, user: 'qualification', database: 'postgres' };
  admin = new pg.Client(direct); await admin.connect();
  await admin.query('CREATE DATABASE phase4n_qualification');
  await admin.end();
  admin = new pg.Client({ ...direct, database: 'phase4n_qualification' }); await admin.connect();
  const identity = (await admin.query(`select current_database() database,current_user role,version() version,
    inet_server_addr() address,inet_server_port() port,pg_backend_pid() observer_pid,
    current_setting('data_directory') data_directory,current_setting('transaction_isolation') isolation`)).rows[0];
  // Minimal private D1 gate fixture, not a production migration or full-domain clone.
  await admin.query(`CREATE TABLE rahal_users(id text PRIMARY KEY);
    CREATE TABLE sync_operations(owner_id text NOT NULL REFERENCES rahal_users(id),operation_id text NOT NULL,
      request_hash text NOT NULL,status text NOT NULL DEFAULT 'applied',response jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),CONSTRAINT sync_operations_owner_operation_unique UNIQUE(owner_id,operation_id));
    CREATE TABLE sync_owner_state(owner_id text PRIMARY KEY REFERENCES rahal_users(id),
      clear_epoch integer NOT NULL DEFAULT 0,updated_at timestamptz NOT NULL DEFAULT now());
    INSERT INTO rahal_users(id) VALUES ('native-owner-4n')`);
  const constraints = (await admin.query(`select conrelid::regclass::text table_name,conname,pg_get_constraintdef(oid) definition
    from pg_constraint where conrelid in ('sync_operations'::regclass,'sync_owner_state'::regclass) order by conname`)).rows;
  const counts = async () => (await admin.query(`select (select count(*)::int from sync_operations) receipts,
    (select count(*)::int from sync_owner_state) owner_states`)).rows[0];
  let connection = 0;
  relay = net.createServer(front => {
    const id = ++connection;
    const back = net.connect({ host: '127.0.0.1', port: pgPort });
    let startup = Buffer.alloc(0), startupDone = false, lastSql = '', backendPid;
    front.on('error', e => event({ connection: id, socket: 'front', error: e.code }));
    back.on('error', e => { event({ connection: id, socket: 'back', error: e.code }); front.destroy(); });
    front.on('end', () => back.end()); back.on('end', () => front.end());
    const parseFront = parseTyped(frame => {
      const type = String.fromCharCode(frame[0]);
      if (type === 'Q' || type === 'P') {
        const offset = type === 'Q' ? 5 : frame.indexOf(0, 5) + 1;
        lastSql = frame.toString('utf8', offset, frame.indexOf(0, offset));
        event({ connection: id, pid: backendPid, direction: 'frontend', type, sql: lastSql });
        // Fault input: corrupt exactly one outgoing ROLLBACK query frame.
        // A real PostgreSQL backend executes division by zero, emits its own
        // 22012 and ReadyForQuery(E), leaving this client usable but aborted.
        // No fabricated backend message, driver method patch or retry.
        if (mode === 'rollback-error' && !injected && type === 'Q' && lastSql.toLowerCase() === 'rollback') {
          injected = true;
          const body = Buffer.from('SELECT 1/0 /* phase4n nonfatal rollback fault */\0');
          const replacement = Buffer.alloc(5 + body.length);
          replacement[0] = 81; replacement.writeInt32BE(4 + body.length, 1); body.copy(replacement, 5);
          event({ connection: id, pid: backendPid, fault: 'one ROLLBACK frame replaced', nativeSql: 'SELECT 1/0' });
          back.write(replacement); return;
        }
      }
      back.write(frame);
    });
    front.on('data', b => {
      if (startupDone) { parseFront(b); return; }
      startup = Buffer.concat([startup, b]);
      if (startup.length < 4 || startup.length < startup.readInt32BE(0)) return;
      const size = startup.readInt32BE(0); back.write(startup.subarray(0, size));
      startupDone = true; if (startup.length > size) parseFront(startup.subarray(size));
      startup = Buffer.alloc(0);
    });
    back.on('data', parseTyped(frame => {
      const type = String.fromCharCode(frame[0]);
      if (type === 'K') { backendPid = frame.readInt32BE(5); event({ connection: id, pid: backendPid, backendKey: true }); }
      if (type === 'D') event({ connection: id, pid: backendPid, direction: 'backend', returningDataRow: true, sql: lastSql });
      if (type === 'C') event({ connection: id, pid: backendPid, direction: 'backend', tag: frame.toString('utf8', 5, frame.length - 1), sql: lastSql });
      if (type === 'E') {
        const fields = {}; let i = 5;
        while (frame[i]) { const k = String.fromCharCode(frame[i++]); const end = frame.indexOf(0, i); fields[k] = frame.toString('utf8', i, end); i = end + 1; }
        event({ connection: id, pid: backendPid, direction: 'backend', errorCode: fields.C, errorMessage: fields.M, sql: lastSql });
      }
      if (type === 'Z') event({ connection: id, pid: backendPid, direction: 'backend', ready: String.fromCharCode(frame[5]), sql: lastSql });
      front.write(frame);
    }));
  });
  await new Promise(r => relay.listen(0, '127.0.0.1', r));
  const relayPort = relay.address().port;
  const output = `${dir}/callback.mjs`;
  const entry = `
    import express from "express";
    import {createHmac} from "node:crypto";
    import router from ${JSON.stringify(`${root}/artifacts/api-server/src/routes/sync.ts`)};
    import {pool} from ${JSON.stringify(`${root}/lib/db/src/index.ts`)};
    async function fixtureMain() {
    const app=express(); app.use(express.json()); app.use(router);
    const server=app.listen(0,"127.0.0.1");
    await new Promise(resolve=>server.once("listening",resolve));
    const account=()=>({total:pool.totalCount,idle:pool.idleCount,waiting:pool.waitingCount});
    async function request(op) {
      const body={operationId:op,entityId:"native-bike",entityType:"motorcycle",operation:"update",clearEpoch:1,data:{nickname:"qualification"}};
      const r=await fetch("http://127.0.0.1:"+server.address().port+"/sync/mutate",{method:"POST",
        headers:{"Content-Type":"application/json","x-phase1-test-user":"native-owner-4n",
          "x-phase1-test-signature":createHmac("sha256","public-qualification-fixture").update("native-owner-4n").digest("hex")},
        body:JSON.stringify(body)});
      return {status:r.status,body:await r.json(),pool:account()};
    }
    const control=await request("n4n-control");
    console.log(JSON.stringify({phase:"control",control}));
    process.stdin.once("data",async()=>{
      const fault=await request("n4n-fault");
      const next=await pool.connect();
      const borrower={pid:next.processID,poolCheckedOut:account()};
      try {borrower.result=(await next.query("SELECT 42 AS next_borrower_probe")).rows;}
      catch(e) {borrower.error={code:e.code,message:e.message};}
      console.log(JSON.stringify({phase:"fault",fault,borrower}));
      process.stdin.once("data",async()=>{
        // Teardown only, after the observer and next-borrower evidence.
        next.release(); await pool.end(); server.close(()=>process.exit(0));
      });
    });
    }
    fixtureMain().catch(e=>{console.error(e.stack);process.exit(1)});
  `;
  await esbuild.build({ stdin: { contents: entry, resolveDir: `${root}/artifacts/api-server`, sourcefile: 'private-4n-entry.ts' },
    bundle: true, platform: 'node', format: 'esm', outfile: output, external: ['pg-native'], logLevel: 'silent',
    banner: { js: `import {createRequire as fixtureCreateRequire} from "node:module"; const require=fixtureCreateRequire(${JSON.stringify(`${root}/artifacts/api-server/package.json`)});` } });
  const before = await counts();
  const child = cp.spawn(process.execPath, [output], { env: { ...env, NODE_ENV: 'test',
    PHASE1_TEST_AUTH_SECRET: 'public-qualification-fixture',
    DATABASE_URL: `postgresql://qualification@127.0.0.1:${relayPort}/phase4n_qualification` }, stdio: ['pipe','pipe','pipe'] });
  let childErr = '', pending = '', stage = 0;
  child.stderr.on('data', b => { childErr += b; });
  const result = await new Promise((resolve, reject) => {
    child.on('error', reject); child.on('exit', (code, signal) => {
      if (stage !== 2 || code !== 0) reject(Error(`fixture incomplete ${stage} exit ${code}/${signal}: ${childErr}`));
    });
    child.stdout.on('data', async b => {
      pending += b;
      while (pending.includes('\n')) {
        const pos = pending.indexOf('\n'), line = pending.slice(0, pos); pending = pending.slice(pos + 1);
        try {
          const record = JSON.parse(line);
          if (record.phase === 'control') {
            const clean = await counts();
            const state = (await admin.query(`select pid,state,xact_start,backend_xid from pg_stat_activity
              where datname=current_database() and pid<>pg_backend_pid() order by pid`)).rows;
            event({ independentControl: { before, after: clean, state, ...record } });
            if (record.control.status !== 409 || record.control.body.code !== 'CLEAR_EPOCH_CONFLICT' ||
                clean.receipts !== 0 || clean.owner_states !== 0) throw Error('control failed');
            stage = 1; mode = 'rollback-error'; child.stdin.write('fault\n');
          } else if (record.phase === 'fault') {
            const after = await counts();
            const state = (await admin.query(`select pid,state,xact_start,backend_xid,wait_event_type,wait_event,query
              from pg_stat_activity where datname=current_database() and pid<>pg_backend_pid() order by pid`)).rows;
            const locks = (await admin.query(`select pid,locktype,mode,granted,relation::regclass::text relation
              from pg_locks where pid=$1 order by locktype,mode`, [record.borrower.pid])).rows;
            event({ independentFault: { after, state, locks, ...record } });
            stage = 2;
            if (!injected || record.fault.status !== 503 || record.borrower.error?.code !== '25P02' ||
                !state.some(s => s.pid === record.borrower.pid && s.state === 'idle in transaction (aborted)')) throw Error('fault not established');
            child.stdin.write('teardown\n');
            child.once('exit', (code, signal) => code === 0 ? resolve({ identity, constraints, before, after, record, state, locks, childErr, childExit: code }) :
              reject(Error(`teardown exit ${code}/${signal}`)));
          }
        } catch(e) { child.kill('SIGTERM'); reject(e); }
      }
    });
  });
  result.fixture = { dir, socket, pgPort, relayPort, rollbackFault: 'single frontend Q frame SQL replacement; all backend messages genuine', defaultPoolMax: 10 };
  result.events = events;
  fs.writeFileSync(`${dir}/evidence.json`, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
}
main().catch(e => { console.error(e.stack); process.exitCode = 1; }).finally(async () => {
  if (admin) await admin.end().catch(()=>{});
  if (relay) await new Promise(r => relay.close(r));
  if (started) run('pg_ctl', ['-D', `${dir}/data`, '-m', 'fast', '-w', 'stop']);
  console.log(JSON.stringify({ teardown: 'private cluster stopped; no production endpoint used', dir, socket }));
});
