import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { canonicalHealthIdentity, DOMAIN } from "./canonicalHealthIdentity";
import { fixture, proof } from "./canonicalHealthIdentity.fixture";
import { canonicalJson, f64, milliKm } from "./canonicalHealthIdentityEncoding";

const run = (m = fixture()) => canonicalHealthIdentity(m, proof(m));
const metadata = (m: ReturnType<typeof fixture>) => m.maintenance.history![0].calculationMetadata;
function reverse(v: any): any {
  if (v instanceof Date || v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map(reverse);
  return Object.fromEntries(Object.keys(v).reverse().map(k => [k, reverse(v[k])]));
}
const python = new URL("./canonicalHealthIdentity.cross-runtime.py", import.meta.url);
describe("isolated canonical identity", () => {
  it("recursively ignores insertion order, including integer-looking keys", () => {
    expect(run(reverse(fixture())).bytes).toEqual(run().bytes);
    expect(run(reverse(fixture())).digest).toBe(run().digest);
    expect(canonicalJson({ "2": "two", "10": "ten" }).toString()).toBe('{"10":"ten","2":"two"}');
    expect(canonicalJson({ "\ue000": "b", "😀": "a" }).toString()).toBe('{"😀":"a","":"b"}');
  });
  it("preserves array order and duplicates", () => {
    const a = fixture(); a.safeHistory.reverse(); // palindrome: use evidence order too
    a.safeEvidence.reverse();
    expect(run(a).digest).not.toBe(run().digest);
    const b = fixture(); b.safeHistory.pop();
    expect(run(b).digest).not.toBe(run().digest);
  });
  it("encodes all four metadata cells exactly and distinctly", () => {
    const digests = new Set<string>();
    for (const state of ["absent", "null", "excluded", "value"] as const) {
      const m = fixture();
      metadata(m).interval.dueDate = state === "value" ? { state, value: "2020-01-01T00:00:00.123Z" } : { state };
      const result = run(m); digests.add(result.digest);
      expect(result.wire.maintenance.history![0].calculationMetadata.interval.dueDate).toEqual(metadata(m).interval.dueDate);
    }
    expect(digests.size).toBe(4);
    expect(canonicalJson(run().wire.maintenance.history![0].calculationMetadata).toString())
      .toBe('{"interval":{"dueDate":{"state":"absent"},"dueMileage":{"state":"absent"}},"lineage":{}}');
  });
  it("only consumes supplied admitted projections, not the five raw roots", () => {
    // Labels represent upstream independently proven cases; raw JSON never enters encoder.
    const results = ["absent root", "null root", "empty object", "empty array", "reset-only"]
      .map(() => run(fixture()).digest);
    expect(new Set(results).size).toBe(1);
  });
  it.each(["sourceId", "sourceVersionId", "sourceChunkId", "historyAnchor"] as const)("retains lineage %s", key => {
    const m = fixture(); metadata(m).lineage[key] = "original-id";
    expect(run(m).digest).not.toBe(run().digest);
    if (key === "sourceChunkId" || key === "historyAnchor") {
      metadata(m).lineage[key] = null;
      expect(run(m).digest).not.toBe(run().digest);
    }
  });
  it("preserves exact f64 bits, -0, subnormal and exact decimal mileage", () => {
    expect(f64(1)).toBe("f64:3ff0000000000000");
    expect(f64(-0)).toBe("f64:8000000000000000");
    expect(f64(Number.MIN_VALUE)).toBe("f64:0000000000000001");
    expect(milliKm("1000.125")).toBe("milli-km:1000125");
    expect(milliKm("-0.000")).toBe("milli-km:0");
    expect(milliKm("9999999.999")).toBe("milli-km:9999999999");
    for (const x of [NaN, Infinity, -Infinity, "1"]) expect(() => f64(x as number)).toThrow();
    for (const x of ["1.0001", "1e3", " 1 ", 1]) expect(() => milliKm(x as string)).toThrow();
    const m = fixture(); m.maintenance.currentMileage = -0;
    const zero = fixture(); zero.maintenance.currentMileage = 0;
    expect(run(m).digest).not.toBe(run(zero).digest);
  });
  it.each(["ownership", "service", "completion", "history", "metadata", "derived", "bucket"])("keeps timestamp boundary %s", kind => {
    const m = fixture();
    if (kind === "ownership") m.ownership.startedAt = new Date("2020-01-01T00:00:00.124Z");
    if (kind === "service") m.safeEvidence[0].recordedAt = new Date("2020-01-01T00:00:00.124Z");
    if (kind === "completion") m.safeEvidence[1].recordedAt = "2020-01-01T00:00:00.1234560+00:00";
    if (kind === "history") m.maintenance.history![0].completedAt = "2020-01-01T03:00:00.123456+03:00";
    if (kind === "metadata") metadata(m).interval.dueDate = { state: "value", value: "2020-01-01T00:00:00.123456Z" };
    if (kind === "derived") m.maintenance.items[0].dueDate = "2020-02-01T00:00:00.124Z";
    if (kind === "bucket") m.utcTimeBucket = "2020-01-01T00:15:00.000Z";
    expect(run(m).digest).not.toBe(run().digest);
  });
  it("accepts equal decoded milliseconds without asserting original-time equality", () => {
    const a = fixture(), b = fixture();
    a.ownership.startedAt = new Date("2020-01-01T00:00:00.123456Z");
    b.ownership.startedAt = new Date("2020-01-01T00:00:00.123999Z");
    a.safeEvidence[0].recordedAt = new Date("2020-01-01T00:00:00.123456Z");
    b.safeEvidence[0].recordedAt = new Date("2020-01-01T00:00:00.123999Z");
    expect(run(a).digest).toBe(run(b).digest);
    const p = proof(a); p.evidenceTimestampSources[0] = "json-string";
    expect(() => canonicalHealthIdentity(a, p)).toThrow();
  });
  it("keeps metadata date value spelling and valid mileage bits", () => {
    const digests = new Set<string>();
    for (const value of ["2020-01-01T00:00:00.123Z", "2020-01-01T00:00:00.123000Z", "2020-01-01T03:00:00.123+03:00"]) {
      const m = fixture(); metadata(m).interval.dueDate = { state: "value", value };
      metadata(m).interval.dueMileage = { state: "value", value: 1000 };
      const result = run(m);
      expect(result.wire.maintenance.history![0].calculationMetadata.interval.dueMileage)
        .toEqual({ state: "value", value: "f64:408f400000000000" });
      digests.add(result.digest);
    }
    expect(digests.size).toBe(3);
  });
  it("never invokes accessors or accepts proxies, and denies contradictory repeated metadata", () => {
    const m = fixture(); let calls = 0;
    Object.defineProperty(m, "motorcycleId", { enumerable: true, get() { calls++; return "x"; } });
    expect(() => run(m)).toThrow(); expect(calls).toBe(0);
    const n = fixture(); n.motorcycle = new Proxy(n.motorcycle, { get() { calls++; return ""; } });
    expect(() => run(n)).toThrow(); expect(calls).toBe(0);
    const c = fixture();
    c.maintenance.history = structuredClone(c.maintenance.history);
    metadata(c).interval.dueDate = { state: "null" };
    expect(() => run(c)).toThrow(/Contradictory/);
  });
  it("preserves Unicode, whitespace and exact escaping", () => {
    expect(canonicalJson("a/\b\t\n\f\r\u0000\u001f😀").toString()).toBe('"a/\\b\\t\\n\\f\\r\\u0000\\u001f😀"');
    for (const s of ["café", "cafe\u0301", " café", "CAFÉ"]) {
      const m = fixture(); m.motorcycleId = s;
      expect(run(m).wire.motorcycleId).toBe(s);
    }
    expect(canonicalJson("café")).not.toEqual(canonicalJson("cafe\u0301"));
    for (const s of ["\ud800", "\udc00", "x\ud800a"]) expect(() => canonicalJson(s)).toThrow();
  });
  it.each([
    (m: any) => { delete m.ownership; },
    (m: any) => { m.motorcycle.revision = 1; },
    (m: any) => { delete (metadata(m) as any).interval; },
    (m: any) => { (metadata(m) as any).interval.dueDate = { state: "absent", value: null }; },
    (m: any) => { (metadata(m) as any).interval.dueDate = { state: "unknown" }; },
    (m: any) => { (metadata(m) as any).resetPolicy = "completion"; },
    (m: any) => { metadata(m).interval.dueDate = { state: "value", value: "2020-02-30T00:00:00Z" }; },
    (m: any) => { (metadata(m) as any).interval.dueDate = { state: "value", value: ["2020-01-01T00:00:00Z"] }; },
    (m: any) => { metadata(m).interval.dueMileage = { state: "value", value: 2 ** 53 }; },
    (m: any) => { m.maintenance.currentMileage = "1000"; },
    (m: any) => { m.ownership.startedAt = new Date(NaN); },
    (m: any) => { m.safeHistory = new Array(2); },
    (m: any) => { m.safeHistory.push(m); },
    (m: any) => { m.motorcycle = new Map(); },
    (m: any) => { m.motorcycleId = undefined; },
    (m: any) => { m.motorcycleId = NaN; },
    (m: any) => { m.motorcycleId = 1n; },
    (m: any) => { m.motorcycleId = () => ""; },
    (m: any) => { m[Symbol("x")] = 1; },
    (m: any) => { Object.defineProperty(m, "motorcycleId", { get() { throw new Error("MUST NOT RUN"); } }); },
    (m: any) => { m.motorcycle.toJSON = () => ({}); },
  ])("denies malformed admitted inputs #%#", mutate => {
    const m = fixture(); mutate(m);
    expect(() => run(m)).toThrow();
  });
  it("denies unknown proof and fixed-version changes", () => {
    for (const key of ["admission", "lineage", "authorization", "execution", "sourceBoundary", "decoder"]) {
      const m = fixture(), p: any = proof(m); p[key] = "unknown";
      expect(() => canonicalHealthIdentity(m, p)).toThrow();
    }
    for (const key of ["identityFormat", "calculationVersion"]) {
      const m: any = fixture(); m[key] = "other";
      expect(() => run(m)).toThrow();
    }
  });
  it("uses exact domain preimage and no digest prefix", () => {
    const r = run();
    expect(r.digest).toMatch(/^[0-9a-f]{64}$/);
    expect(r.digest).toBe(createHash("sha256").update(Buffer.concat([Buffer.from(DOMAIN), r.bytes])).digest("hex"));
    for (const domain of ["", DOMAIN.replace("RAHAL", "OTHER"), DOMAIN.replace("option-b-1", "option-b-2")])
      expect(createHash("sha256").update(domain).update(r.bytes).digest("hex")).not.toBe(r.digest);
    for (const key of ["identityFormat", "calculationVersion"]) {
      const altered = { ...r.wire, [key]: "other" };
      expect(createHash("sha256").update(DOMAIN).update(canonicalJson(altered)).digest("hex")).not.toBe(r.digest);
    }
  });
  it("agrees with independent Python encoding over a deterministic golden corpus", () => {
    const inputs = [fixture(), reverse(fixture())];
    for (const state of ["null", "excluded", "value"] as const) {
      const m = fixture(); metadata(m).interval.dueDate = state === "value" ? { state, value: "2020-01-01T03:00:00.123456+03:00" } : { state };
      inputs.push(m);
    }
    const m = fixture(); m.maintenance.currentMileage = -0; m.motorcycleId = "e\u0301\r\n😀";
    inputs.push(m);
    const results = inputs.map(run);
    expect(results[0].bytes.length).toBe(4361);
    expect(results[0].digest).toBe("4c4cd1e2008b55f15eebdaeb659300b7df66ea7e9a14ba0d0bbb98cb58a760ec");
    const generic = { "10": "a", "2": "b", "\ue000": "c", "😀": "\u0001\b\t\f\n\r/\\" };
    const wires = [...results.map(r => r.wire), generic];
    const proc = spawnSync("python3", [python.pathname], { input: JSON.stringify(wires), encoding: "utf8" });
    expect(proc.status, proc.stderr).toBe(0);
    const expected = wires.map(w => { const bytes = canonicalJson(w); return { hex: bytes.toString("hex"),
      digest: createHash("sha256").update(DOMAIN).update(bytes).digest("hex") }; });
    expect(JSON.parse(proc.stdout)).toEqual(expected);
    for (let i = 0; i < 100; i++) {
      expect(run().digest).toBe(results[0].digest);
      expect(run().bytes).toEqual(results[0].bytes);
    }
    const duplicate = spawnSync("python3", [python.pathname], { input: '[{"x":"a","x":"b"}]', encoding: "utf8" });
    expect(duplicate.status).not.toBe(0);
    expect(() => run('{"motorcycleId":"a","motorcycleId":"b"}' as any)).toThrow();
  });
  it("has no database/calculator/authorization implementation imports", () => {
    for (const name of ["canonicalHealthIdentity.ts", "canonicalHealthIdentitySchema.ts", "canonicalHealthIdentityEncoding.ts"]) {
      const source = readFileSync(new URL(name, import.meta.url), "utf8");
      expect(source).not.toMatch(/from ["'](?:@workspace\/db|.*healthEngine|.*maintenanceEngine|.*garageAccess|.*routes\/)/);
    }
  });
});