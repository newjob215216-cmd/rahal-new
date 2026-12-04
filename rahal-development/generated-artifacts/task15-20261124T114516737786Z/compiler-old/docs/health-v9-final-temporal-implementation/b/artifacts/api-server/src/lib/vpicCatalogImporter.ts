import { createHash, randomUUID } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";

export const VPIC_BASE_URL = "https://vpic.nhtsa.dot.gov/api/vehicles";
export const VPIC_LIMITATIONS =
  "NHTSA vPIC motorcycle make/model data is a US government baseline, not a manufacturer catalog. " +
  "Coverage, naming, variants, specifications, and images may be incomplete; imported identity is not manufacturer-verified.";
export const VPIC_EVIDENCE_LEVEL = 3 as const;
export const VPIC_VERIFICATION_STATUS = "IMPORTED" as const;
export const PRIORITIZED_MANUFACTURERS = [
  "Honda", "Yamaha", "Kawasaki", "Suzuki", "BMW", "Ducati", "KTM",
  "Triumph", "Aprilia", "Harley-Davidson", "Royal Enfield", "CFMOTO",
  "Benelli", "Kymco", "SYM", "Piaggio", "Vespa", "Husqvarna", "Indian Motorcycle",
  "Moto Guzzi", "MV Agusta Motor", "Zero Motorcycles",
];
export const PRIORITIZED_VPIC_MAKES = [
  [474, "Honda"], [564, "Yamaha"], [510, "Kawasaki"], [509, "Suzuki"],
  [452, "BMW"], [568, "Ducati"], [596, "KTM"], [565, "Triumph"],
  [845, "Aprilia"], [3888, "Harley-Davidson"], [3128, "Royal Enfield"],
  [11721, "CFMOTO"], [4785, "Benelli"], [1496, "Kymco"], [3122, "SYM"],
  [12805, "Piaggio"], [12806, "Vespa"], [597, "Husqvarna"],
  [1768, "Indian Motorcycle"], [574, "Moto Guzzi"], [2536, "MV Agusta Motor"],
  [3814, "Zero Motorcycles"],
] as const;

const recentYears = (from = new Date().getUTCFullYear() - 10, to = new Date().getUTCFullYear()) =>
  Array.from({ length: Math.max(1, to - from + 1) }, (_, i) => from + i);
const normalized = (value: string) => value.trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Canonical seven-dimensional identity. vPIC does not establish trim,
 * displacement, language, or market, so those dimensions remain explicit
 * UNKNOWN values rather than being inferred from the US endpoint. */
export const catalogKey = (
  make: string, model: string, year: number,
  engineSize = "UNKNOWN", variant = "UNKNOWN", market = "UNKNOWN", language = "UNKNOWN",
) => [make, model, year, engineSize, variant, market, language]
  .map((v) => String(v).trim().toLocaleLowerCase()).join("|");
const idFor = (key: string) => `vpic-${createHash("sha256").update(key).digest("hex").slice(0, 32)}`;
const checksum = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const taskId = (runId: string, makeId: number, year: number) => `${runId}:${makeId}:${year}`;

type VpicRow = {
  Make_Name?: string;
  Make_ID?: number | string;
  Model_Name?: string;
  MakeName?: string;
  MakeId?: number | string;
};
type VpicResponse = { Results?: VpicRow[] };
type Fetcher = (url: string) => Promise<Response>;

