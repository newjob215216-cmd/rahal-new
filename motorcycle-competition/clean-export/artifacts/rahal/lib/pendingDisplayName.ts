export const PENDING_DISPLAY_NAME_KEY = "@rahal/pending-display-name/v1";

export type PendingDisplayName = { email: string; fullName: string; nonce: string; createdAt: number };

export function splitDisplayName(value: string) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  return { firstName: parts[0] || "", lastName: parts.slice(1).join(" ") };
}

export function parsePendingDisplayName(raw: string | null): PendingDisplayName | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<PendingDisplayName>;
    if (typeof value.email !== "string" || typeof value.fullName !== "string" || !value.fullName.trim() ||
      typeof value.nonce !== "string" || typeof value.createdAt !== "number" ||
      !Number.isFinite(value.createdAt) || Date.now() - value.createdAt > 15 * 60 * 1000 ||
      value.createdAt - Date.now() > 60 * 1000) return null;
    return { email: value.email, fullName: value.fullName.trim(), nonce: value.nonce, createdAt: value.createdAt };
  } catch {
    return null;
  }
}