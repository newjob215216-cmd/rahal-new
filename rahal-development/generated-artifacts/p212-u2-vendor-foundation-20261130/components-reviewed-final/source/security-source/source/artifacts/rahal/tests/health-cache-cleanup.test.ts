import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { cleanupAccountStorage } from '../lib/accountStorage.ts';
import * as lifecycle from '../lib/healthCacheLifecycle.ts';
import * as health from '../lib/healthPhase9.ts';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const source = readFileSync(new URL('../context/HealthContext.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
}).outputText;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}
const tick = () => new Promise<void>((resolve) => setImmediate(resolve));
const entry = (id: string) => ({
  snapshot: { motorcycleId: 'bike', id, categories: [], warnings: [], missingEvidence: [],
    calculatedAt: '2026-01-01', calculationVersion: '9.0.0' }, cachedAt: '2026-01-01', stale: false,
});

// Execute the actual provider, substituting only React's hook scheduler and
// native/network dependencies. Races below run the production async callbacks.
function harness(account: string) {
  let user: string | null = account;
  const values = new Map<string, string>();
  const hooks: any[] = [];
  let cursor = 0;
  const effects: Array<() => void> = [];
  const syncListeners = new Set<(id: string | null) => void>();
  let result: any;
  let get = async (key: string) => values.get(key) ?? null;
  let set = async (key: string, value: string) => { values.set(key, value); };
  let fetch = async () => entry('fresh').snapshot;
  let history = async (): Promise<any> => ({ snapshots: [] });
  const storage = {
    getItem: (key: string) => get(key),
    setItem: (key: string, value: string) => set(key, value),
    removeItem: async (key: string) => { values.delete(key); },
  };
  const react = {
    createContext: () => ({ Provider: 'provider' }),
    createElement: (_: unknown, props: any) => { result = props.value; },
    useState: (initial: any) => {
      const index = cursor++;
      if (!(index in hooks)) hooks[index] = initial;
      return [hooks[index], (value: any) => {
        hooks[index] = typeof value === 'function' ? value(hooks[index]) : value;
      }];
    },
    useRef: (initial: any) => {
      const index = cursor++;
      return hooks[index] ??= { current: initial };
    },
    useMemo: (fn: () => unknown) => fn(),
    useCallback: (fn: unknown) => fn,
    useEffect: (fn: () => (() => void) | undefined, deps: unknown[]) => {
      const index = cursor++;
      const old = hooks[index];
      // Callbacks are stable in React; this small scheduler treats function
      // dependencies as stable, while retaining real scalar identity changes.
      const changed = !old || deps.some((dep, i) =>
        typeof dep !== 'function' && dep !== old.deps[i]);
      if (changed) effects.push(() => {
        old?.cleanup?.();
        hooks[index] = { deps, cleanup: fn() };
      });
    },
  };
  const exports: any = {};
  new Function('require', 'exports', compiled)((name: string) => {
    if (name === 'react') return { ...react, default: react };
    if (name === 'react-native') return {};
    if (name === '@react-native-async-storage/async-storage') return { __esModule: true, default: storage };
    if (name === '@workspace/api-client-react') return {
      getMotorcycleHealth: () => fetch(),
      recalculateMotorcycleHealth: () => fetch(),
      getMotorcycleHealthHistory: () => history(),
    };
    if (name === '@/context/GarageContext') return { useGarage: () => ({ motorcycles: [], isLoading: false }) };
    if (name === '@/lib/healthPhase9') return health;
    if (name === '@/lib/healthCacheLifecycle') return lifecycle;
    if (name === '@/lib/syncIdentity') return {
      getSyncUserId: () => user,
      subscribeSyncUserId: (fn: (id: string | null) => void) => {
        syncListeners.add(fn);
        return () => syncListeners.delete(fn);
      },
    };
    throw new Error(name);
  }, exports);
  const render = () => {
    cursor = 0;
    exports.HealthProvider({ children: null });
    effects.splice(0).forEach((effect) => effect());
    return result;
  };
  return {
    values, storage, render,
    get: (fn: typeof get) => { get = fn; },
    set: (fn: typeof set) => { set = fn; },
    fetch: (fn: typeof fetch) => { fetch = fn; },
    history: (fn: typeof history) => { history = fn; },
    switch: (id: string) => { user = id; syncListeners.forEach((fn) => fn(id)); render(); },
    dispose: () => hooks.forEach((hook) => hook?.cleanup?.()),
  };
}

