import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  candidateLabel,
  catalogRequest,
  configurationMatchesSelection,
  enqueueGenerationWork,
  isCurrentGeneration,
  mergeMotorcycles,
  parseMileage,
  previewMatchesSelection,
  resetSelection,
  selectionTuple,
} from '../lib/catalogFlow.ts';
import { customFetch, setAuthTokenGetter } from '../../../lib/api-client-react/src/custom-fetch.ts';

const selection = {
  manufacturer: 'Honda',
  model: 'CB500',
  year: '2024',
  variant: 'ABS',
  market: 'US',
};

const simplifiedSelection = {
  manufacturer: 'Honda',
  year: '2024',
  model: 'CB500',
};

test('simplified discovery follows manufacturer, year, then model', () => {
  assert.deepEqual(catalogRequest('years', { manufacturer: 'Honda', year: '', model: '' }), {
    path: '/api/catalog/years',
    params: { manufacturer: 'Honda' },
  });
  assert.deepEqual(catalogRequest('models', simplifiedSelection), {
    path: '/api/catalog/models',
    params: { manufacturer: 'Honda', modelYear: 2024 },
  });
  assert.deepEqual(catalogRequest('resolve', simplifiedSelection), {
    path: '/api/catalog/configurations/resolve',
    params: { manufacturer: 'Honda', model: 'CB500', modelYear: 2024 },
  });
});

test('simplified parent changes clear hidden resolution inputs', () => {
  assert.deepEqual(resetSelection(simplifiedSelection, 'manufacturer'), {
    manufacturer: 'Honda', year: '', model: '',
  });
  assert.deepEqual(resetSelection(simplifiedSelection, 'year'), {
    manufacturer: 'Honda', year: '2024', model: '',
  });
});

test('resolved candidates retain hidden dimensions and use friendly labels', () => {
  const candidate = {
    manufacturer: 'Honda', model: 'CB500', modelYear: 2024,
    engineSize: '471 cc', variant: 'ABS', market: 'GCC', language: 'ar',
  };
  assert.equal(configurationMatchesSelection(candidate, simplifiedSelection), true);
  assert.equal(candidateLabel(candidate), 'ABS · 471 cc · GCC · ar');
});

test('registration keeps every exact catalog identity dimension', () => {
  const addBikeSource = readFileSync(
    new URL('../app/add-bike.tsx', import.meta.url).pathname,
    'utf8',
  );
  const garageSource = readFileSync(
    new URL('../context/GarageContext.tsx', import.meta.url).pathname,
    'utf8',
  );
  assert.match(addBikeSource, /engineSize: configuration\.engineSize/);
  assert.match(addBikeSource, /language: configuration\.language/);
  assert.match(garageSource, /engineSize: motorcycle\.engineSize/);
  assert.match(garageSource, /language: motorcycle\.language/);
});

test('cascading catalog requests include every prior selection', () => {
  assert.deepEqual(catalogRequest('manufacturers', selection), {
    path: '/api/catalog/manufacturers',
    params: {},
  });
  assert.deepEqual(catalogRequest('models', selection), {
    path: '/api/catalog/models',
    params: { manufacturer: 'Honda' },
  });
  assert.deepEqual(catalogRequest('years', selection), {
    path: '/api/catalog/years',
    params: { manufacturer: 'Honda', model: 'CB500' },
  });
  assert.deepEqual(catalogRequest('variants', selection), {
    path: '/api/catalog/variants',
    params: { manufacturer: 'Honda', model: 'CB500', modelYear: 2024 },
  });
  assert.deepEqual(catalogRequest('markets', selection), {
    path: '/api/catalog/markets',
    params: { manufacturer: 'Honda', model: 'CB500', modelYear: 2024, variant: 'ABS' },
  });
  assert.deepEqual(catalogRequest('preview', selection), {
    path: '/api/catalog/configurations/preview',
    params: { manufacturer: 'Honda', model: 'CB500', modelYear: 2024, variant: 'ABS', market: 'US' },
  });
});

test('selection tuple is stable and previews are bound to the exact identity', () => {
  assert.equal(selectionTuple(selection), 'Honda|CB500|2024|ABS|US');
  assert.equal(previewMatchesSelection({ ...selection, modelYear: 2024 }, selection), true);
  assert.equal(previewMatchesSelection({ ...selection, modelYear: 2023 }, selection), false);
  assert.equal(previewMatchesSelection({ ...selection, market: 'CA', modelYear: 2024 }, selection), false);
});

test('changing a parent selection clears every dependent choice', () => {
  assert.deepEqual(resetSelection(selection, 'manufacturer'), {
    manufacturer: 'Honda', model: '', year: '', variant: '', market: '',
  });
  assert.deepEqual(resetSelection(selection, 'model'), {
    manufacturer: 'Honda', model: 'CB500', year: '', variant: '', market: '',
  });
  assert.deepEqual(resetSelection(selection, 'year'), {
    manufacturer: 'Honda', model: 'CB500', year: '2024', variant: '', market: '',
  });
  assert.deepEqual(resetSelection(selection, 'variant'), {
    manufacturer: 'Honda', model: 'CB500', year: '2024', variant: 'ABS', market: '',
  });
});

