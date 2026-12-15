import { fetchAssetByCode, REQUEST_TIMEOUT_MS } from './api';

const BASE = 'https://api.test';

function mockFetch(status: number, body: unknown = {}) {
  const fn = jest.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
  globalThis.fetch = fn as unknown as typeof fetch;
  return fn;
}

describe('fetchAssetByCode', () => {
  it('returns ok for an IT asset and calls the code endpoint', async () => {
    const asset = { deviceCode: 'KH-LAP-001', assetType: 'IT', name: 'Laptop' };
    const fn = mockFetch(200, asset);
    await expect(fetchAssetByCode('KH-LAP-001', BASE)).resolves.toEqual({ kind: 'ok', asset });
    expect(fn.mock.calls[0][0]).toBe('https://api.test/api/v1/assets/code/KH-LAP-001');
  });

  it('returns not-it for another register', async () => {
    mockFetch(200, { deviceCode: 'CV-VH-001', assetType: 'Vehicle' });
    await expect(fetchAssetByCode('CV-VH-001', BASE)).resolves.toMatchObject({ kind: 'not-it' });
  });

  it('returns not-found on 404', async () => {
    mockFetch(404, { error: 'Asset not found' });
    await expect(fetchAssetByCode('NOPE-000', BASE)).resolves.toEqual({ kind: 'not-found' });
  });

  it('returns error on 500', async () => {
    mockFetch(500);
    await expect(fetchAssetByCode('KH-LAP-001', BASE)).resolves.toEqual({ kind: 'error' });
  });

  it('returns error when the network fails', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('Network request failed')) as unknown as typeof fetch;
    await expect(fetchAssetByCode('KH-LAP-001', BASE)).resolves.toEqual({ kind: 'error' });
  });

  it('encodes the code in the URL', async () => {
    const fn = mockFetch(404);
    await fetchAssetByCode('KH LAP/1', BASE);
    expect(fn.mock.calls[0][0]).toBe('https://api.test/api/v1/assets/code/KH%20LAP%2F1');
  });

  it('ignores a trailing slash on the base URL', async () => {
    const fn = mockFetch(404);
    await fetchAssetByCode('KH-LAP-001', 'https://api.test/');
    expect(fn.mock.calls[0][0]).toBe('https://api.test/api/v1/assets/code/KH-LAP-001');
  });

  it('reports a missing API URL instead of a network error', async () => {
    const fn = mockFetch(200, {});
    await expect(fetchAssetByCode('KH-LAP-001', '')).resolves.toEqual({ kind: 'config' });
    expect(fn).not.toHaveBeenCalled();
  });

  it('waits up to 90 seconds for a sleeping server', () => {
    expect(REQUEST_TIMEOUT_MS).toBe(90000);
  });
});
