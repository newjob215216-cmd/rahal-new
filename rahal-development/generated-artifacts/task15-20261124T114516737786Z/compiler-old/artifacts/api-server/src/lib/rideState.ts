import { instant } from "./canonicalHealthInputManifest";

export const RIDE_STATES = ["IDLE", "ACTIVE", "PAUSED", "STOPPING", "SAVED", "DISCARDED"] as const;
export type RideState = typeof RIDE_STATES[number];
export const RIDE_TRASH_REPLAY_GRACE_MS = 7 * 24 * 60 * 60 * 1000;
export const RIDE_TRANSITIONS: Record<RideState, readonly RideState[]> = {
  IDLE: ["ACTIVE"],
  ACTIVE: ["PAUSED", "STOPPING"],
  PAUSED: ["ACTIVE", "STOPPING"],
  STOPPING: ["SAVED", "DISCARDED"],
  SAVED: [],
  // Restoration is available only through the owner-scoped RESTORE command
  // on /ride/state
  // endpoint, which also requires the unexpired Ride Trash projection.
  DISCARDED: ["STOPPING"],
};
export function assertRideTransition(from: RideState, to: RideState) {
  if (!RIDE_STATES.includes(from) || !RIDE_STATES.includes(to) || !RIDE_TRANSITIONS[from].includes(to)) {
    throw Object.assign(new Error(`Invalid ride transition ${from} -> ${to}`), {
      code: "INVALID_RIDE_TRANSITION",
    });
  }
}
export function validateRecordedAt(value: unknown, now = Date.now(), maxAgeMs = 30 * 24 * 60 * 60_000) {
  const time = value instanceof Date ? value.getTime() : new Date(String(value)).getTime();
  if (!Number.isFinite(time) || time > now + 5 * 60_000 || time < now - maxAgeMs) {
    throw new Error("recordedAt is outside the permitted offline replay window");
  }
  return new Date(time);
}

/** START is an event instant, not a Date round-trip. Keep PostgreSQL's supported
 * microseconds and the existing inclusive replay window, with no epoch tolerance. */
export function validateRideStartedAt(value: unknown, now = Date.now()) {
  const validated = validateRecordedAt(value, now);
  // Keep legacy Date-parseable millisecond spellings; only explicit submillisecond
  // instants need the canonical parser instead of the already validated Date.
  const start = instant(typeof value === "string" && /\.\d{4,}(?:Z|[+-]\d\d(?::?\d\d)?)$/.test(value) ? value : validated);
  if (start > instant(new Date(now + 5 * 60_000)) || start < instant(new Date(now - 30 * 24 * 60 * 60_000))) {
    throw new Error("recordedAt is outside the permitted offline replay window");
  }
  return start.replace(/000Z$/, "Z");
}

/** Server receipt time bounds offline RESTORE replay; recordedAt is a client
 * timestamp and cannot prove when the rider actually initiated the action. */
export function isRideTrashRestoreEligible(recordedAt: Date, deletedAt: Date, purgeAt: Date, receivedAt: Date) {
  const recorded = recordedAt.getTime();
  const deleted = deletedAt.getTime();
  const purge = purgeAt.getTime();
  return recorded >= deleted &&
    recorded < purge &&
    receivedAt.getTime() <= purge + RIDE_TRASH_REPLAY_GRACE_MS;
}