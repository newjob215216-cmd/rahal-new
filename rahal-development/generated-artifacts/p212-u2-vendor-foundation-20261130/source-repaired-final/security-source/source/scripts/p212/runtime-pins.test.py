"""Pure maintained-source pin regression. Never import/execute a target module."""
import ast
import hashlib
import json
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[2]
P = "artifacts/rahal/lib/rawEvidence/persistence/"
NODE = "0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b"
SUPPORT = "39ee6c3b4cc4ad39b797c561df097360dd4e45b6dfb78fe252910710b810e621"
SUPPORT_PATH = "/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1"
SQLITE_SOURCE = "2026-10-09 15:46:58 be8d059e9a49089ab2dce5ed26dd87aaf598fdc5fbe0b107c0dd758464bcd5e3"
ARCHIVE = "d28a96af6c38596f6d9d97c0ee531c13d238d757742387d1928de822d959e997"

# Exact expected quoted pin counts, not counts learned from the source under test.
# Existing canonical consumers are covered as well as the corrected consumers.
CONSUMERS = {
    "buildA28.node.mjs": (1, 1),
    "buildA29.node.mjs": (1, 1),
    "focusedA30.node.py": (1, 1),
    "inspectionActualA26.node.ts": (1, 0),
    "inspectionActualA27.node.ts": (1, 0),
    "inspectionBuildA24.node.mjs": (1, 1),
    "inspectionFocusedA24.node.ts": (1, 0),
    "inspectionFocusedA25.node.ts": (1, 0),
    "inspectionGuardianA27.node.c": (1, 0),
    "inspectionMappingA25.node.ts": (1, 0),
    "inspectionPins.node.ts": (1, 1),
    "inspectionRunA26.node.py": (1, 0),
    "inspectionRunA27.node.py": (1, 1),
    "inspectionSourceA25.node.ts": (1, 0),
    "inspectionSupervisor.node.ts": (1, 1),
    "qualification.node.test.ts": (1, 0),
    "runtimeClosureA28.node.ts": (1, 1),
    "runtimeScopeA30.node.py": (1, 0),
    "runtimeTraceA28.node.c": (1, 0),
    "scratchCleanupA30.node.py": (1, 1),
    "sqlite.node.test.ts": (3, 0),
    "sqlite.node.ts": (1, 0),
    "scripts/ci/commands.json": (1, 1),
    "scripts/p212/build-a413.py": (1, 1),
    "scripts/p212/build-a415.py": (1, 1),
    "scripts/p212/build-a416.py": (1, 1),
    "scripts/p212/build-a417.py": (1, 1),
    "scripts/p212/build-a418.py": (2, 2),
    "scripts/p212/build-a422.py": (1, 1),
    "scripts/p212/build-check-a34.mjs": (1, 1),
    "scripts/p212/check-a411.py": (1, 1),
    "scripts/p212/deliver-a412.py": (1, 1),
    "scripts/p212/external-build-a34.py": (1, 1),
    "scripts/p212/external-runner-a361.py": (1, 1),
    "scripts/p212/focused-a409.py": (1, 1),
    "scripts/p212/loader-a40.mjs": (0, 1),
    "scripts/p212/mapping-forensic-a34.py": (1, 1),
    "scripts/p212/reader-boundaries-a37.ts": (1, 0),
    "scripts/p212/reader-profile-a38.ts": (1, 0),
    "scripts/p212/recover-runtime-a33.py": (1, 1),
    "scripts/p212/run-a361.py": (1, 1),
    "scripts/p212/run-a37.py": (1, 1),
    "scripts/p212/run-a39.py": (1, 1),
    "scripts/p212/run-a40.py": (1, 1),
    "scripts/p212/run-a402.py": (1, 1),
    "scripts/p212/run-a403.py": (1, 1),
    "scripts/p212/run-a405.py": (1, 1),
    "scripts/p212/run-a407.py": (1, 1),
    "scripts/p212/run-a408-storage.py": (1, 1),
    "scripts/p212/run-a408.py": (1, 1),
    "scripts/p212/run-native.py": (1, 0),
    "scripts/p212/runtime-qualification-a33.mjs": (1, 1),
    "scripts/p212/runtime-recovery.test.py": (1, 1),
}
CONSUMERS = {name if name.startswith("scripts/") else P + name: counts
             for name, counts in CONSUMERS.items()}

