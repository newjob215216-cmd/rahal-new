export type MapVisualTheme = 'day' | 'night';

/** Provider-neutral style choices; replace URLs with a RAHAL style later. */
export const MAP_STYLE_URLS: Record<MapVisualTheme, string> = {
  day: 'https://tiles.openfreemap.org/styles/positron',
  night: 'https://tiles.openfreemap.org/styles/dark',
};

export function getMapStyleUrl(theme: MapVisualTheme): string {
  return MAP_STYLE_URLS[theme];
}