test('corrective cache publication and hydration schedules', async (t) => {
  for (const failRepair of [false, true]) {
    await t.test(`issued A write, failed R2, B merge and later hydration (repair fails=${failRepair})`, async () => {
      const account = `cross-resource-repair-${failRepair}`, h = harness(account);
      const key = lifecycle.healthCacheKey(account);
      try {
        const other = { ...entry('permitted-C'), snapshot: { ...entry('permitted-C').snapshot, motorcycleId: 'C' } };
        h.values.set(key, JSON.stringify({ bike: entry('prior-A'), C: other }));
        h.render(); await tick();
        const writing = deferred<void>(), release = deferred<void>();
        let writes = 0, calls = 0;
        h.set(async (k, value) => {
          writes++;
          if (writes === 1) { writing.resolve(); await release.promise; }
          if (writes === 2 && failRepair) throw new Error('repair failed');
          h.values.set(k, value);
        });
        h.fetch(async () => { calls++; return entry('superseded-R1').snapshot; });
        const r1 = h.render().refreshSnapshot('bike');
        await writing.promise;
        const r2response = deferred<any>();
        h.fetch(() => { calls++; return r2response.promise; });
        const r2 = h.render().refreshSnapshot('bike').catch(() => {});
        release.resolve(); await r1;
        r2response.reject({ status: 503 }); await r2;
        assert.equal(h.render().snapshotFor('bike').snapshot.id, 'prior-A');
        assert.equal(lifecycle.healthResourceState(account, 'bike').withheld, false);
        assert.equal(lifecycle.healthCacheEntryReadable(account, 'bike'), !failRepair);
        assert.equal(JSON.parse(h.values.get(key)!).bike.snapshot.id,
          failRepair ? 'superseded-R1' : 'prior-A');
        // Exercise the actual provider's hydration against these exact bytes
        // before B has had a chance to remove an unreconciled disk entry.
        const hydrationProbe = harness(account);
        try {
          hydrationProbe.get(async k => h.values.get(k) ?? null);
          hydrationProbe.render(); await tick();
          assert.equal(hydrationProbe.render().snapshotFor('bike')?.snapshot?.id,
            failRepair ? undefined : 'prior-A');
          assert.equal(hydrationProbe.render().snapshotFor('C').snapshot.id, 'permitted-C');
        } finally { hydrationProbe.dispose(); }
        h.fetch(async () => { calls++; return { ...entry('valid-B').snapshot, motorcycleId: 'B' }; });
        await h.render().refreshSnapshot('B');
        assert.equal(calls, 3, 'no invalidation/repair calculation request');
        assert.equal(h.render().snapshotFor('B').snapshot.id, 'valid-B');
        assert.equal(h.render().snapshotFor('bike').snapshot.id, 'prior-A');
        assert.equal(h.render().snapshotFor('C').snapshot.id, 'permitted-C');
        const saved = JSON.parse(h.values.get(key)!);
        assert.equal(saved.B.snapshot.id, 'valid-B');
        assert.equal(saved.C.snapshot.id, 'permitted-C');
        assert.equal(saved.bike?.snapshot.id, failRepair ? undefined : 'prior-A');
        assert.equal(lifecycle.healthResourceState(account, 'bike').withheld, false);
        h.switch(`${account}-away`); await tick();
        h.switch(account); await tick();
        assert.equal(h.render().snapshotFor('bike')?.snapshot?.id, failRepair ? undefined : 'prior-A');
        assert.equal(h.render().snapshotFor('B').snapshot.id, 'valid-B');
        assert.equal(h.render().snapshotFor('C').snapshot.id, 'permitted-C');
        assert.equal(calls, 3);
      } finally { h.dispose(); }
    });
  }
  await t.test('completed snapshot/history requests do not suppress subsequent offline hydration', async () => {
    const account = 'completed-before-hydration', h = harness(account);
    try {
      h.render(); await tick();
      let calls = 0;
      h.fetch(async () => { calls++; return entry('permitted-last-known').snapshot; });
      await h.render().refreshSnapshot('bike');
      await h.render().loadHistory('bike');
      h.switch('hydration-other-account'); await tick();
      h.fetch(async () => { calls++; throw new Error('offline'); });
      h.switch(account); await tick();
      assert.equal(h.render().snapshotFor('bike').snapshot.id, 'permitted-last-known');
      assert.equal(h.render().snapshotFor('bike').stale, true);
      assert.equal(calls, 1, 'hydration makes no network request');
    } finally { h.dispose(); }
  });
  await t.test('navigation during recalculation storage write removes only the unadmitted cell', async () => {
    const account = 'navigation-issued-recalc', h = harness(account);
    const key = lifecycle.healthCacheKey(account);
    try {
      h.values.set(key, JSON.stringify({ C: {
        ...entry('permitted-C'), snapshot: { ...entry('permitted-C').snapshot, motorcycleId: 'C' },
      } }));
      h.render(); await tick();
      const writing = deferred<void>(), release = deferred<void>();
      let writes = 0;
      h.set(async (k, value) => {
        if (++writes === 1) { writing.resolve(); await release.promise; }
        h.values.set(k, value);
      });
      const pending = h.render().recalculateHealth('bike');
      await writing.promise;
      h.render().releaseResource('bike');
      release.resolve();
      assert.equal(await pending, 'error');
      assert.equal(h.render().snapshotFor('bike'), undefined);
      assert.equal(JSON.parse(h.values.get(key)!).bike, undefined);
      assert.equal(JSON.parse(h.values.get(key)!).C.snapshot.id, 'permitted-C');
      assert.equal(lifecycle.healthCacheEntryReadable(account, 'bike'), true);
      h.fetch(async () => ({ ...entry('valid-B').snapshot, motorcycleId: 'B' }));
      await h.render().refreshSnapshot('B');
      assert.equal(h.render().snapshotFor('bike'), undefined);
      assert.equal(h.render().snapshotFor('B').snapshot.id, 'valid-B');
      assert.equal(h.render().snapshotFor('C').snapshot.id, 'permitted-C');
    } finally { h.dispose(); }
  });
  for (const change of ['request', 'history', 'resource', 'account', 'denial']) {
    await t.test(`hydration rejects an intervening ${change} change`, async () => {
      const account = `hydration-change-${change}`, h = harness(account);
      try {
        const read = deferred<string | null>();
        h.get(async key => key === lifecycle.healthCacheKey(account) ? read.promise : null);
        h.render(); await tick();
        let pending: Promise<any> = Promise.resolve();
        if (change === 'request') {
          h.fetch(async () => { throw { status: 503 }; });
          pending = h.render().refreshSnapshot('bike').catch(() => {});
        } else if (change === 'history') {
          pending = h.render().loadHistory('bike');
        } else if (change === 'resource') h.render().releaseResource('bike');
        else if (change === 'account') h.switch(`${account}-other`);
        else {
          h.fetch(async () => { throw { status: 403 }; });
          pending = h.render().refreshSnapshot('bike').catch(() => {});
        }
        await pending;
        read.resolve(JSON.stringify({ bike: entry('obsolete-hydration') }));
        // Do not feed the first account's bytes into the next account's read.
        h.get(async () => null);
        await tick(); await tick();
        assert.notEqual(h.render().snapshotFor('bike')?.snapshot?.id, 'obsolete-hydration');
        if (change === 'denial') {
          assert.equal(lifecycle.healthResourceState(account, 'bike').withheld, true);
          assert.equal(h.render().snapshotFor('bike').snapshot, null);
        }
      } finally { h.dispose(); }
    });
  }
});

