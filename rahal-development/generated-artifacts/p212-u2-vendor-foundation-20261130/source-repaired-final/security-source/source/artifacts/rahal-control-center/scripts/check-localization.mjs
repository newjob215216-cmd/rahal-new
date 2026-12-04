#!/usr/bin/env node
/**
 * Localization regression guard.  This performs both static JSX auditing and
 * catalog contract checks, so it is an executable test rather than a report
 * that can be accidentally skipped.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(process.cwd(), "src");
const files = [];
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(tsx|jsx|ts)$/.test(name)) files.push(path);
  }
}
for (const directory of ["pages", "components"]) walk(join(root, directory));
for (const name of ["App.tsx", "App.jsx"]) {
  const path = join(root, name);
  try {
    if (statSync(path).isFile()) files.push(path);
  } catch {
    // Optional entry point.
  }
}

function isImmutable(value) {
  const text = value.trim();
  // These established technical terms are intentionally shared with Turkish;
  // they are not untranslated English fallback text.
  if (text === "Model") return true;
  if (!text || /^[\p{P}\p{S}\d\s]+$/u.test(text)) return true;
  if (/^(?:https?:\/\/|mailto:|tel:|www\.)\S+$/i.test(text)) return true;
  if (/^[A-Z0-9]+(?:[_./:-][A-Z0-9]+)+$/.test(text)) return true;
  if (/^[A-Z]{2,8}$/.test(text) && !/\s/.test(text)) return true;
  return false;
}

const findings = [];
const seen = new Set();
for (const file of files.filter((path) => /\.(tsx|jsx)$/.test(path))) {
  const source = readFileSync(file, "utf8");
  // DotAll is intentional: user-facing text and attributes are often wrapped
  // over several lines by the formatter.
  const patterns = [
    /(?<![=)])>(?!\s*[\w.]+\s*&&\s*\()\s*([A-Za-z\u00c0-\uFFFF][^<>{]*?)\s*</gs,
    /\b(?:placeholder|title|aria-label)\s*=\s*(["'])([\s\S]*?)\1/g,
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      const value = (match[2] ?? match[1]).replace(/\s+/g, " ").trim();
      if (isImmutable(value)) continue;
      const line = source.slice(0, match.index).split("\n").length;
      const finding = `${relative(process.cwd(), file)}:${line}: ${value}`;
      if (!seen.has(finding)) {
        seen.add(finding);
        findings.push(finding);
      }
    }
  }
}

const i18nPath = join(root, "lib/i18n.tsx");
const i18n = readFileSync(i18nPath, "utf8");
const languageBlocks = {};
for (const code of ["en", "ar", "tr"]) {
  const start = i18n.indexOf(`${code}: {`);
  if (start < 0) throw new Error(`Missing ${code} catalog`);
  const end = i18n.indexOf("\n  },", start);
  if (end < 0) throw new Error(`Unterminated ${code} catalog`);
  languageBlocks[code] = i18n.slice(start, end);
}
function parseCatalog(block) {
  const values = {};
  for (const match of block.matchAll(/"([^"]+)"\s*:\s*"((?:\\.|[^"])*)"/g)) {
    values[match[1]] = match[2].replace(/\\"/g, '"');
  }
  return values;
}
const catalogs = Object.fromEntries(Object.entries(languageBlocks).map(([code, block]) => [code, parseCatalog(block)]));
const keys = Object.keys(catalogs.en);
const errors = [];
for (const code of ["ar", "tr"]) {
  const missing = keys.filter((key) => !(key in catalogs[code]));
  const extra = Object.keys(catalogs[code]).filter((key) => !keys.includes(key));
  if (missing.length || extra.length) errors.push(`${code} key parity: missing [${missing.join(", ")}], extra [${extra.join(", ")}]`);
}
const placeholders = (value) => [...value.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((m) => m[1]).sort().join(",");
for (const key of keys) {
  for (const code of ["ar", "tr"]) {
    if (placeholders(catalogs.en[key]) !== placeholders(catalogs[code][key] ?? "")) {
      errors.push(`${code}:${key} placeholder parity`);
    }
    if (catalogs.en[key] === catalogs[code][key] && !isImmutable(catalogs.en[key])) {
      errors.push(`${code}:${key} is identical to English`);
    }
  }
}
const references = new Set();
for (const file of files) {
  for (const match of readFileSync(file, "utf8").matchAll(/\bt\(\s*["'`]([^"'`]+)["'`]/g)) references.add(match[1]);
}
const missingReferences = [...references].filter((key) => !keys.includes(key));
if (missingReferences.length) errors.push(`Missing referenced keys: ${missingReferences.join(", ")}`);

console.log(`Localization scanner: ${findings.length} static visible string(s) require review.`);
for (const finding of findings) console.log(finding);
console.log(`Localization catalogs: ${keys.length} keys, ${references.size} static references, EN/AR/TR parity checked.`);
if (findings.length || errors.length) {
  for (const error of errors) console.error(`Localization test failure: ${error}`);
  process.exitCode = 1;
} else {
  console.log("Localization tests passed.");
}