"""Read-only evidence collection. Writes only new audit outputs beside this file.
Does not import project modules, execute Node/SQLite, or change Git state.
"""
import ast
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import zipfile
from urllib.parse import urlsplit, urlunsplit

ROOT = Path("/home/runner/workspace")
OUT = Path(__file__).resolve().parent
P = ROOT / "artifacts/rahal/lib/rawEvidence/persistence"
GIT = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
       "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def digest(data):
    return hashlib.sha256(data).hexdigest()


def put(name, value):
    p = OUT / name
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n")


def git(*args):
    r = subprocess.run(GIT + list(args), cwd=ROOT, capture_output=True, check=True)
    return r.stdout


def capture():
    return {
        "workspace": str(ROOT), "branch": git("branch", "--show-current").decode().strip(),
        "head": git("rev-parse", "HEAD").decode().strip(),
        "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
        "status": git("status", "--porcelain=v1").decode(),
        "staged_entries_sha256": digest(git("ls-files", "--stage", "-z")),
        "index_sha256": digest((ROOT / ".git/index").read_bytes()),
        "staged_diff_sha256": digest(git("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv")),
        "working_diff_sha256": digest(git("diff", "--binary", "--no-ext-diff", "--no-textconv")),
        "untracked": git("ls-files", "--others", "--exclude-standard", "-z").decode().split("\0")[:-1],
    }


put("baseline.json", capture())
(OUT / "staged.diff").write_bytes(git("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv"))
(OUT / "unstaged.diff").write_bytes(git("diff", "--binary", "--no-ext-diff", "--no-textconv"))
# Existing authenticated proxy session only. No fetch or ref mutation.
remote = git("ls-remote", "--symref", "origin", "HEAD",
             "refs/heads/main", "refs/heads/chore/dev-workspace-auth-hardening").decode()
(OUT / "remote-refs.txt").write_text(remote)
raw_url = git("remote", "get-url", "origin").decode().strip()
parsed = urlsplit(raw_url)
safe_url = urlunsplit((parsed.scheme, parsed.hostname or "", parsed.path, "", "")) if parsed.scheme else re.sub(r"^[^@]+@", "[redacted]@", raw_url)
put("remote.json", {"safe_origin": safe_url,
                    "references": remote, "operation": "git ls-remote --symref origin HEAD refs/heads/main refs/heads/chore/dev-workspace-auth-hardening"})
# Reuse the reviewed manifest tool, never load application source as executable.
previous = ROOT / "generated-artifacts/ci-candidate-publish-20261125/before"
for old in sorted(previous.glob("source-part-*.json")):
    scopes = json.loads(old.read_text())["policy"]["scopes"]
    cmd = ["python3", "-B", "scripts/rahal_source_manifest.py", "create", "--output", str(OUT / old.name)]
    for scope in scopes:
        cmd += ["--scope", scope]
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    (OUT / (old.stem + ".log")).write_text(r.stdout + r.stderr)
    if r.returncode:
        raise RuntimeError((cmd[:6], r.returncode, r.stderr))

# Materialize only governing PDFs/text, never archived source/runtime.
authority = []
archive = next((ROOT / "attached_assets").glob("*A40.8_SEND*"))
with zipfile.ZipFile(archive) as z:
    for i in z.infolist():
        if not i.filename.endswith(".pdf"):
            continue
        data = z.read(i)
        name = Path(i.filename).name
        target = OUT / "authority" / name
        target.parent.mkdir(exist_ok=True)
        target.write_bytes(data)
        r = subprocess.run(["pdftotext", "-layout", "-", "-"], input=data, capture_output=True, check=True)
        target.with_suffix(".txt").write_bytes(r.stdout)
        authority.append({"archive": str(archive.relative_to(ROOT)), "member": i.filename,
                          "sha256": digest(data), "text": str(target.with_suffix(".txt").relative_to(OUT))})
put("authority-references.json", authority)

# Source bytes are read as text/data only; line numbers and hashes bind findings.
paths = sorted(set([*P.glob("*"), *(ROOT / "scripts/p212").glob("*"),
                   *(ROOT / ".qualification/phase4n").glob("*"),
                   *(ROOT / ".qualification/phase4n24").glob("*"),
                   ROOT / ".github/workflows/rahal-u2-qualification.yml",
                   ROOT / "scripts/ci/run.py", ROOT / "scripts/ci/commands.json",
                   ROOT / ".replit", ROOT / "eas.json", ROOT / "package.json",
                   ROOT / "artifacts/rahal/package.json"]))
