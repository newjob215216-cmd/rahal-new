import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PassportCacheController, passportCacheKey, invalidatePassportCache,
  drainPassportCleanup, capturePassportWork, acceptsPassportWork,
  type PassportStore,
} from '../lib/passportCacheLifecycle.ts';
import { readPassportCache, passportAvailable } from '../lib/passportPhase10.ts';
import type { Passport, PassportShareMetadata } from '@workspace/api-client-react';
import * as lifecycle from '../lib/passportCacheLifecycle.ts';
import * as phase10 from '../lib/passportPhase10.ts';
import * as publicLinks from '../lib/passportShare.ts';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cleanupAccountStorage } from '../lib/accountStorage.ts';
import * as healthLifecycle from '../lib/healthCacheLifecycle.ts';
import * as syncIdentity from '../lib/syncIdentity.ts';
import { withHistoryAccountTransaction } from '../../../lib/history-sync/src/index.ts';

const preview = { identity: { publicId: 'RAHAL-MOTO-abcdefghijklmnop', model: 'Private model' }, sections: {} } as Passport;
const shares = [{ shareId: 'share', publicShareId: 'RPS-abcdefghijklmnop', status: 'ACTIVE', token: 'never-persist',
  canonicalUrl: 'https://public.example/passport/RAHAL-MOTO-abcdefghijklmnop?share=RPS-abcdefghijklmnop' }] as unknown as PassportShareMetadata[];
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
let serial = 0;
function harness(api = { preview: async () => preview, shares: async () => shares }) {
  const account = `p4-${++serial}`;
  const values = new Map<string, string>();
  let identity: string | null = account;
  const store: PassportStore = {
    getItem: async key => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
    removeItem: async key => { values.delete(key); },
  };
  const controller = new PassportCacheController(account, store, api, () => {}, () => identity);
  return { account, values, store, controller, switchIdentity: (next: string | null) => { identity = next; } };
}

test('fresh resources alone enable availability; durable bytes remain token-free and unknown on restart', async () => {
  const h = harness();
  await h.controller.refresh('bike');
  assert.equal(passportAvailable(h.controller.state('bike')), true);
  assert.equal(h.values.get(passportCacheKey(h.account))?.includes('never-persist'), false);
  const restarted = new PassportCacheController(h.account, h.store,
    { preview: async () => preview, shares: async () => shares }, () => {}, () => h.account);
  await restarted.hydrate();
  assert.equal(restarted.state('bike').availability, 'unknown');
  assert.equal(restarted.state('bike').preview, null);
  assert.deepEqual(restarted.state('bike').shares, []);
});

test('A→B→A same account and delete→restore invalidate earlier context; no old cache resurrection', async () => {
  const h = harness();
  const first = await h.controller.refresh('bike');
  invalidatePassportCache(h.account, 'bike');
  await drainPassportCleanup(h.store, h.account);
  assert.equal(h.controller.available(first), false);
  assert.equal(h.controller.state('bike').preview, null);
  invalidatePassportCache(h.account, 'bike'); // Observed return/restoration, not an authority grant.
  await drainPassportCleanup(h.store, h.account);
  assert.equal(h.controller.state('bike').preview, null);
  const next = await h.controller.refresh('bike');
  assert.equal(h.controller.available(next), true);
  assert.notEqual(next.resource, first.resource);
});

test('late 200 after transfer/delete/logout cannot commit', async () => {
  for (const kind of ['transfer', 'delete', 'logout']) {
    const response = deferred<Passport>();
    const started = deferred<void>();
    const h = harness({ preview: () => { started.resolve(); return response.promise; }, shares: async () => shares });
    const pending = h.controller.refresh('bike');
    const rejected = assert.rejects(pending, /no longer current/);
    await started.promise;
    invalidatePassportCache(h.account, kind === 'logout' ? undefined : 'bike');
    if (kind === 'logout') h.switchIdentity(null);
    response.resolve(preview);
    await rejected;
    await drainPassportCleanup(h.store, h.account);
    assert.equal(h.controller.state('bike').preview, null);
    assert.equal(h.values.get(passportCacheKey(h.account))?.includes('Private model') ?? false, false);
  }
});

test('older success and older denial do not overwrite newer eligible success', async () => {
  for (const denial of [false, true]) {
    const old = deferred<Passport>();
    const started = deferred<void>();
    let count = 0;
    const h = harness({
      preview: () => ++count === 1 ? (started.resolve(), old.promise) : Promise.resolve(preview),
      shares: async () => shares,
    });
    const first = h.controller.refresh('bike');
    const rejected = assert.rejects(first, /no longer current/);
    await started.promise;
    const newest = await h.controller.refresh('bike');
    if (denial) old.reject({ status: 404 }); else old.resolve(preview);
    await rejected;
    assert.equal(h.controller.available(newest), true);
    assert.equal(h.controller.state('bike').availability, 'available');
  }
});

test('cleanup dominates a storage write already issued; no visible stale commit', async () => {
  const h = harness();
  const started = deferred<void>();
  const finish = deferred<void>();
  const original = h.store.setItem;
  h.store.setItem = async (key, value) => {
    started.resolve(); await finish.promise; await original(key, value);
  };
  const refresh = h.controller.refresh('bike');
  const rejected = assert.rejects(refresh, /no longer current/);
  await started.promise;
  invalidatePassportCache(h.account);
  const cleanup = drainPassportCleanup(h.store, h.account);
  finish.resolve();
  await rejected;
  await cleanup;
  assert.equal(h.values.has(passportCacheKey(h.account)), false);
  assert.equal(h.controller.state('bike').preview, null);
});

