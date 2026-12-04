#!/usr/bin/env python3
"""Create/verify scoped RAHAL working snapshots without Git writes or network I/O."""
from __future__ import annotations

import argparse
import fnmatch
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import stat
import subprocess
import sys
from datetime import datetime, timezone
from urllib.parse import urlsplit, urlunsplit

FORMAT = "rahal-working-snapshot-sha256-v2"
GIT = ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
       "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false"]
EXCLUDED_DIRS = {".git", "node_modules", "generated-artifacts", "attached_assets",
                 "__pycache__", ".venv", ".expo"}
SENSITIVE_NAMES = {".env", ".npmrc", ".pypirc", ".netrc", "credentials",
                   "credentials.json", "secrets.json", "id_rsa", "id_ed25519"}
SENSITIVE_GLOBS = (".env.*", "*.pem", "*.key", "*.p12", "*.pfx", "*.keystore",
                   "*.db", "*.db-wal", "*.db-shm", "*.sqlite", "*.sqlite3",
                   "*.sqlite-wal", "*.sqlite-shm", "*.sqlite3-wal", "*.sqlite3-shm")
MAX_FILE = 64 * 1024 * 1024
MAX_TOTAL = 256 * 1024 * 1024


def git(root: Path, *args: str) -> bytes:
    # Preserve the ordinary workspace environment and inherited write guards.
    result = subprocess.run(GIT + list(args), cwd=root, stdout=subprocess.PIPE,
                            stderr=subprocess.PIPE, check=False)
    if result.returncode:
        # Never echo stderr: Git may include credential-bearing remote URLs.
        raise RuntimeError(f"Read-only Git command refused ({args[0]}, exit {result.returncode})")
    return result.stdout


def text(root: Path, *args: str) -> str:
    return git(root, *args).decode("utf-8", errors="surrogateescape").strip()


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def safe_remote(value: str) -> str:
    """Retain repository identity; never return userinfo, query or fragment."""
    if "://" in value:
        try:
            parts = urlsplit(value)
            host = parts.hostname
            if not host:
                return "[redacted-unrecognized-remote]"
            if ":" in host:
                host = f"[{host}]"
            port = f":{parts.port}" if parts.port else ""
            return urlunsplit((parts.scheme, host + port, parts.path, "", ""))
        except ValueError:
            return "[redacted-unrecognized-remote]"
    if "@" in value and ":" in value.split("@", 1)[-1]:
        return value.rsplit("@", 1)[-1].split("?", 1)[0].split("#", 1)[0]
    # Local/unknown remote formats are not needed to prove a hosted repository.
    return "[local-or-unrecognized-remote-redacted]"


def identity(root: Path) -> dict:
    head = text(root, "rev-parse", "HEAD")
    index = Path(text(root, "rev-parse", "--git-path", "index"))
    if not index.is_absolute():
        index = root / index
    if index.is_symlink() or not index.is_file():
        raise RuntimeError("Missing or symlinked Git index")
    remotes = {}
    for name in text(root, "remote").splitlines():
        remotes[name] = {
            "fetch": [safe_remote(v) for v in text(root, "remote", "get-url", "--all", name).splitlines()],
            "push": [safe_remote(v) for v in text(root, "remote", "get-url", "--push", "--all", name).splitlines()],
        }
    return {
        "repository_root": str(root),
        "branch": text(root, "rev-parse", "--abbrev-ref", "HEAD"),
        "head_commit": head,
        "head_tree": text(root, "rev-parse", "HEAD^{tree}"),
        "index_sha256": digest(index.read_bytes()),
        "remotes_redacted": remotes,
        "working_tree_status_porcelain": git(root, "status", "--porcelain=v1", "-z").decode(
            "utf-8", errors="surrogateescape"),
    }


def excluded_reason(name: str) -> str | None:
    parts = PurePosixPath(name).parts
    if any(p in EXCLUDED_DIRS for p in parts):
        return "generated/dependency/upload/Git directory"
    if any(p.lower() in SENSITIVE_NAMES or
           any(fnmatch.fnmatchcase(p.lower(), pat) for pat in SENSITIVE_GLOBS)
           for p in parts):
        return "credential filename policy; content not read"
    return None


def checked_path(root: Path, name: str) -> Path:
    p = PurePosixPath(name)
    if p.is_absolute() or not p.parts or ".." in p.parts:
        raise RuntimeError("Unsafe source path")
    current = root
    for part in p.parts[:-1]:
        current /= part
        if current.is_symlink():
            raise RuntimeError(f"Symlinked source parent refused: {name}")
    return root / name