source = {}
for p in paths:
    if not p.is_file() or p.suffix not in (".ts", ".mjs", ".cjs", ".py", ".c", ".h", ".json", ".yml", ".md", ""):
        continue
    if p.stat().st_size > 2_000_000:
        continue
    text = p.read_text(errors="replace")
    source[str(p.relative_to(ROOT))] = {"sha256": digest(p.read_bytes()), "lines": len(text.splitlines())}
put("inspected-source-index.json", source)

# Exact static source spans: reviewers can inspect definitions without SQL opens.
sql = P / "sqlite.node.ts"
text = sql.read_text()
spans = [
    ("columns", "export const V2_COLUMNS", "export type V2Table"),
    ("appended_declarations", "export const V2_APPENDED_DECLARATIONS", "// These are retained identities"),
    ("explicit_indexes", "export const V2_INDEXES", "export const V2_AUTOINDEXES"),
    ("autoindexes", "export const V2_AUTOINDEXES", "type ForeignKeyDefinition"),
    ("foreign_keys", "export const V2_FOREIGN_KEYS", "/**\n * Inert structural"),
    ("u1_checks", "export const V2_U1_CHECKS", "export const V2_TRANSITION_REQUIREMENTS"),
    ("inherited_checks", "export const V2_INHERITED_CHECKS", "export const V2_DECLARATIONS"),
    ("declarations", "export const V2_DECLARATIONS", "export const V2_TABLE_SQL"),
    ("table_sql", "export const V2_TABLE_SQL", "export const V2_INDEX_SQL"),
    ("physical_compare", "export function compareV2PhysicalCatalog", "export const V2_SCRATCH_PROTOCOL"),
]
catalog = {}
for key, start, end in spans:
    a = text.index(start)
    b = text.find(end, a + len(start))
    if b < 0:
        b = len(text)
    block = text[a:b]
    catalog[key] = {"path": str(sql.relative_to(ROOT)), "line": text[:a].count("\n") + 1,
                    "source_sha256": digest(sql.read_bytes()), "source_text": block}
catalog["counts_from_static_calls"] = {
    "tables": 9,
    "explicit_indexes": len(re.findall(r"\bindex\('", catalog["explicit_indexes"]["source_text"])),
    "autoindexes": len(re.findall(r"\['", catalog["autoindexes"]["source_text"])),
    "foreign_key_relationships": len(re.findall(r"\bfk\('", catalog["foreign_keys"]["source_text"])),
    "observed_physical_state": "NOT VERIFIED",
}
put("physical-catalog-inventory.json", catalog)

# Derive literal deny-only guards without importing/executing TypeScript.
g = (P / "guardSpecification.node.ts").read_text()
body = "SELECT RAISE(ABORT, 'V2_OPERATIONAL_GUARD_SPECIFICATION_INCOMPLETE');"
invariant_block = g[g.index("export const TABLE_INVARIANTS"):g.index("const source =")]
inv = {m.group(1): re.findall(r"'(G\d+)'", m.group(2))
       for m in re.finditer(r"(\w+):\s*\[([^\]]+)\]", invariant_block)}
guard_rows = []
for table, invariants in inv.items():
    for event in ("INSERT", "UPDATE", "DELETE"):
        name = f"v2_blocked_{table}_{event.lower()}"
        definition = f"CREATE TRIGGER {name} BEFORE {event} ON {table} BEGIN {body} END"
        guard_rows.append({"name": name, "table": table, "timing": "BEFORE", "events": [event], "when": None,
                           "body": body, "sql": definition, "definition_sha256": digest(definition.encode()),
                           "approved_definition_sha256": None, "approval_status": "NOT ESTABLISHED",
                           "invariants": invariants, "source_disposition": "retain",
                           "accepted_disposition": "NOT ESTABLISHED",
                           "evidence": "guardSpecification.node.ts:14-69; design denials, not enabling Oracle",
                           "installed_evidence": "NOT VERIFIED"})