test('pending storage read cannot write after invalidation', async () => {
  const h = harness();
  const started = deferred<void>();
  const read = deferred<string | null>();
  let writes = 0;
  h.store.getItem = () => { started.resolve(); return read.promise; };
  h.store.setItem = async () => { writes++; };
  const refresh = h.controller.refresh('bike');
  const rejected = assert.rejects(refresh, /no longer current/);
  await started.promise;
  invalidatePassportCache(h.account);
  read.resolve(null);
  await rejected;
  await drainPassportCleanup(h.store, h.account);
  assert.equal(writes, 0);
});

test('temporary failure retains inaccessible bytes; eligible denial removes them', async () => {
  const h = harness();
  await h.controller.refresh('bike');
  const cached = h.values.get(passportCacheKey(h.account));
  let failure: unknown = new Error('network unavailable');
  const controller = new PassportCacheController(h.account, h.store,
    { preview: async () => { throw failure; }, shares: async () => shares }, () => {}, () => h.account);
  await assert.rejects(controller.refresh('bike'));
  assert.equal(controller.state('bike').reason, 'offline');
  assert.equal(controller.state('bike').preview, null);
  assert.equal(h.values.get(passportCacheKey(h.account)), cached);
  failure = { status: 423 };
  await assert.rejects(controller.refresh('bike'));
  assert.equal(controller.state('bike').availability, 'denied');
  assert.equal(h.values.get(passportCacheKey(h.account))?.includes('Private model') ?? false, false);
});

test('cleanup failure blocks refetch until removal can succeed', async () => {
  const h = harness();
  await h.controller.refresh('bike');
  invalidatePassportCache(h.account);
  let requests = 0;
  let fail = true;
  const remove = h.store.removeItem;
  h.store.removeItem = async key => { if (fail) throw new Error('storage failure'); await remove(key); };
  const controller = new PassportCacheController(h.account, h.store,
    { preview: async () => { requests++; return preview; }, shares: async () => shares }, () => {}, () => h.account);
  await assert.rejects(controller.refresh('bike'), /storage failure/);
  assert.equal(requests, 0);
  assert.equal(controller.state('bike').availability, 'cleanup-failed');
  fail = false;
  await controller.refresh('bike');
  assert.equal(requests, 1);
  assert.equal(passportAvailable(controller.state('bike')), true);
});

test('partial refresh cannot grant access; denial wins over temporary failure', async () => {
  const h = harness({ preview: async () => preview, shares: async () => { throw new Error('offline'); } });
  await assert.rejects(h.controller.refresh('bike'));
  assert.equal(h.controller.state('bike').preview, null);
  const denied = new PassportCacheController(h.account, h.store,
    { preview: async () => { throw new Error('offline'); }, shares: async () => { throw { status: 403 }; } }, () => {}, () => h.account);
  await assert.rejects(denied.refresh('bike'));
  assert.equal(denied.state('bike').availability, 'denied');
});

test('share creation completing after logout yields no actionable result and no retry', async () => {
  const h = harness();
  const started = deferred<void>();
  const issued = deferred<{ canonicalUrl: string }>();
  let calls = 0;
  const pending = h.controller.mutate('bike', () => { calls++; started.resolve(); return issued.promise; });
  const rejected = assert.rejects(pending, /no longer current/);
  await started.promise;
  invalidatePassportCache(h.account);
  h.switchIdentity(null);
  issued.resolve({ canonicalUrl: 'https://public.example/private' });
  await rejected;
  assert.equal(calls, 1);
});

test('corrupt, legacy and account/motorcycle-mismatched hydration cannot escape validation', () => {
  assert.deepEqual(readPassportCache('{', 'A'), {});
  assert.deepEqual(readPassportCache('[]', 'A'), {});
  const entry = { preview, shares, cachedAt: '', stale: false };
  assert.deepEqual(readPassportCache(JSON.stringify({ bike: entry }), 'A'), {});
  assert.deepEqual(readPassportCache(JSON.stringify({ bike: { ...entry, accountId: 'B', motorcycleId: 'bike' } }), 'A'), {});
  assert.deepEqual(readPassportCache(JSON.stringify({ bike: { ...entry, accountId: 'A', motorcycleId: 'other' } }), 'A'), {});
});

test('local generations do not grant access, and suspend invalidates actionable context', async () => {
  const h = harness();
  const unverified = capturePassportWork(h.account, 'bike');
  assert.equal(acceptsPassportWork(unverified), true);
  assert.equal(h.controller.available(unverified), false);
  const verified = await h.controller.refresh('bike');
  h.controller.suspend('offline');
  assert.equal(h.controller.available(verified), false);
  assert.deepEqual(h.controller.state('bike').shares, []);
});

