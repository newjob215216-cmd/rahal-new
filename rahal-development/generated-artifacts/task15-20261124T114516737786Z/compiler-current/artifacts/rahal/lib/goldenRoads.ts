import { customFetch } from '@workspace/api-client-react';
export * from './goldenRoadsModel';
import { normalizeGoldenRoad, type GoldenRoadRegion } from './goldenRoadsModel';

export async function getGoldenRoads(filters: { region?: string; city?: string; governorate?: string; bbox?: string } = {}) {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => { if (value) query.set(key, value); });
  const result = await customFetch<{ roads?: unknown[] }>(`/api/golden-roads?${query.toString()}`, { responseType: 'json' });
  return (result.roads ?? []).map(normalizeGoldenRoad).filter((road): road is NonNullable<ReturnType<typeof normalizeGoldenRoad>> => road !== null);
}
export async function getGoldenRoadRegions() {
  const result = await customFetch<{ regions?: GoldenRoadRegion[] }>('/api/golden-roads/regions', { responseType: 'json' });
  return result.regions ?? [];
}