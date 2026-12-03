import React, { createContext, useContext, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { ForegroundLocationController, type LocationControllerSnapshot } from '@/lib/foregroundLocationController';
import type { LocationConsumer, LocationPriority } from '@/lib/locationDomain';

const createAdapter = () => ({
  createWatcher: async ({ priority, onSample, onError }: { priority: LocationPriority; onSample: (sample: any) => void; onError?: (error: unknown) => void }) => {
    if (Platform.OS === 'web') {
      if (!navigator.geolocation) throw new Error('web-location-unavailable');
      const id = navigator.geolocation.watchPosition(
        ({ coords, timestamp }) => onSample({ ...coords, timestamp }),
        onError,
        { enableHighAccuracy: priority === 'high', maximumAge: 0, timeout: 10000 },
      );
      return () => navigator.geolocation.clearWatch(id);
    }
    const subscription = await Location.watchPositionAsync({
      accuracy: priority === 'high' ? Location.Accuracy.BestForNavigation : Location.Accuracy.Balanced,
      distanceInterval: 10,
    }, ({ coords, timestamp }) => onSample({ ...coords, timestamp }));
    return subscription;
  },
});

export type LocationContextValue = {
  snapshot: LocationControllerSnapshot;
  acquire: (consumer: LocationConsumer, priority?: LocationPriority) => () => void;
  subscribe: (listener: (snapshot: LocationControllerSnapshot) => void) => () => void;
  retry: () => Promise<void>;
  controller: ForegroundLocationController;
};
const LocationContext = createContext<LocationContextValue | null>(null);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const controllerRef = useRef<ForegroundLocationController | null>(null);
  if (!controllerRef.current) controllerRef.current = new ForegroundLocationController(createAdapter());
  const controller = controllerRef.current;
  const value = useMemo<LocationContextValue>(() => ({
    controller, snapshot: controller.getSnapshot(), acquire: controller.acquire.bind(controller),
    subscribe: controller.subscribe.bind(controller),
    retry: controller.retry.bind(controller),
  }), [controller]);
  useEffect(() => () => { controller.dispose(); }, [controller]);
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationController() {
  const context = useContext(LocationContext);
  if (!context) throw new Error('useLocationController must be used within LocationProvider');
  const snapshot = useSyncExternalStore(context.subscribe, context.controller.getSnapshot.bind(context.controller), context.controller.getSnapshot.bind(context.controller));
  return { ...context, snapshot };
}