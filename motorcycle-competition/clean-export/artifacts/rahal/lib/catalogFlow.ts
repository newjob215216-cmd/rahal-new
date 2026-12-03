export type CatalogSelection = { manufacturer: string; year: string; model: string; variant?: string; market?: string; engineSize?: string; language?: string };
export type TechnicalSelection = CatalogSelection & { variant: string; market: string };
export type CatalogStage = 'manufacturers' | 'years' | 'models' | 'resolve' | 'variants' | 'markets' | 'preview';

export function catalogRequest(stage: CatalogStage, selection: CatalogSelection) {
  const params: Record<string, string | number> = {};
  const legacy = Object.prototype.hasOwnProperty.call(selection, 'variant');
  if (stage !== 'manufacturers') params.manufacturer = selection.manufacturer;
  if (!legacy && (stage === 'resolve' || stage === 'variants' || stage === 'markets' || stage === 'preview')) params.model = selection.model;
  if (legacy && stage !== 'manufacturers' && stage !== 'models') params.model = selection.model;
  if (stage === 'models' && selection.year && !legacy) params.modelYear = Number(selection.year);
  if (['resolve', 'variants', 'markets', 'preview'].includes(stage)) params.modelYear = Number(selection.year);
  if (['markets', 'preview'].includes(stage)) params.variant = selection.variant ?? '';
  if (stage === 'preview') params.market = selection.market ?? '';
  const paths: Record<CatalogStage, string> = {
    manufacturers: '/api/catalog/manufacturers',
    years: '/api/catalog/years',
    models: '/api/catalog/models',
    resolve: '/api/catalog/configurations/resolve',
    variants: '/api/catalog/variants',
    markets: '/api/catalog/markets',
    preview: '/api/catalog/configurations/preview',
  };
  return { path: paths[stage], params };
}

export function selectionTuple(selection: CatalogSelection) {
  if (selection.variant !== undefined || selection.market !== undefined) return [selection.manufacturer, selection.model, selection.year, selection.variant ?? '', selection.market ?? ''].join('|');
  return [selection.manufacturer, selection.year, selection.model].join('|');
}

export function resetSelection(selection: CatalogSelection, changed: 'manufacturer' | 'year' | 'model' | 'variant') {
  if (changed === 'manufacturer') return Object.prototype.hasOwnProperty.call(selection, 'variant')
    ? { ...selection, model: '', year: '', variant: '', market: '' }
    : { ...selection, year: '', model: '' };
  if (changed === 'year') return Object.prototype.hasOwnProperty.call(selection, 'variant')
    ? { ...selection, variant: '', market: '' }
    : { ...selection, model: '' };
  if (changed === 'model') return Object.prototype.hasOwnProperty.call(selection, 'variant')
    ? { ...selection, year: '', variant: '', market: '' }
    : { ...selection };
  if (changed === 'variant') return { ...selection, market: '' };
  return { ...selection };
}

export function isCurrentGeneration(requestGeneration: number, currentGeneration: number) {
  return requestGeneration === currentGeneration;
}

export function parseMileage(value: string) {
  const normalized = value.replace(/,/g, '').trim();
  if (!normalized) return 0;
  const mileage = Number(normalized);
  return Number.isFinite(mileage) && mileage >= 0 ? mileage : null;
}

export function configurationMatchesSelection(configuration: { manufacturer: string; model: string; modelYear: number }, selection: CatalogSelection) {
  return selectionTuple({
    manufacturer: configuration.manufacturer,
    year: String(configuration.modelYear),
    model: configuration.model,
  }) === selectionTuple(selection);
}

export function previewMatchesSelection(configuration: { manufacturer: string; model: string; modelYear: number; engineSize?: string; variant: string; market: string; language?: string }, selection: CatalogSelection) {
  return selectionTuple({ manufacturer: configuration.manufacturer, model: configuration.model, year: String(configuration.modelYear), engineSize: configuration.engineSize, variant: configuration.variant, market: configuration.market, language: configuration.language })
    === selectionTuple(selection);
}

export function candidateLabel(candidate: { variant?: string; market?: string; engineSize?: string; language?: string }) {
  return [candidate.variant, candidate.engineSize, candidate.market, candidate.language]
    .filter((value) => value && value !== 'UNKNOWN').join(' · ') || 'Standard version';
}

export function enqueueGenerationWork<T>(
  queue: Promise<void>, requestGeneration: number, currentGeneration: () => number, work: () => Promise<T>,
) {
  return queue.then(() => {
    if (!isCurrentGeneration(requestGeneration, currentGeneration())) throw new Error('Account changed before queued work started.');
    return work();
  });
}

export function mergeMotorcycles<T extends { id: string }>(current: T[], added: T, selectedId: string | null) {
  return { motorcycles: [...current.filter((bike) => bike.id !== added.id), added], selectedId: selectedId ?? added.id };
}