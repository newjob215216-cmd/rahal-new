import { Feather, Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { invalidatePassportCache, drainPassportCleanup } from '@/lib/passportCacheLifecycle';
import {
  acknowledgeSavedRideTrashDelete,
  acknowledgeSavedRideTrashRestore,
  acknowledgePendingSavedRide,
  drainRideCommandOutbox,
  listLocalRideTrash,
  retireTrashedRideUndo,
  restoreLocalSavedRide,
  type LocalRideTrashEntry,
  type RideCommand,
  type RidePersistence,
  type RideTrashEntry,
  type SavedRideTrashEntry,
} from '@/lib/activeRide';
import {
  acknowledgeRideTrashRestore,
  markRideTrashServerDiscarded,
  moveExpiredDiscardToTrash,
  restoreRideFromTrash,
} from '@/lib/rideTrash';
import {
  listRecentlyDeletedMotorcycles,
  mutateRideState,
  permanentlyDeleteMotorcycle,
  restoreMotorcycle,
  type RideStateCommand,
  type RideStateResponse,
  type RecentlyDeletedMotorcycle,
} from '@workspace/api-client-react';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Screen } from '@/components/Screen';
import { useGarage } from '@/context/GarageContext';
import { useColors } from '@/hooks/useColors';
import { useLocalization } from '@/localization';
import { getSyncUserId, subscribeSyncUserId } from '@/lib/syncIdentity';

const storage = AsyncStorage as unknown as RidePersistence;