test('Health resource publication and denial schedules', async (t) => {
  await t.test('partial response is not published and malformed hydration fails closed', async () => {
    const h = harness('partial');
    try {
      h.values.set(lifecycle.healthCacheKey('partial'), JSON.stringify({ bike: { snapshot: { motorcycleId: 'bike' }, stale: false } }));
      h.render(); await tick();
      assert.equal(h.render().snapshotFor('bike'), undefined);
      h.fetch(async () => ({ motorcycleId: 'bike' } as any));
      await assert.rejects(h.render().refreshSnapshot('bike'), /Invalid Health response/);
      assert.equal(h.render().snapshotFor('bike'), undefined);
    } finally { h.dispose(); }
  });
  await t.test('pending hydration cannot replace a live requested result', async () => {
    const h = harness('hydrate-live');
    try {
      const read = deferred<string | null>();
      h.get(() => read.promise); h.render(); await tick();
      const pending = h.render().refreshSnapshot('bike');
      read.resolve(JSON.stringify({ bike: entry('old') }));
      await pending; await tick();
      assert.equal(h.render().snapshotFor('bike').snapshot.id, 'fresh');
    } finally { h.dispose(); }
  });
  await t.test('navigation release rejects pending snapshot and history without withholding another resource', async () => {
    const h = harness('navigation');
    try {
      h.render(); await tick();
      const snapshot = deferred<any>(), history = deferred<any>();
      h.fetch(() => snapshot.promise); h.history(() => history.promise);
      const first = h.render().refreshSnapshot('bike'), second = h.render().loadHistory('bike');
      h.render().releaseResource('bike');
      snapshot.resolve(entry('old').snapshot); history.resolve({ snapshots: [entry('old').snapshot] });
      await first; assert.deepEqual(await second, []);
      assert.equal(h.render().snapshotFor('bike'), undefined);
      assert.equal(lifecycle.healthResourceState('navigation', 'other').epoch, 0);
    } finally { h.dispose(); }
  });
  for (const newer of ['refreshSnapshot', 'recalculateHealth']) {
    for (const oldFails of [false, true]) {
      await t.test(`R2 ${newer} wins over R1 ${oldFails ? 'failure' : 'success'}`, async () => {
        const h = harness(`order-${newer}-${oldFails}`);
        try {
          h.render(); await tick();
          const old = deferred<any>();
          h.fetch(() => old.promise);
          const r1 = h.render().refreshSnapshot('bike');
          h.fetch(async () => entry('new').snapshot);
          await h.render()[newer]('bike');
          if (oldFails) old.reject({ status: 503 }); else old.resolve(entry('old').snapshot);
          await r1;
          assert.equal(h.render().snapshotFor('bike').snapshot.id, 'new');
          assert.equal(h.render().lastError, null);
          assert.equal(JSON.parse(h.values.get(lifecycle.healthCacheKey(`order-${newer}-${oldFails}`))!).bike.snapshot.id, 'new');
        } finally { h.dispose(); }
      });
    }
  }
  for (const operation of ['refreshSnapshot', 'recalculateHealth', 'loadHistory']) {
    for (const status of [401, 403, 423]) {
      await t.test(`${operation} ${status} withholds, rejects late success and allows only a new admission`, async () => {
        const account = `denial-${operation}-${status}`;
        const h = harness(account);
        try {
          h.render(); await tick();
          await h.render().refreshSnapshot('bike');
          const old = deferred<any>();
          h.fetch(() => old.promise);
          const pending = h.render().refreshSnapshot('bike');
          h.fetch(async () => { throw { status }; });
          h.history(async () => { throw { status }; });
          await h.render()[operation]('bike').catch(() => {});
          assert.equal(h.render().snapshotFor('bike').snapshot, null);
          assert.equal(health.shouldRefreshHealth(h.render().snapshotFor('bike')), false);
          old.resolve(entry('late').snapshot); await pending; await tick();
          assert.equal(h.render().snapshotFor('bike').snapshot, null);
          // A later independent request, not a notification, may admit a result.
          h.fetch(async () => entry('authorized').snapshot);
          await h.render().refreshSnapshot('bike');
          assert.equal(h.render().snapshotFor('bike').snapshot.id, 'authorized');
        } finally { h.dispose(); }
      });
    }
  }
  await t.test('older denial after newer success still revokes active resource', async () => {
    const h = harness('delayed-denial');
    try {
      h.render(); await tick();
      const old = deferred<any>(); h.fetch(() => old.promise);
      const pending = h.render().refreshSnapshot('bike').catch(() => {});
      h.fetch(async () => entry('new').snapshot);
      await h.render().refreshSnapshot('bike');
      old.reject({ status: 403 }); await pending;
      assert.equal(h.render().snapshotFor('bike').snapshot, null);
    } finally { h.dispose(); }
  });
  await t.test('history ordering and resource invalidation reject old rows', async () => {
    const h = harness('history-order');
    try {
      h.render(); await tick();
      const old = deferred<any>(); h.history(() => old.promise);
      const pending = h.render().loadHistory('bike');
      h.history(async () => ({ snapshots: [entry('new').snapshot] }));
      assert.equal((await h.render().loadHistory('bike'))[0].id, 'new');
      old.resolve({ snapshots: [entry('old').snapshot] });
      assert.deepEqual(await pending, []);
      const late = deferred<any>(); h.history(() => late.promise);
      const invalidated = h.render().loadHistory('bike');
      lifecycle.invalidateHealthResource('history-order', 'bike');
      late.resolve({ snapshots: [entry('late').snapshot] });
      assert.deepEqual(await invalidated, []);
    } finally { h.dispose(); }
  });
  await t.test('resource invalidation isolates accounts/bikes and schedules no network work', async () => {
    const h = harness('isolated');
    try {
      h.render(); await tick();
      let calls = 0;
      h.fetch(async () => { calls++; return entry('valid').snapshot; });
      await h.render().refreshSnapshot('bike');
      lifecycle.invalidateHealthResource('other', 'bike');
      lifecycle.invalidateHealthResource('isolated', 'other-bike');
      assert.equal(h.render().snapshotFor('bike').snapshot.id, 'valid');
      lifecycle.invalidateHealthResource('isolated', 'bike');
      h.render(); await tick(); h.render();
      assert.equal(calls, 1);
      assert.equal(h.render().snapshotFor('bike').snapshot, null);
    } finally { h.dispose(); }
  });
  await t.test('success for another motorcycle cannot release a denied resource', async () => {
    const h = harness('separate-success');
    try {
      h.render(); await tick();
      lifecycle.invalidateHealthResource('separate-success', 'bike');
      h.fetch(async () => ({ ...entry('other').snapshot, motorcycleId: 'other-bike' }));
      await h.render().refreshSnapshot('other-bike');
      assert.equal(h.render().snapshotFor('other-bike').snapshot.id, 'other');
      assert.equal(h.render().snapshotFor('bike').snapshot, null);
    } finally { h.dispose(); }
  });
  await t.test('cleanup failure and old offline bytes cannot restore active denied content', async () => {
    const h = harness('failed-cleanup');
    try {
      h.values.set(lifecycle.healthCacheKey('failed-cleanup'), JSON.stringify({ bike: entry('private') }));
      const read = deferred<string | null>(); h.get(() => read.promise);
      h.render(); await tick();
      h.set(async () => { throw new Error('storage'); });
      lifecycle.invalidateHealthResource('failed-cleanup', 'bike');
      read.resolve(JSON.stringify({ bike: entry('private') }));
      await tick(); await tick();
      assert.equal(h.render().snapshotFor('bike').snapshot, null);
      assert.equal(h.render().lastError, 'durable-save-failed');
    } finally { h.dispose(); }
  });
  await t.test('account A to B to A does not accept original A response', async () => {
    const h = harness('return-a');
    try {
      h.render(); await tick();
      const old = deferred<any>(); h.fetch(() => old.promise);
      const pending = h.render().refreshSnapshot('bike');
      h.switch('return-b'); h.switch('return-a'); await tick();
      old.resolve(entry('obsolete').snapshot); await pending;
      assert.equal(h.render().snapshotFor('bike')?.snapshot, undefined);
    } finally { h.dispose(); }
  });
  await t.test('issued write followed by resource invalidation cannot publish and is drained', async () => {
    const h = harness('resource-write');
    try {
      h.render(); await tick();
      const writing = deferred<void>(), release = deferred<void>();
      h.set(async (key, value) => { writing.resolve(); await release.promise; h.values.set(key, value); });
      const pending = h.render().refreshSnapshot('bike');
      await writing.promise;
      lifecycle.invalidateHealthResource('resource-write', 'bike');
      release.resolve(); await pending; await tick();
      assert.equal(h.render().snapshotFor('bike').snapshot, null);
      assert.equal(JSON.parse(h.values.get(lifecycle.healthCacheKey('resource-write'))!).bike, undefined);
    } finally { h.dispose(); }
  });
});