put("guard-catalog-inventory.json", {
    "guards_null": False, "complete": False, "operationallyAccepted": False,
    "deny_only_definitions": guard_rows,
    "source_responsibility_catalog": "artifacts/rahal/lib/rawEvidence/persistence/guardCatalog.node.ts",
    "source_catalog_status": "Draft/candidate definitions and proposal classifications are not approved operational SQL",
    "expected_u2_installed_triggers": "Empty pre-enforcement stage is declared in source; not proof that LOCKSTEP R3 is complete",
})

# All current scoped test declarations, including dynamic expressions; never run.
tests = []
testpaths = sorted({*P.glob("*.test.ts"), *(ROOT / "scripts/p212").glob("*test*"),
                    *(ROOT / "scripts/p212").glob("*regression*"),
                    *(ROOT / "scripts/p212").glob("*qualification*")})
for p in testpaths:
    if not p.is_file() or p.suffix not in (".ts", ".mjs", ".cjs", ".py", ".c"):
        continue
    content = p.read_text(errors="replace")
    names = []
    for i, line in enumerate(content.splitlines(), 1):
        if re.search(r"\b(test|it)\s*\(|\b(test|it)\.(skip|only)\s*\(|^\s*def test_", line):
            names.append({"line": i, "declaration": line.strip()})
    tests.append({"path": str(p.relative_to(ROOT)), "source_sha256": digest(p.read_bytes()),
                  "test_declarations": names, "dynamic_expansion": "NOT ESTABLISHED without execution",
                  "executed_during_audit": False, "current_qualification_status": "NOT RUN",
                  "required_runtime": "Approved runtime for SQLite/native tests; pure tooling requirements are runner-specific",
                  "required_environment": "Disposable isolated files/actors for file, concurrency, crash and native cases; never live DB",
                  "passed": None, "failed": None, "skipped": None,
                  "reason": "Current directive forbids tests and runtime execution"})
put("test-source-inventory.json", tests)

# Native build inputs and static consumer cross-references (not reachability proof).
alltext = {}
for rel in source:
    if rel.endswith((".ts", ".mjs", ".cjs", ".py", ".c", ".h", ".json", ".yml")):
        alltext[rel] = (ROOT / rel).read_text(errors="replace")
native = []
nativepaths = sorted({*P.glob("*.c"), *P.glob("*.h"), *P.glob("*.mjs"),
                      *(ROOT / "scripts/p212").glob("*build*"),
                      *(ROOT / ".qualification").rglob("*")})
for p in nativepaths:
    if not p.is_file() or p.suffix not in (".c", ".h", ".mjs", ".cjs", ".py", ".node", ".gyp", ".txt"):
        continue
    rel = str(p.relative_to(ROOT))
    consumers = []
    for other, txt in alltext.items():
        if other == rel:
            continue
        hits = [i for i, line in enumerate(txt.splitlines(), 1) if p.name in line]
        if hits:
            consumers.append({"path": other, "lines": hits})
    native.append({
        "path": rel, "sha256": digest(p.read_bytes()), "consumers": consumers,
        "stage": "Project-specific native support or build/fixture input; not a second SQLite engine",
        "platform": "Linux x64 for P2.12 native sources; Phase4N is separate Health continuity",
        "toolchain": "Exact flags/includes in consumer/build source; not executed or validated in this audit",
        "runtime_stage": "Only after approved build, loaded-image and caller qualification",
        "expected_output": "Determined by listed build consumer; headers are not standalone outputs",
        "verification": "Static source identity only", "missing_evidence": "Current-input build/link/load and integrated qualification",
        "qualification_status": "NOT VERIFIED",
    })
put("native-build-dependencies.json", native)

wiring = []
for p in sorted((ROOT / "scripts/p212").iterdir()):
    if not p.is_file() or p.suffix not in (".py", ".mjs", ".ts", ".cjs"):
        continue
    txt = p.read_text(errors="replace")
    hits = []
    for i, line in enumerate(txt.splitlines(), 1):
        if re.search(r"subprocess|spawn|execFile|process\.argv|argparse|ArgumentParser|NODE|APPROVED|node|SOURCE|sqlite|OUT\s*=|output|--test|--experimental|cc\b|gcc\b|clang\b", line):
            hits.append({"line": i, "source": line[:700]})
    wiring.append({
        "path": str(p.relative_to(ROOT)), "sha256": digest(p.read_bytes()),
        "trigger": "Manual/historical script; no workflow invocation inferred",
        "command": "See exact command construction anchors; this script was NOT executed",
        "entry_point_and_selectors": hits, "executed_during_audit": False,
        "currentness": "NOT VERIFIED as complete current acceptance runner",
        "permissions": "Separate Owner runtime/build/qualification authorization; existing evidence-only access is insufficient",
    })
