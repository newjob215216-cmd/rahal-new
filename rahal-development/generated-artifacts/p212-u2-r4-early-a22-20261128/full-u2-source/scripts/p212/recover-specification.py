"""Read-only exact-byte recovery; never reconstruct a missing specification."""
import hashlib
import json
import pathlib
import subprocess
import tarfile
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
EXPECTED = "9d5bf9466dc4c408075203d7b03f83fe1ddd41b8499f30e6e38202007af75fd9"
NAME = "0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_1793651342743.md"


def recover():
    matches, counts = [], {"workspaceCandidates": 0, "gitBlobs": 0, "archiveMembers": 0}
    errors = []
    # Do not traverse dependency stores, credentials, or application databases.
    excluded = {".git", "node_modules", ".cache", ".local", ".agents"}
    candidates = []
    def visit(directory):
        for p in directory.iterdir():
            if p.is_symlink():
                continue
            if p.is_dir():
                if p.name not in excluded:
                    visit(p)
            elif p.suffix in {".md", ".txt"} and p.stat().st_size >= 20492:
                candidates.append(p)
    visit(ROOT)
    for p in candidates:
        counts["workspaceCandidates"] += 1
        if hashlib.sha256(p.read_bytes()).hexdigest() == EXPECTED:
            matches.append({"kind": "workspace", "path": str(p.relative_to(ROOT))})
    # Includes reachable, reflog-only, and unreachable objects. Only sufficiently
    # large text-size blobs can contain the three documented raw editions.
    rows = subprocess.check_output(
        ["git", "cat-file", "--batch-all-objects", "--batch-check=%(objectname) %(objecttype) %(objectsize)"],
        cwd=ROOT, text=True).splitlines()
    proc = subprocess.Popen(["git", "cat-file", "--batch"], cwd=ROOT,
                            stdin=subprocess.PIPE, stdout=subprocess.PIPE)
    try:
        for row in rows:
            oid, kind, size = row.split()
            if kind != "blob" or int(size) < 20492:
                continue
            proc.stdin.write((oid + "\n").encode())
            proc.stdin.flush()
            header = proc.stdout.readline().split()
            remaining, digest = int(header[2]), hashlib.sha256()
            while remaining:
                chunk = proc.stdout.read(min(remaining, 1048576))
                if not chunk:
                    raise RuntimeError("Truncated Git object")
                digest.update(chunk)
                remaining -= len(chunk)
            assert proc.stdout.read(1) == b"\n"
            counts["gitBlobs"] += 1
            if digest.hexdigest() == EXPECTED:
                matches.append({"kind": "git-object", "oid": oid})
    finally:
        proc.stdin.close()
        proc.wait(timeout=10)
    for archive in ROOT.rglob("*.tar.gz"):
        if any(part in excluded for part in archive.relative_to(ROOT).parts):
            continue
        try:
            with tarfile.open(archive) as tar:
                for entry in tar:
                    if not entry.isfile() or entry.size < 20492 or not entry.name.endswith((".md", ".txt")):
                        continue
                    counts["archiveMembers"] += 1
                    with tar.extractfile(entry) as stream:
                        digest = hashlib.file_digest(stream, "sha256").hexdigest()
                    if digest == EXPECTED:
                        matches.append({"kind": "archive", "archive": str(archive.relative_to(ROOT)), "member": entry.name})
        except tarfile.TarError as error:
            errors.append({"archive": str(archive.relative_to(ROOT)), "error": type(error).__name__})
    for archive in ROOT.rglob("*.zip"):
        if any(part in excluded for part in archive.relative_to(ROOT).parts):
            continue
        try:
            with zipfile.ZipFile(archive) as bundle:
                for entry in bundle.infolist():
                    if entry.is_dir() or entry.file_size < 20492 or not entry.filename.endswith((".md", ".txt")):
                        continue
                    counts["archiveMembers"] += 1
                    with bundle.open(entry) as stream:
                        digest = hashlib.file_digest(stream, "sha256").hexdigest()
                    if digest == EXPECTED:
                        matches.append({"kind": "archive", "archive": str(archive.relative_to(ROOT)), "member": entry.filename})
        except zipfile.BadZipFile as error:
            errors.append({"archive": str(archive.relative_to(ROOT)), "error": type(error).__name__})
    return {"expectedName": NAME, "expectedSHA256": EXPECTED, "matches": matches,
            "searched": counts, "archiveErrors": errors,
            "status": "EXACT_BYTES_FOUND" if matches else "BLOCKED_ORIGINAL_NOT_FOUND",
            "reconstructed": False}


if __name__ == "__main__":
    print(json.dumps(recover(), indent=2))
