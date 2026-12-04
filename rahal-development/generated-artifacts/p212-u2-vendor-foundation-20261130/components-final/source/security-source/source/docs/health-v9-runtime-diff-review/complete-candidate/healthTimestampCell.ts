import { validSourceDate } from "./canonicalHealthIdentitySchema";

type Producer = "ownership-select" | "service-select" |
  "numeric-anchor-json" | "legacy-anchor-json" |
  "no-anchor-summary" | "decoded-fixture";
type Origin = "sql-timestamptz-text" | "postgres-json-timestamptz" |
  "synthetic-summary-iso" | "decoded-date-fixture";
const origins: Record<Producer, Origin> = {
  "ownership-select": "sql-timestamptz-text",
  "service-select": "sql-timestamptz-text",
  "numeric-anchor-json": "postgres-json-timestamptz",
  "legacy-anchor-json": "postgres-json-timestamptz",
  "no-anchor-summary": "synthetic-summary-iso",
  "decoded-fixture": "decoded-date-fixture",
};

function rawTimestamp(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})(?:\.\d{1,6})?([+-]\d{2})(?::(\d{2}))?$/.exec(value);
  if (!match) return false;
  const [year, month, day, hour, minute, second] = match.slice(1, 7).map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return year >= 1 && month >= 1 && month <= 12 &&
    day >= 1 && day <= days[month - 1] &&
    hour < 24 && minute < 60 && second < 60 &&
    Math.abs(Number(match[7])) < 24 && Number(match[8] ?? "0") < 60 &&
    Number.isFinite(Date.parse(value));
}

// Representation validation only. The CLOSED collector must establish producer
// provenance; accepting a caller's enum is not an admission certificate.
// These proposed exceptional-value domains are NOT approved or qualified.
export function captureTimestampCell(producer: Producer, origin: Origin, value: unknown) {
  if (!Object.hasOwn(origins, producer) || origins[producer] !== origin) {
    throw new Error("Timestamp producer mismatch");
  }
  let original: string | number;
  if (origin === "decoded-date-fixture") {
    try { original = Date.prototype.getTime.call(value); }
    catch { throw new Error("Unsupported timestamp"); }
    if (!Number.isFinite(original)) throw new Error("Unsupported timestamp");
  } else {
    if (typeof value !== "string") throw new Error("Unsupported timestamp");
    const accepted = origin === "sql-timestamptz-text" ? rawTimestamp(value)
      : origin === "postgres-json-timestamptz" ? validSourceDate(value, true)
      : value === "1970-01-01T00:00:00.000Z";
    if (!accepted) throw new Error("Unsupported timestamp");
    original = value;
  }
  return Object.freeze({
    producer, origin, original,
    numericalValue(): string | Date {
      return typeof original === "number" ? new Date(original) : original;
    },
  });
}
