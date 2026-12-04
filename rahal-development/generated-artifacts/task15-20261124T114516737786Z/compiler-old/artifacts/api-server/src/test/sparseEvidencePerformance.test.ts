import { expect, it } from "vitest";
import { canonicalizeHealthInputs } from "../lib/canonicalHealthInputManifest";
import { canonicalSparseRequest } from "../lib/sparseEvidenceEligibility";
import { canonicalCausalGraph } from "../lib/incidentCausalBoundary";
import { addSparseAlias, assessSparse, reviseSparse, sparseCases, sparseFixture, useSparseSource, type SparseFixture } from "./sparseEvidenceFixtures";

function denseSources(f: SparseFixture, count: number, conflict = false) {
  useSparseSource(f, "maintenance");
  reviseSparse(f, (raw) => {
    for (let at = 0; at < count; at++) raw.maintenance.push({ ...structuredClone(raw.maintenance[0]), id: `dense:${at}` });
  });
  for (let at = 0; at < count; at++) {
    const node = structuredClone(f.graph.nodes[0]); node.id = `dense:${at}`; node.source!.recordId = node.id;
    node.lineage = { sourceIdentity: node.id, claimIdentity: `${node.id}:claim` };
    if (conflict) node.conflict = "unresolved";
    f.graph.nodes.push(node);
    f.request.bindings.push({ ...f.request.bindings[0], nodeId: node.id });
    for (const q of f.request.requirements) q.sourceRefs.push(node.id);
  }
}

it("measures bounded workload and stage timings; streaming capacity is prepared, not a million-case claim", () => {
  const rows: { stage: string; workload: string; calls: number; wallMs: number; cpuUserUs: number; cpuSystemUs: number; heapDeltaBytes: number }[] = [];
  const measure = (stage: string, workload: string, calls: number, fn: () => void) => {
    const start = performance.now(), cpu = process.cpuUsage(), heap = process.memoryUsage().heapUsed;
    fn(); const used = process.cpuUsage(cpu);
    rows.push({ stage, workload, calls, wallMs: performance.now() - start, cpuUserUs: used.user,
      cpuSystemUs: used.system, heapDeltaBytes: process.memoryUsage().heapUsed - heap });
  };
  const workloads: [string, (f: SparseFixture) => void][] = [
    ["sparse", (f) => { for (const q of f.request.requirements) q.sourceRefs = []; }],
    ["dense", (f) => { denseSources(f, 24); }],
    ["conflict-heavy", (f) => { denseSources(f, 24, true); }],
    ["dependency-heavy", (f) => { for (let n = 0; n < 24; n++) { const node = addSparseAlias(f, "derived"); node.dependsOn = [f.graph.nodes[f.graph.nodes.length - 2].id]; } }],
    ["large-bounded", (f) => {
      reviseSparse(f, (raw) => {
        for (let at = 0; at < 118; at++) raw.evidence.push({
          id: `large:${at}`, kind: "document", provenance: { state: "present", value: "DOCUMENT_PROVIDED" },
          createdAt: { state: "present", value: "2024-01-01T00:00:00Z" }, availability: "authorized_row_only",
          authority: "not_established", contents: { state: "unavailable", reason: "privacy_excluded" },
        });
      });
      for (let at = 0; at < 118; at++) {
        const node = structuredClone(f.graph.nodes[0]); node.id = `large:${at}`; node.kind = "evidence";
        node.source = { collection: "evidence", recordId: node.id, sourceClass: "document_metadata" };
        node.lineage = { sourceIdentity: node.id, claimIdentity: `${node.id}:claim` };
        f.graph.nodes.push(node); f.request.bindings.push({ ...f.request.bindings[0], nodeId: node.id });
        for (const q of f.request.requirements) q.sourceRefs.push(node.id);
      }
    }],
    ["repeat-same", () => {}],
  ];
  for (const [name, change] of workloads) {
    let fixture!: SparseFixture;
    measure("generation", name, 1, () => { fixture = sparseFixture(); change(fixture); });
    const calls = 8;
    measure("canonicalization", name, calls, () => {
      for (let n = 0; n < calls; n++) { canonicalSparseRequest(fixture.request); canonicalCausalGraph(fixture.graph); }
    });
    measure("eligibility_with_validation", name, calls, () => {
      for (let n = 0; n < calls; n++) expect(assessSparse(fixture).physicalValue).toBeNull();
    });
    measure("manifest_canonicalization_plus_eligibility", name, calls, () => {
      for (let n = 0; n < calls; n++) {
        const { manifestVersion: _a, normalization: _b, replay: _c, ...raw } = fixture.input.manifest;
        expect(canonicalizeHealthInputs(raw).hash).toBe(fixture.input.hash);
        expect(assessSparse(fixture).overallPhysicalPolicy).toBe("NOT_ESTABLISHED");
      }
    });
  }
  let streamed = 0;
  measure("stream_generation_and_eligibility", "varied", 64, () => {
    for (const { fixture } of sparseCases(64)) { expect(assessSparse(fixture).eligibility.states.eligible).toBe(true); streamed++; }
  });
  expect(streamed).toBe(64);
  const overBudget = sparseFixture(); overBudget.input.serialization = "x".repeat(262145);
  measure("bounded_rejection", "over_budget_serialization", 1, () => {
    expect(() => assessSparse(overBudget)).toThrow("CANONICAL_SERIALIZATION_BUDGET");
  });
  for (const count of [10000, 100000, 1000000]) {
    const iterator = sparseCases(count); expect(iterator.next().done).toBe(false); iterator.return();
  }
  console.info("D05_PERFORMANCE", JSON.stringify({ rows, rssBytes: process.memoryUsage().rss, streamed,
    scaleRuns: "NOT_RUN", physicalCoefficients: "NONE" }));
}, 120000);