function garageCallback(name: string, bindings: Record<string, unknown>) {
  const text = readFileSync(new URL('../context/GarageContext.tsx', import.meta.url), 'utf8');
  const ast = ts.createSourceFile('Garage.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let expression = '';
  function visit(node: any) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === name)
      expression = node.initializer.arguments[0].getText(ast);
    if (name === 'sync' && ts.isCallExpression(node) && node.expression.getText(ast) === 'useEffect' &&
        node.arguments[0]?.getText(ast).includes('const pulled = await pullHistoryChangesUnsafe'))
      expression = node.arguments[0].getText(ast);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(expression);
  const module = { exports: undefined as any };
  runInNewContext(ts.transpileModule(`module.exports = (${expression})`, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, { module, ...bindings });
  return module.exports;
}

test('real Garage deletion and transfer observation revoke before later failures', async (t) => {
  for (const kind of ['delete', 'sync']) {
    await t.test(kind, async () => {
      const account = `garage-${kind}`, h = harness(account);
      try {
        h.render(); await tick();
        const late = deferred<any>(); h.fetch(() => late.promise);
        const pending = h.render().refreshSnapshot('bike');
        const commands: any[] = [];
        let transaction: Promise<void> | undefined;
        const bindings = {
          ...lifecycle, syncUserId: account, getSyncUserId: () => account,
          generation: { current: 0 }, motorcycles: [{ id: 'bike' }], selectedId: 'bike',
          AsyncStorage: h.storage, isSessionReady: true, isLoading: false,
          invalidatePassportCache: () => {}, drainPassportCleanup: async () => {},
          withHistoryAccountTransaction: (_: string, work: () => Promise<void>) => {
            transaction = work(); return transaction;
          },
          deleteMotorcycleRequest: async (id: string, body: any) => commands.push({ id, body }),
          persistUnsafe: async () => { throw new Error('later state failure'); },
          pullHistoryChangesUnsafe: async () => ({ clearEpoch: 0, changes: [
            { entityType: 'motorcycle', operation: 'delete', entityId: 'bike', payload: { ownershipTransferred: true } },
          ] }),
          quarantineTransferredHistoryOperationsUnsafe: async () => { throw new Error('later sync failure'); },
          getApiFailureKind: () => 'non-retryable', setSyncError: () => {},
          syncRetryAttempt: { current: 0 }, syncRetryTimer: { current: null },
        };
        const callback = garageCallback(kind === 'delete' ? 'deleteMotorcycle' : 'sync', bindings);
        if (kind === 'delete') {
          await assert.rejects(callback('bike', 7), /later state failure/);
          assert.equal(commands[0].id, 'bike');
          assert.equal(commands[0].body.expectedRevision, 7);
          assert.deepEqual(Object.keys(commands[0].body), ['expectedRevision']);
        } else {
          const dispose = callback(); await transaction; dispose();
        }
        late.resolve(entry('obsolete').snapshot); await pending;
        assert.equal(h.render().snapshotFor('bike').snapshot, null);
        assert.equal(lifecycle.healthResourceState(account, 'unrelated').withheld, false);
      } finally { h.dispose(); }
    });
  }
});

test('actual Health screen guards navigation/history and does not dispatch on withholding', async () => {
  const text = readFileSync(new URL('../app/health/[bikeId]/index.tsx', import.meta.url), 'utf8');
  const output = ts.transpileModule(text, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
  }).outputText;
  let bikeId = 'A', cursor = 0, requests = 0, tree: any;
  const hooks: any[] = [], effects: (() => void)[] = [];
  const histories = new Map<string, ReturnType<typeof deferred<any>>>();
  const snap = (id: string) => ({ motorcycleId: id, overallScore: 80, overallStatus: 'GOOD',
    categories: [], warnings: [], missingEvidence: [], calculatedAt: '2026-01-01', calculationVersion: '9.0.0' });
  const cells: Record<string, any> = { A: { snapshot: snap('A'), stale: false }, B: { snapshot: snap('B'), stale: false } };
  const react = {
    createElement: (type: any, props: any, ...children: any[]) => ({ type, props, children }),
    useState: (initial: any) => {
      const i = cursor++; if (!(i in hooks)) hooks[i] = initial;
      return [hooks[i], (v: any) => { hooks[i] = typeof v === 'function' ? v(hooks[i]) : v; }];
    },
    useRef: (initial: any) => { const i = cursor++; return hooks[i] ??= { current: initial }; },
    useEffect: (fn: any, deps: any[]) => {
      const i = cursor++, old = hooks[i];
      if (!old || deps.some((v, j) => typeof v !== 'function' && v !== old.deps[j])) effects.push(() => {
        old?.cleanup?.(); hooks[i] = { deps, cleanup: fn() };
      });
    },
  };
  const value = {
    presentationIdentity: 'account/0', releaseResource: () => {},
    snapshotFor: (id: string) => cells[id], isLoading: false, isOffline: false, lastError: null,
    refreshSnapshot: async () => { requests++; throw new Error('offline'); },
    recalculateHealth: async () => 'error',
    loadHistory: (id: string) => { const pending = deferred<any>(); histories.set(id, pending); return pending.promise; },
  };
  const exports: any = {};
  new Function('require', 'exports', output)((name: string) => {
    if (name === 'react') return { ...react, default: react };
    if (name === 'react-native') return { StyleSheet: { create: (v: any) => v }, View: 'View', Text: 'Text', Pressable: 'Pressable', ScrollView: 'ScrollView' };
    if (name === 'expo-router') return { useLocalSearchParams: () => ({ bikeId }), router: {} };
    if (name === '@/context/HealthContext') return { useHealth: () => value };
    if (name === '@/context/GarageContext') return { useGarage: () => ({ motorcycles: [{ id: 'A' }, { id: 'B' }] }) };
    if (name === '@/hooks/useColors') return { useColors: () => ({}) };
    if (name === '@/localization') return { useLocalization: () => ({ t: (v: any) => v, formatDate: () => '', formatPercent: () => '' }) };
    if (name === '@/lib/healthPhase9') return health;
    return {};
  }, exports);
  const render = () => { cursor = 0; tree = exports.default(); effects.splice(0).forEach(fn => fn()); return JSON.stringify(tree); };
  try {
    render(); const oldA = histories.get('A')!;
    cells.A = { ...cells.A, stale: true };
    render(); await tick();
    assert.equal(requests, 0, 'later stale state does not schedule a calculation');
    bikeId = 'B'; render();
    oldA.resolve([{ ...snap('A'), overallScore: 91919 }, { ...snap('A'), overallScore: 92929 }]);
    await tick();
    assert.equal(render().includes('91919'), false);
    bikeId = 'A'; render();
    assert.equal(requests, 1, 'returning to a stale resource preserves its eligible initial load');
    assert.equal(render().includes('91919'), false);
    cells.A = { snapshot: null, stale: false }; render(); await tick();
    assert.equal(requests, 1, 'withholding does not add a request');
    // Original missing/stale entry can start once, failure cannot loop.
    bikeId = 'B'; cells.B = { snapshot: null, stale: true }; render(); await tick();
    cells.B = { ...cells.B }; render(); await tick(); render();
    assert.equal(requests, 2);
    assert.equal(render().includes('91919'), false);
  } finally { hooks.forEach(h => h?.cleanup?.()); }
});

