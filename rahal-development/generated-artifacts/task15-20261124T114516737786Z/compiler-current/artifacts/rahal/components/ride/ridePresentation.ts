import { activeRideDurationSeconds, type ActiveRide, type PendingSavedRide } from '../../lib/activeRide.ts';
import { filterGpsPoint } from '../../lib/gps.ts';

export type RideViewState = 'idle' | 'riding' | 'paused' | 'stopped';

export const formatRideClock = (seconds: number) => {
  const value = Math.max(0, Math.floor(seconds));
  return `${Math.floor(value / 3600).toString().padStart(2, '0')}:${Math.floor(value % 3600 / 60).toString().padStart(2, '0')}:${(value % 60).toString().padStart(2, '0')}`;
};

export function rideControls(state: RideViewState, discardState = 'none') {
  if (state === 'riding') return ['pause', 'stop'] as const;
  if (state === 'paused') return ['resume', 'stop'] as const;
  if (state === 'stopped') return discardState === 'undo-window'
    ? ['undo', 'save'] as const : ['discard', 'save'] as const;
  return ['start'] as const;
}

export function rideElapsed(ride: ActiveRide | null, now: number) {
  return ride ? ride.finalizedRide?.durationSeconds ?? activeRideDurationSeconds(ride, now) : 0;
}

export function rideSpeed(ride: ActiveRide | null, freshSample: number | null, resumedAt: number | null = null): number | null {
  if (!ride || ride.status === 'stopped') return null;
  if (ride.status === 'paused') return 0;
  if (freshSample !== null && Number.isFinite(freshSample)) return freshSample;
  // The last two persisted accepted samples reconstruct speed after process death.
  // A resumed ride must wait for a new sample (not replay pre-pause movement).
  const points = ride.route;
  const actionTime = ride.lastAction?.command === 'RESUME'
    ? Number(/^ride-op-(\d+)-/.exec(ride.lastAction.operationId)?.[1]) || null : null;
  const cutoff = resumedAt ?? actionTime;
  if (cutoff !== null && (!points.length || points[points.length - 1].timestamp <= cutoff)) return null;
  if (points.length < 2) return null;
  const result = filterGpsPoint(points[points.length - 2], points[points.length - 1]);
  return result.accepted ? result.speedKmh : null;
}

export function recentSavedRides(records: PendingSavedRide[]) {
  return records.filter((record) => record.localState === 'saved')
    .sort((a, b) => b.savedAt - a.savedAt).slice(0, 3);
}