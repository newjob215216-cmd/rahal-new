"""Independently check uploaded raw bytes before accepting an aggregate."""
import hashlib,json,re
from pathlib import Path
from .engine import sha,canonical

def digest(value):
    return isinstance(value,str) and re.fullmatch("[a-f0-9]{64}",value) is not None

def raw_record_errors(folder,data):
    errors=[];folder=Path(folder)
    records=data.get("records") if isinstance(data,dict) else None
    if not isinstance(records,list) or not records:return ["EMPTY_OR_INVALID_RECORDS"]
    for n,r in enumerate(records,1):
        label=str(n)
        if not isinstance(r,dict):errors.append(label+":INVALID_RECORD");continue
        name=r.get("name")
        if not isinstance(name,str) or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,160}",name):
            errors.append(label+":UNSAFE_RECORD_NAME");continue
        stem=folder/f"{n:03}-{name}"
        try:
            metadata=Path(str(stem)+".json")
            if metadata.is_symlink() or json.loads(metadata.read_text())!=r:
                errors.append(label+":RAW_METADATA_MISMATCH")
            identity={k:r[k] for k in ("command","inputs","tools","environment","expected")}
            if "executable" in r:identity["executable"]=r["executable"]
            if hashlib.sha256(canonical(identity)).hexdigest()!=r.get("fingerprint"):
                errors.append(label+":FINGERPRINT_MISMATCH")
            original=r
            if r.get("disposition")=="REUSED_IDENTICAL_INPUTS":
                original=r["originalReceipt"]
                encoded=json.dumps(original,indent=2).encode()
                if (hashlib.sha256(encoded).hexdigest()!=r.get("originalReceiptSHA256") or
                    original.get("disposition")!="PASSED" or
                    any(original.get(k)!=v for k,v in identity.items())):
                    errors.append(label+":INVALID_REUSE_PROVENANCE")
            if (r.get("disposition") not in {"PASSED","REUSED_IDENTICAL_INPUTS"} or
                type(r.get("exitCode")) is not int or
                type(r.get("expected")) is not int or r["exitCode"]!=r["expected"] or
                original.get("inputsUnchanged") is not True):
                errors.append(label+":UNSUCCESSFUL_OR_CHANGED_INPUTS")
            for stream in ("stdout","stderr"):
                path=Path(str(stem)+"."+stream);expected=original.get(stream+"SHA256")
                if not digest(expected) or path.is_symlink() or sha(path)!=expected:
                    errors.append(label+":"+stream.upper()+"_DIGEST_MISMATCH")
        except (OSError,KeyError,TypeError,ValueError,AttributeError):
            errors.append(label+":MISSING_OR_MALFORMED_RAW_EVIDENCE")
    return errors
