"""Read-only repository audit; writes only new ignored audit evidence."""
import collections
import hashlib
import json
import pathlib
import subprocess
import urllib.parse
import zipfile

ROOT = pathlib.Path.cwd()
OUT = ROOT / "generated-artifacts/stabilization-reconciliation-20261125"
OLD = ROOT / "generated-artifacts/stabilization-historical-boundary-20261125"
HEALTH = ROOT / "generated-artifacts/health-concurrency-approved-20261125"
G = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]


def git(*args):
    return subprocess.check_output(G + list(args))


def digest(data):
    return hashlib.sha256(data).hexdigest()


def save(name, data):
    target = OUT / name
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("xb") as stream:
        stream.write(data if isinstance(data, bytes) else data.encode())


def record(name, data):
    save(name, json.dumps(data, indent=2, ensure_ascii=True) + "\n")


def state():
    return {
        "head": git("rev-parse", "HEAD").decode().strip(),
        "tree": git("rev-parse", "HEAD^{tree}").decode().strip(),
        "branch": git("branch", "--show-current").decode().strip(),
        "index_sha256": digest((ROOT / ".git/index").read_bytes()),
        "staged_entries_sha256": digest(git("ls-files", "--stage", "-z")),
        "local_refs_sha256": digest(git("show-ref")),
        "status": git("status", "--porcelain=v1", "--untracked-files=all").decode(),
        "staged_diff_sha256": digest(git("diff", "--cached", "--binary", "--no-ext-diff", "--no-textconv")),
        "working_diff_sha256": digest(git("diff", "--binary", "--no-ext-diff", "--no-textconv")),
        "index_lock_exists": (ROOT / ".git/index.lock").exists(),
    }


assert subprocess.check_output(G + ["check-ignore", str(OUT.relative_to(ROOT))]).strip()
before = state()
record("BEFORE.json", before)
save("COMPLETE_LOCAL_ANCESTRY.txt", git("log", "--all", "--reflog", "--format=%H %P %s"))
save("LOCAL_REFS.txt", git("show-ref"))
remote = git("remote", "get-url", "origin").decode().strip()
url = urllib.parse.urlsplit(remote)
safe_remote = urllib.parse.urlunsplit((url.scheme, url.hostname or "", url.path, "", ""))
refs = git("ls-remote", "--symref", "origin", "HEAD", "refs/heads/main",
           "refs/heads/chore/dev-workspace-auth-hardening")
save("REMOTE_REFS_BEFORE.txt", refs)
tips = {line.split()[1]: line.split()[0] for line in refs.decode().splitlines()
        if not line.startswith("ref:")}
development = tips["refs/heads/chore/dev-workspace-auth-hardening"]
main = tips["refs/heads/main"]
commits = git("rev-list", "--reverse", development + "..HEAD").decode().splitlines()
assert commits == [
    "e51498a0003fb4eb7605cd7b02c810fbd0a82d8e",
    "eafb09b3af0de70f43a509ceca9e14ab2404568d",
    "ca863a77b33cbdf04ba959b431bec1eac64391d3",
]
record("IDENTITIES.json", {
    **before, "origin_redacted": safe_remote, "remote_development": development,
    "remote_main": main,
    "development_behind_ahead": git("rev-list", "--left-right", "--count",
                                   development + "...HEAD").decode().strip(),
    "main_behind_ahead": git("rev-list", "--left-right", "--count",
                            main + "...HEAD").decode().strip(),
    "merge_base_development": git("merge-base", development, "HEAD").decode().strip(),
    "merge_base_main": git("merge-base", main, "HEAD").decode().strip(),
    "publication": "BLOCKED: supported Agent Git write restoration not established",
})
save("OUTGOING_COMPLETE.diff", git("diff", "--binary", "--no-ext-diff",
                                  "--no-textconv", development, "HEAD", "--"))
save("OUTGOING_NAME_STATUS.txt", git("diff", "--name-status", development, "HEAD"))
save("OUTGOING_STAT.txt", git("diff", "--stat", development, "HEAD"))
commit_rows = []
packages = [
    (ROOT / "generated-artifacts/workflow-correction-20261125/RAHAL_WORKFLOW_CORRECTION_SOURCE_AND_EVIDENCE.zip", "delivery/source/"),
    (OLD / "RAHAL_STABILIZATION_HISTORICAL_BOUNDARY_SOURCE_AND_EVIDENCE.zip", "delivery/source/"),
    (HEALTH / "RAHAL_HEALTH_CONCURRENCY_CORRECTION_SOURCE_AND_EVIDENCE.zip", "source/"),
]
for commit, (archive, prefix) in zip(commits, packages):
    paths = git("diff-tree", "--no-commit-id", "--name-only", "-r", commit).decode().splitlines()
    save("commits/" + commit + ".diff", git("show", "--format=fuller", "--binary",
                                           "--no-ext-diff", "--no-textconv", commit))
    with zipfile.ZipFile(archive) as package:
        assert package.testzip() is None
        bindings = []
        for path in paths:
            member = prefix + path
            assert member in package.namelist(), (archive, member)
            committed = git("show", commit + ":" + path)
            supplied = package.read(member)
            assert supplied == committed, (commit, path)
            bindings.append({"path": path, "sha256": digest(committed),
                             "reviewed_archive_member": member, "exact_match": True})
    commit_rows.append({
        "sha": commit, "identity": git("show", "-s", "--format=%H%n%P%n%T%n%s", commit).decode(),
        "name_status": git("diff-tree", "--no-commit-id", "--name-status", "-r", commit).decode(),
        "stat": git("show", "--format=", "--stat", commit).decode(),
        "reviewed_archive": str(archive.relative_to(ROOT)),
        "archive_sha256": digest(archive.read_bytes()), "bindings": bindings,
    })