def source_entry(path: Path) -> dict:
    before = path.lstat()
    mode = stat.S_IMODE(before.st_mode)
    if stat.S_ISLNK(before.st_mode):
        data = os.readlink(path).encode("utf-8", errors="surrogateescape")
        kind = "symlink"
    elif stat.S_ISREG(before.st_mode):
        if before.st_size > MAX_FILE:
            raise RuntimeError(f"Source exceeds per-file budget: {path.name}")
        fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
        with os.fdopen(fd, "rb") as stream:
            opened = os.fstat(stream.fileno())
            if not stat.S_ISREG(opened.st_mode) or (
                    opened.st_dev, opened.st_ino) != (before.st_dev, before.st_ino):
                raise RuntimeError("Source changed while opening")
            data = stream.read(MAX_FILE + 1)
        if len(data) > MAX_FILE:
            raise RuntimeError("Source grew beyond budget")
        kind = "file"
    else:
        raise RuntimeError("Unsupported source file type")
    after = path.lstat()
    fields = ("st_dev", "st_ino", "st_size", "st_mode", "st_mtime_ns", "st_ctime_ns")
    if any(getattr(before, k) != getattr(after, k) for k in fields):
        raise RuntimeError("Source changed during hashing")
    return {"sha256": digest(data), "size_bytes": len(data), "kind": kind,
            "mode": f"{mode:04o}"}


def snapshot(root: Path, scopes: tuple[str, ...] = ()) -> dict:
    for scope in scopes:
        if not isinstance(scope, str) or scope in ("", "."):
            raise RuntimeError("Invalid snapshot scope")
        checked_path(root, scope)
    before = identity(root)
    if git(root, "ls-files", "--unmerged", "-z"):
        raise RuntimeError("Unmerged index refused")
    # Submodules cannot be silently represented as source files.
    staged = git(root, "ls-files", "--stage", "-z")
    if any(row.startswith(b"160000 ") for row in staged.split(b"\0")):
        raise RuntimeError("Submodule snapshot unsupported")
    raw = git(root, "ls-files", "--cached", "--others", "--exclude-standard", "-z")
    names_set = {v.decode("utf-8", errors="surrogateescape")
                 for v in raw.split(b"\0") if v}
    # This workspace ignores .agents/. Include only installed skill instruction
    # files explicitly, not private memory, profiles or other ignored content.
    skills = checked_path(root, ".agents/skills/placeholder").parent
    if skills.is_symlink():
        raise RuntimeError("Symlinked skill directory refused")
    if skills.is_dir():
        names_set.update(p.relative_to(root).as_posix()
                         for p in skills.glob("*/SKILL.md"))
    names = sorted(names_set)
    files, missing, excluded = {}, [], {}
    total = 0
    for name in names:
        if scopes and not any(name == scope or name.startswith(scope.rstrip("/") + "/")
                              for scope in scopes):
            excluded[name] = "outside explicit source scope"
            continue
        reason = excluded_reason(name)
        if reason:
            excluded[name] = reason
            continue
        path = checked_path(root, name)
        try:
            size = path.lstat().st_size
            if total + size > MAX_TOTAL:
                raise RuntimeError("Total source budget exceeded")
            entry = source_entry(path)
        except FileNotFoundError:
            missing.append(name)
            continue
        total += entry["size_bytes"]
        files[name] = entry
    if identity(root) != before:
        raise RuntimeError("Repository identity/status changed during collection")
    return {
        "manifest_format": FORMAT,
        "created_at_utc": datetime.now(timezone.utc).isoformat(),
        "identity": before,
        "files": files,
        "missing_paths": missing,
        "excluded_paths": excluded,
        "policy": {
            "excluded_directories": sorted(EXCLUDED_DIRS),
            "sensitive_names": sorted(SENSITIVE_NAMES),
            "sensitive_globs": list(SENSITIVE_GLOBS),
            "explicit_instruction_scope": ".agents/skills/*/SKILL.md",
            "scopes": list(scopes),
            "max_file_bytes": MAX_FILE, "max_total_bytes": MAX_TOTAL,
        },
        "interpretation": "Scoped source identity only; not Owner approval, tests, runtime verification, qualification or closure.",
    }


