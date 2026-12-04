"""Normalize actual diagnostic smaps into an honest, source-bound image ledger.
This is supplementary observation, NEVER pre-exec/causal closure evidence.
"""
import hashlib
import json
import os
import pathlib
import re
import struct

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "generated-artifacts/p212-a35/mapping"
raw = json.loads((OUT / "node-executed-images.stdout").read_text())
pattern = re.compile(r"^([0-9a-f]+)-([0-9a-f]+) ([rwxps-]{4}) ([0-9a-f]+) ([0-9a-f]+):([0-9a-f]+) (\d+)(?: +(.*))?$")


def smaps(text):
    result, current = [], None
    for line in text.splitlines():
        m = pattern.match(line)
        if m:
            current = {"start": int(m[1], 16), "end": int(m[2], 16), "permissions": m[3], "offset": int(m[4], 16),
                       "devMajor": int(m[5], 16), "devMinor": int(m[6], 16), "inode": int(m[7]),
                       "displayedPath": m[8] or "", "privateCleanBytes": None, "privateDirtyBytes": None}
            result.append(current)
        elif current is not None and line.startswith(("Private_Clean:", "Private_Dirty:")):
            field = "privateCleanBytes" if line.startswith("Private_Clean:") else "privateDirtyBytes"
            current[field] = int(line.split()[1]) * 1024
    return result


def elf(fd):
    header = os.pread(fd, 64, 0)
    if len(header) != 64 or header[:6] != b"\x7fELF\x02\x01":
        raise ValueError("not ELF64 little-endian")
    h = struct.unpack("<16sHHIQQQIHHHHHH", header)
    if h[9] != 56 or h[10] > 1024:
        raise ValueError("program header bounds")
    loads, build, interpreter, dynamic = [], None, None, []
    for i in range(h[10]):
        data = os.pread(fd, 56, h[5] + i * 56)
        if len(data) != 56:
            raise ValueError("short ELF program header")
        p = struct.unpack("<IIQQQQQQ", data)
        if p[0] == 1:
            loads.append(dict(zip(["flags", "offset", "virtualAddress", "physicalAddress", "fileBytes", "memoryBytes", "alignment"], p[1:])))
        elif p[0] == 3 and p[5] <= 4096:
            interpreter = os.pread(fd, p[5], p[2]).rstrip(b"\0").decode()
        elif p[0] == 2:
            if p[5] > 1048576 or p[5] % 16:
                raise ValueError("bounded PT_DYNAMIC refused")
            blob = os.pread(fd, p[5], p[2])
            if len(blob) != p[5]:
                raise ValueError("short PT_DYNAMIC")
            for at in range(0,len(blob),16):
                tag,value=struct.unpack_from("<qQ",blob,at)
                if tag == 0: break
                dynamic.append((tag,value))
        elif p[0] == 4 and p[5] <= 65536:
            notes, at = os.pread(fd, p[5], p[2]), 0
            while at + 12 <= len(notes):
                ns, ds, kind = struct.unpack_from("<III", notes, at); at += 12
                name = notes[at:at+ns]; at += (ns+3) & ~3
                desc = notes[at:at+ds]; at += (ds+3) & ~3
                if len(name) != ns or len(desc) != ds:
                    raise ValueError("short ELF note")
                if kind == 3 and name.rstrip(b"\0") == b"GNU":
                    build = desc.hex()
    string_address=next((value for tag,value in dynamic if tag==5),None)
    string_size=next((value for tag,value in dynamic if tag==10),None)
    needed,search_paths=[],[]
    if string_address is not None:
        if string_size is None or string_size > 1048576:
            raise ValueError("bounded dynamic string table refused")
        segment=next((s for s in loads if s["virtualAddress"]<=string_address and
          string_size<=s["fileBytes"]-(string_address-s["virtualAddress"])),None)
        if segment is None: raise ValueError("dynamic strings outside file-backed PT_LOAD")
        strings=os.pread(fd,string_size,segment["offset"]+string_address-segment["virtualAddress"])
        if len(strings)!=string_size: raise ValueError("short dynamic strings")
        for tag,value in dynamic:
            if tag not in (1,15,29): continue
            end=strings.find(b"\0",value)
            if end<value or end-value>4096: raise ValueError("bounded dynamic string refused")
            name=strings[value:end].decode("utf-8","strict")
            if tag==1: needed.append(name)
            else: search_paths.append({"tag":tag,"value":name})
            if len(needed)+len(search_paths)>256: raise ValueError("dynamic dependency count refused")
    return {"machine": h[2], "type": h[1], "interpreter": interpreter, "gnuBuildId": build, "ptLoad": loads,
      "dtNeeded":needed,"searchPaths":search_paths,"dependencyResolutionProved":False,
      "dynamicLoaderRelationships":"DT_NEEDED names are not proof of actual selected backing objects"}


