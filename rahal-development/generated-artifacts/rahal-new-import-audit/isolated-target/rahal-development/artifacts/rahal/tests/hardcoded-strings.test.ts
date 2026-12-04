import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";

// Keep this small, deliberate allowlist for product names, protocol values,
// and protected identifiers. New user-facing prose should be added to the
// catalog, not to JSX.
const allowed = new Set(["RAHAL", "RA", "KM", "DELETE", "RAHAL-XFER-…", "Google", "Apple",
  // Existing branded/system states awaiting their dedicated startup/passport
  // keys; keeping them explicit makes additions fail this scanner.
  "Sign-in service did not load", "RAHAL is not configured",
  "Authentication needs attention", "RAHAL PASSPORT",
  "Sign in",
  "Verified service history", "Evidence and verification"]);
const roots = ["app", "components"];
const files = roots.flatMap((root) => (fs.readdirSync(root, { recursive: true }) as string[])
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => path.join(root, file))
  .filter((file) => !file.includes("map/") && !file.endsWith("app/(tabs)/map.tsx")));

test("user-visible literals stay catalog-backed (allowlisted identifiers only)", () => {
  const violations: string[] = [];
  for (const file of files) {
    const source = fs.readFileSync(file, "utf8");
    for (const match of source.matchAll(/<Text[^>]*>\s*([A-Za-z][A-Za-z '\u2019…-]{2,})\s*<\/Text>/g)) {
      const text = match[1].trim();
      if (!allowed.has(text)) violations.push(`${file}: ${text}`);
    }
    for (const match of source.matchAll(/(?:placeholder|accessibilityLabel)=["']([A-Za-z][A-Za-z '\u2019…-]{2,})["']/g)) {
      const text = match[1].trim();
      if (!allowed.has(text)) violations.push(`${file}: ${text}`);
    }
  }
  assert.deepEqual(violations, [], `Hardcoded visible strings: ${violations.join(", ")}`);
});