test('actual dashboard uses the provider withholding boundary', async () => {
  const h = harness('dashboard');
  const text = readFileSync(new URL('../app/(tabs)/index.tsx', import.meta.url), 'utf8');
  const output = ts.transpileModule(`${text}\nexports.actualHome = AuthenticatedHomeScreen;`, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
  }).outputText;
  const exports: any = {};
  const react = { createElement: (type: any, props: any, ...children: any[]) => ({ type, props, children }) };
  new Function('require', 'exports', output)((name: string) => {
    if (name === 'react') return { ...react, default: react };
    if (name === 'react-native') return { StyleSheet: { create: (v: any) => v }, View: 'View', Text: 'Text', Pressable: 'Pressable' };
    if (name === '@/context/HealthContext') return { useHealth: () => h.render() };
    if (name === '@/context/GarageContext') return { useGarage: () => ({ selectedMotorcycle: { id: 'bike', mileage: 0 }, motorcycles: [{}], isLoading: false }) };
    if (name === '@/context/MaintenanceContext') return { useMaintenance: () => ({ overviewFor: () => undefined }), maintenanceStatusKey: () => '' };
    if (name === '@/hooks/useColors') return { useColors: () => ({}) };
    if (name === '@/hooks/useCapabilities') return { useCapabilityRouter: () => ({}) };
    if (name === '@/localization') return { useLocalization: () => ({ t: (v: any) => v, formatNumber: String }) };
    return {};
  }, exports);
  try {
    h.render(); await tick();
    h.fetch(async () => ({ ...entry('fresh').snapshot, overallScore: 91827 } as any));
    await h.render().refreshSnapshot('bike');
    assert.ok(JSON.stringify(exports.actualHome()).includes('91827'));
    h.fetch(async () => { throw { status: 403 }; });
    await h.render().refreshSnapshot('bike').catch(() => {});
    assert.equal(JSON.stringify(exports.actualHome()).includes('91827'), false);
  } finally { h.dispose(); }
});

