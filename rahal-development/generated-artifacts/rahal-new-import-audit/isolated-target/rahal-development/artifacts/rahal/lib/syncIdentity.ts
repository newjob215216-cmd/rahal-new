let currentUserId: string | null = null;
const listeners = new Set<(id: string | null) => void>();
export function setSyncUserId(id: string | null) {
  if (currentUserId === id) return;
  currentUserId = id;
  listeners.forEach((listener) => listener(id));
}
export function getSyncUserId() { return currentUserId; }
export function subscribeSyncUserId(listener: (id: string | null) => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }