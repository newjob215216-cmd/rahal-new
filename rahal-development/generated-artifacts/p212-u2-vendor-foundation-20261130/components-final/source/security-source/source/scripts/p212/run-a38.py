"""A38 bounded affected-source runner; never a unit acceptance/closure runner.
Reuse the A37 command recorder/build inventory via explicit asserted rewrites.
Both script hashes and every expanded command/input are retained. Historical
rounds are never rewritten; all new output is in a fresh A38 round.
"""
import hashlib
import os
import pathlib
import resource
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
old = ROOT / "scripts/p212/run-a37.py"
text = old.read_text()
def replace(before, after):
    global text
    assert text.count(before) == 1, "RUNNER_TEMPLATE_DIVERGED: " + before[:60]
    text = text.replace(before, after)

replace('generated-artifacts/p212-a37', 'generated-artifacts/p212-a38')
replace('prefix="rahal-p212-a37-"', 'prefix="rahal-p212-a38-"')
replace('    built = {}', '''    specs.append(("copy-close", "scripts/p212/copy-close-a38.c", ["-Wl,--wrap=close", "-ldl"]))
    specs.append(("broker-rights", "scripts/p212/broker-rights-a38.c", []))
    specs.append(("catalog-layout", "scripts/p212/catalog-layout-a38.c", ["-Igenerated-artifacts/p212-a34/sqlite-sdk"]))
    built = {}''')
replace('    for label in ["uncertain-close", "progress", "emitter", "layout", "guardian-layout"]:',
        '    for label in ["uncertain-close", "progress", "emitter", "layout", "guardian-layout", "catalog-layout"]:')
replace('    for label, count in [("registry-io", 18), ("unlink", 5)]:',
        '    for label, count in [("registry-io", 18), ("unlink", 5), ("copy-close", 6), ("broker-rights", 10)]:')
replace('    run("storage-types",', '''    diagnostic = OUT / "reader-limits.so"
    diagnostic_code, _ = run("reader-limits-build", ["cc", *flags, "-fPIC", "-shared",
        "-Igenerated-artifacts/p212-a34/sqlite-sdk", "scripts/p212/reader-limits-a38.c", "-o", str(diagnostic)])
    if not diagnostic_code:
        diagnostic.chmod(0o444)
    run("storage-types",''')
replace('        "scripts/p212/export-a37.ts"])',
        '        "scripts/p212/export-a37.ts", "scripts/p212/reader-profile-a38.ts"])')
replace('        scoped = {**ENV,',
        '''        assert not diagnostic_code, "DIAGNOSTIC_BUILD_FAILED"
        scoped = {**ENV, "RAHAL_P212_LIMITS_PATH": str(diagnostic),
                  "RAHAL_P212_LIMITS_PATH_SHA256": sha(diagnostic),''')
replace('"RAHAL_P212_READER_SHA256": sha(reader)}',
        '"RAHAL_P212_READER_SHA256": sha(reader), "RAHAL_P212_READER_PATH_SHA256": sha(reader)}')
replace('("reader-boundaries", "reader-boundaries-a37.ts")]:',
        '("reader-boundaries", "reader-boundaries-a37.ts"), ("reader-profile", "reader-profile-a38.ts")]:')
# Export's round allowlist is deliberately left unchanged; use a separate
# immutable bridge output outside a37 instead of spoofing an A37 round.
replace('        run("matrices", [str(node), "--experimental-strip-types", "scripts/p212/export-a37.ts",',
        '        run("matrices", [str(node), "--experimental-strip-types", "scripts/p212/export-a38.ts",')
replace('    for path in ["checkpoint-a37.py", "run-a37.py", "package-a37.py"]:',
        '    for path in ["preflight-a38.py", "run-a38.py", "package-a38.py"]:')
replace('        p = subprocess.run(args, env=env or ENV, capture_output=True, timeout=180)',
        '        p = subprocess.run(args, env=env or ENV, capture_output=True, timeout=120, preexec_fn=limits38)')
replace('    print(label, code, flush=True)',
        '''    if len(stdout) > 8388608 or len(stderr) > 1048576:
        records[-1]["asExpected"] = False
        records[-1]["outputBoundExceeded"] = True
    print(label, code, flush=True)''')

def limits38():
    resource.setrlimit(resource.RLIMIT_CPU, (60, 60))
    resource.setrlimit(resource.RLIMIT_FSIZE, (16777216, 16777216))
    resource.setrlimit(resource.RLIMIT_NOFILE, (256, 256))
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))

scope = {"__file__": str(ROOT/"scripts/p212/run-a38.py"), "__name__": "__main__", "limits38": limits38}
exec(compile(text, str(old)+"[A38-explicit-expansion]", "exec"), scope)
