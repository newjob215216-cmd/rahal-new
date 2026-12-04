import {createHash} from "node:crypto";
export const digest=text=>createHash("sha256").update(text).digest("hex");
// Do not allow all hex API keys. Only filename-keyed SHA-256 manifest entries
// and explicitly named integrity digest fields are non-credentials.
export function normalizeIntegrityMetadata(line){
 return line.replace(/"[^"\r\n]+\.(?:[cm]?tsx?|[mc]?js|sql|json|ya?ml|md|toml|lock|sh|map|txt|html|pem|key)"\s*:\s*"[a-f0-9]{64}"/g,'"file": "0"')
  .replace(/"(?:sha256|sha256Before|sha256After|fileSha256|sourceSha256|beforeSha256|afterSha256|checksum|inputFingerprint|input_fingerprint|requestHash|request_hash|operationHash|sourceHash|bundleSha256)"\s*:\s*"[a-f0-9]{64}"/g,'"hash": "0"');
}
export function forbiddenCredentialPath(file){
 const base=file.split("/").at(-1);
 return /(?:^|\/)\.env(?:$|\.)/.test(file)&&!/^\.env\.(?:example|sample|template)$/.test(base)||
  /(?:^|\/)credentials(?:\.[^/]*)?\.json$/i.test(file)||
  /\.(?:jks|keystore|p8|p12|pfx|key|mobileprovision|provisionprofile)$/i.test(file)||
  /(?:^|\/)(?:service[-_]?account[^/]*|[^/]*service[-_]?account)\.json$/i.test(file);
}
const publicNames=new Set([
 "EXPO_PUBLIC_API_URL","EXPO_PUBLIC_APP_ENV","EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY",
 "EXPO_PUBLIC_CLERK_PROXY_URL","EXPO_PUBLIC_CLERK_GOOGLE_WEB_CLIENT_ID",
 "EXPO_PUBLIC_CLERK_GOOGLE_ANDROID_CLIENT_ID","EXPO_PUBLIC_CLERK_GOOGLE_IOS_CLIENT_ID",
 "EXPO_PUBLIC_GOOGLE_MAPS_API_KEY","EXPO_PUBLIC_GOOGLE_MAPS_WEB_API_KEY",
 "EXPO_PUBLIC_WEB_ORIGIN","EXPO_PUBLIC_DOMAIN","EXPO_PUBLIC_REPL_ID",
 "EXPO_PUBLIC_MAP_DEV_GOLDEN_ROAD_FIXTURE","EXPO_PUBLIC_MAP_RENDERER","EXPO_PUBLIC_MAP_STACK",
]);
export function clientEnvironmentIssues(file,text){
 const names=[...text.matchAll(/process\.env(?:\.([A-Z][A-Z0-9_]*)|\[['"]([A-Z][A-Z0-9_]*)['"]\])/g)].map(m=>m[1]??m[2]);
 const isRuntime=!/(?:^|\/)(?:scripts|server|tests|plugins)\//.test(file)&&
  !/(?:app\.config\.js|metro\.config\.[cm]?js|babel\.config\.[cm]?js|react-native\.config\.js)$/.test(file);
 const controls=new Set(["NODE_ENV","RAHAL_NATIVE_PROFILE","EAS_BUILD_PROFILE"]);
 const problems=[...new Set(names)].filter(n=>
  n.startsWith("EXPO_PUBLIC_")?!publicNames.has(n):
   isRuntime?!controls.has(n):/(?:SECRET|PASSWORD|PRIVATE_KEY|ACCESS_TOKEN|SIGNING_KEY|DATABASE_URL)/.test(n));
 if(isRuntime&&(/process\.env\[(?!['"])/.test(text)||/\.\.\.\s*process\.env\b/.test(text)))
  problems.push("DYNAMIC_OR_BULK_ENVIRONMENT_ACCESS");
 return problems;
}
