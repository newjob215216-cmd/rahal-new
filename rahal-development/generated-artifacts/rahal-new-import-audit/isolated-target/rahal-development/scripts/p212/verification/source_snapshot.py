"""Reuse canonical source policy for a credential-excluding scanner input.
No historical source restoration, symlink following or Git writes."""
from pathlib import Path
import hashlib, json, runpy, sys

root=Path.cwd()
out=Path(sys.argv[1]).resolve()
if not out.is_relative_to(root/"generated-artifacts"):
    raise ValueError("SOURCE_SCAN_OUTPUT_BOUNDARY")
out.mkdir(exist_ok=False)
manifest=runpy.run_path(str(root/"scripts/rahal_source_manifest.py"))
scopes=[("artifacts",), tuple(sorted(p.name for p in root.iterdir()
    if p.name not in {"artifacts",".git","node_modules","generated-artifacts","attached_assets",
                      ".local",".cache",".agents",".config"}))]
scopes[1]=(*scopes[1],".agents/skills")
files={}
for i,scope in enumerate(scopes):
    part=manifest["snapshot"](root,scope)
    (out/f"manifest-{i}.json").write_text(json.dumps(part,indent=2))
    files.update(part["files"])
destination=out/"source"
for name,entry in files.items():
    if entry["kind"]!="file": continue
    data=(root/name).read_bytes()
    if hashlib.sha256(data).hexdigest()!=entry["sha256"]:
        raise ValueError("SOURCE_CHANGED_DURING_SCAN_SNAPSHOT")
    target=destination/name
    target.parent.mkdir(parents=True,exist_ok=True)
    with target.open("xb") as stream: stream.write(data)
(out/"inventory.json").write_text(json.dumps({
    "policy":"scripts/rahal_source_manifest.py v2; excluded credentials/data before read",
    "files":files,"scope":"ELIGIBLE_FIRST_PARTY_SOURCE_NOT_PRIVATE_ENVIRONMENT_OR_HISTORY",
},indent=2))
print(json.dumps({"eligibleSourceFiles":len(files),"sourceDirectory":str(destination)}))
