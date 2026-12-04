import type { ActiveRideStatus } from './activeRide.ts';

export type RideLifecycleStatus =
  | 'idle'
  | 'active'
  | 'background'
  | 'interrupted'
  | 'recovering'
  | 'completed'
  | 'failed';

export function rideLifecycleStatus(input: {
  journalStatus?: ActiveRideStatus | null;
  hydrating?: boolean;
  appActive?: boolean;
  backgroundTaskStarted?: boolean;
  foregroundWatcherStarted?: boolean;
  failed?: boolean;
}): RideLifecycleStatus {
  // Hydration and explicit failures describe app readiness, not journal
  // state. Keep them ahead of "interrupted" (which means restoration was
  // attempted but neither native tracker is running).
  if (input.failed) return 'failed';
  if (input.hydrating) return 'recovering';
  if (input.journalStatus === 'stopped') return 'completed';
  if (input.journalStatus === 'paused') return 'interrupted';
  if (input.journalStatus === 'riding') {
    if (!input.backgroundTaskStarted && !input.foregroundWatcherStarted) return 'interrupted';
    return !input.appActive && input.backgroundTaskStarted ? 'background' : 'active';
  }
  return 'idle';
}