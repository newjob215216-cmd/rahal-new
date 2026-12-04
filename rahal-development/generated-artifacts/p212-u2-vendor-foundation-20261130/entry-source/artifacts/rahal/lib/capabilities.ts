export const accountCapabilities = [
  'canCreatePersistentMotorcycle', 'canSaveMotorcycle', 'canUploadPhoto',
  'canTrackRide', 'canSaveRide', 'canUseAI', 'canPersistHistory',
  'canUsePassport', 'canTransferOwnership', 'canUseWorkshopServices',
  'canUseMarketplace', 'canUsePayments', 'canSyncAccount',
] as const;
export type AccountCapability = typeof accountCapabilities[number];
export function capabilityForRoute(path: string): AccountCapability | null {
  const root = path.split('/').filter(Boolean)[0];
  const routes: Record<string, AccountCapability> = {
    account: 'canSyncAccount', health: 'canPersistHistory', maintenance: 'canPersistHistory',
    history: 'canPersistHistory', passport: 'canUsePassport', sale: 'canUseMarketplace',
    'ride-history': 'canSaveRide', monetization: 'canUsePayments', 'recently-deleted': 'canSaveMotorcycle',
  };
  return routes[root] ?? null;
}
export function capabilitiesFor(authenticated: boolean) {
  return Object.fromEntries(accountCapabilities.map(key => [key, authenticated])) as Record<AccountCapability, boolean>;
}
/** Public exploration and temporary motorcycle profiles are the only guest routes. */
export function guestRouteAllowed(segments: readonly string[]) {
  const [root, page] = segments;
  return root === 'auth' || root === 'guest' || root === 'add-bike' || root === 'language'
    || (root === '(tabs)' && (!page || ['index', 'garage', 'map', 'ride', 'ai'].includes(page)))
    || (root === 'bike' && (segments.length === 2 || (segments.length === 3 && segments[2] === 'edit')));
}