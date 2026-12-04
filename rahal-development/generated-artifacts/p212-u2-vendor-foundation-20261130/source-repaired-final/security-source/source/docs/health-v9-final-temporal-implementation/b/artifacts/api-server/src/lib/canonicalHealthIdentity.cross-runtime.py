"""Reference byte encoder for Node-produced typed-by-schema wire material.
Does not admit metadata, reconstruct DB state, decode dates, or authorize use.
"""
import hashlib
import json
import sys

DOMAIN = b"RAHAL\0HEALTH-SNAPSHOT-IDENTITY\0health-v9-option-b-1\0"


def pairs(items):
    result = {}
    for key, value in items:
        if key in result:
            raise ValueError("Duplicate key")
        result[key] = value
    return result


def scalar(value):
    value.encode("utf-8", errors="strict")
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def encode(value):
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, str):
        return scalar(value)
    if isinstance(value, list):
        return "[" + ",".join(encode(v) for v in value) + "]"
    if isinstance(value, dict):
        keys = sorted(value, key=lambda k: k.encode("utf-16-be", errors="strict"))
        return "{" + ",".join(scalar(k) + ":" + encode(value[k]) for k in keys) + "}"
    raise ValueError("Wire numbers must already be schema-encoded")


if __name__ == "__main__":
    entries = json.load(sys.stdin, object_pairs_hook=pairs)
    output = []
    for entry in entries:
        data = encode(entry).encode("utf-8")
        output.append({"hex": data.hex(), "digest": hashlib.sha256(DOMAIN + data).hexdigest()})
    print(json.dumps(output))