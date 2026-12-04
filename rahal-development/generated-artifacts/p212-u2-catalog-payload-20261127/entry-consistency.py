import ast,json,re
from pathlib import Path
p=Path("artifacts/rahal/lib/rawEvidence/persistence")
c=(p/"catalogReaderA28.node.c").read_text();t=(p/"inspectionLimitsA33.node.ts").read_text()
def number(expression):
 def value(n):
  if isinstance(n,ast.Constant) and type(n.value) is int:return n.value
  if isinstance(n,ast.BinOp) and isinstance(n.op,(ast.Add,ast.Sub)):
   a,b=value(n.left),value(n.right);return a+b if isinstance(n.op,ast.Add) else a-b
  raise ValueError("UNSUPPORTED_SOURCE_EXPRESSION")
 return value(ast.parse(expression.strip(),mode="eval").body)
out={}
for symbol,key in (("ROWMAX","rowBytes"),("CELLMAX","cellBytes"),("TOTALMAX","bodyBytes")):
 a=re.search(r"^#define "+symbol+r"\s+([^\n]+)",c,re.M).group(1)
 b=re.search(r"\b"+key+r":([^,}]+)",t).group(1)
 out[symbol]={"nativeExpression":a,"tsExpression":b,"native":number(a),"ts":number(b)}
 assert number(a)==number(b)
rows=int(re.search(r"s->rows>=(\d+)",c).group(1))
projections=int(re.search(r"for\(unsigned p=0;p<(\d+);p\+\+\)",c).group(1))
frames=number(re.search(r"\bframes:([^,}]+)",t).group(1))
assert rows==number(re.search(r"\brows:([^,}]+)",t).group(1))
assert projections==number(re.search(r"\bprojections:([^,}]+)",t).group(1))
assert rows+projections<=frames
print(json.dumps({"limits":out,"nativeRows":rows,"nativeProjections":projections,
 "nativeFrameUpperBound":rows+projections,"tsFrameGuard":frames,"relationship":"UPPER_BOUND_NOT_EQUALITY"},indent=2))
