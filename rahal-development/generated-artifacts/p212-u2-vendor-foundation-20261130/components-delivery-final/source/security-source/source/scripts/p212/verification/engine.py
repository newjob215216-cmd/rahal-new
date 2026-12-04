"""Append-only execution, exact dependency closure and byte-bound reuse.

Only explicit development commands belong here. No database/provider credentials,
gate updates, production entrypoints, alternate Git index or implicit installation.
"""
from __future__ import annotations
import hashlib,json,os,re,shlex,shutil,subprocess,time,sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[3]
P=ROOT/"artifacts/rahal/lib/rawEvidence/persistence"
TEST_ENV_OVERRIDES=frozenset({"RAHAL_SUPPORTED_LIFECYCLE_EXTENSION",
                            "ASAN_OPTIONS","UBSAN_OPTIONS","TSAN_OPTIONS"})

def check_overrides(extra):
    if extra and (set(extra)-TEST_ENV_OVERRIDES or
                  any(not isinstance(v,str) for v in extra.values())):
        raise ValueError("TEST_ENVIRONMENT_OVERRIDE_REFUSED")

def sha(path):
    with Path(path).open("rb") as stream:return hashlib.file_digest(stream,"sha256").hexdigest()

def canonical(value):return json.dumps(value,sort_keys=True,separators=(",",":")).encode()

def save(path,value):
    with Path(path).open("x") as stream:json.dump(value,stream,indent=2)

def dependencies(roots):
    """Static imports/includes PLUS explicit dynamic inputs supplied by each group.
    Unresolved relative imports fail, rather than pretending a partial closure is full.
    """
    found=set();pending=[Path(p).resolve() for p in roots]
    while pending:
        path=pending.pop()
        if path in found:continue
        if not path.is_file():raise ValueError("MISSING_INPUT:"+str(path))
        found.add(path)
        if path.suffix not in {".ts",".mjs",".js",".mts",".c",".h",".cpp"}:continue
        text=path.read_text()
        patterns=((r'''^\s*#\s*include\s*"([^"]+)"''',) if path.suffix in {".c",".h",".cpp"} else
                  (r'''(?:from\s*|import\s*\(\s*|import\s*)['"](\.[^'"]+)['"]''',))
        for pattern in patterns:
            for name in re.findall(pattern,text,re.M):
                target=path.parent/name
                if not target.exists():raise ValueError("UNRESOLVED_RELATIVE_INPUT:"+str(target))
                pending.append(target.resolve())
    return found

def source_binding(out):
    """Use the actual existing TERM40 canonical identities. No historical seed,
    new ledger, finite maxima or approval is manufactured by these hash facts."""
    rows=[]
    for ident,name in re.findall(r'TERM40\("([^"]+)","([^"]+)"',(P/"sourcePolicyA40.node.h").read_text()):
        path=P/name
        rows.append({"id":ident,"path":str(path.relative_to(ROOT)),"sha256":sha(path)})
    if len(rows)!=45 or len({r["id"] for r in rows})!=45:raise ValueError("SOURCE_TERM_SET_CHANGED")
    rows.sort(key=lambda r:r["id"])
    text='/* CURRENT SOURCE FACTS; NOT APPROVAL. */\n#define R402_LOCAL_INVENTORY_REVIEWED 0\n'
    text+='#define R402_BUILD_SOURCE_SHA "'+hashlib.sha256(canonical(rows)).hexdigest()+'"\n'
    text+='static const struct {const char *id,*path,*sha;} r402_source_bindings[]={\n'
    text+=",\n".join("{"+",".join(json.dumps(r[k]) for k in ("id","path","sha256"))+"}" for r in rows)+"\n};\n"
    # Existing storage-site consumers need their actual canonical source map
    # as well as the TERM40 fact table. Neither table is a grant or inventory
    # approval, and neither substitutes for the compiler's dependency closure.
    sources=[{"path":str(p.relative_to(ROOT)),"sha256":sha(p)}
             for p in sorted(P.iterdir()) if p.suffix in {".ts",".h",".c"}]
    text+="#define R403_SOURCE_CATALOG_BUILT 1\n"
    text+="static const struct {const char *path,*sha;} r403_all_sources[]={\n"
    text+=",\n".join("{"+json.dumps(r["path"])+","+json.dumps(r["sha256"])+"}" for r in sources)+"\n};\n"
    path=out/"source-catalog.h"
    with path.open("x") as stream:stream.write(text)
    save(out/"source-catalog.json",{"rows":rows,"storageSourceFacts":sources,"inventoryReviewed":False,"qualified":False})
    return path

