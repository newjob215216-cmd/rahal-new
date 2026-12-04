import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
const base=path.join(path.dirname(fileURLToPath(import.meta.url)),"b/lib/api-client-react/src");
const original=await fs.readFile("lib/api-client-react/src/index.ts","utf8");
let output=original+"\n// Explicit scoped generated Health exports supersede the old generated contract.\n";
for(const name of ["health-temporal","health-temporal.schemas"]) {
  const text=await fs.readFile(path.join(base,"generated",name+".ts"),"utf8");
  const values=new Set([...text.matchAll(/^\s*export (?:const|function)\s+(\w+)/gm)].map(m=>m[1]));
  const types=new Set([...text.matchAll(/^\s*export (?:type|interface)\s+(\w+)/gm)].map(m=>m[1]));
  for(const value of values)types.delete(value);
  if(values.size)output+=`export { ${[...values].join(", ")} } from "./generated/${name}";\n`;
  if(types.size)output+=`export type { ${[...types].join(", ")} } from "./generated/${name}";\n`;
}
await fs.writeFile(path.join(base,"index.ts"),output);