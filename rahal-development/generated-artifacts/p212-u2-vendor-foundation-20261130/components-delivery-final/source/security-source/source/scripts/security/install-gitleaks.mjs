import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {mkdirSync,mkdtempSync,writeFileSync,renameSync,chmodSync,rmSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {resolve,join} from "node:path";
import {fileURLToPath} from "node:url";
export const VERSION="8.26.0";
const checksums={
 linux_x64:"32faa8a77f6ce4b483921072ea89f78a794ad1d96471f2ad6e01ad3b0ebafa00",
 linux_arm64:"5f1f97ada8c297c2a49ff31114f3c66ad49af27c2404fe013da3dc21e82da98c",
 darwin_x64:"3100e483e3618e2dd5a6e5ef5dc33e42c29411d463f7fc83554d8eed826bcdc5",
 darwin_arm64:"cbd2a497c43612c6925a3cef93798355d3ba87de2aa5cfe6bded122ec5c918ab",
};
const root=fileURLToPath(new URL("../../",import.meta.url));
const toolEnv={PATH:process.env.PATH,HOME:process.env.HOME,LC_ALL:"C"};
function correct(bin){try{return execFileSync(bin,["version"],{env:toolEnv,encoding:"utf8",stdio:["ignore","pipe","ignore"]}).trim()===VERSION;}catch{return false;}}
export async function ensureScanner(){
 if(correct("gitleaks"))return "gitleaks";
 const cache=resolve(root,`.cache/rahal-security/gitleaks-${VERSION}-${process.platform}-${process.arch}`);
 if(existsSync(cache)&&correct(cache))return cache;
 const platform=`${process.platform}_${process.arch}`;
 if(!checksums[platform])throw Error("Unsupported scanner platform; install the pinned Gitleaks version");
 const work=mkdtempSync(join(tmpdir(),"rahal-gitleaks-install-"));
 try{
  const response=await fetch(`https://github.com/gitleaks/gitleaks/releases/download/v${VERSION}/gitleaks_${VERSION}_${platform}.tar.gz`,{signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw Error("Pinned scanner download failed");
  const bytes=Buffer.from(await response.arrayBuffer());
  if(createHash("sha256").update(bytes).digest("hex")!==checksums[platform])throw Error("Scanner checksum mismatch");
  writeFileSync(join(work,"tool.tgz"),bytes,{mode:0o600});
  execFileSync("tar",["-xzf",join(work,"tool.tgz"),"-C",work,"gitleaks"],{stdio:"ignore",env:toolEnv});
  chmodSync(join(work,"gitleaks"),0o700);
  if(!correct(join(work,"gitleaks")))throw Error("Downloaded scanner version mismatch");
  mkdirSync(resolve(root,".cache/rahal-security"),{recursive:true});
  renameSync(join(work,"gitleaks"),cache);
  return cache;
 }finally{rmSync(work,{recursive:true,force:true});}
}
