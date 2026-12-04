# Non-null log digest correction

## Scope and result

Exactly two source files changed: scripts/ci/triage.py and scripts/ci/test_triage.py. The production change is a single condition: test for None rather than truthiness. Every explicitly supplied non-null digest is compared against the actual SHA-256, including empty strings, false, zero, empty lists/objects and invalid strings. Any difference adds an integrity issue and yields Evidence Failure / PROVISIONAL. Absent/null digests preserve existing behavior, including legitimate BLOCKED_NOT_RUN receipts with no expected log.

## New focused tests

- test_supplied_digest_empty_string_is_an_evidence_failure: blocked receipt with an empty supplied digest and an existing log.
- test_supplied_digest_invalid_values_are_evidence_failures: failed-command receipts with False, 0, 0.0, [], {}, invalid text and a wrong 64-character digest.
- test_supplied_digest_correct_value_preserves_blocker: correct digest with existing log retains Runtime Failure / BLOCKED.
- test_supplied_digest_absent_or_null_preserves_no_log_blocker: absent/null digest without a log retains Runtime Failure / BLOCKED / NOT RUN.

## Exact validation commands and results

### Focused digest regressions: 4 passed

```sh
python3 -B -m unittest discover -s scripts/ci -p test_triage.py -k supplied_digest -v
```

Exit: 0; raw log: `validation/focused-digest-tests.log`.

### Complete tooling suite: 48 passed (includes the four new tests)

```sh
python3 -B -m unittest discover -s scripts/ci -p 'test_*.py' -v
```

Exit: 0; raw log: `validation/complete-tooling-regression.log`.

### Mirrors: seven exact matches

```sh
python3 -B scripts/ci/sync_skills.py --check
```

Exit: 0; raw log: `validation/mirror-verification.log`.

### Fresh scoped manifest: 23 files

```sh
python3 -B scripts/rahal_source_manifest.py create --output generated-artifacts/triage-digest-correction/1795475277255850540/source-manifest.json --scope scripts/ci --scope scripts/rahal_source_manifest.py --scope .agents/skills --scope .github/skills
```

Exit: 0; raw log: `validation/manifest-create.log`.

### Manifest verification: added 0 / removed 0 / changed 0

```sh
python3 -B scripts/rahal_source_manifest.py verify --manifest generated-artifacts/triage-digest-correction/1795475277255850540/source-manifest.json
```

Exit: 0; raw log: `validation/manifest-verification.log`.

### git diff --check: passed

```sh
git --no-optional-locks -c core.fsmonitor=false -c core.untrackedCache=false -c diff.autoRefreshIndex=false diff --check
```

Exit: 0; raw log: `validation/diff-check.log`.

## Preservation evidence

- branch: `chore/dev-workspace-auth-hardening`.
- head: `524aa1ac35733c84981179203ab1e84ce92f0c30`.
- tree: `de599b4725c12bfd29091a88ab05c29429830cc4`.
- index_sha256: `d744014b38a60fb9e5b2192b8d5fb81016b5adacf1fa8df9a42db61212e479d3`.
- history_sha256: `2906f5bd117aa89aee925551a3a176c54db8c079250e8d909905811b66488eab`.

All five identities match entry exactly. No staging, commits, pushes, branch operations or index refresh occurred. The current task began at the HEAD recorded above; no older source package was restored. All 4664 other tracked source files retained their hashes. All 294 prior evidence files retained their hashes, including raw receipts/logs/artifacts, prior correction packages and historical hash records. Application code, workflow definitions, composite actions, configuration and qualification procedures are unchanged. No application suite, GitHub Actions trigger, startup, live-service access or qualification operation occurred. Qualification state was not changed.

Working tree now has the two authorized unstaged modifications only. Complete before-images, before/after hashes, final scoped manifest, exact patch and raw validation logs are included. Ready for Owner review; no remaining blocker to this correction.

## Complete exact diff

