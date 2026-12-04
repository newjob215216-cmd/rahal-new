import { it, expect } from "../../artifacts/api-server/node_modules/vitest";
import { readFile, writeFile } from "node:fs/promises";
import { createPhase1Database } from "../health-v9-final-temporal-implementation/b/artifacts/api-server/src/test/phase1Harness";
it("characterizes actual loader occurrence-prefix expressions without changing them", async () => {
  const fixture = await createPhase1Database({ enforceBillingCapacity: true });
  try {
    const { pool } = await import("@workspace/db");
    const source = await readFile(new URL("../health-v9-final-temporal-implementation/b/artifacts/api-server/src/routes/maintenance.ts", import.meta.url), "utf8");
    const left = source.match(/\(left\(m\.maintenance_event_key, length\(r\.rule_key\) \+ (\d+)\) = r\.rule_key \|\| ':occurrence:'\)/);
    const substring = source.match(/substring\(m\.maintenance_event_key from length\(r\.rule_key\) \+ (\d+)\)/);
    expect(left).toBeTruthy(); expect(substring).toBeTruthy();
    const prefixLength = Number(left![1]), suffixStart = Number(substring![1]);
    expect(Number.isSafeInteger(prefixLength) && Number.isSafeInteger(suffixStart)).toBe(true);
    const rows = (await pool.query(`with fixtures(rule_key,event_key) as (
      values ('rule-x','rule-x:occurrence:1'),('rule-x','rule-x:legacy'),('rule-x','rule-x:occurrence:malformed'))
      select rule_key,event_key,
        left(event_key,length(rule_key)+$1)=rule_key||':occurrence:' as actual_has_prefix,
        substring(event_key from length(rule_key)+$2) as actual_suffix,
        substring(event_key from length(rule_key)+$2) ~ '^[1-9][0-9]{0,5}$' as actual_numeric_suffix,
        left(event_key,length(rule_key)+length(':occurrence:'))=rule_key||':occurrence:' as diagnostic_has_prefix,
        substring(event_key from length(rule_key)+length(':occurrence:')+1) as diagnostic_suffix
      from fixtures`, [prefixLength, suffixStart])).rows;
    const evidence = {
      classification: "SQL EXPRESSION DIAGNOSTIC ONLY — not an operation-path mutation or campaign continuation",
      prefixLength, suffixStart, literalLength: ":occurrence:".length, rows,
      priorActualCapture: "native-attempt-4.json: numeric fixture has legacyCount 1 / numericCount 0",
      stagedMigrationsApplied: false,
    };
    await writeFile(new URL("./occurrence-diagnostic.json", import.meta.url), JSON.stringify(evidence, null, 2) + "\n");
    expect(rows[0].actual_has_prefix).toBe(false);
    expect(rows[0].actual_suffix).toBe(":1");
    expect(rows[0].actual_numeric_suffix).toBe(false);
    expect(rows[0].diagnostic_has_prefix).toBe(true);
    expect(rows[0].diagnostic_suffix).toBe("1");
    expect(rows[2].actual_has_prefix).toBe(false);
    expect(rows[2].diagnostic_has_prefix).toBe(true);
  } finally { await fixture.destroy(); }
}, 120000);