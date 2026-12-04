import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseJson } from './jsonParser.ts';
const limits = { maxBytes: 10000, maxDepth: 8, maxTokens: 100, maxContainerEntries: 10, maxStringCodeUnits: 100 };
const parse = (s: string, patch = {}) => parseJson(new TextEncoder().encode(s), { ...limits, ...patch });
for (const document of ['{"a":1,"a":1}', '{"a":1,"\\u0061":2}', '{"\\ud800":1,"\\ud800":2}',
  '{"outer":{"a":1,"\\u0061":2}}', '{"__proto__":1,"__proto__":2}']) {
  test(`duplicate decoded member rejected: ${document}`, () => assert.throws(() => parse(document), /JSON_DUPLICATE_MEMBER/));
}
for (const document of ['', '[1,]', '{"a":1,}', '{"a" 1}', '{a:1}', '01', '-01', '1.', '1e', '+1',
  'NaN', 'Infinity', '1e999', 'true false', '/*x*/null', '"\\x00"', '"\\uZZZZ"', '"unterminated', '"\n"']) {
  test(`malformed JSON rejected: ${JSON.stringify(document)}`, () => assert.throws(() => parse(document)));
}
test('duplicate detection precedes parsing duplicate value', () => {
  assert.throws(() => parse('{"a":1,"a":INVALID}'), /JSON_DUPLICATE_MEMBER/);
});
test('object scopes are independent, prototype setters are not invoked, Unicode is not normalized', () => {
  const parsed = parse('{"outer":{"a":1},"a":2,"__proto__":3,"é":4,"é":5}') as any;
  assert.equal(Object.getPrototypeOf(parsed), null);
  assert.equal(parsed.outer.a, 1); assert.equal(parsed.a, 2); assert.equal(parsed.__proto__, 3);
  assert.equal(parsed['é'], 4); assert.equal(parsed['é'], 5);
});
test('escaped unpaired surrogates preserve their exact UTF-16 code units', () => {
  assert.equal((parse('["\\ud800","\\udfff"]') as string[])[0].charCodeAt(0), 0xd800);
});
test('strict UTF-8 rejects overlong, truncated, surrogate and invalid continuation encodings', () => {
  for (const bytes of [[0xc0, 0xaf], [0xe2, 0x82], [0xed, 0xa0, 0x80], [0xff]]) {
    assert.throws(() => parseJson(new Uint8Array(bytes), limits), /INVALID_UTF8/);
  }
});
test('input bytes, depth, tokens, containers and strings are explicitly bounded', () => {
  for (const [s, patch] of [['null', { maxBytes: 3 }], ['[[[0]]]', { maxDepth: 2 }],
    ['[1,2]', { maxTokens: 2 }], ['[1,2]', { maxContainerEntries: 1 }],
    ['{"a":0,"b":0}', { maxContainerEntries: 1 }], ['"abc"', { maxStringCodeUnits: 2 }]] as const) {
    assert.throws(() => parse(s, patch));
  }
  assert.throws(() => parseJson(new Uint8Array([239, 187, 191, 48]), limits), /JSON_BOM/);
});