```diff
diff --git a/scripts/ci/test_triage.py b/scripts/ci/test_triage.py
index a8b52da4d60be531994a71ab0060e64aae11e392..9fa8c8d7b6a61375ee8c2fd450b95d612cb40525 100644
--- a/scripts/ci/test_triage.py
+++ b/scripts/ci/test_triage.py
@@ -113,6 +113,53 @@ class TriageTests(unittest.TestCase):
             self.assertEqual(finding["disposition"], "PROVISIONAL")
             self.assertTrue(any("Log digest does not match" in x for x in finding["missing_evidence"]))
 
+    def test_supplied_digest_empty_string_is_an_evidence_failure(self):
+        with tempfile.TemporaryDirectory() as tmp:
+            root = Path(tmp)
+            self.blocked_fixture(root, log_sha256="")
+            (root / "component-blocked-0.log").write_bytes(b"preflight evidence\n")
+            finding = triage.build_packet(root, self.context())["findings"][0]
+            self.assertEqual(finding["classification"], "Evidence Failure")
+            self.assertEqual(finding["disposition"], "PROVISIONAL")
+            self.assertTrue(any("Log digest does not match" in x for x in finding["missing_evidence"]))
+
+    def test_supplied_digest_invalid_values_are_evidence_failures(self):
+        for value in (False, 0, 0.0, [], {}, "not-a-digest", "0" * 64):
+            with self.subTest(value=value), tempfile.TemporaryDirectory() as tmp:
+                root = Path(tmp)
+                receipt = self.fixture(root)
+                receipt["log_sha256"] = value
+                (root / "fast-00.json").write_text(json.dumps(receipt))
+                finding = triage.build_packet(root, self.context())["findings"][0]
+                self.assertEqual(finding["classification"], "Evidence Failure")
+                self.assertEqual(finding["disposition"], "PROVISIONAL")
+                self.assertTrue(any("Log digest does not match" in x for x in finding["missing_evidence"]))
+
+    def test_supplied_digest_correct_value_preserves_blocker(self):
+        with tempfile.TemporaryDirectory() as tmp:
+            root = Path(tmp)
+            data = b"preflight evidence\n"
+            digest = hashlib.sha256(data).hexdigest()
+            self.blocked_fixture(root, log_sha256=digest)
+            (root / "component-blocked-0.log").write_bytes(data)
+            finding = triage.build_packet(root, self.context())["findings"][0]
+            self.assertEqual(finding["classification"], "Runtime Failure")
+            self.assertEqual(finding["disposition"], "BLOCKED")
+            self.assertEqual(finding["references"]["log_sha256"], digest)
+            self.assertEqual(finding["missing_evidence"], [])
+
+    def test_supplied_digest_absent_or_null_preserves_no_log_blocker(self):
+        for fields in ({}, {"log_sha256": None}):
+            with self.subTest(fields=fields), tempfile.TemporaryDirectory() as tmp:
+                root = Path(tmp)
+                self.blocked_fixture(root, **fields)
+                finding = triage.build_packet(root, self.context())["findings"][0]
+                self.assertEqual(finding["classification"], "Runtime Failure")
+                self.assertEqual(finding["disposition"], "BLOCKED")
+                self.assertEqual(finding["execution_status"], "NOT RUN")
+                self.assertIsNone(finding["references"]["log"])
+                self.assertEqual(finding["missing_evidence"], [])
+
     def test_blocked_corrupt_json_receipt_is_rejected(self):
         with tempfile.TemporaryDirectory() as tmp:
             root = Path(tmp)
diff --git a/scripts/ci/triage.py b/scripts/ci/triage.py
index 09638b70e6b560b192eab59504ad73de2bef9eac..a93834f3157aac796923b547c25ec52ad0c671e5 100644
--- a/scripts/ci/triage.py
+++ b/scripts/ci/triage.py
@@ -186,7 +186,7 @@ def build_packet(root, context=None):
             sampled = len(data) > 128 * 1024
             text = (data[:65536] + b"\n[SIGNATURE SAMPLE GAP]\n" + data[-65536:]
                     if sampled else data).decode(errors="replace")
-            if receipt.get("log_sha256") and receipt["log_sha256"] != log_hash:
+            if receipt.get("log_sha256") is not None and receipt["log_sha256"] != log_hash:
                 missing.append("Log digest does not match original receipt; evidence integrity unresolved.")
         elif not blocked or receipt.get("log_sha256") is not None:
             missing.append("Referenced command log missing." if blocked else "Original command log missing.")
```
