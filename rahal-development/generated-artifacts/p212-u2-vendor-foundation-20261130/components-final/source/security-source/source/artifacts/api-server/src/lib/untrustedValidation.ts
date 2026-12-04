import type { z } from "zod";

// Zod 4.6.7's implementation-specific early-abort option is regression-bound.
// Keep the public reportInput option false: invalid private input is not echoed.
// Use the option at request boundaries:
// do not build an issue object for every invalid element of an oversized array.
// Non-continuable failures stop traversal; this is not a universal issue cap,
// a bound on valid payloads, or a whole-process memory qualification.
export function safeParseUntrustedInput<Output, Input>(
  schema: z.ZodType<Output, Input>, value: unknown,
) {
  const context = { reportInput: false, abortEarly: true };
  return schema.safeParse(value, context);
}

export function parseUntrustedInput<Output, Input>(
  schema: z.ZodType<Output, Input>, value: unknown,
): Output {
  const context = { reportInput: false, abortEarly: true };
  return schema.parse(value, context);
}
