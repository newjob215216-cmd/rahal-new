export type MotorcycleImageIdentity = {
  imageUri?: string;
  configurationId?: string;
  manufacturer: string;
  model: string;
  year: string;
};

export type MotorcycleCatalogImage = {
  imageUrl?: unknown;
  licenseStatus?: unknown;
  sourceId?: unknown;
  sourceUrl?: unknown;
};

export type MotorcycleImageMetadata = {
  configurationId: string;
  manufacturer: string;
  model: string;
  year: string;
  image?: MotorcycleCatalogImage | null;
};

export type MotorcycleImageCandidate =
  | { kind: 'private'; uri: string }
  | { kind: 'catalog'; uri: string }
  | { kind: 'default' };

const isHttps = (value: unknown): value is string => typeof value === 'string' && /^https:\/\/\S+$/i.test(value);

export function verifiedCatalogImage(
  motorcycle: MotorcycleImageIdentity,
  metadata?: MotorcycleImageMetadata | null,
): string | undefined {
  if (!metadata || !motorcycle.configurationId || metadata.configurationId !== motorcycle.configurationId) return undefined;
  if (metadata.manufacturer !== motorcycle.manufacturer || metadata.model !== motorcycle.model || metadata.year !== motorcycle.year) return undefined;
  const image = metadata.image;
  if (
    image?.licenseStatus !== 'LICENSED'
    || typeof image.sourceId !== 'string' || image.sourceId.length === 0
    || !isHttps(image.sourceUrl)
    || !isHttps(image.imageUrl)
  ) return undefined;
  return image.imageUrl;
}

/** Pure, provenance-preserving priority: uploaded private image, licensed model image, neutral default. */
export function resolveMotorcycleImageCandidates(
  motorcycle: MotorcycleImageIdentity,
  metadata?: MotorcycleImageMetadata | null,
  draftUri?: string,
): MotorcycleImageCandidate[] {
  const candidates: MotorcycleImageCandidate[] = [];
  if (draftUri) candidates.push({ kind: 'private', uri: draftUri });
  if (motorcycle.imageUri) candidates.push({ kind: 'private', uri: motorcycle.imageUri });
  const catalogUri = verifiedCatalogImage(motorcycle, metadata);
  if (catalogUri) candidates.push({ kind: 'catalog', uri: catalogUri });
  candidates.push({ kind: 'default' });
  return candidates;
}