for p in [ROOT / ".github/workflows/rahal-u2-qualification.yml",
          ROOT / ".qualification/phase4n/runner.cjs", ROOT / ".qualification/phase4n24/runner.cjs"]:
    if p.exists():
        wiring.append({"path": str(p.relative_to(ROOT)), "sha256": digest(p.read_bytes()),
                       "source": p.read_text(), "executed_during_audit": False, "status": "NOT RUN"})
put("qualification-wiring-map.json", wiring)

# Relevant historical JSON: retain references and compact scalar summaries.
# No .db/sqlite files or binary bindings are opened.
receiptrows = []
u1 = []
for base in sorted((ROOT / "generated-artifacts").glob("p212-*")):
    for p in sorted(base.rglob("*.json")):
        if p.stat().st_size > 16_000_000:
            continue
        if any(x in p.parts for x in ("node_modules", "runtime", "headers", "gnupg", "source")):
            continue
        if any(x in p.name for x in ("manifest", "inventory", "projection", "matrix", "source", "baseline", "accounting", "ledger")):
            continue
        try:
            j = json.loads(p.read_text())
        except (ValueError, OSError):
            continue
        if not isinstance(j, dict):
            continue
        keys = ("status", "exitCode", "exit", "returncode", "U1", "U2", "U3", "U4",
                "head", "tree", "sourceSHA256", "sourceCount", "signedManifestVerified",
                "actualNodeSHA256", "expectedNodeSHA256", "expectedSupportSHA256", "blocker",
                "version", "sourceId", "sourceID")
        compact = {k: j[k] for k in keys if k in j and isinstance(j[k], (str, int, bool, type(None)))}
        cmd = j.get("command")
        if isinstance(cmd, (list, str)):
            compact["command"] = cmd
        if compact:
            row = {"path": str(p.relative_to(ROOT)), "sha256": digest(p.read_bytes()), "recorded": compact,
                   "currentness": "Historical; original input binding must be matched, not inferred from status"}
            receiptrows.append(row)
        def visit(obj, location=""):
            if isinstance(obj, dict):
                for k, v in obj.items():
                    if k in ("command", "argv", "cmd") and "recovery.test.ts" in str(v) and ("pure:" in str(v) or "pure" in str(v)):
                        u1.append({"path": str(p.relative_to(ROOT)), "json_location": location,
                                   "command": v, "exit": obj.get("exitCode", obj.get("exit", obj.get("returncode"))),
                                   "recorded_fields": {k: v for k, v in obj.items() if k in ("stdout", "stderr", "log", "name", "passed", "failed", "skipped", "runtime")},
                                   "receipt_sha256": digest(p.read_bytes())})
                    if isinstance(v, (dict, list)):
                        visit(v, location + "/" + str(k))
            elif isinstance(obj, list):
                for n, v in enumerate(obj):
                    visit(v, location + "/" + str(n))
        visit(j)
put("historical-receipt-index.json", receiptrows)
put("u1-receipt-candidates.json", u1)

# Runtime file identity only: no invocation, dlopen, ldd or SQL.
runtime = []
for label, p in [
    ("shell PATH node", Path(shutil.which("node"))),
    ("retained approved candidate", ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"),
    ("retained support", Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")),
]:
    row = {"role": label, "path": str(p), "exists": p.exists(), "executed_during_audit": False}
    if p.exists():
        row.update(resolved=str(p.resolve()), sha256=digest(p.read_bytes()), size=p.stat().st_size)
        r = subprocess.run(["readelf", "-h", "-d", str(p.resolve())], capture_output=True)
        name = re.sub(r"[^a-zA-Z0-9]+", "-", label)
        (OUT / (name + "-elf.txt")).write_bytes(r.stdout + r.stderr)
        row["elf_reference"] = name + "-elf.txt"
    runtime.append(row)
put("runtime-file-identities.json", runtime)
print(json.dumps({"baseline": capture(), "source_files_inspected": len(source), "tests": len(tests),
                  "native_inputs": len(native), "runner_files": len(wiring), "historical_receipts": len(receiptrows),
                  "u1_candidates": len(u1), "catalog": catalog["counts_from_static_calls"]}, indent=2))
