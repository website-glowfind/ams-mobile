import type { PublicAsset } from '../types';

export type FetchResult =
  | { kind: 'ok'; asset: PublicAsset }
  | { kind: 'not-it'; asset: PublicAsset }
  | { kind: 'not-found' }
  | { kind: 'config' }
  | { kind: 'error' };

// A sleeping Render instance can take close to a minute to wake up.
export const REQUEST_TIMEOUT_MS = 90_000;

export async function fetchAssetByCode(
  code: string,
  baseUrl: string = process.env.EXPO_PUBLIC_API_URL ?? '',
): Promise<FetchResult> {
  if (!baseUrl.trim()) return { kind: 'config' };
  const url = `${baseUrl.replace(/\/+$/, '')}/api/v1/assets/code/${encodeURIComponent(code)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (res.status === 404) return { kind: 'not-found' };
    if (!res.ok) return { kind: 'error' };
    const asset = (await res.json()) as PublicAsset;
    return asset.assetType === 'IT' ? { kind: 'ok', asset } : { kind: 'not-it', asset };
  } catch {
    return { kind: 'error' };
  } finally {
    clearTimeout(timer);
  }
}