# These are historical report generators/comparisons, not alternative runtime
# approvals. Whole-file binding prevents the exemption hiding a changed guard.
HISTORICAL = {
    "scripts/p212/build-a418.py":
        "7b8a9c86e275061667ed7a4fdc5b6fe5e45d1bf5b8806e33d397054cf84b683d",
    "scripts/p212/package-a421.py":
        "80ab52cc8e6b8381606e711bc62babd5e25db131278b00f867b6966b1ac5d9bf",
    "scripts/p212/package-a422.py":
        "e7af80d1a4ab628f39d1d473fcb60996adc35adc8b08f46be28985c213fa8cfe",
}


def validate_consumer(name, text):
    quoted = [value for _, value in re.findall(r"""(['"])([0-9a-f]{64})\1""", text)]
    actual = (quoted.count(NODE), quoted.count(SUPPORT))
    if actual != CONSUMERS[name]:
        raise AssertionError(f"{name}: canonical pin counts {actual}, expected {CONSUMERS[name]}")


def validate_critical(name, text):
    compact = re.sub(r"\s+", "", text)
    fragments = {
        P + "sqlite.node.ts": [
            f"insist(createHash('sha256').update(readFileSync('/proc/self/exe')).digest('hex')==='{NODE}','REFERENCE_EXECUTABLE_MISMATCH')",
        ],
        P + "inspectionGuardianA27.node.c": [
            f'r416_seal_image_limit(argv[4],"{NODE}",256*1024*1024)',
            'need(runtime416>=24&&channel416>=24&&owner_cgroup416>=0,"owner-exec-pinned-inputs")',
        ],
        P + "runtimeTraceA28.node.c": [
            f'!strcmp(hash,"{NODE}"),"EXACT_SEALED_NODE_AT_EXEC")',
        ],
        P + "inspectionPins.node.ts": [
            "insist(actual===A22_NATIVE_PINS[kind],'A22_ARTIFACT_DIGEST')",
            f"supportPath:'{SUPPORT_PATH}'",
        ],
        P + "inspectionSupervisor.node.ts": [
            f"insist(awaitdigest(process.execPath,chunk)==='{NODE}','REFERENCE_EXECUTABLE_MISMATCH')",
            f"insist(awaitdigest(support,chunk)==='{SUPPORT}','REFERENCE_SUPPORT_LIBRARY_MISMATCH')",
        ],
    }
    for fragment in fragments.get(name, []):
        if fragment not in compact:
            raise AssertionError(f"{name}: strict pin check/context missing")


def validate_no_unreviewed_rotations(sources):
    old = (NODE[1:] + NODE[0], SUPPORT[2:] + SUPPORT[:2])
    for name, text in sources.items():
        if any(value in text for value in old):
            if name not in HISTORICAL or hashlib.sha256(text.encode()).hexdigest() != HISTORICAL[name]:
                raise AssertionError(f"{name}: unreviewed rotated runtime identity")