test('stale and slow catalog responses are rejected by generation', () => {
  let currentGeneration = 1;
  const slowRequest = 1;
  const freshRequest = ++currentGeneration;
  assert.equal(isCurrentGeneration(slowRequest, currentGeneration), false);
  assert.equal(isCurrentGeneration(freshRequest, currentGeneration), true);
  currentGeneration++;
  assert.equal(isCurrentGeneration(freshRequest, currentGeneration), false);
});

test('account switch prevents queued adds from POSTing and discards old results', async () => {
  let generation = 1;
  let networkCalls = 0;
  const persisted: string[] = [];
  let releaseFirst!: () => void;
  const firstResponse = new Promise<void>((resolve) => { releaseFirst = resolve; });
  let queue = Promise.resolve();
  const first = enqueueGenerationWork(queue, 1, () => generation, async () => {
    networkCalls++;
    await firstResponse;
    if (generation === 1) persisted.push('first');
  });
  queue = first.then(() => undefined, () => undefined);
  const second = enqueueGenerationWork(queue, 1, () => generation, async () => {
    networkCalls++;
    persisted.push('second');
  });

  // Let the first job cross its pre-network generation check and become the
  // deferred in-flight request before switching accounts.
  await Promise.resolve();
  generation = 2;
  const secondRejection = assert.rejects(second, /Account changed/);
  releaseFirst();
  await first;
  await secondRejection;
  assert.equal(networkCalls, 1);
  assert.deepEqual(persisted, []);
});

test('retrying an errored stage repeats the same server request and cannot reuse prior data', () => {
  const failedStage = catalogRequest('variants', selection);
  const retryStage = catalogRequest('variants', selection);
  assert.deepEqual(retryStage, failedStage);
  assert.notEqual(retryStage, failedStage);
});

test('mileage parser defaults blank values to zero and rejects malformed or negative values', () => {
  assert.equal(parseMileage(''), 0);
  assert.equal(parseMileage('   '), 0);
  assert.equal(parseMileage('-1'), null);
  assert.equal(parseMileage('not-a-number'), null);
  assert.equal(parseMileage('0'), 0);
  assert.equal(parseMileage('12,480'), 12480);
});

test('garage merge preserves existing and selected motorcycles across additions', () => {
  const first = { id: 'first', model: 'CB500' };
  const second = { id: 'second', model: 'Africa Twin' };
  const merged = mergeMotorcycles([first], second, first.id);
  assert.deepEqual(merged.motorcycles, [first, second]);
  assert.equal(merged.selectedId, first.id);

  const concurrentlyAdded = mergeMotorcycles(merged.motorcycles, { id: 'third', model: 'Rebel' }, merged.selectedId);
  assert.deepEqual(concurrentlyAdded.motorcycles.map((bike) => bike.id), ['first', 'second', 'third']);
  assert.equal(concurrentlyAdded.selectedId, first.id);
});

test('garage merge selects the first added bike only when no bike is selected', () => {
  const merged = mergeMotorcycles([], { id: 'new-bike', model: 'CBR' }, null);
  assert.equal(merged.selectedId, 'new-bike');
});

test('authenticated transport attaches the active bearer, preserves explicit auth, and clears on sign-out', async () => {
  const originalFetch = globalThis.fetch;
  const requests: Headers[] = [];
  globalThis.fetch = async (_input, init) => {
    requests.push(new Headers(init?.headers));
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  try {
    setAuthTokenGetter(async () => 'active-clerk-token');
    await customFetch('/api/motorcycles', { responseType: 'json' });
    await customFetch('/api/motorcycles', {
      responseType: 'json',
      headers: { Authorization: 'Bearer explicit-token' },
    });
    setAuthTokenGetter(null);
    await customFetch('/api/motorcycles', { responseType: 'json' });

    assert.equal(requests[0]?.get('authorization'), 'Bearer active-clerk-token');
    assert.equal(requests[1]?.get('authorization'), 'Bearer explicit-token');
    assert.equal(requests[2]?.has('authorization'), false);
  } finally {
    setAuthTokenGetter(null);
    globalThis.fetch = originalFetch;
  }
});

test('registration source always schedules authenticated Garage reconciliation after create', () => {
  const source = readFileSync(
    new URL('../context/GarageContext.tsx', import.meta.url).pathname,
    'utf8',
  );
  const imageBranchEnd = source.indexOf(
    'if (capturedUserId === syncUserId && capturedGeneration === generation.current)',
    source.indexOf('if (motorcycle.imageUri)'),
  );
  const imageBranch = source.slice(source.indexOf('if (motorcycle.imageUri)'), imageBranchEnd);
  assert.doesNotMatch(imageBranch, /setRefreshSignal/);
  assert.match(source.slice(imageBranchEnd), /setRefreshSignal\(\(value\) => value \+ 1\)/);
});