import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";

const require = createRequire(import.meta.url);
const ts = require("typescript");
function loadClient(customFetch: (...args: any[]) => unknown): any {
  const path = new URL("../lib/accountDeletion.ts", import.meta.url);
  const output = ts.transpileModule(readFileSync(path, "utf8"), {
    fileName: path.pathname,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} as any };
  runInNewContext(`(function(require,module,exports){${output}\n})`)(
    (name: string) => {
      assert.equal(name, "@workspace/api-client-react");
      return { customFetch };
    }, module, module.exports,
  );
  return module.exports;
}
test("client requests authenticated server status and sends exactly one explicit versioned confirmation", async () => {
  const calls: any[] = [];
  const response = { request: { id: "synthetic", status: "BLOCKED", deletionComplete: false } };
  const client = loadClient(async (...args: any[]) => { calls.push(args); return response; });
  assert.equal((await client.getAccountDeletion()).request.id, "synthetic");
  assert.equal((await client.requestAccountDeletion()).request.deletionComplete, false);
  assert.equal(calls[0][0], "/api/account/deletion");
  assert.equal(calls[0][1].method, "GET");
  assert.equal(calls[1][0], "/api/account/deletion");
  assert.equal(calls[1][1].method, "POST");
  assert.deepEqual(JSON.parse(calls[1][1].body), {
    confirmation: "DELETE MY ACCOUNT", disclosureVersion: "2026-11-24.1",
  });
});
test("recovery uses server timing and cancellation sends only the exact pending request id", async () => {
  const calls: any[] = [];
  const api = loadClient(async (...args: any[]) => { calls.push(args); return { lifecycleState: "ACTIVE" }; });
  const request = { lifecycleState: "DELETION_PENDING", serverTime: "2026-11-24T12:00:00.000Z", recoveryUntil: "2026-11-24T13:00:00.000Z" };
  assert.equal(api.recoveryRemaining(request, 100, 1_100), 3_599_000);
  assert.equal(api.recoveryRemaining(request, 100, 3_600_100), 0);
  assert.equal(api.recoveryRemaining({ ...request, lifecycleState: "DELETION_REQUESTED" }, 100, 100), null);
  assert.equal((await api.cancelAccountDeletion("exact-id")).lifecycleState, "ACTIVE");
  assert.equal(calls[0][0], "/api/account/deletion/cancel");
  assert.deepEqual(JSON.parse(calls[0][1].body), { requestId: "exact-id" });
  assert.equal(api.deletionOperationLabel("en", "backup_expiration", "BLOCKED"), "Backup expiration: Not yet verified");
  assert.match(api.deletionOperationLabel("ar-SA", "processor_cleanup", "BLOCKED"), /مزوّدي الخدمة/);
  assert.match(api.deletionOperationLabel("tr", "personal_profile", "COMPLETED"), /Tamamlandı/);
  const screen = readFileSync(new URL("../app/account.tsx", import.meta.url), "utf8");
  for (const id of ["cancel-account-deletion", "account-deletion-countdown", "export-account-data", "account-deletion-verify", "account-deletion-billing"]) {
    assert.ok(screen.includes(`testID="${id}"`));
  }
});
test("failures propagate, disclosure is available in EN/AR/TR, and old destructive UI flow cannot claim completion", async () => {
  const client = loadClient(async () => { throw new Error("synthetic offline"); });
  await assert.rejects(client.requestAccountDeletion(), /synthetic offline/);
  for (const locale of ["en", "ar", "ar-SA", "tr"]) {
    const text = client.accountDeletionMessages(locale);
    assert.ok(text.disclosure.length > 250);
    assert.ok(text.confirm.includes("DELETE MY ACCOUNT"));
    assert.ok(text.incomplete.length > 50);
  }
  const screen = readFileSync(new URL("../app/account.tsx", import.meta.url), "utf8");
  assert.match(screen, /deleteConfirmation !== "DELETE MY ACCOUNT"/);
  assert.match(screen, /account-deletion-status/);
  assert.match(screen, /deletionStatus\.operations\.map/);
  assert.doesNotMatch(screen, /\buser\.delete\(\)|\bdeleteAccount\(\)/);
  assert.match(screen, /await requestAccountDeletion\(\)/);
});
test("known acceptance without details preserves status and does not display failed acceptance or completed erasure", () => {
  const client = loadClient(async () => undefined);
  const previous = { id: "same-request", status: "REQUESTED", deletionComplete: false, operations: [] };
  const unavailable = { accepted: true, statusAvailable: false, request: null, code: "DELETION_STATUS_UNAVAILABLE" };
  for (const locale of ["en", "ar", "tr"]) {
    const withPrior = client.deletionAcknowledgementState(unavailable, previous, locale);
    assert.equal(withPrior.status, previous);
    assert.equal(withPrior.message, client.accountDeletionMessages(locale).acceptedUnavailable);
    assert.notEqual(withPrior.message, client.accountDeletionMessages(locale).error);
    assert.equal(client.deletionAcknowledgementState(unavailable, null, locale).status, null);
  }
  const detailed = { ...previous, status: "BLOCKED" };
  const next = client.deletionAcknowledgementState(
    { accepted: true, statusAvailable: true, request: detailed }, previous, "en");
  assert.equal(next.status, detailed);
  assert.equal(next.status.deletionComplete, false);
  const screen = readFileSync(new URL("../app/account.tsx", import.meta.url), "utf8");
  assert.match(screen, /deletionAcknowledgementState\(response, deletionStatus, language\.code\)/);
  assert.match(screen, /setDeletionMessage\(acknowledgement\.message\)/);
});
