import { describe, expect, it } from "vitest";
import { PRIORITIZED_MANUFACTURERS, PRIORITIZED_VPIC_MAKES, VPIC_LIMITATIONS, catalogKey, importVpicTask, normalized, parseImportArgs, recentYears } from "./vpicCatalogImporter";

describe("vPIC catalog import contract", () => {
  it("keeps the government baseline explicitly imported and limited", () => {
    expect(PRIORITIZED_MANUFACTURERS).toContain("CFMOTO");
    expect(PRIORITIZED_MANUFACTURERS).toContain("Aprilia");
    expect(PRIORITIZED_VPIC_MAKES).toHaveLength(22);
    expect(PRIORITIZED_VPIC_MAKES).toContainEqual([1768, "Indian Motorcycle"]);
    expect(PRIORITIZED_VPIC_MAKES).toContainEqual([2536, "MV Agusta Motor"]);
    expect(PRIORITIZED_VPIC_MAKES).toContainEqual([3814, "Zero Motorcycles"]);
    expect(VPIC_LIMITATIONS).toMatch(/not manufacturer-verified/i);
  });
  it("creates stable exact identity keys without inventing variants", () => {
    expect(catalogKey("CFMOTO", "250CL-X", 2024)).toBe("cfmoto|250cl-x|2024|unknown|unknown|unknown|unknown");
    expect(normalized("Harley-Davidson")).toBe("harley davidson");
  });
  it("covers a bounded recent year window", () => {
    const years = recentYears(2020, 2024);
    expect(years).toEqual([2020, 2021, 2022, 2023, 2024]);
  });
  it("parses explicit bounded modes without changing the safe defaults", () => {
    expect(parseImportArgs(["--all-makes", "--from-year", "2018", "--to-year", "2020", "--concurrency", "4", "--max-tasks", "900"])).toEqual({
      mode: "all", fromYear: 2018, toYear: 2020, concurrency: 4, maxTasks: 900,
      throttleMs: undefined, resumeRunId: undefined, replaceSupportedCatalog: false,
    });
    expect(parseImportArgs([])).toEqual({
      mode: "prioritized", fromYear: undefined, toYear: undefined, concurrency: undefined,
      throttleMs: undefined, maxTasks: undefined, resumeRunId: undefined, replaceSupportedCatalog: false,
    });
  });

  it("rolls back catalog writes when a child write fails before checkpointing FAILED", async () => {
    const tables = {
      config: { id: "config", normalizedKey: "normalizedKey" },
      links: { id: "links" },
      specs: { id: "specs" },
      images: { id: "images" },
      tasks: { id: "tasks", idColumn: "id" },
    };
    const state: any = {
      configs: [], links: [], specs: [], images: [],
      task: { id: "run:1:2024", status: "PENDING", attempts: 0 },
    };
    const makeDb = (target: any, failImage = false) => ({
      select: () => ({
        from: (table: any) => ({
          where: () => ({
            limit: async () => table === tables.config
              ? target.configs : [],
          }),
        }),
      }),
      insert: (table: any) => ({
        values: (values: any) => {
          if (table === tables.images && failImage) throw new Error("image write failed");
          if (table === tables.config) target.configs.push(values);
          if (table === tables.links) target.links.push(values);
          if (table === tables.specs) target.specs.push(values);
          if (table === tables.images) target.images.push(values);
          return {
            onConflictDoNothing: () => ({
              returning: async () => table === tables.config ? [{ id: values.id }] : [],
            }),
          };
        },
      }),
      update: (table: any) => ({
        set: (values: any) => ({
          where: async () => {
            if (table === tables.tasks) Object.assign(target.task, values);
          },
        }),
      }),
    });
    const db: any = makeDb(state);
    db.transaction = async (work: (tx: any) => Promise<any>) => {
      const snapshot = {
        configs: [...state.configs], links: [...state.links], specs: [...state.specs],
        images: [...state.images], task: { ...state.task },
      };
      try {
        const result = await work(makeDb(snapshot, true));
        Object.assign(state, snapshot);
        return result;
      } catch (error) {
        throw error;
      }
    };
    const t: any = {
      db, motorcycleConfigurationsTable: tables.config,
      motorcycleConfigurationSourcesTable: tables.links,
      motorcycleConfigurationSpecsTable: tables.specs,
      motorcycleConfigurationImagesTable: tables.images,
      catalogImportTasksTable: tables.tasks,
    };
    const result = await importVpicTask(
      t, "run", "vpic", state.task,
      async () => new Response(JSON.stringify({ Results: [{ Model_Name: "CB500" }] }), { status: 200 }),
      async () => undefined,
    );
    expect(result.failed).toBe(true);
    expect(state.configs).toHaveLength(0);
    expect(state.links).toHaveLength(0);
    expect(state.specs).toHaveLength(0);
    expect(state.images).toHaveLength(0);
    expect(state.task.status).toBe("FAILED");
    expect(state.task.insertedCount).toBe(0);
  });
});