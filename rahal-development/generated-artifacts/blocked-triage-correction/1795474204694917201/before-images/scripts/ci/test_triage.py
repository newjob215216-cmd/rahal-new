"""Triage tooling fixtures only; no application tests, Git writes or services."""
import copy
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import triage
import evidence


class TriageTests(unittest.TestCase):
    def fixture(self, root, command=None):
        log = b"$ pnpm run test --testTimeout=120000\nAssertionError: expected 500 to be 200\n"
        (root / "fast-00.log").write_bytes(log)
        receipt = {"command": command or ["pnpm", "run", "test", "--testTimeout=120000"],
                   "exit_code": 1, "duration_seconds": 2.5,
                   "classification": "Timing or Race Condition",
                   "log_sha256": hashlib.sha256(log).hexdigest()}
        (root / "fast-00.json").write_text(json.dumps(receipt))
        (root / "tooling-identity.json").write_text(json.dumps({
            "node": {"value": "v22.23.5"}, "pnpm": {"value": "10.26.1"},
            "python": "3.12.3", "platform": "linux", "role": "tooling",
            "head": {"value": "a" * 40}, "tree": {"value": "b" * 40},
            "private_unknown_field": "must-not-export"}))
        return receipt

    def context(self):
        return {"repository": "fixture/repo", "branch": "fixture",
                "workflow": "Fast", "run_id": "1", "attempt": "1",
                "job": "fast", "step": "original check"}

    def test_taxonomy_and_dispositions(self):
        self.assertEqual(len(triage.CATEGORIES), 9)
        for category in triage.CATEGORIES:
            if category != "Race Condition":
                triage.validate_review(category, "PROVISIONAL")
        with self.assertRaises(ValueError):
            triage.validate_review("Timing or Race Condition", "CONFIRMED")
        with self.assertRaises(ValueError):
            triage.validate_review("Test Defect", "PASS")

    def test_race_requires_direct_evidence_even_for_provisional_claims(self):
        for disposition in triage.DISPOSITIONS:
            with self.assertRaises(ValueError):
                triage.validate_review("Race Condition", disposition,
                                       [{"kind": "timeout", "reference": "log"}])
        triage.validate_review("Race Condition", "PROVISIONAL", [{
            "kind": "ordering_trace", "reference": "trace.json#events",
            "required_ordering": "Initialization before read",
            "observed_violation": "Read before initialization",
            "causal_link": "Trace links premature read to failure"}])

    def test_timeout_http500_and_word_race_are_not_race_evidence(self):
        for text in ("--testTimeout=120000", "HTTP 500", "timed out",
                     "slow intermittent race", "deadlock"):
            self.assertEqual(triage.suggest_classification(text), triage.UNKNOWN)

    def test_suggestions_remain_symptoms(self):
        for text, category in (
            ("error TS2339: missing property", "Production Defect"),
            ("ERR_MODULE_NOT_FOUND", "Dependency Failure"),
            ("SIGSEGV", "Runtime Failure"), ("unknown option", "Configuration Failure"),
            ("ECONNREFUSED", "Infrastructure or Service Failure"),
            ("test syntax broken", "Test Defect"), ("manifest missing", "Evidence Failure")):
            self.assertEqual(triage.suggest_classification(text), category)

    def test_fingerprint_normalizes_timestamp_runner_path_and_pid(self):
        a = "2026-11-23T21:00:01Z /home/runner/work/rahal/rahal/a.ts pid=123 error TS2339"
        b = "2026-11-24T22:10:02Z /home/runner/work/other/other/a.ts pid=999 error TS2339"
        self.assertEqual(triage.fingerprint("Fast", "fast", ["pnpm", "test"], a, {"node": "22"}),
                         triage.fingerprint("Fast", "fast", ["pnpm", "test"], b, {"node": "22"}))

    def test_fingerprint_changes_for_command_runtime_or_error(self):
        base = triage.fingerprint("Fast", "fast", ["pnpm", "test"], "error A", {"node": "22"})
        for cmd, sig, runtime in ((["pnpm", "lint"], "error A", "22"),
                                  (["pnpm", "test"], "error B", "22"),
                                  (["pnpm", "test"], "error A", "26")):
            self.assertNotEqual(base, triage.fingerprint("Fast", "fast", cmd, sig, {"node": runtime}))

    def test_report_redacts_credentials_signed_urls_and_private_values(self):
        text = ('https://user:private@host/log?sig=secret#fragment '
                'mongodb://user:private@host/db Authorization: Bearer private '
                'SESSION_SECRET="private words" AWS_SECRET_ACCESS_KEY=private')
        safe = triage.redact(text)
        for word in ("private", "secret#", "?sig=", "#fragment", "user:"):
            self.assertNotIn(word, safe)
        self.assertIn("https://host/log", safe)

    def test_private_key_payload_including_truncated_excerpt_is_removed(self):
        for text in ("-----BEGIN PRIVATE KEY-----\nprivate\n-----END PRIVATE KEY-----",
                     "-----BEGIN PRIVATE KEY-----\nprivate"):
            self.assertNotIn("private", triage.redact(text))

    def test_original_labels_and_inputs_are_preserved(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root)
            before = {p.name: p.read_bytes() for p in root.iterdir()}
            packet = triage.build_packet(root, self.context())
            finding = packet["findings"][0]
            self.assertEqual(finding["original_machine_classification"], "Timing or Race Condition")
            self.assertEqual(finding["classification"], triage.UNKNOWN)
            self.assertEqual(finding["proven_technical_cause"], "NOT_ESTABLISHED")
            self.assertEqual(finding["disposition"], "UNKNOWN")
            self.assertNotIn("must-not-export", json.dumps(packet))
            self.assertEqual(before, {p.name: p.read_bytes() for p in root.iterdir()})

    def test_duplicate_symptoms_preserve_distinct_sources_and_runs(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root)
            a = triage.build_packet(root, self.context())
            b = copy.deepcopy(a)
            b["source"]["commit"] = "c" * 40
            b["run"]["run_id"] = "2"
            groups = triage.duplicate_groups([a, b])
            self.assertEqual(len(groups), 1)
            members = next(iter(groups.values()))
            self.assertNotEqual(members[0]["source"], members[1]["source"])
            self.assertNotEqual(members[0]["run"], members[1]["run"])

    def test_digest_mismatch_is_evidence_issue_not_root_cause(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root)
            (root / "fast-00.log").write_text("changed")
            finding = triage.build_packet(root, self.context())["findings"][0]
            self.assertEqual(finding["classification"], "Evidence Failure")
            self.assertEqual(finding["proven_technical_cause"], "NOT_ESTABLISHED")

    def test_missing_log_and_identity_are_explicit(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root)
            (root / "fast-00.log").unlink()
            (root / "tooling-identity.json").unlink()
            finding = triage.build_packet(root)["findings"][0]
            self.assertIn("Original command log missing.", finding["missing_evidence"])
            self.assertIn("commit not recorded.", finding["missing_evidence"])

    def test_supplied_source_cannot_silently_override_original_identity(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root)
            context = {**self.context(), "commit": "wrong"}
            finding = triage.build_packet(root, context)["findings"][0]
            self.assertEqual(finding["classification"], "Evidence Failure")

    def test_safe_output_no_overwrite_and_required_report_fields(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root)
            packet = triage.build_packet(root, self.context())
            dest = root / "new"
            triage.write_packet(dest, packet)
            with self.assertRaises(ValueError):
                triage.write_packet(dest, packet)
            text = (dest / "triage-report.md").read_text()
            for field in ("Identity", "Classification / confidence", "Original machine",
                          "Exact command", "Proven technical cause", "Hypotheses",
                          "Missing evidence", "Reproducibility", "Owner authorization"):
                self.assertIn(field, text)

    def test_symlink_and_oversized_inputs_are_refused(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root)
            (root / "fast-00.log").unlink()
            (root / "fast-00.log").symlink_to(root / "fast-00.json")
            with self.assertRaises(ValueError):
                triage.build_packet(root)
            with self.assertRaises(ValueError):
                triage.regular_file(root, "fast-00.json", 1)
            with self.assertRaises(ValueError):
                triage.regular_file(root, "../outside", 1)

    def test_existing_collector_exports_packet_but_not_arbitrary_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root)
            (root / "credentials.json").write_text("must never be parsed")
            (root / "private.sqlite").write_text("must never be exported")
            with patch.object(evidence, "output_dir", return_value=root), \
                    patch.object(evidence.sys, "argv", ["evidence.py", "finish"]), \
                    patch.dict(evidence.os.environ, {}, clear=True):
                self.assertEqual(evidence.collect(), 1)  # No source manifest in fixture.
            exported = {p.name for p in (root / "upload").iterdir()}
            self.assertTrue({"triage-packet.json", "triage-report.md", "fast-00.log"} <= exported)
            self.assertNotIn("credentials.json", exported)
            self.assertNotIn("private.sqlite", exported)

    def test_triage_refusal_does_not_suppress_original_log_export(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root)
            with patch.object(evidence, "output_dir", return_value=root), \
                    patch.object(evidence.sys, "argv", ["evidence.py", "finish"]), \
                    patch.object(evidence, "build_packet", side_effect=ValueError("synthetic refusal")), \
                    patch.dict(evidence.os.environ, {}, clear=True):
                self.assertEqual(evidence.collect(), 1)
            self.assertTrue((root / "upload/fast-00.log").is_file())
            self.assertTrue((root / "upload/triage-error.json").is_file())

    def test_existing_triage_error_symlink_is_never_written_or_exported(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root)
            target = root / "private.txt"
            target.write_text("unchanged private fixture")
            (root / "triage-error.json").symlink_to(target)
            with patch.object(evidence, "output_dir", return_value=root), \
                    patch.object(evidence.sys, "argv", ["evidence.py", "finish"]), \
                    patch.object(evidence, "build_packet", side_effect=ValueError("synthetic refusal")), \
                    patch.dict(evidence.os.environ, {}, clear=True):
                self.assertEqual(evidence.collect(), 1)
            self.assertEqual(target.read_text(), "unchanged private fixture")
            self.assertFalse((root / "upload/triage-error.json").exists())
            self.assertTrue((root / "upload/fast-00.log").is_file())


if __name__ == "__main__":
    unittest.main()