// Use already-installed React/renderer/compiler; no dependency or tooling is
// installed. Render the real TSX provider/screens with platform/transport
// adapters. These are interaction tests, not source-pattern assertions.
function renderingHarness(modal = false) {
  const require = createRequire(import.meta.url);
  const React = require('react');
  const compiler = require('typescript');
  const pnpm = fileURLToPath(new URL('../../../node_modules/.pnpm/', import.meta.url));
  const installed = readdirSync(pnpm).find(name => name.startsWith('react-test-renderer@'));
  assert.ok(installed, 'Existing renderer required; do not install new tooling');
  const renderer = require(join(pnpm, installed, 'node_modules/react-test-renderer'));
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  const h = harness();
  let account: string | null = h.account;
  const identityListeners = new Set<(id: string | null) => void>();
  const webEvents = new Map<string, () => void>();
  let qrCallback: ((png: string) => void) | undefined;
  const handoffs: string[] = [];
  const api = {
    getMotorcyclePassportPreview: async () => preview,
    listMotorcyclePassportShares: async () => shares,
    createMotorcyclePassportShare: async () => ({ ...shares[0], token: 'never-return' }),
    updateMotorcyclePassportShare: async () => {},
    revokeMotorcyclePassportShare: async () => {},
    PassportShareMetadataStatus: { ACTIVE: 'ACTIVE', REVOKED: 'REVOKED', EXPIRED: 'EXPIRED' },
    PassportShareIssuedProfile: { PASSPORT_BASIC: 'PASSPORT_BASIC', PASSPORT_FULL: 'PASSPORT_FULL', PRIVATE: 'PRIVATE' },
  };
  const native = {
    View: 'View', Text: 'Text', Pressable: 'Pressable', ScrollView: 'ScrollView', Switch: 'Switch',
    ActivityIndicator: 'ActivityIndicator',
    StyleSheet: { create: (value: unknown) => value },
    Platform: { OS: 'web' },
    useWindowDimensions: () => ({ width: 402, height: 874 }),
    Alert: { alert: () => {} }, Share: { share: async ({ url }: { url: string }) => { handoffs.push(url); } },
    AppState: { addEventListener: (_: string, callback: (state: string) => void) => {
      webEvents.set('appstate-active', () => callback('active'));
      return { remove: () => webEvents.delete('appstate-active') };
    } },
  };
  const files = {
    cacheDirectory: '/test-cache/', EncodingType: { Base64: 'base64' },
    writeAsStringAsync: async () => { handoffs.push('file-write'); },
    deleteAsync: async () => { handoffs.push('file-delete'); },
  };
  const web = {
    addEventListener: (event: string, callback: () => void) => webEvents.set(event, callback),
    removeEventListener: (event: string) => webEvents.delete(event),
    confirm: () => true,
  };
  const mocks: Record<string, unknown> = {
    react: React, 'react/jsx-runtime': require('react/jsx-runtime'), 'react-native': native,
    '@react-native-async-storage/async-storage': h.store,
    '@workspace/api-client-react': new Proxy(api, {
      get: (target, key: keyof typeof api) => typeof target[key] === 'function'
        ? (...args: unknown[]) => (target[key] as (...args: unknown[]) => unknown)(...args)
        : target[key],
    }),
    '@/context/GarageContext': { useGarage: () => ({ motorcycles: [{ id: 'bike', nickname: 'Cached private nickname' }], isLoading: false }) },
    '@/lib/syncIdentity': {
      getSyncUserId: () => account,
      subscribeSyncUserId: (callback: (id: string | null) => void) => {
        identityListeners.add(callback); return () => identityListeners.delete(callback);
      },
    },
    '@/lib/passportCacheLifecycle': lifecycle, '@/lib/passportPhase10': phase10,
    '@/lib/passportShare': { ...publicLinks, copyPassportUrl: async (url: string) => { handoffs.push(url); } },
    'expo-router': { useLocalSearchParams: () => ({ bikeId: 'bike' }), router: { back: () => {}, push: () => {} } },
    '@clerk/expo': { useAuth: () => ({ isSignedIn: true, isLoaded: true }) },
    '@/components/Screen': { Screen: 'Screen' },
    '@/localization': { useLocalization: () => ({ t: (key: string) => key, rtl: false }) },
    '@/hooks/useColors': { useColors: () => new Proxy({}, { get: () => '#111111' }) },
    '@expo/vector-icons': { Ionicons: 'Icon', Feather: 'Icon' },
    'react-native-qrcode-svg': {
      default: ({ getRef, ...props }: any) => {
        React.useEffect(() => {
          getRef?.({ toDataURL: (callback: (png: string) => void) => { qrCallback = callback; } });
        }, [getRef]);
        return React.createElement('QRCode', props);
      },
      __esModule: true,
    },
    'expo-file-system/legacy': files,
    'expo-sharing': { isAvailableAsync: async () => true, shareAsync: async () => { handoffs.push('file-share'); } },
  };
  function load(relative: string): any {
    const path = fileURLToPath(new URL(`../${relative}`, import.meta.url));
    const output = compiler.transpileModule(readFileSync(path, 'utf8'), {
      compilerOptions: { module: compiler.ModuleKind.CommonJS, jsx: compiler.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText;
    const module = { exports: {} };
    runInNewContext(output, {
      module, exports: module.exports, console, window: web,
      document: { createElement: () => ({ click: () => handoffs.push('download') }) },
      require: (name: string) => {
        assert.ok(name in mocks, `Unexpected production import ${name}`);
        return mocks[name];
      },
    }, { filename: path });
    return module.exports;
  }
  const context = load('context/PassportContext.tsx');
  mocks['@/context/PassportContext'] = context;
  const Screen = load(modal ? 'app/passport/[bikeId]/share.tsx' : 'app/passport/[bikeId]/index.tsx').default;
  let root: any;
  let observedContext: any;
  function Observe() {
    observedContext = context.usePassport();
    return React.createElement(Screen);
  }
  return {
    ...h, api, native, files, handoffs, events: webEvents,
    render: async () => { await renderer.act(async () => { root = renderer.create(React.createElement(context.PassportProvider, null, React.createElement(Observe))); }); },
    context: () => observedContext,
    act: renderer.act,
    root: () => root,
    text: () => JSON.stringify(root.toJSON()),
    click: (id: string) => root.root.findByProps({ testID: id }).props.onPress(),
    switchAccount: (next: string | null) => { account = next; for (const listener of identityListeners) listener(next); },
    completeQr: () => { assert.ok(qrCallback, 'QR preparation must have started'); qrCallback('png-base64'); },
    unmount: async () => { await renderer.act(async () => root.unmount()); },
  };
}

test('real preview rendering: stale restart/deep link has no private flash; fresh content disappears offline and on denial', async () => {
  const h = renderingHarness();
  const response = deferred<Passport>();
  h.values.set(passportCacheKey(h.account), JSON.stringify({
    bike: { accountId: h.account, motorcycleId: 'bike', preview: { ...preview, identity: { ...preview.identity, model: 'Cached secret' } },
      shares, stale: false, availability: 'available', cachedAt: '' },
  }));
  h.api.getMotorcyclePassportPreview = () => response.promise;
  await h.render();
  try {
    assert.equal(h.text().includes('Cached secret'), false);
    assert.equal(h.text().includes('Cached private nickname'), false);
    assert.equal(h.text().includes('QRCode'), false);
    await h.act(async () => response.resolve(preview));
    assert.equal(h.text().includes('Private model'), true);
    assert.equal(h.text().includes('QRCode'), true);
    await h.act(async () => h.events.get('offline')?.());
    assert.equal(h.text().includes('Private model'), false);
    assert.equal(h.text().includes('QRCode'), false);
    h.api.getMotorcyclePassportPreview = async () => { throw { status: 404 }; };
    await h.act(async () => h.events.get('online')?.());
    assert.equal(h.text().includes('Private model'), false);
    assert.equal(h.text().includes('passport-unavailable'), true);
  } finally { await h.unmount(); }
});

test('real mounted modal loses QR/URL/action state on account switch', async () => {
  const h = renderingHarness(true);
  await h.render();
  try {
    assert.equal(h.text().includes('QRCode'), true);
    await h.act(async () => h.switchAccount(null));
    assert.equal(h.text().includes('QRCode'), false);
    assert.equal(h.text().includes('RPS-abcdefghijklmnop'), false);
    assert.equal(h.root().root.findAllByProps({ testID: 'passport-copy-link' }).length, 0);
    assert.equal(h.root().root.findAllByProps({ testID: 'passport-save-qr' }).length, 0);
  } finally { await h.unmount(); }
});

test('real modal QR continuation performs no download after invalidation during PNG preparation', async () => {
  const h = renderingHarness(true);
  await h.render();
  try {
    await h.act(async () => h.click('passport-save-qr'));
    await h.act(async () => {
      invalidatePassportCache(h.account, 'bike');
      h.completeQr();
    });
    assert.deepEqual(h.handoffs, []);
    assert.equal(h.text().includes('QRCode'), false);
  } finally { await h.unmount(); }
});

test('real modal copy uses fresh authorization; a later denial prevents handoff', async () => {
  const h = renderingHarness(true);
  await h.render();
  try {
    await h.act(async () => h.click('passport-copy-link'));
    assert.equal(h.handoffs.length, 1);
    h.api.listMotorcyclePassportShares = async () => { throw { status: 403 }; };
    await h.act(async () => h.click('passport-copy-link'));
    assert.equal(h.handoffs.length, 1);
    assert.equal(h.text().includes('QRCode'), false);
  } finally { await h.unmount(); }
});

test('real modal issued-result continuation cannot restore URL/QR after logout', async () => {
  const h = renderingHarness(true);
  const issued = deferred<any>();
  const started = deferred<void>();
  h.api.createMotorcyclePassportShare = () => { started.resolve(); return issued.promise; };
  await h.render();
  try {
    await h.act(async () => h.click('passport-create-share'));
    let pending: Promise<void> | undefined;
    await h.act(async () => {
      const submit = h.root().root.findAllByType('Pressable').find((node: any) =>
        node.findAllByType('Text').some((text: any) => text.children.includes('passport.createShare')));
      assert.ok(submit);
      pending = submit.props.onPress();
      await started.promise;
    });
    await h.act(async () => h.switchAccount(null));
    await h.act(async () => {
      issued.resolve(shares[0]);
      await pending;
    });
    assert.equal(h.text().includes('RPS-abcdefghijklmnop'), false);
    assert.equal(h.text().includes('QRCode'), false);
    assert.deepEqual(h.handoffs, []);
  } finally { await h.unmount(); }
});

test('real native modal does not share an invalidated in-flight QR file and removes its temporary copy', async () => {
  const h = renderingHarness(true);
  h.native.Platform.OS = 'ios';
  const writing = deferred<void>();
  const written = deferred<void>();
  h.files.writeAsStringAsync = async () => { h.handoffs.push('file-write'); writing.resolve(); await written.promise; };
  await h.render();
  try {
    await h.act(async () => h.click('passport-save-qr'));
    await h.act(async () => { h.completeQr(); await writing.promise; });
    await h.act(async () => { invalidatePassportCache(h.account, 'bike'); written.resolve(); });
    assert.equal(h.handoffs.includes('file-share'), false);
    assert.equal(h.handoffs.includes('file-delete'), true);
    assert.equal(h.text().includes('QRCode'), false);
  } finally { await h.unmount(); }
});

function productionCallback(relative: string, name: string, bindings: Record<string, unknown>) {
  const require = createRequire(import.meta.url);
  const compiler = require('typescript');
  const path = fileURLToPath(new URL(`../${relative}`, import.meta.url));
  const source = compiler.createSourceFile(path, readFileSync(path, 'utf8'), compiler.ScriptTarget.Latest, true, compiler.ScriptKind.TSX);
  let expression: string | undefined;
  function visit(node: any) {
    if (compiler.isVariableDeclaration(node) && node.name.getText(source) === name) {
      const initializer = node.initializer;
      expression = compiler.isCallExpression(initializer) && initializer.expression.getText(source) === 'useCallback'
        ? initializer.arguments[0].getText(source) : initializer.getText(source);
    }
    if (name === 'garageSyncEffect' && compiler.isCallExpression(node) &&
        node.expression.getText(source) === 'useEffect' &&
        node.arguments[0]?.getText(source).includes('const pulled = await pullHistoryChangesUnsafe')) {
      expression = node.arguments[0].getText(source);
    }
    compiler.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(expression, `Actual production callback ${name} must exist`);
  const output = compiler.transpileModule(`module.exports = (${expression});`, {
    compilerOptions: { module: compiler.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: undefined as unknown };
  runInNewContext(output, { module, ...bindings }, { filename: path });
  return module.exports as (...args: any[]) => any;
}

test('actual transfer acceptance, delete and restore callbacks invalidate Passport without changing command bodies', async () => {
  for (const kind of ['transfer', 'delete', 'restore']) {
    const h = harness();
    const previous = await h.controller.refresh('bike');
    const commands: any[] = [];
    const common = {
      getSyncUserId: () => h.account, ...lifecycle, AsyncStorage: h.store,
      refreshHistory: () => {}, setMessage: () => {}, setBusyIds: () => {}, setTransferMessage: () => {},
      setTransferCredential: () => {}, setTransferValidation: () => {},
    };
    if (kind === 'transfer') {
      const accept = productionCallback('app/account.tsx', 'acceptIncomingTransfer', {
        ...common, transferValidation: { credentialId: 'credential' }, transferCredential: 'transfer-code',
        confirmTransfer: { isPending: false, mutateAsync: async (body: unknown) => {
          commands.push(body); return { motorcycle: { id: 'bike', manufacturer: 'maker', model: 'model' } };
        } },
        friendlyError: () => 'error',
      });
      await accept();
      assert.equal(commands[0].credentialId, 'credential');
      assert.equal(commands[0].data.credential, 'transfer-code');
      assert.equal(typeof commands[0].data.operationId, 'string');
      assert.deepEqual(Object.keys(commands[0].data).sort(), ['credential', 'operationId']);
    } else if (kind === 'delete') {
      const remove = productionCallback('context/GarageContext.tsx', 'deleteMotorcycle', {
        ...common, syncUserId: h.account, generation: { current: 0 }, motorcycles: [{ id: 'bike' }],
        selectedId: 'bike', withHistoryAccountTransaction: async (_: string, action: () => Promise<void>) => action(),
        deleteMotorcycleRequest: async (id: string, body: unknown) => { commands.push({ id, body }); },
        persistUnsafe: async () => {}, setRefreshSignal: () => {},
      });
      await remove('bike', 7);
      assert.equal(commands[0].id, 'bike');
      assert.equal(commands[0].body.expectedRevision, 7);
      assert.deepEqual(Object.keys(commands[0].body), ['expectedRevision']);
    } else {
      const restore = productionCallback('app/ride-trash.tsx', 'restoreMotorcycleRecord', {
        ...common, motorcycleGeneration: { current: 0 },
        restoreMotorcycle: async (id: string, body: unknown) => { commands.push({ id, body }); },
        localized: { motorcycleRestored: 'restored' }, loadMotorcycles: async () => {}, apiErrorCode: () => 'error',
      });
      await restore({ id: 'bike', revision: 7 });
      assert.equal(commands[0].id, 'bike');
      assert.equal(commands[0].body.expectedRevision, 7);
      assert.deepEqual(Object.keys(commands[0].body), ['expectedRevision']);
    }
    await drainPassportCleanup(h.store, h.account);
    assert.equal(h.controller.available(previous), false);
    assert.equal(h.values.get(passportCacheKey(h.account))?.includes('Private model') ?? false, false);
  }
});

test('actual Garage sync callback invalidates from transfer tombstone/return upsert before unrelated loading fails', async () => {
  const h = harness();
  const previous = await h.controller.refresh('bike');
  let transaction!: Promise<void>;
  const sync = productionCallback('context/GarageContext.tsx', 'garageSyncEffect', {
    ...lifecycle, AsyncStorage: h.store, syncUserId: h.account, isSessionReady: true, isLoading: false,
    generation: { current: 0 },
    withHistoryAccountTransaction: (_: string, action: () => Promise<void>) => { transaction = action(); return transaction; },
    pullHistoryChangesUnsafe: async () => ({ clearEpoch: 0, changes: [
      { operation: 'delete', entityType: 'motorcycle', entityId: 'bike', payload: { ownershipTransferred: true } },
      { operation: 'upsert', entityType: 'motorcycle', entityId: 'bike', payload: {} },
    ] }),
    quarantineTransferredHistoryOperationsUnsafe: async () => {},
    replayHistoryOutboxUnsafe: async () => ({}), historySyncError: () => null, setSyncError: () => {},
    pendingHistoryOperations: async () => [], listAccountSavedRideDeletionTombstones: async () => [],
    savedRideTombstoneSet: () => new Set(),
    listMotorcycles: async () => { throw new Error('unrelated loading failed'); }, getGarageAccess: async () => ({}),
    getApiFailureKind: () => 'non-retryable', syncRetryAttempt: { current: 0 }, syncRetryTimer: { current: null },
  });
  const unsubscribe = sync();
  await transaction;
  await drainPassportCleanup(h.store, h.account);
  unsubscribe();
  assert.equal(h.controller.available(previous), false);
  assert.equal(h.values.get(passportCacheKey(h.account))?.includes('Private model') ?? false, false);
});

test('preservation: all protected Health bytes match the before hashes; original lifecycle/share command arguments are unchanged', () => {
  const workspace = fileURLToPath(new URL('../../../', import.meta.url));
  const hashes = {
    'artifacts/api-server/src/lib/healthEngine.ts': '38f65673e54cd06d4bcb0fe8b2d5211910a5bb59bcb2e35b5a45015dd029524b',
    'artifacts/api-server/src/lib/healthEngine.test.ts': 'ca5aad70582caed842ec89c0fd514c792de65ac68253d4d65e25b7b82bfc78a2',
    'artifacts/api-server/src/routes/healthIntelligence.ts': '226434980b5f1702acbc7d2e066943de3d22ca118770d2be109fb7e92f5cb7de',
    'artifacts/rahal/context/HealthContext.tsx': '0d3c932d0ed64d247317ce5bffa291a68367f1919db754fbdf5b8a94c1d446ab',
    'artifacts/rahal/lib/healthPhase9.ts': '1234e5730b4e48103e607d5057df61bf229d70a1884f4d166c8da60c490530b1',
  };
  for (const [path, before] of Object.entries(hashes)) {
    assert.equal(createHash('sha256').update(readFileSync(join(workspace, path))).digest('hex'), before, path);
  }
  const compiler = createRequire(import.meta.url)('typescript');
  const fixtures = [
    ['app/account.tsx', 'confirmTransfer.mutateAsync'],
    ['app/ride-trash.tsx', 'restoreMotorcycle'],
    ['context/GarageContext.tsx', 'deleteMotorcycleRequest'],
    ['app/passport/[bikeId]/share.tsx', 'request'],
  ];
  const printer = compiler.createPrinter();
  function commandArguments(text: string, name: string) {
    const source = compiler.createSourceFile('source.tsx', text, compiler.ScriptTarget.Latest, true, compiler.ScriptKind.TSX);
    let found: string | undefined;
    function visit(node: any) {
      if (compiler.isCallExpression(node) && node.expression.getText(source) === name) {
        found = node.arguments.map((arg: any) => printer.printNode(compiler.EmitHint.Unspecified, arg, source)).join('\n');
      }
      if (name === 'request' && compiler.isVariableDeclaration(node) && node.name.getText(source) === name) {
        found = printer.printNode(compiler.EmitHint.Unspecified, node.initializer, source);
      }
      compiler.forEachChild(node, visit);
    }
    visit(source);
    assert.ok(found, name);
    return found;
  }
  for (const [relative, name] of fixtures) {
    const path = `artifacts/rahal/${relative}`;
    const original = execFileSync('git', ['show', `HEAD:${path}`], { cwd: workspace, encoding: 'utf8' });
    assert.equal(commandArguments(readFileSync(join(workspace, path), 'utf8'), name), commandArguments(original, name), path);
  }
});

test('safe unavailable rollback boundary retains inaccessible bytes and rejects earlier actionable context', async () => {
  const h = harness();
  const before = await h.controller.refresh('bike');
  const stored = h.values.get(passportCacheKey(h.account));
  h.controller.suspend('unknown');
  assert.equal(h.controller.available(before), false);
  assert.equal(h.controller.state('bike').preview, null);
  assert.deepEqual(h.controller.state('bike').shares, []);
  assert.equal(h.values.get(passportCacheKey(h.account)), stored);
  invalidatePassportCache(h.account);
  await drainPassportCleanup(h.store, h.account);
  assert.equal(h.values.has(passportCacheKey(h.account)), false);
});

function accountDeletionCallbacks(h: ReturnType<typeof harness>) {
  const calls: string[] = [];
  const errors: unknown[] = [];
  const identityRef = { current: { userId: h.account as string | null, generation: 0 } };
  const noop = () => {};
  syncIdentity.setSyncUserId(h.account);
  const switchHealthAccount = productionCallback('context/HealthContext.tsx', 'switchAccount', {
    generation: { current: 0 }, identityRef, cacheRef: { current: {} },
    setSyncUserId: noop, setSnapshots: noop, setLastError: noop, setIsOffline: noop, setLoaded: noop,
  });
  const offIdentity = syncIdentity.subscribeSyncUserId(switchHealthAccount);
  const offHealth = healthLifecycle.subscribeHealthCacheCleanup(account => {
    if (account === identityRef.current.userId) switchHealthAccount(account);
  });
  const clearLocalAccount = productionCallback('context/GarageContext.tsx', 'clearLocalAccount', {
    syncUserId: h.account, generation: { current: 0 }, addAbortControllers: { current: new Map() },
    addQueue: { current: Promise.resolve() }, mutationQueue: { current: Promise.resolve() },
    savingRideIds: { current: new Set() }, setMotorcycles: noop, setSelectedId: noop,
    setRides: noop, setSyncError: noop, setIsLoading: noop, AsyncStorage: h.store,
    cleanupAccountStorage, withHistoryAccountTransaction, quarantineHistoryOperationsUnsafe: async () => {},
  });
  const performDelete = productionCallback('app/account.tsx', 'performDelete', {
    user: { delete: async () => {
      calls.push('identity deletion'); h.switchIdentity(null); syncIdentity.setSyncUserId(null);
    } },
    deleteBusy: false, setDeleteBusy: noop, clearLocalAccount,
    deleteAccount: async () => { calls.push('server account deletion'); },
    router: { dismissAll: () => calls.push('dismiss') },
    refreshHistory: () => calls.push('refresh history'),
    Alert: { alert: () => calls.push('error alert') }, t: (key: string) => key,
    friendlyError: (error: unknown) => { errors.push(error); return 'cleanup error'; },
  });
  return { performDelete, clearLocalAccount, calls, errors, identityRef, dispose: () => {
    offIdentity(); offHealth(); syncIdentity.setSyncUserId(null);
  } };
}

test('production deletion + Health identity callbacks, real history lock: all four cleanup combinations', async (t) => {
  for (const passportFails of [false, true]) for (const healthFails of [false, true]) {
    await t.test(`Passport ${passportFails ? 'fails' : 'succeeds'} / Health ${healthFails ? 'fails' : 'succeeds'}`, async () => {
      const h = harness();
      const original = await h.controller.refresh('bike');
      const healthKey = healthLifecycle.healthCacheKey(h.account);
      h.values.set(healthKey, 'health sentinel');
      const healthError = new Error('Original Health error');
      const remove = h.store.removeItem;
      h.store.removeItem = async key => {
        if (passportFails && key === passportCacheKey(h.account)) throw new Error('Passport error');
        if (healthFails && key === healthKey) throw healthError;
        await remove(key);
      };
      const callbacks = accountDeletionCallbacks(h);
      try {
        await callbacks.performDelete();
        await lifecycle.withPassportCacheLock(h.account, async () => {});
        assert.equal(h.values.has(healthKey), healthFails);
        assert.equal(h.controller.available(original), false);
        assert.equal(h.controller.state('bike').preview, null);
        assert.equal(lifecycle.passportCleanupOutcome(h.account).status, passportFails ? 'failed' : 'complete');
        if (healthFails) {
          assert.deepEqual(callbacks.calls, ['refresh history', 'error alert']);
          assert.equal(callbacks.errors[0], healthError);
          assert.equal(callbacks.identityRef.current.userId, h.account);
          assert.equal(callbacks.identityRef.current.generation, 1);
        } else {
          assert.deepEqual(callbacks.calls, ['server account deletion', 'identity deletion', 'dismiss']);
          assert.deepEqual(callbacks.errors, []);
          assert.equal(callbacks.identityRef.current.userId, null);
          assert.equal(callbacks.identityRef.current.generation, 2);
        }
      } finally { callbacks.dispose(); }
    });
  }
});

test('pending Passport cleanup cannot hold account deletion or the real history lock; late outcome cannot change Health identity', async () => {
  const h = harness();
  const writing = deferred<void>();
  const finish = deferred<void>();
  const original = await h.controller.refresh('bike');
  const remove = h.store.removeItem;
  h.store.removeItem = async key => {
    if (key === passportCacheKey(h.account)) { writing.resolve(); await finish.promise; }
    await remove(key);
  };
  const callbacks = accountDeletionCallbacks(h);
  let completed = false;
  const deletion = callbacks.performDelete().then(() => { completed = true; });
  try {
    await writing.promise;
    await new Promise<void>(resolve => setImmediate(resolve));
    assert.equal(completed, true);
    let acquired = false;
    await withHistoryAccountTransaction(h.account, async () => { acquired = true; });
    assert.equal(acquired, true);
    assert.equal(lifecycle.passportCleanupOutcome(h.account).status, 'pending');
    assert.equal(h.controller.available(original), false);
    assert.equal(callbacks.identityRef.current.userId, null);
    syncIdentity.setSyncUserId('different-account');
    const generation = callbacks.identityRef.current.generation;
    finish.resolve();
    await lifecycle.withPassportCacheLock(h.account, async () => {});
    assert.equal(callbacks.identityRef.current.userId, 'different-account');
    assert.equal(callbacks.identityRef.current.generation, generation);
    assert.equal(lifecycle.passportCleanupOutcome(h.account).status, 'complete');
  } finally { finish.resolve(); await deletion; callbacks.dispose(); }
});

test('original Health failure is delivered while Passport remains pending, without waiting for it', async () => {
  const h = harness();
  const start = deferred<void>();
  const finish = deferred<void>();
  const healthError = new Error('Health failed first');
  const remove = h.store.removeItem;
  h.store.removeItem = async key => {
    if (key === passportCacheKey(h.account)) { start.resolve(); await finish.promise; throw new Error('Later Passport failure'); }
    if (key === healthLifecycle.healthCacheKey(h.account)) throw healthError;
    await remove(key);
  };
  const callbacks = accountDeletionCallbacks(h);
  let completed = false;
  const deletion = callbacks.performDelete().then(() => { completed = true; });
  try {
    await start.promise;
    await new Promise<void>(resolve => setImmediate(resolve));
    assert.equal(completed, true);
    assert.equal(callbacks.errors[0], healthError);
    assert.deepEqual(callbacks.calls, ['refresh history', 'error alert']);
    assert.equal(lifecycle.passportCleanupOutcome(h.account).status, 'pending');
    finish.resolve();
    await lifecycle.withPassportCacheLock(h.account, async () => {});
    assert.equal(lifecycle.passportCleanupOutcome(h.account).status, 'failed');
    assert.equal(callbacks.errors[0], healthError);
  } finally { finish.resolve(); await deletion; callbacks.dispose(); }
});

test('Passport failure is observable without a provider; retry cleans bytes but does not grant availability', async () => {
  const h = harness();
  const old = await h.controller.refresh('bike');
  invalidatePassportCache(h.account);
  let fail = true;
  const remove = h.store.removeItem;
  const failure = new Error('Private storage detail must not be reported');
  h.store.removeItem = async key => { if (fail) throw failure; await remove(key); };
  lifecycle.schedulePassportCleanup(h.store, h.account);
  await lifecycle.withPassportCacheLock(h.account, async () => {});
  assert.deepEqual(lifecycle.passportCleanupOutcome(h.account), {
    status: 'failed', reason: 'cleanup-failed', notificationFailed: false,
  });
  const restarted = new PassportCacheController(h.account, h.store,
    { preview: async () => preview, shares: async () => shares }, () => {}, () => h.account);
  assert.equal(restarted.state('bike').availability, 'cleanup-failed');
  await assert.rejects(drainPassportCleanup(h.store, h.account), error => error === failure);
  fail = false;
  await drainPassportCleanup(h.store, h.account);
  assert.equal(lifecycle.passportCleanupOutcome(h.account).status, 'complete');
  assert.equal(h.values.has(passportCacheKey(h.account)), false);
  assert.equal(h.controller.available(old), false);
  assert.equal(restarted.state('bike').preview, null);
  const fresh = await restarted.refresh('bike');
  assert.equal(restarted.available(fresh), true);
});

test('queued failure then success reports in order; old rejection observer cannot overwrite the newer outcome', async () => {
  const h = harness();
  invalidatePassportCache(h.account);
  let attempts = 0;
  const remove = h.store.removeItem;
  h.store.removeItem = async key => { if (++attempts === 1) throw new Error('First attempt'); await remove(key); };
  const statuses: string[] = [];
  const off = lifecycle.subscribePassportInvalidation(account => {
    if (account === h.account) statuses.push(lifecycle.passportCleanupOutcome(account).status);
  });
  try {
    lifecycle.schedulePassportCleanup(h.store, h.account);
    await drainPassportCleanup(h.store, h.account);
    assert.deepEqual(statuses, ['pending', 'failed', 'pending', 'complete']);
    assert.equal(lifecycle.passportCleanupOutcome(h.account).status, 'complete');
  } finally { off(); }
});

test('queued success followed by a newer invalidation/failure cannot report overall completion', async () => {
  const h = harness();
  invalidatePassportCache(h.account);
  const failure = new Error('Newer cleanup failed');
  let attempts = 0;
  let invalidatedAgain = false;
  const remove = h.store.removeItem;
  h.store.removeItem = async key => { if (++attempts === 2) throw failure; await remove(key); };
  const off = lifecycle.subscribePassportInvalidation(account => {
    if (account === h.account && lifecycle.passportCleanupOutcome(account).status === 'complete' && !invalidatedAgain) {
      invalidatedAgain = true;
      invalidatePassportCache(account);
    }
  });
  try {
    lifecycle.schedulePassportCleanup(h.store, h.account);
    await assert.rejects(drainPassportCleanup(h.store, h.account), error => error === failure);
    assert.equal(lifecycle.passportCleanupOutcome(h.account).status, 'failed');
    assert.equal(h.controller.state('bike').preview, null);
  } finally { off(); }
});

test('rendered provider exposes cleanup failure, recovers on retry, and does not apply departed-account errors', async () => {
  const h = renderingHarness();
  await h.render();
  const remove = h.store.removeItem;
  let fail = true;
  h.store.removeItem = async key => {
    if (fail && key === passportCacheKey(h.account)) throw new Error('Passport storage failure');
    await remove(key);
  };
  try {
    await h.act(async () => {
      await cleanupAccountStorage({
        getItem: h.store.getItem, removeItem: async key => { await h.store.removeItem(key); },
      }, h.account, async () => {});
      await lifecycle.withPassportCacheLock(h.account, async () => {});
    });
    assert.equal(h.context().lastError, 'cleanup-failed');
    assert.equal(h.context().cleanupOutcome.status, 'failed');
    assert.equal(h.text().includes('Private model'), false);
    assert.equal(h.text().includes('QRCode'), false);
    fail = false;
    await h.act(async () => { await drainPassportCleanup(h.store, h.account); });
    assert.equal(h.context().lastError, null);
    assert.equal(h.context().cleanupOutcome.status, 'complete');
    assert.equal(h.text().includes('Private model'), false);
    await h.act(async () => { await h.context().refresh('bike'); });
    assert.equal(h.text().includes('Private model'), true);
    fail = true;
    h.api.getMotorcyclePassportPreview = async () => ({ ...preview, identity: { ...preview.identity, model: 'Different account model' } });
    await h.act(async () => h.switchAccount('different-rendered-account'));
    await h.act(async () => { await lifecycle.withPassportCacheLock(h.account, async () => {}); });
    assert.equal(lifecycle.passportCleanupOutcome(h.account).status, 'failed');
    assert.equal(h.context().lastError, null);
    assert.notEqual(h.context().cleanupOutcome.status, 'failed');
    assert.equal(h.text().includes('Private model'), false);
    assert.equal(h.text().includes('Different account model'), true);
    h.api.getMotorcyclePassportPreview = async () => preview;
    await h.act(async () => h.switchAccount(h.account));
    assert.equal(h.context().lastError, 'cleanup-failed');
    assert.equal(h.context().cleanupOutcome.status, 'failed');
    assert.equal(h.text().includes('Private model'), false);
    assert.equal(h.text().includes('Different account model'), false);
    fail = false;
    await h.act(async () => { await drainPassportCleanup(h.store, h.account); });
    assert.equal(h.context().lastError, null);
    assert.equal(h.text().includes('Private model'), false);
    await h.act(async () => { await h.context().refresh('bike'); });
    assert.equal(h.text().includes('Private model'), true);
  } finally { await h.unmount(); }
});