import { insist, type ParserLimits } from './model.ts';

/** Duplicate names are checked after escape decoding, before parsing/inserting their value. */
export function parseJson(bytes: Uint8Array, limits: ParserLimits): unknown {
  for (const key of ['maxBytes', 'maxDepth', 'maxTokens', 'maxContainerEntries', 'maxStringCodeUnits'] as const) {
    insist(Number.isSafeInteger(limits?.[key]) && limits[key] > 0, 'INVALID_PARSER_LIMITS');
  }
  insist(bytes instanceof Uint8Array && bytes.length <= limits.maxBytes, 'JSON_BYTE_LIMIT');
  insist(!(bytes[0] === 239 && bytes[1] === 187 && bytes[2] === 191), 'JSON_BOM');
  let text: string;
  try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); }
  catch { throw new Error('INVALID_UTF8'); }
  let i = 0, tokens = 0;
  const ws = () => { while (i < text.length && /[ \t\r\n]/.test(text[i])) i++; };
  function string(): string {
    insist(text[i++] === '"', 'JSON_STRING');
    let out = '';
    while (i < text.length) {
      const c = text[i++];
      if (c === '"') return out;
      insist(c.charCodeAt(0) >= 32, 'JSON_CONTROL');
      if (c !== '\\') out += c;
      else {
        const escape = text[i++];
        if (escape === 'u') {
          const hex = text.slice(i, i + 4);
          insist(/^[0-9a-fA-F]{4}$/.test(hex), 'JSON_ESCAPE');
          out += String.fromCharCode(parseInt(hex, 16)); i += 4;
        } else {
          const escapes: Record<string, string> = { '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' };
          insist(Object.hasOwn(escapes, escape), 'JSON_ESCAPE');
          out += escapes[escape];
        }
      }
      insist(out.length <= limits.maxStringCodeUnits, 'JSON_STRING_LIMIT');
    }
    throw new Error('JSON_UNTERMINATED_STRING');
  }
  function value(depth: number): unknown {
    insist(depth <= limits.maxDepth && ++tokens <= limits.maxTokens, 'JSON_STRUCTURE_LIMIT');
    ws();
    const c = text[i];
    if (c === '"') return string();
    if (c === '{') {
      i++; ws();
      const result = Object.create(null) as Record<string, unknown>, names = new Set<string>();
      if (text[i] === '}') { i++; return result; }
      while (true) {
        ws(); const key = string();
        insist(!names.has(key), 'JSON_DUPLICATE_MEMBER');
        names.add(key);
        insist(names.size <= limits.maxContainerEntries && ++tokens <= limits.maxTokens, 'JSON_STRUCTURE_LIMIT');
        ws(); insist(text[i++] === ':', 'JSON_COLON');
        Object.defineProperty(result, key, { value: value(depth + 1), enumerable: true, writable: true, configurable: true });
        ws(); const end = text[i++];
        if (end === '}') return result;
        insist(end === ',', 'JSON_OBJECT_END');
      }
    }
    if (c === '[') {
      i++; ws(); const out: unknown[] = [];
      if (text[i] === ']') { i++; return out; }
      while (true) {
        insist(out.length < limits.maxContainerEntries, 'JSON_CONTAINER_LIMIT');
        out.push(value(depth + 1)); ws(); const end = text[i++];
        if (end === ']') return out;
        insist(end === ',', 'JSON_ARRAY_END');
      }
    }
    for (const [literal, result] of [['true', true], ['false', false], ['null', null]] as const) {
      if (text.startsWith(literal, i)) { i += literal.length; return result; }
    }
    const match = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(text.slice(i));
    insist(match, 'JSON_VALUE');
    i += match[0].length;
    const n = Number(match[0]);
    insist(Number.isFinite(n), 'JSON_NUMBER_RANGE');
    return n;
  }
  const result = value(0); ws(); insist(i === text.length, 'JSON_TRAILING_CONTENT');
  return result;
}
