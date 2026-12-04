"""Read-only file identities and Git remote refs; never execute retained Node."""
from evidence import R, O, G, run, js, sha
from pathlib import Path
import json
import re
import subprocess

files = {
    "retained_executable": R / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node",
    "retained_support": Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1"),
}
identities = {}
for role, path in files.items():
    if not path.exists():
        identities[role] = {"path": str(path), "available": False}
        continue
    python_digest = sha(path.read_bytes())
    run(role + "-sha256sum", ["sha256sum", str(path)])
    other = (O / (role + "-sha256sum.stdout")).read_text().split()[0]
    assert python_digest == other
    run(role + "-elf-header", ["readelf", "-h", str(path)])
    identities[role] = {"path": str(path), "resolved": str(path.resolve()),
        "python_sha256": python_digest, "sha256sum": other, "available": True,
        "executed": False, "loaded": False}
pins = [
    "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b",
    "adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0",
    "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621",
    "ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e62139",
]
occurrences = []
source = json.loads((O / "before-source.json").read_text())
for name in sorted(source):
    if not name.startswith(("scripts/p212/", "artifacts/rahal/lib/rawEvidence/persistence/")):
        continue
    path = R / name
    if path.suffix not in (".ts", ".mjs", ".py", ".h", ".c"):
        continue
    for i, line in enumerate(path.read_text().splitlines(), 1):
        for pin in pins:
            if pin in line:
                occurrences.append({"path": name, "line": i, "pin": pin,
                    "classification": "test expectation" if ".test." in name else
                        "build declaration" if "build" in path.name else "source declaration",
                    "source_sha256": sha(path.read_bytes())})
js("runtime-reconciliation.json", {"measured": identities, "source_declarations": occurrences,
    "current_owner_executable": pins[0], "active_A422_executable": pins[1],
    "A422_support": pins[3], "retained_owner_support_correction": pins[2],
    "disposition": "Explicit current Owner executable versus active source conflict; no pin edits or runtime execution",
    "SQLite_actual_version": "NOT EXECUTED", "SQLite_actual_source_id": "NOT EXECUTED",
    "loaded_support_identity": "NOT APPLICABLE: no approved executable launched",
    "mapping_COW": "No probe repeated; historical refusal preserved"})
argv = G + ["ls-remote", "--symref", "origin", "HEAD", "refs/heads/main",
            "refs/heads/chore/dev-workspace-auth-hardening"]
try:
    result = subprocess.run(argv, cwd=R, capture_output=True, timeout=30)
    stdout, stderr, code = result.stdout.decode(), result.stderr.decode(), result.returncode
except subprocess.TimeoutExpired:
    stdout, stderr, code = "", "Remote read timed out; no retry performed.\n", None
# Git diagnostics can mention a configured URL. Redact userinfo and query before
# persisting; refs themselves contain no credentials. Do not inspect credentials.
def redact(text):
    return re.sub(r'https?://[^\s\'"]+', lambda m:
        re.sub(r'([?\\#]).*', '', re.sub(r'(https?://)[^/@]+@', r'\1<redacted>@', m[0])), text)
(O / "remote-refs.stdout").write_text(redact(stdout))
(O / "remote-refs.stderr").write_text(redact(stderr))
js("remote-refs.receipt.json", {"argv": argv, "cwd": str(R), "exit_code": code,
    "read_only": True, "fetch_performed": False, "retry_performed": False})
js("provider-documentation-search.json", {
    "query": "App Storage authenticated physical storage capacity reservation release signed receipt COW filesystem metadata guarantees",
    "result": {"relevantPages": [], "response": "No relevant information found in the documentation."},
    "conclusion": "Search did not establish the required contract; this is not proof that no capability exists.",
    "support_request_submitted": False})
print(json.dumps({"runtime_files_verified_without_execution": identities,
                  "remote_read_exit_code": code}, indent=2))
