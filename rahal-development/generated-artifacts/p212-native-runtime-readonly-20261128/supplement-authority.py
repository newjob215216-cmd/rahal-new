"""Copy additional discovered Owner text verbatim into ignored audit evidence."""
from pathlib import Path
import hashlib,json
root=Path.cwd();out=Path(__file__).resolve().parent
names=[
 'RAHAL_P2.12_A34_U2_LARGE_BUILD_WAVE_1795273843335.md',
 'RAHAL_P2.12_A36.1_MASTER_SEQUENTIAL_EXECUTION_AND_CLOSURE_1795287781339.md',
 'Pasted--A40-21-MASTER-CONTINUOUS-EXECUTION-AND-CLOSURE-DIRECTI_1795432032481.txt',
 'Pasted-RAHAL-P2-12-A40-22-U2-REMAINING-SOURCE-COMPLETION-AND-P_1795436970902.txt',
 'Pasted--RAHAL-P2-12-AUTHORITY-RECONCILIATION-AND-U2-IMPLEMENTA_1795652489226.txt',
 'Pasted--OWNER-DIRECTIVE-RAHAL-P2-12-U2-Integrated-Production-R_1795660561392.txt',
 'Pasted-You-are-working-on-RAHAL-in-the-existing-Replit-Main-Ve_1795780870592.txt',
 'Pasted-Continue-from-the-reviewed-R5-fixture-increment-Previou_1795876486259.txt',
 '0_RAHAL_P2_12_V2_Preceding_Specification_Source_Bundle_1793651342743.md']
bindings={};occurrences=[]
pins=['0adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b',
 'adde40d1b7dfa57c8bc83cbc319758c3ec6ebba21363bb2fa752ea6b267ad1b0']
for n in names:
 p=root/'attached_assets'/n;data=p.read_bytes();target=out/'inputs'/'attached_assets'/n
 target.parent.mkdir(parents=True,exist_ok=True)
 with target.open('xb')as f:f.write(data)
 bindings[str(p.relative_to(root))]={'bytes':len(data),'SHA256':hashlib.sha256(data).hexdigest()}
 for line,text in enumerate(data.decode().splitlines(),1):
  if any(h in text for h in pins):occurrences.append({'path':str(p.relative_to(root)),'line':line,'text':text})
with(out/'authority-addendum.json').open('x')as f:
 json.dump({'additionalInputs':bindings,'exactHashOccurrences':occurrences,
 'importantFinding':'A40.22 is genuine conflicting Owner authority; later reconciliation and fixture approval explicitly identify canonical 0adde digest. No pin edited.'},f,indent=2);f.write('\n')
print(json.dumps({'additionalAuthorityDocuments':len(names),'hashOccurrences':len(occurrences),'sourceChanges':0}))
