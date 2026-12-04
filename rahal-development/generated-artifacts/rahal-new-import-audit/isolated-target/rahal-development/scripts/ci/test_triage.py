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

    def blocked_fixture(self, root, **changes):
        self.fixture(root)
        (root / "fast-00.json").unlink()
        (root / "fast-00.log").unlink()
        receipt = {
            "status": "BLOCKED_NOT_RUN", "classification": "Runtime Failure",
            "reason": "Requires approved 26.13.0 runtime, native build inputs and qualification wiring.",
            **changes,
        }
        (root / "component-blocked-0.json").write_text(json.dumps(receipt))
        return receipt

    def test_blocked_receipt_preserves_original_classification_and_disposition(self):
        for category in ("Runtime Failure", "Configuration Failure", "Evidence Failure"):
            with self.subTest(category=category), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                self.blocked_fixture(root, classification=category)
                finding = triage.build_packet(root, self.context())["findings"][0]
                self.assertEqual(finding["classification"], category)
                self.assertEqual(finding["original_machine_classification"], category)
                self.assertEqual(finding["disposition"], "BLOCKED")

    def test_blocked_execution_fields_are_not_missing_evidence(self):
        for fields in ({}, {"exit_code": None, "duration_seconds": None}):
            with self.subTest(fields=fields), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                self.blocked_fixture(root, **fields)
                packet = triage.build_packet(root, self.context())
                finding = packet["findings"][0]
                self.assertEqual(finding["missing_evidence"], [])
                self.assertEqual(finding["execution_status"], "NOT RUN")
                self.assertIsNone(finding["exit_code"])
                self.assertIsNone(finding["duration_seconds"])
                self.assertIn("Exit / duration seconds: NOT RUN / NOT RUN", triage.render_markdown(packet))

    def test_blocked_missing_log_points_to_original_prerequisites(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            receipt = self.blocked_fixture(root)
            packet = triage.build_packet(root, self.context())
            finding = packet["findings"][0]
            self.assertEqual(finding["command"], [])
            self.assertIsNone(finding["references"]["log"])
            self.assertEqual(finding["missing_evidence"], [])
            self.assertIn(receipt["reason"], finding["next_diagnostic"])
            self.assertNotIn("original log", finding["next_diagnostic"])
            self.assertIn("Observed blocker:", triage.render_markdown(packet))
            self.assertIn("NOT RUN; no command executed", triage.render_markdown(packet))

    def test_blocked_source_mismatch_remains_an_evidence_failure(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.blocked_fixture(root)
            finding = triage.build_packet(root, {**self.context(), "commit": "wrong"})["findings"][0]
            self.assertEqual(finding["classification"], "Evidence Failure")
            self.assertEqual(finding["disposition"], "PROVISIONAL")
            self.assertEqual(finding["original_machine_classification"], "Runtime Failure")
            self.assertTrue(any("Supplied commit differs" in x for x in finding["missing_evidence"]))

    def test_blocked_contradictory_execution_receipt_is_not_a_valid_blocker(self):
        for fields in ({"exit_code": 0}, {"exit_code": 1}, {"duration_seconds": 0}):
            with self.subTest(fields=fields), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                self.blocked_fixture(root, **fields)
                packet = triage.build_packet(root, self.context())
                self.assertEqual(packet["passed_commands"], [])
                finding = packet["findings"][0]
                self.assertEqual(finding["classification"], "Evidence Failure")
                self.assertEqual(finding["disposition"], "PROVISIONAL")
                self.assertEqual(finding["execution_status"], "UNKNOWN")

    def test_blocked_mismatched_log_receipt_is_an_evidence_failure(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.blocked_fixture(root, log_sha256="0" * 64)
            (root / "component-blocked-0.log").write_text("preflight evidence with a different digest")
            finding = triage.build_packet(root, self.context())["findings"][0]
            self.assertEqual(finding["classification"], "Evidence Failure")
            self.assertEqual(finding["disposition"], "PROVISIONAL")
            self.assertTrue(any("Log digest does not match" in x for x in finding["missing_evidence"]))

    def test_supplied_digest_empty_string_is_an_evidence_failure(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.blocked_fixture(root, log_sha256="")
            (root / "component-blocked-0.log").write_bytes(b"preflight evidence\n")
            finding = triage.build_packet(root, self.context())["findings"][0]
            self.assertEqual(finding["classification"], "Evidence Failure")
            self.assertEqual(finding["disposition"], "PROVISIONAL")
            self.assertTrue(any("Log digest does not match" in x for x in finding["missing_evidence"]))

    def test_supplied_digest_invalid_values_are_evidence_failures(self):
        for value in (False, 0, 0.0, [], {}, "not-a-digest", "0" * 64):
            with self.subTest(value=value), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                receipt = self.fixture(root)
                receipt["log_sha256"] = value
                (root / "fast-00.json").write_text(json.dumps(receipt))
                finding = triage.build_packet(root, self.context())["findings"][0]
                self.assertEqual(finding["classification"], "Evidence Failure")
                self.assertEqual(finding["disposition"], "PROVISIONAL")
                self.assertTrue(any("Log digest does not match" in x for x in finding["missing_evidence"]))

    def test_supplied_digest_correct_value_preserves_blocker(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            data = b"preflight evidence\n"
            digest = hashlib.sha256(data).hexdigest()
            self.blocked_fixture(root, log_sha256=digest)
            (root / "component-blocked-0.log").write_bytes(data)
            finding = triage.build_packet(root, self.context())["findings"][0]
            self.assertEqual(finding["classification"], "Runtime Failure")
            self.assertEqual(finding["disposition"], "BLOCKED")
            self.assertEqual(finding["references"]["log_sha256"], digest)
            self.assertEqual(finding["missing_evidence"], [])

    def test_supplied_digest_absent_or_null_preserves_no_log_blocker(self):
        for fields in ({}, {"log_sha256": None}):
            with self.subTest(fields=fields), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                self.blocked_fixture(root, **fields)
                finding = triage.build_packet(root, self.context())["findings"][0]
                self.assertEqual(finding["classification"], "Runtime Failure")
                self.assertEqual(finding["disposition"], "BLOCKED")
                self.assertEqual(finding["execution_status"], "NOT RUN")
                self.assertIsNone(finding["references"]["log"])
                self.assertEqual(finding["missing_evidence"], [])

    def test_blocked_corrupt_json_receipt_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.blocked_fixture(root)
            (root / "component-blocked-0.json").write_text('{"status": "BLOCKED_NOT_RUN",')
            with self.assertRaises(json.JSONDecodeError):
                triage.build_packet(root, self.context())

    def test_blocked_planned_command_is_not_execution(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.blocked_fixture(root, command=["node", "qualification.js"])
            packet = triage.build_packet(root, self.context())
            self.assertEqual(packet["findings"][0]["disposition"], "BLOCKED")
            self.assertIn("NOT RUN; planned command: node qualification.js", triage.render_markdown(packet))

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
