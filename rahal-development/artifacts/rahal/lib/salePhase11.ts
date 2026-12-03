import type {
  SaleListing,
  SaleListingCreateRequest,
  SaleListingOperationRequest,
  SaleListingSections,
  SaleListingStatus,
} from '@workspace/api-client-react';

export const SALE_SECTION_KEYS = [
  'maintenance',
  'parts',
  'expenses',
  'documents',
  'damageIncidents',
  'health',
  'ownershipHistory',
  'photos',
] as const;

export type SaleSectionKey = typeof SALE_SECTION_KEYS[number];
export type SaleContactMethod = 'NONE' | 'FORM' | 'EMAIL' | 'PHONE';

export type SaleListingSafe = Omit<SaleListing, 'credential' | 'publicCredential'> & {
  credential?: never;
  publicCredential?: never;
};

export function emptySaleSections(): SaleListingSections {
  return {
    maintenance: false,
    parts: false,
    expenses: false,
    documents: false,
    damageIncidents: false,
    health: false,
    ownershipHistory: false,
    photos: false,
    selectedDocumentIds: [],
    selectedPhotoPaths: [],
  };
}

/**
 * Keep the sale client a presentation client. Authoritative mileage, history,
 * maintenance, health, and ownership data are intentionally not accepted.
 */
export function saleRequestAllowlist(input: Record<string, unknown>): Record<string, unknown> {
  const allowed = [
    'operationId',
    'sellerDescription',
    'sellerDisplayName',
    'showSellerName',
    'contactEnabled',
    'contactMethod',
    'contactValue',
    'contactConsent',
    'expiresAt',
    'expectedRevision',
    'sections',
  ] as const;
  return Object.fromEntries(allowed.filter((key) => key in input).map((key) => [key, input[key]]));
}

export function normalizeSaleSections(value?: Partial<SaleListingSections>): SaleListingSections {
  const sections = emptySaleSections();
  for (const key of SALE_SECTION_KEYS) sections[key] = value?.[key] === true;
  sections.selectedDocumentIds = Array.isArray(value?.selectedDocumentIds)
    ? [...new Set(value.selectedDocumentIds.filter((id): id is string => typeof id === 'string' && id.length > 0))].slice(0, 20)
    : [];
  sections.selectedPhotoPaths = Array.isArray(value?.selectedPhotoPaths)
    ? [...new Set(value.selectedPhotoPaths.filter((path): path is string => typeof path === 'string' && path.length > 0))].slice(0, 20)
    : [];
  return sections;
}

export type SaleDraftInput = {
  operationId: string;
  expectedRevision?: number;
  sellerDescription?: string | null;
  sellerDisplayName?: string | null;
  showSellerName?: boolean;
  contactEnabled?: boolean;
  contactMethod?: SaleContactMethod;
  contactValue?: string | null;
  contactConsent?: boolean;
  expiresAt?: string | null;
  sections?: Partial<SaleListingSections>;
};

export type SaleMutationRequest = SaleListingCreateRequest & { expectedRevision?: number };

export function buildSaleMutation(input: SaleDraftInput): SaleMutationRequest {
  const contactEnabled = input.contactEnabled === true;
  const contactValue = typeof input.contactValue === 'string' ? input.contactValue.trim() : '';
  const contactMethod: SaleContactMethod = contactEnabled && input.contactConsent === true && contactValue
    ? (input.contactMethod && input.contactMethod !== 'NONE' ? input.contactMethod : 'FORM')
    : 'NONE';
  const contactAllowed = contactEnabled && input.contactConsent === true && contactValue.length > 0;
  return {
    operationId: input.operationId,
    sellerDescription: input.sellerDescription?.trim() || null,
    sellerDisplayName: input.sellerDisplayName?.trim() || null,
    showSellerName: input.showSellerName === true,
    contactEnabled: contactAllowed,
    contactMethod: contactAllowed ? contactMethod : 'NONE',
    contactValue: contactAllowed ? contactValue : null,
    contactConsent: contactAllowed,
    expiresAt: input.expiresAt ?? null,
    ...(input.expectedRevision !== undefined ? { expectedRevision: input.expectedRevision } : {}),
    sections: normalizeSaleSections(input.sections),
  };
}

/** Never allow one-time credentials into cache, durable state, or query data. */
export function stripSaleCredential<T extends Partial<SaleListing>>(listing: T): Omit<T, 'credential' | 'publicCredential'> {
  const { credential: _credential, publicCredential: _publicCredential, ...safe } = listing;
  return safe;
}

export function sanitizeSaleCache(
  cache: Record<string, Partial<SaleListing> | null>,
): Record<string, Omit<Partial<SaleListing>, 'credential' | 'publicCredential'> | null> {
  return Object.fromEntries(
    Object.entries(cache).map(([motorcycleId, listing]) => [
      motorcycleId,
      listing ? stripSaleCredential(listing) : null,
    ]),
  );
}

export function guardedSaleResult<T extends Partial<SaleListing>>(
  listing: T,
  current: { userId: string | null; generation: number },
  caller: { userId: string | null; generation: number },
): Omit<T, 'credential' | 'publicCredential'> & { credential?: string; publicCredential?: string } {
  const safe = stripSaleCredential(listing);
  if (current.userId !== caller.userId || current.generation !== caller.generation) {
    return { ...safe, credential: undefined, publicCredential: undefined };
  }
  return {
    ...safe,
    credential: typeof listing.credential === 'string' ? listing.credential : undefined,
    publicCredential: typeof listing.publicCredential === 'string' ? listing.publicCredential : undefined,
  };
}

export function guardDisplayedSaleCredential(
  credential: string | null,
  credentialIdentityKey: string | null,
  currentIdentityKey: string,
): string | null {
  if (!credential || !credentialIdentityKey || credentialIdentityKey !== currentIdentityKey) return null;
  return credential;
}

export function saleOperation(operationId: string, expectedRevision = 1): SaleListingOperationRequest {
  return { operationId, expectedRevision };
}

export function statusAllowsEditing(status: SaleListingStatus | undefined): boolean {
  return status === 'DRAFT' || status === 'ACTIVE';
}

export function statusAllowsContact(status: SaleListingStatus | undefined): boolean {
  return status !== 'SOLD';
}

export function statusAllowsTransition(status: SaleListingStatus | undefined, next: SaleListingStatus): boolean {
  if (status === 'DRAFT') return next === 'ACTIVE' || next === 'ARCHIVED';
  if (status === 'ACTIVE') return next === 'SOLD' || next === 'ARCHIVED';
  if (status === 'SOLD') return next === 'ARCHIVED';
  return false;
}

export function isSaleConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'status' in error && Number((error as { status?: unknown }).status) === 409;
}

export function isSaleOffline(error: unknown): boolean {
  return !(typeof error === 'object' && error !== null && 'status' in error);
}