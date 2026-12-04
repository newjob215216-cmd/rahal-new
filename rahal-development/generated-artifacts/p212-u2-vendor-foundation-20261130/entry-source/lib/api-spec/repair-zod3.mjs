import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "api-zod", "src");
const api = path.join(root, "generated", "api.ts");
let source = await readFile(api, "utf8");
source = source.replace("import * as zod from 'zod';", `import * as zodBase from 'zod';

// Retained generator facade; all helpers use the patched workspace Zod 4.
const zod = {
  ...zodBase,
  int: () => zodBase.number().int(),
  email: () => zodBase.string().email(),
  uuid: () => zodBase.string().uuid(),
  url: () => zodBase.string().url(),
};`);
// Multipart binary fields are validated by multer at the HTTP boundary.
// The server-side Zod package intentionally has no DOM lib, so Blob/File
// constructors emitted by Orval are not available here.
source = source.replaceAll("zod.instanceof(Blob)", "zod.any()");
await writeFile(api, `${source.trimEnd()}\n`);

const transcribeBodyType = path.join(root, "generated", "types", "aiVoiceTranscriptionMultipartInput.ts");
source = await readFile(transcribeBodyType, "utf8");
source = source.replace("audio: Blob;", "audio: unknown;");
await writeFile(transcribeBodyType, `${source.trimEnd()}\n`);

const index = path.join(root, "index.ts");
source = await readFile(index, "utf8");
source = source.replace(/\s*export \* from ['"]\.\/generated\/types['"];?/g, "");
source = source.replace(/\s*GetCatalogConfigurationParams,?/g, "");
const catalogTypes = [
  "MotorcycleConfiguration", "MotorcycleConfigurationPreview",
  "MotorcycleCreateInput", "MotorcycleUpdateInput",
  "ListCatalogModelsParams", "ListCatalogYearsParams",
  "ListCatalogVariantsParams", "ListCatalogMarketsParams",
  "ListCatalogConfigurationsParams", "PreviewCatalogConfigurationParams",
];
const missingCatalogExports = catalogTypes.filter((name) => !source.includes(`  ${name},`));
if (missingCatalogExports.length) {
  source += `\nexport type {\n${missingCatalogExports.map((name) => `  ${name},`).join("\n")}\n} from "./generated/types";\n`;
}
await writeFile(index, source);

for (const relative of [
  "../api-client-react/src/generated/api.ts",
  "../api-client-react/src/generated/api.schemas.ts",
]) {
  const target = path.resolve(path.dirname(fileURLToPath(import.meta.url)), relative);
  const generated = await readFile(target, "utf8");
  await writeFile(target, `${generated.trimEnd()}\n`);
}

// Public credentials are bearer secrets. React Query keys would retain the
// plaintext credential in cache/devtools, so the generated React client
// exposes only direct fetch functions for public Passport and Sale Page reads.
// This is intentionally a post-generation transformation: it never replaces
// a credential key with a shared constant (which could mix users' data).
const reactApiPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../api-client-react/src/generated/api.ts");
let reactApi = await readFile(reactApiPath, "utf8");
for (const operation of [
  "getPublicMotorcyclePassport",
  "getPublicMotorcyclePassportPage",
  "getPublicMotorcycleSaleListing",
  "getPublicMotorcycleSaleListingPage",
]) {
  const start = reactApi.indexOf(`export const get${operation[0].toUpperCase()}${operation.slice(1)}QueryKey`);
  if (start < 0) continue;
  // Stop at the next direct operation URL. This matters when codegen places
  // another public operation after the query block being removed.
  const nextUrlMatch = reactApi.slice(start).match(/\nexport const get[A-Za-z0-9]+Url\s*=/);
  const end = nextUrlMatch ? start + nextUrlMatch.index + 1 : reactApi.length;
  if (end > start) reactApi = `${reactApi.slice(0, start)}${reactApi.slice(end)}`;
}
await writeFile(reactApiPath, `${reactApi.trimEnd()}\n`);