async function requestJson(url: string, fetcher: typeof fetch = fetch): Promise<VpicResponse> {
  let last: unknown;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const response = await fetcher(url);
      if (!response.ok) throw new Error(`vPIC returned ${response.status}`);
      const body = await response.json() as VpicResponse;
      if (!body || !Array.isArray(body.Results)) throw new Error("vPIC returned an invalid Results payload");
      return body;
    } catch (error) {
      last = error;
      if (attempt < 5) {
        const delayMs = Math.min(16_000, 1_000 * (2 ** attempt));
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw last;
}

export type ImportMode = "prioritized" | "all";
export type ImportOptions = {
  db?: any;
  fetcher?: typeof fetch;
  years?: number[];
  fromYear?: number;
  toYear?: number;
  mode?: ImportMode;
  throttleMs?: number;
  concurrency?: number;
  maxTasks?: number;
  resumeRunId?: string;
  replaceSupportedCatalog?: boolean;
};

function resolveYears(options: ImportOptions) {
  const years = options.years ?? (options.fromYear !== undefined || options.toYear !== undefined
    ? recentYears(options.fromYear, options.toYear)
    : recentYears());
  const unique = [...new Set(years)];
  if (!unique.length || unique.some((year) => !Number.isInteger(year) || year < 1885 || year > new Date().getUTCFullYear() + 1)) {
    throw new Error("vPIC import years must be integers between 1885 and next year");
  }
  return unique.sort((a, b) => a - b);
}

export function parseImportArgs(args: string[]): Pick<ImportOptions, "mode" | "fromYear" | "toYear" | "concurrency" | "throttleMs" | "maxTasks" | "resumeRunId" | "replaceSupportedCatalog"> {
  const value = (name: string) => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] : undefined;
  };
  const number = (name: string) => {
    const raw = value(name);
    return raw === undefined ? undefined : Number(raw);
  };
  return {
    mode: args.includes("--all-makes") ? "all" : "prioritized",
    fromYear: number("--from-year"),
    toYear: number("--to-year"),
    concurrency: number("--concurrency"),
    throttleMs: number("--throttle-ms"),
    maxTasks: number("--max-tasks"),
    resumeRunId: value("--resume"),
    replaceSupportedCatalog: args.includes("--replace-supported-catalog"),
  };
}

function validMake(row: VpicRow) {
  const makeId = Number(row.Make_ID ?? row.MakeId);
  const makeName = String(row.Make_Name ?? row.MakeName ?? "").trim();
  return Number.isInteger(makeId) && makeId > 0 && Boolean(makeName) ? { makeId, makeName } : null;
}

export async function importVpicTask(t: any, runId: string, sourceId: string, task: any, fetcher: typeof fetch, throttle: () => Promise<void>) {
  const now = new Date();
  await t.db.update(t.catalogImportTasksTable).set({
    status: "RUNNING", attempts: Number(task.attempts ?? 0) + 1, startedAt: now, updatedAt: now, error: null,
  }).where(eq(t.catalogImportTasksTable.id, task.id));
  try {
    await throttle();
    const response = await requestJson(
      `${VPIC_BASE_URL}/GetModelsForMakeIdYear/makeId/${task.makeId}/modelyear/${task.modelYear}/vehicleType/motorcycle?format=json`,
      fetcher,
    );
    const rows = response.Results ?? [];
    const result = await t.db.transaction(async (tx: any) => {
      let insertedCount = 0;
      let skippedCount = 0;
      for (const row of rows) {
        if (!row.Model_Name) continue;
        const key = catalogKey(task.makeName, row.Model_Name, task.modelYear);
        const id = idFor(key);
        const existing = (await tx.select({ id: t.motorcycleConfigurationsTable.id })
          .from(t.motorcycleConfigurationsTable)
          .where(eq(t.motorcycleConfigurationsTable.normalizedKey, key)).limit(1))[0];
        const inserted = await tx.insert(t.motorcycleConfigurationsTable).values({
          id, manufacturer: task.makeName, model: row.Model_Name, modelYear: task.modelYear,
           engineSize: "UNKNOWN", variant: "UNKNOWN", market: "UNKNOWN", language: "UNKNOWN",
           normalizedKey: key, supported: true,
        }).onConflictDoNothing({ target: t.motorcycleConfigurationsTable.normalizedKey }).returning({ id: t.motorcycleConfigurationsTable.id });
        const configurationId = existing?.id ?? inserted[0]?.id ?? id;
        if (existing || !inserted[0]) skippedCount++;
        else insertedCount++;
        if (existing) {
          await tx.update(t.motorcycleConfigurationsTable).set({ supported: true, updatedAt: new Date() })
            .where(eq(t.motorcycleConfigurationsTable.id, configurationId));
        }
        await tx.insert(t.motorcycleConfigurationSourcesTable).values({ configurationId, sourceId }).onConflictDoNothing();
        await tx.insert(t.motorcycleConfigurationSpecsTable).values({
          configurationId, specs: {}, verificationStatus: "UNAVAILABLE", sourceId,
        }).onConflictDoNothing();
        await tx.insert(t.motorcycleConfigurationImagesTable).values({
          configurationId, imageUrl: null, licenseStatus: "UNAVAILABLE", sourceId,
        }).onConflictDoNothing();
      }
      const finishedAt = new Date();
      await tx.update(t.catalogImportTasksTable).set({
        status: "SUCCEEDED", responseChecksum: checksum(response), resultCount: rows.length,
        insertedCount, skippedCount, finishedAt, updatedAt: finishedAt, error: null,
      }).where(eq(t.catalogImportTasksTable.id, task.id));
      return { insertedCount, skippedCount };
    });
    return { ...result, failed: false };
  } catch (error) {
    const finishedAt = new Date();
    await t.db.update(t.catalogImportTasksTable).set({
      status: "FAILED", responseChecksum: null, resultCount: 0, insertedCount: 0, skippedCount: 0,
      finishedAt, updatedAt: finishedAt, error: error instanceof Error ? error.message : String(error),
    }).where(eq(t.catalogImportTasksTable.id, task.id));
    return { insertedCount: 0, skippedCount: 0, failed: true };
  }
}

