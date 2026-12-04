// Disposable local PostgreSQL only. Never imports the application or reads DB secrets.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { Client } = require("pg");
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../../../..");
const bin = "/nix/store/269nimkimaaivb4z46bjc1rnjv9jpc0l-postgresql-17.6/bin";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rhl-"));
fs.chmodSync(dir, 0o700);
const data = path.join(dir, "data");
const env = Object.fromEntries(["PATH", "HOME", "LANG", "LOCALE_ARCHIVE", "TMPDIR"].filter(k => process.env[k]).map(k => [k, process.env[k]]));
const id = crypto.randomBytes(6).toString("hex");
const database = `rahal_lab_${id}`, user = `qual_${id}`;
let started = false, safe = false, exit = 2;
function command(name, args) {
  const r = spawnSync(path.join(bin, name), args, { env, encoding: "utf8", timeout: 30000 });
  if (r.status !== 0) throw new Error(`${name} failed: ${r.stderr || r.stdout}`);
  return r.stdout.trim();
}
function hashes() {
  const result = {};
  function walk(p) {
    if (!fs.existsSync(p) || p === here) return;
    if (fs.statSync(p).isDirectory()) for (const n of fs.readdirSync(p).sort()) walk(path.join(p,n));
    else result[path.relative(root,p)] = crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
  }
  for (const p of ["artifacts/api-server/src", "lib/db/src", "lib/db/migrations", "artifacts/rahal/context", "artifacts/rahal/lib", "package.json", "pnpm-lock.yaml", ".replit"]) walk(path.join(root,p));
  return result;
}
const before = hashes();
try {
  const version = command("postgres", ["--version"]);
  if (!version.includes("17.")) throw new Error("PostgreSQL 17 required");
  const server = net.createServer();
  await new Promise((resolve,reject) => { server.once("error",reject); server.listen(0,"127.0.0.1",resolve); });
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  command("initdb", ["-D",data,"-U","lab_admin","--auth=trust","--no-locale","--encoding=UTF8"]);
  // Trust is confined to this disposable loopback server, with no shared credentials.
  fs.appendFileSync(path.join(data,"postgresql.conf"), `\nlisten_addresses='127.0.0.1'\nport=${port}\nunix_socket_directories='${dir}'\nmax_connections=16\n`);
  command("pg_ctl", ["-D",data,"-l",path.join(dir,"postgres.log"),"-w","-t","15","start"]);
  started = true;
  const admin = new Client({host:"127.0.0.1",port,user:"lab_admin",database:"postgres",ssl:false});
  await admin.connect();
  try {
    await admin.query(`create role ${user} login`);
    await admin.query(`create database ${database} owner ${user}`);
    await admin.query(`revoke connect on database ${database} from public`);
  } finally { await admin.end(); }
  const config = {host:"127.0.0.1",port,user,database,ssl:false,application_name:"rahal-owner-local-lab",connectionTimeoutMillis:5000,statement_timeout:8000};
  const configFile = path.join(dir,"connection.json");
  fs.writeFileSync(configFile,JSON.stringify(config),{mode:0o600});
  console.log("LOCAL_LAB", JSON.stringify({version,database,role:user,host:"127.0.0.1",port,artifactDirectory:dir,schema:"test-only query projection; experimental schema separate",migrationRunner:false,productionConnection:false}));
  const args = [require.resolve("vitest/vitest.mjs"),"run","--config",path.join(here,"vitest.config.ts"),"--no-cache","--reporter=verbose"];
  console.log("RUNNER_COMMAND", "node", args.join(" "));
  const log = fs.createWriteStream(path.join(dir,"test-output.log"),{mode:0o600});
  const child = spawn(process.execPath,args,{cwd:root,env:{...env,NODE_ENV:"test",RAHAL_LOCAL_LAB_CONFIG:configFile},stdio:["ignore","pipe","pipe"]});
  child.stdout.on("data",b=>{process.stdout.write(b);log.write(b);});
  child.stderr.on("data",b=>{process.stderr.write(b);log.write(b);});
  exit = await new Promise(resolve => child.once("exit",(code)=>resolve(code ?? 2)));
  await new Promise(resolve=>log.end(resolve));
  console.log("RUNNER_EXIT",exit);
} catch (e) {
  console.error("LAB_PREPARATION_FAILURE",e.message);
} finally {
  if (started) {
    // A smart shutdown waits for all clients. Never force or contact another cluster.
    try {
      command("pg_ctl",["-D",data,"-m","smart","-w","-t","15","stop"]);
      safe = true;
    } catch (e) { console.error("CLEANUP_BLOCKED",e.message); exit = 2; }
  } else safe = true;
  const after = hashes();
  const unchanged = JSON.stringify(before) === JSON.stringify(after);
  console.log("PROTECTED_SOURCE",JSON.stringify({files:Object.keys(before).length,unchanged}));
  if (!unchanged) exit = 2;
  if (safe) {
    fs.rmSync(dir,{recursive:true,force:true});
    console.log("CLEANUP",JSON.stringify({allConnectionsClosed:true,serverStopped:true,temporaryDirectoryRemoved:true}));
  } else console.log("CLEANUP",JSON.stringify({serverStopped:false,temporaryDirectoryRetained:dir}));
}
process.exitCode = exit;
