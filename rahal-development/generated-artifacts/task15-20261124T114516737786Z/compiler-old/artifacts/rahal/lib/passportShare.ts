/**
 * Public share identifiers are deliberately separate from the motorcycle id
 * and the one-time Passport credential.  The API may call this field
 * publicShareId, canonicalUrl, or publicUrl while older generated clients are
 * being rolled forward; only the public URL/id are accepted here.
 */
export type PassportPublicShare = {
  publicShareId?: string;
  canonicalUrl?: string;
  publicUrl?: string;
  shareId?: string;
  token?: string;
  permanentPublicId?: string;
};

const PUBLIC_ID = /^[A-Za-z0-9_-]{12,128}$/;

export function passportPublicUrl(share: PassportPublicShare): string | null {
  const explicit = share.canonicalUrl ?? share.publicUrl;
  if (typeof explicit === 'string') {
    try {
      const url = new URL(explicit);
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.hash ||
          (url.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(url.hostname))) return null;
      const short = /^\/(?:api\/)?passport\/s\/(RPS-[A-Za-z0-9_-]{16,32})$/.exec(url.pathname);
      if (short && !url.search && (!share.publicShareId || short[1] === share.publicShareId)) return url.href;
      const identity = /^\/passport\/([A-Za-z0-9_-]{8,128})$/.exec(url.pathname);
      const id = url.searchParams.get('share');
      if (identity && id && /^RPS-[A-Za-z0-9_-]{16,32}$/.test(id) &&
          url.searchParams.size === 1 && (!share.publicShareId || share.publicShareId === id) &&
          (!share.permanentPublicId || share.permanentPublicId === identity[1])) return url.href;
    } catch { /* Invalid or unsafe server URL. */ }
    return null;
  }
  const id = share.publicShareId;
  if (typeof id !== 'string' || !PUBLIC_ID.test(id) || id.startsWith('RAHAL-PASSPORT-')) return null;
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (!domain) return null;
  return `https://${domain}/api/passport/s/${encodeURIComponent(id)}`;
}

export async function copyPassportUrl(url: string): Promise<void> {
  const Clipboard = await import('expo-clipboard');
  await Clipboard.setStringAsync(url);
}