record("OUTGOING_COMMIT_VERIFICATION.json", commit_rows)

# A fresh static inventory, using the previously reviewed scanner with only
# its output destination changed. Never execute the historical source itself.
inventory_out = OUT / "historical"
inventory_out.mkdir()
scanner = (OLD / "inventory.mjs").read_text()
old_destination = '"generated-artifacts/stabilization-historical-boundary-20261125"'
new_destination = '"generated-artifacts/stabilization-reconciliation-20261125/historical"'
assert scanner.count(old_destination) == 1
scanner = scanner.replace(old_destination, new_destination)
save("inventory-current-input.mjs", scanner)
scan = subprocess.run(["node", str(OUT / "inventory-current-input.mjs")],
                      stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
save("STATIC_INVENTORY.log", scan.stdout)
assert scan.returncode == 0
candidates = json.loads((inventory_out / "EXACT_DUPLICATE_CANDIDATES.json").read_text())
graph = json.loads((inventory_out / "HISTORICAL_REFERENCE_GRAPH.json").read_text())
static_in = collections.defaultdict(list)
outgoing = collections.defaultdict(list)
adjacency = collections.defaultdict(list)
for edge in graph["staticEdges"]:
    static_in[edge["to"]].append(edge)
    outgoing[edge["from"]].append(edge)
    adjacency[edge["from"]].append(edge["to"])
literal_in = collections.defaultdict(list)
for edge in graph["literalEdges"]:
    literal_in[edge["to"]].append(edge)
unresolved = collections.defaultdict(list)
for edge in graph["unresolved"]:
    unresolved[edge["from"]].append(edge)
entries = [
    "artifacts/api-server/src/test/healthV9Oracle/currentOperationDriver.config.ts",
    "artifacts/api-server/src/test/healthV9Oracle/currentOperationDriver.test.ts",
]
chains = {}
queue = collections.deque([[entry] for entry in entries])
while queue:
    chain = queue.popleft()
    if chain[-1] in chains:
        continue
    chains[chain[-1]] = chain
    queue.extend(chain + [target] for target in adjacency[chain[-1]] if target not in chains)
prefix = "docs/health-v9-final-temporal-implementation/b/"
matrix = []
for candidate in candidates:
    file = candidate["file"]
    matches = candidate["byte_identical_current_source_candidates"]
    assert digest((ROOT / file).read_bytes()) == candidate["sha256"]
    pairings = []
    for replacement in matches:
        assert (ROOT / replacement).read_bytes() == (ROOT / file).read_bytes()
        target_pairs = []
        replacement_targets = {edge["to"] for edge in outgoing[replacement]}
        for edge in outgoing[file]:
            expected = edge["to"].removeprefix(prefix)
            equal = expected in replacement_targets and (
                ROOT / expected).is_file() and (
                    ROOT / edge["to"]).read_bytes() == (ROOT / expected).read_bytes()
            target_pairs.append({
                "historical_edge": edge, "normalized_current_target": expected,
                "current_resolves_to_normalized_target": expected in replacement_targets,
                "target_bytes_equal": equal,
            })
        pairings.append({
            "replacement": replacement,
            "exact_file_bytes": True,
            "current_static_consumers": static_in[replacement],
            "current_outgoing_edges": outgoing[replacement],
            "current_unresolved_context": unresolved[replacement],
            "dependency_pairings": target_pairs,
            "behavioral_contract_equivalence": "NOT PROVEN: file equality is not dependency/alias/schema/runtime/qualification equivalence",
        })
    matrix.append({
        "file": file, "sha256": candidate["sha256"],
        "qualification_chain": chains.get(file),
        "historical_static_consumers": static_in[file],
        "historical_outgoing_edges": outgoing[file],
        "literal_consumers": literal_in[file],
        "directory_consumers": candidate["directory_reference_sources"],
        "unresolved_or_context_dependent_references": unresolved[file],
        "computed_reference_disposition": (
            "Local expressions listed where found; repository-wide computed/manual/external references not proven absent. "
            "Native alias map and computed migration selection remain qualification dependencies."),
        "replacement_candidates": pairings,
        "evidence_retention": "Retain original path/hash and all referring evidence; no approved replacement qualification/evidence contract supplied",
        "retirement": "RETAIN: not proven obsolete or fully replaced; frozen source has no deletion approval",
    })
record("HISTORICAL_CANDIDATE_MATRIX.json", matrix)
reached = [row for row in matrix if row["qualification_chain"]]
record("HISTORICAL_DRIVER_42.json", reached)
fixture = prefix + "artifacts/api-server/src/test/phase1Harness.ts"
record("HISTORICAL_TS2578_DEPENDENCY.json", {
    "location": fixture + ":13", "chain": chains.get(fixture),
    "annotation": "// @ts-expect-error pg has no package-local declaration in this fixture.",
    "source_unchanged": git("diff", development, "HEAD", "--", fixture) == b"",
    "runtime_alias_map": "docs/health-v9-native-qualification/native.vitest.config.ts",
    "computed_migration_loader": "docs/health-v9-native-qualification/extended-fixture.ts:25-26",
    "computed_migrations": [{
        "path": prefix + "lib/db/migrations/" + name,
        "sha256": digest((ROOT / (prefix + "lib/db/migrations/" + name)).read_bytes()),
    } for name in ["0064_health_identity_format_additive.sql", "0065_health_identity_format_cutover.sql"]],
    "disposition": "RETAIN: real qualification dependency; historical TS2578 remains visible; no annotation suppression or frozen edit",
})
preserved = []
for row in json.loads((OLD / "ACCOUNT_DELETION_PRESERVATION.json").read_text())["sources"]:
    preserved.append({"path": row["path"], "expected": row["sha256"],
                      "unchanged": digest((ROOT / row["path"]).read_bytes()) == row["sha256"]})
assert all(row["unchanged"] for row in preserved)
record("ACCOUNT_DELETION_BINDINGS.json", preserved)
save("SUPPORT_CASE_UNCHANGED.md", (ROOT / "docs/engineering/GIT_WRITE_SUPPORT_CASE.md").read_bytes())
save("ORIGINAL_GIT_WRITE_REFUSAL.txt", (OLD / "prior/git-write-refusal.txt").read_bytes())
for source, destination in [
    (HEALTH / "current-typecheck.log", "prior/current-typecheck.log"),
    (OLD / "historical-typecheck.log", "prior/historical-typecheck.log"),
    (HEALTH / "focused-integration.log", "prior/focused-integration.log"),
    (HEALTH / "integration-receipt.json", "prior/integration-receipt.json"),
    (HEALTH / "CONTENTION_WITNESSES.json", "prior/CONTENTION_WITNESSES.json"),
    (OLD / "prior/deletion-56-receipt.json", "prior/deletion-56-receipt.json"),
    (OLD / "prior/mobile-and-tooling-receipts.json", "prior/mobile-and-tooling-receipts.json"),
]:
    save(destination, source.read_bytes())
record("HISTORICAL_SUMMARY.json", {
    "candidates": len(matrix), "driver_reachable": len(reached),
    "not_driver_reachable": len(matrix) - len(reached),
    "candidate_own_unresolved_reference_count": sum(len(row["unresolved_or_context_dependent_references"]) for row in matrix),
    "repository_context_dependent_reference_count": len(graph["unresolved"]),
    "retired": [], "qualified_replacements": [],
    "qualification_driver_chain_to_fixture": chains.get(fixture),
    "static_graph_limit": "Does not prove computed/manual/external references absent; no execution performed",
})
save("DIFF_CHECK.log", subprocess.check_output(G + ["diff", "--check"]))
after_refs = git("ls-remote", "--symref", "origin", "HEAD", "refs/heads/main",
                 "refs/heads/chore/dev-workspace-auth-hardening")
save("REMOTE_REFS_AFTER.txt", after_refs)
assert refs == after_refs
after = state()
assert before == after
record("PRESERVATION.json", {
    "before": before, "after": after, "identical": True,
    "remote_refs_unchanged": True, "source_changes": [],
    "staging_commits_pushes_fetches_actions_dispatches": 0,
    "tests_rerun": [], "support_submitted": False,
    "supported_agent_git_write_restoration": "NOT ESTABLISHED; rejected operation not retried",
    "native_qualification": "BLOCKED / NOT RUN", "U2": "OPEN",
    "U3": "NOT ACTIVATED", "U4": "NOT ACTIVATED",
})
print(json.dumps({"outgoing": commits, "candidates": len(matrix),
                  "driver_reachable": len(reached), "preservation": "EXACT"}, indent=2))
