// Asset codes look like KH-DT-001 or CV-AP-0014.
const PLAIN_CODE = /^[A-Za-z0-9]+(-[A-Za-z0-9]+)+$/;

/**
 * Pull the asset code out of a scanned QR. Asset QRs encode
 * `<any origin>/asset/<code>`; a bare code is accepted too.
 * Returns null for anything that isn't an asset QR.
 */
export function parseAssetCode(data: string): string | null {
  const text = data.trim();
  if (!text) return null;

  if (/^https?:\/\//i.test(text)) {
    let url: URL;
    try {
      url = new URL(text);
    } catch {
      return null;
    }
    const segments = url.pathname.split('/').filter(Boolean);
    const i = segments.indexOf('asset');
    const raw = i >= 0 ? segments[i + 1] : undefined;
    if (!raw) return null;
    try {
      return decodeURIComponent(raw).trim() || null;
    } catch {
      return null;
    }
  }

  return PLAIN_CODE.test(text) ? text : null;
}
