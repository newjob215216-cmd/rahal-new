import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createPhase1Database } from "./phase1Harness";

describe("curated catalog migration safety", () => {
  let fixture: Awaited<ReturnType<typeof createPhase1Database>>;
  let pool: any;
  let server: any;

  beforeAll(async () => {
    process.env.NODE_ENV = "test";
    fixture = await createPhase1Database();
    ({ pool } = await import("@workspace/db"));
    const { default: app } = await import("../app");
    const { createServer } = await import("node:http");
    server = createServer(app).listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
  }, 120_000);

  afterAll(async () => {
    if (server?.listening) await new Promise<void>((resolve) => server.close(resolve));
    await fixture?.destroy();
  });

  it("preserves verified specs and licensed images on an idempotent rerun", async () => {
    const config = (await pool.query(`
      select id from motorcycle_configurations
      where manufacturer = 'CFMOTO' and model = '250CL-X'
        and model_year = 2024 and supported = true
      limit 1
    `)).rows[0];
    expect(config?.id).toBeTruthy();
    await pool.query(`
      insert into motorcycle_configuration_specs
        (configuration_id, specs, verification_status, source_id)
      values ($1, '{"dryWeight":"181kg"}', 'MANUFACTURER_VERIFIED',
        'catalog-source-curated-expansion-2026')
      on conflict (configuration_id) do update set
        specs = excluded.specs,
        verification_status = excluded.verification_status,
        source_id = excluded.source_id
    `, [config.id]);
    await pool.query(`
      insert into motorcycle_configuration_images
        (configuration_id, image_url, license_status, source_url, source_id)
      values ($1, 'https://images.example.test/cfmoto.jpg', 'LICENSED',
        'https://images.example.test/source', 'catalog-source-curated-expansion-2026')
      on conflict (configuration_id) do update set
        image_url = excluded.image_url,
        license_status = excluded.license_status,
        source_url = excluded.source_url,
        source_id = excluded.source_id
    `, [config.id]);

    const migration = readFileSync(
      new URL("../../../../lib/db/migrations/0037_expanded_motorcycle_catalog.sql", import.meta.url),
      "utf8",
    );
    await pool.query(migration);
    const preserved = (await pool.query(`
      select s.specs, s.verification_status, i.image_url, i.license_status
      from motorcycle_configuration_specs s
      join motorcycle_configuration_images i on i.configuration_id = s.configuration_id
      where s.configuration_id = $1
    `, [config.id])).rows[0];
    expect(preserved).toEqual({
      specs: { dryWeight: "181kg" },
      verification_status: "MANUFACTURER_VERIFIED",
      image_url: "https://images.example.test/cfmoto.jpg",
      license_status: "LICENSED",
    });
  });

  it("seeds bounded years, the expanded manufacturers, and filters endpoint models by manufacturer/year", async () => {
    const years = (await pool.query(`
      select min(model_year)::int as min, max(model_year)::int as max, count(distinct model_year)::int as count
      from motorcycle_configurations
      where supported = true and manufacturer = 'Honda' and model = 'Gold Wing'
    `)).rows[0];
    expect(years).toEqual({ min: 2018, max: 2026, count: 9 });

    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/api/catalog/models?manufacturer=CFMOTO&modelYear=2024`,
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(["250CL-X", "450MT", "800MT"]);

    const wrongManufacturer = await fetch(
      `http://127.0.0.1:${server.address().port}/api/catalog/models?manufacturer=Honda&modelYear=2024`,
    );
    expect(wrongManufacturer.status).toBe(200);
    expect(await wrongManufacturer.json()).not.toContain("250CL-X");

    const expanded = await fetch(
      `http://127.0.0.1:${server.address().port}/api/catalog/models?manufacturer=MV%20Agusta&modelYear=2024`,
    );
    expect(expanded.status).toBe(200);
    expect(await expanded.json()).toEqual(["Brutale 800"]);

    const ambiguous = await fetch(
      `http://127.0.0.1:${server.address().port}/api/catalog/configurations/resolve?manufacturer=Honda&model=Africa%20Twin&modelYear=2024`,
    );
    expect(ambiguous.status).toBe(200);
    const ambiguity = await ambiguous.json() as {
      status: string;
      candidates: unknown[];
    };
    expect(ambiguity.status).toBe("AMBIGUOUS");
    expect(ambiguity.candidates).toHaveLength(2);
  });

  it("persists authenticated missing-bike requests without creating catalog rows", async () => {
    const ownerId = "catalog-request-owner";
    await pool.query(
      `insert into rahal_users (id, email, display_name) values ($1, $2, $3)`,
      [ownerId, "catalog-request@example.test", "Catalog Request Rider"],
    );
    const before = Number((await pool.query(`select count(*) from motorcycle_configurations`)).rows[0].count);
    const request = {
      requestId: "request-missing-bike-1",
      manufacturer: "Example Motorcycles",
      model: "Trail 500",
      modelYear: 2024,
      notes: "ABS version",
    };
    const first = await fetch(`http://127.0.0.1:${server.address().port}/api/catalog/requests`, {
      method: "POST",
      headers: { "content-type": "application/json", ...fixture.auth(ownerId) },
      body: JSON.stringify(request),
    });
    expect(first.status).toBe(201);
    expect(await first.json()).toMatchObject({ ...request, status: "PENDING", engineSize: "UNKNOWN" });

    const replay = await fetch(`http://127.0.0.1:${server.address().port}/api/catalog/requests`, {
      method: "POST",
      headers: { "content-type": "application/json", ...fixture.auth(ownerId) },
      body: JSON.stringify(request),
    });
    expect(replay.status).toBe(200);

    const list = await fetch(`http://127.0.0.1:${server.address().port}/api/catalog/requests`, {
      headers: fixture.auth(ownerId),
    });
    expect(list.status).toBe(200);
    expect(await list.json()).toHaveLength(1);
    const after = Number((await pool.query(`select count(*) from motorcycle_configurations`)).rows[0].count);
    expect(after).toBe(before);
  });

  it("registers 2005 and 2024 catalog motorcycles with immediate Garage visibility", async () => {
    await pool.query(`
      insert into motorcycle_configurations
        (id, manufacturer, model, model_year, engine_size, variant, market, language, normalized_key, supported)
      values
        ('vpic-test-2005', 'Honda', 'CBR600RR', 2005, 'UNKNOWN', 'UNKNOWN', 'UNKNOWN', 'UNKNOWN',
         'honda|cbr600rr|2005|unknown|unknown|unknown|unknown', true),
        ('vpic-test-2024', 'Honda', 'CBR600RR', 2024, 'UNKNOWN', 'UNKNOWN', 'UNKNOWN', 'UNKNOWN',
         'honda|cbr600rr|2024|unknown|unknown|unknown|unknown', true)
      on conflict (normalized_key) do nothing
    `);
    for (const modelYear of [2005, 2024]) {
      const ownerId = `catalog-registration-${modelYear}`;
      const configurationId = `vpic-test-${modelYear}`;
      await pool.query(
        `insert into rahal_users (id, email, display_name) values ($1, $2, $3)`,
        [ownerId, `${ownerId}@example.test`, `Catalog ${modelYear} Rider`],
      );
      const create = await fetch(`http://127.0.0.1:${server.address().port}/api/motorcycles`, {
        method: "POST",
        headers: { "content-type": "application/json", ...fixture.auth(ownerId) },
        body: JSON.stringify({
          id: `catalog-bike-${modelYear}`,
          configurationId,
          manufacturer: "Honda",
          model: "CBR600RR",
          modelYear,
          engineSize: "UNKNOWN",
          variant: "UNKNOWN",
          market: "UNKNOWN",
          language: "UNKNOWN",
          currentMileage: 0,
        }),
      });
      expect(create.status).toBe(201);
      const garage = await fetch(`http://127.0.0.1:${server.address().port}/api/motorcycles`, {
        headers: fixture.auth(ownerId),
      });
      expect(garage.status).toBe(200);
      expect(await garage.json()).toEqual([
        expect.objectContaining({ id: `catalog-bike-${modelYear}`, configurationId, modelYear }),
      ]);
    }
  });
});