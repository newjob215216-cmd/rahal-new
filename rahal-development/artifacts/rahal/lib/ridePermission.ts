export type BackgroundPermissionState = 'granted' | 'denied' | 'unavailable';
export type RideNoticeKey =
  | 'ride.backgroundDenied'
  | 'ride.backgroundUnavailable'
  | 'ride.notificationDenied';

/**
 * Notification visibility is advisory for Ride tracking. A native request
 * failure must not prevent the location permission flow from continuing.
 */
export async function requestRideNotificationPermission(
  request: () => Promise<string>,
  grantedResult: string,
): Promise<boolean> {
  try {
    return (await request()) === grantedResult;
  } catch {
    // Do not claim notification visibility when the OS could not be checked.
    return false;
  }
}

export function getRidePermissionNotice(
  backgroundState: BackgroundPermissionState,
  notificationAllowed: boolean,
): RideNoticeKey | null {
  if (backgroundState === 'denied') return 'ride.backgroundDenied';
  if (backgroundState === 'unavailable') return 'ride.backgroundUnavailable';
  return notificationAllowed ? null : 'ride.notificationDenied';
}