import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import {
  getCurrentRideScope,
  ingestRidePoint,
  type RidePersistence,
} from '@/lib/activeRide';
import { resolveRideLifecycleState } from '@/lib/rideLifecycleRestoration';
import { validateGpsBatch } from '@/lib/rideTaskInput';

export const BACKGROUND_LOCATION_TASK = 'rahal-background-ride-location';
export const RIDE_NOTIFICATION_TITLE = 'RAHAL ride in progress';
export const RIDE_NOTIFICATION_BODY = 'RAHAL is recording your active ride.';

const storage = AsyncStorage as unknown as RidePersistence;

/**
 * This is intentionally registered at module scope. Expo can invoke the task
 * when the JS UI has not been mounted, so it must not depend on a component.
 */
if (Platform.OS !== 'web') {
  TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data, error }) => {
    if (error || !data) return;
    if (Platform.OS === 'android' &&
        (data as { rideLifecycleEvent?: unknown }).rideLifecycleEvent === 'restore-required') {
      // Registration and OS recreation must not enable GPS until the scoped
      // journal is readable. An absent/corrupt scope remains unsubscribed.
      try {
        const state = await resolveRideLifecycleState(storage);
        await Location.restoreRideLocationUpdatesAsync(BACKGROUND_LOCATION_TASK, state ?? 'unresolved');
      } catch {
        console.warn('Ride lifecycle restoration deferred');
      }
      return;
    }
    try {
      const scope = await getCurrentRideScope(storage);
      if (!scope) return;
      const locations = validateGpsBatch((data as { locations?: unknown }).locations);
      for (const point of locations) {
        try {
          await ingestRidePoint(storage, scope.accountId, scope.motorcycleId, point);
        } catch {
          // Preserve ordering; a failed journal write must not allow later
          // points to overtake it. A later OS batch can resume the ride.
          console.warn('Ride background journal write failed');
          break;
        }
      }
    } catch {
      // No GPS coordinates or rider identity in native task logs.
      console.warn('Ride background scope unavailable');
    }
  });
}

export const backgroundLocationOptions: Location.LocationTaskOptions = {
  ...(Platform.OS === 'android' ? { rideLifecycleEnabled: true } : {}),
  accuracy: Location.Accuracy.Balanced,
  distanceInterval: 10,
  timeInterval: 10_000,
  pausesUpdatesAutomatically: false,
  showsBackgroundLocationIndicator: true,
  foregroundService: {
    // This is the Android ongoing notification owned by Expo Location's
    // foreground service. Do not add a second notifications service: doing so
    // can leave a stale notification after the location task is stopped.
    notificationTitle: RIDE_NOTIFICATION_TITLE,
    notificationBody: RIDE_NOTIFICATION_BODY,
    notificationColor: '#2563EB',
  },
};