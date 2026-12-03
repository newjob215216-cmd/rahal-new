import assert from 'node:assert/strict';
import test from 'node:test';
import { ForegroundLocationController, type ForegroundLocationWatcher } from './foregroundLocationController.ts';

function makeAdapter() {
  const created: Array<{ priority: string; emit: (sample: any) => void; removed: boolean }> = [];
  return {
    created,
    adapter: {
      createWatcher: ({ priority, onSample }: any): ForegroundLocationWatcher => {
        const record = { priority, emit: onSample, removed: false };
        created.push(record);
        return () => { record.removed = true; };
      },
    },
  };
}
const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

test('shares one watcher and cleans it up after the final consumer', async () => {
  const { adapter, created } = makeAdapter();
  const controller = new ForegroundLocationController(adapter);
  const releaseMap = controller.acquire('map');
  const releaseNavigation = controller.acquire('navigation');
  await settle();
  assert.equal(created.length, 1);
  assert.equal(created[0].priority, 'high');
  created[0].emit({ latitude: 24, longitude: 46, accuracy: 4, timestamp: 1000, speed: 10 });
  assert.equal(controller.getSnapshot().sample?.latitude, 24);
  releaseNavigation();
  await settle();
  assert.equal(controller.getSnapshot().watching, true);
  releaseMap();
  assert.equal(created[0].removed, true);
  assert.equal(controller.getSnapshot().watching, false);
});

test('upgrades and downgrades without overlapping watcher ownership', async () => {
  const { adapter, created } = makeAdapter();
  const controller = new ForegroundLocationController(adapter);
  const release = controller.acquire('map');
  await settle();
  assert.equal(created[0].priority, 'balanced');
  const releaseRide = controller.acquire('ride');
  await settle();
  assert.equal(created.length, 2);
  assert.equal(created[0].removed, true);
  assert.equal(created[1].priority, 'high');
  releaseRide();
  await settle();
  assert.equal(created.length, 3);
  assert.equal(created[1].removed, true);
  assert.equal(created[2].priority, 'balanced');
  release();
});

test('captures startup priority and reconciles demand changed while creation is pending', async () => {
  let resolve!: (watcher: ForegroundLocationWatcher) => void;
  const created: string[] = [];
  const pending = new Promise<ForegroundLocationWatcher>((done) => { resolve = done; });
  const controller = new ForegroundLocationController({
    createWatcher: ({ priority }) => {
      created.push(priority);
      return created.length === 1 ? pending : () => undefined;
    },
  });
  const releaseMap = controller.acquire('map');
  await settle();
  const releaseRide = controller.acquire('ride');
  resolve(() => undefined);
  await settle();
  await settle();
  assert.deepEqual(created, ['balanced', 'high']);
  assert.equal(controller.getSnapshot().priority, 'high');
  releaseRide();
  releaseMap();
});

test('records creation failure without unhandled rejection and retries safely', async () => {
  let attempts = 0;
  const controller = new ForegroundLocationController({
    createWatcher: () => {
      attempts += 1;
      if (attempts === 1) return Promise.reject(new Error('provider-unavailable'));
      return () => undefined;
    },
  });
  const release = controller.acquire('map');
  await settle();
  assert.equal(controller.getSnapshot().watching, false);
  assert.equal((controller.getSnapshot().error as Error).message, 'provider-unavailable');
  await controller.retry();
  await settle();
  assert.equal(attempts, 2);
  assert.equal(controller.getSnapshot().watching, true);
  assert.equal(controller.getSnapshot().attempts, 1);
  release();
});

test('coalesces concurrent retries held by the same consumer lease', async () => {
  let attempts = 0;
  let resolve!: (watcher: ForegroundLocationWatcher) => void;
  const controller = new ForegroundLocationController({
    createWatcher: () => {
      attempts += 1;
      if (attempts === 1) return Promise.reject(new Error('temporary'));
      return new Promise<ForegroundLocationWatcher>((done) => { resolve = done; });
    },
  });
  const release = controller.acquire('ride');
  await settle();
  const first = controller.retry();
  const second = controller.retry();
  await settle();
  assert.equal(attempts, 2);
  resolve(() => undefined);
  await Promise.all([first, second]);
  assert.equal(controller.getSnapshot().watching, true);
  release();
});

test('handles asynchronous watcher errors and replaces the failed watcher', async () => {
  const records: Array<{ error?: (reason: unknown) => void; removed: boolean }> = [];
  const controller = new ForegroundLocationController({
    createWatcher: ({ onError }) => {
      const record = { error: onError, removed: false };
      records.push(record);
      return () => { record.removed = true; };
    },
  });
  const release = controller.acquire('map');
  await settle();
  records[0].error?.(new Error('native-timeout'));
  assert.equal(records[0].removed, true);
  assert.equal(controller.getSnapshot().watching, false);
  assert.equal((controller.getSnapshot().error as Error).message, 'native-timeout');
  assert.equal(controller.getSnapshot().attempts, 1);
  await controller.retry();
  await settle();
  assert.equal(records.length, 2);
  assert.equal(controller.getSnapshot().watching, true);
  assert.equal(controller.getSnapshot().attempts, 1);
  release();
});

test('preserves retry budget across replacement failures and resets on valid sample', async () => {
  const records: Array<{ error?: (reason: unknown) => void; emit: (sample: any) => void }> = [];
  const controller = new ForegroundLocationController({
    createWatcher: ({ onError, onSample }) => {
      records.push({ error: onError, emit: onSample });
      return () => undefined;
    },
  });
  const release = controller.acquire('map');
  await settle();
  records[0].error?.(new Error('first-timeout'));
  await controller.retry();
  await settle();
  records[1].error?.(new Error('second-timeout'));
  assert.equal(records.length, 2);
  assert.equal(controller.getSnapshot().attempts, 2);
  // The consumer-level bounded retry policy stops at this attempt budget.
  assert.equal(controller.getSnapshot().watching, false);
  // A deliberate/manual retry can recover after the bounded automatic budget.
  await controller.retry();
  await settle();
  records[2].emit({ latitude: 24, longitude: 46, accuracy: 5, timestamp: 1000, speed: 0 });
  assert.equal(controller.getSnapshot().attempts, 0);
  assert.equal(controller.getSnapshot().error, null);
  release();
});