"""Static protected-file driver. No engine or application database access."""
import hashlib
import json
import pathlib
P = pathlib.Path(__file__).resolve().parent
ROOT = P.parents[4]
ALLOWED = {str(P.relative_to(ROOT) / name) for name in ("repository.ts", "sqlite.node.ts", "store.ts")}
rows = []
for line in (ROOT / "generated-artifacts/u2-a11-receipts/protected.sha256").read_text().splitlines():
    before, name = line.split("  ", 1)
    after = hashlib.sha256((ROOT / name).read_bytes()).hexdigest()
    assert before == after or name in ALLOWED, "UNAUTHORIZED_PROTECTED_CHANGE:" + name
    rows.append({"file": name, "beforeSHA256": before, "afterSHA256": after,
                 "unchanged": before == after, "authorizedPersistenceIntegration": name in ALLOWED and before != after})
entry = json.loads((P / "native-artifacts/a29/entry.json").read_text())
copier = str(P.relative_to(ROOT) / "storeOwnership.node.ts")
assert hashlib.sha256((ROOT / copier).read_bytes()).hexdigest() == entry["files"][copier]["sha256"]
schema = json.loads((P / "native-artifacts/a29/schema-integrity.json").read_text())
assert schema["retainedDeclarationsIdentical"] is True
assert len(rows) == 4270
print(json.dumps({"checked": len(rows), "unchanged": sum(r["unchanged"] for r in rows),
                  "authorizedPersistenceIntegrations": sum(r["authorizedPersistenceIntegration"] for r in rows),
                  "schemaUnchanged": True, "copierUnchanged": True}))
