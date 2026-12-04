import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { isDeployedRuntime } from "../lib/deploymentRuntime";

const confirmation = process.argv.find((value) => value.startsWith("--confirm="))?.split("=")[1];
const accountId = process.argv.find((value) => value.startsWith("--account-id="))?.split("=")[1];
const purgeOnly = process.argv.includes("--purge-only");

if (confirmation !== "PURGE_AND_REGISTER") {
  throw new Error("Exact --confirm=PURGE_AND_REGISTER is required");
}
if (!accountId || !/^user_[A-Za-z0-9]+$/.test(accountId)) {
  throw new Error("A valid --account-id=user_... is required");
}
if (isDeployedRuntime()) {
  throw new Error("Simulator registration is development-only");
}

process.env.NODE_ENV = "test";
process.env.PHASE1_TEST_AUTH_SECRET = randomBytes(32).toString("hex");
process.env.API_SENSITIVE_RATE_LIMIT = "1000";

const [{ default: app }, database] = await Promise.all([
  import("../app"),
  import("@workspace/db"),
]);

const signature = createHmac("sha256", process.env.PHASE1_TEST_AUTH_SECRET)
  .update(accountId)
  .digest("hex");
const authHeaders = {
  "content-type": "application/json",
  "x-phase1-test-user": accountId,
  "x-phase1-test-signature": signature,
};

const server = app.listen(0, "127.0.0.1");
await new Promise<void>((resolve, reject) => {
  server.once("listening", resolve);
  server.once("error", reject);
});

const address = server.address();
if (!address || typeof address === "string") throw new Error("Could not start API test server");
const baseUrl = `http://127.0.0.1:${address.port}/api`;

async function api(path: string, init?: RequestInit) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { ...authHeaders, ...(init?.headers ?? {}) },
  });
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(`${init?.method ?? "GET"} ${path} failed (${response.status}): ${text}`);
  }
  return { status: response.status, body };
}

try {
  const user = (await database.db.select({
    id: database.usersTable.id,
  }).from(database.usersTable).where(
    (await import("drizzle-orm")).eq(database.usersTable.id, accountId),
  ).limit(1))[0];
  if (!user) throw new Error("Target simulator account does not exist");

  const manufacturers = await api("/catalog/manufacturers");
  if (!Array.isArray(manufacturers.body) || manufacturers.body.length < 1 || !manufacturers.body.includes("CFMOTO")) {
    throw new Error("Manufacturer selector did not return the expanded canonical catalog");
  }
  const years = await api("/catalog/years?manufacturer=CFMOTO&model=250CL-X");
  if (!Array.isArray(years.body) || !years.body.includes(2024)) {
    throw new Error("Year selector did not return CFMOTO 250CL-X 2024");
  }
  const models = await api("/catalog/models?manufacturer=CFMOTO&modelYear=2024");
  if (!Array.isArray(models.body) || !models.body.includes("250CL-X")) {
    throw new Error("Model selector did not return CFMOTO 250CL-X for 2024");
  }
  const resolved = await api("/catalog/configurations/resolve?manufacturer=CFMOTO&model=250CL-X&modelYear=2024");
  if (resolved.body?.status !== "UNIQUE" || resolved.body?.configuration?.id !== "global-cfmoto-250cl-x-2024") {
    throw new Error("Configuration resolver did not return the canonical CFMOTO identity");
  }

  const existing = await database.db.select({
    id: database.motorcyclesTable.id,
    revision: database.motorcyclesTable.revision,
    deletedAt: database.motorcyclesTable.deletedAt,
  }).from(database.motorcyclesTable).where(
    (await import("drizzle-orm")).eq(database.motorcyclesTable.ownerId, accountId),
  );

  for (const motorcycle of existing) {
    let revision = motorcycle.revision;
    if (!motorcycle.deletedAt) {
      await api(`/motorcycles/${encodeURIComponent(motorcycle.id)}`, {
        method: "DELETE",
        body: JSON.stringify({ expectedRevision: revision }),
      });
      revision += 1;
    }
    await api(`/motorcycles/${encodeURIComponent(motorcycle.id)}/permanent`, {
      method: "DELETE",
      body: JSON.stringify({ expectedRevision: revision, confirmation: "DELETE" }),
    });
  }

  if (purgeOnly) {
    console.log(JSON.stringify({
      result: "PASS",
      accountId,
      purgedMotorcycleCount: existing.length,
    }, null, 2));
  } else {
    const configuration = (await database.db.select().from(database.motorcycleConfigurationsTable).where(
      (await import("drizzle-orm")).eq(
        database.motorcycleConfigurationsTable.id,
        "global-cfmoto-250cl-x-2024",
      ),
    ).limit(1))[0];
    if (!configuration || !configuration.supported) {
      throw new Error("Canonical CFMOTO 250CL-X 2024 configuration is unavailable");
    }

    const motorcycleId = `simulator-${randomUUID()}`;
    const operationId = `simulator-register-${randomUUID()}`;
    const created = await api("/motorcycles", {
      method: "POST",
      body: JSON.stringify({
        id: motorcycleId,
        operationId,
        configurationId: configuration.id,
        manufacturer: configuration.manufacturer,
        model: configuration.model,
        modelYear: configuration.modelYear,
        variant: configuration.variant,
        market: configuration.market,
        engineSize: configuration.engineSize,
        currentMileage: 0,
        nickname: "250CL-X",
        color: "Nebula Black",
      }),
    });

    const garage = await api("/motorcycles");
    const visible = Array.isArray(garage.body) && garage.body.some((motorcycle: any) =>
      motorcycle.id === created.body.id &&
      motorcycle.configurationId === configuration.id &&
      motorcycle.manufacturer === "CFMOTO" &&
      motorcycle.model === "250CL-X" &&
      motorcycle.modelYear === 2024,
    );
    if (!visible) throw new Error("Registered CFMOTO is not visible through the Garage API");

    console.log(JSON.stringify({
      result: "PASS",
      accountId,
      motorcycleId: created.body.id,
      rahalMotorcycleId: created.body.rahalMotorcycleId,
      configurationId: created.body.configurationId,
      garageMotorcycleCount: garage.body.length,
      selectorChecks: {
        manufacturerCount: manufacturers.body.length,
        year: 2024,
        model: "250CL-X",
        resolution: resolved.body.status,
      },
    }, null, 2));
  }
} finally {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  await database.pool.end();
}