before, after = smaps(raw["beforeSmaps"]), smaps(raw["afterSmaps"])
images = []
for path in sorted({m["displayedPath"] for m in after if m["displayedPath"].startswith("/")}):
    maps = [m for m in after if m["displayedPath"] == path]
    image = {"displayedPath": path, "actualMappings": maps, "trusted": False, "trustBasis": "NONE_AUTOMATICALLY_GRANTED",
             "lifetimeStart": None, "lifetimeEnd": None, "relocationMaximum": None,
             "loaderEvent": "present-at-second-supplementary-observation" if not any(m["displayedPath"] == path for m in before) else "present-at-first-posthoc-observation",
             "immutableBackingProved":False,"privateCowOrRelocationMaximum":None,"relocationAllowlistEnforced":False}
    fd = -1
    try:
        resolved = os.path.realpath(path); fd = os.open(resolved, os.O_RDONLY | os.O_NOFOLLOW | os.O_CLOEXEC)
        initial = os.fstat(fd)
        hasher = hashlib.sha256()
        while True:
            block = os.read(fd, 1048576)
            if not block:
                break
            hasher.update(block)
        identity = {"devMajor": os.major(initial.st_dev), "devMinor": os.minor(initial.st_dev), "inode": initial.st_ino}
        image.update({"resolvedPath": resolved, "pinnedStat": identity, "fileSHA256": hasher.hexdigest(), "elf": elf(fd),
                      "mapBackingMatchesPinnedStat": all(all(m[k] == v for k, v in identity.items()) for m in maps)})
        biases = []
        for mapping in maps:
            candidates = sorted({mapping["start"] - (p["virtualAddress"] & ~4095) for p in image["elf"]["ptLoad"]
                                 if mapping["offset"] == (p["offset"] & ~4095)})
            biases.append({"mappingStart": mapping["start"], "arithmeticCandidates": candidates})
        image["loadBiasArithmetic"] = biases
        image["loadBiasProved"] = False  # page alignment is not backing-object/loader-event proof
        final = os.fstat(fd)
        image["fileStableDuringObservation"] = (initial.st_dev, initial.st_ino, initial.st_size, initial.st_mtime_ns, initial.st_ctime_ns) == (final.st_dev, final.st_ino, final.st_size, final.st_mtime_ns, final.st_ctime_ns)
    except (OSError, ValueError) as error:
        image["unresolved"] = type(error).__name__ + ": " + str(error)
    finally:
        if fd >= 0:
            os.close(fd)
    images.append(image)
result = {"sourceSHA256": hashlib.sha256(pathlib.Path(__file__).read_bytes()).hexdigest(),
          "runtime": raw["runtime"], "actor": raw["actor"], "events": raw["events"], "images": images,
          "anonymousAndSpecialMappings": [m for m in after if not m["displayedPath"].startswith("/")],
          "sourceModules": raw["sourceModules"], "unobservedRequiredActors": ["Early Guardian", "lease broker", "retained Owner", "Worker", "qualification helper"],
          "preExecTrace": False, "actualSyscallLifetimesComplete": False, "runtimeClosureComplete": False,
          "r4Closure": "UNPROVED", "applicationAdmission": "CLOSED"}
(OUT / "executed-images.json").write_text(json.dumps(result, indent=2) + "\n")
print(json.dumps({"actualImages": len(images), "mapStatMismatches": sum(i.get("mapBackingMatchesPinnedStat") is False for i in images),
                  "runtimeClosureComplete": False}))