class RuntimePinRegression(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.sources = {name: (ROOT / name).read_text() for name in CONSUMERS}

    def test_all_53_maintained_consumers_require_canonical_pins(self):
        self.assertEqual(len(CONSUMERS), 53)
        for name, text in self.sources.items():
            with self.subTest(path=name):
                validate_consumer(name, text)
                validate_critical(name, text)

    def test_every_node_consumer_rejects_rotated_or_unrelated_digest(self):
        for name, text in self.sources.items():
            if not CONSUMERS[name][0]:
                continue
            for invalid in [NODE[1:] + NODE[0], "f" * 64, ARCHIVE, "", "invalid"]:
                with self.subTest(path=name, supplied=invalid):
                    with self.assertRaises(AssertionError):
                        validate_consumer(name, text.replace(NODE, invalid))

    def test_every_support_consumer_rejects_rotated_or_unrelated_digest(self):
        for name, text in self.sources.items():
            if not CONSUMERS[name][1]:
                continue
            for invalid in [SUPPORT[2:] + SUPPORT[:2], "e" * 64, NODE, "", "invalid"]:
                with self.subTest(path=name, supplied=invalid):
                    with self.assertRaises(AssertionError):
                        validate_consumer(name, text.replace(SUPPORT, invalid))

    def test_removed_store_check_is_detected_without_constructing_store(self):
        name = P + "sqlite.node.ts"
        text = self.sources[name].replace("insist(createHash", "Boolean(createHash")
        with self.assertRaises(AssertionError):
            validate_critical(name, text)

    def test_removed_guardian_seal_check_is_detected_without_launch(self):
        name = P + "inspectionGuardianA27.node.c"
        text = self.sources[name].replace("r416_seal_image_limit(argv[4]", "unverified_image(argv[4]")
        with self.assertRaises(AssertionError):
            validate_critical(name, text)

    def test_inverted_trace_comparison_is_detected_without_tracing(self):
        name = P + "runtimeTraceA28.node.c"
        with self.assertRaises(AssertionError):
            validate_critical(name, self.sources[name].replace("!strcmp(hash,", "strcmp(hash,"))

    def test_build_input_and_ci_inventory_agree(self):
        tree = ast.parse(self.sources["scripts/p212/build-a422.py"])
        constants = {node.targets[0].id: ast.literal_eval(node.value)
                     for node in tree.body if isinstance(node, ast.Assign)
                     and isinstance(node.targets[0], ast.Name)
                     and node.targets[0].id in {"NODE_PIN", "SUPPORT_PIN", "ARCHIVE_PIN"}}
        inventory = json.loads(self.sources["scripts/ci/commands.json"])["native_inventory"]
        self.assertEqual(constants, {"NODE_PIN": NODE, "SUPPORT_PIN": SUPPORT, "ARCHIVE_PIN": ARCHIVE})
        self.assertEqual(inventory["node_sha256"], NODE)
        self.assertEqual(inventory["support_sha256"], SUPPORT)
        self.assertEqual(inventory["node"], "26.13.0")
        self.assertEqual(inventory["sqlite"], "3.54.0")
        self.assertEqual(inventory["sqlite_source_id"], SQLITE_SOURCE)
        self.assertEqual(inventory["state"], "BLOCKED_NOT_COMPLETE_U2_ACCEPTANCE")

    def test_exact_support_path_and_sqlite_identity_are_preserved(self):
        self.assertIn(SUPPORT_PATH, self.sources[P + "inspectionPins.node.ts"])
        self.assertIn(SQLITE_SOURCE, self.sources[P + "inspectionPins.node.ts"])
        self.assertIn(SQLITE_SOURCE, self.sources[P + "runtimeClosureA28.node.ts"])
        actor = (ROOT / P / "actorExecA416.node.h").read_text()
        self.assertIn('#define R416_ATOMIC_DIRECTORY "' + str(Path(SUPPORT_PATH).parent) + '"', actor)

    def test_old_literals_remain_only_in_reviewed_forensic_source(self):
        sources = {}
        for folder in [ROOT / P, ROOT / "scripts/p212"]:
            for path in folder.rglob("*"):
                if path.suffix not in {".py", ".ts", ".mjs", ".c", ".h"} or not path.is_file():
                    continue
                if "native-artifacts" in path.parts or "node_modules" in path.parts:
                    continue
                sources[str(path.relative_to(ROOT))] = path.read_text()
        validate_no_unreviewed_rotations(sources)

    def test_new_unreviewed_consumer_cannot_reintroduce_rotated_pins(self):
        for bad in [NODE[1:] + NODE[0], SUPPORT[2:] + SUPPORT[:2]]:
            with self.assertRaises(AssertionError):
                validate_no_unreviewed_rotations({"new-runtime.node.ts": "const pin='" + bad + "';"})

    def test_historical_exemptions_cannot_hide_source_edits(self):
        for name, digest in HISTORICAL.items():
            text = (ROOT / name).read_text()
            self.assertEqual(hashlib.sha256(text.encode()).hexdigest(), digest)
            validate_no_unreviewed_rotations({name: text})
            with self.assertRaises(AssertionError):
                validate_no_unreviewed_rotations({name: text + "\n# edited"})

    def test_owner_supersession_record_names_the_exact_approved_pair(self):
        decision = (ROOT / "docs/authority/u2-runtime-fingerprint-reconciliation-20261128.md").read_text()
        for value in [NODE, SUPPORT, SUPPORT_PATH, SQLITE_SOURCE,
                      "a1d85a79f4dab08994b0ca1ca7f3886f7776c9dbbfae404d8105a879893e5b06"]:
            self.assertIn(value, decision)
        self.assertIn("supersedes A40.22", decision)
        self.assertIn("NOT ACTIVATED", decision)


if __name__ == "__main__":
    unittest.main()
