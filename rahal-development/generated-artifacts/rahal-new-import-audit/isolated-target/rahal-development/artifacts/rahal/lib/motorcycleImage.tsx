import { getCatalogConfiguration } from '@workspace/api-client-react';
import React, { useMemo, useState } from 'react';
import { Image, ImageProps, ImageSourcePropType } from 'react-native';
import type { Motorcycle } from '@/context/GarageContext';
import { resolveMotorcycleImageCandidates, verifiedCatalogImage, type MotorcycleCatalogImage, type MotorcycleImageMetadata, type MotorcycleImageIdentity } from '@/lib/motorcycleImageResolver';
export { resolveMotorcycleImageCandidates, verifiedCatalogImage };
export type { MotorcycleCatalogImage, MotorcycleImageMetadata };

// Keep this asset neutral: it is deliberately not a seeded motorcycle photo.
export const motorcycleDefaultImage = require('../assets/images/rahal-motorcycle-default.jpg') as ImageSourcePropType;
const sourceUri = (source: ImageSourcePropType): string | undefined =>
  typeof source === 'object' && source !== null && !Array.isArray(source) ? source.uri : undefined;

export function motorcycleImageSources(
  motorcycle: MotorcycleImageIdentity,
  metadata?: MotorcycleImageMetadata | null,
  draftUri?: string,
): ImageSourcePropType[] {
  return resolveMotorcycleImageCandidates(motorcycle, metadata, draftUri).map((candidate) =>
    candidate.kind === 'default' ? motorcycleDefaultImage : { uri: candidate.uri });
}

export function useMotorcycleImageSources(
  motorcycle: Pick<Motorcycle, 'imageUri' | 'configurationId' | 'manufacturer' | 'model' | 'year'>,
  metadata?: MotorcycleImageMetadata | null,
  draftUri?: string,
): ImageSourcePropType[] {
  return useMemo(() => motorcycleImageSources(motorcycle, metadata, draftUri), [motorcycle, metadata, draftUri]);
}

export async function loadMotorcycleImageMetadata(motorcycle: Pick<Motorcycle, 'configurationId' | 'manufacturer' | 'model' | 'year'>): Promise<MotorcycleImageMetadata | undefined> {
  if (!motorcycle.configurationId) return undefined;
  const result = await getCatalogConfiguration(motorcycle.configurationId);
  const configuration = result?.configuration;
  if (!configuration || configuration.id !== motorcycle.configurationId
    || configuration.manufacturer !== motorcycle.manufacturer
    || configuration.model !== motorcycle.model
    || String(configuration.modelYear) !== String(motorcycle.year)) return undefined;
  return {
    configurationId: configuration.id,
    manufacturer: configuration.manufacturer,
    model: configuration.model,
    year: String(configuration.modelYear),
    image: result.image as MotorcycleCatalogImage | null | undefined,
  };
}

export function MotorcycleImage({ motorcycle, metadata, draftUri, style, ...props }: ImageProps & {
  motorcycle: Pick<Motorcycle, 'imageUri' | 'configurationId' | 'manufacturer' | 'model' | 'year'>;
  metadata?: MotorcycleImageMetadata | null;
  draftUri?: string;
}) {
  const sources = useMotorcycleImageSources(motorcycle, metadata, draftUri);
  const identity = sources.map((source) => typeof source === 'number' ? String(source) : sourceUri(source) ?? '').join('|');
  const [failures, setFailures] = useState<{ identity: string; urls: string[] }>({ identity, urls: [] });
  // A replaced or removed photo changes the source identity synchronously, so
  // failures of an older photo never hide the new authoritative image.
  const failedUrls = failures.identity === identity ? failures.urls : [];
  const source = sources.find((candidate) => typeof candidate === 'number' || !failedUrls.includes(sourceUri(candidate) ?? '')) ?? motorcycleDefaultImage;
  return (
    <Image
      {...props}
      style={style}
      source={source}
      onError={() => {
        const uri = sourceUri(source);
        if (!uri) return;
        setFailures((current) => ({
          identity,
          urls: [...new Set([...(current.identity === identity ? current.urls : []), uri])],
        }));
      }}
    />
  );
}