/** Resumable, bounded, additive vPIC import. It never infers regional facts. */
export async function importVpicCatalog(options: ImportOptions = {}) {
  const t: any = options.db ?? await import("@workspace/db");
  const fetcher = options.fetcher ?? fetch;
  const years = resolveYears(options);
  const mode = options.mode ?? "prioritized";
  const throttleMs = Math.max(0, Math.min(10_000, Math.floor(options.throttleMs ?? 250)));
  const concurrency = Math.max(1, Math.min(8, Math.floor(options.concurrency ?? 2)));
  const maxTasks = Math.max(1, Math.min(10_000, Math.floor(options.maxTasks ?? (mode === "all" ? 1_000 : 500))));
  const sourceId = "catalog-source-vpic";
  const retrievedAt = new Date();
  await t.db.insert(t.catalogSourcesTable).values({
    id: sourceId, name: "NHTSA vPIC", url: VPIC_BASE_URL, retrievedAt,
    limitations: VPIC_LIMITATIONS, provider: "NHTSA", sourceVersion: "vPIC-PENDING",
    contentChecksum: null, licenseStatus: "GOVERNMENT_DATA", status: "IMPORTED",
  }).onConflictDoUpdate({ target: t.catalogSourcesTable.id, set: { retrievedAt, limitations: VPIC_LIMITATIONS, status: "IMPORTED" } });
  const makesResponse = await requestJson(`${VPIC_BASE_URL}/GetMakesForVehicleType/motorcycle?format=json`, fetcher);
  const makes = (makesResponse.Results ?? []).map(validMake).filter(Boolean) as Array<{ makeId: number; makeName: string }>;
  const prioritizedById = new Map<number, string>(PRIORITIZED_VPIC_MAKES);
  const wanted = mode === "all"
    ? makes
    : makes.filter(({ makeId }) => prioritizedById.has(makeId))
      .map(({ makeId }) => ({ makeId, makeName: prioritizedById.get(makeId)! }));
  if (mode === "prioritized" && wanted.length !== PRIORITIZED_VPIC_MAKES.length) {
    const resolved = new Set(wanted.map(({ makeId }) => makeId));
    const missing = PRIORITIZED_VPIC_MAKES.filter(([makeId]) => !resolved.has(makeId));
    throw new Error(`vPIC make registry is missing audited make IDs: ${missing.map(([id, name]) => `${name} (${id})`).join(", ")}`);
  }
  const taskDefinitions = wanted.flatMap(({ makeId, makeName }) => years.map((modelYear) => ({ makeId, makeName, modelYear })));
  if (taskDefinitions.length > maxTasks) {
    throw new Error(`vPIC import has ${taskDefinitions.length} tasks; increase --max-tasks explicitly (maximum 10000)`);
  }
  const runId = options.resumeRunId ?? randomUUID();
  if (options.resumeRunId) {
    const existingRun = (await t.db.select().from(t.catalogImportRunsTable).where(eq(t.catalogImportRunsTable.id, runId)).limit(1))[0];
    if (!existingRun) throw new Error(`vPIC import run ${runId} was not found`);
    await t.db.update(t.catalogImportTasksTable).set({ status: "PENDING", updatedAt: new Date() })
      .where(and(eq(t.catalogImportTasksTable.runId, runId), inArray(t.catalogImportTasksTable.status, ["RUNNING", "FAILED"])));
  } else {
    await t.db.insert(t.catalogImportRunsTable).values({
      id: runId, sourceId, mode, fromYear: years[0], toYear: years[years.length - 1],
      status: "RUNNING", requestedTaskCount: taskDefinitions.length,
    });
    for (const definition of taskDefinitions) {
      await t.db.insert(t.catalogImportTasksTable).values({
        id: taskId(runId, definition.makeId, definition.modelYear), runId,
        makeId: definition.makeId, makeName: definition.makeName, modelYear: definition.modelYear,
        status: "PENDING",
      }).onConflictDoNothing();
    }
  }
  const pending = (await t.db.select().from(t.catalogImportTasksTable).where(eq(t.catalogImportTasksTable.runId, runId)))
    .filter((task: any) => task.status === "PENDING" || task.status === "FAILED");
  let next = 0;
  let lastRequest = 0;
  const throttle = async () => {
    const wait = throttleMs - (Date.now() - lastRequest);
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastRequest = Date.now();
  };
  const worker = async () => {
    while (next < pending.length) {
      const task = pending[next++];
      await importVpicTask(t, runId, sourceId, task, fetcher, throttle);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, pending.length) }, () => worker()));
  const allTasks = await t.db.select().from(t.catalogImportTasksTable).where(eq(t.catalogImportTasksTable.runId, runId));
  const failed = allTasks.filter((task: any) => task.status === "FAILED").length;
  const totalInserted = allTasks.reduce((sum: number, task: any) => sum + Number(task.insertedCount ?? 0), 0);
  const totalSkipped = allTasks.reduce((sum: number, task: any) => sum + Number(task.skippedCount ?? 0), 0);
  const completedAt = new Date();
  const status = failed === 0 ? "COMPLETED" : failed === allTasks.length ? "FAILED" : "PARTIAL";
  await t.db.update(t.catalogImportRunsTable).set({
    status, insertedCount: totalInserted, skippedCount: totalSkipped, failedTaskCount: failed, updatedAt: completedAt,
    finishedAt: status === "COMPLETED" ? completedAt : null,
  }).where(eq(t.catalogImportRunsTable.id, runId));
  const sourceVersion = `vPIC-${checksum({ makes: makesResponse, tasks: allTasks.map((task: any) => [task.id, task.responseChecksum]) }).slice(0, 16)}`;
  const contentChecksum = checksum({ makes: makesResponse, tasks: allTasks.map((task: any) => [task.id, task.responseChecksum]) });
  await t.db.update(t.catalogSourcesTable).set({ retrievedAt, sourceVersion, contentChecksum, status: "IMPORTED" })
    .where(eq(t.catalogSourcesTable.id, sourceId));
  let retirement: null | { retiredCount: number; purgedCount: number } = null;
  if (options.replaceSupportedCatalog) {
    if (status !== "COMPLETED") {
      throw new Error("Catalog replacement requires a fully completed vPIC import; resume failed tasks first");
    }
    retirement = await t.db.transaction(async (tx: any) => {
      const retired = await tx.execute(sql`
        update motorcycle_configurations c
           set supported = false, updated_at = now()
         where c.supported = true
           and not exists (
             select 1 from motorcycle_configuration_sources s
              where s.configuration_id = c.id and s.source_id = ${sourceId}
           )
        returning c.id
      `);
      const purged = await tx.execute(sql`
        delete from motorcycle_configurations c
         where c.supported = false
           and not exists (
             select 1 from motorcycle_configuration_sources s
              where s.configuration_id = c.id and s.source_id = ${sourceId}
           )
           and not exists (select 1 from motorcycles m where m.configuration_id = c.id)
           and not exists (select 1 from motorcycle_knowledge_profiles p where p.configuration_id = c.id)
           and not exists (select 1 from motorcycle_knowledge_aggregates a where a.configuration_id = c.id)
           and not exists (
             select 1 from motorcycle_configuration_specs s
              where s.configuration_id = c.id and s.verification_status = 'MANUFACTURER_VERIFIED'
           )
           and not exists (
             select 1 from motorcycle_configuration_images i
              where i.configuration_id = c.id and i.license_status = 'LICENSED'
           )
        returning c.id
      `);
      return {
        retiredCount: Number(retired.rowCount ?? retired.rows?.length ?? 0),
        purgedCount: Number(purged.rowCount ?? purged.rows?.length ?? 0),
      };
    });
  }
  return {
    runId, sourceId, sourceVersion, contentChecksum, mode, manufacturers: wanted.length,
    requestedTasks: taskDefinitions.length, processedTasks: pending.length,
    insertedCount: totalInserted, skippedCount: totalSkipped, failedTaskCount: failed, status, years, retirement,
  };
}

export { recentYears, normalized };

if (/vpicCatalogImporter\.(?:ts|mjs)$/.test(process.argv[1] ?? "")) {
  const options = parseImportArgs(process.argv.slice(2));
  importVpicCatalog(options).then((result) => {
    console.log(JSON.stringify(result));
  }).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}