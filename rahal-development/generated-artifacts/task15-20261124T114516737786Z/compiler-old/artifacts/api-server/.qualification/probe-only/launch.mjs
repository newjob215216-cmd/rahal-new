import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";

// Invocation binding only: delegates the entire connection/cleanup to the
// unchanged standalone probe. This does not authenticate or issue approvals.
const ENDPOINT = "rahal-health-v9-qualification.cxc4qqkg8k0l.us-east-2.rds.amazonaws.com";
const CA_SHA256 = "d46e1bdfda05c8e7644e50930806a19b139a222542bf0348082fb59ece2b5fa5";
const outcomes = new Set([
  "PROBE_CONNECTED", "PROBE_CONFIG_INVALID", "PROBE_CLIENT_SETUP_FAILED",
  "PROBE_CONNECT_FAILED", "PROBE_CONNECT_TIMEOUT", "PROBE_CLEANUP_FAILED",
  "PROBE_CLEANUP_TIMEOUT", "PROBE_PROCESS_TIMEOUT", "PROBE_FAILED",
]);
function finish(outcome, code) {
  process.stdout.write(outcome + "\n");
  process.exitCode = code;
}
function main() {
  // An explicit operator opt-in is necessary, not proof of genuine approval.
  // Approval, CloudShell availability and private routing are external gates.
  if (process.argv.length !== 3 ||
      process.argv[2] !== "--execute-separately-authorized-probe") {
    finish("PROBE_NOT_AUTHORIZED", 2);
    return;
  }
  const env = process.env;
  if (!/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(
    env.RAHAL_PROBE_EXECUTION_APPROVAL_REF ?? "")) {
    finish("PROBE_NOT_AUTHORIZED", 2);
    return;
  }
  const value = env.RAHAL_QUALIFICATION_DATABASE_URL;
  const ca = env.RAHAL_QUALIFICATION_RDS_CA_PEM;
  try {
    if (!value || !ca || /[\u0000-\u0020\u007f]/.test(value)) throw Error();
    const url = new URL(value);
    if (!["postgres:", "postgresql:"].includes(url.protocol) ||
        url.hostname !== ENDPOINT || url.port !== "5432" ||
        url.pathname !== "/postgres" ||
        decodeURIComponent(url.username) !== "rahal_setup" ||
        !decodeURIComponent(url.password) ||
        url.search || url.hash || value.includes("?") || value.includes("#") ||
        createHash("sha256").update(ca, "utf8").digest("hex") !== CA_SHA256) throw Error();
  } catch {
    finish("PROBE_BINDING_REFUSED", 2);
    return;
  }
  const directory = dirname(process.argv[1]);
  const child = spawnSync(process.execPath, [
    "--no-addons", join(directory, "probe.mjs"), "--connect",
  ], {
    cwd: directory,
    env: {
      NODE_ENV: "test", RAHAL_DB_TARGET: "qualification",
      RAHAL_QUALIFICATION_DATABASE_URL: value,
      RAHAL_QUALIFICATION_RDS_CA_PEM: ca,
    },
    encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
    timeout: 9_000, killSignal: "SIGKILL", maxBuffer: 128,
  });
  if (child.error?.code === "ETIMEDOUT") {
    finish("PROBE_PROCESS_TIMEOUT", 1);
    return;
  }
  const outcome = child.stdout;
  if (child.error || child.signal || typeof outcome !== "string" ||
      !outcome.endsWith("\n") || !outcomes.has(outcome.slice(0, -1)) ||
      child.status !== (outcome === "PROBE_CONNECTED\n" ? 0 : 1)) {
    finish("PROBE_FAILED", 1);
    return;
  }
  finish(outcome.slice(0, -1), child.status);
}
try { main(); } catch { finish("PROBE_FAILED", 1); }
