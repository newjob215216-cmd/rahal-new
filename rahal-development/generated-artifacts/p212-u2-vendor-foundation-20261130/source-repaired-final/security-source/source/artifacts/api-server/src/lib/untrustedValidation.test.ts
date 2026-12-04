import { expect, it } from "vitest";
import { z } from "zod";
import { parseUntrustedInput, safeParseUntrustedInput } from "./untrustedValidation";

it("stops unconstrained invalid array traversal instead of collecting one issue per element", () => {
  let visited = 0;
  const schema = z.array(z.preprocess(value => { visited++; return value; }, z.number()));
  const result = safeParseUntrustedInput(schema, Array(20_000).fill("invalid"));
  expect(result.success).toBe(false);
  if (!result.success) expect(result.error.issues).toHaveLength(1);
  expect(visited).toBe(1);
  expect(() => parseUntrustedInput(schema, ["invalid"])).toThrow(z.ZodError);
});

it("preserves valid array lengths, coercion and unknown-key stripping", () => {
  const schema = z.object({ values: z.array(z.coerce.number()) });
  const values = Array.from({ length: 20_000 }, (_, n) => String(n));
  const expected = { values: values.map(Number) };
  expect(parseUntrustedInput(schema, { values, ignored: true })).toEqual(expected);
  expect(safeParseUntrustedInput(schema, { values }).data).toEqual(expected);
});
