from pathlib import Path
import subprocess,json,sys
root=Path.cwd();out=Path(__file__).resolve().parent
args=sys.argv[1:];generation=args.pop(0) if args and args[0].startswith("revision-") else ""
groups=args or ["source","guardian","reader","host-abi","types","node","sqlite","r39","storage",
                      "ownership","mapping","provider","r5","sanitizers","threads","static"]
node=root/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/runtime/node-v26.13.0-linux-x64/bin/node"
results=[]
for group in groups:
 target=out/("component-"+group+("-"+generation if generation else ""))
 command=[sys.executable,"-B","-m","scripts.p212.verification.run",group,"--out",str(target),
          "--node",str(node),"--sdk",str(root/"generated-artifacts/p212-a34/sqlite-sdk"),
          "--napi",str(root/"generated-artifacts/p212-a33/runtime-recovery-public-verifier/headers/node-v26.13.0/include/node")]
 result=subprocess.run(command,capture_output=True)
 label=group+("-"+generation if generation else "")+"-driver"
 with (out/(label+".stdout")).open("xb") as f:f.write(result.stdout)
 with (out/(label+".stderr")).open("xb") as f:f.write(result.stderr)
 results.append({"group":group,"command":command,"exitCode":result.returncode})
 print(group,result.returncode,result.stdout.decode(errors="replace")[-1300:],result.stderr.decode(errors="replace")[-700:],flush=True)
with (out/("component-drivers-"+str(__import__("time").time_ns())+".json")).open("x") as f:json.dump(results,f,indent=2)
