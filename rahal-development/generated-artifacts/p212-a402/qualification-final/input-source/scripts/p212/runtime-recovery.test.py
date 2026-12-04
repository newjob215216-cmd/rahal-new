"""Recovery-policy regressions only; never load Node or a support library."""
import importlib.util
import pathlib
import sys
import tempfile
import unittest
from types import SimpleNamespace
from unittest import mock

ROOT = pathlib.Path(__file__).resolve().parents[2]


class RecoveryPolicy(unittest.TestCase):
    def setUp(self):
        source = ROOT / "scripts/p212/recover-runtime-a33.py"
        spec = importlib.util.spec_from_file_location("recovery_policy_test_subject", source)
        self.module = importlib.util.module_from_spec(spec)
        with mock.patch.object(sys, "argv", [str(source)]):
            spec.loader.exec_module(self.module)

    def test_owner_corrections_match_canonical_frozen_identities(self):
        m = self.module
        self.assertEqual(m.NODE_SHA, "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b")
        self.assertEqual(m.SUPPORT_SHA, "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621")
        self.assertEqual(str(m.SUPPORT_PATH), "/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
        self.assertEqual(m.receipt["expectedNodeSHA256"], m.NODE_SHA)
        self.assertEqual(m.receipt["expectedSupportSHA256"], m.SUPPORT_SHA)
        self.assertEqual(m.receipt["status"], "REFUSED")
        native = (ROOT / "scripts/p212/run-native.py").read_text()
        self.assertIn('APPROVED = "' + m.NODE_SHA + '"', native)

    def test_unapproved_support_stops_before_any_dynamic_load(self):
        m = self.module
        with mock.patch.object(m, "verify_file", side_effect=[{}, RuntimeError("SUPPORT_DIGEST_MISMATCH")]), \
             mock.patch.object(m, "run") as run, \
             mock.patch.object(m.shutil, "copyfile") as copy:
            with self.assertRaisesRegex(RuntimeError, "SUPPORT_DIGEST_MISMATCH"):
                m.inspect_runtime(pathlib.Path("/test/approved-node"))
            run.assert_not_called()
            copy.assert_not_called()
            self.assertNotIn("identity", m.receipt)
            self.assertEqual(m.receipt["status"], "REFUSED")

    def test_two_tools_verify_exact_path_and_resolved_file(self):
        m = self.module
        root = pathlib.Path(tempfile.mkdtemp(prefix="rahal-p212-"))
        target, alias = root / "library", root / "library.so.1"
        try:
            target.write_bytes(b"registered policy fixture, not an ELF library")
            alias.symlink_to(target.name)
            result = m.verify_file(alias, m.sha(target), "TEST_FIXTURE")
            self.assertEqual(result["resolvedPath"], str(target))
            self.assertEqual(result["pythonHashlibSHA256"], result["coreutilsSHA256"])
            with mock.patch.object(m, "run", return_value=SimpleNamespace(returncode=0, stdout="f" * 64 + "  file")):
                with self.assertRaisesRegex(RuntimeError, "TEST_FIXTURE_DIGEST_MISMATCH"):
                    m.verify_file(alias, m.sha(target), "TEST_FIXTURE")
        finally:
            for path in [alias, target]:
                if path.is_symlink() or path.exists():
                    path.unlink()
            root.rmdir()

    def test_resume_rejects_invalid_signed_manifest_before_executable_inspection(self):
        m = self.module
        with mock.patch.object(pathlib.Path, "mkdir"), \
             mock.patch.object(m, "sha", return_value="f" * 64), \
             mock.patch.object(m, "run", return_value=SimpleNamespace(returncode=1, stdout="")), \
             mock.patch.object(m, "inspect_runtime") as inspect:
            with self.assertRaisesRegex(RuntimeError, "RETAINED_SIGNED_MANIFEST_NOT_VERIFIED"):
                m.resume_retained()
            inspect.assert_not_called()
            self.assertNotIn("executableIdentityVerified", m.receipt)


if __name__ == "__main__":
    unittest.main()
