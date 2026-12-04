import sys
from pathlib import Path
sys.path.insert(0,str(Path.cwd()))
from scripts.p212.verification.engine import Evidence,source_binding,dependencies,P
out=Path(__file__).resolve().parent
node=Path("generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node")
e=Evidence(out/sys.argv[1],node);binding=source_binding(e.out)
sdk=Path("generated-artifacts/p212-a34/sqlite-sdk")
napi=Path("generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node")
for name in sys.argv[2:]:
 source=Path("scripts/p212")/name
 binary=e.compile(name.replace(".test.c",""),source,sdk,napi,binding)
 if binary:e.run(name,[binary],[*dependencies([source]),binary,binding],reuse=False)
e.finish("focused-native-controls",[])
