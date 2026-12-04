"""CI tooling regressions. No application, PostgreSQL, SQLite or provider execution."""
import copy
import importlib.util
import json
import os
from pathlib import Path
import tempfile
import sys
import unittest
from unittest.mock import patch

HERE = Path(__file__).resolve().parent


def load(name):
    spec = importlib.util.spec_from_file_location(name, HERE / (name + ".py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


runner = load("run")
sync = load("sync_skills")


class ToolingTests(unittest.TestCase):
    def test_fast_always_checks_historical_types_without_native_execution(self):
        historical = ["pnpm", "--filter", "@workspace/api-server",
                      "run", "typecheck:historical-health"]
        for paths in (None, ["docs/example.md"],
                      ["scripts/ci/commands.json"],
                      ["artifacts/api-server/src/routes/map.ts"]):
            with self.subTest(paths=paths):
                commands = runner.required_commands("fast", paths)
                self.assertEqual(commands.count(historical), 1)
                self.assertIn(["pnpm", "run", "typecheck"], commands)
                self.assertFalse(any("qualificationRunA29.node.py" in part
                                     or "build-a422.py" in part
                                     for command in commands for part in command))

    def test_manual_selects_supported_components_and_native_blocker(self):
        groups, native = runner.component_plan(None)
        self.assertEqual(set(groups), set(runner.CONFIG["components"]))
        self.assertTrue(native)

    def test_docs_do_not_invent_component_tests(self):
        self.assertEqual(runner.component_plan(["docs/example.md"]), ([], False))
        self.assertFalse(runner.integration_needed(["docs/example.md"]))

    def test_storage_mapping(self):
        self.assertEqual(runner.component_plan(["artifacts/api-server/src/lib/storage/r2Adapter.ts"]), (["storage"], False))

    def test_native_mapping_never_uses_node22_as_qualification(self):
        self.assertEqual(runner.component_plan([runner.PERSISTENCE + "sqlite.node.ts"]), ([], True))

    def test_shared_inputs_require_all_components(self):
        for p in ("pnpm-lock.yaml", "package.json", "scripts/ci/run.py"):
            self.assertTrue(runner.component_plan([p])[1])

    def test_independent_gps_mapping(self):
        self.assertEqual(runner.component_plan(["artifacts/rahal/lib/gps.ts"]), (["gps"], False))

    def test_fixture_rejects_live_hosts_or_non_ci(self):
        for url in ("postgres://postgres:x@db.example:5432/rahal_ci",
                    "postgres://postgres:x@127.0.0.1:5432/production",
                    "postgres://postgres:x@127.0.0.1:9999/rahal_ci"):
            with self.assertRaises(RuntimeError):
                runner.fixture_environment({"GITHUB_ACTIONS": "true", "CI_DATABASE_URL": url})
        with self.assertRaises(RuntimeError):
            runner.fixture_environment({})

    def test_fixture_accepts_only_disposable_localhost(self):
        url = "postgresql://postgres:ci_fixture_only@127.0.0.1:5432/rahal_ci"
        env = runner.fixture_environment({"GITHUB_ACTIONS": "true", "CI_DATABASE_URL": url})
        self.assertEqual(env["DATABASE_URL"], url)
        self.assertEqual(env["MIGRATION_DATABASE_URL"], url)
        self.assertEqual(env["NODE_ENV"], "test")

    def test_fixture_rejects_url_option_overrides(self):
        with self.assertRaises(RuntimeError):
            runner.fixture_environment({
                "GITHUB_ACTIONS": "true",
                "CI_DATABASE_URL": "postgresql://postgres:ci_fixture_only@127.0.0.1:5432/rahal_ci?host=remote.invalid",
            })

    def test_no_local_application_execution(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaises(RuntimeError):
                runner.execute("fast")

    def test_credentials_redacted(self):
        text = runner.scrub("postgresql://u:private@127.0.0.1/db https://u:private@host Authorization: Bearer private")
        self.assertNotIn("private", text)

    def test_conservative_triage_suggestions(self):
        for log, expected in [
            ("assert expected true", "Unknown / Insufficient Evidence"),
            ("test syntax broken", "Test Defect"),
            ("SIGSEGV", "Runtime Failure"),
            ("ERR_MODULE_NOT_FOUND", "Dependency Failure"),
            ("unknown option", "Configuration Failure"),
            ("deadline timed out", "Unknown / Insufficient Evidence"),
            ("manifest missing", "Evidence Failure"),
        ]:
            self.assertEqual(runner.triage(log), expected)

    def test_exact_generated_mirrors_and_drift_refusal(self):
        self.assertEqual(len(sync.NAMES), 8)
        self.assertIn("rahal-dev-loop", sync.NAMES)
        with tempfile.TemporaryDirectory() as tmp, patch.object(sync, "ROOT", Path(tmp)):
            root = Path(tmp)
            for name in sync.NAMES:
                p = root / ".agents/skills" / name / "SKILL.md"
                p.parent.mkdir(parents=True)
                p.write_text(f"canonical {name}\n")
            self.assertEqual(len(sync.synchronize(False)), len(sync.NAMES))
            self.assertFalse(sync.synchronize(True))
            self.assertFalse(sync.synchronize(False))
            mtimes = {p: p.stat().st_mtime_ns for p in (root / ".github/skills").rglob("SKILL.md")}
            self.assertFalse(sync.synchronize(True))
            self.assertEqual(mtimes, {p: p.stat().st_mtime_ns for p in mtimes})
            mirror = root / ".github/skills" / sync.NAMES[0] / "SKILL.md"
            mirror.write_text("drift")
            self.assertEqual(len(sync.synchronize(False)), 1)
            extra = mirror.parent / "unexpected.md"
            extra.write_text("unexpected")
            self.assertTrue(sync.synchronize(True))
            self.assertTrue(extra.exists())  # Never delete unapproved extra content.

    def test_missing_canonical_skill_is_reported(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(sync, "ROOT", Path(tmp)):
            for name in sync.NAMES:
                p = Path(tmp) / ".agents/skills" / name / "SKILL.md"
                p.parent.mkdir(parents=True)
                p.write_text(name)
            self.assertFalse(sync.synchronize(True))
            (Path(tmp) / ".agents/skills/test-failure-triage/SKILL.md").unlink()
            self.assertTrue(any("test-failure-triage" in message
                                for message in sync.synchronize(False)))

    def test_output_path_cannot_escape_generated_evidence(self):
        for value in ("/tmp/escape", "generated-artifacts/ci/../outside", "source"):
            with patch.dict(os.environ, {"CI_EVIDENCE_DIR": value}):
                with self.assertRaises(RuntimeError):
                    runner.output_dir()

    def test_extra_canonical_skill_cannot_be_silently_omitted(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(sync, "ROOT", Path(tmp)):
            extra = Path(tmp) / ".agents/skills/unapproved/SKILL.md"
            extra.parent.mkdir(parents=True)
            extra.write_text("not in approved set")
            failures = sync.synchronize(False)
            self.assertTrue(any("Unexpected canonical file" in value for value in failures))

    def test_native_inventory_is_not_a_complete_acceptance_claim(self):
        self.assertEqual(runner.CONFIG["native_inventory"]["state"], "BLOCKED_NOT_COMPLETE_U2_ACCEPTANCE")
        self.assertNotEqual(runner.CONFIG["native_inventory"]["node"], runner.CONFIG["tooling_node"])

    def test_recorder_keeps_original_failure_without_retry(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp)
            command = [sys.executable, "-c", "print('assert failure'); raise SystemExit(7)"]
            self.assertTrue(runner.record(command, "fixture", out, dict(os.environ)))
            receipt = json.loads((out / "fixture.json").read_text())
            self.assertEqual(receipt["exit_code"], 7)
            self.assertEqual(receipt["retries"], 0)
            self.assertIn("assert failure", (out / "fixture.log").read_text())


if __name__ == "__main__":
    unittest.main()
