"""Fresh search attempt; fixed-string native search, no application execution."""
import json, subprocess, time
import recover as r
tokens=["A10","A20","A21","permits_delete_guard","v2_permits_delete_guard",
        "Owner Decision Register","Owner_Decision_Register","Guard Oracle","GUARD_DRAFTS",*r.names,*r.digests]
pat=r.OUT/"search-terms.txt"
with pat.open("x") as f:f.write("\n".join(sorted(set(tokens)))+"\n")
seen=set();count=0;start=time.monotonic()
def text(data,ref):
 global count
 h=r.sha(data)
 if h in seen:
  if h in r.texts:r.texts[h]["aliases"].append(ref)
  return
 seen.add(h);count+=1
 if b"\0" in data[:4096]:return
 p=subprocess.run(["rg","--no-config","-i","-n","-F","-o","-f",str(pat),"--color","never","--no-heading"],input=data,capture_output=True)
 if p.returncode not in (0,1):raise RuntimeError((p.returncode,p.stderr.decode()))
 if p.returncode==1:return
 matches=[ln.partition(":") for ln in p.stdout.decode().splitlines()]
 refs=sorted(set(m[2] for m in matches));linenos=sorted(set(int(m[0]) for m in matches))
 lines=data.decode("utf8",errors="replace").splitlines()
 r.texts[h]={"sha256":h,"bytes":len(data),"aliases":[ref],
 "names":[n for n in r.names if n.lower() in {v.lower() for v in refs}],
 "definitionHashMatches":[v for v in r.digests if v in refs],"references":refs,
 "hits":[{"line":i,"text":lines[i-1][:2500]} for i in linenos]}
 if len(r.texts)%50==0:
  print(json.dumps({"uniqueSearched":count,"matches":len(r.texts),"last":ref,"seconds":round(time.monotonic()-start)}),flush=True)
r.text=text
print("BEGIN fixed-string attempt 2",flush=True)
r.scan()
print(json.dumps({"uniqueSearched":count,"seconds":round(time.monotonic()-start)}),flush=True)
