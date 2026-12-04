"""Tooling-only regressions: no Git repository writes or application execution."""
import contextlib
import copy
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

SPEC = importlib.util.spec_from_file_location(
    "rahal_source_manifest", Path(__file__).resolve().parents[1] / "rahal_source_manifest.py")
manifest = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(manifest)


class ManifestTests(unittest.TestCase):
    def test_remote_redaction(self):
        for value, expected in [
            ("https://user:TOKEN@github.com/owner/repo.git?token=SECRET#SECRET",
             "https://github.com/owner/repo.git"),
            ("ssh://user:SECRET@github.com:22/owner/repo", "ssh://github.com:22/owner/repo"),
            ("git@github.com:owner/repo.git", "github.com:owner/repo.git"),
            ("https://[::1]:443/repo?token=SECRET", "https://[::1]:443/repo"),
            ("not-a-url-SECRET", "[local-or-unrecognized-remote-redacted]"),
            ("https://bad:port/repo", "[redacted-unrecognized-remote]"),
        ]:
            self.assertEqual(manifest.safe_remote(value), expected)

    def test_git_optional_writes_disabled(self):
        self.assertIn("--no-optional-locks", manifest.GIT)
        for flag in ("core.fsmonitor=false", "core.untrackedCache=false",
                     "diff.autoRefreshIndex=false"):
            self.assertIn(flag, manifest.GIT)

    def test_exclusions(self):
        for name in (".env", ".env.local", "certs/key.pem", "x/.npmrc",
                     "data/live.db", "data/store.sqlite3-wal",
                     "generated-artifacts/out", "attached_assets/upload.zip",
                     "node_modules/pkg/a.js"):
            self.assertIsNotNone(manifest.excluded_reason(name))
        self.assertIsNone(manifest.excluded_reason("scripts/rahal_source_manifest.py"))

    def test_hash_modes_and_symlink_without_dereference(self):
        with tempfile.TemporaryDirectory() as temp:
            p = Path(temp) / "file"
            p.write_text("same bytes")
            p.chmod(0o644)
            before = manifest.source_entry(p)
            p.chmod(0o755)
            after = manifest.source_entry(p)
            self.assertEqual(before["sha256"], after["sha256"])
            self.assertNotEqual(before["mode"], after["mode"])
            link = Path(temp) / "link"
            link.symlink_to("/does/not/exist")
            self.assertEqual(manifest.source_entry(link)["kind"], "symlink")

    def test_output_overwrite_and_dangling_link_refused(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            output = root / "old.json"
            output.write_text("historical")
            with self.assertRaises(RuntimeError):
                manifest.output_path(root, output)
            with self.assertRaises(FileExistsError):
                manifest.write_exclusive(output, {})
            self.assertEqual(output.read_text(), "historical")
            output.unlink()
            output.symlink_to(root / "absent")
            with self.assertRaises(RuntimeError):
                manifest.output_path(root, output)

    def test_output_outside_or_git_metadata_refused(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp) / "repo"
            root.mkdir()
            for p in (root.parent / "outside", root / ".git" / "snapshot.json",
                      root / ".." / "outside"):
                with self.assertRaises(RuntimeError):
                    manifest.output_path(root, p)

    def test_output_requires_ignore_and_no_symlink_parent(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            with patch.object(manifest.subprocess, "run") as run:
                run.return_value.returncode = 1
                with self.assertRaises(RuntimeError):
                    manifest.output_path(root, Path("visible.json"))
                run.return_value.returncode = 0
                self.assertEqual(manifest.output_path(root, Path("new.json")), root / "new.json")
            (root / "link").symlink_to(root, target_is_directory=True)
            with self.assertRaises(RuntimeError):
                manifest.output_path(root, Path("link/new.json"))

    def test_exclusive_create(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "new" / "snapshot.json"
            manifest.write_exclusive(path, {"value": "record"})
            self.assertEqual(json.loads(path.read_text()), {"value": "record"})
            self.assertEqual(path.stat().st_mode & 0o777, 0o600)

    def test_compare_sources_identity_policy_kind_and_mode(self):
        original = {"manifest_format": manifest.FORMAT,
                    "files": {"a": {"sha256": "x", "kind": "file",
                                    "mode": "0644", "size_bytes": 1}},
                    "missing_paths": [], "excluded_paths": {},
                    "policy": {}, "identity": {"head": "x"}}
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(manifest.compare(original, copy.deepcopy(original)), 0)
            for field, value in (("kind", "symlink"), ("mode", "0755"),
                                 ("sha256", "y"), ("size_bytes", 2)):
                changed = copy.deepcopy(original)
                changed["files"]["a"][field] = value
                self.assertEqual(manifest.compare(original, changed), 1)
            changed = copy.deepcopy(original)
            changed["identity"]["head"] = "new"
            self.assertEqual(manifest.compare(original, changed), 2)
            changed = copy.deepcopy(original)
            changed["missing_paths"] = ["missing"]
            self.assertEqual(manifest.compare(original, changed), 1)

    def test_snapshot_skips_secret_content_and_tracks_missing(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "source.py").write_text("source")
            (root / ".env").write_text("DO_NOT_READ")
            calls = []

            def fake_git(_root, *args):
                calls.append(args)
                if args[0] == "ls-files" and "--cached" in args:
                    return b"source.py\0.env\0missing.py\0"
                return b""

            original = manifest.source_entry
            def guarded(path):
                self.assertNotEqual(path.name, ".env")
                return original(path)
            with patch.object(manifest, "git", side_effect=fake_git), \
                 patch.object(manifest, "identity", return_value={"head": "same"}), \
                 patch.object(manifest, "source_entry", side_effect=guarded):
                data = manifest.snapshot(root)
            self.assertEqual(list(data["files"]), ["source.py"])
            self.assertEqual(data["missing_paths"], ["missing.py"])
            self.assertIn(".env", data["excluded_paths"])

    def test_concurrent_identity_change_refused(self):
        with tempfile.TemporaryDirectory() as temp:
            with patch.object(manifest, "git", return_value=b""), \
                 patch.object(manifest, "identity", side_effect=[{"head": 1}, {"head": 2}]):
                with self.assertRaises(RuntimeError):
                    manifest.snapshot(Path(temp))

    def test_ignored_canonical_skill_explicitly_included(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            skill = root / ".agents/skills/example/SKILL.md"
            skill.parent.mkdir(parents=True)
            skill.write_text("instruction")
            private = root / ".agents/memory/private.md"
            private.parent.mkdir()
            private.write_text("DO_NOT_READ")
            with patch.object(manifest, "git", return_value=b""), \
                 patch.object(manifest, "identity", return_value={"head": "same"}):
                data = manifest.snapshot(root)
            self.assertEqual(list(data["files"]), [".agents/skills/example/SKILL.md"])

    def test_budget_refusal(self):
        with tempfile.TemporaryDirectory() as temp:
            p = Path(temp) / "large"
            p.write_bytes(b"large")
            with patch.object(manifest, "MAX_FILE", 1):
                with self.assertRaises(RuntimeError):
                    manifest.source_entry(p)

    def test_scope_preserved_without_reading_unrelated_files(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "selected.py").write_text("selected")
            def fake_git(_root, *args):
                return b"selected.py\0unrelated.bin\0" if "--cached" in args else b""
            with patch.object(manifest, "git", side_effect=fake_git), \
                 patch.object(manifest, "identity", return_value={"head": "same"}):
                data = manifest.snapshot(root, ("selected.py",))
            self.assertEqual(list(data["files"]), ["selected.py"])
            self.assertEqual(data["policy"]["scopes"], ["selected.py"])
            self.assertIn("unrelated.bin", data["excluded_paths"])

    def test_symlink_parent_refused(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            (root / "link").symlink_to(root, target_is_directory=True)
            with self.assertRaises(RuntimeError):
                manifest.checked_path(root, "link/file")

    def test_unmerged_and_submodule_refused(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            with patch.object(manifest, "identity", return_value={}), \
                 patch.object(manifest, "git", return_value=b"unmerged"):
                with self.assertRaises(RuntimeError):
                    manifest.snapshot(root)
            with patch.object(manifest, "identity", return_value={}), \
                 patch.object(manifest, "git", side_effect=[b"", b"160000 hash 0\tsub\0"]):
                with self.assertRaises(RuntimeError):
                    manifest.snapshot(root)


if __name__ == "__main__":
    unittest.main()