def output_path(root: Path, value: Path) -> Path:
    # Do not resolve the output itself: resolving would follow a dangling link.
    path = value if value.is_absolute() else root / value
    if ".." in path.parts:
        raise RuntimeError("Parent traversal in output refused")
    try:
        relative = path.relative_to(root).as_posix()
    except ValueError:
        raise RuntimeError("Output must be inside this repository") from None
    if ".git" in PurePosixPath(relative).parts:
        raise RuntimeError("Output inside Git metadata refused")
    checked_path(root, relative)
    if path.exists() or path.is_symlink():
        raise RuntimeError("Output already exists; historical manifests cannot be overwritten")
    result = subprocess.run(
        GIT + ["check-ignore", "-q", "--", relative], cwd=root,
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=False)
    if result.returncode != 0:
        raise RuntimeError("Output must be Git-ignored")
    return path


def write_exclusive(path: Path, data: dict) -> None:
    payload = (json.dumps(data, indent=2, ensure_ascii=True) + "\n").encode()
    path.parent.mkdir(parents=True, exist_ok=True)
    # Recheck after mkdir; do not follow any output or parent symlink.
    for parent in (path.parent, *path.parent.parents):
        if parent.is_symlink():
            raise RuntimeError("Symlinked output parent refused")
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    with os.fdopen(fd, "wb") as stream:
        stream.write(payload)
        stream.flush()
        os.fsync(stream.fileno())


def compare(old: dict, now: dict) -> int:
    if old.get("manifest_format") != FORMAT or now.get("manifest_format") != FORMAT:
        raise RuntimeError("Unsupported manifest format")
    a, b = old["files"], now["files"]
    added, removed = sorted(b.keys() - a.keys()), sorted(a.keys() - b.keys())
    changed = sorted(k for k in a.keys() & b.keys() if a[k] != b[k])
    for label, values in (("ADDED", added), ("REMOVED", removed), ("CHANGED", changed)):
        for name in values:
            print(f"{label}: {name}")
    print(f"Added: {len(added)} Removed: {len(removed)} Changed: {len(changed)}")
    if (added or removed or changed or old["missing_paths"] != now["missing_paths"]
            or old["excluded_paths"] != now["excluded_paths"] or old["policy"] != now["policy"]):
        print("RESULT: SCOPED SOURCE/POLICY DIFFERENCES")
        return 1
    if old["identity"] != now["identity"]:
        print("RESULT: SOURCE MATCH; REPOSITORY IDENTITY/STATE DIFFERS")
        return 2
    print("RESULT: EXACT SCOPED MATCH (not qualification)")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest="command", required=True)
    create = sub.add_parser("create")
    create.add_argument("--output", type=Path, required=True)
    create.add_argument("--scope", action="append", default=[],
                        help="Repository-relative file/directory; repeat for a scoped snapshot")
    sub.add_parser("verify").add_argument("--manifest", type=Path, required=True)
    args = parser.parse_args()
    try:
        root = Path(text(Path.cwd(), "rev-parse", "--show-toplevel")).resolve()
        if args.command == "create":
            output = output_path(root, args.output)
            data = snapshot(root, tuple(args.scope))
            write_exclusive(output, data)
            print(f"Created: {output}\nFiles: {len(data['files'])}; excluded: {len(data['excluded_paths'])}")
            print(f"HEAD: {data['identity']['head_commit']}\nNot qualification or closure.")
            return 0
        path = args.manifest if args.manifest.is_absolute() else root / args.manifest
        if path.is_symlink():
            raise RuntimeError("Symlinked input manifest refused")
        name = path.relative_to(root).as_posix()
        checked_path(root, name)
        if path.stat().st_size > MAX_FILE:
            raise RuntimeError("Input manifest exceeds budget")
        old = json.loads(path.read_text(encoding="utf-8"))
        scopes = old["policy"]["scopes"]
        if not isinstance(scopes, list):
            raise RuntimeError("Invalid snapshot scope policy")
        return compare(old, snapshot(root, tuple(scopes)))
    except RuntimeError as exc:
        # Only controlled errors above; Git stderr is never included.
        print(f"ERROR: {exc}", file=sys.stderr)
        return 3
    except (OSError, ValueError, KeyError, TypeError):
        # Avoid echoing exceptions that may include untrusted credential URLs.
        print("ERROR: snapshot refused; check path, format, budgets and read-only Git access.", file=sys.stderr)
        return 3


if __name__ == "__main__":
    raise SystemExit(main())
