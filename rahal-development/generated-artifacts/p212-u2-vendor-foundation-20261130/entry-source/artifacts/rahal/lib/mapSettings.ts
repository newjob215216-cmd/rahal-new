export const MAP_SPEED_MODE_THRESHOLD_KMH = 30;
export const MIN_MAP_SPEED_MODE_THRESHOLD_KMH = 1;
export const MAX_MAP_SPEED_MODE_THRESHOLD_KMH = 250;

export type UnsupportedMapSetting = 'unsupported' | 'unavailable';
export type MapSettings = {
  speedModeThresholdKmh: number;
  traffic: UnsupportedMapSetting;
  voiceGuidance: UnsupportedMapSetting;
  avoidTolls: UnsupportedMapSetting;
  avoidHighways: UnsupportedMapSetting;
  avoidFerries: UnsupportedMapSetting;
};

export const DEFAULT_MAP_SETTINGS: Readonly<MapSettings> = {
  speedModeThresholdKmh: MAP_SPEED_MODE_THRESHOLD_KMH,
  traffic: 'unsupported',
  voiceGuidance: 'unsupported',
  avoidTolls: 'unsupported',
  avoidHighways: 'unsupported',
  avoidFerries: 'unsupported',
};

export function resolveMapSettings(input?: Partial<MapSettings> | null): MapSettings {
  const threshold = input?.speedModeThresholdKmh;
  return {
    ...DEFAULT_MAP_SETTINGS,
    ...input,
    speedModeThresholdKmh: typeof threshold === 'number' && Number.isFinite(threshold)
      ? Math.min(MAX_MAP_SPEED_MODE_THRESHOLD_KMH, Math.max(MIN_MAP_SPEED_MODE_THRESHOLD_KMH, threshold))
      : MAP_SPEED_MODE_THRESHOLD_KMH,
    traffic: 'unsupported', voiceGuidance: 'unsupported', avoidTolls: 'unsupported',
    avoidHighways: 'unsupported', avoidFerries: 'unsupported',
  };
}