test('Health cleanup lifecycle runs against actual provider callbacks', async (t) => {
  await t.test('cleanup removes A cache/memory and leaves unrelated B intact', async () => {
    const h = harness('cleanup-a');
    try {
      h.values.set(lifecycle.healthCacheKey('cleanup-a'), JSON.stringify({ bike: entry('A') }));
      h.values.set(lifecycle.healthCacheKey('cleanup-b'), 'private B');
      h.render(); await tick();
      assert.equal(h.render().snapshotFor('bike').stale, true);
      await cleanupAccountStorage(h.storage, 'cleanup-a', async () => {});
      assert.equal(h.values.has(lifecycle.healthCacheKey('cleanup-a')), false);
      assert.equal(h.values.get(lifecycle.healthCacheKey('cleanup-b')), 'private B');
      assert.deepEqual(h.render().snapshots, {});
    } finally { h.dispose(); }
  });

  for (const operation of ['refreshSnapshot', 'recalculateHealth']) {
    await t.test(`${operation}: late A response cannot restore cleared storage or appear for B`, async () => {
      const h = harness(`late-${operation}`);
      try {
        h.render(); await tick();
        const response = deferred<any>();
        h.fetch(() => response.promise);
        const pending = h.render()[operation]('bike');
        await cleanupAccountStorage(h.storage, `late-${operation}`, async () => {});
        h.switch('other-account'); await tick();
        response.resolve(entry('old-A').snapshot);
        await pending;
        assert.equal(h.values.has(lifecycle.healthCacheKey(`late-${operation}`)), false);
        assert.equal(h.values.has(lifecycle.healthCacheKey('other-account')), false);
        assert.deepEqual(h.render().snapshots, {});
      } finally { h.dispose(); }
    });
  }

  await t.test('same-account cleanup rejects pending hydration and allows a new valid fetch', async () => {
    const h = harness('hydrate-a');
    try {
      const read = deferred<string | null>();
      h.get(() => read.promise);
      h.render(); await tick();
      const cleanup = cleanupAccountStorage(h.storage, 'hydrate-a', async () => {});
      read.resolve(JSON.stringify({ bike: entry('old') }));
      await cleanup; await tick();
      assert.deepEqual(h.render().snapshots, {});
      h.get(async (key) => h.values.get(key) ?? null);
      await h.render().refreshSnapshot('bike');
      assert.equal(h.render().snapshotFor('bike').snapshot.id, 'fresh');
      assert.equal(JSON.parse(h.values.get(lifecycle.healthCacheKey('hydrate-a'))!).bike.snapshot.id, 'fresh');
    } finally { h.dispose(); }
  });

  await t.test('cleanup drains an already-started storage write before removing the key', async () => {
    const h = harness('write-a');
    try {
      h.render(); await tick();
      const writing = deferred<void>();
      const release = deferred<void>();
      h.set(async (key, value) => {
        writing.resolve();
        await release.promise;
        h.values.set(key, value);
      });
      const pending = h.render().refreshSnapshot('bike');
      await writing.promise;
      const cleanup = cleanupAccountStorage(h.storage, 'write-a', async () => {});
      release.resolve();
      await Promise.all([cleanup, pending]);
      assert.equal(h.values.has(lifecycle.healthCacheKey('write-a')), false);
      assert.deepEqual(h.render().snapshots, {});
    } finally { h.dispose(); }
  });

  for (const status of [200, 404, 409]) {
    await t.test(`cleanup during refresh storage read blocks a late ${status} cache write`, async () => {
      const h = harness(`read-${status}`);
      try {
        h.render(); await tick();
        if (status !== 200) h.fetch(async () => { throw { status }; });
        const reading = deferred<void>();
        const release = deferred<string | null>();
        h.get(() => { reading.resolve(); return release.promise; });
        const pending = h.render().refreshSnapshot('bike');
        await reading.promise;
        const cleanup = cleanupAccountStorage(h.storage, `read-${status}`, async () => {});
        release.resolve(JSON.stringify({ bike: entry('old') }));
        await Promise.all([pending, cleanup]);
        assert.equal(h.values.has(lifecycle.healthCacheKey(`read-${status}`)), false);
        assert.deepEqual(h.render().snapshots, {});
      } finally { h.dispose(); }
    });
  }

  await t.test('same-account cleanup rejects a late response; unrelated cleanup does not reject fresh work', async () => {
    const h = harness('same-account');
    try {
      h.render(); await tick();
      const old = deferred<any>();
      h.fetch(() => old.promise);
      const pending = h.render().refreshSnapshot('bike');
      await cleanupAccountStorage(h.storage, 'same-account', async () => {});
      old.resolve(entry('old').snapshot);
      await pending;
      assert.equal(h.values.has(lifecycle.healthCacheKey('same-account')), false);
      assert.deepEqual(h.render().snapshots, {});
      const current = deferred<any>();
      h.fetch(() => current.promise);
      const valid = h.render().refreshSnapshot('bike');
      await cleanupAccountStorage(h.storage, 'unrelated', async () => {});
      current.resolve(entry('current').snapshot);
      await valid;
      assert.equal(h.render().snapshotFor('bike').snapshot.id, 'current');
    } finally { h.dispose(); }
  });
});