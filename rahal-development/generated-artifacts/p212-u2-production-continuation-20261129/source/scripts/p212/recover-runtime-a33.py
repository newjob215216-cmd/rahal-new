"""Private official runtime recovery; never changes project/system Node.
Trust is anchored to the release-key fingerprints in Node's upstream README.
Downloaded bytes are not executable until signature and digest checks succeed.
"""
import glob
import hashlib
import json
import os
import pathlib
import re
import shutil
import stat
import subprocess
import sys
import tarfile
import tempfile
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "generated-artifacts/p212-a33" / (sys.argv[1] if len(sys.argv) > 1 else "runtime-recovery")
if OUT.parent != ROOT / "generated-artifacts/p212-a33":
    raise ValueError("PRIVATE_RECOVERY_DESTINATION")
# Owner explicitly approved this verified official executable after reviewing
# A33's conflicting literal. No production approval implied.
NODE_SHA = "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"
ARCHIVE_SHA = "d28a96af6c38596f6d9d97c0ee531c13d238d757742387d1928de822d959e997"
SUPPORT_SHA = "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"
SUPPORT_PATH = pathlib.Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
ENV = {"PATH": os.environ["PATH"], "HOME": str(OUT)}
BASE = "https://nodejs.org/download/release/v26.13.0/"
receipt = {"scope": "PRIVATE_QUALIFICATION_RUNTIME_NOT_PRODUCTION_SELECTION",
           "expectedNodeSHA256": NODE_SHA, "expectedSupportSHA256": SUPPORT_SHA,
           "executableAuthority": "OWNER_APPROVED_VERIFIED_OFFICIAL_EXECUTABLE",
           "supportAuthority": "OWNER_CORRECTED_A33_TO_CANONICAL_FROZEN_SPECIFICATION",
           "commands": [], "downloads": [], "status": "REFUSED"}


