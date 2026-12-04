import { it, expect } from "vitest";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

// Literal design vectors only. No projection, key sorter, normalizer or future
// serializer is implemented. These are fragments, not complete Health identities.
const prefix = "RAHAL\0HEALTH-SNAPSHOT-IDENTITY\0option-b-canonical-candidate-1\0";
const vectors = [
  ["key order a,b", '{"a":"f64:3ff0000000000000","b":true}'],
  ["key order b,a", '{"a":"f64:3ff0000000000000","b":true}'],
  ["array stable", '{"x":["a","b"]}'],
  ["array repeated", '{"x":["a","b"]}'],
  ["array reversed", '{"x":["b","a"]}'],
  ["absent", '{}'],
  ["null", '{"x":null}'],
  ["empty string", '{"x":""}'],
  ["empty array", '{"x":[]}'],
  ["empty object", '{"x":{}}'],
  ["integer one", '{"x":"f64:3ff0000000000000"}'],
  ["decimal one", '{"x":"f64:3ff0000000000000"}'],
  ["UTC instant", '{"x":"2026-10-03T00:00:00.000Z"}'],
  ["same offset instant", '{"x":"2026-10-03T00:00:00.000Z"}'],
  ["composed", '{"x":"é"}'],
  ["decomposed", '{"x":"é"}'],
  ["Arabic", '{"x":"رحال"}'],
  ["nested", '{"a":{"b":null,"c":[]},"z":false}'],
  ["large safe integer", '{"x":"f64:433fffffffffffff"}'],
  ["negative zero", '{"x":"f64:8000000000000000"}'],
  ["positive zero", '{"x":"f64:0000000000000000"}'],
  ["decimal 1.5", '{"x":"f64:3ff8000000000000"}'],
] as const;
it("literal future design bytes and digest repeat identically in Node and Python", () => {
  const payloads = vectors.map(([, bytes]) => prefix + bytes);
  const digests = payloads.map(value => createHash("sha256").update(value, "utf8").digest("hex"));
  const python = JSON.parse(execFileSync("python", ["-c",
    "import json,sys,hashlib; print(json.dumps([hashlib.sha256(s.encode('utf-8')).hexdigest() for s in json.load(sys.stdin)]))"],
  { input: JSON.stringify(payloads), encoding: "utf8" }));
  expect(python).toEqual(digests);
  for (let n = 0; n < 20; n++) expect(payloads.map(value => createHash("sha256").update(value, "utf8").digest("hex"))).toEqual(digests);
  for (const [a, b] of [[0, 1], [2, 3], [10, 11], [12, 13]]) expect(digests[a]).toBe(digests[b]);
  for (const [a, b] of [[2, 4], [5, 6], [5, 7], [5, 8], [5, 9], [14, 15], [19, 20]]) expect(digests[a]).not.toBe(digests[b]);
  expect(createHash("sha256").update(vectors[0][1]).digest("hex")).not.toBe(digests[0]);
});
it("primitive binary64 representations have independent runtime agreement", () => {
  const values = [1, 1.0, 1.5, 9007199254740991, 0, -0];
  const expected = ["3ff0000000000000", "3ff0000000000000", "3ff8000000000000", "433fffffffffffff", "0000000000000000", "8000000000000000"];
  expect(values.map(n => { const b = Buffer.alloc(8); b.writeDoubleBE(n); return b.toString("hex"); })).toEqual(expected);
  expect(JSON.parse(execFileSync("python", ["-c", "import struct,json; print(json.dumps([struct.pack('>d',x).hex() for x in [1,1.0,1.5,9007199254740991,0.0,-0.0]]))"], { encoding: "utf8" }))).toEqual(expected);
});
it("characterizes existing JSON behavior without adopting it as equivalence", () => {
  expect(JSON.stringify({ b: 1, a: 2 })).not.toBe(JSON.stringify({ a: 2, b: 1 }));
  expect(JSON.stringify({ x: undefined })).toBe("{}");
  expect(JSON.stringify([undefined])).toBe("[null]");
  expect(JSON.stringify(-0)).toBe("0");
  expect(JSON.stringify(NaN)).toBe("null");
  expect(JSON.stringify(1)).toBe(JSON.stringify(1.0));
  expect(Number("9007199254740993")).toBe(Number("9007199254740992"));
  expect(new Date("2026-10-03T03:00:00+03:00").toISOString()).toBe("2026-10-03T00:00:00.000Z");
  expect(JSON.stringify("é")).not.toBe(JSON.stringify("e\u0301"));
  expect("é".normalize("NFC")).toBe("e\u0301".normalize("NFC"));
  expect(JSON.stringify({ x: "\ud800" })).toBe('{"x":"\\ud800"}');
});