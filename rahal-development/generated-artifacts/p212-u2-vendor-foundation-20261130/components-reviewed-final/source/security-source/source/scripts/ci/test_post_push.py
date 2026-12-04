"""Offline original-evidence fixtures; never execute application suites or GitHub writes."""
import copy
import io
import json
import os
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch
import zipfile

import dev_feedback as session
from github_ci import EvidenceError, REPOSITORY, WORKFLOW, extract, raw_name, report_name, worker_jobs
import post_push as review
from run import CONFIG, component_plan, required_commands
from triage import build_packet

IDENTITY = dict(repository=REPOSITORY, branch=CONFIG["branch"], commit="a" * 40, tree="b" * 40,
                run_id="234", attempt="1", workflow=WORKFLOW, dependency_sha256="c" * 64)
OK = "    Tests  4 passed (4)\n"
FAIL = "AssertionError: expected stable fixture\n    Tests  1 failed | 3 passed (4)\n"


def write_json(path, value):
    path.write_text(json.dumps(value, sort_keys=True) + "\n")


def seal(root):
    (root / "SHA256SUMS").write_text("".join(
        f"{review.digest(p.read_bytes())}  {p.name}\n"
        for p in sorted(root.iterdir()) if p.name != "SHA256SUMS"))


def fixture(root, phase, paths, *, status=None, failing=None, test_log=None, attempt=None):
    root.mkdir()
    ident = {**IDENTITY, "attempt": attempt or IDENTITY["attempt"]}
    groups, native = component_plan(paths)
    blocker = phase == "component" and native
    commands = required_commands(phase, paths)
    install = required_commands("install", paths)
    host = status or ("failure" if failing is not None or blocker else "success")
    write_json(root / "tooling-identity.json", {
        "head": {"exit": 0, "value": ident["commit"]},
        "tree": {"exit": 0, "value": ident["tree"]},
        "dependency_sha256": ident["dependency_sha256"],
        "node": {"exit": 0, "value": "v" + CONFIG["tooling_node"]},
        "pnpm": {"exit": 0, "value": CONFIG["pnpm"]},
        "role": "ORDINARY_CI_TOOLING_NOT_QUALIFICATION", "python": "3.12.0",
        "platform": "linux", "U2": "OPEN", "UNIT_CLOSED": False,
    })
    write_json(root / "source-manifest.json", {
        "identity": {"head_commit": ident["commit"], "head_tree": ident["tree"]},
        "files": {"pnpm-lock.yaml": {"sha256": ident["dependency_sha256"]},
                  "synthetic-record.ts": {"sha256": "e" * 64}},
    })
    (root / "source-manifest-verification.log").write_text("Fixture manifest verified\n")
    write_json(root / "failure-summary.json", dict(source_manifest_verified=True, job_status=host))
    write_json(root / "install-selection.json", dict(changed_paths=paths, commands=install, status="COMPLETED"))
    write_json(root / f"{phase}-selection.json", dict(
        changed_paths=paths, selected_components=groups, commands=commands,
        status="FAILED_OR_BLOCKED" if failing is not None or blocker else "COMPLETED" if commands else "NOT_APPLICABLE",
    ))
    if blocker:
        write_json(root / "component-blocked-0.json", {
            "status": "BLOCKED_NOT_RUN", "classification": "Runtime Failure",
            "classification_disposition": "BLOCKED", "reason": "Approved U2 runtime absent",
        })
    for prefix, steps in (("install", install), (phase, commands)):
        for index, command in enumerate(steps):
            name = f"{prefix}-{index:02d}"
            failed = prefix == phase and failing == index
            output = test_log if test_log is not None and review.expected_test_counts(command) else (
                FAIL if failed else OK if review.expected_test_counts(command) else "Synthetic success\n")
            (root / (name + ".log")).write_text(output)
            write_json(root / (name + ".json"), dict(
                name=name, exit_code=int(failed), duration_seconds=.125, command=command,
                log_sha256=review.digest(output.encode()), retries=0,
            ))
    write_json(root / "triage-packet.json", build_packet(root, {
        **ident, "job": phase, "step": "fixture",
    }))
    seal(root)
    return host


class PostPushTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)

    def group(self, paths, options=None):
        return {phase: (self.root / phase, index + 100)
                for index, phase in enumerate(review.PHASES)}, {
            phase: fixture(self.root / phase, phase, paths, **(options or {}).get(phase, {}))
            for phase in review.PHASES}

    def verdict(self, paths, options=None):
        artifacts, outcomes = self.group(paths, options)
        return review.review(IDENTITY, paths, outcomes, artifacts)

    def test_exact_bound_pass_and_result_counts(self):
        report = self.verdict(["artifacts/api-server/src/routes/map.ts"])
        self.assertEqual(report["overall"], "PASS")
        self.assertEqual(report["jobs"]["component"]["status"], "NOT APPLICABLE")
        self.assertEqual(report["jobs"]["integration"]["commands"][1]["counts"]["total"], 4)
        self.assertIn("Runtime Failure / BLOCKED / NOT RUN", review.render(report))
        self.assertIn("Original raw evidence", review.render(report))

    def test_original_failed_receipt_and_provisional_fingerprint(self):
        # The first Fast test command is sync_skills=False and validate=False;
        # the manifest test is index 5.
        report = self.verdict(["artifacts/api-server/src/routes/map.ts"], {"fast": {"failing": 5}})
        finding = report["jobs"]["fast"]["findings"][0]
        self.assertEqual(report["overall"], "FAIL")
        self.assertIn("AssertionError", finding["observed_symptom"])
        self.assertNotEqual(finding["disposition"], "CONFIRMED")
        self.assertEqual(len(report["failure_fingerprints"]), 1)

    def test_native_blocker_is_not_success_or_a_test(self):
        report = self.verdict([".github/workflows/rahal-post-push.yml"])
        self.assertEqual(report["overall"], "BLOCKED")
        finding = report["jobs"]["component"]["findings"][0]
        self.assertEqual((finding["classification"], finding["disposition"], finding["execution_status"]),
                         ("Runtime Failure", "BLOCKED", "NOT RUN"))

    def test_mixed_attempt_cannot_pass(self):
        report = self.verdict(["docs/scope.md"], {"component": {"attempt": "2"}})
        self.assertEqual(report["overall"], "EVIDENCE FAILURE")
        self.assertIn("another source, job or attempt", str(report["jobs"]["component"]["issues"]))

    def test_unavailable_and_cancelled_jobs_are_distinct(self):
        result = review.review(IDENTITY, None, {"fast": "failure", "component": "skipped",
                                                "integration": "cancelled"}, {})
        self.assertEqual(result["overall"], "EVIDENCE FAILURE")
        self.assertEqual(result["jobs"]["fast"]["status"], "EVIDENCE FAILURE")
        self.assertEqual(result["jobs"]["component"]["status"], "NOT RUN")
        self.assertEqual(result["jobs"]["integration"]["status"], "NOT RUN")

    def test_corrupt_pass_log_and_forged_pass_receipt_refused(self):
        paths = ["docs/scope.md"]
        artifacts, outcomes = self.group(paths)
        (self.root / "fast" / "install-00.log").write_text("Changed after checksum\n")
        result = review.review(IDENTITY, paths, outcomes, artifacts)
        self.assertEqual(result["overall"], "EVIDENCE FAILURE")
        seal(self.root / "fast")
        result = review.review(IDENTITY, paths, outcomes, artifacts)
        self.assertIn("original command/log/digest", str(result["jobs"]["fast"]["issues"]))

    def test_different_commit_tree_and_inventory_do_not_pass(self):
        paths = ["docs/scope.md"]
        artifacts, outcomes = self.group(paths)
        path = self.root / "fast" / "source-manifest.json"
        value = json.loads(path.read_text())
        value["identity"]["head_tree"] = "0" * 40
        value["files"]["unexpected"] = {"sha256": "d" * 64}
        write_json(path, value)
        seal(path.parent)
        result = review.review(IDENTITY, paths, outcomes, artifacts)
        self.assertEqual(result["overall"], "EVIDENCE FAILURE")
        self.assertIn("Jobs disagree", str(result["issues"]))

    def test_required_test_counts_missing_or_skipped_are_not_pass(self):
        for text in ("PASS\n", "    Tests  3 passed (4)\n", "    Tests  3 passed | 1 skipped (4)\n"):
            with self.subTest(text=text):
                # Test success with no complete runner evidence is not sufficient.
                root = Path(tempfile.mkdtemp(dir=self.root))
                fixture(root / "fast", "fast", ["docs/scope.md"], test_log=text)
                result = review.inspect_job(root / "fast", "fast", IDENTITY, ["docs/scope.md"], "success")
                self.assertEqual(result["status"], "EVIDENCE FAILURE")
                self.assertTrue(result["incomplete_test_counts"])

    def test_runner_counts_support_real_tap_and_unittest(self):
        tap = "# tests 3\n# pass 1\n# fail 1\n# skipped 1\n# todo 0\n# cancelled 0\n"
        self.assertEqual(review.test_counts(tap)["total"], 3)
        self.assertEqual(review.test_counts("Ran 6 tests in 0.05s\n\nOK\n")["passed"], 6)
        self.assertEqual(review.test_counts("Ran 6 tests in 0.05s\n\nFAILED (failures=1, skipped=2)\n")["passed"], 3)
        self.assertIsNone(review.test_counts(OK + OK))

    def test_workflow_always_writes_summary_and_report_after_missing_job(self):
        paths = ["docs/scope.md"]
        artifacts, outcomes = self.group(paths)
        work = self.root / "work"
        work.mkdir()
        summary = self.root / "summary.md"
        def mocked_download(name, _, path):
            for phase, (fixture_path, index) in artifacts.items():
                if name == raw_name(phase, "234", "1") and phase != "integration":
                    shutil.copytree(fixture_path, path)
                    return index
            raise EvidenceError("Artifact unavailable")
        env = dict(GITHUB_ACTIONS="true", GITHUB_EVENT_NAME="push", GITHUB_REPOSITORY=REPOSITORY,
                   GITHUB_REF_NAME=CONFIG["branch"], GITHUB_WORKFLOW=WORKFLOW, GITHUB_SHA=IDENTITY["commit"],
                   GITHUB_RUN_ID="234", GITHUB_RUN_ATTEMPT="1", GITHUB_STEP_SUMMARY=str(summary),
                   **{f"NEEDS_{k.upper()}": v for k, v in outcomes.items()})
        with patch.dict(os.environ, env, clear=True), patch.object(review, "output_dir", return_value=work), \
                patch.object(review, "identity_from_checkout", return_value=IDENTITY), \
                patch.object(review, "artifact_index", return_value=[]), patch.object(review, "changed_paths", return_value=paths), \
                patch.object(review, "worker_jobs", return_value={}), \
                patch.object(review, "download", side_effect=mocked_download):
            self.assertEqual(review.workflow(), 1)
        self.assertEqual(review.checksums(work / "report")["post-push-review.md"],
                         review.digest(summary.read_bytes()))
        self.assertIn("Artifact unavailable", summary.read_text())

    def test_download_zip_refuses_path_traversal(self):
        data = io.BytesIO()
        with zipfile.ZipFile(data, "w") as zipped:
            zipped.writestr("../tooling-identity.json", "{}")
        with self.assertRaises(EvidenceError):
            extract(data.getvalue(), self.root / "out")
        self.assertFalse((self.root / "out").exists())

    def test_stale_tip_stops_before_running_or_downloading(self):
        with patch.object(session, "ref", return_value="9" * 40), patch.object(session, "collection") as actions:
            with self.assertRaisesRegex(EvidenceError, "moved"):
                session.wait_run(IDENTITY["commit"], 0, "9" * 40)
            actions.assert_not_called()

    def test_job_api_refuses_a_worker_from_an_older_attempt(self):
        metadata = {"id": 9, "name": "fast / fast", "head_sha": IDENTITY["commit"], "run_id": 234,
                    "run_attempt": 1, "status": "completed", "conclusion": "success"}
        with patch("github_ci.collection", return_value=[metadata]):
            self.assertEqual(worker_jobs("234", "1", IDENTITY["commit"], review.PHASES)["fast"]["id"], 9)
            with self.assertRaisesRegex(EvidenceError, "not unique, completed and bound"):
                worker_jobs("234", "2", IDENTITY["commit"], review.PHASES)

    def test_handoff_rebuilds_report_from_same_attempt_without_git_write(self):
        paths = ["docs/scope.md"]
        bundles, outcomes = self.group(paths)
        workers = {phase: {"id": index + 900, "name": f"{phase} / {phase}", "conclusion": outcomes[phase]}
                   for index, phase in enumerate(review.PHASES)}
        published = self.root / "server-report"
        review.write_report(published, review.review(IDENTITY, paths, outcomes, bundles, worker_metadata=workers))
        run = {"id": 234, "run_attempt": 1, "conclusion": "success", "status": "completed", "head_sha": IDENTITY["commit"]}
        def download(name, _, destination, *arg):
            if name == report_name("234", "1"):
                shutil.copytree(published, destination)
                return 120
            for phase, (fixture_dir, artifact_id) in bundles.items():
                if name == raw_name(phase, "234", "1"):
                    shutil.copytree(fixture_dir, destination)
                    return artifact_id
            raise AssertionError(name)
        with patch.object(session, "wait_run", return_value=run), \
                patch.object(session, "identity_from_checkout", return_value=IDENTITY), \
                patch.object(session, "api", side_effect=[{"sha": IDENTITY["commit"], "tree": {"sha": IDENTITY["tree"]}}, run]), \
                patch.object(session, "worker_jobs", return_value=workers), \
                patch.object(session, "artifact_index", return_value=[]), patch.object(session, "download", side_effect=download), \
                patch.object(session, "ref", side_effect=[IDENTITY["commit"], "f" * 40]), \
                patch.object(session, "git") as git:
            result = session.read_run(IDENTITY["commit"], self.root / "handoff", 0, "f" * 40)
            git.assert_not_called()  # identity measurement is mocked above; neither path can mutate Git.
        self.assertEqual(result, "PASS")
        receipt = json.loads((self.root / "handoff/handoff-receipt.json").read_text())
        self.assertTrue(receipt["remote_tip_verified"])
        self.assertFalse(receipt["pushed_base_verified"])

    def test_reviewed_publication_uses_only_candidate_to_dev_ref(self):
        sha, base, main = IDENTITY["commit"], "f" * 40, "e" * 40
        plan = {"base": base, "main": main, "sha": sha, "outgoing_touched_paths": ["scripts/ci/run.py"]}
        digest = review.digest(json.dumps(plan, sort_keys=True).encode())
        out = self.root / "approved"
        with patch.object(session, "publication_plan", return_value=plan), \
                patch.object(session.subprocess, "run") as push, patch.object(session, "read_run", return_value="FAIL"), \
                patch.object(session, "ref", side_effect=[sha, main]):
            push.return_value.returncode, push.return_value.stdout, push.return_value.stderr = 0, b"", b""
            self.assertEqual(session.publish(out, digest, sha, 0, 0), "FAIL")
            args = push.call_args.args[0]
            self.assertEqual(args[-2:], ["origin", f"{sha}:{session.BRANCH_REF}"])
            self.assertNotIn("--force", args)
            push.assert_called_once()
        self.assertTrue((out / "round-0" / "reviewed-publication.json").is_file())

    def test_repair_cap_is_applied_before_any_git_or_network_action(self):
        with patch.object(session, "publication_plan") as plan:
            with self.assertRaisesRegex(EvidenceError, "three repair"):
                session.publish(self.root, "1" * 64, IDENTITY["commit"], 4, 0)
            plan.assert_not_called()

    def write_handoff(self, index, report, *, complete=True):
        out = self.root / f"round-{index}" / "handoff"
        out.mkdir(parents=True)
        write_json(out / "verified-report.json", report)
        write_json(out / "handoff-receipt.json", {
            "complete": complete, "pushed_base_verified": True, "remote_tip_verified": True,
            "report_sha256": review.digest((out / "verified-report.json").read_bytes()),
        })

    def test_repair_needs_independent_scope_and_stops_on_repetition_or_protected_paths(self):
        report = self.verdict(["artifacts/api-server/src/routes/map.ts"], {"fast": {"failing": 5}})
        self.write_handoff(0, report)
        plan = {"base": report["identity"]["commit"], "outgoing_touched_paths": ["scripts/ci/run.py"]}
        decision = {"approved_scope": True, "locally_verified": True,
                    "protected_or_owner_decision_required": False,
                    "confirmed_fingerprints": report["failure_fingerprints"],
                    "reviewer_evidence": "Offline test decision only"}
        session.eligible_repair(self.root, 1, plan, decision)
        with self.assertRaisesRegex(EvidenceError, "Independent confirmed"):
            session.eligible_repair(self.root, 1, plan, {})
        protected = {**plan, "outgoing_touched_paths": ["artifacts/api-server/src/routes/healthIntelligence.ts"]}
        with self.assertRaisesRegex(EvidenceError, "Protected"):
            session.eligible_repair(self.root, 1, protected, decision)
        upcoming = copy.deepcopy(report)
        upcoming["identity"]["commit"] = "9" * 40
        self.write_handoff(1, upcoming)
        with self.assertRaisesRegex(EvidenceError, "Unchanged failure fingerprint"):
            session.eligible_repair(self.root, 2, {**plan, "base": "9" * 40}, decision)


if __name__ == "__main__":
    unittest.main()
