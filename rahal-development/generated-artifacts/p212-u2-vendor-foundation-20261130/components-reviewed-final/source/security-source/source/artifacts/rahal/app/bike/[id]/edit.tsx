import { Feather, Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState, useRef } from 'react';
import { Alert, ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View, BackHandler } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { useGarage } from '@/context/GarageContext';
import { useColors } from '@/hooks/useColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalization } from '@/localization';
import { transformWebGaragePhoto } from '@/lib/garagePhotoPreview';
import { getApiFailureKind } from '@workspace/api-client-react';
import { MotorcycleColorPicker } from '@/components/garage/MotorcycleColorPicker';
import { MotorcycleImage } from '@/lib/motorcycleImage';
import { isMotorcycleRevisionConflict } from '@/lib/motorcycleRevisionConflict';
import { useCapabilities } from '@/hooks/useCapabilities';

export default function EditBikeScreen() {
  const { canSaveMotorcycle, requireCapability } = useCapabilities();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { motorcycles, isLoading, isSessionReady, sessionUserId, updateMotorcycleProfile, saveMotorcyclePhoto, removeMotorcyclePhoto, refreshMotorcycle } = useGarage();
  const { t, rtl } = useLocalization();
  const navigation = useNavigation();

  const motorcycle = motorcycles.find(m => m.id === id);

  const [nickname, setNickname] = useState(motorcycle?.nickname || '');
  const [color, setColor] = useState(motorcycle?.color || '');
  const [description, setDescription] = useState(motorcycle?.description || '');
  const [vin, setVin] = useState(motorcycle?.vin || '');
  const [plateNumber, setPlateNumber] = useState(motorcycle?.plateNumber || '');

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [photoFile, setPhotoFile] = useState<{ uri: string; name: string; mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; size?: number; opId?: string } | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [photoSuccess, setPhotoSuccess] = useState(false);
  const removeOperationId = useRef<string | null>(null);
  
  const [isDirty, setIsDirty] = useState(false);
  const isDiscarding = useRef(false);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const bikeKey = motorcycle ? `${sessionUserId ?? 'guest'}/${motorcycle.id}` : null;

  useEffect(() => {
    if (!motorcycle || !bikeKey || isLoading || (canSaveMotorcycle && !isSessionReady) || hydratedKey === bikeKey) return;
    // Cold deep links render before Garage has loaded; never let an empty draft
    // turn into a valid PATCH that clears a real owner's existing profile.
    setNickname(motorcycle.nickname ?? '');
    setColor(motorcycle.color ?? '');
    setDescription(motorcycle.description ?? '');
    setVin(motorcycle.vin ?? '');
    setPlateNumber(motorcycle.plateNumber ?? '');
    setPhotoFile(null);
    setPhotoError(null);
    setSaveError(null);
    setIsDirty(false);
    removeOperationId.current = null;
    isDiscarding.current = false;
    setHydratedKey(bikeKey);
  }, [motorcycle, bikeKey, isLoading, isSessionReady, hydratedKey, canSaveMotorcycle]);

  useEffect(() => setSaveSuccess(false), [nickname, color, description, vin, plateNumber]);

  useEffect(() => () => {
    if (photoFile?.uri.startsWith('blob:') && typeof URL !== 'undefined') URL.revokeObjectURL(photoFile.uri);
  }, [photoFile?.uri]);

  useEffect(() => {
    if (hydratedKey !== bikeKey || !motorcycle) {
      setIsDirty(false);
      return;
    }
    if (
      nickname.trim() !== (motorcycle?.nickname || '') ||
      color.trim() !== (motorcycle?.color || '') ||
      description.trim() !== (motorcycle?.description || '') ||
      vin.trim() !== (motorcycle?.vin || '') ||
      plateNumber.trim() !== (motorcycle?.plateNumber || '')
    ) {
      setIsDirty(true);
    } else {
      setIsDirty(false);
    }
  }, [nickname, color, description, vin, plateNumber, motorcycle, hydratedKey, bikeKey]);

  const confirmDiscard = (onConfirm: () => void) => {
    if (isDiscarding.current) return;
    isDiscarding.current = true;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`${t('garage.edit.unsavedTitle')}\n\n${t('garage.edit.unsavedBody')}`)) {
        onConfirm();
      } else {
        isDiscarding.current = false;
      }
      return;
    }
    Alert.alert(
      t('garage.edit.unsavedTitle'),
      t('garage.edit.unsavedBody'),
      [
        { text: t('garage.edit.cancel'), style: 'cancel', onPress: () => { isDiscarding.current = false; } },
        { text: t('garage.edit.discard'), style: 'destructive', onPress: onConfirm },
      ]
    );
  };

  useEffect(() => {
    const onBeforeRemove = (e: any) => {
      if (isDiscarding.current) return;
      if (saving || photoUploading) {
        e.preventDefault();
        return;
      }
      if (!isDirty && !photoFile) return;
      e.preventDefault();
      confirmDiscard(() => navigation.dispatch(e.data.action));
    };
    navigation.addListener('beforeRemove', onBeforeRemove);
    return () => navigation.removeListener('beforeRemove', onBeforeRemove);
  }, [navigation, isDirty, photoFile, saving, photoUploading, t]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      const onBackPress = () => {
        if ((isDirty || photoFile) && !saving && !photoUploading) {
          confirmDiscard(() => {
            if (router.canGoBack()) {
              router.back();
            } else if (motorcycle) {
              router.replace({ pathname: '/bike/[id]', params: { id: motorcycle.id } } as never);
            }
          });
          return true;
        }
        return false;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }
  }, [isDirty, photoFile, saving, photoUploading, motorcycle?.id, t]);

  if ((canSaveMotorcycle && !isSessionReady) || isLoading || (motorcycle && hydratedKey !== bikeKey)) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.primary} />
        <Text style={{ color: colors.mutedForeground, marginTop: 8 }}>{t('common.loading')}</Text>
      </View>
    );
  }

  if (!motorcycle) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={{ color: colors.foreground }}>{t('bike.notFound')}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t('nav.garage')} onPress={() => router.replace('/(tabs)/garage' as never)} style={[styles.photoAction, { backgroundColor: colors.primary, marginTop: 16 }]}>
          <Text style={{ color: colors.primaryForeground }}>{t('nav.garage')}</Text>
        </Pressable>
      </View>
    );
  }

  const handleSave = async () => {
    if (saving) return;
    setSaveError(null);
    setSaveSuccess(false);
    setSaving(true);
    if (nickname.trim().length > 200 || color.trim().length > 200 || description.trim().length > 2000 || plateNumber.trim().length > 200) {
      setSaveError(t('garage.edit.invalid'));
      setSaving(false);
      return;
    }
    const trimmedVin = vin.trim();
    if (trimmedVin && !/^[A-HJ-NPR-Z0-9]{17}$/i.test(trimmedVin)) {
      setSaveError(t('garage.edit.invalid'));
      setSaving(false);
      return;
    }
    try {
      const changes: Record<string, string> = {};
      if (nickname.trim() !== (motorcycle?.nickname || '')) changes.nickname = nickname.trim();
      if (color.trim() !== (motorcycle?.color || '')) changes.color = color.trim();
      if (description.trim() !== (motorcycle?.description || '')) changes.description = description.trim();
      if (trimmedVin !== (motorcycle?.vin || '')) changes.vin = trimmedVin;
      if (plateNumber.trim() !== (motorcycle?.plateNumber || '')) changes.plateNumber = plateNumber.trim();

      if (Object.keys(changes).length) await updateMotorcycleProfile(motorcycle.id, motorcycle.revision ?? 1, changes);
      setIsDirty(false);
      setSaveSuccess(true);
    } catch (error: any) {
      if (isMotorcycleRevisionConflict(error)) {
        // Trigger background refresh and leave fields dirty so user doesn't lose them
        void refreshMotorcycle(motorcycle.id).catch(() => undefined);
        setSaveError(t('garage.edit.conflict'));
      } else {
        setSaveError(getApiFailureKind(error) === 'offline' ? t('garage.photo.offline') : t('garage.edit.failed'));
      }
    } finally {
      setSaving(false);
    }
  };

  const getMimeType = (uri: string): 'image/jpeg' | 'image/png' | 'image/webp' | null => {
    const ext = uri.split('.').pop()?.toLowerCase();
    if (ext === 'png') return 'image/png';
    if (ext === 'webp') return 'image/webp';
    if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
    return null;
  };

  const pickImage = async (source: 'camera' | 'library') => {
    if (!requireCapability('canUploadPhoto')) return;
    setPhotoError(null);
    setPhotoSuccess(false);
    try {
      let result;
      if (source === 'camera') {
        if (Platform.OS !== 'web') {
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status !== 'granted') {
            Alert.alert(t('garage.photo.permissionDeniedTitle'), t('garage.photo.cameraPermission'));
            return;
          }
        }
        result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.85 });
      } else {
        if (Platform.OS !== 'web') {
          const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== 'granted') {
            Alert.alert(t('garage.photo.permissionDeniedTitle'), t('garage.photo.libraryPermission'));
            return;
          }
        }
        result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.85 });
      }

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        // Some Android providers omit mimeType; prefer the picker filename
        // (which retains .png/.webp for content:// URIs) before URI fallback.
        const mimeType = asset.mimeType || getMimeType(asset.fileName || asset.uri);
        if (asset.mimeType && !['image/jpeg', 'image/png', 'image/webp'].includes(asset.mimeType)) {
          setPhotoError(t('garage.photo.invalidFormat'));
          return;
        }
        if (!mimeType) {
          setPhotoError(t('garage.photo.invalidFormat'));
          return;
        }
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
          setPhotoError(t('garage.photo.invalidFormat'));
          return;
        }
        if (asset.fileSize && asset.fileSize > 10 * 1024 * 1024) {
          setPhotoError(t('garage.photo.fileTooLarge'));
          return;
        }
        
        const newOpId = `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
        const validMime = mimeType as 'image/jpeg' | 'image/png' | 'image/webp';
        setPhotoFile({
          uri: asset.uri,
          name: asset.fileName || `photo.${mimeType.split('/')[1]}`,
          mimeType: validMime,
          size: asset.fileSize,
          opId: newOpId
        });
      }
    } catch (e: any) {
      setPhotoError(t('garage.photo.uploadFailed'));
    }
  };

  const transformPhoto = async (action: 'rotate' | 'crop') => {
    if (!photoFile || Platform.OS !== 'web') return;
    try {
      const transformed = await transformWebGaragePhoto(photoFile, action);
      if (transformed.size && transformed.size > 10 * 1024 * 1024) {
        URL.revokeObjectURL(transformed.uri);
        setPhotoError(t('garage.photo.fileTooLarge'));
        return;
      }
      setPhotoFile({ ...transformed, opId: `${Date.now()}-${Math.random().toString(36).slice(2, 11)}` });
      setPhotoError(null);
    } catch {
      setPhotoError(t('garage.photo.uploadFailed'));
    }
  };

  const uploadPhoto = async (fileToUpload: NonNullable<typeof photoFile>) => {
    if (!requireCapability('canUploadPhoto')) return;
    if (photoUploading) return;
    setPhotoUploading(true);
    setPhotoError(null);
    try {
      const opId = fileToUpload.opId || `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
      await saveMotorcyclePhoto(motorcycle.id, motorcycle.revision ?? 1, fileToUpload, opId);
      setPhotoFile(null);
      removeOperationId.current = null;
      // Let context re-render the imageUri
      setPhotoSuccess(true);
    } catch (error: unknown) {
      if (isMotorcycleRevisionConflict(error)) {
        void refreshMotorcycle(motorcycle.id).catch(() => undefined);
        setPhotoError(t('garage.edit.conflict'));
      } else {
        setPhotoError(getApiFailureKind(error) === 'offline' ? t('garage.photo.offline') : t('garage.photo.uploadFailed'));
      }
      setPhotoFile(fileToUpload); // Retain file to allow retry
    } finally {
      setPhotoUploading(false);
    }
  };

  const retryUpload = () => {
    if (photoFile) {
      void uploadPhoto(photoFile);
    }
  };

  const handleRemovePhoto = () => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(`${t('garage.photo.removeTitle')}\n\n${t('garage.photo.removeBody')}`)) {
        void executeRemovePhoto();
      }
      return;
    }
    Alert.alert(
      t('garage.photo.removeTitle'),
      t('garage.photo.removeBody'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        { 
          text: t('garage.photo.remove'), 
          style: 'destructive',
          onPress: () => void executeRemovePhoto()
        }
      ]
    );
  };

  const executeRemovePhoto = async () => {
    if (!requireCapability('canUploadPhoto')) return;
    setPhotoUploading(true);
    try {
      const opId = removeOperationId.current ?? `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
      removeOperationId.current = opId;
      await removeMotorcyclePhoto(motorcycle.id, motorcycle.revision ?? 1, opId);
      removeOperationId.current = null;
      setPhotoError(null);
      setPhotoSuccess(true);
    } catch (error: unknown) {
      if (isMotorcycleRevisionConflict(error)) {
        void refreshMotorcycle(motorcycle.id).catch(() => undefined);
        setPhotoError(t('garage.edit.conflict'));
      } else {
        setPhotoError(getApiFailureKind(error) === 'offline' ? t('garage.photo.offline') : t('garage.photo.uploadFailed'));
      }
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleBack = () => {
    if (saving || photoUploading) return;
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({ pathname: '/bike/[id]', params: { id: motorcycle.id } } as never);
    }
  };

  const inputStyle = { backgroundColor: colors.input, borderColor: colors.border };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top, direction: rtl ? 'rtl' : 'ltr' }]}>
      <View style={styles.header}>
        <Pressable testID="close-edit-bike" onPress={handleBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('common.close')}>
          <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={24} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>{t('garage.edit.title')}</Text>
        <View style={{ width: 24 }} />
      </View>

      <KeyboardAwareScrollViewCompat contentContainerStyle={[styles.form, { paddingBottom: insets.bottom + 30 }]} bottomOffset={24}>
        
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground, textAlign: rtl ? 'right' : 'left' }]}>
            {t('catalog.photo')}
          </Text>
          <View style={styles.photoContainer}>
            <MotorcycleImage
              motorcycle={motorcycle}
              metadata={motorcycle.motorcycleImageMetadata}
              draftUri={photoFile?.uri}
              style={[styles.photo, photoFile && { opacity: 0.7 }]}
            />
            
            {photoFile && !photoUploading && (
              <View style={styles.photoPreviewOverlay}>
                <Text style={{ color: colors.foreground, backgroundColor: colors.background, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, overflow: 'hidden', fontWeight: '600', marginBottom: 16 }}>
                  {t('garage.photo.preview')}
                </Text>
                {Platform.OS === 'web' && (
                  <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                    <Pressable accessibilityRole="button" accessibilityLabel={t('garage.photo.rotate')} onPress={() => void transformPhoto('rotate')} style={[styles.photoAction, { backgroundColor: colors.secondary }]}>
                      <Text style={{ color: colors.secondaryForeground }}>{t('garage.photo.rotate')}</Text>
                    </Pressable>
                    <Pressable accessibilityRole="button" accessibilityLabel={t('garage.photo.crop')} onPress={() => void transformPhoto('crop')} style={[styles.photoAction, { backgroundColor: colors.secondary }]}>
                      <Text style={{ color: colors.secondaryForeground }}>{t('garage.photo.crop')}</Text>
                    </Pressable>
                  </View>
                )}
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <Pressable accessibilityRole="button" accessibilityLabel={t('common.cancel')} style={[styles.photoAction, { backgroundColor: colors.secondary, flex: 1, justifyContent: 'center' }]} onPress={() => setPhotoFile(null)}>
                    <Text style={{ color: colors.secondaryForeground, fontWeight: '600' }}>{t('common.cancel')}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={t('garage.photo.confirm')} style={[styles.photoAction, { backgroundColor: colors.primary, flex: 1, justifyContent: 'center' }]} onPress={() => uploadPhoto(photoFile)}>
                    <Text style={{ color: colors.primaryForeground, fontWeight: '600' }}>{t('garage.photo.confirm')}</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {photoUploading && (
              <View style={[styles.photoOverlay, { backgroundColor: colors.overlay }]}>
                <ActivityIndicator color={colors.primaryForeground} size="large" />
                <Text style={{ color: colors.primaryForeground, marginTop: 8, fontWeight: '600' }}>
                  {t('garage.photo.uploading')}
                </Text>
              </View>
            )}
          </View>

          {photoError && (
            <View style={styles.errorContainer}>
              <Text style={{ color: colors.destructive, textAlign: rtl ? 'right' : 'left', fontSize: 13 }}>{photoError}</Text>
              {photoFile && (
                <Pressable accessibilityRole="button" accessibilityLabel={t('garage.photo.retry')} onPress={retryUpload} style={{ marginTop: 8 }}>
                  <Text style={{ color: colors.primary, fontWeight: '600' }}>{t('garage.photo.retry')}</Text>
                </Pressable>
              )}
            </View>
          )}
          {photoSuccess && !photoFile && <Text accessibilityLiveRegion="polite" style={{ color: colors.success }}>{t('garage.photo.uploadSuccess')}</Text>}

          {!photoFile && (
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              {Platform.OS !== 'web' && (
                <Pressable 
                  accessibilityRole="button"
                  accessibilityLabel={t('garage.photo.camera')}
                  accessibilityState={{ disabled: photoUploading }}
                  style={[styles.photoAction, { backgroundColor: colors.primary }]} 
                  onPress={() => pickImage('camera')}
                  disabled={photoUploading}
                >
                  <Feather name="camera" size={16} color={colors.primaryForeground} />
                  <Text style={{ color: colors.primaryForeground, fontWeight: '600', fontSize: 13 }}>{t('garage.photo.camera')}</Text>
                </Pressable>
              )}
              <Pressable 
                accessibilityRole="button"
                accessibilityLabel={t('garage.photo.library')}
                accessibilityState={{ disabled: photoUploading }}
                style={[styles.photoAction, { backgroundColor: Platform.OS === 'web' ? colors.primary : colors.secondary }]} 
                onPress={() => pickImage('library')}
                disabled={photoUploading}
              >
                <Feather name="image" size={16} color={Platform.OS === 'web' ? colors.primaryForeground : colors.secondaryForeground} />
                <Text style={{ color: Platform.OS === 'web' ? colors.primaryForeground : colors.secondaryForeground, fontWeight: '600', fontSize: 13 }}>{t('garage.photo.library')}</Text>
              </Pressable>
              {motorcycle.imagePath && !photoUploading && (
                <Pressable 
                  accessibilityRole="button"
                  accessibilityLabel={t('garage.photo.remove')}
                  style={[styles.photoAction, { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.destructive }]} 
                  onPress={handleRemovePhoto}
                >
                  <Feather name="trash-2" size={16} color={colors.destructive} />
                  <Text style={{ color: colors.destructive, fontWeight: '600', fontSize: 13 }}>{t('garage.photo.remove')}</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <InputField label={t('garage.edit.nickname')} placeholder={t('catalog.nicknamePlaceholder')} value={nickname} onChangeText={setNickname} style={inputStyle} rtl={rtl} colors={colors} />
          <MotorcycleColorPicker testID="edit-color-picker" label={t('garage.edit.color')} value={color} onChange={setColor} />
          <InputField label={t('garage.edit.description')} placeholder={t('catalog.optional')} value={description} onChangeText={setDescription} style={inputStyle} rtl={rtl} colors={colors} multiline />
          <InputField label={t('garage.edit.vin')} placeholder={t('catalog.optional')} value={vin} onChangeText={setVin} style={inputStyle} rtl={rtl} colors={colors} />
          <InputField label={t('garage.edit.plate')} placeholder={t('catalog.optional')} value={plateNumber} onChangeText={setPlateNumber} style={inputStyle} rtl={rtl} colors={colors} />
        </View>

        {saveError && <Text testID="save-bike-feedback" accessibilityRole="alert" style={[styles.error, { color: colors.destructive, textAlign: rtl ? 'right' : 'left' }]}>{saveError}</Text>}
        {saveSuccess && <Text accessibilityLiveRegion="polite" style={{ color: colors.success, textAlign: rtl ? 'right' : 'left' }}>{t('garage.edit.saved')}</Text>}

        <Pressable
          testID="save-bike-edits"
          accessibilityRole="button"
          accessibilityState={{ disabled: !isDirty || saving }}
          accessibilityLabel={saving ? t('garage.edit.saving') : t('garage.edit.save')}
          onPress={handleSave}
          disabled={!isDirty || saving}
          style={[styles.button, { backgroundColor: colors.primary }, (!isDirty || saving) && styles.disabled]}
        >
          {saving ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <Text style={{ color: colors.primaryForeground, fontWeight: '700', fontSize: 16 }}>{t('garage.edit.save')}</Text>
          )}
        </Pressable>
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

function InputField({ label, placeholder, value, onChangeText, style, rtl, colors, multiline }: any) {
  return (
    <View style={styles.choice}>
      <Text style={[styles.label, { color: colors.mutedForeground, textAlign: rtl ? 'right' : 'left' }]}>{label}</Text>
      <View style={[styles.inputContainer, style, multiline && { minHeight: 80, alignItems: 'flex-start', paddingTop: 12 }, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
        <TextInput
          style={[styles.flexInput, multiline && { minHeight: 56, textAlignVertical: 'top' }, { textAlign: rtl ? 'right' : 'left', color: colors.foreground }]}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedForeground}
          value={value}
          onChangeText={onChangeText}
          multiline={multiline}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { height: 58, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { fontWeight: '600', fontSize: 16 },
  form: { paddingHorizontal: 20, gap: 20, paddingTop: 10 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 4 },
  choice: { gap: 8 },
  label: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  inputContainer: { minHeight: 52, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, alignItems: 'center' },
  flexInput: { flex: 1, height: '100%', fontSize: 15 },
  button: { height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  disabled: { opacity: 0.5 },
  error: { fontSize: 13, lineHeight: 19 },
  photoContainer: { width: '100%', aspectRatio: 16/9, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  photo: { width: '100%', height: '100%', resizeMode: 'cover' },
  photoPlaceholder: { width: '100%', height: '100%', borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  photoOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  photoPreviewOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', padding: 16, justifyContent: 'flex-end', alignItems: 'center' },
  photoAction: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, gap: 8 },
  errorContainer: { marginTop: 8, padding: 12, borderRadius: 8, backgroundColor: 'rgba(255,50,50,0.1)' }
});