def clean_env(out,node,extra=None):
    check_overrides(extra)
    env={k:os.environ[k] for k in ("PATH","SYSTEMROOT","WINDIR") if k in os.environ}
    env.update(HOME=str(out),TMPDIR=str(out),LANG="C",LC_ALL="C",CI="true",
               NODE_ENV="test",RAHAL_P212_EVIDENCE_DIR=str(out))
    # The retained approved support file is used only after its exact pin matches.
    support=Path("/nix/store/55byk2fn6548ni8ibgd2dyzpmk4z180w-gcc-12.2.0-lib/lib/libatomic.so.1")
    pin=re.search(r"support:'([a-f0-9]{64})'",(P/"inspectionPins.node.ts").read_text()).group(1)
    if support.is_file() and sha(support)==pin:env["LD_PRELOAD"]=str(support)
    if extra:env.update(extra)
    if any(k in env for k in ("DATABASE_URL","MIGRATION_DATABASE_URL","GH_TOKEN","GITHUB_TOKEN")):
        raise ValueError("CREDENTIAL_ENVIRONMENT_REFUSED")
    return env

class Evidence:
    def __init__(self,out,node,cache=None):
        self.out=Path(out).resolve()
        if not self.out.is_relative_to(ROOT/"generated-artifacts"):raise ValueError("OUTPUT_BOUNDARY")
        self.out.mkdir(parents=True,exist_ok=False)
        self.node=Path(node).resolve();self.env=clean_env(self.out,self.node)
        self.cache=Path(cache).resolve() if cache else None
        if self.cache:
            if not self.cache.is_relative_to(ROOT/"generated-artifacts"):raise ValueError("CACHE_BOUNDARY")
            self.cache.mkdir(parents=True,exist_ok=True)
        self.records=[];self.sequence=0
        self.tools={"node":{"path":str(self.node),"sha256":sha(self.node)},
                    "python":{"path":sys.executable,"sha256":sha(sys.executable),"version":sys.version},
                    "engine":sha(__file__),"platform":dict(zip(
                        ("sysname","nodename","release","version","machine"),os.uname()))}
        if "LD_PRELOAD" in self.env:self.tools["supportSHA256"]=sha(self.env["LD_PRELOAD"])
        for name in ("cc","c++"):
            path=shutil.which(name)
            if path:
                result=subprocess.run([path,"--version"],env=self.env,capture_output=True,check=True)
                self.tools[name]={"path":str(Path(path).resolve()),"sha256":sha(path),"version":result.stdout.decode()}
        save(self.out/"toolchain.json",{**self.tools,"qualification":False,
             "scope":"DEVELOPMENT_COMPONENT_CHECKS_NOT_FROZEN_RUNTIME_CLOSURE"})

    def run(self,name,command,inputs=(),artifact=None,timeout=120,expected=0,extra_env=None,reuse=True):
        check_overrides(extra_env)
        command=list(map(str,command));self.sequence+=1
        git_read=Path(command[0]).name=="git"
        allowed_git=["git","--no-optional-locks","-c","core.fsmonitor=false",
                     "-c","core.untrackedCache=false","diff","--check"]
        if git_read and command not in (allowed_git,allowed_git+["HEAD^","HEAD"]):
            raise ValueError("GIT_OPERATION_NOT_IN_READ_ONLY_ALLOWLIST")
        prefix=f"{self.sequence:03}-{name}"
        source={str(Path(p).resolve()):sha(p) for p in sorted(set(map(Path,inputs)))}
        env={**self.env,**(extra_env or {})}
        # The frozen Node support library is not a preload for unrelated GCC
        # ASan/TSan executables: doing so precedes their required runtime.
        if Path(command[0]).resolve()!=self.node:env.pop("LD_PRELOAD",None)
        if any(k in env for k in ("DATABASE_URL","MIGRATION_DATABASE_URL","GH_TOKEN","GITHUB_TOKEN")):
            raise ValueError("CREDENTIAL_ENVIRONMENT_REFUSED")
        def norm(s):return s.replace(str(self.out),"${OUT}")
        def executable():
            path=shutil.which(command[0],path=env.get("PATH"))
            if not path:return None
            path=Path(path).resolve()
            return {"path":str(path),"sha256":sha(path)}
        actual_executable=executable()
        identity={"command":[norm(a) for a in command],"inputs":{norm(p):h for p,h in source.items()},"tools":self.tools,
                  "executable":actual_executable,
                  "environment":{k:norm(v) for k,v in env.items()},"expected":expected}
        key=hashlib.sha256(canonical(identity)).hexdigest()
        cache=self.cache/key if self.cache and reuse and not git_read else None
        if cache and not cache.is_symlink() and not (cache/"receipt.json").is_symlink() and (cache/"receipt.json").is_file():
            try:old=json.loads((cache/"receipt.json").read_text())
            except (OSError,ValueError):old={}
            if not isinstance(old,dict):old={}
            # False-valued, absent, corrupted or mismatched recorded digest never reuses.
            valid=not cache.is_symlink() and old.get("disposition")=="PASSED" and old.get("fingerprint")==key and isinstance(old.get("cacheFiles"),dict)
            valid=valid and all(old.get(k)==v for k,v in identity.items())
            valid=valid and set(old["cacheFiles"])<={"stdout","stderr","artifact"}
            valid=valid and all(isinstance(h,str) and re.fullmatch("[a-f0-9]{64}",h) and
                not (cache/n).is_symlink() and (cache/n).is_file() and sha(cache/n)==h for n,h in old["cacheFiles"].items())
            valid=valid and {"stdout","stderr"}<=set(old.get("cacheFiles",{}))
            valid=valid and (artifact is None or "artifact" in old.get("cacheFiles",{}))
            valid=valid and all(old.get(n+"SHA256")==h for n,h in old.get("cacheFiles",{}).items())
            if valid:
                shutil.copy2(cache/"stdout",self.out/(prefix+".stdout"))
                shutil.copy2(cache/"stderr",self.out/(prefix+".stderr"))
                if artifact:shutil.copy2(cache/"artifact",artifact)
                record={**identity,"name":name,"fingerprint":key,"exitCode":old["exitCode"],
                    "disposition":"REUSED_IDENTICAL_INPUTS","originalReceiptSHA256":sha(cache/"receipt.json"),
                    "originalReceipt":old,"qualification":False}
                save(self.out/(prefix+".json"),record);self.records.append(record);return record
        started=time.time_ns()
        try:
            # Read-only Git keeps ordinary workspace guards/context. Neither the
            # inherited environment nor any credentials are exported to evidence.
            result=subprocess.run(command,cwd=ROOT,env=None if git_read else env,capture_output=True,timeout=timeout)
            stdout,stderr,code=result.stdout,result.stderr,result.returncode
        except subprocess.TimeoutExpired as error:
            stdout,stderr,code=error.stdout or b"",error.stderr or b"",None
        except OSError as error:
            stdout,stderr,code=b"",str(error).encode(),None
        stdout_path=self.out/(prefix+".stdout");stderr_path=self.out/(prefix+".stderr")
        stdout_path.write_bytes(stdout);stderr_path.write_bytes(stderr)
        unchanged=all(Path(p).is_file() and sha(p)==h for p,h in source.items())
        unchanged=unchanged and actual_executable is not None and executable()==actual_executable
        disposition="PASSED" if code==expected and unchanged and (not artifact or Path(artifact).is_file()) else "FAILED"
        record={**identity,"name":name,"fingerprint":key,"started":started,"finished":time.time_ns(),
                "exitCode":code,"expectedExitCode":expected,"inputsUnchanged":unchanged,
                "stdoutSHA256":sha(stdout_path),"stderrSHA256":sha(stderr_path),
                "disposition":disposition,"qualification":False}
        if artifact and Path(artifact).is_file():record["artifactSHA256"]=sha(artifact)
        save(self.out/(prefix+".json"),record);self.records.append(record)
        if cache and disposition=="PASSED" and not cache.exists():
            try:cache.mkdir()
            except FileExistsError:pass  # A concurrent owner publishes its own generation.
            else:
                shutil.copy2(stdout_path,cache/"stdout");shutil.copy2(stderr_path,cache/"stderr")
                if artifact:shutil.copy2(artifact,cache/"artifact")
                payload={n:sha(cache/n) for n in ("stdout","stderr","artifact") if (cache/n).is_file()}
                save(cache/"receipt.json",{**record,"cacheFiles":payload})
        print(name,disposition,code,flush=True)
        return record

    def compile(self,name,source,sdk,napi,binding=None,shared=False,flags=()):
        compiler="c++" if str(source).endswith(".cpp") else "cc"
        base=[compiler,"-std=c++20" if compiler=="c++" else "-std=c11","-O2","-Wall","-Wextra",
              "-Werror","-mtls-dialect=gnu","-fstack-usage","-I",str(sdk),"-I",str(napi)]
        if binding:base+=['-DRAHAL_SOURCE_BINDING_HEADER="'+str(binding)+'"']
        # Ask the ACTUAL compiler for transitive/system headers before compilation.
        dep=self.run(name+"-dependencies",base+list(flags)+["-M","-MT","candidate",source],
                     dependencies([source]),timeout=120,reuse=False)
        if dep["disposition"] not in ("PASSED","REUSED_IDENTICAL_INPUTS"):return None
        dep_file=sorted(self.out.glob("*-"+name+"-dependencies.stdout"))[-1]
        paths=shlex.split(dep_file.read_text().replace("\\\n"," ").split(":",1)[1])
        inputs=[Path(p) for p in paths]+[Path(__file__)]
        dest=self.out/(name+(".so" if shared else ""))
        link=["-fPIC","-shared"] if shared else ["-ffunction-sections","-fdata-sections","-Wl,--gc-sections"]
        if shared and "connectionHost" not in str(source):link+=["-Wl,-z,defs"]
        result=self.run(name+"-build",base+[source,*link,*flags,"-MD","-MF",str(dest)+".d","-o",dest],
                        inputs,artifact=dest,timeout=240)
        return dest if result["disposition"] in ("PASSED","REUSED_IDENTICAL_INPUTS") else None

    def finish(self,group,blocked=()):
        failed=any(r["disposition"]=="FAILED" for r in self.records)
        state="FAILED" if failed else "BLOCKED" if blocked else "PASSED"
        summary={"format":"rahal-p212-source-bound-tests-v1","group":group,"disposition":state,
                 "hostedIdentity":{k:os.environ[k] for k in ("GITHUB_SHA","GITHUB_REF","GITHUB_REPOSITORY",
                     "GITHUB_RUN_ID","GITHUB_RUN_ATTEMPT","GITHUB_WORKFLOW") if k in os.environ},
                 "records":self.records,"blocked":list(blocked),"U2":"OPEN","qualification":False,
                 "productionAdmission":"CLOSED","nativeMaterialization":"REFUSED","capacity":"NOT_RESERVED"}
        save(self.out/"summary.json",summary)
        return 1 if failed else 3 if blocked else 0
