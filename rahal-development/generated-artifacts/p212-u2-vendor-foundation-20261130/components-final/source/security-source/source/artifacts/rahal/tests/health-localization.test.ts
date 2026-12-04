import assert from 'node:assert';
import { test } from 'node:test';
import fs from 'node:fs';

test('Health Localization Key Parity', () => {
  const content = fs.readFileSync('localization/index.ts', 'utf8');
  
  const keysEn = [...content.matchAll(/"health\.[^"]+":\s*"/g)].map(m => m[0].split('"')[1]);
  
  const keyCounts = keysEn.reduce((acc: Record<string, number>, key: string) => {
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  for (const key of Object.keys(keyCounts)) {
    const totalCount = content.split(`"${key}":`).length - 1;
    assert.strictEqual(totalCount, 3, `Key ${key} does not have exactly 3 translations (EN, AR, TR). Found ${totalCount}`);
  }
});
