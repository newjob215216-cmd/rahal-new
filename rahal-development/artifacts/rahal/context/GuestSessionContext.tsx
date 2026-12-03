import React, { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@clerk/expo';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { GuestMotorcycleStore } from '@/lib/guestMotorcycles';
import { useLocalization } from '@/localization';
import type { GuestMotorcycle, GuestMotorcycleInput, GuestSession } from '@/lib/guestMotorcycles';

export type GuestSessionContextValue = {
  session: GuestSession | null;
  motorcycles: GuestMotorcycle[];
  isReady: boolean;
  storageError: string | null;
  enterGuest: () => Promise<void>;
  exitGuest: () => Promise<void>;
  addMotorcycle: (input: GuestMotorcycleInput) => Promise<GuestMotorcycle>;
  updateMotorcycle: (id: string, changes: Partial<GuestMotorcycleInput>) => Promise<GuestMotorcycle>;
  deleteMotorcycle: (id: string) => Promise<void>;
};
const GuestSessionContext = createContext<GuestSessionContextValue | null>(null);

export function GuestSessionProvider({ children }: { children: ReactNode }) {
  // Provider-owned instance, never a module singleton or a persisted cache.
  const [store] = useState(() => new GuestMotorcycleStore());
  const generation = useRef(0);
  const { isSignedIn } = useAuth();
  const [session, setSession] = useState<GuestSession | null>(null);
  const { applyGuestDefault } = useLocalization();
  useEffect(() => {
    if (session && !isSignedIn) applyGuestDefault();
  }, [session, isSignedIn, applyGuestDefault]);
  const [motorcycles, setMotorcycles] = useState<GuestMotorcycle[]>([]);
  const exitGuest = useCallback(async () => {
    generation.current += 1;
    void store.exitGuest();
    setSession(null);
    setMotorcycles([]);
  }, [store]);
  useEffect(() => {
    if (isSignedIn) void exitGuest();
    return () => { generation.current += 1; void store.exitGuest(); };
  }, [isSignedIn, exitGuest, store]);
  const enterGuest = useCallback(async () => {
    if (isSignedIn) return;
    const captured = generation.current;
    // A previous account's native task must not keep collecting during exploration.
    if (Platform.OS !== 'web' && await Location.hasStartedLocationUpdatesAsync('rahal-background-ride-location')) {
      await Location.stopLocationUpdatesAsync('rahal-background-ride-location');
    }
    if (captured !== generation.current) return;
    const snapshot = await store.enterGuest();
    if (captured !== generation.current) return;
    setSession(snapshot.session);
    setMotorcycles(snapshot.motorcycles);
  }, [store, isSignedIn]);
  const addMotorcycle = useCallback(async (input: GuestMotorcycleInput) => {
    const captured = generation.current;
    const bike = await store.createMotorcycle(input);
    if (captured !== generation.current) throw new Error('انتهت جلسة الضيف.');
    setMotorcycles(current => [...current, bike]);
    return bike;
  }, [store]);
  const updateMotorcycle = useCallback(async (id: string, changes: Partial<GuestMotorcycleInput>) => {
    const captured = generation.current;
    const bike = await store.updateMotorcycle(id, changes);
    if (captured !== generation.current) throw new Error('انتهت جلسة الضيف.');
    setMotorcycles(current => current.map(item => item.id === id ? bike : item));
    return bike;
  }, [store]);
  const deleteMotorcycle = useCallback(async (id: string) => {
    await store.deleteMotorcycle(id);
    setMotorcycles(current => current.filter(item => item.id !== id));
  }, [store]);
  const value = useMemo(() => ({
    session: isSignedIn ? null : session, motorcycles: isSignedIn ? [] : motorcycles,
    isReady: true, storageError: null, enterGuest, exitGuest, addMotorcycle,
    updateMotorcycle, deleteMotorcycle,
  }), [session, motorcycles, isSignedIn, enterGuest, exitGuest, addMotorcycle, updateMotorcycle, deleteMotorcycle]);
  return <GuestSessionContext.Provider value={value}>{children}</GuestSessionContext.Provider>;
}
export function useGuestSession(): GuestSessionContextValue {
  const value = useContext(GuestSessionContext);
  if (!value) throw new Error('useGuestSession must be used within GuestSessionProvider.');
  return value;
}