const copy = {
  en: {
    title: 'Trash',
    body: 'Saved and discarded rides stay recoverable for 7 days. Motorcycles stay recoverable for 30 days.',
    rides: 'Rides',
    motorcycles: 'Motorcycles',
    empty: 'No rides to restore.',
    motorcycleEmpty: 'No recently deleted motorcycles.',
    motorcycleUnavailable: 'Motorcycle Trash needs a connection. Ride Trash remains available on this device.',
    retryMotorcycles: 'Retry motorcycle Trash',
    restore: 'Restore ride',
    restoreMotorcycle: 'Restore motorcycle',
    deleteMotorcycle: 'Delete permanently',
    remaining: (days: number) => `${days} day${days === 1 ? '' : 's'} left`,
    permanentTitle: 'Delete motorcycle permanently?',
    permanentBody: 'This permanently removes private history, photos, documents, rides, and AI conversations. This cannot be undone.',
    typeDelete: 'Type DELETE below to confirm.',
    cancel: 'Cancel',
    capacity: 'Your Garage is full. Delete another motorcycle or add a Garage slot before restoring this one.',
    retry: 'Retry sync',
    restoring: 'Restoring…',
    pending: 'Restored on this device. It will sync when the connection is restored.',
    restored: 'Ride restored and synced.',
    motorcycleRestored: 'Motorcycle restored.',
    motorcycleDeleted: 'Motorcycle permanently deleted.',
    route: (points: number) => `${points} GPS points`,
    distance: (km: number) => `${km.toFixed(2)} km`,
    duration: (seconds: number) => `${Math.floor(seconds / 60)} min`,
    failed: 'Your data is safe on this device, but could not be synced yet. Try again when online.',
    activeConflict: 'Finish or save the current ride before restoring another one.',
    unavailable: 'This ride can no longer be restored.',
  },
  ar: {
    title: 'سلة المحذوفات',
    body: 'يمكن استرجاع الرحلات المحفوظة والمتجاهلة خلال ٧ أيام، والدراجات خلال ٣٠ يوم.',
    rides: 'الرحلات',
    motorcycles: 'الدراجات',
    empty: 'ما فيه رحلات للاسترجاع.',
    motorcycleEmpty: 'ما فيه دراجات محذوفة مؤخراً.',
    motorcycleUnavailable: 'تحتاج سلة الدراجات إلى اتصال. تبقى سلة الرحلات متاحة على هذا الجهاز.',
    retryMotorcycles: 'إعادة محاولة سلة الدراجات',
    restore: 'استرجاع الرحلة',
    restoreMotorcycle: 'استرجاع الدراجة',
    deleteMotorcycle: 'حذف نهائي',
    remaining: (days: number) => `باقي ${days} يوم`,
    permanentTitle: 'حذف الدراجة نهائياً؟',
    permanentBody: 'سيتم حذف السجل الخاص والصور والمستندات والرحلات ومحادثات الذكاء الاصطناعي نهائياً، وما تقدر تتراجع.',
    typeDelete: 'اكتب DELETE بالأسفل للتأكيد.',
    cancel: 'إلغاء',
    capacity: 'الكراج ممتلئ. احذف دراجة ثانية أو أضف خانة للكراج قبل استرجاع هذه الدراجة.',
    retry: 'إعادة المزامنة',
    restoring: 'جارٍ الاسترجاع…',
    pending: 'تم استرجاع الرحلة على هذا الجهاز. ستتم مزامنتها عند عودة الاتصال.',
    restored: 'تم استرجاع الرحلة ومزامنتها.',
    motorcycleRestored: 'تم استرجاع الدراجة.',
    motorcycleDeleted: 'تم حذف الدراجة نهائياً.',
    route: (points: number) => `${points} نقطة GPS`,
    distance: (km: number) => `${km.toFixed(2)} كم`,
    duration: (seconds: number) => `${Math.floor(seconds / 60)} دقيقة`,
    failed: 'بياناتك محفوظة على هذا الجهاز، لكن تعذرت مزامنتها. حاول عند توفر الاتصال.',
    activeConflict: 'أنهِ الرحلة الحالية أو احفظها قبل استرجاع رحلة أخرى.',
    unavailable: 'لم يعد بالإمكان استرجاع هذه الرحلة.',
  },
  tr: {
    title: 'Çöp Kutusu',
    body: 'Kaydedilen ve atılan sürüşler 7 gün, motosikletler 30 gün boyunca geri yüklenebilir.',
    rides: 'Sürüşler',
    motorcycles: 'Motosikletler',
    empty: 'Geri yüklenecek sürüş yok.',
    motorcycleEmpty: 'Son silinen motosiklet yok.',
    motorcycleUnavailable: 'Motosiklet Çöp Kutusu için bağlantı gerekiyor. Sürüş Çöp Kutusu bu cihazda kullanılabilir.',
    retryMotorcycles: 'Motosiklet Çöp Kutusunu yeniden dene',
    restore: 'Sürüşü geri yükle',
    restoreMotorcycle: 'Motosikleti geri yükle',
    deleteMotorcycle: 'Kalıcı olarak sil',
    remaining: (days: number) => `${days} gün kaldı`,
    permanentTitle: 'Motosiklet kalıcı olarak silinsin mi?',
    permanentBody: 'Özel geçmiş, fotoğraflar, belgeler, sürüşler ve AI konuşmaları kalıcı olarak silinir. Bu işlem geri alınamaz.',
    typeDelete: 'Onaylamak için aşağıya DELETE yazın.',
    cancel: 'İptal',
    capacity: 'Garajınız dolu. Bu motosikleti geri yüklemeden önce başka bir motosikleti silin veya bir Garaj yuvası ekleyin.',
    retry: 'Eşitlemeyi yeniden dene',
    restoring: 'Geri yükleniyor…',
    pending: 'Sürüş bu cihaza geri yüklendi. Bağlantı gelince eşitlenecek.',
    restored: 'Sürüş geri yüklendi ve eşitlendi.',
    motorcycleRestored: 'Motosiklet geri yüklendi.',
    motorcycleDeleted: 'Motosiklet kalıcı olarak silindi.',
    route: (points: number) => `${points} GPS noktası`,
    distance: (km: number) => `${km.toFixed(2)} km`,
    duration: (seconds: number) => `${Math.floor(seconds / 60)} dk`,
    failed: 'Verileriniz bu cihazda güvende, ancak henüz eşitlenemedi. Çevrimiçiyken tekrar deneyin.',
    activeConflict: 'Başka bir sürüşü geri yüklemeden önce mevcut sürüşü bitirin veya kaydedin.',
    unavailable: 'Bu sürüş artık geri yüklenemiyor.',
  },
};

function apiErrorCode(error: unknown) {
  if (!error || typeof error !== 'object' || !('data' in error)) return null;
  const data = (error as { data?: unknown }).data;
  return data && typeof data === 'object' && 'code' in data
    ? String((data as { code?: unknown }).code)
    : null;
}

type Message = { kind: 'pending' | 'success' | 'error'; text: string };

function isSavedTrashEntry(entry: LocalRideTrashEntry): entry is SavedRideTrashEntry {
  return entry.kind === 'saved';
}

function trashTimestamp(entry: LocalRideTrashEntry) {
  return isSavedTrashEntry(entry) ? entry.deletedAt : entry.discardedAt;
}

function rideCommandRequest(command: RideCommand): Promise<RideStateResponse> {
  switch (command.command) {
    case 'START':
    case 'PAUSE':
    case 'RESUME':
    case 'STOP':
    case 'SAVE':
    case 'DISCARD':
    case 'UNDO':
    case 'RESTORE':
      return mutateRideState(command as RideStateCommand);
    case 'DELETE_SAVED':
    case 'RESTORE_SAVED':
      // The app API schema is regenerated alongside the backend route. Keep
      // these new journal commands isolated until that client type is emitted.
      return mutateRideState(command as unknown as RideStateCommand);
  }
}

