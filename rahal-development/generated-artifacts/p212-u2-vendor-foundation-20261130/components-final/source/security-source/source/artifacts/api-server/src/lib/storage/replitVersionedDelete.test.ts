import { beforeEach, afterEach, expect, it, vi } from 'vitest';
const calls = vi.hoisted(() => ({ file: vi.fn(), bucket: vi.fn(), delete: vi.fn() }));
vi.mock('@google-cloud/storage', () => ({
  Storage: class {
    bucket = calls.bucket;
  },
}));
import { ReplitObjectStorageAdapter } from './replitAdapter';
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('PRIVATE_OBJECT_DIR', '/fixture-bucket/private');
  vi.stubEnv('REPLIT_OBJECT_STORAGE_SIDECAR_URL', 'http://127.0.0.1:1106');
  calls.bucket.mockReturnValue({ file: calls.file });
  calls.file.mockReturnValue({ delete: calls.delete });
  calls.delete.mockResolvedValue(undefined);
});
afterEach(() => vi.unstubAllEnvs());
it('actual GCS adapter sends the caller-observed generation precondition with no unconditional fallback', async () => {
  const adapter = new ReplitObjectStorageAdapter();
  await adapter.deleteVersioned('/objects/uploads/fixture-object', '17');
  expect(calls.bucket).toHaveBeenCalledExactlyOnceWith('fixture-bucket');
  expect(calls.file).toHaveBeenCalledExactlyOnceWith('private/uploads/fixture-object');
  expect(calls.delete).toHaveBeenCalledExactlyOnceWith({ ifGenerationMatch: '17', ignoreNotFound: true });
  calls.delete.mockRejectedValueOnce(Error('provider detail must not escape'));
  await expect(adapter.deleteVersioned('/objects/uploads/fixture-object', '17'))
    .rejects.toThrow('Conditional object deletion unconfirmed');
  expect(calls.delete).toHaveBeenCalledTimes(2);
});
it('invalid paths or generation identities are refused before SDK effects', async () => {
  const adapter = new ReplitObjectStorageAdapter();
  for (const version of ['', '0', '01', '-1', '17.2', 'provider-secret']) {
    await expect(adapter.deleteVersioned('/objects/uploads/fixture-object', version)).rejects.toThrow();
  }
  await expect(adapter.deleteVersioned('/outside/fixture-object', '1')).rejects.toThrow('Invalid object path');
  expect(calls.delete).not.toHaveBeenCalled();
});
