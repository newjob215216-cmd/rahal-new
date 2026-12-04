"""Acquire missing compile headers from the previously authenticated Node source
archive, not from an arbitrary system SQLite. No installation/configuration.
"""
import hashlib
import json
import pathlib
import subprocess
import tarfile
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
OLD = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier"
OUT = ROOT / "generated-artifacts/p212-a34/sqlite-sdk"
OUT.mkdir(parents=True, exist_ok=False)
MANIFEST_SHA = "9b0d4aa4d20a4f1afaf2cdcf99175ad90d1856d24c7d31dc46f72369b73e2d35"
SOURCE_SHA = "263f639ecfa7a17b49438d76cdbf9aff73179e3c7cb789da69b900718427fa2e"
manifest = (OLD / "SHASUMS256.txt").read_bytes()
prior = json.loads((OLD / "recovery.json").read_text())
if hashlib.sha256(manifest).hexdigest() != MANIFEST_SHA or not prior["signedManifestVerified"]:
    raise RuntimeError("PRIOR_AUTHENTICATED_MANIFEST_NOT_PRESERVED")
if (SOURCE_SHA + "  node-v26.13.0.tar.xz").encode() not in manifest.splitlines():
    raise RuntimeError("SOURCE_ARCHIVE_NOT_IN_AUTHENTICATED_MANIFEST")
url = "https://nodejs.org/download/release/v26.13.0/node-v26.13.0.tar.xz"
archive = OUT / "node-v26.13.0.tar.xz"
h, total = hashlib.sha256(), 0
with urllib.request.urlopen(url, timeout=60) as response, archive.open("xb") as target:
    while True:
        chunk = response.read(1048576)
        if not chunk:
            break
        total += len(chunk)
        if total > 262144000:
            raise RuntimeError("SOURCE_ARCHIVE_BYTE_LIMIT")
        h.update(chunk); target.write(chunk)
other = subprocess.run(["sha256sum", str(archive)], capture_output=True, text=True, check=True).stdout.split()[0]
if h.hexdigest() != SOURCE_SHA or other != SOURCE_SHA:
    raise RuntimeError("SOURCE_ARCHIVE_DIGEST_MISMATCH")
headers = {}
with tarfile.open(archive, "r:xz") as tar:
    for name in ["sqlite3.h", "sqlite3ext.h"]:
        member = tar.getmember("node-v26.13.0/deps/sqlite/" + name)
        if not member.isfile() or member.size > 2097152:
            raise RuntimeError("SQLITE_HEADER_TYPE_OR_SIZE")
        stream = tar.extractfile(member)
        if stream is None:
            raise RuntimeError("SQLITE_HEADER_NOT_REGULAR")
        data = stream.read()
        (OUT / name).write_bytes(data); headers[name] = hashlib.sha256(data).hexdigest()
header = (OUT / "sqlite3.h").read_text()
if '#define SQLITE_VERSION        "3.54.0"' not in header or "SQLITE_LIMIT_SCHEMA" not in header or "2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3" not in header:
    raise RuntimeError("MATCHING_SQLITE_354_SOURCE_ID_OR_LIMIT_NOT_FOUND")
receipt = {"url": url, "archiveSHA256": SOURCE_SHA, "sha256sum": other,
           "authenticatedManifestSHA256": MANIFEST_SHA, "headers": headers,
           "purpose": "A34 native reader compile only", "installed": False}
(OUT / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
print(json.dumps(receipt))
