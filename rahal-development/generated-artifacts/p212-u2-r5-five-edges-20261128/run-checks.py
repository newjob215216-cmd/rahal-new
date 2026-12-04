"""Reuse the approved isolated runner, replacing only its prior-case AST check."""
from pathlib import Path
import hashlib
import json

base = Path(__file__).resolve().parent
original = Path("generated-artifacts/p212-u2-r5-deferred-adversarial-20261128/run-checks.py")
source = original.read_text()
start = source.index("# Existing test calls remain byte-identical;")
end = source.index('identities("before")',start)
replacement = '''# Unchanged prior runtime helpers/cases retain their previous evidence.
result = command("preserved-prior-runtime",[tooling_node,str(BASE/"preserve-prior-runtime.mjs"),
    str(BASE/"before-images"/test_path),str(ROOT/test_path)])
assert result.returncode == 0
'''
adapted = source[:start]+replacement+source[end:]
path = base/"adapted-runner.py"
if not path.exists():
    with path.open("x") as f:
        f.write(adapted)
    with (base/"RUNNER_ADAPTATION.json").open("x") as f:
        json.dump({"original":str(original),"originalSHA256":hashlib.sha256(source.encode()).hexdigest(),
                   "adaptedSHA256":hashlib.sha256(adapted.encode()).hexdigest(),
                   "change":"Only replace the previous six-case AST check with full prior-runtime/case preservation."},f,indent=2)
else:
    assert path.read_text() == adapted
exec(compile(adapted,str(path),"exec"),{"__file__":str(path),"__name__":"__main__"})
