"""Fresh evidence generation: never rewrite the earlier source/receipt generation."""
from pathlib import Path
import shutil,runpy,json
parent=Path(__file__).resolve().parent
child=parent/"complete-delivery"
child.mkdir(exist_ok=False)
for path in sorted(parent.iterdir()):
 if path.is_file() and (path.name.startswith("before-") or path.suffix in
   {".stdout",".stderr",".d",".su",".so",".o",".mjs",".py",".c"} or path.name.endswith(".receipt.json")):
  shutil.copy2(path,child/path.name)
derived={"CHANGED_FILES.json","DIFF_RECONSTRUCTION.json","PRODUCTION_CONNECTION_MATRIX.json",
 "RESOURCE_MATRIX.json","RESOURCE_28_TERM_MATRIX.json","CATEGORY_LIFECYCLE_MATRIX.json",
 "RESIDUAL_DEPENDENCY_MATRIX.json","PHASE_MATRIX.json","PRODUCER_PREVENTION_MATRIX.json",
 "FAILED_ATTEMPTS.json","PRESERVATION.json","AUTHORITY_RECONCILIATION.json","DELIVERY.json",
 "CURRENT_BUILD_INPUTS.json","SUPPLIER_REPOSITORY_AUDIT.json","ABI_AND_FROZEN_LAYOUT_PRESERVATION.json",
 "BOUNDED_NATIVE_IMAGE_FACTS.json","current-resource-and-catalog-final.json","static-audit-receipts.json"}
for path in parent.glob("*.json"):
 if path.name not in derived and not path.name.startswith("delivery-"):shutil.copy2(path,child/path.name)
history=child/"retained-this-wave-first-source-generation"
history.mkdir()
for path in parent.iterdir():
 if path.is_file() and (path.name in derived or path.name.startswith("delivery-")):
  shutil.copy2(path,history/path.name)
for name in ["changed-source","before-images","before-cumulative"]:
 if (parent/name).exists():shutil.copytree(parent/name,history/name)
for name in ["guardian-closure","host-first.so","reader-final.so","sqlite-fixture-final.so","supplier-abi-repaired.o",
 "core-control-complete","terminal-control-first","resource-control-corrected","storage-control-closure",
 "REPORT_DRAFT.md","OWNER_DECISION_REQUIRED_ROOT_SETTLEMENT.md","runner-launch-failure.json",
 "abi-verification.json","final-verification-receipts.json","focused-receipts-connected.json",
 "focused-receipts-corrected.json","focused-receipts-final.json","build-receipts-closure.json",
 "closure-verification-receipts.json","closure-storage-corrected-receipts.json"]:
 shutil.copy2(parent/name,child/name)
for path in parent.glob("*.final.json"):shutil.copy2(path,child/path.name)
for path in parent.glob("closure-*"):
 if path.is_file():
  shutil.copy2(path,child/path.name)
  if path.name.startswith("closure-") and path.suffix in {".json",".txt",".bin",".diff"} and path.name not in {
   "closure-verification-receipts.json","closure-storage-corrected-receipts.json"}:
   target="delivery-"+path.name[len("closure-"):]
   shutil.copy2(path,child/target)
shutil.copy2(parent/"current-resource-and-catalog-closure.json",child/"current-resource-and-catalog-final.json")
shutil.copytree(parent/"authority",child/"authority")
audit=(parent/"static-audit.py").read_text().replace("guardian-first","guardian-closure")
(child/"static-audit.py").write_text(audit)
print(json.dumps({"generation":str(child),"allPriorReceiptsPreservedAt":str(parent),
 "sourceSnapshot":"closure-source-manifest.json","guardian":"guardian-closure",
 "reader":"reader-final.so","core":"host-first.so"}))
