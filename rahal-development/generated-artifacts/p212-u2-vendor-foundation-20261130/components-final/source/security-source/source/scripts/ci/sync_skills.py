#!/usr/bin/env python3
"""Generate/check exact GitHub mirrors; .agents/skills is the sole source."""
import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
NAMES = (
    "baseline-and-git-integrity", "ci-test-orchestration", "gate-slicer",
    "independent-verification", "owner-authority", "p212-u2-sqlite-native",
    "rahal-dev-loop", "test-failure-triage",
)


def synchronize(write=False):
    canonical = ROOT / ".agents/skills"
    mirror = ROOT / ".github/skills"
    expected = {f"{name}/SKILL.md" for name in NAMES}
    source_files = {p.relative_to(canonical).as_posix() for p in canonical.rglob("*")
                    if p.is_file() or p.is_symlink()}
    actual = {p.relative_to(mirror).as_posix() for p in mirror.rglob("*")
              if p.is_file() or p.is_symlink()}
    errors = [f"Unexpected canonical file requires scope review: {p}"
              for p in sorted(source_files - expected)]
    errors += [f"Unexpected mirror file: {p}" for p in sorted(actual - expected)]
    if errors:
        return errors
    for name in NAMES:
        source = canonical / name / "SKILL.md"
        target = mirror / name / "SKILL.md"
        if source.is_symlink() or not source.is_file() or target.is_symlink():
            errors.append(f"Missing/unsafe skill: {name}")
            continue
        data = source.read_bytes()
        if write and (not target.exists() or target.read_bytes() != data):
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        elif not target.is_file() or target.read_bytes() != data:
            errors.append(f"Mirror differs: {name}; run python3 scripts/ci/sync_skills.py --write")
    return errors


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    if args.write and args.check:
        parser.error("Choose --write or --check")
    failures = synchronize(args.write)
    for failure in failures:
        print(failure)
    print(f"Canonical skill mirrors: {'FAILED' if failures else str(len(NAMES)) + ' exact matches'}")
    raise SystemExit(bool(failures))
