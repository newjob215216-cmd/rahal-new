"""Check the actual public C linkage, not merely an nm exit status."""
from pathlib import Path
import sys

EXPECTED=frozenset({"rahal29_governed_supplier","rahal439_resource_binding",
                    "rahal439_terminal_supplier"})

def verify(text):
    rows=[line.split() for line in text.splitlines() if line.strip()]
    for name in sorted(EXPECTED):
        matching=[row for row in rows if len(row)>=2 and row[-1]==name]
        if len(matching)!=1 or matching[0][-2]!="T":
            raise ValueError("STRONG_C_SUPPLIER_SYMBOL_REQUIRED:"+name)
    return sorted(EXPECTED)

if __name__=="__main__":
    print(verify(Path(sys.argv[1]).read_text()))