export default function RideTrashScreen() {
  const colors = useColors();
  const { t, rtl, language } = useLocalization();
  const { motorcycles, refreshHistory } = useGarage();
  const localized = language.code.toLowerCase().startsWith('ar')
    ? copy.ar
    : language.code.startsWith('tr')
      ? copy.tr
      : copy.en;
  const bikesById = useMemo(
    () => new Map(motorcycles.map((bike) => [bike.id, bike])),
    [motorcycles],
  );
  const [items, setItems] = useState<LocalRideTrashEntry[]>([]);
  const [motorcycleItems, setMotorcycleItems] = useState<RecentlyDeletedMotorcycle[]>([]);
  const [loading, setLoading] = useState(true);
  const [motorcycleLoading, setMotorcycleLoading] = useState(true);
  const [motorcycleLoadError, setMotorcycleLoadError] = useState(false);
  const [busyIds, setBusyIds] = useState<Set<string>>(() => new Set());
  const [message, setMessage] = useState<Message | null>(null);
  const [confirming, setConfirming] = useState<RecentlyDeletedMotorcycle | null>(null);
  const [confirmation, setConfirmation] = useState('');
  const generation = useRef(0);
  const motorcycleGeneration = useRef(0);
  const inFlight = useRef(new Set<string>());
  const account = getSyncUserId();

  const isCurrent = useCallback(
    (capturedAccount: string, capturedGeneration: number, motorcycleId?: string) =>
      generation.current === capturedGeneration &&
      getSyncUserId() === capturedAccount &&
      (!motorcycleId || bikesById.has(motorcycleId)),
    [bikesById],
  );

  const load = useCallback(async () => {
    const capturedAccount = getSyncUserId();
    const capturedGeneration = ++generation.current;
    if (!capturedAccount) {
      setItems([]);
      setMotorcycleItems([]);
      setLoading(false);
      setMotorcycleLoading(false);
      return;
    }
    const bikes = [...motorcycles];
    setLoading(true);
    setMessage(null);
    try {
      const entries = (await Promise.all(bikes.map(async (bike) => {
        await moveExpiredDiscardToTrash(storage, capturedAccount, bike.id).catch(() => null);
        return listLocalRideTrash(storage, capturedAccount, bike.id);
      }))).flat();
      if (isCurrent(capturedAccount, capturedGeneration)) {
        setItems(entries.sort((a, b) => trashTimestamp(b) - trashTimestamp(a)));
      }
    } catch {
      if (isCurrent(capturedAccount, capturedGeneration)) {
        setMessage({ kind: 'error', text: localized.failed });
      }
    } finally {
      if (isCurrent(capturedAccount, capturedGeneration)) setLoading(false);
    }
  }, [isCurrent, localized.failed, motorcycles]);

  const loadMotorcycles = useCallback(async () => {
    const capturedAccount = getSyncUserId();
    const capturedGeneration = ++motorcycleGeneration.current;
    if (!capturedAccount) {
      setMotorcycleItems([]);
      setMotorcycleLoadError(false);
      setMotorcycleLoading(false);
      return;
    }
    setMotorcycleLoading(true);
    setMotorcycleLoadError(false);
    try {
      const next = await listRecentlyDeletedMotorcycles();
      if (capturedGeneration === motorcycleGeneration.current && getSyncUserId() === capturedAccount) {
        setMotorcycleItems(next);
      }
    } catch {
      if (capturedGeneration === motorcycleGeneration.current && getSyncUserId() === capturedAccount) {
        setMotorcycleLoadError(true);
        setMessage({ kind: 'error', text: localized.failed });
      }
    } finally {
      if (capturedGeneration === motorcycleGeneration.current && getSyncUserId() === capturedAccount) {
        setMotorcycleLoading(false);
      }
    }
  }, [localized.failed]);

  const drainRideCommands = useCallback(async (
    entry: RideTrashEntry,
    capturedAccount: string,
    capturedGeneration: number,
  ): Promise<void> => {
    const flightKey = `${capturedAccount}/${entry.motorcycleId}/${entry.clientRideId}`;
    if (inFlight.current.has(flightKey)) return;
    inFlight.current.add(flightKey);
    setBusyIds((previous) => new Set(previous).add(entry.clientRideId));
    const scopeIsCurrent = () => isCurrent(capturedAccount, capturedGeneration, entry.motorcycleId);

    try {
      const expiredUndo: { command: RideCommand | null } = { command: null };
      try {
        await drainRideCommandOutbox(storage, capturedAccount, entry.motorcycleId, async (command) => {
          if (!scopeIsCurrent()) throw new Error('ride-trash-scope-changed');
          let response;
          try {
            response = await rideCommandRequest(command);
          } catch (error) {
            if (command.command === 'UNDO' && apiErrorCode(error) === 'UNDO_EXPIRED') {
              expiredUndo.command = command;
            }
            throw error;
          }
          if (!scopeIsCurrent()) throw new Error('ride-trash-scope-changed');
          if (command.command === 'DISCARD' && response.session?.state === 'DISCARDED') {
            await markRideTrashServerDiscarded(storage, capturedAccount, entry.motorcycleId, entry.clientRideId);
          }
          if (command.command === 'RESTORE' &&
              response.session?.state === 'STOPPING' &&
              response.session?.discardAt == null) {
            const acknowledged = await acknowledgeRideTrashRestore(
              storage,
              capturedAccount,
              entry.motorcycleId,
              entry.clientRideId,
              command.operationId,
            );
            if (acknowledged && scopeIsCurrent()) {
              setItems((previous) => previous.filter((item) => item.clientRideId !== entry.clientRideId));
              setMessage({ kind: 'success', text: localized.restored });
            }
          }
          return response;
        });
      } catch (error) {
        const expiredUndoCommand = expiredUndo.command;
        if (!expiredUndoCommand || !scopeIsCurrent()) throw error;
        // The server's UNDO_EXPIRED response is authoritative. Retire only
        // that failed Undo command, then allow the ordered RESTORE to replay.
        await markRideTrashServerDiscarded(storage, capturedAccount, entry.motorcycleId, entry.clientRideId);
        await retireTrashedRideUndo(
          storage,
          capturedAccount,
          entry.motorcycleId,
          entry.clientRideId,
          expiredUndoCommand.operationId,
        );
        await drainRideCommandOutbox(storage, capturedAccount, entry.motorcycleId, async (command) => {
          if (!scopeIsCurrent()) throw new Error('ride-trash-scope-changed');
          const response = await rideCommandRequest(command);
          if (!scopeIsCurrent()) throw new Error('ride-trash-scope-changed');
          if (command.command === 'RESTORE' &&
              response.session?.state === 'STOPPING' &&
              response.session?.discardAt == null) {
            const acknowledged = await acknowledgeRideTrashRestore(
              storage,
              capturedAccount,
              entry.motorcycleId,
              entry.clientRideId,
              command.operationId,
            );
            if (acknowledged && scopeIsCurrent()) {
              setItems((previous) => previous.filter((item) => item.clientRideId !== entry.clientRideId));
              setMessage({ kind: 'success', text: localized.restored });
            }
          }
          return response;
        });
      }
    } catch (error) {
      if (scopeIsCurrent()) {
        setMessage({
          kind: 'error',
          text: apiErrorCode(error) === 'RIDE_TRASH_EXPIRED'
            ? localized.unavailable
            : localized.failed,
        });
      }
    } finally {
      inFlight.current.delete(flightKey);
      if (scopeIsCurrent()) {
        setBusyIds((previous) => {
          const next = new Set(previous);
          next.delete(entry.clientRideId);
          return next;
        });
      }
    }
  }, [isCurrent, localized.failed, localized.restored, localized.unavailable]);

  const drainSavedRideCommands = useCallback(async (
    entry: SavedRideTrashEntry,
    capturedAccount: string,
    capturedGeneration: number,
  ): Promise<void> => {
    const flightKey = `${capturedAccount}/${entry.motorcycleId}/${entry.clientRideId}`;
    if (inFlight.current.has(flightKey)) return;
    inFlight.current.add(flightKey);
    setBusyIds((previous) => new Set(previous).add(entry.clientRideId));
    const scopeIsCurrent = () => isCurrent(capturedAccount, capturedGeneration, entry.motorcycleId);
    try {
      await drainRideCommandOutbox(storage, capturedAccount, entry.motorcycleId, async (command) => {
        if (!scopeIsCurrent()) throw new Error('ride-trash-scope-changed');
        const response = await rideCommandRequest(command);
        if (!scopeIsCurrent()) throw new Error('ride-trash-scope-changed');
        if (response.operationId !== command.operationId) throw new Error('ride-trash-operation-mismatch');
        const proof = response as RideStateResponse & {
          officialRide?: { id?: string; deletedAt?: string | null; purgeAt?: string | null };
        };
        if (command.command === 'SAVE' && response.session?.state === 'SAVED' &&
            proof.officialRide?.id === command.clientRideId) {
          await acknowledgePendingSavedRide(
            storage, capturedAccount, entry.motorcycleId, command.clientRideId, command.operationId,
          );
        }
        if (command.command === 'DELETE_SAVED' &&
            proof.officialRide?.id === command.clientRideId &&
            proof.officialRide.deletedAt && proof.officialRide.purgeAt) {
          await acknowledgeSavedRideTrashDelete(
            storage, capturedAccount, entry.motorcycleId, command.clientRideId, command.operationId,
          );
        }
        if (command.command === 'RESTORE_SAVED' &&
            proof.officialRide?.id === command.clientRideId &&
            proof.officialRide.deletedAt == null && proof.officialRide.purgeAt == null) {
          const acknowledged = await acknowledgeSavedRideTrashRestore(
            storage, capturedAccount, entry.motorcycleId, command.clientRideId, command.operationId,
          );
          if (acknowledged && scopeIsCurrent()) {
            setItems((previous) => previous.filter((item) => item.clientRideId !== entry.clientRideId));
            setMessage({ kind: 'success', text: localized.restored });
          }
        }
        return response;
      });
      if (scopeIsCurrent()) {
        const remaining = await listLocalRideTrash(storage, capturedAccount, entry.motorcycleId);
        setItems((previous) => [
          ...previous.filter((item) => item.clientRideId !== entry.clientRideId),
          ...remaining.filter((item) => item.clientRideId === entry.clientRideId),
        ].sort((a, b) => trashTimestamp(b) - trashTimestamp(a)));
      }
    } catch (error) {
      if (scopeIsCurrent()) {
        setMessage({
          kind: 'error',
          text: apiErrorCode(error) === 'RIDE_TRASH_EXPIRED'
            ? localized.unavailable
            : localized.failed,
        });
      }
    } finally {
      inFlight.current.delete(flightKey);
      if (scopeIsCurrent()) {
        setBusyIds((previous) => {
          const next = new Set(previous);
          next.delete(entry.clientRideId);
          return next;
        });
      }
    }
  }, [isCurrent, localized.failed, localized.restored, localized.unavailable]);

  const restore = useCallback(async (entry: RideTrashEntry) => {
    const capturedAccount = getSyncUserId();
    const capturedGeneration = generation.current;
    if (!capturedAccount || !isCurrent(capturedAccount, capturedGeneration, entry.motorcycleId)) return;
    const flightKey = `${capturedAccount}/${entry.motorcycleId}/${entry.clientRideId}`;
    if (inFlight.current.has(flightKey)) return;
    inFlight.current.add(flightKey);
    setBusyIds((previous) => new Set(previous).add(entry.clientRideId));
    try {
      const { command } = await restoreRideFromTrash(
        storage,
        capturedAccount,
        entry.motorcycleId,
        entry.clientRideId,
      );
      if (!isCurrent(capturedAccount, capturedGeneration, entry.motorcycleId)) return;
      setItems((previous) => previous.map((item) =>
        item.clientRideId === entry.clientRideId
          ? { ...item, state: 'restore-pending', restoreOperationId: command.operationId }
          : item,
      ));
      setMessage({ kind: 'pending', text: localized.pending });
    } catch (error) {
      if (isCurrent(capturedAccount, capturedGeneration, entry.motorcycleId)) {
        const code = error instanceof Error ? error.message : '';
        setMessage({
          kind: 'error',
          text: code.includes('active-conflict') ? localized.activeConflict : localized.unavailable,
        });
      }
    } finally {
      if (isCurrent(capturedAccount, capturedGeneration, entry.motorcycleId)) {
        setBusyIds((previous) => {
          const next = new Set(previous);
          next.delete(entry.clientRideId);
          return next;
        });
      }
    }
    if (!isCurrent(capturedAccount, capturedGeneration, entry.motorcycleId)) return;
    const updated = { ...entry, state: 'restore-pending' as const };
    await drainRideCommands(updated, capturedAccount, capturedGeneration);
  }, [drainRideCommands, isCurrent, localized.activeConflict, localized.pending, localized.unavailable]);

  const restoreSavedRide = useCallback(async (entry: SavedRideTrashEntry) => {
    const capturedAccount = getSyncUserId();
    const capturedGeneration = generation.current;
    if (!capturedAccount || !isCurrent(capturedAccount, capturedGeneration, entry.motorcycleId)) return;
    setBusyIds((previous) => new Set(previous).add(entry.clientRideId));
    try {
      await restoreLocalSavedRide(storage, capturedAccount, entry.motorcycleId, entry.clientRideId);
      if (!isCurrent(capturedAccount, capturedGeneration, entry.motorcycleId)) return;
      setItems((previous) => previous.filter((item) => item.clientRideId !== entry.clientRideId));
      setMessage({ kind: 'pending', text: localized.pending });
      await drainSavedRideCommands(entry, capturedAccount, capturedGeneration);
    } catch {
      if (isCurrent(capturedAccount, capturedGeneration, entry.motorcycleId)) {
        setMessage({ kind: 'error', text: localized.unavailable });
      }
    } finally {
      if (isCurrent(capturedAccount, capturedGeneration, entry.motorcycleId)) {
        setBusyIds((previous) => {
          const next = new Set(previous);
          next.delete(entry.clientRideId);
          return next;
        });
      }
    }
  }, [drainSavedRideCommands, isCurrent, localized.pending, localized.unavailable]);

  const restoreMotorcycleRecord = useCallback(async (item: RecentlyDeletedMotorcycle) => {
    const capturedAccount = getSyncUserId();
    const capturedGeneration = motorcycleGeneration.current;
    if (!capturedAccount) return;
    setBusyIds((previous) => new Set(previous).add(`motorcycle/${item.id}`));
    setMessage(null);
    try {
      await restoreMotorcycle(item.id, { expectedRevision: item.revision });
      if (capturedGeneration === motorcycleGeneration.current && getSyncUserId() === capturedAccount) {
        invalidatePassportCache(capturedAccount, item.id);
        void drainPassportCleanup(AsyncStorage, capturedAccount).catch(() => {});
        refreshHistory();
        setMessage({ kind: 'success', text: localized.motorcycleRestored });
        await loadMotorcycles();
      }
    } catch (error) {
      const code = apiErrorCode(error);
      if (capturedGeneration === motorcycleGeneration.current && getSyncUserId() === capturedAccount) {
        setMessage({
          kind: 'error',
          text: code === 'GARAGE_CAPACITY_EXCEEDED' ? localized.capacity : localized.failed,
        });
      }
    } finally {
      if (getSyncUserId() === capturedAccount) {
        setBusyIds((previous) => {
          const next = new Set(previous);
          next.delete(`motorcycle/${item.id}`);
          return next;
        });
      }
    }
  }, [loadMotorcycles, localized.capacity, localized.failed, localized.motorcycleRestored, refreshHistory]);

  const confirmPermanentDeletion = useCallback(async () => {
    if (!confirming || confirmation !== 'DELETE') return;
    const item = confirming;
    const capturedAccount = getSyncUserId();
    const capturedGeneration = motorcycleGeneration.current;
    if (!capturedAccount) return;
    setBusyIds((previous) => new Set(previous).add(`motorcycle/${item.id}`));
    try {
      await permanentlyDeleteMotorcycle(item.id, {
        expectedRevision: item.revision,
        confirmation: 'DELETE',
      });
      if (capturedGeneration === motorcycleGeneration.current && getSyncUserId() === capturedAccount) {
        setConfirming(null);
        setConfirmation('');
        setMessage({ kind: 'success', text: localized.motorcycleDeleted });
        await loadMotorcycles();
      }
    } catch {
      if (capturedGeneration === motorcycleGeneration.current && getSyncUserId() === capturedAccount) {
        setMessage({ kind: 'error', text: localized.failed });
      }
    } finally {
      if (getSyncUserId() === capturedAccount) {
        setBusyIds((previous) => {
          const next = new Set(previous);
          next.delete(`motorcycle/${item.id}`);
          return next;
        });
      }
    }
  }, [confirmation, confirming, loadMotorcycles, localized.failed, localized.motorcycleDeleted]);

  useFocusEffect(useCallback(() => {
    void load();
    void loadMotorcycles();
  }, [load, loadMotorcycles]));

  useEffect(() => subscribeSyncUserId(() => {
    generation.current += 1;
    motorcycleGeneration.current += 1;
    setItems([]);
    setMotorcycleItems([]);
    setMotorcycleLoadError(false);
    setBusyIds(new Set());
    setMessage(null);
    setConfirming(null);
    setConfirmation('');
    setLoading(false);
    setMotorcycleLoading(false);
  }), []);

  useEffect(() => {
    if (!account) return;
    const pending = items.filter((entry) =>
      isSavedTrashEntry(entry) || entry.state === 'restore-pending',
    );
    for (const entry of pending) {
      if (isSavedTrashEntry(entry)) {
        void drainSavedRideCommands(entry, account, generation.current);
      } else {
        void drainRideCommands(entry, account, generation.current);
      }
    }
  }, [account, drainRideCommands, drainSavedRideCommands, items]);

  useEffect(() => {
    if (!account) return;
    const interval = setInterval(() => {
      if (getSyncUserId() !== account) return;
      for (const entry of items) {
        if (isSavedTrashEntry(entry)) {
          void drainSavedRideCommands(entry, account, generation.current);
        } else if (entry.state === 'restore-pending') {
          void drainRideCommands(entry, account, generation.current);
        }
      }
      void loadMotorcycles();
    }, 30_000);
    return () => clearInterval(interval);
  }, [account, drainRideCommands, drainSavedRideCommands, items, loadMotorcycles]);

  useEffect(() => {
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void load();
        void loadMotorcycles();
      }
    });
    return () => listener.remove();
  }, [load, loadMotorcycles]);

  const daysRemaining = (entry: LocalRideTrashEntry) =>
    Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 86_400_000));

  return (
    <Screen contentContainerStyle={styles.content}>
      <View style={[styles.header, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <Pressable testID="back-ride-trash" accessibilityRole="button" onPress={() => router.back()} hitSlop={12}>
          <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={23} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>{localized.title}</Text>
        <View style={{ width: 23 }} />
      </View>
      <Text style={[styles.body, { color: colors.mutedForeground }]}>{localized.body}</Text>
      {message ? (
        <Text
          accessibilityRole={message.kind === 'error' ? 'alert' : 'text'}
          testID="ride-trash-message"
          style={[styles.body, { color: message.kind === 'error' ? colors.destructive : colors.primary }]}
        >
          {message.text}
        </Text>
      ) : null}
      {confirming ? (
        <View accessibilityRole="alert" style={[styles.card, { backgroundColor: colors.card, borderColor: colors.destructive }]}>
          <Text style={[styles.name, { color: colors.foreground }]}>{localized.permanentTitle}</Text>
          <Text style={[styles.meta, { color: colors.mutedForeground }]}>{localized.permanentBody}</Text>
          <Text style={[styles.meta, { color: colors.foreground }]}>{localized.typeDelete}</Text>
          <TextInput
            testID="permanent-delete-confirmation"
            value={confirmation}
            onChangeText={setConfirmation}
            autoCapitalize="characters"
            autoCorrect={false}
            placeholder="DELETE"
            placeholderTextColor={colors.mutedForeground}
            style={[styles.input, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.input }]}
          />
          <View style={[styles.actions, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
            <Pressable onPress={() => { setConfirming(null); setConfirmation(''); }} style={[styles.secondary, { borderColor: colors.border }]}>
              <Text style={{ color: colors.foreground, fontWeight: '700' }}>{localized.cancel}</Text>
            </Pressable>
            <Pressable
              testID={`confirm-permanent-delete-${confirming.id}`}
              disabled={confirmation !== 'DELETE' || busyIds.has(`motorcycle/${confirming.id}`)}
              onPress={() => void confirmPermanentDeletion()}
              style={[styles.secondary, { borderColor: colors.destructive, opacity: confirmation === 'DELETE' ? 1 : 0.45 }]}
            >
              <Text style={{ color: colors.destructive, fontWeight: '700' }}>{localized.deleteMotorcycle}</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{localized.rides}</Text>
      {loading ? <Text style={[styles.body, { color: colors.mutedForeground }]}>{t('common.loading')}</Text> : null}
      {!loading && items.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="trash-2" size={24} color={colors.mutedForeground} />
          <Text style={[styles.body, { color: colors.mutedForeground }]}>{localized.empty}</Text>
        </View>
      ) : null}
      {items.map((entry) => {
        const saved = isSavedTrashEntry(entry);
        const motorcycle = bikesById.get(entry.motorcycleId);
        const title = motorcycle
          ? `${motorcycle.manufacturer} ${motorcycle.model}`
          : localized.title;
        const pending = !saved && entry.state === 'restore-pending';
        const busy = busyIds.has(entry.clientRideId);
        const ride = entry.ride;
        return (
          <View
            key={`${entry.motorcycleId}/${entry.clientRideId}`}
            testID={`ride-trash-item-${entry.clientRideId}`}
            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Text style={[styles.name, { color: colors.foreground }]}>{title}</Text>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>
              {new Date(ride.startedAt).toLocaleDateString(language.code)}
            </Text>
            <View style={[styles.metrics, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <Text style={[styles.meta, { color: colors.foreground }]}>{localized.distance(ride.distanceKm)}</Text>
              <Text style={[styles.meta, { color: colors.foreground }]}>{localized.duration(ride.durationSeconds)}</Text>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>{localized.route(ride.route.length)}</Text>
            </View>
            <Text style={[styles.remaining, { color: colors.primary }]}>
              {localized.remaining(daysRemaining(entry))}
            </Text>
            {pending ? (
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>{localized.pending}</Text>
            ) : null}
            <Pressable
              testID={`ride-trash-restore-${entry.clientRideId}`}
              accessibilityRole="button"
              accessibilityLabel={pending ? localized.retry : localized.restore}
              disabled={busy || !motorcycle}
              onPress={() => void (saved ? restoreSavedRide(entry) : restore(entry))}
              style={({ pressed }) => [
                styles.restore,
                { backgroundColor: colors.primary, opacity: busy || !motorcycle ? 0.55 : pressed ? 0.78 : 1 },
              ]}
            >
              <Feather name={pending ? 'refresh-cw' : 'rotate-ccw'} size={16} color={colors.primaryForeground} />
              <Text style={[styles.buttonText, { color: colors.primaryForeground }]}>
                {busy ? localized.restoring : pending ? localized.retry : localized.restore}
              </Text>
            </Pressable>
          </View>
        );
      })}
      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{localized.motorcycles}</Text>
      {motorcycleLoading ? <Text style={[styles.body, { color: colors.mutedForeground }]}>{t('common.loading')}</Text> : null}
      {!motorcycleLoading && motorcycleLoadError ? (
        <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.body, { color: colors.mutedForeground }]}>{localized.motorcycleUnavailable}</Text>
          <Pressable testID="trash-motorcycle-retry" onPress={() => void loadMotorcycles()} style={[styles.secondary, { borderColor: colors.border }]}>
            <Text style={[styles.buttonText, { color: colors.foreground }]}>{localized.retryMotorcycles}</Text>
          </Pressable>
        </View>
      ) : null}
      {!motorcycleLoading && !motorcycleLoadError && motorcycleItems.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="hash" size={23} color={colors.mutedForeground} />
          <Text style={[styles.body, { color: colors.mutedForeground }]}>{localized.motorcycleEmpty}</Text>
        </View>
      ) : null}
      {motorcycleItems.map((item) => {
        const busy = busyIds.has(`motorcycle/${item.id}`);
        return (
          <View key={item.id} testID={`trash-motorcycle-item-${item.id}`} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.name, { color: colors.foreground }]}>{item.nickname || `${item.manufacturer} ${item.model}`}</Text>
            <Text style={[styles.meta, { color: colors.mutedForeground }]}>{item.manufacturer} {item.model} · {item.modelYear}</Text>
            <Text style={[styles.remaining, { color: colors.primary }]}>{localized.remaining(item.daysRemaining)}</Text>
            <View style={[styles.actions, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
              <Pressable
                testID={`trash-motorcycle-restore-${item.id}`}
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void restoreMotorcycleRecord(item)}
                style={[styles.primary, { backgroundColor: colors.primary, opacity: busy ? 0.55 : 1 }]}
              >
                <Text style={{ color: colors.primaryForeground, fontWeight: '700' }}>{busy ? localized.restoring : localized.restoreMotorcycle}</Text>
              </Pressable>
              <Pressable
                testID={`trash-motorcycle-delete-${item.id}`}
                accessibilityRole="button"
                disabled={busy}
                onPress={() => { setConfirming(item); setConfirmation(''); }}
                style={[styles.secondary, { borderColor: colors.destructive, opacity: busy ? 0.55 : 1 }]}
              >
                <Text style={{ color: colors.destructive, fontWeight: '700' }}>{localized.deleteMotorcycle}</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  header: { alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: 'Inter_700Bold', fontSize: 21 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 20, textAlign: 'center' },
  sectionTitle: { fontFamily: 'Inter_700Bold', fontSize: 16, marginTop: 4 },
  empty: { borderWidth: 1, borderRadius: 18, padding: 28, alignItems: 'center', gap: 10 },
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 8 },
  name: { fontFamily: 'Inter_700Bold', fontSize: 17 },
  meta: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  metrics: { flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  remaining: { fontFamily: 'Inter_700Bold', fontSize: 12, marginTop: 2 },
  restore: { minHeight: 46, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonText: { fontFamily: 'Inter_700Bold', fontSize: 14 },
  actions: { flexWrap: 'wrap', gap: 8 },
  primary: { minHeight: 44, borderRadius: 12, flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  secondary: { minHeight: 44, borderRadius: 12, borderWidth: 1, flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12 },
});