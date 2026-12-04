from evidence import R, O, run, js, sha
import json
import sys

phase = sys.argv[1]
suffix = sys.argv[2] if len(sys.argv)>2 else ""
p = "artifacts/rahal/lib/rawEvidence/persistence/"
inputs = {str(f.relative_to(R)): sha(f.read_bytes()) for f in (R / p).iterdir()
          if f.is_file()}
js(phase + suffix + "-inputs.json", inputs)
if phase == "static":
    run("scoped-types", ["node", str(O / "check-source.mjs")])
elif phase == "focused":
    run("new-focused-tests" + suffix, ["node", "--experimental-strip-types", "--test",
                            p + "integratedInspectionLifecycle.node.test.ts"])
    run("pure-native-policy-build", ["cc", "-D_GNU_SOURCE", "-std=c11", "-O2", "-Wall", "-Wextra",
        "-Werror", "-Igenerated-artifacts/p212-a34/sqlite-sdk",
        p + "guardianReadonlyGrant.node.test.c", "-o", str(O / "guardian-readonly-policy-test")])
    run("pure-native-policy", [str(O / "guardian-readonly-policy-test")])
    run("guardian-compile-only", ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror",
        "-Igenerated-artifacts/p212-a34/sqlite-sdk", "-fsyntax-only", p + "inspectionGuardianA27.node.c"])
    run("diff-check", ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
                     "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false", "diff", "--check"])
else:
    raise RuntimeError("Unknown phase")
