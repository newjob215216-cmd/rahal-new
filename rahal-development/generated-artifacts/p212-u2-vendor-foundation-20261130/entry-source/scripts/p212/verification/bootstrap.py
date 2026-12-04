"""Acquire existing pinned public build inputs. Does not execute a runtime.
Hashes originate in the retained project pins/authenticated manifest, not the
downloaded candidate. No installation, system configuration or private endpoint.
"""
import argparse,hashlib,json,re,tarfile,urllib.request
from pathlib import Path
from .engine import ROOT,P,sha,save

def pins():
    text=(P/"inspectionPins.node.ts").read_text()
    values={k:re.search(k+r":'([a-f0-9]{64})'",text).group(1) for k in
            ("executable","sourceArchive","sqliteHeader","sqliteExtensionHeader")}
    old=(ROOT/"scripts/p212/prepare-sqlite-sdk-a34.py").read_text()
    values["manifest"]=re.search(r'MANIFEST_SHA = "([a-f0-9]{64})"',old).group(1)
    return values

def download(url,path,expected,limit):
    if path.exists():
        if expected and sha(path)==expected:return
        raise ValueError("REFUSE_EXISTING_UNVERIFIED_DOWNLOAD:"+str(path))
    count=0
    with urllib.request.urlopen(url,timeout=60) as response,path.open("xb") as target:
        while chunk:=response.read(1048576):
            count+=len(chunk)
            if count>limit:raise ValueError("DOWNLOAD_BOUND")
            target.write(chunk)
    if sha(path)!=expected:raise ValueError("PIN_MISMATCH:"+str(path))

def prepare(out):
    out=Path(out).resolve()
    if not out.is_relative_to(ROOT/"generated-artifacts"):raise ValueError("SDK_OUTPUT_BOUNDARY")
    out.mkdir(parents=True,exist_ok=True)
    p=pins();base="https://nodejs.org/download/release/v26.13.0/"
    manifest=out/"SHASUMS256.txt"
    download(base+manifest.name,manifest,p["manifest"],1048576)
    entries={line.split()[1]:line.split()[0] for line in manifest.read_text().splitlines()}
    if entries.get("node-v26.13.0.tar.xz")!=p["sourceArchive"]:raise ValueError("SOURCE_NOT_AUTHENTICATED")
    binary="node-v26.13.0-linux-x64.tar.xz"
    download(base+binary,out/binary,entries[binary],268435456)
    source="node-v26.13.0.tar.xz"
    download(base+source,out/source,p["sourceArchive"],268435456)
    runtime=out/"runtime";napi=out/"include/node";sdk=out/"sqlite"
    for path in (runtime,napi,sdk):path.mkdir(parents=True,exist_ok=True)
    with tarfile.open(out/binary,"r:xz") as archive:
        for member in archive:
            parts=Path(member.name).parts
            wanted=member.name=="node-v26.13.0-linux-x64/bin/node" or (
                member.name.startswith("node-v26.13.0-linux-x64/include/node/") and member.isfile())
            if not wanted:continue
            if not member.isfile() or ".." in parts or member.size>134217728:raise ValueError("ARCHIVE_MEMBER_BOUNDARY")
            target=runtime/"node" if parts[-2:]==("bin","node") else napi/Path(*parts[3:])
            data=archive.extractfile(member).read()
            if target.exists():
                if target.read_bytes()!=data:raise ValueError("EXTRACT_OVERWRITE_REFUSED")
            else:
                target.parent.mkdir(parents=True,exist_ok=True)
                with target.open("xb") as stream:stream.write(data)
    if sha(runtime/"node")!=p["executable"]:raise ValueError("EXECUTABLE_PIN_MISMATCH")
    (runtime/"node").chmod(0o755)
    with tarfile.open(out/source,"r:xz") as archive:
        for name,key in [("sqlite3.h","sqliteHeader"),("sqlite3ext.h","sqliteExtensionHeader")]:
            member=archive.getmember("node-v26.13.0/deps/sqlite/"+name)
            if not member.isfile() or member.size>2097152:raise ValueError("SQLITE_HEADER_BOUNDARY")
            data=archive.extractfile(member).read()
            if hashlib.sha256(data).hexdigest()!=p[key]:raise ValueError("SQLITE_HEADER_PIN_MISMATCH")
            target=sdk/name
            if target.exists():
                if target.read_bytes()!=data:raise ValueError("EXTRACT_OVERWRITE_REFUSED")
            else:target.write_bytes(data)
    record={"node":str(runtime/"node"),"nodeSHA256":p["executable"],"sdk":str(sdk),"napi":str(napi),
            "pins":p,"runtimeExecuted":False,"supportClosureQualified":False,"productionAuthority":False}
    if not (out/"bootstrap.json").exists():save(out/"bootstrap.json",record)
    return record

if __name__=="__main__":
    parser=argparse.ArgumentParser();parser.add_argument("--out",required=True)
    print(json.dumps(prepare(parser.parse_args().out),indent=2))
