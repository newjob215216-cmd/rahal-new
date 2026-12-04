"""Read Actions data using the active gh session; never disclose its credentials."""
import io
import json
import re
import stat
import subprocess
from pathlib import Path
import zipfile

from triage import MAX_JSON, MAX_LOG, RECEIPT

REPOSITORY = "newjob215216-cmd/rahal"
WORKFLOW = "RAHAL Development CI"
WORKFLOW_PATH = ".github/workflows/rahal-post-push.yml"
SHA = re.compile(r"[0-9a-f]{40}")
DIGEST = re.compile(r"[0-9a-f]{64}")
MAX_ARCHIVE = 64 * 1024 * 1024
MAX_EXPANDED = 320 * 1024 * 1024
RAW_ENTRY = re.compile(
    r"(?:(?:install|fast|component|integration)-\d+\.(?:json|log)|"
    r"(?:install|fast|component|integration)-selection\.json|component-blocked-\d+\.json|"
    r"source-manifest(?:-command|-verification)?\.(?:json|log)|"
    r"tooling-identity\.json|failure-summary\.json|formatting-availability\.json|"
    r"triage-packet\.json|triage-report\.md|triage-error\.json|SHA256SUMS)"
)
REPORT_ENTRY = re.compile(r"post-push-review\.(?:md|json)|SHA256SUMS")


class EvidenceError(RuntimeError):
    pass


def api(path, *, binary=False, timeout=25):
    if not path.startswith(f"repos/{REPOSITORY}/"):
        raise EvidenceError("Only the approved repository API is permitted")
    try:
        result = subprocess.run(["gh", "api", "--method", "GET", path],
                                capture_output=True, timeout=timeout, check=False)
    except (OSError, subprocess.TimeoutExpired) as error:
        raise EvidenceError("GitHub CLI unavailable or request timed out") from error
    if result.returncode:
        status = re.search(rb"HTTP (\d{3})", result.stderr)
        code = status.group(1).decode("ascii") if status else "not returned"
        needed = " (Actions: read for runs, jobs and artifacts)" if "/actions/" in path else ""
        raise EvidenceError(f"GitHub read failed; HTTP {code}{needed}")
    if len(result.stdout) > (MAX_ARCHIVE if binary else MAX_JSON):
        raise EvidenceError("GitHub response exceeds the evidence limit")
    if binary:
        return result.stdout
    try:
        value = json.loads(result.stdout)
    except (ValueError, UnicodeError) as error:
        raise EvidenceError("GitHub response is not valid JSON") from error
    if not isinstance(value, dict):
        raise EvidenceError("Unexpected GitHub API response")
    return value


def ref(branch):
    value = api(f"repos/{REPOSITORY}/git/ref/heads/{branch}").get("object", {})
    if value.get("type") != "commit" or not SHA.fullmatch(str(value.get("sha"))):
        raise EvidenceError("Remote branch has no verified commit identity")
    return value["sha"]


def collection(path, key, *, cap=100):
    data = api(f"repos/{REPOSITORY}/{path}")
    objects = data.get(key)
    if not isinstance(objects, list) or len(objects) > cap or data.get("total_count") != len(objects):
        raise EvidenceError(f"Incomplete GitHub {key} page")
    if any(not isinstance(item, dict) for item in objects):
        raise EvidenceError(f"Invalid GitHub {key} metadata")
    return objects


def artifact_index(run_id):
    return collection(f"actions/runs/{run_id}/artifacts?per_page=100", "artifacts")


def worker_jobs(run_id, attempt, sha, phases):
    """Return evidence for completed reusable workers, not the aggregator itself."""
    rows = collection(f"actions/runs/{run_id}/attempts/{attempt}/jobs?per_page=100", "jobs")
    workers = {}
    ids = set()
    for row in rows:
        name = row.get("name")
        if not isinstance(name, str):
            raise EvidenceError("Invalid GitHub job name")
        phase = next((item for item in phases if name.lower() in {item, f"{item} / {item}"}), None)
        if phase is None:
            continue
        if (phase in workers or row.get("head_sha") != sha or row.get("run_attempt") != int(attempt)
                or row.get("run_id") != int(run_id) or row.get("status") != "completed"
                or type(row.get("id")) is not int or row["id"] <= 0 or row["id"] in ids):
            raise EvidenceError("Worker metadata is not unique, completed and bound to this commit/attempt")
        ids.add(row["id"])
        workers[phase] = {"id": row["id"], "name": name, "conclusion": row.get("conclusion")}
    return workers


def extract(archive, destination, allowed=RAW_ENTRY):
    """Flat allowlisted data only, with per-entry and expanded size limits."""
    destination = Path(destination)
    if any(p.is_symlink() for p in (destination, *destination.parents)):
        raise EvidenceError("Symlinked evidence output")
    with zipfile.ZipFile(io.BytesIO(archive)) as src:
        items = src.infolist()
        names = [item.filename for item in items]
        if not names or len(names) != len(set(names)) or len(names) > 100:
            raise EvidenceError("Duplicate, empty or oversized archive inventory")
        if sum(item.file_size for item in items) > MAX_EXPANDED:
            raise EvidenceError("Expanded archive exceeds limit")
        for item in items:
            if (not allowed.fullmatch(item.filename) or item.is_dir() or item.flag_bits & 1 or
                    stat.S_ISLNK(item.external_attr >> 16) or
                    item.file_size > (MAX_LOG if item.filename.endswith(".log") else MAX_JSON)):
                raise EvidenceError("Unsafe or oversized artifact entry")
        destination.mkdir()
        for item in items:
            (destination / item.filename).write_bytes(src.read(item))


def download(named, index, destination, allowed=RAW_ENTRY):
    found = [item for item in index if item.get("name") == named]
    if len(found) != 1 or found[0].get("expired") is not False:
        raise EvidenceError("Expected current-attempt artifact is missing, expired or ambiguous")
    item = found[0]
    if (type(item.get("id")) is not int or item["id"] <= 0 or
            type(item.get("size_in_bytes")) is not int or not 0 < item["size_in_bytes"] <= MAX_ARCHIVE):
        raise EvidenceError("Artifact metadata invalid or over the download limit")
    archive = api(f"repos/{REPOSITORY}/actions/artifacts/{item['id']}/zip", binary=True, timeout=30)
    # GitHub exposes the SHA-256 of the presigned ZIP response on v4 uploads.
    published = item.get("digest")
    if published is not None:
        import hashlib
        if published != "sha256:" + hashlib.sha256(archive).hexdigest():
            raise EvidenceError("GitHub artifact digest mismatch")
    destination.with_suffix(".zip").open("xb").close()
    destination.with_suffix(".zip").write_bytes(archive)
    extract(archive, destination, allowed)
    return item["id"]


def raw_name(job, run_id, attempt):
    return f"rahal-{WORKFLOW}-{job}-{run_id}-{attempt}"


def report_name(run_id, attempt):
    return f"rahal-post-push-review-{run_id}-{attempt}"
