from evidence import R, O, run, js, sha
import json
import re

P = R / "artifacts/rahal/lib/rawEvidence/persistence"
SDK = R / "generated-artifacts/p212-a34/sqlite-sdk"
NAPI = R / "generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node"
run("current-source-reconciliation-final", ["node", str(O / "reconcile.mjs")])
run("final-scoped-types", ["node", str(O / "check-source.mjs"), "final-scoped-types.json"])
run("final-new-focused-tests", ["node", "--experimental-strip-types", "--test",
    str(P / "integratedInspectionLifecycle.node.test.ts")])
run("compiler-identity", ["cc", "--version"])
run("tooling-node-identity", ["node", "-p", "JSON.stringify({path:process.execPath,version:process.version})"])
flags = ["cc", "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", "-mtls-dialect=gnu",
         "-I", str(SDK), "-I", str(NAPI),
         '-DRAHAL_SOURCE_BINDING_HEADER="' + str(O / "source-bindings.h") + '"']
# Header changes reach the real Guardian and lease/extension compilation units.
# Compile/link only; never dlopen or execute these production outputs.
changed = {"guardianGrantPolicyA417.node.h", "localStorageA40.node.h", "sourcePolicyA40.node.h"}
def closure(file, seen=None):
    seen = set() if seen is None else seen
    if file in seen:
        return seen
    seen.add(file)
    for name in re.findall(r'^\s*#include "([^"]+)"', file.read_text(), re.M):
        child = file.parent / name
        if child.is_file():
            closure(child, seen)
    return seen

builds = []
for name in ("inspectionGuardianA27.node.c", "catalogReaderA28.node.c",
             "catalogCombinedA28.node.c", "connectionHostA29.node.c", "runtimeTraceA28.node.c"):
    source = P / name
    inputs = closure(source)
    if not changed.intersection(p.name for p in inputs):
        continue
    target = O / (name + (".elf" if name == "inspectionGuardianA27.node.c" else ".so"))
    extra = [] if name == "inspectionGuardianA27.node.c" else ["-fPIC", "-shared"]
    if name == "catalogCombinedA28.node.c":
        extra += ["-DRAHAL_A30_REGISTERED_CLEANUP"]
    run("active-build-" + name, flags + extra + [str(source), "-o", str(target), "-ldl"])
    builds.append({"target": name, "sha256": sha(target.read_bytes()), "executed": False,
                   "source": {str(p.relative_to(R)): sha(p.read_bytes()) for p in sorted(inputs)},
                   "binding_header_sha256": sha((O / "source-bindings.h").read_bytes())})
js("current-native-builds.json", builds)
run("namespace-policy-build", flags + [str(P / "guardianNamespaceLifetime.node.test.c"),
    "-o", str(O / "guardian-namespace-policy-test"), "-ldl"])
run("namespace-policy-tests", [str(O / "guardian-namespace-policy-test")])
sizes = {}
for label, folder in (("before", O / "before-images" / P.relative_to(R)), ("after", P)):
    source = O / ("layout-" + label + ".c")
    source.write_text('#define main unused_layout_main\n#include "inspectionGuardianA27.node.c"\n#undef main\n'
        'char layout_base[sizeof(R403NamespaceImage)];\n'
        'char layout_base_hash[offsetof(R403NamespaceImage,sha)+1];\n'
        'char layout_object[sizeof(R40LocalObject)];\n'
        'char layout_refs[sizeof(R418ReferenceImage)];\n'
        'char layout_refs_legacy[sizeof(R420LegacyReferenceImage)];\n')
    target = O / ("layout-" + label + ".o")
    run("layout-compile-" + label, flags + ["-Wno-unused-function", "-I", str(folder),
        "-c", str(source), "-o", str(target)])
    run("layout-symbols-" + label, ["nm", "-S", str(target)])
    symbols = (O / ("layout-symbols-" + label + ".stdout")).read_text()
    sizes[label] = {m[2]: int(m[1], 16) for m in re.finditer(
        r"^[0-9a-f]+ ([0-9a-f]+) [A-Za-z] (layout_\w+)$", symbols, re.M)}
assert len(sizes["before"]) == 5 and sizes["before"] == sizes["after"], sizes
js("frozen-layout-comparison.json", sizes)
run("final-diff-check", ["git", "--no-optional-locks", "-c", "core.fsmonitor=false",
    "-c", "core.untrackedCache=false", "-c", "diff.autoRefreshIndex=false", "diff", "--check"])