def sha(path):
    with open(path, "rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def fetch(url, name, limit):
    target = OUT / name
    with urllib.request.urlopen(url, timeout=40) as response, target.open("xb") as output:
        total = 0
        while chunk := response.read(65536):
            total += len(chunk)
            if total > limit:
                raise RuntimeError("DOWNLOAD_BOUND")
            output.write(chunk)
    receipt["downloads"].append({"url": url, "path": str(target.relative_to(ROOT)), "sha256": sha(target)})
    return target


def run(command, env=None):
    result = subprocess.run(list(map(str, command)), env=ENV if env is None else env,
                            capture_output=True, text=True, timeout=60)
    receipt["commands"].append({"command": list(map(str, command)), "exitCode": result.returncode,
                                "stdout": result.stdout, "stderr": result.stderr})
    return result


def extract(archive, parent):
    # No links, devices or path traversal. Extraction occurs only after verification.
    parent.mkdir(mode=0o700)
    with tarfile.open(archive) as tar:
        for member in tar.getmembers():
            path = pathlib.PurePosixPath(member.name)
            if path.is_absolute() or ".." in path.parts or not (member.isfile() or member.isdir() or member.issym()):
                raise RuntimeError("UNSAFE_ARCHIVE_MEMBER")
            if member.issym():
                # Official npm links are not needed for Node qualification.
                continue
            destination = parent / path
            if member.isdir():
                destination.mkdir(parents=True, exist_ok=True, mode=0o700)
            else:
                destination.parent.mkdir(parents=True, exist_ok=True)
                with destination.open("xb") as output:
                    shutil.copyfileobj(tar.extractfile(member), output)
                destination.chmod(0o500 if member.mode & 0o111 else 0o400)
    for directory, _, _ in os.walk(parent, topdown=False):
        pathlib.Path(directory).chmod(0o500)


def main():
    OUT.mkdir(parents=True, exist_ok=False)
    sums = fetch(BASE + "SHASUMS256.txt", "SHASUMS256.txt", 65536)
    signature = fetch(BASE + "SHASUMS256.txt.sig", "SHASUMS256.txt.sig", 65536)
    readme = fetch("https://raw.githubusercontent.com/nodejs/node/main/README.md", "upstream-README.md", 262144)
    trusted = set(re.findall(r"[A-F0-9]{40}", readme.read_text()))
    if not trusted:
        raise RuntimeError("NO_UPSTREAM_RELEASE_KEY_FINGERPRINTS")
    gpgs = sorted(glob.glob("/nix/store/*gnupg*/bin/gpg"))
    gpg = shutil.which("gpg") or (gpgs[-1] if gpgs else None)
    if not gpg:
        raise RuntimeError("NO_GPG_VERIFIER")
    home = OUT / "gnupg"
    home.mkdir(mode=0o700)
    args = [gpg, "--homedir", home, "--batch", "--no-auto-key-retrieve"]
    packets = run([*args, "--list-packets", signature])
    issuers = set(re.findall(r"issuer fpr v\d+ ([A-F0-9]{40})", packets.stdout + packets.stderr))
    signer = next(iter(issuers & trusted), None)
    receipt.update(trustedReleaseFingerprints=sorted(trusted), signatureIssuers=sorted(issuers))
    if not signer:
        raise RuntimeError("SIGNER_NOT_IN_UPSTREAM_TRUSTED_RELEASE_KEYS")
    key = fetch("https://keys.openpgp.org/vks/v1/by-fingerprint/" + signer, "release-key.asc", 262144)
    keyring = OUT / "release-key.gpg"
    if run([*args, "--dearmor", "--output", keyring, key]).returncode:
        raise RuntimeError("KEY_DEARMOR_FAILED")
    # Verification needs public keys only; never start an agent or keyserver.
    verified = run(["gpgv", "--homedir", home, "--keyring", keyring, "--status-fd=1", signature, sums])
    if verified.returncode or not re.search(r"\[GNUPG:\] VALIDSIG " + signer, verified.stdout):
        raise RuntimeError("SIGNED_MANIFEST_NOT_VERIFIED")
    receipt["signedManifestVerified"] = True
    lines = dict((name, digest) for digest, name in (line.split() for line in sums.read_text().splitlines()))
    if lines.get("node-v26.13.0-linux-x64.tar.xz") != ARCHIVE_SHA:
        raise RuntimeError("OFFICIAL_ARCHIVE_DIGEST_DIFFERS_FROM_APPROVED")
    archive = fetch(BASE + "node-v26.13.0-linux-x64.tar.xz", "node-v26.13.0-linux-x64.tar.xz", 100_000_000)
    if sha(archive) != ARCHIVE_SHA:
        raise RuntimeError("ARCHIVE_DIGEST_MISMATCH")
    headers = fetch(BASE + "node-v26.13.0-headers.tar.xz", "node-v26.13.0-headers.tar.xz", 30_000_000)
    if sha(headers) != lines.get(headers.name):
        raise RuntimeError("HEADER_DIGEST_MISMATCH")
    extract(archive, OUT / "runtime")
    extract(headers, OUT / "headers")
    node = OUT / "runtime/node-v26.13.0-linux-x64/bin/node"
    receipt["actualNodeSHA256"] = sha(node)
    receipt["runtimePath"] = str(node.relative_to(ROOT))
    if sha(node) != NODE_SHA:
        raise RuntimeError("EXTRACTED_EXECUTABLE_DIFFERS_FROM_APPROVED")
    inspect_runtime(node)


def verify_file(path, expected, kind):
    """Python hashlib and coreutils sha256sum must agree with the approved pin."""
    resolved = path.resolve(strict=True)
    before = resolved.stat()
    if not stat.S_ISREG(before.st_mode):
        raise RuntimeError(kind + "_NOT_REGULAR")
    python_sha = sha(path)
    tool = run(["sha256sum", "--", path])
    tool_sha = tool.stdout.split()[0] if tool.returncode == 0 and tool.stdout.split() else None
    after = resolved.stat()
    if path.resolve(strict=True) != resolved or (
        before.st_dev, before.st_ino, before.st_size, before.st_mtime_ns, before.st_ctime_ns
    ) != (after.st_dev, after.st_ino, after.st_size, after.st_mtime_ns, after.st_ctime_ns):
        raise RuntimeError(kind + "_IDENTITY_CHANGED")
    if python_sha != expected or tool_sha != expected:
        raise RuntimeError(kind + "_DIGEST_MISMATCH")
    return {"path": str(path), "resolvedPath": str(resolved), "pythonHashlibSHA256": python_sha,
            "coreutilsSHA256": tool_sha, "device": before.st_dev, "inode": before.st_ino,
            "bytes": before.st_size, "mode": oct(stat.S_IMODE(before.st_mode))}


def inspect_runtime(node):
    # Neither Node nor ldd is executed before BOTH exact identities pass.
    receipt["beforeQualification"] = {
        "node": verify_file(node, NODE_SHA, "NODE"),
        "support": verify_file(SUPPORT_PATH, SUPPORT_SHA, "SUPPORT"),
    }
    for kind, path in [("node", node), ("support", SUPPORT_PATH)]:
        elf = run(["readelf", "-h", "-l", "-n", "-d", path])
        if elf.returncode or not re.search(r"Class:\s+ELF64", elf.stdout) or not re.search(r"Machine:\s+.*X86-64", elf.stdout):
            raise RuntimeError(kind.upper() + "_ELF_IDENTITY")
        receipt[kind + "ELF"] = elf.stdout
    native = ROOT / "generated-artifacts/p212-a33/native"
    build = json.loads((native / "receipt.json").read_text())
    addon = native / "address.node"
    if sha(addon) != build["binarySHA256"] or sha(ROOT / "artifacts/rahal/lib/rawEvidence/persistence/inspectionAddressSpace.node.c") != build["sourceSHA256"]:
        raise RuntimeError("NAPI_BUILD_SOURCE_OR_BINARY_CHANGED")
    headers = ROOT / build["headerPath"]
    for name, expected in build["headers"].items():
        if sha(headers / name) != expected:
            raise RuntimeError("NAPI_HEADER_IDENTITY_CHANGED")
    receipt["napiBuildBinding"] = {"retainedReceipt": str((native / "receipt.json").relative_to(ROOT)),
                                  "receiptSHA256": sha(native / "receipt.json"),
                                  "binarySHA256": sha(addon), "headersArchiveSHA256": build["headersArchiveSHA256"],
                                  "buildCommands": build["commands"]}
    temp = pathlib.Path(tempfile.mkdtemp(prefix="rahal-p212-"))
    if temp.resolve() != temp or temp.parent != pathlib.Path("/tmp"):
        raise RuntimeError("PRIVATE_TEMP_ROOT_REQUIRED")
    runtime_env = {**ENV, "LD_LIBRARY_PATH": str(SUPPORT_PATH.parent),
                   "TMPDIR": str(temp), "TMP": str(temp), "TEMP": str(temp),
                   "RAHAL_P212_TEST_ROOT": str(temp)}
    receipt["commandScopedEnvironment"] = runtime_env
    receipt["scopeNotice"] = "Private SQLite identity fixture and N-API load only; not full Owner, R3/R4/R5 or U2 acceptance"
    probe_source = ROOT / "scripts/p212/runtime-qualification-a33.mjs"
    receipt["qualificationSourceSHA256"] = sha(probe_source)
    try:
        probe = run([node, probe_source, SUPPORT_PATH, addon], env=runtime_env)
        receipt["probeExitCode"] = probe.returncode
        try:
            receipt["identity"] = json.loads(probe.stdout)
        except json.JSONDecodeError:
            raise RuntimeError("QUALIFICATION_RECEIPT_INVALID")
        if probe.returncode or receipt["identity"].get("status") != "VERIFIED_RUNTIME_COMPATIBILITY_ONLY":
            raise RuntimeError("RUNTIME_COMPATIBILITY_CHECK_FAILED")
        receipt["status"] = "RUNTIME_IDENTITY_VERIFIED_NOT_U2_QUALIFIED"
    finally:
        receipt["afterQualification"] = {
            "node": verify_file(node, NODE_SHA, "NODE"),
            "support": verify_file(SUPPORT_PATH, SUPPORT_SHA, "SUPPORT"),
        }


def resume_retained():
    """Reverify retained signed artifacts; no redownload or receipt mutation."""
    OUT.mkdir(parents=True, exist_ok=False)
    prior = ROOT / "generated-artifacts/p212-a33/runtime-recovery-public-verifier"
    receipt["retainedEvidence"] = {
        "path": str(prior.relative_to(ROOT)), "receiptSHA256": sha(prior / "recovery.json")
    }
    # A single release key was independently trusted during the prior recovery.
    # Keep the actual fingerprint explicit rather than trusting a recorded PASS.
    signer = "C82FA3AE1CBEDC6BE46B9360C43CEC45C17AB93C"
    home = OUT / "gnupg"
    home.mkdir(mode=0o700)
    verified = run(["gpgv", "--homedir", home, "--keyring", prior / "release-key.gpg",
                    "--status-fd=1", prior / "SHASUMS256.txt.sig", prior / "SHASUMS256.txt"])
    if verified.returncode or not re.search(r"\[GNUPG:\] VALIDSIG " + signer, verified.stdout):
        raise RuntimeError("RETAINED_SIGNED_MANIFEST_NOT_VERIFIED")
    receipt["signedManifestVerified"] = True
    lines = dict((name, digest) for digest, name in
                 (line.split() for line in (prior / "SHASUMS256.txt").read_text().splitlines()))
    archive = prior / "node-v26.13.0-linux-x64.tar.xz"
    headers = prior / "node-v26.13.0-headers.tar.xz"
    if lines.get(archive.name) != ARCHIVE_SHA or sha(archive) != ARCHIVE_SHA:
        raise RuntimeError("RETAINED_ARCHIVE_DIGEST_MISMATCH")
    if sha(headers) != lines.get(headers.name):
        raise RuntimeError("RETAINED_HEADERS_DIGEST_MISMATCH")
    receipt["verifiedArchiveSHA256"] = sha(archive)
    receipt["verifiedHeadersSHA256"] = sha(headers)
    member_name = "node-v26.13.0-linux-x64/bin/node"
    with tarfile.open(archive) as tar:
        member = tar.getmember(member_name)
        if not member.isfile():
            raise RuntimeError("ARCHIVE_EXECUTABLE_NOT_REGULAR")
        with tar.extractfile(member) as stream:
            embedded_sha = hashlib.file_digest(stream, "sha256").hexdigest()
    node = prior / "runtime" / member_name
    receipt.update(archiveExecutableSHA256=embedded_sha, actualNodeSHA256=sha(node),
                   runtimePath=str(node.relative_to(ROOT)))
    if embedded_sha != NODE_SHA or sha(node) != NODE_SHA:
        raise RuntimeError("OWNER_APPROVED_EXECUTABLE_MISMATCH")
    receipt["executableIdentityVerified"] = True
    inspect_runtime(node)


if __name__ == "__main__":
    try:
        if "--resume" in sys.argv:
            resume_retained()
        else:
            main()
    except Exception as error:
        receipt["status"] = "REFUSED"
        receipt["blocker"] = str(error)
    finally:
        # Historical receipts are immutable; this destination must be new.
        with (OUT / "recovery.json").open("x") as output:
            json.dump(receipt, output, indent=2)
        print(json.dumps({"status": receipt["status"], "blocker": receipt.get("blocker"),
                          "receipt": str((OUT / "recovery.json").relative_to(ROOT))}))
    raise SystemExit(0 if receipt["status"] == "RUNTIME_IDENTITY_VERIFIED_NOT_U2_QUALIFIED" else 2)
