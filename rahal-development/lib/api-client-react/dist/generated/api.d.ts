import type { DataTag, DefinedInitialDataOptions, DefinedUseQueryResult, QueryClient, QueryKey, UndefinedInitialDataOptions, UseMutationOptions, UseMutationResult, UseQueryOptions, UseQueryResult } from '@tanstack/react-query';
import type { AcceptSmartScannerUpload201, AccountBootstrapRequest, AccountBootstrapResponse, AccountUsername, AdminAiResponse, AdminAuditLogsPage, AdminDashboard, AdminGaragesPage, AdminIdentity, AdminIdentityVerification, AdminMotorcyclesPage, AdminQrPassportResponse, AdminSubscriptionsPage, AdminSystemHealth, AdminUsersPage, AiCapabilities, AiConversation, AiConversationInput, AiCreditCostsResponse, AiCreditState, AiMediaRequest, AiMediaUnavailableResponse, AiMessage, AiMessageInput, AiReceiptProposalActionResponse, AiReceiptProposalResponse, AiVoiceTranscriptionInput, AiVoiceTranscriptionMultipartInput, AiVoiceTranscriptionResponse, AnalyzeAiVisionImage201, AnalyzeAiVisionImageBody, AttachPrimaryMotorcyclePhotoBody, BillingEntitlements, BillingReadiness, BillingState, CancelAccountDeletion200, CancelAccountDeletionBody, CapabilityNotEnabled, CatalogResolution, CheckUsernameAvailabilityParams, ComponentLifecycleCommand, CreateMotorcycleComponentRequest, CreateMotorcycleResourceBody, DiscoverWorkshopsParams, EvidenceResourceResponse, ExportAccountDeletionData200, ExportAccountDeletionDataParams, GarageAccess, GarageLockedResponse, GarageMutationError, GarageResourceMutationResponse, GetAccountDeletionStatus200, GetAdminAiParams, GetDueMaintenanceParams, GetMaintenanceHistoryParams, GetMaintenanceItemParams, GetMaintenanceOverviewParams, GetMapRouteAliasParams, GetMapRouteParams, GetMotorcycleHealthCategoriesParams, GetMotorcycleHealthExplanationParams, GetMotorcycleHealthHistoryParams, GetMotorcycleHealthParams, GetMotorcycleHistoryParams, GetRideStateParams, GetUpcomingMaintenanceParams, GroundedAiAnswer, HealthCategoriesResponse, HealthExplanation, HealthHistoryResponse, HealthSnapshot, HealthStatus, HistoryCorrectionInput, HistoryError, HistoryEvent, HistoryEventInput, HistoryEventMutationResponse, HistoryPage, HistorySummary, KnowledgeConflictReviewRequest, KnowledgeProfileSourceLinkRequest, KnowledgeProfileStatusRequest, KnowledgeStatusRequest, KnowledgeVerificationRequest, ListAdminAuditLogsParams, ListAdminGaragesParams, ListAdminMotorcyclesParams, ListAdminSubscriptionsParams, ListAdminUsersParams, ListApplicableManufacturerSourcesParams, ListCatalogConfigurationsParams, ListCatalogEngineSizesParams, ListCatalogLanguagesParams, ListCatalogMarketsParams, ListCatalogModelsParams, ListCatalogVariantsParams, ListCatalogYearsParams, ListManufacturerKnowledgeProfilesParams, ListManufacturerSourcesParams, ListNearbyMapPlacesParams, ListPublicGoldenRoadsParams, MaintenanceCompletionRequest, MaintenanceCompletionResponse, MaintenanceHistoryResponse, MaintenanceItem, MaintenanceOverview, ManufacturerChunkCreateRequest, ManufacturerConflictCreateRequest, ManufacturerExtractedChunk, ManufacturerFact, ManufacturerFactConflict, ManufacturerFactCreateRequest, ManufacturerKnowledgeProfile, ManufacturerKnowledgeProfileCreateRequest, ManufacturerKnowledgeProfileEnvelope, ManufacturerKnowledgeProfileListResponse, ManufacturerKnowledgeProfileSource, ManufacturerSource, ManufacturerSourceCreateRequest, ManufacturerSourceListResponse, ManufacturerSourceProvenance, ManufacturerSourceVersion, ManufacturerSourceVersionCreateRequest, MapGeocodeRequest, MapGeocodeResponse, MapMetadata, MapPlacesResponse, MapRouteRequest, MapRouteResponse, MigrateLocalHistoryBody, MileageCorrection, MileageCorrectionRequest, MileageEvent, MileageEventRequest, Motorcycle, MotorcycleCatalogRequest, MotorcycleCatalogRequestInput, MotorcycleComponentCatalogResponse, MotorcycleComponentDetail, MotorcycleComponentMutationResponse, MotorcycleComponentReplacementResponse, MotorcycleComponentsResponse, MotorcycleConfiguration, MotorcycleConfigurationPreview, MotorcycleCreateInput, MotorcycleDeleteInput, MotorcycleOwnershipState, MotorcyclePermanentDeleteInput, MotorcycleUpdateInput, Passport, PassportShareCreateRequest, PassportShareIssued, PassportShareMetadata, PassportSharePatchRequest, PhotoAttachmentResult, PhotoRemovalResult, PreviewCatalogConfigurationParams, PublicGoldenRoadRegionsResponse, PublicGoldenRoadsResponse, PublicMapPlacesResponse, PublicSalePage, PullSyncChangesParams, PurchaseReconciliationResponse, PurchaseRestoreRequest, PurchaseSyncRequest, RecalculateMotorcycleHealthParams, ReceiveAppleBillingNotificationBody, ReceiveGoogleBillingNotificationBody, RecentlyDeletedMotorcycle, RemovePrimaryMotorcyclePhotoBody, ReplaceMotorcycleComponentRequest, RequestAccountDeletion202, RequestAccountDeletion503, RequestAccountDeletionBody, RequestSmartScannerUploadUrl200, ResolveCatalogConfigurationParams, RestoreMotorcycleBody, RetrievalPreviewRequest, RetrievalPreviewResponse, RideStateCommand, RideStateResponse, RideTrashResponse, SaleListing, SaleListingCreateRequest, SaleListingOperationRequest, SaleListingUpdateRequest, SearchMapPlacesParams, SearchPublicMapPlacesParams, SmartScannerConsent, SmartScannerConsentDecision, SyncClearRequest, SyncMutation, SyncMutationResponse, SyncPullResponse, TransferCompleted, TransferConfirmRequest, TransferCredentialCreateRequest, TransferCredentialIssued, TransferCredentialMetadata, TransferCredentialRevokeRequest, TransferCredentialValidateRequest, TransferCredentialValidation, UpdateMotorcycleResourceBody, UploadCompletionRequest, UploadCompletionResponse, UploadUrlRequest, UploadUrlResponse, UsernameAvailability, UsernameUpdateRequest, WorkshopCreateRequest, WorkshopDiscoveryResponse, WorkshopProfile, WorkshopQrIssued, WorkshopQrResolution } from './api.schemas';
import { customFetch } from '../custom-fetch';
import type { ErrorType, BodyType } from '../custom-fetch';
type AwaitedInput<T> = PromiseLike<T> | T;
type Awaited<O> = O extends AwaitedInput<infer T> ? T : never;
type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];
export declare const getGetSmartScannerConsentUrl: () => string;
/**
 * @summary Inspect the authenticated account's receipt extraction permission
 */
export declare const getSmartScannerConsent: (options?: Parameters<typeof customFetch>[1]) => Promise<SmartScannerConsent>;
export declare const getGetSmartScannerConsentQueryKey: () => readonly ["/api/account/consents/smart-scanner"];
export declare const getGetSmartScannerConsentQueryOptions: <TData = Awaited<ReturnType<typeof getSmartScannerConsent>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getSmartScannerConsent>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getSmartScannerConsent>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetSmartScannerConsentQueryResult = NonNullable<Awaited<ReturnType<typeof getSmartScannerConsent>>>;
export type GetSmartScannerConsentQueryError = ErrorType<void>;
export declare function useGetSmartScannerConsent<TData = Awaited<ReturnType<typeof getSmartScannerConsent>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getSmartScannerConsent>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getSmartScannerConsent>>, TError, Awaited<ReturnType<typeof getSmartScannerConsent>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetSmartScannerConsent<TData = Awaited<ReturnType<typeof getSmartScannerConsent>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getSmartScannerConsent>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getSmartScannerConsent>>, TError, Awaited<ReturnType<typeof getSmartScannerConsent>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetSmartScannerConsent<TData = Awaited<ReturnType<typeof getSmartScannerConsent>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getSmartScannerConsent>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getDecideSmartScannerConsentUrl: () => string;
/**
 * No user ID or client Boolean is accepted. Withdrawal serializes with admitted dispatch and cannot recall previously transmitted input.
 * @summary Record an explicit scanner-only decision
 */
export declare const decideSmartScannerConsent: (smartScannerConsentDecision: SmartScannerConsentDecision, options?: Parameters<typeof customFetch>[1]) => Promise<SmartScannerConsent>;
export declare const getDecideSmartScannerConsentMutationKey: () => readonly ["decideSmartScannerConsent"];
export declare const getDecideSmartScannerConsentMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof decideSmartScannerConsent>>, TError, DecideSmartScannerConsentMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof decideSmartScannerConsent>>, TError, DecideSmartScannerConsentMutationVariables, TContext>;
export type DecideSmartScannerConsentMutationResult = NonNullable<Awaited<ReturnType<typeof decideSmartScannerConsent>>>;
export type DecideSmartScannerConsentMutationBody = BodyType<SmartScannerConsentDecision>;
export type DecideSmartScannerConsentMutationError = ErrorType<void>;
export type DecideSmartScannerConsentMutationVariables = {
    data: BodyType<SmartScannerConsentDecision>;
};
/**
* @summary Record an explicit scanner-only decision
*/
export declare const useDecideSmartScannerConsent: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof decideSmartScannerConsent>>, TError, DecideSmartScannerConsentMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof decideSmartScannerConsent>>, TError, DecideSmartScannerConsentMutationVariables, TContext>;
export declare const getRequestSmartScannerUploadUrlUrl: () => string;
/**
 * Returns an authenticated RAHAL upload path, never a provider signed URL. Legacy direct tickets are not upgraded.
 * @summary Admit a receipt upload only with current persisted scanner consent
 */
export declare const requestSmartScannerUploadUrl: (uploadUrlRequest: UploadUrlRequest, options?: Parameters<typeof customFetch>[1]) => Promise<RequestSmartScannerUploadUrl200>;
export declare const getRequestSmartScannerUploadUrlMutationKey: () => readonly ["requestSmartScannerUploadUrl"];
export declare const getRequestSmartScannerUploadUrlMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof requestSmartScannerUploadUrl>>, TError, RequestSmartScannerUploadUrlMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof requestSmartScannerUploadUrl>>, TError, RequestSmartScannerUploadUrlMutationVariables, TContext>;
export type RequestSmartScannerUploadUrlMutationResult = NonNullable<Awaited<ReturnType<typeof requestSmartScannerUploadUrl>>>;
export type RequestSmartScannerUploadUrlMutationBody = BodyType<UploadUrlRequest>;
export type RequestSmartScannerUploadUrlMutationError = ErrorType<void | GarageLockedResponse>;
export type RequestSmartScannerUploadUrlMutationVariables = {
    data: BodyType<UploadUrlRequest>;
};
/**
* @summary Admit a receipt upload only with current persisted scanner consent
*/
export declare const useRequestSmartScannerUploadUrl: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof requestSmartScannerUploadUrl>>, TError, RequestSmartScannerUploadUrlMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof requestSmartScannerUploadUrl>>, TError, RequestSmartScannerUploadUrlMutationVariables, TContext>;
export declare const getAcceptSmartScannerUploadUrl: (claimId: string) => string;
/**
 * Checks account, claim, purpose and consent before reading. Maximum 5 MiB, 30-second operation deadline, no upload retry. Withdrawal waits for admitted bounded uploads. Generic/legacy claims are not accepted.
 * @summary Accept a one-shot scanner image with current persisted consent
 */
export declare const acceptSmartScannerUpload: (claimId: string, acceptSmartScannerUploadBody: Blob, options?: Parameters<typeof customFetch>[1]) => Promise<AcceptSmartScannerUpload201>;
export declare const getAcceptSmartScannerUploadMutationKey: () => readonly ["acceptSmartScannerUpload"];
export declare const getAcceptSmartScannerUploadMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof acceptSmartScannerUpload>>, TError, AcceptSmartScannerUploadMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof acceptSmartScannerUpload>>, TError, AcceptSmartScannerUploadMutationVariables, TContext>;
export type AcceptSmartScannerUploadMutationResult = NonNullable<Awaited<ReturnType<typeof acceptSmartScannerUpload>>>;
export type AcceptSmartScannerUploadMutationBody = BodyType<Blob>;
export type AcceptSmartScannerUploadMutationError = ErrorType<void>;
export type AcceptSmartScannerUploadMutationVariables = {
    claimId: string;
    data: BodyType<Blob>;
};
/**
* @summary Accept a one-shot scanner image with current persisted consent
*/
export declare const useAcceptSmartScannerUpload: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof acceptSmartScannerUpload>>, TError, AcceptSmartScannerUploadMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof acceptSmartScannerUpload>>, TError, AcceptSmartScannerUploadMutationVariables, TContext>;
export declare const getListPublicGoldenRoadsUrl: (params?: ListPublicGoldenRoadsParams) => string;
/**
 * @summary List published, verified motorcycle-accessible golden roads
 */
export declare const listPublicGoldenRoads: (params?: ListPublicGoldenRoadsParams, options?: Parameters<typeof customFetch>[1]) => Promise<PublicGoldenRoadsResponse>;
export declare const getListPublicGoldenRoadsQueryKey: (params?: ListPublicGoldenRoadsParams) => readonly ["/api/golden-roads", ...ListPublicGoldenRoadsParams[]];
export declare const getListPublicGoldenRoadsQueryOptions: <TData = Awaited<ReturnType<typeof listPublicGoldenRoads>>, TError = ErrorType<void>>(params?: ListPublicGoldenRoadsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listPublicGoldenRoads>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listPublicGoldenRoads>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListPublicGoldenRoadsQueryResult = NonNullable<Awaited<ReturnType<typeof listPublicGoldenRoads>>>;
export type ListPublicGoldenRoadsQueryError = ErrorType<void>;
export declare function useListPublicGoldenRoads<TData = Awaited<ReturnType<typeof listPublicGoldenRoads>>, TError = ErrorType<void>>(params: undefined | ListPublicGoldenRoadsParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listPublicGoldenRoads>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listPublicGoldenRoads>>, TError, Awaited<ReturnType<typeof listPublicGoldenRoads>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListPublicGoldenRoads<TData = Awaited<ReturnType<typeof listPublicGoldenRoads>>, TError = ErrorType<void>>(params?: ListPublicGoldenRoadsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listPublicGoldenRoads>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listPublicGoldenRoads>>, TError, Awaited<ReturnType<typeof listPublicGoldenRoads>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListPublicGoldenRoads<TData = Awaited<ReturnType<typeof listPublicGoldenRoads>>, TError = ErrorType<void>>(params?: ListPublicGoldenRoadsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listPublicGoldenRoads>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListPublicGoldenRoadRegionsUrl: () => string;
/**
 * @summary List golden road region coverage
 */
export declare const listPublicGoldenRoadRegions: (options?: Parameters<typeof customFetch>[1]) => Promise<PublicGoldenRoadRegionsResponse>;
export declare const getListPublicGoldenRoadRegionsQueryKey: () => readonly ["/api/golden-roads/regions"];
export declare const getListPublicGoldenRoadRegionsQueryOptions: <TData = Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListPublicGoldenRoadRegionsQueryResult = NonNullable<Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>>;
export type ListPublicGoldenRoadRegionsQueryError = ErrorType<void>;
export declare function useListPublicGoldenRoadRegions<TData = Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>, TError, Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListPublicGoldenRoadRegions<TData = Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>, TError, Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListPublicGoldenRoadRegions<TData = Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listPublicGoldenRoadRegions>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetAdminIdentityUrl: () => string;
export declare const getAdminIdentity: (options?: Parameters<typeof customFetch>[1]) => Promise<AdminIdentity>;
export declare const getGetAdminIdentityQueryKey: () => readonly ["/api/admin/me"];
export declare const getGetAdminIdentityQueryOptions: <TData = Awaited<ReturnType<typeof getAdminIdentity>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminIdentity>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAdminIdentity>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetAdminIdentityQueryResult = NonNullable<Awaited<ReturnType<typeof getAdminIdentity>>>;
export type GetAdminIdentityQueryError = ErrorType<void>;
export declare function useGetAdminIdentity<TData = Awaited<ReturnType<typeof getAdminIdentity>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminIdentity>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getAdminIdentity>>, TError, Awaited<ReturnType<typeof getAdminIdentity>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAdminIdentity<TData = Awaited<ReturnType<typeof getAdminIdentity>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminIdentity>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getAdminIdentity>>, TError, Awaited<ReturnType<typeof getAdminIdentity>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAdminIdentity<TData = Awaited<ReturnType<typeof getAdminIdentity>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminIdentity>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getVerifyAdminIdentityUrl: () => string;
/**
 * @summary Verify the current administrator identity and authority
 */
export declare const verifyAdminIdentity: (options?: Parameters<typeof customFetch>[1]) => Promise<AdminIdentityVerification>;
export declare const getVerifyAdminIdentityMutationKey: () => readonly ["verifyAdminIdentity"];
export declare const getVerifyAdminIdentityMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof verifyAdminIdentity>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof verifyAdminIdentity>>, TError, void, TContext>;
export type VerifyAdminIdentityMutationResult = NonNullable<Awaited<ReturnType<typeof verifyAdminIdentity>>>;
export type VerifyAdminIdentityMutationError = ErrorType<void>;
/**
* @summary Verify the current administrator identity and authority
*/
export declare const useVerifyAdminIdentity: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof verifyAdminIdentity>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof verifyAdminIdentity>>, TError, void, TContext>;
export declare const getGetAdminDashboardUrl: () => string;
export declare const getAdminDashboard: (options?: Parameters<typeof customFetch>[1]) => Promise<AdminDashboard>;
export declare const getGetAdminDashboardQueryKey: () => readonly ["/api/admin/dashboard"];
export declare const getGetAdminDashboardQueryOptions: <TData = Awaited<ReturnType<typeof getAdminDashboard>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminDashboard>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAdminDashboard>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetAdminDashboardQueryResult = NonNullable<Awaited<ReturnType<typeof getAdminDashboard>>>;
export type GetAdminDashboardQueryError = ErrorType<void>;
export declare function useGetAdminDashboard<TData = Awaited<ReturnType<typeof getAdminDashboard>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminDashboard>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getAdminDashboard>>, TError, Awaited<ReturnType<typeof getAdminDashboard>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAdminDashboard<TData = Awaited<ReturnType<typeof getAdminDashboard>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminDashboard>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getAdminDashboard>>, TError, Awaited<ReturnType<typeof getAdminDashboard>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAdminDashboard<TData = Awaited<ReturnType<typeof getAdminDashboard>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminDashboard>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListAdminUsersUrl: (params?: ListAdminUsersParams) => string;
export declare const listAdminUsers: (params?: ListAdminUsersParams, options?: Parameters<typeof customFetch>[1]) => Promise<AdminUsersPage>;
export declare const getListAdminUsersQueryKey: (params?: ListAdminUsersParams) => readonly ["/api/admin/users", ...ListAdminUsersParams[]];
export declare const getListAdminUsersQueryOptions: <TData = Awaited<ReturnType<typeof listAdminUsers>>, TError = ErrorType<void>>(params?: ListAdminUsersParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminUsers>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listAdminUsers>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListAdminUsersQueryResult = NonNullable<Awaited<ReturnType<typeof listAdminUsers>>>;
export type ListAdminUsersQueryError = ErrorType<void>;
export declare function useListAdminUsers<TData = Awaited<ReturnType<typeof listAdminUsers>>, TError = ErrorType<void>>(params: undefined | ListAdminUsersParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminUsers>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listAdminUsers>>, TError, Awaited<ReturnType<typeof listAdminUsers>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAdminUsers<TData = Awaited<ReturnType<typeof listAdminUsers>>, TError = ErrorType<void>>(params?: ListAdminUsersParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminUsers>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listAdminUsers>>, TError, Awaited<ReturnType<typeof listAdminUsers>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAdminUsers<TData = Awaited<ReturnType<typeof listAdminUsers>>, TError = ErrorType<void>>(params?: ListAdminUsersParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminUsers>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListAdminMotorcyclesUrl: (params?: ListAdminMotorcyclesParams) => string;
export declare const listAdminMotorcycles: (params?: ListAdminMotorcyclesParams, options?: Parameters<typeof customFetch>[1]) => Promise<AdminMotorcyclesPage>;
export declare const getListAdminMotorcyclesQueryKey: (params?: ListAdminMotorcyclesParams) => readonly ["/api/admin/motorcycles", ...ListAdminMotorcyclesParams[]];
export declare const getListAdminMotorcyclesQueryOptions: <TData = Awaited<ReturnType<typeof listAdminMotorcycles>>, TError = ErrorType<void>>(params?: ListAdminMotorcyclesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminMotorcycles>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listAdminMotorcycles>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListAdminMotorcyclesQueryResult = NonNullable<Awaited<ReturnType<typeof listAdminMotorcycles>>>;
export type ListAdminMotorcyclesQueryError = ErrorType<void>;
export declare function useListAdminMotorcycles<TData = Awaited<ReturnType<typeof listAdminMotorcycles>>, TError = ErrorType<void>>(params: undefined | ListAdminMotorcyclesParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminMotorcycles>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listAdminMotorcycles>>, TError, Awaited<ReturnType<typeof listAdminMotorcycles>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAdminMotorcycles<TData = Awaited<ReturnType<typeof listAdminMotorcycles>>, TError = ErrorType<void>>(params?: ListAdminMotorcyclesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminMotorcycles>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listAdminMotorcycles>>, TError, Awaited<ReturnType<typeof listAdminMotorcycles>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAdminMotorcycles<TData = Awaited<ReturnType<typeof listAdminMotorcycles>>, TError = ErrorType<void>>(params?: ListAdminMotorcyclesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminMotorcycles>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListAdminGaragesUrl: (params?: ListAdminGaragesParams) => string;
export declare const listAdminGarages: (params?: ListAdminGaragesParams, options?: Parameters<typeof customFetch>[1]) => Promise<AdminGaragesPage>;
export declare const getListAdminGaragesQueryKey: (params?: ListAdminGaragesParams) => readonly ["/api/admin/garages", ...ListAdminGaragesParams[]];
export declare const getListAdminGaragesQueryOptions: <TData = Awaited<ReturnType<typeof listAdminGarages>>, TError = ErrorType<void>>(params?: ListAdminGaragesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminGarages>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listAdminGarages>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListAdminGaragesQueryResult = NonNullable<Awaited<ReturnType<typeof listAdminGarages>>>;
export type ListAdminGaragesQueryError = ErrorType<void>;
export declare function useListAdminGarages<TData = Awaited<ReturnType<typeof listAdminGarages>>, TError = ErrorType<void>>(params: undefined | ListAdminGaragesParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminGarages>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listAdminGarages>>, TError, Awaited<ReturnType<typeof listAdminGarages>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAdminGarages<TData = Awaited<ReturnType<typeof listAdminGarages>>, TError = ErrorType<void>>(params?: ListAdminGaragesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminGarages>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listAdminGarages>>, TError, Awaited<ReturnType<typeof listAdminGarages>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAdminGarages<TData = Awaited<ReturnType<typeof listAdminGarages>>, TError = ErrorType<void>>(params?: ListAdminGaragesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminGarages>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListAdminSubscriptionsUrl: (params?: ListAdminSubscriptionsParams) => string;
export declare const listAdminSubscriptions: (params?: ListAdminSubscriptionsParams, options?: Parameters<typeof customFetch>[1]) => Promise<AdminSubscriptionsPage>;
export declare const getListAdminSubscriptionsQueryKey: (params?: ListAdminSubscriptionsParams) => readonly ["/api/admin/subscriptions", ...ListAdminSubscriptionsParams[]];
export declare const getListAdminSubscriptionsQueryOptions: <TData = Awaited<ReturnType<typeof listAdminSubscriptions>>, TError = ErrorType<void>>(params?: ListAdminSubscriptionsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminSubscriptions>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listAdminSubscriptions>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListAdminSubscriptionsQueryResult = NonNullable<Awaited<ReturnType<typeof listAdminSubscriptions>>>;
export type ListAdminSubscriptionsQueryError = ErrorType<void>;
export declare function useListAdminSubscriptions<TData = Awaited<ReturnType<typeof listAdminSubscriptions>>, TError = ErrorType<void>>(params: undefined | ListAdminSubscriptionsParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminSubscriptions>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listAdminSubscriptions>>, TError, Awaited<ReturnType<typeof listAdminSubscriptions>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAdminSubscriptions<TData = Awaited<ReturnType<typeof listAdminSubscriptions>>, TError = ErrorType<void>>(params?: ListAdminSubscriptionsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminSubscriptions>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listAdminSubscriptions>>, TError, Awaited<ReturnType<typeof listAdminSubscriptions>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAdminSubscriptions<TData = Awaited<ReturnType<typeof listAdminSubscriptions>>, TError = ErrorType<void>>(params?: ListAdminSubscriptionsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminSubscriptions>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetAdminAiUrl: (params?: GetAdminAiParams) => string;
export declare const getAdminAi: (params?: GetAdminAiParams, options?: Parameters<typeof customFetch>[1]) => Promise<AdminAiResponse>;
export declare const getGetAdminAiQueryKey: (params?: GetAdminAiParams) => readonly ["/api/admin/ai", ...GetAdminAiParams[]];
export declare const getGetAdminAiQueryOptions: <TData = Awaited<ReturnType<typeof getAdminAi>>, TError = ErrorType<void>>(params?: GetAdminAiParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminAi>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAdminAi>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetAdminAiQueryResult = NonNullable<Awaited<ReturnType<typeof getAdminAi>>>;
export type GetAdminAiQueryError = ErrorType<void>;
export declare function useGetAdminAi<TData = Awaited<ReturnType<typeof getAdminAi>>, TError = ErrorType<void>>(params: undefined | GetAdminAiParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminAi>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getAdminAi>>, TError, Awaited<ReturnType<typeof getAdminAi>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAdminAi<TData = Awaited<ReturnType<typeof getAdminAi>>, TError = ErrorType<void>>(params?: GetAdminAiParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminAi>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getAdminAi>>, TError, Awaited<ReturnType<typeof getAdminAi>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAdminAi<TData = Awaited<ReturnType<typeof getAdminAi>>, TError = ErrorType<void>>(params?: GetAdminAiParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminAi>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetAdminQrPassportUrl: () => string;
export declare const getAdminQrPassport: (options?: Parameters<typeof customFetch>[1]) => Promise<AdminQrPassportResponse>;
export declare const getGetAdminQrPassportQueryKey: () => readonly ["/api/admin/qr-passport"];
export declare const getGetAdminQrPassportQueryOptions: <TData = Awaited<ReturnType<typeof getAdminQrPassport>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminQrPassport>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAdminQrPassport>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetAdminQrPassportQueryResult = NonNullable<Awaited<ReturnType<typeof getAdminQrPassport>>>;
export type GetAdminQrPassportQueryError = ErrorType<void>;
export declare function useGetAdminQrPassport<TData = Awaited<ReturnType<typeof getAdminQrPassport>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminQrPassport>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getAdminQrPassport>>, TError, Awaited<ReturnType<typeof getAdminQrPassport>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAdminQrPassport<TData = Awaited<ReturnType<typeof getAdminQrPassport>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminQrPassport>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getAdminQrPassport>>, TError, Awaited<ReturnType<typeof getAdminQrPassport>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAdminQrPassport<TData = Awaited<ReturnType<typeof getAdminQrPassport>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminQrPassport>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetAdminSystemHealthUrl: () => string;
export declare const getAdminSystemHealth: (options?: Parameters<typeof customFetch>[1]) => Promise<AdminSystemHealth>;
export declare const getGetAdminSystemHealthQueryKey: () => readonly ["/api/admin/system-health"];
export declare const getGetAdminSystemHealthQueryOptions: <TData = Awaited<ReturnType<typeof getAdminSystemHealth>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminSystemHealth>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAdminSystemHealth>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetAdminSystemHealthQueryResult = NonNullable<Awaited<ReturnType<typeof getAdminSystemHealth>>>;
export type GetAdminSystemHealthQueryError = ErrorType<void>;
export declare function useGetAdminSystemHealth<TData = Awaited<ReturnType<typeof getAdminSystemHealth>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminSystemHealth>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getAdminSystemHealth>>, TError, Awaited<ReturnType<typeof getAdminSystemHealth>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAdminSystemHealth<TData = Awaited<ReturnType<typeof getAdminSystemHealth>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminSystemHealth>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getAdminSystemHealth>>, TError, Awaited<ReturnType<typeof getAdminSystemHealth>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAdminSystemHealth<TData = Awaited<ReturnType<typeof getAdminSystemHealth>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAdminSystemHealth>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListAdminAuditLogsUrl: (params?: ListAdminAuditLogsParams) => string;
export declare const listAdminAuditLogs: (params?: ListAdminAuditLogsParams, options?: Parameters<typeof customFetch>[1]) => Promise<AdminAuditLogsPage>;
export declare const getListAdminAuditLogsQueryKey: (params?: ListAdminAuditLogsParams) => readonly ["/api/admin/audit-logs", ...ListAdminAuditLogsParams[]];
export declare const getListAdminAuditLogsQueryOptions: <TData = Awaited<ReturnType<typeof listAdminAuditLogs>>, TError = ErrorType<void>>(params?: ListAdminAuditLogsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminAuditLogs>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listAdminAuditLogs>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListAdminAuditLogsQueryResult = NonNullable<Awaited<ReturnType<typeof listAdminAuditLogs>>>;
export type ListAdminAuditLogsQueryError = ErrorType<void>;
export declare function useListAdminAuditLogs<TData = Awaited<ReturnType<typeof listAdminAuditLogs>>, TError = ErrorType<void>>(params: undefined | ListAdminAuditLogsParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminAuditLogs>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listAdminAuditLogs>>, TError, Awaited<ReturnType<typeof listAdminAuditLogs>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAdminAuditLogs<TData = Awaited<ReturnType<typeof listAdminAuditLogs>>, TError = ErrorType<void>>(params?: ListAdminAuditLogsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminAuditLogs>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listAdminAuditLogs>>, TError, Awaited<ReturnType<typeof listAdminAuditLogs>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAdminAuditLogs<TData = Awaited<ReturnType<typeof listAdminAuditLogs>>, TError = ErrorType<void>>(params?: ListAdminAuditLogsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAdminAuditLogs>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getPullSyncChangesUrl: (params?: PullSyncChangesParams) => string;
export declare const pullSyncChanges: (params?: PullSyncChangesParams, options?: Parameters<typeof customFetch>[1]) => Promise<SyncPullResponse>;
export declare const getPullSyncChangesQueryKey: (params?: PullSyncChangesParams) => readonly ["/api/sync/pull", ...PullSyncChangesParams[]];
export declare const getPullSyncChangesQueryOptions: <TData = Awaited<ReturnType<typeof pullSyncChanges>>, TError = ErrorType<void>>(params?: PullSyncChangesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof pullSyncChanges>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof pullSyncChanges>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type PullSyncChangesQueryResult = NonNullable<Awaited<ReturnType<typeof pullSyncChanges>>>;
export type PullSyncChangesQueryError = ErrorType<void>;
export declare function usePullSyncChanges<TData = Awaited<ReturnType<typeof pullSyncChanges>>, TError = ErrorType<void>>(params: undefined | PullSyncChangesParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof pullSyncChanges>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof pullSyncChanges>>, TError, Awaited<ReturnType<typeof pullSyncChanges>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function usePullSyncChanges<TData = Awaited<ReturnType<typeof pullSyncChanges>>, TError = ErrorType<void>>(params?: PullSyncChangesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof pullSyncChanges>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof pullSyncChanges>>, TError, Awaited<ReturnType<typeof pullSyncChanges>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function usePullSyncChanges<TData = Awaited<ReturnType<typeof pullSyncChanges>>, TError = ErrorType<void>>(params?: PullSyncChangesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof pullSyncChanges>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getReplaySyncMutationUrl: () => string;
export declare const replaySyncMutation: (syncMutation: SyncMutation, options?: Parameters<typeof customFetch>[1]) => Promise<SyncMutationResponse>;
export declare const getReplaySyncMutationMutationKey: () => readonly ["replaySyncMutation"];
export declare const getReplaySyncMutationMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof replaySyncMutation>>, TError, ReplaySyncMutationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof replaySyncMutation>>, TError, ReplaySyncMutationMutationVariables, TContext>;
export type ReplaySyncMutationMutationResult = NonNullable<Awaited<ReturnType<typeof replaySyncMutation>>>;
export type ReplaySyncMutationMutationBody = BodyType<SyncMutation>;
export type ReplaySyncMutationMutationError = ErrorType<void>;
export type ReplaySyncMutationMutationVariables = {
    data: BodyType<SyncMutation>;
};
export declare const useReplaySyncMutation: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof replaySyncMutation>>, TError, ReplaySyncMutationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof replaySyncMutation>>, TError, ReplaySyncMutationMutationVariables, TContext>;
export declare const getClearSynchronizedGarageUrl: () => string;
export declare const clearSynchronizedGarage: (syncClearRequest: SyncClearRequest, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getClearSynchronizedGarageMutationKey: () => readonly ["clearSynchronizedGarage"];
export declare const getClearSynchronizedGarageMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof clearSynchronizedGarage>>, TError, ClearSynchronizedGarageMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof clearSynchronizedGarage>>, TError, ClearSynchronizedGarageMutationVariables, TContext>;
export type ClearSynchronizedGarageMutationResult = NonNullable<Awaited<ReturnType<typeof clearSynchronizedGarage>>>;
export type ClearSynchronizedGarageMutationBody = BodyType<SyncClearRequest>;
export type ClearSynchronizedGarageMutationError = ErrorType<void>;
export type ClearSynchronizedGarageMutationVariables = {
    data: BodyType<SyncClearRequest>;
};
export declare const useClearSynchronizedGarage: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof clearSynchronizedGarage>>, TError, ClearSynchronizedGarageMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof clearSynchronizedGarage>>, TError, ClearSynchronizedGarageMutationVariables, TContext>;
export declare const getGetRideStateUrl: (params?: GetRideStateParams) => string;
/**
 * @summary Reconcile an owner-scoped ride journal after offline replay or discard recovery
 */
export declare const getRideState: (params?: GetRideStateParams, options?: Parameters<typeof customFetch>[1]) => Promise<RideStateResponse>;
export declare const getGetRideStateQueryKey: (params?: GetRideStateParams) => readonly ["/api/ride/state", ...GetRideStateParams[]];
export declare const getGetRideStateQueryOptions: <TData = Awaited<ReturnType<typeof getRideState>>, TError = ErrorType<void>>(params?: GetRideStateParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getRideState>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getRideState>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetRideStateQueryResult = NonNullable<Awaited<ReturnType<typeof getRideState>>>;
export type GetRideStateQueryError = ErrorType<void>;
export declare function useGetRideState<TData = Awaited<ReturnType<typeof getRideState>>, TError = ErrorType<void>>(params: undefined | GetRideStateParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getRideState>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getRideState>>, TError, Awaited<ReturnType<typeof getRideState>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetRideState<TData = Awaited<ReturnType<typeof getRideState>>, TError = ErrorType<void>>(params?: GetRideStateParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getRideState>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getRideState>>, TError, Awaited<ReturnType<typeof getRideState>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetRideState<TData = Awaited<ReturnType<typeof getRideState>>, TError = ErrorType<void>>(params?: GetRideStateParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getRideState>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getMutateRideStateUrl: () => string;
/**
 * @summary Apply an authenticated, replay-safe ride lifecycle command, including Ride Trash restore
 */
export declare const mutateRideState: (rideStateCommand: RideStateCommand, options?: Parameters<typeof customFetch>[1]) => Promise<RideStateResponse>;
export declare const getMutateRideStateMutationKey: () => readonly ["mutateRideState"];
export declare const getMutateRideStateMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof mutateRideState>>, TError, MutateRideStateMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof mutateRideState>>, TError, MutateRideStateMutationVariables, TContext>;
export type MutateRideStateMutationResult = NonNullable<Awaited<ReturnType<typeof mutateRideState>>>;
export type MutateRideStateMutationBody = BodyType<RideStateCommand>;
export type MutateRideStateMutationError = ErrorType<void>;
export type MutateRideStateMutationVariables = {
    data: BodyType<RideStateCommand>;
};
/**
* @summary Apply an authenticated, replay-safe ride lifecycle command, including Ride Trash restore
*/
export declare const useMutateRideState: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof mutateRideState>>, TError, MutateRideStateMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof mutateRideState>>, TError, MutateRideStateMutationVariables, TContext>;
export declare const getGetRideTrashUrl: () => string;
/**
 * Lists only unexpired soft-deleted discarded sessions. Route geometry and device metadata are never returned.
 * @summary List unexpired discarded Ride sessions for the authenticated owner
 */
export declare const getRideTrash: (options?: Parameters<typeof customFetch>[1]) => Promise<RideTrashResponse>;
export declare const getGetRideTrashQueryKey: () => readonly ["/api/ride/trash"];
export declare const getGetRideTrashQueryOptions: <TData = Awaited<ReturnType<typeof getRideTrash>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getRideTrash>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getRideTrash>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetRideTrashQueryResult = NonNullable<Awaited<ReturnType<typeof getRideTrash>>>;
export type GetRideTrashQueryError = ErrorType<void>;
export declare function useGetRideTrash<TData = Awaited<ReturnType<typeof getRideTrash>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getRideTrash>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getRideTrash>>, TError, Awaited<ReturnType<typeof getRideTrash>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetRideTrash<TData = Awaited<ReturnType<typeof getRideTrash>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getRideTrash>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getRideTrash>>, TError, Awaited<ReturnType<typeof getRideTrash>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetRideTrash<TData = Awaited<ReturnType<typeof getRideTrash>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getRideTrash>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getHealthCheckUrl: () => string;
/**
 * Returns server health status
 * @summary Health check
 */
export declare const healthCheck: (options?: Parameters<typeof customFetch>[1]) => Promise<HealthStatus>;
export declare const getHealthCheckQueryKey: () => readonly ["/api/healthz"];
export declare const getHealthCheckQueryOptions: <TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type HealthCheckQueryResult = NonNullable<Awaited<ReturnType<typeof healthCheck>>>;
export type HealthCheckQueryError = ErrorType<unknown>;
export declare function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof healthCheck>>, TError, Awaited<ReturnType<typeof healthCheck>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof healthCheck>>, TError, Awaited<ReturnType<typeof healthCheck>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useHealthCheck<TData = Awaited<ReturnType<typeof healthCheck>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof healthCheck>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getBootstrapAccountUrl: () => string;
/**
 * @summary Create or update the authenticated user's account record
 */
export declare const bootstrapAccount: (accountBootstrapRequest: AccountBootstrapRequest, options?: Parameters<typeof customFetch>[1]) => Promise<AccountBootstrapResponse>;
export declare const getBootstrapAccountMutationKey: () => readonly ["bootstrapAccount"];
export declare const getBootstrapAccountMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof bootstrapAccount>>, TError, BootstrapAccountMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof bootstrapAccount>>, TError, BootstrapAccountMutationVariables, TContext>;
export type BootstrapAccountMutationResult = NonNullable<Awaited<ReturnType<typeof bootstrapAccount>>>;
export type BootstrapAccountMutationBody = BodyType<AccountBootstrapRequest>;
export type BootstrapAccountMutationError = ErrorType<void | GarageLockedResponse>;
export type BootstrapAccountMutationVariables = {
    data: BodyType<AccountBootstrapRequest>;
};
/**
* @summary Create or update the authenticated user's account record
*/
export declare const useBootstrapAccount: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof bootstrapAccount>>, TError, BootstrapAccountMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof bootstrapAccount>>, TError, BootstrapAccountMutationVariables, TContext>;
export declare const getCheckUsernameAvailabilityUrl: (params: CheckUsernameAvailabilityParams) => string;
/**
 * @summary Check whether an authenticated account may use a public username
 */
export declare const checkUsernameAvailability: (params: CheckUsernameAvailabilityParams, options?: Parameters<typeof customFetch>[1]) => Promise<UsernameAvailability>;
export declare const getCheckUsernameAvailabilityQueryKey: (params?: CheckUsernameAvailabilityParams) => readonly ["/api/account/username/availability", ...CheckUsernameAvailabilityParams[]];
export declare const getCheckUsernameAvailabilityQueryOptions: <TData = Awaited<ReturnType<typeof checkUsernameAvailability>>, TError = ErrorType<void>>(params: CheckUsernameAvailabilityParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof checkUsernameAvailability>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof checkUsernameAvailability>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type CheckUsernameAvailabilityQueryResult = NonNullable<Awaited<ReturnType<typeof checkUsernameAvailability>>>;
export type CheckUsernameAvailabilityQueryError = ErrorType<void>;
export declare function useCheckUsernameAvailability<TData = Awaited<ReturnType<typeof checkUsernameAvailability>>, TError = ErrorType<void>>(params: CheckUsernameAvailabilityParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof checkUsernameAvailability>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof checkUsernameAvailability>>, TError, Awaited<ReturnType<typeof checkUsernameAvailability>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useCheckUsernameAvailability<TData = Awaited<ReturnType<typeof checkUsernameAvailability>>, TError = ErrorType<void>>(params: CheckUsernameAvailabilityParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof checkUsernameAvailability>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof checkUsernameAvailability>>, TError, Awaited<ReturnType<typeof checkUsernameAvailability>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useCheckUsernameAvailability<TData = Awaited<ReturnType<typeof checkUsernameAvailability>>, TError = ErrorType<void>>(params: CheckUsernameAvailabilityParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof checkUsernameAvailability>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getSetAccountUsernameUrl: () => string;
/**
 * @summary Create or change the authenticated account's optional public username
 */
export declare const setAccountUsername: (usernameUpdateRequest: UsernameUpdateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<AccountUsername>;
export declare const getSetAccountUsernameMutationKey: () => readonly ["setAccountUsername"];
export declare const getSetAccountUsernameMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof setAccountUsername>>, TError, SetAccountUsernameMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof setAccountUsername>>, TError, SetAccountUsernameMutationVariables, TContext>;
export type SetAccountUsernameMutationResult = NonNullable<Awaited<ReturnType<typeof setAccountUsername>>>;
export type SetAccountUsernameMutationBody = BodyType<UsernameUpdateRequest>;
export type SetAccountUsernameMutationError = ErrorType<void>;
export type SetAccountUsernameMutationVariables = {
    data: BodyType<UsernameUpdateRequest>;
};
/**
* @summary Create or change the authenticated account's optional public username
*/
export declare const useSetAccountUsername: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof setAccountUsername>>, TError, SetAccountUsernameMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof setAccountUsername>>, TError, SetAccountUsernameMutationVariables, TContext>;
export declare const getDeleteAccountUrl: () => string;
/**
 * @deprecated
 * @summary Disabled legacy cascade; use the confirmed deletion-request lifecycle
 */
export declare const deleteAccount: (options?: Parameters<typeof customFetch>[1]) => Promise<unknown>;
export declare const getDeleteAccountMutationKey: () => readonly ["deleteAccount"];
export declare const getDeleteAccountMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteAccount>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof deleteAccount>>, TError, void, TContext>;
export type DeleteAccountMutationResult = NonNullable<Awaited<ReturnType<typeof deleteAccount>>>;
export type DeleteAccountMutationError = ErrorType<void>;
/**
* @deprecated
* @summary Disabled legacy cascade; use the confirmed deletion-request lifecycle
*/
export declare const useDeleteAccount: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteAccount>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof deleteAccount>>, TError, void, TContext>;
export declare const getGetAccountDeletionStatusUrl: () => string;
/**
 * @summary Read only the authenticated account's durable deletion status
 */
export declare const getAccountDeletionStatus: (options?: Parameters<typeof customFetch>[1]) => Promise<GetAccountDeletionStatus200>;
export declare const getGetAccountDeletionStatusQueryKey: () => readonly ["/api/account/deletion"];
export declare const getGetAccountDeletionStatusQueryOptions: <TData = Awaited<ReturnType<typeof getAccountDeletionStatus>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAccountDeletionStatus>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAccountDeletionStatus>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetAccountDeletionStatusQueryResult = NonNullable<Awaited<ReturnType<typeof getAccountDeletionStatus>>>;
export type GetAccountDeletionStatusQueryError = ErrorType<void>;
export declare function useGetAccountDeletionStatus<TData = Awaited<ReturnType<typeof getAccountDeletionStatus>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAccountDeletionStatus>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getAccountDeletionStatus>>, TError, Awaited<ReturnType<typeof getAccountDeletionStatus>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAccountDeletionStatus<TData = Awaited<ReturnType<typeof getAccountDeletionStatus>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAccountDeletionStatus>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getAccountDeletionStatus>>, TError, Awaited<ReturnType<typeof getAccountDeletionStatus>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAccountDeletionStatus<TData = Awaited<ReturnType<typeof getAccountDeletionStatus>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAccountDeletionStatus>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getRequestAccountDeletionUrl: () => string;
/**
 * @summary Accept this account's deletion request and begin session revocation
 */
export declare const requestAccountDeletion: (requestAccountDeletionBody: RequestAccountDeletionBody, options?: Parameters<typeof customFetch>[1]) => Promise<RequestAccountDeletion202>;
export declare const getRequestAccountDeletionMutationKey: () => readonly ["requestAccountDeletion"];
export declare const getRequestAccountDeletionMutationOptions: <TError = ErrorType<void | RequestAccountDeletion503>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof requestAccountDeletion>>, TError, RequestAccountDeletionMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof requestAccountDeletion>>, TError, RequestAccountDeletionMutationVariables, TContext>;
export type RequestAccountDeletionMutationResult = NonNullable<Awaited<ReturnType<typeof requestAccountDeletion>>>;
export type RequestAccountDeletionMutationBody = BodyType<RequestAccountDeletionBody>;
export type RequestAccountDeletionMutationError = ErrorType<void | RequestAccountDeletion503>;
export type RequestAccountDeletionMutationVariables = {
    data: BodyType<RequestAccountDeletionBody>;
};
/**
* @summary Accept this account's deletion request and begin session revocation
*/
export declare const useRequestAccountDeletion: <TError = ErrorType<void | RequestAccountDeletion503>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof requestAccountDeletion>>, TError, RequestAccountDeletionMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof requestAccountDeletion>>, TError, RequestAccountDeletionMutationVariables, TContext>;
export declare const getCancelAccountDeletionUrl: () => string;
/**
 * @summary Cancel the authenticated account's exact pending request before the deadline
 */
export declare const cancelAccountDeletion: (cancelAccountDeletionBody: CancelAccountDeletionBody, options?: Parameters<typeof customFetch>[1]) => Promise<CancelAccountDeletion200>;
export declare const getCancelAccountDeletionMutationKey: () => readonly ["cancelAccountDeletion"];
export declare const getCancelAccountDeletionMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof cancelAccountDeletion>>, TError, CancelAccountDeletionMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof cancelAccountDeletion>>, TError, CancelAccountDeletionMutationVariables, TContext>;
export type CancelAccountDeletionMutationResult = NonNullable<Awaited<ReturnType<typeof cancelAccountDeletion>>>;
export type CancelAccountDeletionMutationBody = BodyType<CancelAccountDeletionBody>;
export type CancelAccountDeletionMutationError = ErrorType<void>;
export type CancelAccountDeletionMutationVariables = {
    data: BodyType<CancelAccountDeletionBody>;
};
/**
* @summary Cancel the authenticated account's exact pending request before the deadline
*/
export declare const useCancelAccountDeletion: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof cancelAccountDeletion>>, TError, CancelAccountDeletionMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof cancelAccountDeletion>>, TError, CancelAccountDeletionMutationVariables, TContext>;
export declare const getExportAccountDeletionDataUrl: (params?: ExportAccountDeletionDataParams) => string;
/**
 * @summary Export a page of the account's personal profile and own private chat messages
 */
export declare const exportAccountDeletionData: (params?: ExportAccountDeletionDataParams, options?: Parameters<typeof customFetch>[1]) => Promise<ExportAccountDeletionData200>;
export declare const getExportAccountDeletionDataQueryKey: (params?: ExportAccountDeletionDataParams) => readonly ["/api/account/deletion/export", ...ExportAccountDeletionDataParams[]];
export declare const getExportAccountDeletionDataQueryOptions: <TData = Awaited<ReturnType<typeof exportAccountDeletionData>>, TError = ErrorType<void>>(params?: ExportAccountDeletionDataParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof exportAccountDeletionData>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof exportAccountDeletionData>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ExportAccountDeletionDataQueryResult = NonNullable<Awaited<ReturnType<typeof exportAccountDeletionData>>>;
export type ExportAccountDeletionDataQueryError = ErrorType<void>;
export declare function useExportAccountDeletionData<TData = Awaited<ReturnType<typeof exportAccountDeletionData>>, TError = ErrorType<void>>(params: undefined | ExportAccountDeletionDataParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof exportAccountDeletionData>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof exportAccountDeletionData>>, TError, Awaited<ReturnType<typeof exportAccountDeletionData>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useExportAccountDeletionData<TData = Awaited<ReturnType<typeof exportAccountDeletionData>>, TError = ErrorType<void>>(params?: ExportAccountDeletionDataParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof exportAccountDeletionData>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof exportAccountDeletionData>>, TError, Awaited<ReturnType<typeof exportAccountDeletionData>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useExportAccountDeletionData<TData = Awaited<ReturnType<typeof exportAccountDeletionData>>, TError = ErrorType<void>>(params?: ExportAccountDeletionDataParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof exportAccountDeletionData>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getMigrateLocalHistoryUrl: () => string;
/**
 * @summary Explicitly migrate local motorcycle history to the authenticated account
 */
export declare const migrateLocalHistory: (migrateLocalHistoryBody: MigrateLocalHistoryBody, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getMigrateLocalHistoryMutationKey: () => readonly ["migrateLocalHistory"];
export declare const getMigrateLocalHistoryMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof migrateLocalHistory>>, TError, MigrateLocalHistoryMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof migrateLocalHistory>>, TError, MigrateLocalHistoryMutationVariables, TContext>;
export type MigrateLocalHistoryMutationResult = NonNullable<Awaited<ReturnType<typeof migrateLocalHistory>>>;
export type MigrateLocalHistoryMutationBody = BodyType<MigrateLocalHistoryBody>;
export type MigrateLocalHistoryMutationError = ErrorType<void>;
export type MigrateLocalHistoryMutationVariables = {
    data: BodyType<MigrateLocalHistoryBody>;
};
/**
* @summary Explicitly migrate local motorcycle history to the authenticated account
*/
export declare const useMigrateLocalHistory: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof migrateLocalHistory>>, TError, MigrateLocalHistoryMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof migrateLocalHistory>>, TError, MigrateLocalHistoryMutationVariables, TContext>;
export declare const getGetBillingStateUrl: () => string;
export declare const getBillingState: (options?: Parameters<typeof customFetch>[1]) => Promise<BillingState>;
export declare const getGetBillingStateQueryKey: () => readonly ["/api/billing"];
export declare const getGetBillingStateQueryOptions: <TData = Awaited<ReturnType<typeof getBillingState>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getBillingState>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getBillingState>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetBillingStateQueryResult = NonNullable<Awaited<ReturnType<typeof getBillingState>>>;
export type GetBillingStateQueryError = ErrorType<void>;
export declare function useGetBillingState<TData = Awaited<ReturnType<typeof getBillingState>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getBillingState>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getBillingState>>, TError, Awaited<ReturnType<typeof getBillingState>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetBillingState<TData = Awaited<ReturnType<typeof getBillingState>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getBillingState>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getBillingState>>, TError, Awaited<ReturnType<typeof getBillingState>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetBillingState<TData = Awaited<ReturnType<typeof getBillingState>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getBillingState>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetBillingReadinessUrl: () => string;
export declare const getBillingReadiness: (options?: Parameters<typeof customFetch>[1]) => Promise<BillingReadiness>;
export declare const getGetBillingReadinessQueryKey: () => readonly ["/api/billing/readiness"];
export declare const getGetBillingReadinessQueryOptions: <TData = Awaited<ReturnType<typeof getBillingReadiness>>, TError = ErrorType<void | BillingReadiness>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getBillingReadiness>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getBillingReadiness>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetBillingReadinessQueryResult = NonNullable<Awaited<ReturnType<typeof getBillingReadiness>>>;
export type GetBillingReadinessQueryError = ErrorType<void | BillingReadiness>;
export declare function useGetBillingReadiness<TData = Awaited<ReturnType<typeof getBillingReadiness>>, TError = ErrorType<void | BillingReadiness>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getBillingReadiness>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getBillingReadiness>>, TError, Awaited<ReturnType<typeof getBillingReadiness>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetBillingReadiness<TData = Awaited<ReturnType<typeof getBillingReadiness>>, TError = ErrorType<void | BillingReadiness>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getBillingReadiness>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getBillingReadiness>>, TError, Awaited<ReturnType<typeof getBillingReadiness>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetBillingReadiness<TData = Awaited<ReturnType<typeof getBillingReadiness>>, TError = ErrorType<void | BillingReadiness>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getBillingReadiness>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetBillingEntitlementsUrl: () => string;
export declare const getBillingEntitlements: (options?: Parameters<typeof customFetch>[1]) => Promise<BillingEntitlements>;
export declare const getGetBillingEntitlementsQueryKey: () => readonly ["/api/billing/entitlements"];
export declare const getGetBillingEntitlementsQueryOptions: <TData = Awaited<ReturnType<typeof getBillingEntitlements>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getBillingEntitlements>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getBillingEntitlements>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetBillingEntitlementsQueryResult = NonNullable<Awaited<ReturnType<typeof getBillingEntitlements>>>;
export type GetBillingEntitlementsQueryError = ErrorType<void>;
export declare function useGetBillingEntitlements<TData = Awaited<ReturnType<typeof getBillingEntitlements>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getBillingEntitlements>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getBillingEntitlements>>, TError, Awaited<ReturnType<typeof getBillingEntitlements>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetBillingEntitlements<TData = Awaited<ReturnType<typeof getBillingEntitlements>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getBillingEntitlements>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getBillingEntitlements>>, TError, Awaited<ReturnType<typeof getBillingEntitlements>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetBillingEntitlements<TData = Awaited<ReturnType<typeof getBillingEntitlements>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getBillingEntitlements>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGeneratePlusSubscriptionCodeUrl: () => string;
/**
 * Authenticated roadmap boundary. Code issuance and persistence are intentionally not enabled in this release.
 * @summary Generate a Plus subscription code
 */
export declare const generatePlusSubscriptionCode: (options?: Parameters<typeof customFetch>[1]) => Promise<unknown>;
export declare const getGeneratePlusSubscriptionCodeMutationKey: () => readonly ["generatePlusSubscriptionCode"];
export declare const getGeneratePlusSubscriptionCodeMutationOptions: <TError = ErrorType<void | CapabilityNotEnabled>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof generatePlusSubscriptionCode>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof generatePlusSubscriptionCode>>, TError, void, TContext>;
export type GeneratePlusSubscriptionCodeMutationResult = NonNullable<Awaited<ReturnType<typeof generatePlusSubscriptionCode>>>;
export type GeneratePlusSubscriptionCodeMutationError = ErrorType<void | CapabilityNotEnabled>;
/**
* @summary Generate a Plus subscription code
*/
export declare const useGeneratePlusSubscriptionCode: <TError = ErrorType<void | CapabilityNotEnabled>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof generatePlusSubscriptionCode>>, TError, void, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof generatePlusSubscriptionCode>>, TError, void, TContext>;
export declare const getGetGarageAccessUrl: () => string;
export declare const getGarageAccess: (options?: Parameters<typeof customFetch>[1]) => Promise<GarageAccess>;
export declare const getGetGarageAccessQueryKey: () => readonly ["/api/billing/garage-access"];
export declare const getGetGarageAccessQueryOptions: <TData = Awaited<ReturnType<typeof getGarageAccess>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getGarageAccess>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getGarageAccess>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetGarageAccessQueryResult = NonNullable<Awaited<ReturnType<typeof getGarageAccess>>>;
export type GetGarageAccessQueryError = ErrorType<void>;
export declare function useGetGarageAccess<TData = Awaited<ReturnType<typeof getGarageAccess>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getGarageAccess>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getGarageAccess>>, TError, Awaited<ReturnType<typeof getGarageAccess>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetGarageAccess<TData = Awaited<ReturnType<typeof getGarageAccess>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getGarageAccess>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getGarageAccess>>, TError, Awaited<ReturnType<typeof getGarageAccess>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetGarageAccess<TData = Awaited<ReturnType<typeof getGarageAccess>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getGarageAccess>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getSyncVerifiedPurchaseUrl: () => string;
export declare const syncVerifiedPurchase: (purchaseSyncRequest: PurchaseSyncRequest, options?: Parameters<typeof customFetch>[1]) => Promise<PurchaseReconciliationResponse>;
export declare const getSyncVerifiedPurchaseMutationKey: () => readonly ["syncVerifiedPurchase"];
export declare const getSyncVerifiedPurchaseMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof syncVerifiedPurchase>>, TError, SyncVerifiedPurchaseMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof syncVerifiedPurchase>>, TError, SyncVerifiedPurchaseMutationVariables, TContext>;
export type SyncVerifiedPurchaseMutationResult = NonNullable<Awaited<ReturnType<typeof syncVerifiedPurchase>>>;
export type SyncVerifiedPurchaseMutationBody = BodyType<PurchaseSyncRequest>;
export type SyncVerifiedPurchaseMutationError = ErrorType<void>;
export type SyncVerifiedPurchaseMutationVariables = {
    data: BodyType<PurchaseSyncRequest>;
};
export declare const useSyncVerifiedPurchase: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof syncVerifiedPurchase>>, TError, SyncVerifiedPurchaseMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof syncVerifiedPurchase>>, TError, SyncVerifiedPurchaseMutationVariables, TContext>;
export declare const getRestoreVerifiedPurchasesUrl: () => string;
export declare const restoreVerifiedPurchases: (purchaseRestoreRequest: PurchaseRestoreRequest, options?: Parameters<typeof customFetch>[1]) => Promise<PurchaseReconciliationResponse>;
export declare const getRestoreVerifiedPurchasesMutationKey: () => readonly ["restoreVerifiedPurchases"];
export declare const getRestoreVerifiedPurchasesMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof restoreVerifiedPurchases>>, TError, RestoreVerifiedPurchasesMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof restoreVerifiedPurchases>>, TError, RestoreVerifiedPurchasesMutationVariables, TContext>;
export type RestoreVerifiedPurchasesMutationResult = NonNullable<Awaited<ReturnType<typeof restoreVerifiedPurchases>>>;
export type RestoreVerifiedPurchasesMutationBody = BodyType<PurchaseRestoreRequest>;
export type RestoreVerifiedPurchasesMutationError = ErrorType<void>;
export type RestoreVerifiedPurchasesMutationVariables = {
    data: BodyType<PurchaseRestoreRequest>;
};
export declare const useRestoreVerifiedPurchases: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof restoreVerifiedPurchases>>, TError, RestoreVerifiedPurchasesMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof restoreVerifiedPurchases>>, TError, RestoreVerifiedPurchasesMutationVariables, TContext>;
export declare const getReceiveAppleBillingNotificationUrl: () => string;
export declare const receiveAppleBillingNotification: (receiveAppleBillingNotificationBody: ReceiveAppleBillingNotificationBody, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getReceiveAppleBillingNotificationMutationKey: () => readonly ["receiveAppleBillingNotification"];
export declare const getReceiveAppleBillingNotificationMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof receiveAppleBillingNotification>>, TError, ReceiveAppleBillingNotificationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof receiveAppleBillingNotification>>, TError, ReceiveAppleBillingNotificationMutationVariables, TContext>;
export type ReceiveAppleBillingNotificationMutationResult = NonNullable<Awaited<ReturnType<typeof receiveAppleBillingNotification>>>;
export type ReceiveAppleBillingNotificationMutationBody = BodyType<ReceiveAppleBillingNotificationBody>;
export type ReceiveAppleBillingNotificationMutationError = ErrorType<void>;
export type ReceiveAppleBillingNotificationMutationVariables = {
    data: BodyType<ReceiveAppleBillingNotificationBody>;
};
export declare const useReceiveAppleBillingNotification: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof receiveAppleBillingNotification>>, TError, ReceiveAppleBillingNotificationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof receiveAppleBillingNotification>>, TError, ReceiveAppleBillingNotificationMutationVariables, TContext>;
export declare const getReceiveGoogleBillingNotificationUrl: () => string;
export declare const receiveGoogleBillingNotification: (receiveGoogleBillingNotificationBody: ReceiveGoogleBillingNotificationBody, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getReceiveGoogleBillingNotificationMutationKey: () => readonly ["receiveGoogleBillingNotification"];
export declare const getReceiveGoogleBillingNotificationMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof receiveGoogleBillingNotification>>, TError, ReceiveGoogleBillingNotificationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof receiveGoogleBillingNotification>>, TError, ReceiveGoogleBillingNotificationMutationVariables, TContext>;
export type ReceiveGoogleBillingNotificationMutationResult = NonNullable<Awaited<ReturnType<typeof receiveGoogleBillingNotification>>>;
export type ReceiveGoogleBillingNotificationMutationBody = BodyType<ReceiveGoogleBillingNotificationBody>;
export type ReceiveGoogleBillingNotificationMutationError = ErrorType<void>;
export type ReceiveGoogleBillingNotificationMutationVariables = {
    data: BodyType<ReceiveGoogleBillingNotificationBody>;
};
export declare const useReceiveGoogleBillingNotification: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof receiveGoogleBillingNotification>>, TError, ReceiveGoogleBillingNotificationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof receiveGoogleBillingNotification>>, TError, ReceiveGoogleBillingNotificationMutationVariables, TContext>;
export declare const getRequestUploadUrlUrl: () => string;
export declare const requestUploadUrl: (uploadUrlRequest: UploadUrlRequest, options?: Parameters<typeof customFetch>[1]) => Promise<UploadUrlResponse>;
export declare const getRequestUploadUrlMutationKey: () => readonly ["requestUploadUrl"];
export declare const getRequestUploadUrlMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof requestUploadUrl>>, TError, RequestUploadUrlMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof requestUploadUrl>>, TError, RequestUploadUrlMutationVariables, TContext>;
export type RequestUploadUrlMutationResult = NonNullable<Awaited<ReturnType<typeof requestUploadUrl>>>;
export type RequestUploadUrlMutationBody = BodyType<UploadUrlRequest>;
export type RequestUploadUrlMutationError = ErrorType<void | GarageLockedResponse>;
export type RequestUploadUrlMutationVariables = {
    data: BodyType<UploadUrlRequest>;
};
export declare const useRequestUploadUrl: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof requestUploadUrl>>, TError, RequestUploadUrlMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof requestUploadUrl>>, TError, RequestUploadUrlMutationVariables, TContext>;
export declare const getCompletePrivateUploadUrl: () => string;
export declare const completePrivateUpload: (uploadCompletionRequest: UploadCompletionRequest, options?: Parameters<typeof customFetch>[1]) => Promise<UploadCompletionResponse>;
export declare const getCompletePrivateUploadMutationKey: () => readonly ["completePrivateUpload"];
export declare const getCompletePrivateUploadMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof completePrivateUpload>>, TError, CompletePrivateUploadMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof completePrivateUpload>>, TError, CompletePrivateUploadMutationVariables, TContext>;
export type CompletePrivateUploadMutationResult = NonNullable<Awaited<ReturnType<typeof completePrivateUpload>>>;
export type CompletePrivateUploadMutationBody = BodyType<UploadCompletionRequest>;
export type CompletePrivateUploadMutationError = ErrorType<void>;
export type CompletePrivateUploadMutationVariables = {
    data: BodyType<UploadCompletionRequest>;
};
export declare const useCompletePrivateUpload: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof completePrivateUpload>>, TError, CompletePrivateUploadMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof completePrivateUpload>>, TError, CompletePrivateUploadMutationVariables, TContext>;
export declare const getGetPrivateStorageObjectUrl: (objectPath: string) => string;
export declare const getPrivateStorageObject: (objectPath: string, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getGetPrivateStorageObjectQueryKey: (objectPath: string) => readonly [`/api/storage/objects/${string}`];
export declare const getGetPrivateStorageObjectQueryOptions: <TData = Awaited<ReturnType<typeof getPrivateStorageObject>>, TError = ErrorType<void | GarageLockedResponse>>(objectPath: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPrivateStorageObject>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getPrivateStorageObject>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetPrivateStorageObjectQueryResult = NonNullable<Awaited<ReturnType<typeof getPrivateStorageObject>>>;
export type GetPrivateStorageObjectQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useGetPrivateStorageObject<TData = Awaited<ReturnType<typeof getPrivateStorageObject>>, TError = ErrorType<void | GarageLockedResponse>>(objectPath: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPrivateStorageObject>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getPrivateStorageObject>>, TError, Awaited<ReturnType<typeof getPrivateStorageObject>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetPrivateStorageObject<TData = Awaited<ReturnType<typeof getPrivateStorageObject>>, TError = ErrorType<void | GarageLockedResponse>>(objectPath: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPrivateStorageObject>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getPrivateStorageObject>>, TError, Awaited<ReturnType<typeof getPrivateStorageObject>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetPrivateStorageObject<TData = Awaited<ReturnType<typeof getPrivateStorageObject>>, TError = ErrorType<void | GarageLockedResponse>>(objectPath: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPrivateStorageObject>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListCatalogManufacturersUrl: () => string;
/**
 * @summary List supported motorcycle manufacturers
 */
export declare const listCatalogManufacturers: (options?: Parameters<typeof customFetch>[1]) => Promise<string[]>;
export declare const getListCatalogManufacturersQueryKey: () => readonly ["/api/catalog/manufacturers"];
export declare const getListCatalogManufacturersQueryOptions: <TData = Awaited<ReturnType<typeof listCatalogManufacturers>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogManufacturers>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listCatalogManufacturers>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListCatalogManufacturersQueryResult = NonNullable<Awaited<ReturnType<typeof listCatalogManufacturers>>>;
export type ListCatalogManufacturersQueryError = ErrorType<void>;
export declare function useListCatalogManufacturers<TData = Awaited<ReturnType<typeof listCatalogManufacturers>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogManufacturers>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogManufacturers>>, TError, Awaited<ReturnType<typeof listCatalogManufacturers>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogManufacturers<TData = Awaited<ReturnType<typeof listCatalogManufacturers>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogManufacturers>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogManufacturers>>, TError, Awaited<ReturnType<typeof listCatalogManufacturers>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogManufacturers<TData = Awaited<ReturnType<typeof listCatalogManufacturers>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogManufacturers>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListMotorcycleCatalogRequestsUrl: () => string;
/**
 * @summary List the authenticated rider's missing-bike requests
 */
export declare const listMotorcycleCatalogRequests: (options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleCatalogRequest[]>;
export declare const getListMotorcycleCatalogRequestsQueryKey: () => readonly ["/api/catalog/requests"];
export declare const getListMotorcycleCatalogRequestsQueryOptions: <TData = Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListMotorcycleCatalogRequestsQueryResult = NonNullable<Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>>;
export type ListMotorcycleCatalogRequestsQueryError = ErrorType<void>;
export declare function useListMotorcycleCatalogRequests<TData = Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>, TError, Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListMotorcycleCatalogRequests<TData = Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>, TError, Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListMotorcycleCatalogRequests<TData = Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleCatalogRequests>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateMotorcycleCatalogRequestUrl: () => string;
/**
 * @summary Request a missing motorcycle without creating a canonical configuration
 */
export declare const createMotorcycleCatalogRequest: (motorcycleCatalogRequestInput: MotorcycleCatalogRequestInput, options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleCatalogRequest>;
export declare const getCreateMotorcycleCatalogRequestMutationKey: () => readonly ["createMotorcycleCatalogRequest"];
export declare const getCreateMotorcycleCatalogRequestMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleCatalogRequest>>, TError, CreateMotorcycleCatalogRequestMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleCatalogRequest>>, TError, CreateMotorcycleCatalogRequestMutationVariables, TContext>;
export type CreateMotorcycleCatalogRequestMutationResult = NonNullable<Awaited<ReturnType<typeof createMotorcycleCatalogRequest>>>;
export type CreateMotorcycleCatalogRequestMutationBody = BodyType<MotorcycleCatalogRequestInput>;
export type CreateMotorcycleCatalogRequestMutationError = ErrorType<void>;
export type CreateMotorcycleCatalogRequestMutationVariables = {
    data: BodyType<MotorcycleCatalogRequestInput>;
};
/**
* @summary Request a missing motorcycle without creating a canonical configuration
*/
export declare const useCreateMotorcycleCatalogRequest: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleCatalogRequest>>, TError, CreateMotorcycleCatalogRequestMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createMotorcycleCatalogRequest>>, TError, CreateMotorcycleCatalogRequestMutationVariables, TContext>;
export declare const getListCatalogModelsUrl: (params: ListCatalogModelsParams) => string;
/**
 * @summary List models for a manufacturer
 */
export declare const listCatalogModels: (params: ListCatalogModelsParams, options?: Parameters<typeof customFetch>[1]) => Promise<string[]>;
export declare const getListCatalogModelsQueryKey: (params?: ListCatalogModelsParams) => readonly ["/api/catalog/models", ...ListCatalogModelsParams[]];
export declare const getListCatalogModelsQueryOptions: <TData = Awaited<ReturnType<typeof listCatalogModels>>, TError = ErrorType<void>>(params: ListCatalogModelsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogModels>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listCatalogModels>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListCatalogModelsQueryResult = NonNullable<Awaited<ReturnType<typeof listCatalogModels>>>;
export type ListCatalogModelsQueryError = ErrorType<void>;
export declare function useListCatalogModels<TData = Awaited<ReturnType<typeof listCatalogModels>>, TError = ErrorType<void>>(params: ListCatalogModelsParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogModels>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogModels>>, TError, Awaited<ReturnType<typeof listCatalogModels>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogModels<TData = Awaited<ReturnType<typeof listCatalogModels>>, TError = ErrorType<void>>(params: ListCatalogModelsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogModels>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogModels>>, TError, Awaited<ReturnType<typeof listCatalogModels>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogModels<TData = Awaited<ReturnType<typeof listCatalogModels>>, TError = ErrorType<void>>(params: ListCatalogModelsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogModels>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListCatalogYearsUrl: (params: ListCatalogYearsParams) => string;
/**
 * @summary List years for a manufacturer and model
 */
export declare const listCatalogYears: (params: ListCatalogYearsParams, options?: Parameters<typeof customFetch>[1]) => Promise<number[]>;
export declare const getListCatalogYearsQueryKey: (params?: ListCatalogYearsParams) => readonly ["/api/catalog/years", ...ListCatalogYearsParams[]];
export declare const getListCatalogYearsQueryOptions: <TData = Awaited<ReturnType<typeof listCatalogYears>>, TError = ErrorType<void>>(params: ListCatalogYearsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogYears>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listCatalogYears>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListCatalogYearsQueryResult = NonNullable<Awaited<ReturnType<typeof listCatalogYears>>>;
export type ListCatalogYearsQueryError = ErrorType<void>;
export declare function useListCatalogYears<TData = Awaited<ReturnType<typeof listCatalogYears>>, TError = ErrorType<void>>(params: ListCatalogYearsParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogYears>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogYears>>, TError, Awaited<ReturnType<typeof listCatalogYears>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogYears<TData = Awaited<ReturnType<typeof listCatalogYears>>, TError = ErrorType<void>>(params: ListCatalogYearsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogYears>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogYears>>, TError, Awaited<ReturnType<typeof listCatalogYears>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogYears<TData = Awaited<ReturnType<typeof listCatalogYears>>, TError = ErrorType<void>>(params: ListCatalogYearsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogYears>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getResolveCatalogConfigurationUrl: (params: ResolveCatalogConfigurationParams) => string;
/**
 * @summary Resolve simplified manufacturer, year, and model selection
 */
export declare const resolveCatalogConfiguration: (params: ResolveCatalogConfigurationParams, options?: Parameters<typeof customFetch>[1]) => Promise<CatalogResolution>;
export declare const getResolveCatalogConfigurationQueryKey: (params?: ResolveCatalogConfigurationParams) => readonly ["/api/catalog/configurations/resolve", ...ResolveCatalogConfigurationParams[]];
export declare const getResolveCatalogConfigurationQueryOptions: <TData = Awaited<ReturnType<typeof resolveCatalogConfiguration>>, TError = ErrorType<void>>(params: ResolveCatalogConfigurationParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof resolveCatalogConfiguration>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof resolveCatalogConfiguration>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ResolveCatalogConfigurationQueryResult = NonNullable<Awaited<ReturnType<typeof resolveCatalogConfiguration>>>;
export type ResolveCatalogConfigurationQueryError = ErrorType<void>;
export declare function useResolveCatalogConfiguration<TData = Awaited<ReturnType<typeof resolveCatalogConfiguration>>, TError = ErrorType<void>>(params: ResolveCatalogConfigurationParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof resolveCatalogConfiguration>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof resolveCatalogConfiguration>>, TError, Awaited<ReturnType<typeof resolveCatalogConfiguration>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useResolveCatalogConfiguration<TData = Awaited<ReturnType<typeof resolveCatalogConfiguration>>, TError = ErrorType<void>>(params: ResolveCatalogConfigurationParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof resolveCatalogConfiguration>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof resolveCatalogConfiguration>>, TError, Awaited<ReturnType<typeof resolveCatalogConfiguration>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useResolveCatalogConfiguration<TData = Awaited<ReturnType<typeof resolveCatalogConfiguration>>, TError = ErrorType<void>>(params: ResolveCatalogConfigurationParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof resolveCatalogConfiguration>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListCatalogVariantsUrl: (params: ListCatalogVariantsParams) => string;
/**
 * @summary List variants for a manufacturer, model, and year
 */
export declare const listCatalogVariants: (params: ListCatalogVariantsParams, options?: Parameters<typeof customFetch>[1]) => Promise<string[]>;
export declare const getListCatalogVariantsQueryKey: (params?: ListCatalogVariantsParams) => readonly ["/api/catalog/variants", ...ListCatalogVariantsParams[]];
export declare const getListCatalogVariantsQueryOptions: <TData = Awaited<ReturnType<typeof listCatalogVariants>>, TError = ErrorType<void>>(params: ListCatalogVariantsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogVariants>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listCatalogVariants>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListCatalogVariantsQueryResult = NonNullable<Awaited<ReturnType<typeof listCatalogVariants>>>;
export type ListCatalogVariantsQueryError = ErrorType<void>;
export declare function useListCatalogVariants<TData = Awaited<ReturnType<typeof listCatalogVariants>>, TError = ErrorType<void>>(params: ListCatalogVariantsParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogVariants>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogVariants>>, TError, Awaited<ReturnType<typeof listCatalogVariants>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogVariants<TData = Awaited<ReturnType<typeof listCatalogVariants>>, TError = ErrorType<void>>(params: ListCatalogVariantsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogVariants>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogVariants>>, TError, Awaited<ReturnType<typeof listCatalogVariants>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogVariants<TData = Awaited<ReturnType<typeof listCatalogVariants>>, TError = ErrorType<void>>(params: ListCatalogVariantsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogVariants>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListCatalogMarketsUrl: (params: ListCatalogMarketsParams) => string;
/**
 * @summary List markets for a manufacturer, model, year, and variant
 */
export declare const listCatalogMarkets: (params: ListCatalogMarketsParams, options?: Parameters<typeof customFetch>[1]) => Promise<string[]>;
export declare const getListCatalogMarketsQueryKey: (params?: ListCatalogMarketsParams) => readonly ["/api/catalog/markets", ...ListCatalogMarketsParams[]];
export declare const getListCatalogMarketsQueryOptions: <TData = Awaited<ReturnType<typeof listCatalogMarkets>>, TError = ErrorType<void>>(params: ListCatalogMarketsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogMarkets>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listCatalogMarkets>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListCatalogMarketsQueryResult = NonNullable<Awaited<ReturnType<typeof listCatalogMarkets>>>;
export type ListCatalogMarketsQueryError = ErrorType<void>;
export declare function useListCatalogMarkets<TData = Awaited<ReturnType<typeof listCatalogMarkets>>, TError = ErrorType<void>>(params: ListCatalogMarketsParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogMarkets>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogMarkets>>, TError, Awaited<ReturnType<typeof listCatalogMarkets>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogMarkets<TData = Awaited<ReturnType<typeof listCatalogMarkets>>, TError = ErrorType<void>>(params: ListCatalogMarketsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogMarkets>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogMarkets>>, TError, Awaited<ReturnType<typeof listCatalogMarkets>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogMarkets<TData = Awaited<ReturnType<typeof listCatalogMarkets>>, TError = ErrorType<void>>(params: ListCatalogMarketsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogMarkets>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListCatalogEngineSizesUrl: (params: ListCatalogEngineSizesParams) => string;
/**
 * @summary List engine sizes for a manufacturer, model, and year
 */
export declare const listCatalogEngineSizes: (params: ListCatalogEngineSizesParams, options?: Parameters<typeof customFetch>[1]) => Promise<string[]>;
export declare const getListCatalogEngineSizesQueryKey: (params?: ListCatalogEngineSizesParams) => readonly ["/api/catalog/engine-sizes", ...ListCatalogEngineSizesParams[]];
export declare const getListCatalogEngineSizesQueryOptions: <TData = Awaited<ReturnType<typeof listCatalogEngineSizes>>, TError = ErrorType<void>>(params: ListCatalogEngineSizesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogEngineSizes>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listCatalogEngineSizes>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListCatalogEngineSizesQueryResult = NonNullable<Awaited<ReturnType<typeof listCatalogEngineSizes>>>;
export type ListCatalogEngineSizesQueryError = ErrorType<void>;
export declare function useListCatalogEngineSizes<TData = Awaited<ReturnType<typeof listCatalogEngineSizes>>, TError = ErrorType<void>>(params: ListCatalogEngineSizesParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogEngineSizes>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogEngineSizes>>, TError, Awaited<ReturnType<typeof listCatalogEngineSizes>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogEngineSizes<TData = Awaited<ReturnType<typeof listCatalogEngineSizes>>, TError = ErrorType<void>>(params: ListCatalogEngineSizesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogEngineSizes>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogEngineSizes>>, TError, Awaited<ReturnType<typeof listCatalogEngineSizes>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogEngineSizes<TData = Awaited<ReturnType<typeof listCatalogEngineSizes>>, TError = ErrorType<void>>(params: ListCatalogEngineSizesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogEngineSizes>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListCatalogLanguagesUrl: (params: ListCatalogLanguagesParams) => string;
/**
 * @summary List languages for an exact motorcycle configuration
 */
export declare const listCatalogLanguages: (params: ListCatalogLanguagesParams, options?: Parameters<typeof customFetch>[1]) => Promise<string[]>;
export declare const getListCatalogLanguagesQueryKey: (params?: ListCatalogLanguagesParams) => readonly ["/api/catalog/languages", ...ListCatalogLanguagesParams[]];
export declare const getListCatalogLanguagesQueryOptions: <TData = Awaited<ReturnType<typeof listCatalogLanguages>>, TError = ErrorType<void>>(params: ListCatalogLanguagesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogLanguages>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listCatalogLanguages>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListCatalogLanguagesQueryResult = NonNullable<Awaited<ReturnType<typeof listCatalogLanguages>>>;
export type ListCatalogLanguagesQueryError = ErrorType<void>;
export declare function useListCatalogLanguages<TData = Awaited<ReturnType<typeof listCatalogLanguages>>, TError = ErrorType<void>>(params: ListCatalogLanguagesParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogLanguages>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogLanguages>>, TError, Awaited<ReturnType<typeof listCatalogLanguages>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogLanguages<TData = Awaited<ReturnType<typeof listCatalogLanguages>>, TError = ErrorType<void>>(params: ListCatalogLanguagesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogLanguages>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogLanguages>>, TError, Awaited<ReturnType<typeof listCatalogLanguages>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogLanguages<TData = Awaited<ReturnType<typeof listCatalogLanguages>>, TError = ErrorType<void>>(params: ListCatalogLanguagesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogLanguages>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListCatalogConfigurationsUrl: (params?: ListCatalogConfigurationsParams) => string;
/**
 * @summary List supported exact motorcycle configurations
 */
export declare const listCatalogConfigurations: (params?: ListCatalogConfigurationsParams, options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleConfiguration[]>;
export declare const getListCatalogConfigurationsQueryKey: (params?: ListCatalogConfigurationsParams) => readonly ["/api/catalog/configurations", ...ListCatalogConfigurationsParams[]];
export declare const getListCatalogConfigurationsQueryOptions: <TData = Awaited<ReturnType<typeof listCatalogConfigurations>>, TError = ErrorType<void>>(params?: ListCatalogConfigurationsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogConfigurations>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listCatalogConfigurations>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListCatalogConfigurationsQueryResult = NonNullable<Awaited<ReturnType<typeof listCatalogConfigurations>>>;
export type ListCatalogConfigurationsQueryError = ErrorType<void>;
export declare function useListCatalogConfigurations<TData = Awaited<ReturnType<typeof listCatalogConfigurations>>, TError = ErrorType<void>>(params: undefined | ListCatalogConfigurationsParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogConfigurations>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogConfigurations>>, TError, Awaited<ReturnType<typeof listCatalogConfigurations>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogConfigurations<TData = Awaited<ReturnType<typeof listCatalogConfigurations>>, TError = ErrorType<void>>(params?: ListCatalogConfigurationsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogConfigurations>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listCatalogConfigurations>>, TError, Awaited<ReturnType<typeof listCatalogConfigurations>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListCatalogConfigurations<TData = Awaited<ReturnType<typeof listCatalogConfigurations>>, TError = ErrorType<void>>(params?: ListCatalogConfigurationsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listCatalogConfigurations>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getPreviewCatalogConfigurationUrl: (params: PreviewCatalogConfigurationParams) => string;
/**
 * @summary Preview an exact supported motorcycle configuration
 */
export declare const previewCatalogConfiguration: (params: PreviewCatalogConfigurationParams, options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleConfigurationPreview>;
export declare const getPreviewCatalogConfigurationQueryKey: (params?: PreviewCatalogConfigurationParams) => readonly ["/api/catalog/configurations/preview", ...PreviewCatalogConfigurationParams[]];
export declare const getPreviewCatalogConfigurationQueryOptions: <TData = Awaited<ReturnType<typeof previewCatalogConfiguration>>, TError = ErrorType<void>>(params: PreviewCatalogConfigurationParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof previewCatalogConfiguration>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof previewCatalogConfiguration>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type PreviewCatalogConfigurationQueryResult = NonNullable<Awaited<ReturnType<typeof previewCatalogConfiguration>>>;
export type PreviewCatalogConfigurationQueryError = ErrorType<void>;
export declare function usePreviewCatalogConfiguration<TData = Awaited<ReturnType<typeof previewCatalogConfiguration>>, TError = ErrorType<void>>(params: PreviewCatalogConfigurationParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof previewCatalogConfiguration>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof previewCatalogConfiguration>>, TError, Awaited<ReturnType<typeof previewCatalogConfiguration>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function usePreviewCatalogConfiguration<TData = Awaited<ReturnType<typeof previewCatalogConfiguration>>, TError = ErrorType<void>>(params: PreviewCatalogConfigurationParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof previewCatalogConfiguration>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof previewCatalogConfiguration>>, TError, Awaited<ReturnType<typeof previewCatalogConfiguration>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function usePreviewCatalogConfiguration<TData = Awaited<ReturnType<typeof previewCatalogConfiguration>>, TError = ErrorType<void>>(params: PreviewCatalogConfigurationParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof previewCatalogConfiguration>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetCatalogConfigurationUrl: (configurationId: string) => string;
/**
 * @summary Look up a supported configuration by canonical id
 */
export declare const getCatalogConfiguration: (configurationId: string, options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleConfigurationPreview>;
export declare const getGetCatalogConfigurationQueryKey: (configurationId: string) => readonly [`/api/catalog/configurations/${string}`];
export declare const getGetCatalogConfigurationQueryOptions: <TData = Awaited<ReturnType<typeof getCatalogConfiguration>>, TError = ErrorType<void>>(configurationId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getCatalogConfiguration>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getCatalogConfiguration>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetCatalogConfigurationQueryResult = NonNullable<Awaited<ReturnType<typeof getCatalogConfiguration>>>;
export type GetCatalogConfigurationQueryError = ErrorType<void>;
export declare function useGetCatalogConfiguration<TData = Awaited<ReturnType<typeof getCatalogConfiguration>>, TError = ErrorType<void>>(configurationId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getCatalogConfiguration>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getCatalogConfiguration>>, TError, Awaited<ReturnType<typeof getCatalogConfiguration>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetCatalogConfiguration<TData = Awaited<ReturnType<typeof getCatalogConfiguration>>, TError = ErrorType<void>>(configurationId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getCatalogConfiguration>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getCatalogConfiguration>>, TError, Awaited<ReturnType<typeof getCatalogConfiguration>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetCatalogConfiguration<TData = Awaited<ReturnType<typeof getCatalogConfiguration>>, TError = ErrorType<void>>(configurationId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getCatalogConfiguration>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListMotorcyclesUrl: () => string;
export declare const listMotorcycles: (options?: Parameters<typeof customFetch>[1]) => Promise<Motorcycle[]>;
export declare const getListMotorcyclesQueryKey: () => readonly ["/api/motorcycles"];
export declare const getListMotorcyclesQueryOptions: <TData = Awaited<ReturnType<typeof listMotorcycles>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycles>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listMotorcycles>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListMotorcyclesQueryResult = NonNullable<Awaited<ReturnType<typeof listMotorcycles>>>;
export type ListMotorcyclesQueryError = ErrorType<unknown>;
export declare function useListMotorcycles<TData = Awaited<ReturnType<typeof listMotorcycles>>, TError = ErrorType<unknown>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycles>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listMotorcycles>>, TError, Awaited<ReturnType<typeof listMotorcycles>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListMotorcycles<TData = Awaited<ReturnType<typeof listMotorcycles>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycles>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listMotorcycles>>, TError, Awaited<ReturnType<typeof listMotorcycles>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListMotorcycles<TData = Awaited<ReturnType<typeof listMotorcycles>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycles>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateMotorcycleUrl: () => string;
export declare const createMotorcycle: (motorcycleCreateInput: MotorcycleCreateInput, options?: Parameters<typeof customFetch>[1]) => Promise<Motorcycle>;
export declare const getCreateMotorcycleMutationKey: () => readonly ["createMotorcycle"];
export declare const getCreateMotorcycleMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycle>>, TError, CreateMotorcycleMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createMotorcycle>>, TError, CreateMotorcycleMutationVariables, TContext>;
export type CreateMotorcycleMutationResult = NonNullable<Awaited<ReturnType<typeof createMotorcycle>>>;
export type CreateMotorcycleMutationBody = BodyType<MotorcycleCreateInput>;
export type CreateMotorcycleMutationError = ErrorType<void>;
export type CreateMotorcycleMutationVariables = {
    data: BodyType<MotorcycleCreateInput>;
};
export declare const useCreateMotorcycle: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycle>>, TError, CreateMotorcycleMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createMotorcycle>>, TError, CreateMotorcycleMutationVariables, TContext>;
export declare const getListRecentlyDeletedMotorcyclesUrl: () => string;
export declare const listRecentlyDeletedMotorcycles: (options?: Parameters<typeof customFetch>[1]) => Promise<RecentlyDeletedMotorcycle[]>;
export declare const getListRecentlyDeletedMotorcyclesQueryKey: () => readonly ["/api/motorcycles/recently-deleted"];
export declare const getListRecentlyDeletedMotorcyclesQueryOptions: <TData = Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListRecentlyDeletedMotorcyclesQueryResult = NonNullable<Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>>;
export type ListRecentlyDeletedMotorcyclesQueryError = ErrorType<void>;
export declare function useListRecentlyDeletedMotorcycles<TData = Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>, TError, Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListRecentlyDeletedMotorcycles<TData = Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>, TError, Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListRecentlyDeletedMotorcycles<TData = Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listRecentlyDeletedMotorcycles>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetMotorcycleUrl: (motorcycleId: string) => string;
export declare const getMotorcycle: (motorcycleId: string, options?: Parameters<typeof customFetch>[1]) => Promise<Motorcycle>;
export declare const getGetMotorcycleQueryKey: (motorcycleId: string) => readonly [`/api/motorcycles/${string}`];
export declare const getGetMotorcycleQueryOptions: <TData = Awaited<ReturnType<typeof getMotorcycle>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycle>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMotorcycle>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMotorcycleQueryResult = NonNullable<Awaited<ReturnType<typeof getMotorcycle>>>;
export type GetMotorcycleQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useGetMotorcycle<TData = Awaited<ReturnType<typeof getMotorcycle>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycle>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycle>>, TError, Awaited<ReturnType<typeof getMotorcycle>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycle<TData = Awaited<ReturnType<typeof getMotorcycle>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycle>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycle>>, TError, Awaited<ReturnType<typeof getMotorcycle>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycle<TData = Awaited<ReturnType<typeof getMotorcycle>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycle>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getUpdateMotorcycleUrl: (motorcycleId: string) => string;
export declare const updateMotorcycle: (motorcycleId: string, motorcycleUpdateInput: MotorcycleUpdateInput, options?: Parameters<typeof customFetch>[1]) => Promise<Motorcycle>;
export declare const getUpdateMotorcycleMutationKey: () => readonly ["updateMotorcycle"];
export declare const getUpdateMotorcycleMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMotorcycle>>, TError, UpdateMotorcycleMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateMotorcycle>>, TError, UpdateMotorcycleMutationVariables, TContext>;
export type UpdateMotorcycleMutationResult = NonNullable<Awaited<ReturnType<typeof updateMotorcycle>>>;
export type UpdateMotorcycleMutationBody = BodyType<MotorcycleUpdateInput>;
export type UpdateMotorcycleMutationError = ErrorType<void | GarageLockedResponse>;
export type UpdateMotorcycleMutationVariables = {
    motorcycleId: string;
    data: BodyType<MotorcycleUpdateInput>;
};
export declare const useUpdateMotorcycle: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMotorcycle>>, TError, UpdateMotorcycleMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof updateMotorcycle>>, TError, UpdateMotorcycleMutationVariables, TContext>;
export declare const getDeleteMotorcycleUrl: (motorcycleId: string) => string;
export declare const deleteMotorcycle: (motorcycleId: string, motorcycleDeleteInput: MotorcycleDeleteInput, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getDeleteMotorcycleMutationKey: () => readonly ["deleteMotorcycle"];
export declare const getDeleteMotorcycleMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteMotorcycle>>, TError, DeleteMotorcycleMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof deleteMotorcycle>>, TError, DeleteMotorcycleMutationVariables, TContext>;
export type DeleteMotorcycleMutationResult = NonNullable<Awaited<ReturnType<typeof deleteMotorcycle>>>;
export type DeleteMotorcycleMutationBody = BodyType<MotorcycleDeleteInput>;
export type DeleteMotorcycleMutationError = ErrorType<void | GarageLockedResponse>;
export type DeleteMotorcycleMutationVariables = {
    motorcycleId: string;
    data: BodyType<MotorcycleDeleteInput>;
};
export declare const useDeleteMotorcycle: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteMotorcycle>>, TError, DeleteMotorcycleMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof deleteMotorcycle>>, TError, DeleteMotorcycleMutationVariables, TContext>;
export declare const getRestoreMotorcycleUrl: (motorcycleId: string) => string;
export declare const restoreMotorcycle: (motorcycleId: string, restoreMotorcycleBody: RestoreMotorcycleBody, options?: Parameters<typeof customFetch>[1]) => Promise<Motorcycle>;
export declare const getRestoreMotorcycleMutationKey: () => readonly ["restoreMotorcycle"];
export declare const getRestoreMotorcycleMutationOptions: <TError = ErrorType<void | GarageMutationError>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof restoreMotorcycle>>, TError, RestoreMotorcycleMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof restoreMotorcycle>>, TError, RestoreMotorcycleMutationVariables, TContext>;
export type RestoreMotorcycleMutationResult = NonNullable<Awaited<ReturnType<typeof restoreMotorcycle>>>;
export type RestoreMotorcycleMutationBody = BodyType<RestoreMotorcycleBody>;
export type RestoreMotorcycleMutationError = ErrorType<void | GarageMutationError>;
export type RestoreMotorcycleMutationVariables = {
    motorcycleId: string;
    data: BodyType<RestoreMotorcycleBody>;
};
export declare const useRestoreMotorcycle: <TError = ErrorType<void | GarageMutationError>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof restoreMotorcycle>>, TError, RestoreMotorcycleMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof restoreMotorcycle>>, TError, RestoreMotorcycleMutationVariables, TContext>;
export declare const getAppendMileageEventUrl: (motorcycleId: string) => string;
export declare const appendMileageEvent: (motorcycleId: string, mileageEventRequest: MileageEventRequest, options?: Parameters<typeof customFetch>[1]) => Promise<MileageEvent>;
export declare const getAppendMileageEventMutationKey: () => readonly ["appendMileageEvent"];
export declare const getAppendMileageEventMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof appendMileageEvent>>, TError, AppendMileageEventMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof appendMileageEvent>>, TError, AppendMileageEventMutationVariables, TContext>;
export type AppendMileageEventMutationResult = NonNullable<Awaited<ReturnType<typeof appendMileageEvent>>>;
export type AppendMileageEventMutationBody = BodyType<MileageEventRequest>;
export type AppendMileageEventMutationError = ErrorType<void>;
export type AppendMileageEventMutationVariables = {
    motorcycleId: string;
    data: BodyType<MileageEventRequest>;
};
export declare const useAppendMileageEvent: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof appendMileageEvent>>, TError, AppendMileageEventMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof appendMileageEvent>>, TError, AppendMileageEventMutationVariables, TContext>;
export declare const getAppendMileageCorrectionUrl: (motorcycleId: string) => string;
export declare const appendMileageCorrection: (motorcycleId: string, mileageCorrectionRequest: MileageCorrectionRequest, options?: Parameters<typeof customFetch>[1]) => Promise<MileageCorrection>;
export declare const getAppendMileageCorrectionMutationKey: () => readonly ["appendMileageCorrection"];
export declare const getAppendMileageCorrectionMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof appendMileageCorrection>>, TError, AppendMileageCorrectionMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof appendMileageCorrection>>, TError, AppendMileageCorrectionMutationVariables, TContext>;
export type AppendMileageCorrectionMutationResult = NonNullable<Awaited<ReturnType<typeof appendMileageCorrection>>>;
export type AppendMileageCorrectionMutationBody = BodyType<MileageCorrectionRequest>;
export type AppendMileageCorrectionMutationError = ErrorType<void>;
export type AppendMileageCorrectionMutationVariables = {
    motorcycleId: string;
    data: BodyType<MileageCorrectionRequest>;
};
export declare const useAppendMileageCorrection: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof appendMileageCorrection>>, TError, AppendMileageCorrectionMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof appendMileageCorrection>>, TError, AppendMileageCorrectionMutationVariables, TContext>;
export declare const getAttachPrimaryMotorcyclePhotoUrl: (motorcycleId: string) => string;
export declare const attachPrimaryMotorcyclePhoto: (motorcycleId: string, attachPrimaryMotorcyclePhotoBody: AttachPrimaryMotorcyclePhotoBody, options?: Parameters<typeof customFetch>[1]) => Promise<PhotoAttachmentResult>;
export declare const getAttachPrimaryMotorcyclePhotoMutationKey: () => readonly ["attachPrimaryMotorcyclePhoto"];
export declare const getAttachPrimaryMotorcyclePhotoMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof attachPrimaryMotorcyclePhoto>>, TError, AttachPrimaryMotorcyclePhotoMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof attachPrimaryMotorcyclePhoto>>, TError, AttachPrimaryMotorcyclePhotoMutationVariables, TContext>;
export type AttachPrimaryMotorcyclePhotoMutationResult = NonNullable<Awaited<ReturnType<typeof attachPrimaryMotorcyclePhoto>>>;
export type AttachPrimaryMotorcyclePhotoMutationBody = BodyType<AttachPrimaryMotorcyclePhotoBody>;
export type AttachPrimaryMotorcyclePhotoMutationError = ErrorType<void>;
export type AttachPrimaryMotorcyclePhotoMutationVariables = {
    motorcycleId: string;
    data: BodyType<AttachPrimaryMotorcyclePhotoBody>;
};
export declare const useAttachPrimaryMotorcyclePhoto: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof attachPrimaryMotorcyclePhoto>>, TError, AttachPrimaryMotorcyclePhotoMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof attachPrimaryMotorcyclePhoto>>, TError, AttachPrimaryMotorcyclePhotoMutationVariables, TContext>;
export declare const getRemovePrimaryMotorcyclePhotoUrl: (motorcycleId: string) => string;
export declare const removePrimaryMotorcyclePhoto: (motorcycleId: string, removePrimaryMotorcyclePhotoBody: RemovePrimaryMotorcyclePhotoBody, options?: Parameters<typeof customFetch>[1]) => Promise<PhotoRemovalResult>;
export declare const getRemovePrimaryMotorcyclePhotoMutationKey: () => readonly ["removePrimaryMotorcyclePhoto"];
export declare const getRemovePrimaryMotorcyclePhotoMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof removePrimaryMotorcyclePhoto>>, TError, RemovePrimaryMotorcyclePhotoMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof removePrimaryMotorcyclePhoto>>, TError, RemovePrimaryMotorcyclePhotoMutationVariables, TContext>;
export type RemovePrimaryMotorcyclePhotoMutationResult = NonNullable<Awaited<ReturnType<typeof removePrimaryMotorcyclePhoto>>>;
export type RemovePrimaryMotorcyclePhotoMutationBody = BodyType<RemovePrimaryMotorcyclePhotoBody>;
export type RemovePrimaryMotorcyclePhotoMutationError = ErrorType<void>;
export type RemovePrimaryMotorcyclePhotoMutationVariables = {
    motorcycleId: string;
    data: BodyType<RemovePrimaryMotorcyclePhotoBody>;
};
export declare const useRemovePrimaryMotorcyclePhoto: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof removePrimaryMotorcyclePhoto>>, TError, RemovePrimaryMotorcyclePhotoMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof removePrimaryMotorcyclePhoto>>, TError, RemovePrimaryMotorcyclePhotoMutationVariables, TContext>;
export declare const getPermanentlyDeleteMotorcycleUrl: (motorcycleId: string) => string;
export declare const permanentlyDeleteMotorcycle: (motorcycleId: string, motorcyclePermanentDeleteInput: MotorcyclePermanentDeleteInput, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getPermanentlyDeleteMotorcycleMutationKey: () => readonly ["permanentlyDeleteMotorcycle"];
export declare const getPermanentlyDeleteMotorcycleMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof permanentlyDeleteMotorcycle>>, TError, PermanentlyDeleteMotorcycleMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof permanentlyDeleteMotorcycle>>, TError, PermanentlyDeleteMotorcycleMutationVariables, TContext>;
export type PermanentlyDeleteMotorcycleMutationResult = NonNullable<Awaited<ReturnType<typeof permanentlyDeleteMotorcycle>>>;
export type PermanentlyDeleteMotorcycleMutationBody = BodyType<MotorcyclePermanentDeleteInput>;
export type PermanentlyDeleteMotorcycleMutationError = ErrorType<void>;
export type PermanentlyDeleteMotorcycleMutationVariables = {
    motorcycleId: string;
    data: BodyType<MotorcyclePermanentDeleteInput>;
};
export declare const usePermanentlyDeleteMotorcycle: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof permanentlyDeleteMotorcycle>>, TError, PermanentlyDeleteMotorcycleMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof permanentlyDeleteMotorcycle>>, TError, PermanentlyDeleteMotorcycleMutationVariables, TContext>;
export declare const getGetMotorcycleOwnershipUrl: (motorcycleId: string) => string;
export declare const getMotorcycleOwnership: (motorcycleId: string, options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleOwnershipState>;
export declare const getGetMotorcycleOwnershipQueryKey: (motorcycleId: string) => readonly [`/api/motorcycles/${string}/ownership`];
export declare const getGetMotorcycleOwnershipQueryOptions: <TData = Awaited<ReturnType<typeof getMotorcycleOwnership>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleOwnership>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleOwnership>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMotorcycleOwnershipQueryResult = NonNullable<Awaited<ReturnType<typeof getMotorcycleOwnership>>>;
export type GetMotorcycleOwnershipQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useGetMotorcycleOwnership<TData = Awaited<ReturnType<typeof getMotorcycleOwnership>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleOwnership>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleOwnership>>, TError, Awaited<ReturnType<typeof getMotorcycleOwnership>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleOwnership<TData = Awaited<ReturnType<typeof getMotorcycleOwnership>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleOwnership>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleOwnership>>, TError, Awaited<ReturnType<typeof getMotorcycleOwnership>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleOwnership<TData = Awaited<ReturnType<typeof getMotorcycleOwnership>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleOwnership>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateMotorcycleTransferCredentialUrl: (motorcycleId: string) => string;
export declare const createMotorcycleTransferCredential: (motorcycleId: string, transferCredentialCreateRequest: TransferCredentialCreateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<TransferCredentialIssued>;
export declare const getCreateMotorcycleTransferCredentialMutationKey: () => readonly ["createMotorcycleTransferCredential"];
export declare const getCreateMotorcycleTransferCredentialMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleTransferCredential>>, TError, CreateMotorcycleTransferCredentialMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleTransferCredential>>, TError, CreateMotorcycleTransferCredentialMutationVariables, TContext>;
export type CreateMotorcycleTransferCredentialMutationResult = NonNullable<Awaited<ReturnType<typeof createMotorcycleTransferCredential>>>;
export type CreateMotorcycleTransferCredentialMutationBody = BodyType<TransferCredentialCreateRequest>;
export type CreateMotorcycleTransferCredentialMutationError = ErrorType<void | GarageLockedResponse>;
export type CreateMotorcycleTransferCredentialMutationVariables = {
    motorcycleId: string;
    data: BodyType<TransferCredentialCreateRequest>;
};
export declare const useCreateMotorcycleTransferCredential: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleTransferCredential>>, TError, CreateMotorcycleTransferCredentialMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createMotorcycleTransferCredential>>, TError, CreateMotorcycleTransferCredentialMutationVariables, TContext>;
export declare const getListMotorcycleTransferCredentialsUrl: (motorcycleId: string) => string;
export declare const listMotorcycleTransferCredentials: (motorcycleId: string, options?: Parameters<typeof customFetch>[1]) => Promise<TransferCredentialMetadata[]>;
export declare const getListMotorcycleTransferCredentialsQueryKey: (motorcycleId: string) => readonly [`/api/motorcycles/${string}/transfer-credentials`];
export declare const getListMotorcycleTransferCredentialsQueryOptions: <TData = Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListMotorcycleTransferCredentialsQueryResult = NonNullable<Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>>;
export type ListMotorcycleTransferCredentialsQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useListMotorcycleTransferCredentials<TData = Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>, TError, Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListMotorcycleTransferCredentials<TData = Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>, TError, Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListMotorcycleTransferCredentials<TData = Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleTransferCredentials>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getPrepareMotorcycleOwnershipTransferQrUrl: (motorcycleId: string) => string;
/**
 * Reuses the ownership transfer credential authority. The returned one-time credential is the payload to encode in a QR representation.
 * @summary Prepare the authenticated owner's QR transfer payload
 */
export declare const prepareMotorcycleOwnershipTransferQr: (motorcycleId: string, transferCredentialCreateRequest: TransferCredentialCreateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<TransferCredentialIssued>;
export declare const getPrepareMotorcycleOwnershipTransferQrMutationKey: () => readonly ["prepareMotorcycleOwnershipTransferQr"];
export declare const getPrepareMotorcycleOwnershipTransferQrMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof prepareMotorcycleOwnershipTransferQr>>, TError, PrepareMotorcycleOwnershipTransferQrMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof prepareMotorcycleOwnershipTransferQr>>, TError, PrepareMotorcycleOwnershipTransferQrMutationVariables, TContext>;
export type PrepareMotorcycleOwnershipTransferQrMutationResult = NonNullable<Awaited<ReturnType<typeof prepareMotorcycleOwnershipTransferQr>>>;
export type PrepareMotorcycleOwnershipTransferQrMutationBody = BodyType<TransferCredentialCreateRequest>;
export type PrepareMotorcycleOwnershipTransferQrMutationError = ErrorType<void | GarageLockedResponse>;
export type PrepareMotorcycleOwnershipTransferQrMutationVariables = {
    motorcycleId: string;
    data: BodyType<TransferCredentialCreateRequest>;
};
/**
* @summary Prepare the authenticated owner's QR transfer payload
*/
export declare const usePrepareMotorcycleOwnershipTransferQr: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof prepareMotorcycleOwnershipTransferQr>>, TError, PrepareMotorcycleOwnershipTransferQrMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof prepareMotorcycleOwnershipTransferQr>>, TError, PrepareMotorcycleOwnershipTransferQrMutationVariables, TContext>;
export declare const getRevokeMotorcycleTransferCredentialUrl: (motorcycleId: string, credentialId: string) => string;
export declare const revokeMotorcycleTransferCredential: (motorcycleId: string, credentialId: string, transferCredentialRevokeRequest: TransferCredentialRevokeRequest, options?: Parameters<typeof customFetch>[1]) => Promise<TransferCredentialMetadata>;
export declare const getRevokeMotorcycleTransferCredentialMutationKey: () => readonly ["revokeMotorcycleTransferCredential"];
export declare const getRevokeMotorcycleTransferCredentialMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof revokeMotorcycleTransferCredential>>, TError, RevokeMotorcycleTransferCredentialMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof revokeMotorcycleTransferCredential>>, TError, RevokeMotorcycleTransferCredentialMutationVariables, TContext>;
export type RevokeMotorcycleTransferCredentialMutationResult = NonNullable<Awaited<ReturnType<typeof revokeMotorcycleTransferCredential>>>;
export type RevokeMotorcycleTransferCredentialMutationBody = BodyType<TransferCredentialRevokeRequest>;
export type RevokeMotorcycleTransferCredentialMutationError = ErrorType<void>;
export type RevokeMotorcycleTransferCredentialMutationVariables = {
    motorcycleId: string;
    credentialId: string;
    data: BodyType<TransferCredentialRevokeRequest>;
};
export declare const useRevokeMotorcycleTransferCredential: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof revokeMotorcycleTransferCredential>>, TError, RevokeMotorcycleTransferCredentialMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof revokeMotorcycleTransferCredential>>, TError, RevokeMotorcycleTransferCredentialMutationVariables, TContext>;
export declare const getValidateMotorcycleTransferCredentialUrl: () => string;
export declare const validateMotorcycleTransferCredential: (transferCredentialValidateRequest: TransferCredentialValidateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<TransferCredentialValidation>;
export declare const getValidateMotorcycleTransferCredentialMutationKey: () => readonly ["validateMotorcycleTransferCredential"];
export declare const getValidateMotorcycleTransferCredentialMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof validateMotorcycleTransferCredential>>, TError, ValidateMotorcycleTransferCredentialMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof validateMotorcycleTransferCredential>>, TError, ValidateMotorcycleTransferCredentialMutationVariables, TContext>;
export type ValidateMotorcycleTransferCredentialMutationResult = NonNullable<Awaited<ReturnType<typeof validateMotorcycleTransferCredential>>>;
export type ValidateMotorcycleTransferCredentialMutationBody = BodyType<TransferCredentialValidateRequest>;
export type ValidateMotorcycleTransferCredentialMutationError = ErrorType<void | GarageLockedResponse>;
export type ValidateMotorcycleTransferCredentialMutationVariables = {
    data: BodyType<TransferCredentialValidateRequest>;
};
export declare const useValidateMotorcycleTransferCredential: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof validateMotorcycleTransferCredential>>, TError, ValidateMotorcycleTransferCredentialMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof validateMotorcycleTransferCredential>>, TError, ValidateMotorcycleTransferCredentialMutationVariables, TContext>;
export declare const getConfirmMotorcycleOwnershipTransferUrl: (credentialId: string) => string;
export declare const confirmMotorcycleOwnershipTransfer: (credentialId: string, transferConfirmRequest: TransferConfirmRequest, options?: Parameters<typeof customFetch>[1]) => Promise<TransferCompleted>;
export declare const getConfirmMotorcycleOwnershipTransferMutationKey: () => readonly ["confirmMotorcycleOwnershipTransfer"];
export declare const getConfirmMotorcycleOwnershipTransferMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof confirmMotorcycleOwnershipTransfer>>, TError, ConfirmMotorcycleOwnershipTransferMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof confirmMotorcycleOwnershipTransfer>>, TError, ConfirmMotorcycleOwnershipTransferMutationVariables, TContext>;
export type ConfirmMotorcycleOwnershipTransferMutationResult = NonNullable<Awaited<ReturnType<typeof confirmMotorcycleOwnershipTransfer>>>;
export type ConfirmMotorcycleOwnershipTransferMutationBody = BodyType<TransferConfirmRequest>;
export type ConfirmMotorcycleOwnershipTransferMutationError = ErrorType<void | GarageLockedResponse>;
export type ConfirmMotorcycleOwnershipTransferMutationVariables = {
    credentialId: string;
    data: BodyType<TransferConfirmRequest>;
};
export declare const useConfirmMotorcycleOwnershipTransfer: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof confirmMotorcycleOwnershipTransfer>>, TError, ConfirmMotorcycleOwnershipTransferMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof confirmMotorcycleOwnershipTransfer>>, TError, ConfirmMotorcycleOwnershipTransferMutationVariables, TContext>;
export declare const getListMotorcycleResourceUrl: (motorcycleId: string, resource: "rides" | "maintenance-schedules" | "maintenance-records" | "documents" | "fuel-logs" | "expenses" | "parts") => string;
export declare const listMotorcycleResource: (motorcycleId: string, resource: "rides" | "maintenance-schedules" | "maintenance-records" | "documents" | "fuel-logs" | "expenses" | "parts", options?: Parameters<typeof customFetch>[1]) => Promise<EvidenceResourceResponse[]>;
export declare const getListMotorcycleResourceQueryKey: (motorcycleId: string, resource: "rides" | "maintenance-schedules" | "maintenance-records" | "documents" | "fuel-logs" | "expenses" | "parts") => readonly [`/api/motorcycles/${string}/rides` | `/api/motorcycles/${string}/maintenance-schedules` | `/api/motorcycles/${string}/maintenance-records` | `/api/motorcycles/${string}/documents` | `/api/motorcycles/${string}/fuel-logs` | `/api/motorcycles/${string}/expenses` | `/api/motorcycles/${string}/parts`];
export declare const getListMotorcycleResourceQueryOptions: <TData = Awaited<ReturnType<typeof listMotorcycleResource>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, resource: "rides" | "maintenance-schedules" | "maintenance-records" | "documents" | "fuel-logs" | "expenses" | "parts", options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleResource>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleResource>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListMotorcycleResourceQueryResult = NonNullable<Awaited<ReturnType<typeof listMotorcycleResource>>>;
export type ListMotorcycleResourceQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useListMotorcycleResource<TData = Awaited<ReturnType<typeof listMotorcycleResource>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, resource: 'rides' | 'maintenance-schedules' | 'maintenance-records' | 'documents' | 'fuel-logs' | 'expenses' | 'parts', options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleResource>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listMotorcycleResource>>, TError, Awaited<ReturnType<typeof listMotorcycleResource>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListMotorcycleResource<TData = Awaited<ReturnType<typeof listMotorcycleResource>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, resource: 'rides' | 'maintenance-schedules' | 'maintenance-records' | 'documents' | 'fuel-logs' | 'expenses' | 'parts', options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleResource>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listMotorcycleResource>>, TError, Awaited<ReturnType<typeof listMotorcycleResource>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListMotorcycleResource<TData = Awaited<ReturnType<typeof listMotorcycleResource>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, resource: 'rides' | 'maintenance-schedules' | 'maintenance-records' | 'documents' | 'fuel-logs' | 'expenses' | 'parts', options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleResource>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateMotorcycleResourceUrl: (motorcycleId: string, resource: "rides" | "maintenance-schedules" | "maintenance-records" | "documents" | "fuel-logs" | "expenses" | "parts") => string;
export declare const createMotorcycleResource: (motorcycleId: string, resource: "rides" | "maintenance-schedules" | "maintenance-records" | "documents" | "fuel-logs" | "expenses" | "parts", createMotorcycleResourceBody: CreateMotorcycleResourceBody, options?: Parameters<typeof customFetch>[1]) => Promise<GarageResourceMutationResponse>;
export declare const getCreateMotorcycleResourceMutationKey: () => readonly ["createMotorcycleResource"];
export declare const getCreateMotorcycleResourceMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleResource>>, TError, CreateMotorcycleResourceMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleResource>>, TError, CreateMotorcycleResourceMutationVariables, TContext>;
export type CreateMotorcycleResourceMutationResult = NonNullable<Awaited<ReturnType<typeof createMotorcycleResource>>>;
export type CreateMotorcycleResourceMutationBody = BodyType<CreateMotorcycleResourceBody>;
export type CreateMotorcycleResourceMutationError = ErrorType<void | GarageLockedResponse>;
export type CreateMotorcycleResourceMutationVariables = {
    motorcycleId: string;
    resource: 'rides' | 'maintenance-schedules' | 'maintenance-records' | 'documents' | 'fuel-logs' | 'expenses' | 'parts';
    data: BodyType<CreateMotorcycleResourceBody>;
};
export declare const useCreateMotorcycleResource: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleResource>>, TError, CreateMotorcycleResourceMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createMotorcycleResource>>, TError, CreateMotorcycleResourceMutationVariables, TContext>;
export declare const getUpdateMotorcycleResourceUrl: (motorcycleId: string, resource: "rides" | "maintenance-schedules" | "maintenance-records" | "documents" | "fuel-logs" | "expenses" | "parts", id: string) => string;
export declare const updateMotorcycleResource: (motorcycleId: string, resource: "rides" | "maintenance-schedules" | "maintenance-records" | "documents" | "fuel-logs" | "expenses" | "parts", id: string, updateMotorcycleResourceBody: UpdateMotorcycleResourceBody, options?: Parameters<typeof customFetch>[1]) => Promise<EvidenceResourceResponse>;
export declare const getUpdateMotorcycleResourceMutationKey: () => readonly ["updateMotorcycleResource"];
export declare const getUpdateMotorcycleResourceMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMotorcycleResource>>, TError, UpdateMotorcycleResourceMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateMotorcycleResource>>, TError, UpdateMotorcycleResourceMutationVariables, TContext>;
export type UpdateMotorcycleResourceMutationResult = NonNullable<Awaited<ReturnType<typeof updateMotorcycleResource>>>;
export type UpdateMotorcycleResourceMutationBody = BodyType<UpdateMotorcycleResourceBody>;
export type UpdateMotorcycleResourceMutationError = ErrorType<void | GarageLockedResponse>;
export type UpdateMotorcycleResourceMutationVariables = {
    motorcycleId: string;
    resource: 'rides' | 'maintenance-schedules' | 'maintenance-records' | 'documents' | 'fuel-logs' | 'expenses' | 'parts';
    id: string;
    data: BodyType<UpdateMotorcycleResourceBody>;
};
export declare const useUpdateMotorcycleResource: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMotorcycleResource>>, TError, UpdateMotorcycleResourceMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof updateMotorcycleResource>>, TError, UpdateMotorcycleResourceMutationVariables, TContext>;
export declare const getDeleteMotorcycleResourceUrl: (motorcycleId: string, resource: "rides" | "maintenance-schedules" | "maintenance-records" | "documents" | "fuel-logs" | "expenses" | "parts", id: string) => string;
export declare const deleteMotorcycleResource: (motorcycleId: string, resource: "rides" | "maintenance-schedules" | "maintenance-records" | "documents" | "fuel-logs" | "expenses" | "parts", id: string, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getDeleteMotorcycleResourceMutationKey: () => readonly ["deleteMotorcycleResource"];
export declare const getDeleteMotorcycleResourceMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteMotorcycleResource>>, TError, DeleteMotorcycleResourceMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof deleteMotorcycleResource>>, TError, DeleteMotorcycleResourceMutationVariables, TContext>;
export type DeleteMotorcycleResourceMutationResult = NonNullable<Awaited<ReturnType<typeof deleteMotorcycleResource>>>;
export type DeleteMotorcycleResourceMutationError = ErrorType<void | GarageLockedResponse>;
export type DeleteMotorcycleResourceMutationVariables = {
    motorcycleId: string;
    resource: 'rides' | 'maintenance-schedules' | 'maintenance-records' | 'documents' | 'fuel-logs' | 'expenses' | 'parts';
    id: string;
};
export declare const useDeleteMotorcycleResource: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteMotorcycleResource>>, TError, DeleteMotorcycleResourceMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof deleteMotorcycleResource>>, TError, DeleteMotorcycleResourceMutationVariables, TContext>;
export declare const getListApplicableManufacturerSourcesUrl: (motorcycleId: string, params?: ListApplicableManufacturerSourcesParams) => string;
export declare const listApplicableManufacturerSources: (motorcycleId: string, params?: ListApplicableManufacturerSourcesParams, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerSource[]>;
export declare const getListApplicableManufacturerSourcesQueryKey: (motorcycleId: string, params?: ListApplicableManufacturerSourcesParams) => readonly [`/api/motorcycles/${string}/manufacturer-sources`, ...ListApplicableManufacturerSourcesParams[]];
export declare const getListApplicableManufacturerSourcesQueryOptions: <TData = Awaited<ReturnType<typeof listApplicableManufacturerSources>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params?: ListApplicableManufacturerSourcesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listApplicableManufacturerSources>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listApplicableManufacturerSources>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListApplicableManufacturerSourcesQueryResult = NonNullable<Awaited<ReturnType<typeof listApplicableManufacturerSources>>>;
export type ListApplicableManufacturerSourcesQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useListApplicableManufacturerSources<TData = Awaited<ReturnType<typeof listApplicableManufacturerSources>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params: undefined | ListApplicableManufacturerSourcesParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listApplicableManufacturerSources>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listApplicableManufacturerSources>>, TError, Awaited<ReturnType<typeof listApplicableManufacturerSources>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListApplicableManufacturerSources<TData = Awaited<ReturnType<typeof listApplicableManufacturerSources>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params?: ListApplicableManufacturerSourcesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listApplicableManufacturerSources>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listApplicableManufacturerSources>>, TError, Awaited<ReturnType<typeof listApplicableManufacturerSources>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListApplicableManufacturerSources<TData = Awaited<ReturnType<typeof listApplicableManufacturerSources>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params?: ListApplicableManufacturerSourcesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listApplicableManufacturerSources>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListManufacturerSourcesUrl: (params?: ListManufacturerSourcesParams) => string;
export declare const listManufacturerSources: (params?: ListManufacturerSourcesParams, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerSourceListResponse>;
export declare const getListManufacturerSourcesQueryKey: (params?: ListManufacturerSourcesParams) => readonly ["/api/knowledge/sources", ...ListManufacturerSourcesParams[]];
export declare const getListManufacturerSourcesQueryOptions: <TData = Awaited<ReturnType<typeof listManufacturerSources>>, TError = ErrorType<void>>(params?: ListManufacturerSourcesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSources>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSources>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListManufacturerSourcesQueryResult = NonNullable<Awaited<ReturnType<typeof listManufacturerSources>>>;
export type ListManufacturerSourcesQueryError = ErrorType<void>;
export declare function useListManufacturerSources<TData = Awaited<ReturnType<typeof listManufacturerSources>>, TError = ErrorType<void>>(params: undefined | ListManufacturerSourcesParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSources>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listManufacturerSources>>, TError, Awaited<ReturnType<typeof listManufacturerSources>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListManufacturerSources<TData = Awaited<ReturnType<typeof listManufacturerSources>>, TError = ErrorType<void>>(params?: ListManufacturerSourcesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSources>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listManufacturerSources>>, TError, Awaited<ReturnType<typeof listManufacturerSources>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListManufacturerSources<TData = Awaited<ReturnType<typeof listManufacturerSources>>, TError = ErrorType<void>>(params?: ListManufacturerSourcesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSources>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateManufacturerSourceUrl: () => string;
export declare const createManufacturerSource: (manufacturerSourceCreateRequest: ManufacturerSourceCreateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerSource>;
export declare const getCreateManufacturerSourceMutationKey: () => readonly ["createManufacturerSource"];
export declare const getCreateManufacturerSourceMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createManufacturerSource>>, TError, CreateManufacturerSourceMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createManufacturerSource>>, TError, CreateManufacturerSourceMutationVariables, TContext>;
export type CreateManufacturerSourceMutationResult = NonNullable<Awaited<ReturnType<typeof createManufacturerSource>>>;
export type CreateManufacturerSourceMutationBody = BodyType<ManufacturerSourceCreateRequest>;
export type CreateManufacturerSourceMutationError = ErrorType<void>;
export type CreateManufacturerSourceMutationVariables = {
    data: BodyType<ManufacturerSourceCreateRequest>;
};
export declare const useCreateManufacturerSource: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createManufacturerSource>>, TError, CreateManufacturerSourceMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createManufacturerSource>>, TError, CreateManufacturerSourceMutationVariables, TContext>;
export declare const getGetManufacturerSourceUrl: (sourceId: string) => string;
export declare const getManufacturerSource: (sourceId: string, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerSource>;
export declare const getGetManufacturerSourceQueryKey: (sourceId: string) => readonly [`/api/knowledge/sources/${string}`];
export declare const getGetManufacturerSourceQueryOptions: <TData = Awaited<ReturnType<typeof getManufacturerSource>>, TError = ErrorType<void | GarageLockedResponse>>(sourceId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSource>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSource>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetManufacturerSourceQueryResult = NonNullable<Awaited<ReturnType<typeof getManufacturerSource>>>;
export type GetManufacturerSourceQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useGetManufacturerSource<TData = Awaited<ReturnType<typeof getManufacturerSource>>, TError = ErrorType<void | GarageLockedResponse>>(sourceId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSource>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getManufacturerSource>>, TError, Awaited<ReturnType<typeof getManufacturerSource>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetManufacturerSource<TData = Awaited<ReturnType<typeof getManufacturerSource>>, TError = ErrorType<void | GarageLockedResponse>>(sourceId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSource>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getManufacturerSource>>, TError, Awaited<ReturnType<typeof getManufacturerSource>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetManufacturerSource<TData = Awaited<ReturnType<typeof getManufacturerSource>>, TError = ErrorType<void | GarageLockedResponse>>(sourceId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSource>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetManufacturerSourceProvenanceUrl: (sourceId: string) => string;
export declare const getManufacturerSourceProvenance: (sourceId: string, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerSourceProvenance>;
export declare const getGetManufacturerSourceProvenanceQueryKey: (sourceId: string) => readonly [`/api/knowledge/sources/${string}/provenance`];
export declare const getGetManufacturerSourceProvenanceQueryOptions: <TData = Awaited<ReturnType<typeof getManufacturerSourceProvenance>>, TError = ErrorType<void>>(sourceId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSourceProvenance>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSourceProvenance>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetManufacturerSourceProvenanceQueryResult = NonNullable<Awaited<ReturnType<typeof getManufacturerSourceProvenance>>>;
export type GetManufacturerSourceProvenanceQueryError = ErrorType<void>;
export declare function useGetManufacturerSourceProvenance<TData = Awaited<ReturnType<typeof getManufacturerSourceProvenance>>, TError = ErrorType<void>>(sourceId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSourceProvenance>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getManufacturerSourceProvenance>>, TError, Awaited<ReturnType<typeof getManufacturerSourceProvenance>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetManufacturerSourceProvenance<TData = Awaited<ReturnType<typeof getManufacturerSourceProvenance>>, TError = ErrorType<void>>(sourceId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSourceProvenance>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getManufacturerSourceProvenance>>, TError, Awaited<ReturnType<typeof getManufacturerSourceProvenance>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetManufacturerSourceProvenance<TData = Awaited<ReturnType<typeof getManufacturerSourceProvenance>>, TError = ErrorType<void>>(sourceId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSourceProvenance>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListManufacturerSourceVersionsUrl: (sourceId: string) => string;
export declare const listManufacturerSourceVersions: (sourceId: string, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerSourceVersion[]>;
export declare const getListManufacturerSourceVersionsQueryKey: (sourceId: string) => readonly [`/api/knowledge/sources/${string}/versions`];
export declare const getListManufacturerSourceVersionsQueryOptions: <TData = Awaited<ReturnType<typeof listManufacturerSourceVersions>>, TError = ErrorType<void>>(sourceId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSourceVersions>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSourceVersions>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListManufacturerSourceVersionsQueryResult = NonNullable<Awaited<ReturnType<typeof listManufacturerSourceVersions>>>;
export type ListManufacturerSourceVersionsQueryError = ErrorType<void>;
export declare function useListManufacturerSourceVersions<TData = Awaited<ReturnType<typeof listManufacturerSourceVersions>>, TError = ErrorType<void>>(sourceId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSourceVersions>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listManufacturerSourceVersions>>, TError, Awaited<ReturnType<typeof listManufacturerSourceVersions>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListManufacturerSourceVersions<TData = Awaited<ReturnType<typeof listManufacturerSourceVersions>>, TError = ErrorType<void>>(sourceId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSourceVersions>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listManufacturerSourceVersions>>, TError, Awaited<ReturnType<typeof listManufacturerSourceVersions>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListManufacturerSourceVersions<TData = Awaited<ReturnType<typeof listManufacturerSourceVersions>>, TError = ErrorType<void>>(sourceId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSourceVersions>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateManufacturerSourceVersionUrl: (sourceId: string) => string;
export declare const createManufacturerSourceVersion: (sourceId: string, manufacturerSourceVersionCreateRequest: ManufacturerSourceVersionCreateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerSourceVersion>;
export declare const getCreateManufacturerSourceVersionMutationKey: () => readonly ["createManufacturerSourceVersion"];
export declare const getCreateManufacturerSourceVersionMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createManufacturerSourceVersion>>, TError, CreateManufacturerSourceVersionMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createManufacturerSourceVersion>>, TError, CreateManufacturerSourceVersionMutationVariables, TContext>;
export type CreateManufacturerSourceVersionMutationResult = NonNullable<Awaited<ReturnType<typeof createManufacturerSourceVersion>>>;
export type CreateManufacturerSourceVersionMutationBody = BodyType<ManufacturerSourceVersionCreateRequest>;
export type CreateManufacturerSourceVersionMutationError = ErrorType<void>;
export type CreateManufacturerSourceVersionMutationVariables = {
    sourceId: string;
    data: BodyType<ManufacturerSourceVersionCreateRequest>;
};
export declare const useCreateManufacturerSourceVersion: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createManufacturerSourceVersion>>, TError, CreateManufacturerSourceVersionMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createManufacturerSourceVersion>>, TError, CreateManufacturerSourceVersionMutationVariables, TContext>;
export declare const getGetManufacturerSourceVersionUrl: (sourceId: string, versionId: string) => string;
export declare const getManufacturerSourceVersion: (sourceId: string, versionId: string, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerSourceVersion>;
export declare const getGetManufacturerSourceVersionQueryKey: (sourceId: string, versionId: string) => readonly [`/api/knowledge/sources/${string}/versions/${string}`];
export declare const getGetManufacturerSourceVersionQueryOptions: <TData = Awaited<ReturnType<typeof getManufacturerSourceVersion>>, TError = ErrorType<void>>(sourceId: string, versionId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSourceVersion>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSourceVersion>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetManufacturerSourceVersionQueryResult = NonNullable<Awaited<ReturnType<typeof getManufacturerSourceVersion>>>;
export type GetManufacturerSourceVersionQueryError = ErrorType<void>;
export declare function useGetManufacturerSourceVersion<TData = Awaited<ReturnType<typeof getManufacturerSourceVersion>>, TError = ErrorType<void>>(sourceId: string, versionId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSourceVersion>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getManufacturerSourceVersion>>, TError, Awaited<ReturnType<typeof getManufacturerSourceVersion>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetManufacturerSourceVersion<TData = Awaited<ReturnType<typeof getManufacturerSourceVersion>>, TError = ErrorType<void>>(sourceId: string, versionId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSourceVersion>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getManufacturerSourceVersion>>, TError, Awaited<ReturnType<typeof getManufacturerSourceVersion>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetManufacturerSourceVersion<TData = Awaited<ReturnType<typeof getManufacturerSourceVersion>>, TError = ErrorType<void>>(sourceId: string, versionId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getManufacturerSourceVersion>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListManufacturerSourceChunksUrl: (sourceId: string, versionId: string) => string;
export declare const listManufacturerSourceChunks: (sourceId: string, versionId: string, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerExtractedChunk[]>;
export declare const getListManufacturerSourceChunksQueryKey: (sourceId: string, versionId: string) => readonly [`/api/knowledge/sources/${string}/versions/${string}/chunks`];
export declare const getListManufacturerSourceChunksQueryOptions: <TData = Awaited<ReturnType<typeof listManufacturerSourceChunks>>, TError = ErrorType<void>>(sourceId: string, versionId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSourceChunks>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSourceChunks>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListManufacturerSourceChunksQueryResult = NonNullable<Awaited<ReturnType<typeof listManufacturerSourceChunks>>>;
export type ListManufacturerSourceChunksQueryError = ErrorType<void>;
export declare function useListManufacturerSourceChunks<TData = Awaited<ReturnType<typeof listManufacturerSourceChunks>>, TError = ErrorType<void>>(sourceId: string, versionId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSourceChunks>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listManufacturerSourceChunks>>, TError, Awaited<ReturnType<typeof listManufacturerSourceChunks>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListManufacturerSourceChunks<TData = Awaited<ReturnType<typeof listManufacturerSourceChunks>>, TError = ErrorType<void>>(sourceId: string, versionId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSourceChunks>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listManufacturerSourceChunks>>, TError, Awaited<ReturnType<typeof listManufacturerSourceChunks>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListManufacturerSourceChunks<TData = Awaited<ReturnType<typeof listManufacturerSourceChunks>>, TError = ErrorType<void>>(sourceId: string, versionId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerSourceChunks>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateManufacturerSourceChunkUrl: (sourceId: string, versionId: string) => string;
export declare const createManufacturerSourceChunk: (sourceId: string, versionId: string, manufacturerChunkCreateRequest: ManufacturerChunkCreateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerExtractedChunk>;
export declare const getCreateManufacturerSourceChunkMutationKey: () => readonly ["createManufacturerSourceChunk"];
export declare const getCreateManufacturerSourceChunkMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createManufacturerSourceChunk>>, TError, CreateManufacturerSourceChunkMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createManufacturerSourceChunk>>, TError, CreateManufacturerSourceChunkMutationVariables, TContext>;
export type CreateManufacturerSourceChunkMutationResult = NonNullable<Awaited<ReturnType<typeof createManufacturerSourceChunk>>>;
export type CreateManufacturerSourceChunkMutationBody = BodyType<ManufacturerChunkCreateRequest>;
export type CreateManufacturerSourceChunkMutationError = ErrorType<void>;
export type CreateManufacturerSourceChunkMutationVariables = {
    sourceId: string;
    versionId: string;
    data: BodyType<ManufacturerChunkCreateRequest>;
};
export declare const useCreateManufacturerSourceChunk: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createManufacturerSourceChunk>>, TError, CreateManufacturerSourceChunkMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createManufacturerSourceChunk>>, TError, CreateManufacturerSourceChunkMutationVariables, TContext>;
export declare const getListManufacturerFactsUrl: (sourceId: string, versionId: string) => string;
export declare const listManufacturerFacts: (sourceId: string, versionId: string, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerFact[]>;
export declare const getListManufacturerFactsQueryKey: (sourceId: string, versionId: string) => readonly [`/api/knowledge/sources/${string}/versions/${string}/facts`];
export declare const getListManufacturerFactsQueryOptions: <TData = Awaited<ReturnType<typeof listManufacturerFacts>>, TError = ErrorType<void>>(sourceId: string, versionId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerFacts>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listManufacturerFacts>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListManufacturerFactsQueryResult = NonNullable<Awaited<ReturnType<typeof listManufacturerFacts>>>;
export type ListManufacturerFactsQueryError = ErrorType<void>;
export declare function useListManufacturerFacts<TData = Awaited<ReturnType<typeof listManufacturerFacts>>, TError = ErrorType<void>>(sourceId: string, versionId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerFacts>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listManufacturerFacts>>, TError, Awaited<ReturnType<typeof listManufacturerFacts>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListManufacturerFacts<TData = Awaited<ReturnType<typeof listManufacturerFacts>>, TError = ErrorType<void>>(sourceId: string, versionId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerFacts>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listManufacturerFacts>>, TError, Awaited<ReturnType<typeof listManufacturerFacts>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListManufacturerFacts<TData = Awaited<ReturnType<typeof listManufacturerFacts>>, TError = ErrorType<void>>(sourceId: string, versionId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerFacts>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateManufacturerFactUrl: (sourceId: string, versionId: string) => string;
export declare const createManufacturerFact: (sourceId: string, versionId: string, manufacturerFactCreateRequest: ManufacturerFactCreateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerFact>;
export declare const getCreateManufacturerFactMutationKey: () => readonly ["createManufacturerFact"];
export declare const getCreateManufacturerFactMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createManufacturerFact>>, TError, CreateManufacturerFactMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createManufacturerFact>>, TError, CreateManufacturerFactMutationVariables, TContext>;
export type CreateManufacturerFactMutationResult = NonNullable<Awaited<ReturnType<typeof createManufacturerFact>>>;
export type CreateManufacturerFactMutationBody = BodyType<ManufacturerFactCreateRequest>;
export type CreateManufacturerFactMutationError = ErrorType<void>;
export type CreateManufacturerFactMutationVariables = {
    sourceId: string;
    versionId: string;
    data: BodyType<ManufacturerFactCreateRequest>;
};
export declare const useCreateManufacturerFact: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createManufacturerFact>>, TError, CreateManufacturerFactMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createManufacturerFact>>, TError, CreateManufacturerFactMutationVariables, TContext>;
export declare const getTransitionManufacturerSourceStatusUrl: (sourceId: string) => string;
export declare const transitionManufacturerSourceStatus: (sourceId: string, knowledgeStatusRequest: KnowledgeStatusRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerSource>;
export declare const getTransitionManufacturerSourceStatusMutationKey: () => readonly ["transitionManufacturerSourceStatus"];
export declare const getTransitionManufacturerSourceStatusMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof transitionManufacturerSourceStatus>>, TError, TransitionManufacturerSourceStatusMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof transitionManufacturerSourceStatus>>, TError, TransitionManufacturerSourceStatusMutationVariables, TContext>;
export type TransitionManufacturerSourceStatusMutationResult = NonNullable<Awaited<ReturnType<typeof transitionManufacturerSourceStatus>>>;
export type TransitionManufacturerSourceStatusMutationBody = BodyType<KnowledgeStatusRequest>;
export type TransitionManufacturerSourceStatusMutationError = ErrorType<void>;
export type TransitionManufacturerSourceStatusMutationVariables = {
    sourceId: string;
    data: BodyType<KnowledgeStatusRequest>;
};
export declare const useTransitionManufacturerSourceStatus: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof transitionManufacturerSourceStatus>>, TError, TransitionManufacturerSourceStatusMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof transitionManufacturerSourceStatus>>, TError, TransitionManufacturerSourceStatusMutationVariables, TContext>;
export declare const getReviewManufacturerSourceVerificationUrl: (sourceId: string) => string;
export declare const reviewManufacturerSourceVerification: (sourceId: string, knowledgeVerificationRequest: KnowledgeVerificationRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerSource>;
export declare const getReviewManufacturerSourceVerificationMutationKey: () => readonly ["reviewManufacturerSourceVerification"];
export declare const getReviewManufacturerSourceVerificationMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof reviewManufacturerSourceVerification>>, TError, ReviewManufacturerSourceVerificationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof reviewManufacturerSourceVerification>>, TError, ReviewManufacturerSourceVerificationMutationVariables, TContext>;
export type ReviewManufacturerSourceVerificationMutationResult = NonNullable<Awaited<ReturnType<typeof reviewManufacturerSourceVerification>>>;
export type ReviewManufacturerSourceVerificationMutationBody = BodyType<KnowledgeVerificationRequest>;
export type ReviewManufacturerSourceVerificationMutationError = ErrorType<void>;
export type ReviewManufacturerSourceVerificationMutationVariables = {
    sourceId: string;
    data: BodyType<KnowledgeVerificationRequest>;
};
export declare const useReviewManufacturerSourceVerification: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof reviewManufacturerSourceVerification>>, TError, ReviewManufacturerSourceVerificationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof reviewManufacturerSourceVerification>>, TError, ReviewManufacturerSourceVerificationMutationVariables, TContext>;
export declare const getListManufacturerFactConflictsUrl: (sourceId: string) => string;
export declare const listManufacturerFactConflicts: (sourceId: string, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerFactConflict[]>;
export declare const getListManufacturerFactConflictsQueryKey: (sourceId: string) => readonly [`/api/knowledge/sources/${string}/conflicts`];
export declare const getListManufacturerFactConflictsQueryOptions: <TData = Awaited<ReturnType<typeof listManufacturerFactConflicts>>, TError = ErrorType<void>>(sourceId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerFactConflicts>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listManufacturerFactConflicts>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListManufacturerFactConflictsQueryResult = NonNullable<Awaited<ReturnType<typeof listManufacturerFactConflicts>>>;
export type ListManufacturerFactConflictsQueryError = ErrorType<void>;
export declare function useListManufacturerFactConflicts<TData = Awaited<ReturnType<typeof listManufacturerFactConflicts>>, TError = ErrorType<void>>(sourceId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerFactConflicts>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listManufacturerFactConflicts>>, TError, Awaited<ReturnType<typeof listManufacturerFactConflicts>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListManufacturerFactConflicts<TData = Awaited<ReturnType<typeof listManufacturerFactConflicts>>, TError = ErrorType<void>>(sourceId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerFactConflicts>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listManufacturerFactConflicts>>, TError, Awaited<ReturnType<typeof listManufacturerFactConflicts>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListManufacturerFactConflicts<TData = Awaited<ReturnType<typeof listManufacturerFactConflicts>>, TError = ErrorType<void>>(sourceId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerFactConflicts>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getTransitionManufacturerSourceVersionStatusUrl: (sourceId: string, versionId: string) => string;
export declare const transitionManufacturerSourceVersionStatus: (sourceId: string, versionId: string, knowledgeStatusRequest: KnowledgeStatusRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerSourceVersion>;
export declare const getTransitionManufacturerSourceVersionStatusMutationKey: () => readonly ["transitionManufacturerSourceVersionStatus"];
export declare const getTransitionManufacturerSourceVersionStatusMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof transitionManufacturerSourceVersionStatus>>, TError, TransitionManufacturerSourceVersionStatusMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof transitionManufacturerSourceVersionStatus>>, TError, TransitionManufacturerSourceVersionStatusMutationVariables, TContext>;
export type TransitionManufacturerSourceVersionStatusMutationResult = NonNullable<Awaited<ReturnType<typeof transitionManufacturerSourceVersionStatus>>>;
export type TransitionManufacturerSourceVersionStatusMutationBody = BodyType<KnowledgeStatusRequest>;
export type TransitionManufacturerSourceVersionStatusMutationError = ErrorType<void>;
export type TransitionManufacturerSourceVersionStatusMutationVariables = {
    sourceId: string;
    versionId: string;
    data: BodyType<KnowledgeStatusRequest>;
};
export declare const useTransitionManufacturerSourceVersionStatus: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof transitionManufacturerSourceVersionStatus>>, TError, TransitionManufacturerSourceVersionStatusMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof transitionManufacturerSourceVersionStatus>>, TError, TransitionManufacturerSourceVersionStatusMutationVariables, TContext>;
export declare const getReviewManufacturerSourceVersionVerificationUrl: (sourceId: string, versionId: string) => string;
export declare const reviewManufacturerSourceVersionVerification: (sourceId: string, versionId: string, knowledgeVerificationRequest: KnowledgeVerificationRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerSourceVersion>;
export declare const getReviewManufacturerSourceVersionVerificationMutationKey: () => readonly ["reviewManufacturerSourceVersionVerification"];
export declare const getReviewManufacturerSourceVersionVerificationMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof reviewManufacturerSourceVersionVerification>>, TError, ReviewManufacturerSourceVersionVerificationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof reviewManufacturerSourceVersionVerification>>, TError, ReviewManufacturerSourceVersionVerificationMutationVariables, TContext>;
export type ReviewManufacturerSourceVersionVerificationMutationResult = NonNullable<Awaited<ReturnType<typeof reviewManufacturerSourceVersionVerification>>>;
export type ReviewManufacturerSourceVersionVerificationMutationBody = BodyType<KnowledgeVerificationRequest>;
export type ReviewManufacturerSourceVersionVerificationMutationError = ErrorType<void>;
export type ReviewManufacturerSourceVersionVerificationMutationVariables = {
    sourceId: string;
    versionId: string;
    data: BodyType<KnowledgeVerificationRequest>;
};
export declare const useReviewManufacturerSourceVersionVerification: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof reviewManufacturerSourceVersionVerification>>, TError, ReviewManufacturerSourceVersionVerificationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof reviewManufacturerSourceVersionVerification>>, TError, ReviewManufacturerSourceVersionVerificationMutationVariables, TContext>;
export declare const getCreateManufacturerFactConflictUrl: () => string;
export declare const createManufacturerFactConflict: (manufacturerConflictCreateRequest: ManufacturerConflictCreateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerFactConflict>;
export declare const getCreateManufacturerFactConflictMutationKey: () => readonly ["createManufacturerFactConflict"];
export declare const getCreateManufacturerFactConflictMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createManufacturerFactConflict>>, TError, CreateManufacturerFactConflictMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createManufacturerFactConflict>>, TError, CreateManufacturerFactConflictMutationVariables, TContext>;
export type CreateManufacturerFactConflictMutationResult = NonNullable<Awaited<ReturnType<typeof createManufacturerFactConflict>>>;
export type CreateManufacturerFactConflictMutationBody = BodyType<ManufacturerConflictCreateRequest>;
export type CreateManufacturerFactConflictMutationError = ErrorType<void>;
export type CreateManufacturerFactConflictMutationVariables = {
    data: BodyType<ManufacturerConflictCreateRequest>;
};
export declare const useCreateManufacturerFactConflict: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createManufacturerFactConflict>>, TError, CreateManufacturerFactConflictMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createManufacturerFactConflict>>, TError, CreateManufacturerFactConflictMutationVariables, TContext>;
export declare const getReviewManufacturerFactConflictUrl: (conflictId: string) => string;
export declare const reviewManufacturerFactConflict: (conflictId: string, knowledgeConflictReviewRequest: KnowledgeConflictReviewRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerFactConflict>;
export declare const getReviewManufacturerFactConflictMutationKey: () => readonly ["reviewManufacturerFactConflict"];
export declare const getReviewManufacturerFactConflictMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof reviewManufacturerFactConflict>>, TError, ReviewManufacturerFactConflictMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof reviewManufacturerFactConflict>>, TError, ReviewManufacturerFactConflictMutationVariables, TContext>;
export type ReviewManufacturerFactConflictMutationResult = NonNullable<Awaited<ReturnType<typeof reviewManufacturerFactConflict>>>;
export type ReviewManufacturerFactConflictMutationBody = BodyType<KnowledgeConflictReviewRequest>;
export type ReviewManufacturerFactConflictMutationError = ErrorType<void>;
export type ReviewManufacturerFactConflictMutationVariables = {
    conflictId: string;
    data: BodyType<KnowledgeConflictReviewRequest>;
};
export declare const useReviewManufacturerFactConflict: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof reviewManufacturerFactConflict>>, TError, ReviewManufacturerFactConflictMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof reviewManufacturerFactConflict>>, TError, ReviewManufacturerFactConflictMutationVariables, TContext>;
export declare const getListManufacturerKnowledgeProfilesUrl: (params?: ListManufacturerKnowledgeProfilesParams) => string;
export declare const listManufacturerKnowledgeProfiles: (params?: ListManufacturerKnowledgeProfilesParams, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerKnowledgeProfileListResponse>;
export declare const getListManufacturerKnowledgeProfilesQueryKey: (params?: ListManufacturerKnowledgeProfilesParams) => readonly ["/api/knowledge/profiles", ...ListManufacturerKnowledgeProfilesParams[]];
export declare const getListManufacturerKnowledgeProfilesQueryOptions: <TData = Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>, TError = ErrorType<void>>(params?: ListManufacturerKnowledgeProfilesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListManufacturerKnowledgeProfilesQueryResult = NonNullable<Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>>;
export type ListManufacturerKnowledgeProfilesQueryError = ErrorType<void>;
export declare function useListManufacturerKnowledgeProfiles<TData = Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>, TError = ErrorType<void>>(params: undefined | ListManufacturerKnowledgeProfilesParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>, TError, Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListManufacturerKnowledgeProfiles<TData = Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>, TError = ErrorType<void>>(params?: ListManufacturerKnowledgeProfilesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>, TError, Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListManufacturerKnowledgeProfiles<TData = Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>, TError = ErrorType<void>>(params?: ListManufacturerKnowledgeProfilesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listManufacturerKnowledgeProfiles>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateOrReuseManufacturerKnowledgeProfileUrl: () => string;
export declare const createOrReuseManufacturerKnowledgeProfile: (manufacturerKnowledgeProfileCreateRequest: ManufacturerKnowledgeProfileCreateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerKnowledgeProfileEnvelope>;
export declare const getCreateOrReuseManufacturerKnowledgeProfileMutationKey: () => readonly ["createOrReuseManufacturerKnowledgeProfile"];
export declare const getCreateOrReuseManufacturerKnowledgeProfileMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createOrReuseManufacturerKnowledgeProfile>>, TError, CreateOrReuseManufacturerKnowledgeProfileMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createOrReuseManufacturerKnowledgeProfile>>, TError, CreateOrReuseManufacturerKnowledgeProfileMutationVariables, TContext>;
export type CreateOrReuseManufacturerKnowledgeProfileMutationResult = NonNullable<Awaited<ReturnType<typeof createOrReuseManufacturerKnowledgeProfile>>>;
export type CreateOrReuseManufacturerKnowledgeProfileMutationBody = BodyType<ManufacturerKnowledgeProfileCreateRequest>;
export type CreateOrReuseManufacturerKnowledgeProfileMutationError = ErrorType<void>;
export type CreateOrReuseManufacturerKnowledgeProfileMutationVariables = {
    data: BodyType<ManufacturerKnowledgeProfileCreateRequest>;
};
export declare const useCreateOrReuseManufacturerKnowledgeProfile: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createOrReuseManufacturerKnowledgeProfile>>, TError, CreateOrReuseManufacturerKnowledgeProfileMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createOrReuseManufacturerKnowledgeProfile>>, TError, CreateOrReuseManufacturerKnowledgeProfileMutationVariables, TContext>;
export declare const getTransitionManufacturerKnowledgeProfileStatusUrl: (profileId: string) => string;
export declare const transitionManufacturerKnowledgeProfileStatus: (profileId: string, knowledgeProfileStatusRequest: KnowledgeProfileStatusRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerKnowledgeProfile>;
export declare const getTransitionManufacturerKnowledgeProfileStatusMutationKey: () => readonly ["transitionManufacturerKnowledgeProfileStatus"];
export declare const getTransitionManufacturerKnowledgeProfileStatusMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof transitionManufacturerKnowledgeProfileStatus>>, TError, TransitionManufacturerKnowledgeProfileStatusMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof transitionManufacturerKnowledgeProfileStatus>>, TError, TransitionManufacturerKnowledgeProfileStatusMutationVariables, TContext>;
export type TransitionManufacturerKnowledgeProfileStatusMutationResult = NonNullable<Awaited<ReturnType<typeof transitionManufacturerKnowledgeProfileStatus>>>;
export type TransitionManufacturerKnowledgeProfileStatusMutationBody = BodyType<KnowledgeProfileStatusRequest>;
export type TransitionManufacturerKnowledgeProfileStatusMutationError = ErrorType<void>;
export type TransitionManufacturerKnowledgeProfileStatusMutationVariables = {
    profileId: string;
    data: BodyType<KnowledgeProfileStatusRequest>;
};
export declare const useTransitionManufacturerKnowledgeProfileStatus: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof transitionManufacturerKnowledgeProfileStatus>>, TError, TransitionManufacturerKnowledgeProfileStatusMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof transitionManufacturerKnowledgeProfileStatus>>, TError, TransitionManufacturerKnowledgeProfileStatusMutationVariables, TContext>;
export declare const getLinkManufacturerSourceToProfileUrl: (profileId: string, sourceId: string) => string;
export declare const linkManufacturerSourceToProfile: (profileId: string, sourceId: string, knowledgeProfileSourceLinkRequest: KnowledgeProfileSourceLinkRequest, options?: Parameters<typeof customFetch>[1]) => Promise<ManufacturerKnowledgeProfileSource>;
export declare const getLinkManufacturerSourceToProfileMutationKey: () => readonly ["linkManufacturerSourceToProfile"];
export declare const getLinkManufacturerSourceToProfileMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof linkManufacturerSourceToProfile>>, TError, LinkManufacturerSourceToProfileMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof linkManufacturerSourceToProfile>>, TError, LinkManufacturerSourceToProfileMutationVariables, TContext>;
export type LinkManufacturerSourceToProfileMutationResult = NonNullable<Awaited<ReturnType<typeof linkManufacturerSourceToProfile>>>;
export type LinkManufacturerSourceToProfileMutationBody = BodyType<KnowledgeProfileSourceLinkRequest>;
export type LinkManufacturerSourceToProfileMutationError = ErrorType<void>;
export type LinkManufacturerSourceToProfileMutationVariables = {
    profileId: string;
    sourceId: string;
    data: BodyType<KnowledgeProfileSourceLinkRequest>;
};
export declare const useLinkManufacturerSourceToProfile: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof linkManufacturerSourceToProfile>>, TError, LinkManufacturerSourceToProfileMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof linkManufacturerSourceToProfile>>, TError, LinkManufacturerSourceToProfileMutationVariables, TContext>;
export declare const getListAiConversationsUrl: () => string;
export declare const listAiConversations: (options?: Parameters<typeof customFetch>[1]) => Promise<AiConversation[]>;
export declare const getListAiConversationsQueryKey: () => readonly ["/api/ai/conversations"];
export declare const getListAiConversationsQueryOptions: <TData = Awaited<ReturnType<typeof listAiConversations>>, TError = ErrorType<GarageLockedResponse>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAiConversations>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listAiConversations>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListAiConversationsQueryResult = NonNullable<Awaited<ReturnType<typeof listAiConversations>>>;
export type ListAiConversationsQueryError = ErrorType<GarageLockedResponse>;
export declare function useListAiConversations<TData = Awaited<ReturnType<typeof listAiConversations>>, TError = ErrorType<GarageLockedResponse>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAiConversations>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listAiConversations>>, TError, Awaited<ReturnType<typeof listAiConversations>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAiConversations<TData = Awaited<ReturnType<typeof listAiConversations>>, TError = ErrorType<GarageLockedResponse>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAiConversations>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listAiConversations>>, TError, Awaited<ReturnType<typeof listAiConversations>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAiConversations<TData = Awaited<ReturnType<typeof listAiConversations>>, TError = ErrorType<GarageLockedResponse>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAiConversations>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateAiConversationUrl: () => string;
export declare const createAiConversation: (aiConversationInput: AiConversationInput, options?: Parameters<typeof customFetch>[1]) => Promise<AiConversation>;
export declare const getCreateAiConversationMutationKey: () => readonly ["createAiConversation"];
export declare const getCreateAiConversationMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createAiConversation>>, TError, CreateAiConversationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createAiConversation>>, TError, CreateAiConversationMutationVariables, TContext>;
export type CreateAiConversationMutationResult = NonNullable<Awaited<ReturnType<typeof createAiConversation>>>;
export type CreateAiConversationMutationBody = BodyType<AiConversationInput>;
export type CreateAiConversationMutationError = ErrorType<void | GarageLockedResponse>;
export type CreateAiConversationMutationVariables = {
    data: BodyType<AiConversationInput>;
};
export declare const useCreateAiConversation: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createAiConversation>>, TError, CreateAiConversationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createAiConversation>>, TError, CreateAiConversationMutationVariables, TContext>;
export declare const getGetAiCreditsUrl: () => string;
export declare const getAiCredits: (options?: Parameters<typeof customFetch>[1]) => Promise<AiCreditState>;
export declare const getGetAiCreditsQueryKey: () => readonly ["/api/ai/credits"];
export declare const getGetAiCreditsQueryOptions: <TData = Awaited<ReturnType<typeof getAiCredits>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAiCredits>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAiCredits>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetAiCreditsQueryResult = NonNullable<Awaited<ReturnType<typeof getAiCredits>>>;
export type GetAiCreditsQueryError = ErrorType<void>;
export declare function useGetAiCredits<TData = Awaited<ReturnType<typeof getAiCredits>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAiCredits>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getAiCredits>>, TError, Awaited<ReturnType<typeof getAiCredits>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAiCredits<TData = Awaited<ReturnType<typeof getAiCredits>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAiCredits>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getAiCredits>>, TError, Awaited<ReturnType<typeof getAiCredits>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAiCredits<TData = Awaited<ReturnType<typeof getAiCredits>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAiCredits>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetAiCreditCostsUrl: () => string;
export declare const getAiCreditCosts: (options?: Parameters<typeof customFetch>[1]) => Promise<AiCreditCostsResponse>;
export declare const getGetAiCreditCostsQueryKey: () => readonly ["/api/ai/credits/costs"];
export declare const getGetAiCreditCostsQueryOptions: <TData = Awaited<ReturnType<typeof getAiCreditCosts>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAiCreditCosts>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAiCreditCosts>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetAiCreditCostsQueryResult = NonNullable<Awaited<ReturnType<typeof getAiCreditCosts>>>;
export type GetAiCreditCostsQueryError = ErrorType<void>;
export declare function useGetAiCreditCosts<TData = Awaited<ReturnType<typeof getAiCreditCosts>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAiCreditCosts>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getAiCreditCosts>>, TError, Awaited<ReturnType<typeof getAiCreditCosts>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAiCreditCosts<TData = Awaited<ReturnType<typeof getAiCreditCosts>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAiCreditCosts>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getAiCreditCosts>>, TError, Awaited<ReturnType<typeof getAiCreditCosts>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAiCreditCosts<TData = Awaited<ReturnType<typeof getAiCreditCosts>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAiCreditCosts>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetAiCapabilitiesUrl: () => string;
export declare const getAiCapabilities: (options?: Parameters<typeof customFetch>[1]) => Promise<AiCapabilities>;
export declare const getGetAiCapabilitiesQueryKey: () => readonly ["/api/ai/capabilities"];
export declare const getGetAiCapabilitiesQueryOptions: <TData = Awaited<ReturnType<typeof getAiCapabilities>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAiCapabilities>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getAiCapabilities>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetAiCapabilitiesQueryResult = NonNullable<Awaited<ReturnType<typeof getAiCapabilities>>>;
export type GetAiCapabilitiesQueryError = ErrorType<void>;
export declare function useGetAiCapabilities<TData = Awaited<ReturnType<typeof getAiCapabilities>>, TError = ErrorType<void>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAiCapabilities>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getAiCapabilities>>, TError, Awaited<ReturnType<typeof getAiCapabilities>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAiCapabilities<TData = Awaited<ReturnType<typeof getAiCapabilities>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAiCapabilities>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getAiCapabilities>>, TError, Awaited<ReturnType<typeof getAiCapabilities>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetAiCapabilities<TData = Awaited<ReturnType<typeof getAiCapabilities>>, TError = ErrorType<void>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getAiCapabilities>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getAnalyzeAiImageUrl: () => string;
/**
 * @summary Extract a receipt only with current persisted Smart Scanner consent
 */
export declare const analyzeAiImage: (aiMediaRequest: AiMediaRequest, options?: Parameters<typeof customFetch>[1]) => Promise<AiReceiptProposalResponse>;
export declare const getAnalyzeAiImageMutationKey: () => readonly ["analyzeAiImage"];
export declare const getAnalyzeAiImageMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof analyzeAiImage>>, TError, AnalyzeAiImageMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof analyzeAiImage>>, TError, AnalyzeAiImageMutationVariables, TContext>;
export type AnalyzeAiImageMutationResult = NonNullable<Awaited<ReturnType<typeof analyzeAiImage>>>;
export type AnalyzeAiImageMutationBody = BodyType<AiMediaRequest>;
export type AnalyzeAiImageMutationError = ErrorType<void | GarageLockedResponse>;
export type AnalyzeAiImageMutationVariables = {
    data: BodyType<AiMediaRequest>;
};
/**
* @summary Extract a receipt only with current persisted Smart Scanner consent
*/
export declare const useAnalyzeAiImage: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof analyzeAiImage>>, TError, AnalyzeAiImageMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof analyzeAiImage>>, TError, AnalyzeAiImageMutationVariables, TContext>;
export declare const getAnalyzeAiVisionImageUrl: () => string;
export declare const analyzeAiVisionImage: (analyzeAiVisionImageBody: AnalyzeAiVisionImageBody, options?: Parameters<typeof customFetch>[1]) => Promise<AnalyzeAiVisionImage201>;
export declare const getAnalyzeAiVisionImageMutationKey: () => readonly ["analyzeAiVisionImage"];
export declare const getAnalyzeAiVisionImageMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof analyzeAiVisionImage>>, TError, AnalyzeAiVisionImageMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof analyzeAiVisionImage>>, TError, AnalyzeAiVisionImageMutationVariables, TContext>;
export type AnalyzeAiVisionImageMutationResult = NonNullable<Awaited<ReturnType<typeof analyzeAiVisionImage>>>;
export type AnalyzeAiVisionImageMutationBody = BodyType<AnalyzeAiVisionImageBody>;
export type AnalyzeAiVisionImageMutationError = ErrorType<void | GarageLockedResponse>;
export type AnalyzeAiVisionImageMutationVariables = {
    data: BodyType<AnalyzeAiVisionImageBody>;
};
export declare const useAnalyzeAiVisionImage: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof analyzeAiVisionImage>>, TError, AnalyzeAiVisionImageMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof analyzeAiVisionImage>>, TError, AnalyzeAiVisionImageMutationVariables, TContext>;
export declare const getAnalyzeAiDocumentUrl: () => string;
export declare const analyzeAiDocument: (aiMediaRequest: AiMediaRequest, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getAnalyzeAiDocumentMutationKey: () => readonly ["analyzeAiDocument"];
export declare const getAnalyzeAiDocumentMutationOptions: <TError = ErrorType<void | GarageLockedResponse | AiMediaUnavailableResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof analyzeAiDocument>>, TError, AnalyzeAiDocumentMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof analyzeAiDocument>>, TError, AnalyzeAiDocumentMutationVariables, TContext>;
export type AnalyzeAiDocumentMutationResult = NonNullable<Awaited<ReturnType<typeof analyzeAiDocument>>>;
export type AnalyzeAiDocumentMutationBody = BodyType<AiMediaRequest>;
export type AnalyzeAiDocumentMutationError = ErrorType<void | GarageLockedResponse | AiMediaUnavailableResponse>;
export type AnalyzeAiDocumentMutationVariables = {
    data: BodyType<AiMediaRequest>;
};
export declare const useAnalyzeAiDocument: <TError = ErrorType<void | GarageLockedResponse | AiMediaUnavailableResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof analyzeAiDocument>>, TError, AnalyzeAiDocumentMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof analyzeAiDocument>>, TError, AnalyzeAiDocumentMutationVariables, TContext>;
export declare const getCancelAiReceiptProposalUrl: (id: string) => string;
export declare const cancelAiReceiptProposal: (id: string, options?: Parameters<typeof customFetch>[1]) => Promise<AiReceiptProposalActionResponse>;
export declare const getCancelAiReceiptProposalMutationKey: () => readonly ["cancelAiReceiptProposal"];
export declare const getCancelAiReceiptProposalMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof cancelAiReceiptProposal>>, TError, CancelAiReceiptProposalMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof cancelAiReceiptProposal>>, TError, CancelAiReceiptProposalMutationVariables, TContext>;
export type CancelAiReceiptProposalMutationResult = NonNullable<Awaited<ReturnType<typeof cancelAiReceiptProposal>>>;
export type CancelAiReceiptProposalMutationError = ErrorType<void>;
export type CancelAiReceiptProposalMutationVariables = {
    id: string;
};
export declare const useCancelAiReceiptProposal: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof cancelAiReceiptProposal>>, TError, CancelAiReceiptProposalMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof cancelAiReceiptProposal>>, TError, CancelAiReceiptProposalMutationVariables, TContext>;
export declare const getCommitAiReceiptProposalUrl: (id: string) => string;
export declare const commitAiReceiptProposal: (id: string, options?: Parameters<typeof customFetch>[1]) => Promise<AiReceiptProposalActionResponse>;
export declare const getCommitAiReceiptProposalMutationKey: () => readonly ["commitAiReceiptProposal"];
export declare const getCommitAiReceiptProposalMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof commitAiReceiptProposal>>, TError, CommitAiReceiptProposalMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof commitAiReceiptProposal>>, TError, CommitAiReceiptProposalMutationVariables, TContext>;
export type CommitAiReceiptProposalMutationResult = NonNullable<Awaited<ReturnType<typeof commitAiReceiptProposal>>>;
export type CommitAiReceiptProposalMutationError = ErrorType<void>;
export type CommitAiReceiptProposalMutationVariables = {
    id: string;
};
export declare const useCommitAiReceiptProposal: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof commitAiReceiptProposal>>, TError, CommitAiReceiptProposalMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof commitAiReceiptProposal>>, TError, CommitAiReceiptProposalMutationVariables, TContext>;
export declare const getAnalyzeAiSoundUrl: () => string;
export declare const analyzeAiSound: (aiMediaRequest: AiMediaRequest, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getAnalyzeAiSoundMutationKey: () => readonly ["analyzeAiSound"];
export declare const getAnalyzeAiSoundMutationOptions: <TError = ErrorType<void | GarageLockedResponse | AiMediaUnavailableResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof analyzeAiSound>>, TError, AnalyzeAiSoundMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof analyzeAiSound>>, TError, AnalyzeAiSoundMutationVariables, TContext>;
export type AnalyzeAiSoundMutationResult = NonNullable<Awaited<ReturnType<typeof analyzeAiSound>>>;
export type AnalyzeAiSoundMutationBody = BodyType<AiMediaRequest>;
export type AnalyzeAiSoundMutationError = ErrorType<void | GarageLockedResponse | AiMediaUnavailableResponse>;
export type AnalyzeAiSoundMutationVariables = {
    data: BodyType<AiMediaRequest>;
};
export declare const useAnalyzeAiSound: <TError = ErrorType<void | GarageLockedResponse | AiMediaUnavailableResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof analyzeAiSound>>, TError, AnalyzeAiSoundMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof analyzeAiSound>>, TError, AnalyzeAiSoundMutationVariables, TContext>;
export declare const getTranscribeAiVoiceUrl: () => string;
export declare const transcribeAiVoice: (transcribeAiVoiceBody: AiVoiceTranscriptionInput | AiVoiceTranscriptionMultipartInput, options?: Parameters<typeof customFetch>[1]) => Promise<AiVoiceTranscriptionResponse>;
export declare const getTranscribeAiVoiceMutationKey: () => readonly ["transcribeAiVoice"];
export declare const getTranscribeAiVoiceMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof transcribeAiVoice>>, TError, TranscribeAiVoiceMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof transcribeAiVoice>>, TError, TranscribeAiVoiceMutationVariables, TContext>;
export type TranscribeAiVoiceMutationResult = NonNullable<Awaited<ReturnType<typeof transcribeAiVoice>>>;
export type TranscribeAiVoiceMutationBody = BodyType<AiVoiceTranscriptionInput | AiVoiceTranscriptionMultipartInput>;
export type TranscribeAiVoiceMutationError = ErrorType<void | GarageLockedResponse>;
export type TranscribeAiVoiceMutationVariables = {
    data: BodyType<AiVoiceTranscriptionInput | AiVoiceTranscriptionMultipartInput>;
};
export declare const useTranscribeAiVoice: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof transcribeAiVoice>>, TError, TranscribeAiVoiceMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof transcribeAiVoice>>, TError, TranscribeAiVoiceMutationVariables, TContext>;
export declare const getDeleteAiConversationUrl: (id: string) => string;
export declare const deleteAiConversation: (id: string, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getDeleteAiConversationMutationKey: () => readonly ["deleteAiConversation"];
export declare const getDeleteAiConversationMutationOptions: <TError = ErrorType<GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteAiConversation>>, TError, DeleteAiConversationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof deleteAiConversation>>, TError, DeleteAiConversationMutationVariables, TContext>;
export type DeleteAiConversationMutationResult = NonNullable<Awaited<ReturnType<typeof deleteAiConversation>>>;
export type DeleteAiConversationMutationError = ErrorType<GarageLockedResponse>;
export type DeleteAiConversationMutationVariables = {
    id: string;
};
export declare const useDeleteAiConversation: <TError = ErrorType<GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof deleteAiConversation>>, TError, DeleteAiConversationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof deleteAiConversation>>, TError, DeleteAiConversationMutationVariables, TContext>;
export declare const getListAiMessagesUrl: (id: string) => string;
export declare const listAiMessages: (id: string, options?: Parameters<typeof customFetch>[1]) => Promise<AiMessage[]>;
export declare const getListAiMessagesQueryKey: (id: string) => readonly [`/api/ai/conversations/${string}/messages`];
export declare const getListAiMessagesQueryOptions: <TData = Awaited<ReturnType<typeof listAiMessages>>, TError = ErrorType<GarageLockedResponse>>(id: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAiMessages>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listAiMessages>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListAiMessagesQueryResult = NonNullable<Awaited<ReturnType<typeof listAiMessages>>>;
export type ListAiMessagesQueryError = ErrorType<GarageLockedResponse>;
export declare function useListAiMessages<TData = Awaited<ReturnType<typeof listAiMessages>>, TError = ErrorType<GarageLockedResponse>>(id: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAiMessages>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listAiMessages>>, TError, Awaited<ReturnType<typeof listAiMessages>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAiMessages<TData = Awaited<ReturnType<typeof listAiMessages>>, TError = ErrorType<GarageLockedResponse>>(id: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAiMessages>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listAiMessages>>, TError, Awaited<ReturnType<typeof listAiMessages>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListAiMessages<TData = Awaited<ReturnType<typeof listAiMessages>>, TError = ErrorType<GarageLockedResponse>>(id: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listAiMessages>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getSendAiMessageUrl: (id: string) => string;
export declare const sendAiMessage: (id: string, aiMessageInput: AiMessageInput, options?: Parameters<typeof customFetch>[1]) => Promise<GroundedAiAnswer>;
export declare const getSendAiMessageMutationKey: () => readonly ["sendAiMessage"];
export declare const getSendAiMessageMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof sendAiMessage>>, TError, SendAiMessageMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof sendAiMessage>>, TError, SendAiMessageMutationVariables, TContext>;
export type SendAiMessageMutationResult = NonNullable<Awaited<ReturnType<typeof sendAiMessage>>>;
export type SendAiMessageMutationBody = BodyType<AiMessageInput>;
export type SendAiMessageMutationError = ErrorType<void | GarageLockedResponse>;
export type SendAiMessageMutationVariables = {
    id: string;
    data: BodyType<AiMessageInput>;
};
export declare const useSendAiMessage: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof sendAiMessage>>, TError, SendAiMessageMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof sendAiMessage>>, TError, SendAiMessageMutationVariables, TContext>;
export declare const getPreviewManufacturerRetrievalUrl: () => string;
/**
 * Operator-only lexical retrieval preview. Never available to ordinary users.
 */
export declare const previewManufacturerRetrieval: (retrievalPreviewRequest: RetrievalPreviewRequest, options?: Parameters<typeof customFetch>[1]) => Promise<RetrievalPreviewResponse>;
export declare const getPreviewManufacturerRetrievalMutationKey: () => readonly ["previewManufacturerRetrieval"];
export declare const getPreviewManufacturerRetrievalMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof previewManufacturerRetrieval>>, TError, PreviewManufacturerRetrievalMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof previewManufacturerRetrieval>>, TError, PreviewManufacturerRetrievalMutationVariables, TContext>;
export type PreviewManufacturerRetrievalMutationResult = NonNullable<Awaited<ReturnType<typeof previewManufacturerRetrieval>>>;
export type PreviewManufacturerRetrievalMutationBody = BodyType<RetrievalPreviewRequest>;
export type PreviewManufacturerRetrievalMutationError = ErrorType<void | GarageLockedResponse>;
export type PreviewManufacturerRetrievalMutationVariables = {
    data: BodyType<RetrievalPreviewRequest>;
};
export declare const usePreviewManufacturerRetrieval: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof previewManufacturerRetrieval>>, TError, PreviewManufacturerRetrievalMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof previewManufacturerRetrieval>>, TError, PreviewManufacturerRetrievalMutationVariables, TContext>;
export declare const getListMotorcycleComponentsUrl: (motorcycleId: string) => string;
/**
 * @summary List component instances in the authenticated motorcycle's current ownership epoch
 */
export declare const listMotorcycleComponents: (motorcycleId: string, options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleComponentsResponse>;
export declare const getListMotorcycleComponentsQueryKey: (motorcycleId: string) => readonly [`/api/motorcycles/${string}/components`];
export declare const getListMotorcycleComponentsQueryOptions: <TData = Awaited<ReturnType<typeof listMotorcycleComponents>>, TError = ErrorType<void>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleComponents>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleComponents>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListMotorcycleComponentsQueryResult = NonNullable<Awaited<ReturnType<typeof listMotorcycleComponents>>>;
export type ListMotorcycleComponentsQueryError = ErrorType<void>;
export declare function useListMotorcycleComponents<TData = Awaited<ReturnType<typeof listMotorcycleComponents>>, TError = ErrorType<void>>(motorcycleId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleComponents>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listMotorcycleComponents>>, TError, Awaited<ReturnType<typeof listMotorcycleComponents>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListMotorcycleComponents<TData = Awaited<ReturnType<typeof listMotorcycleComponents>>, TError = ErrorType<void>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleComponents>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listMotorcycleComponents>>, TError, Awaited<ReturnType<typeof listMotorcycleComponents>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListMotorcycleComponents<TData = Awaited<ReturnType<typeof listMotorcycleComponents>>, TError = ErrorType<void>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcycleComponents>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateMotorcycleComponentUrl: (motorcycleId: string) => string;
/**
 * @summary Create an idempotent staged component instance
 */
export declare const createMotorcycleComponent: (motorcycleId: string, createMotorcycleComponentRequest: CreateMotorcycleComponentRequest, options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleComponentMutationResponse>;
export declare const getCreateMotorcycleComponentMutationKey: () => readonly ["createMotorcycleComponent"];
export declare const getCreateMotorcycleComponentMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleComponent>>, TError, CreateMotorcycleComponentMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleComponent>>, TError, CreateMotorcycleComponentMutationVariables, TContext>;
export type CreateMotorcycleComponentMutationResult = NonNullable<Awaited<ReturnType<typeof createMotorcycleComponent>>>;
export type CreateMotorcycleComponentMutationBody = BodyType<CreateMotorcycleComponentRequest>;
export type CreateMotorcycleComponentMutationError = ErrorType<void>;
export type CreateMotorcycleComponentMutationVariables = {
    motorcycleId: string;
    data: BodyType<CreateMotorcycleComponentRequest>;
};
/**
* @summary Create an idempotent staged component instance
*/
export declare const useCreateMotorcycleComponent: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleComponent>>, TError, CreateMotorcycleComponentMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createMotorcycleComponent>>, TError, CreateMotorcycleComponentMutationVariables, TContext>;
export declare const getGetMotorcycleComponentCatalogUrl: (motorcycleId: string) => string;
/**
 * @summary List profile assignments for the motorcycle's exact configuration
 */
export declare const getMotorcycleComponentCatalog: (motorcycleId: string, options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleComponentCatalogResponse>;
export declare const getGetMotorcycleComponentCatalogQueryKey: (motorcycleId: string) => readonly [`/api/motorcycles/${string}/components/catalog`];
export declare const getGetMotorcycleComponentCatalogQueryOptions: <TData = Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>, TError = ErrorType<void>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMotorcycleComponentCatalogQueryResult = NonNullable<Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>>;
export type GetMotorcycleComponentCatalogQueryError = ErrorType<void>;
export declare function useGetMotorcycleComponentCatalog<TData = Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>, TError = ErrorType<void>>(motorcycleId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>, TError, Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleComponentCatalog<TData = Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>, TError = ErrorType<void>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>, TError, Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleComponentCatalog<TData = Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>, TError = ErrorType<void>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleComponentCatalog>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetMotorcycleComponentUrl: (motorcycleId: string, componentId: string) => string;
/**
 * @summary Get a current-epoch component and its lifecycle journal
 */
export declare const getMotorcycleComponent: (motorcycleId: string, componentId: string, options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleComponentDetail>;
export declare const getGetMotorcycleComponentQueryKey: (motorcycleId: string, componentId: string) => readonly [`/api/motorcycles/${string}/components/${string}`];
export declare const getGetMotorcycleComponentQueryOptions: <TData = Awaited<ReturnType<typeof getMotorcycleComponent>>, TError = ErrorType<void>>(motorcycleId: string, componentId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleComponent>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleComponent>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMotorcycleComponentQueryResult = NonNullable<Awaited<ReturnType<typeof getMotorcycleComponent>>>;
export type GetMotorcycleComponentQueryError = ErrorType<void>;
export declare function useGetMotorcycleComponent<TData = Awaited<ReturnType<typeof getMotorcycleComponent>>, TError = ErrorType<void>>(motorcycleId: string, componentId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleComponent>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleComponent>>, TError, Awaited<ReturnType<typeof getMotorcycleComponent>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleComponent<TData = Awaited<ReturnType<typeof getMotorcycleComponent>>, TError = ErrorType<void>>(motorcycleId: string, componentId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleComponent>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleComponent>>, TError, Awaited<ReturnType<typeof getMotorcycleComponent>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleComponent<TData = Awaited<ReturnType<typeof getMotorcycleComponent>>, TError = ErrorType<void>>(motorcycleId: string, componentId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleComponent>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getActivateMotorcycleComponentUrl: (motorcycleId: string, componentId: string) => string;
/**
 * @summary Activate a staged component
 */
export declare const activateMotorcycleComponent: (motorcycleId: string, componentId: string, componentLifecycleCommand: ComponentLifecycleCommand, options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleComponentMutationResponse>;
export declare const getActivateMotorcycleComponentMutationKey: () => readonly ["activateMotorcycleComponent"];
export declare const getActivateMotorcycleComponentMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof activateMotorcycleComponent>>, TError, ActivateMotorcycleComponentMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof activateMotorcycleComponent>>, TError, ActivateMotorcycleComponentMutationVariables, TContext>;
export type ActivateMotorcycleComponentMutationResult = NonNullable<Awaited<ReturnType<typeof activateMotorcycleComponent>>>;
export type ActivateMotorcycleComponentMutationBody = BodyType<ComponentLifecycleCommand>;
export type ActivateMotorcycleComponentMutationError = ErrorType<void>;
export type ActivateMotorcycleComponentMutationVariables = {
    motorcycleId: string;
    componentId: string;
    data: BodyType<ComponentLifecycleCommand>;
};
/**
* @summary Activate a staged component
*/
export declare const useActivateMotorcycleComponent: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof activateMotorcycleComponent>>, TError, ActivateMotorcycleComponentMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof activateMotorcycleComponent>>, TError, ActivateMotorcycleComponentMutationVariables, TContext>;
export declare const getRemoveMotorcycleComponentUrl: (motorcycleId: string, componentId: string) => string;
/**
 * @summary Remove a component from service
 */
export declare const removeMotorcycleComponent: (motorcycleId: string, componentId: string, componentLifecycleCommand: ComponentLifecycleCommand, options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleComponentMutationResponse>;
export declare const getRemoveMotorcycleComponentMutationKey: () => readonly ["removeMotorcycleComponent"];
export declare const getRemoveMotorcycleComponentMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof removeMotorcycleComponent>>, TError, RemoveMotorcycleComponentMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof removeMotorcycleComponent>>, TError, RemoveMotorcycleComponentMutationVariables, TContext>;
export type RemoveMotorcycleComponentMutationResult = NonNullable<Awaited<ReturnType<typeof removeMotorcycleComponent>>>;
export type RemoveMotorcycleComponentMutationBody = BodyType<ComponentLifecycleCommand>;
export type RemoveMotorcycleComponentMutationError = ErrorType<void>;
export type RemoveMotorcycleComponentMutationVariables = {
    motorcycleId: string;
    componentId: string;
    data: BodyType<ComponentLifecycleCommand>;
};
/**
* @summary Remove a component from service
*/
export declare const useRemoveMotorcycleComponent: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof removeMotorcycleComponent>>, TError, RemoveMotorcycleComponentMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof removeMotorcycleComponent>>, TError, RemoveMotorcycleComponentMutationVariables, TContext>;
export declare const getReplaceMotorcycleComponentUrl: (motorcycleId: string, componentId: string) => string;
/**
 * @summary Replace a current component with one new component in a single lifecycle transition
 */
export declare const replaceMotorcycleComponent: (motorcycleId: string, componentId: string, replaceMotorcycleComponentRequest: ReplaceMotorcycleComponentRequest, options?: Parameters<typeof customFetch>[1]) => Promise<MotorcycleComponentReplacementResponse>;
export declare const getReplaceMotorcycleComponentMutationKey: () => readonly ["replaceMotorcycleComponent"];
export declare const getReplaceMotorcycleComponentMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof replaceMotorcycleComponent>>, TError, ReplaceMotorcycleComponentMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof replaceMotorcycleComponent>>, TError, ReplaceMotorcycleComponentMutationVariables, TContext>;
export type ReplaceMotorcycleComponentMutationResult = NonNullable<Awaited<ReturnType<typeof replaceMotorcycleComponent>>>;
export type ReplaceMotorcycleComponentMutationBody = BodyType<ReplaceMotorcycleComponentRequest>;
export type ReplaceMotorcycleComponentMutationError = ErrorType<void>;
export type ReplaceMotorcycleComponentMutationVariables = {
    motorcycleId: string;
    componentId: string;
    data: BodyType<ReplaceMotorcycleComponentRequest>;
};
/**
* @summary Replace a current component with one new component in a single lifecycle transition
*/
export declare const useReplaceMotorcycleComponent: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof replaceMotorcycleComponent>>, TError, ReplaceMotorcycleComponentMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof replaceMotorcycleComponent>>, TError, ReplaceMotorcycleComponentMutationVariables, TContext>;
export declare const getGetMotorcycleHistoryUrl: (motorcycleId: string, params?: GetMotorcycleHistoryParams) => string;
/**
 * Component lifecycle events are composed from the authoritative transition journal. Replacement-internal CREATE/ACTIVATE rows are suppressed in favor of the single REPLACE event. Transfer history remains visible to the current owner without previous-owner identifiers or private snapshot fields.
 */
export declare const getMotorcycleHistory: (motorcycleId: string, params?: GetMotorcycleHistoryParams, options?: Parameters<typeof customFetch>[1]) => Promise<HistoryPage>;
export declare const getGetMotorcycleHistoryQueryKey: (motorcycleId: string, params?: GetMotorcycleHistoryParams) => readonly [`/api/motorcycles/${string}/history`, ...GetMotorcycleHistoryParams[]];
export declare const getGetMotorcycleHistoryQueryOptions: <TData = Awaited<ReturnType<typeof getMotorcycleHistory>>, TError = ErrorType<HistoryError | void | GarageLockedResponse>>(motorcycleId: string, params?: GetMotorcycleHistoryParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistory>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistory>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMotorcycleHistoryQueryResult = NonNullable<Awaited<ReturnType<typeof getMotorcycleHistory>>>;
export type GetMotorcycleHistoryQueryError = ErrorType<HistoryError | void | GarageLockedResponse>;
export declare function useGetMotorcycleHistory<TData = Awaited<ReturnType<typeof getMotorcycleHistory>>, TError = ErrorType<HistoryError | void | GarageLockedResponse>>(motorcycleId: string, params: undefined | GetMotorcycleHistoryParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistory>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHistory>>, TError, Awaited<ReturnType<typeof getMotorcycleHistory>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHistory<TData = Awaited<ReturnType<typeof getMotorcycleHistory>>, TError = ErrorType<HistoryError | void | GarageLockedResponse>>(motorcycleId: string, params?: GetMotorcycleHistoryParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistory>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHistory>>, TError, Awaited<ReturnType<typeof getMotorcycleHistory>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHistory<TData = Awaited<ReturnType<typeof getMotorcycleHistory>>, TError = ErrorType<HistoryError | void | GarageLockedResponse>>(motorcycleId: string, params?: GetMotorcycleHistoryParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistory>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateMotorcycleHistoryEventUrl: (motorcycleId: string) => string;
export declare const createMotorcycleHistoryEvent: (motorcycleId: string, historyEventInput: HistoryEventInput, options?: Parameters<typeof customFetch>[1]) => Promise<HistoryEventMutationResponse>;
export declare const getCreateMotorcycleHistoryEventMutationKey: () => readonly ["createMotorcycleHistoryEvent"];
export declare const getCreateMotorcycleHistoryEventMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleHistoryEvent>>, TError, CreateMotorcycleHistoryEventMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleHistoryEvent>>, TError, CreateMotorcycleHistoryEventMutationVariables, TContext>;
export type CreateMotorcycleHistoryEventMutationResult = NonNullable<Awaited<ReturnType<typeof createMotorcycleHistoryEvent>>>;
export type CreateMotorcycleHistoryEventMutationBody = BodyType<HistoryEventInput>;
export type CreateMotorcycleHistoryEventMutationError = ErrorType<void | GarageLockedResponse>;
export type CreateMotorcycleHistoryEventMutationVariables = {
    motorcycleId: string;
    data: BodyType<HistoryEventInput>;
};
export declare const useCreateMotorcycleHistoryEvent: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleHistoryEvent>>, TError, CreateMotorcycleHistoryEventMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createMotorcycleHistoryEvent>>, TError, CreateMotorcycleHistoryEventMutationVariables, TContext>;
export declare const getGetMotorcycleHistorySummaryUrl: (motorcycleId: string) => string;
export declare const getMotorcycleHistorySummary: (motorcycleId: string, options?: Parameters<typeof customFetch>[1]) => Promise<HistorySummary>;
export declare const getGetMotorcycleHistorySummaryQueryKey: (motorcycleId: string) => readonly [`/api/motorcycles/${string}/history/summary`];
export declare const getGetMotorcycleHistorySummaryQueryOptions: <TData = Awaited<ReturnType<typeof getMotorcycleHistorySummary>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistorySummary>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistorySummary>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMotorcycleHistorySummaryQueryResult = NonNullable<Awaited<ReturnType<typeof getMotorcycleHistorySummary>>>;
export type GetMotorcycleHistorySummaryQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useGetMotorcycleHistorySummary<TData = Awaited<ReturnType<typeof getMotorcycleHistorySummary>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistorySummary>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHistorySummary>>, TError, Awaited<ReturnType<typeof getMotorcycleHistorySummary>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHistorySummary<TData = Awaited<ReturnType<typeof getMotorcycleHistorySummary>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistorySummary>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHistorySummary>>, TError, Awaited<ReturnType<typeof getMotorcycleHistorySummary>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHistorySummary<TData = Awaited<ReturnType<typeof getMotorcycleHistorySummary>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistorySummary>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetMotorcycleHistoryEventUrl: (motorcycleId: string, eventId: string) => string;
export declare const getMotorcycleHistoryEvent: (motorcycleId: string, eventId: string, options?: Parameters<typeof customFetch>[1]) => Promise<HistoryEvent>;
export declare const getGetMotorcycleHistoryEventQueryKey: (motorcycleId: string, eventId: string) => readonly [`/api/motorcycles/${string}/history/events/${string}`];
export declare const getGetMotorcycleHistoryEventQueryOptions: <TData = Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, eventId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMotorcycleHistoryEventQueryResult = NonNullable<Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>>;
export type GetMotorcycleHistoryEventQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useGetMotorcycleHistoryEvent<TData = Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, eventId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>, TError, Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHistoryEvent<TData = Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, eventId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>, TError, Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHistoryEvent<TData = Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, eventId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHistoryEvent>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCorrectMotorcycleHistoryEventUrl: (motorcycleId: string, eventId: string) => string;
export declare const correctMotorcycleHistoryEvent: (motorcycleId: string, eventId: string, historyCorrectionInput: HistoryCorrectionInput, options?: Parameters<typeof customFetch>[1]) => Promise<HistoryEventMutationResponse>;
export declare const getCorrectMotorcycleHistoryEventMutationKey: () => readonly ["correctMotorcycleHistoryEvent"];
export declare const getCorrectMotorcycleHistoryEventMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof correctMotorcycleHistoryEvent>>, TError, CorrectMotorcycleHistoryEventMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof correctMotorcycleHistoryEvent>>, TError, CorrectMotorcycleHistoryEventMutationVariables, TContext>;
export type CorrectMotorcycleHistoryEventMutationResult = NonNullable<Awaited<ReturnType<typeof correctMotorcycleHistoryEvent>>>;
export type CorrectMotorcycleHistoryEventMutationBody = BodyType<HistoryCorrectionInput>;
export type CorrectMotorcycleHistoryEventMutationError = ErrorType<void | GarageLockedResponse>;
export type CorrectMotorcycleHistoryEventMutationVariables = {
    motorcycleId: string;
    eventId: string;
    data: BodyType<HistoryCorrectionInput>;
};
export declare const useCorrectMotorcycleHistoryEvent: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof correctMotorcycleHistoryEvent>>, TError, CorrectMotorcycleHistoryEventMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof correctMotorcycleHistoryEvent>>, TError, CorrectMotorcycleHistoryEventMutationVariables, TContext>;
export declare const getGetMotorcycleHealthUrl: (motorcycleId: string, params?: GetMotorcycleHealthParams) => string;
export declare const getMotorcycleHealth: (motorcycleId: string, params?: GetMotorcycleHealthParams, options?: Parameters<typeof customFetch>[1]) => Promise<HealthSnapshot>;
export declare const getGetMotorcycleHealthQueryKey: (motorcycleId: string, params?: GetMotorcycleHealthParams) => readonly [`/api/motorcycles/${string}/health`, ...GetMotorcycleHealthParams[]];
export declare const getGetMotorcycleHealthQueryOptions: <TData = Awaited<ReturnType<typeof getMotorcycleHealth>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params?: GetMotorcycleHealthParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealth>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealth>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMotorcycleHealthQueryResult = NonNullable<Awaited<ReturnType<typeof getMotorcycleHealth>>>;
export type GetMotorcycleHealthQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useGetMotorcycleHealth<TData = Awaited<ReturnType<typeof getMotorcycleHealth>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params: undefined | GetMotorcycleHealthParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealth>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHealth>>, TError, Awaited<ReturnType<typeof getMotorcycleHealth>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHealth<TData = Awaited<ReturnType<typeof getMotorcycleHealth>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params?: GetMotorcycleHealthParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealth>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHealth>>, TError, Awaited<ReturnType<typeof getMotorcycleHealth>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHealth<TData = Awaited<ReturnType<typeof getMotorcycleHealth>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params?: GetMotorcycleHealthParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealth>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetMotorcycleHealthCategoriesUrl: (motorcycleId: string, params?: GetMotorcycleHealthCategoriesParams) => string;
export declare const getMotorcycleHealthCategories: (motorcycleId: string, params?: GetMotorcycleHealthCategoriesParams, options?: Parameters<typeof customFetch>[1]) => Promise<HealthCategoriesResponse>;
export declare const getGetMotorcycleHealthCategoriesQueryKey: (motorcycleId: string, params?: GetMotorcycleHealthCategoriesParams) => readonly [`/api/motorcycles/${string}/health/categories`, ...GetMotorcycleHealthCategoriesParams[]];
export declare const getGetMotorcycleHealthCategoriesQueryOptions: <TData = Awaited<ReturnType<typeof getMotorcycleHealthCategories>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params?: GetMotorcycleHealthCategoriesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthCategories>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthCategories>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMotorcycleHealthCategoriesQueryResult = NonNullable<Awaited<ReturnType<typeof getMotorcycleHealthCategories>>>;
export type GetMotorcycleHealthCategoriesQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useGetMotorcycleHealthCategories<TData = Awaited<ReturnType<typeof getMotorcycleHealthCategories>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params: undefined | GetMotorcycleHealthCategoriesParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthCategories>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHealthCategories>>, TError, Awaited<ReturnType<typeof getMotorcycleHealthCategories>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHealthCategories<TData = Awaited<ReturnType<typeof getMotorcycleHealthCategories>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params?: GetMotorcycleHealthCategoriesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthCategories>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHealthCategories>>, TError, Awaited<ReturnType<typeof getMotorcycleHealthCategories>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHealthCategories<TData = Awaited<ReturnType<typeof getMotorcycleHealthCategories>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params?: GetMotorcycleHealthCategoriesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthCategories>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetMotorcycleHealthExplanationUrl: (motorcycleId: string, params?: GetMotorcycleHealthExplanationParams) => string;
export declare const getMotorcycleHealthExplanation: (motorcycleId: string, params?: GetMotorcycleHealthExplanationParams, options?: Parameters<typeof customFetch>[1]) => Promise<HealthExplanation>;
export declare const getGetMotorcycleHealthExplanationQueryKey: (motorcycleId: string, params?: GetMotorcycleHealthExplanationParams) => readonly [`/api/motorcycles/${string}/health/explanation`, ...GetMotorcycleHealthExplanationParams[]];
export declare const getGetMotorcycleHealthExplanationQueryOptions: <TData = Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params?: GetMotorcycleHealthExplanationParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMotorcycleHealthExplanationQueryResult = NonNullable<Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>>;
export type GetMotorcycleHealthExplanationQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useGetMotorcycleHealthExplanation<TData = Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params: undefined | GetMotorcycleHealthExplanationParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>, TError, Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHealthExplanation<TData = Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params?: GetMotorcycleHealthExplanationParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>, TError, Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHealthExplanation<TData = Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, params?: GetMotorcycleHealthExplanationParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthExplanation>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getRecalculateMotorcycleHealthUrl: (motorcycleId: string, params?: RecalculateMotorcycleHealthParams) => string;
export declare const recalculateMotorcycleHealth: (motorcycleId: string, params?: RecalculateMotorcycleHealthParams, options?: Parameters<typeof customFetch>[1]) => Promise<HealthSnapshot>;
export declare const getRecalculateMotorcycleHealthMutationKey: () => readonly ["recalculateMotorcycleHealth"];
export declare const getRecalculateMotorcycleHealthMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof recalculateMotorcycleHealth>>, TError, RecalculateMotorcycleHealthMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof recalculateMotorcycleHealth>>, TError, RecalculateMotorcycleHealthMutationVariables, TContext>;
export type RecalculateMotorcycleHealthMutationResult = NonNullable<Awaited<ReturnType<typeof recalculateMotorcycleHealth>>>;
export type RecalculateMotorcycleHealthMutationError = ErrorType<void>;
export type RecalculateMotorcycleHealthMutationVariables = {
    motorcycleId: string;
    params?: RecalculateMotorcycleHealthParams;
};
export declare const useRecalculateMotorcycleHealth: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof recalculateMotorcycleHealth>>, TError, RecalculateMotorcycleHealthMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof recalculateMotorcycleHealth>>, TError, RecalculateMotorcycleHealthMutationVariables, TContext>;
export declare const getGetMotorcycleHealthHistoryUrl: (motorcycleId: string, params?: GetMotorcycleHealthHistoryParams) => string;
/**
 * Returns persisted results in the current ownership epoch. Legacy context query parameters are validated view inputs only; they do not filter snapshots or describe original calculation context and are not echoed. V9 snapshots did not persist their original configuration tuple.
 */
export declare const getMotorcycleHealthHistory: (motorcycleId: string, params?: GetMotorcycleHealthHistoryParams, options?: Parameters<typeof customFetch>[1]) => Promise<HealthHistoryResponse>;
export declare const getGetMotorcycleHealthHistoryQueryKey: (motorcycleId: string, params?: GetMotorcycleHealthHistoryParams) => readonly [`/api/motorcycles/${string}/health/history`, ...GetMotorcycleHealthHistoryParams[]];
export declare const getGetMotorcycleHealthHistoryQueryOptions: <TData = Awaited<ReturnType<typeof getMotorcycleHealthHistory>>, TError = ErrorType<void>>(motorcycleId: string, params?: GetMotorcycleHealthHistoryParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthHistory>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthHistory>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMotorcycleHealthHistoryQueryResult = NonNullable<Awaited<ReturnType<typeof getMotorcycleHealthHistory>>>;
export type GetMotorcycleHealthHistoryQueryError = ErrorType<void>;
export declare function useGetMotorcycleHealthHistory<TData = Awaited<ReturnType<typeof getMotorcycleHealthHistory>>, TError = ErrorType<void>>(motorcycleId: string, params: undefined | GetMotorcycleHealthHistoryParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthHistory>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHealthHistory>>, TError, Awaited<ReturnType<typeof getMotorcycleHealthHistory>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHealthHistory<TData = Awaited<ReturnType<typeof getMotorcycleHealthHistory>>, TError = ErrorType<void>>(motorcycleId: string, params?: GetMotorcycleHealthHistoryParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthHistory>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcycleHealthHistory>>, TError, Awaited<ReturnType<typeof getMotorcycleHealthHistory>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcycleHealthHistory<TData = Awaited<ReturnType<typeof getMotorcycleHealthHistory>>, TError = ErrorType<void>>(motorcycleId: string, params?: GetMotorcycleHealthHistoryParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcycleHealthHistory>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetMaintenanceOverviewUrl: (motorcycleId: string, params?: GetMaintenanceOverviewParams) => string;
export declare const getMaintenanceOverview: (motorcycleId: string, params?: GetMaintenanceOverviewParams, options?: Parameters<typeof customFetch>[1]) => Promise<MaintenanceOverview>;
export declare const getGetMaintenanceOverviewQueryKey: (motorcycleId: string, params?: GetMaintenanceOverviewParams) => readonly [`/api/motorcycles/${string}/maintenance`, ...GetMaintenanceOverviewParams[]];
export declare const getGetMaintenanceOverviewQueryOptions: <TData = Awaited<ReturnType<typeof getMaintenanceOverview>>, TError = ErrorType<void>>(motorcycleId: string, params?: GetMaintenanceOverviewParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceOverview>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceOverview>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMaintenanceOverviewQueryResult = NonNullable<Awaited<ReturnType<typeof getMaintenanceOverview>>>;
export type GetMaintenanceOverviewQueryError = ErrorType<void>;
export declare function useGetMaintenanceOverview<TData = Awaited<ReturnType<typeof getMaintenanceOverview>>, TError = ErrorType<void>>(motorcycleId: string, params: undefined | GetMaintenanceOverviewParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceOverview>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMaintenanceOverview>>, TError, Awaited<ReturnType<typeof getMaintenanceOverview>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMaintenanceOverview<TData = Awaited<ReturnType<typeof getMaintenanceOverview>>, TError = ErrorType<void>>(motorcycleId: string, params?: GetMaintenanceOverviewParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceOverview>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMaintenanceOverview>>, TError, Awaited<ReturnType<typeof getMaintenanceOverview>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMaintenanceOverview<TData = Awaited<ReturnType<typeof getMaintenanceOverview>>, TError = ErrorType<void>>(motorcycleId: string, params?: GetMaintenanceOverviewParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceOverview>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetUpcomingMaintenanceUrl: (motorcycleId: string, params?: GetUpcomingMaintenanceParams) => string;
export declare const getUpcomingMaintenance: (motorcycleId: string, params?: GetUpcomingMaintenanceParams, options?: Parameters<typeof customFetch>[1]) => Promise<MaintenanceOverview>;
export declare const getGetUpcomingMaintenanceQueryKey: (motorcycleId: string, params?: GetUpcomingMaintenanceParams) => readonly [`/api/motorcycles/${string}/maintenance/upcoming`, ...GetUpcomingMaintenanceParams[]];
export declare const getGetUpcomingMaintenanceQueryOptions: <TData = Awaited<ReturnType<typeof getUpcomingMaintenance>>, TError = ErrorType<void>>(motorcycleId: string, params?: GetUpcomingMaintenanceParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getUpcomingMaintenance>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getUpcomingMaintenance>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetUpcomingMaintenanceQueryResult = NonNullable<Awaited<ReturnType<typeof getUpcomingMaintenance>>>;
export type GetUpcomingMaintenanceQueryError = ErrorType<void>;
export declare function useGetUpcomingMaintenance<TData = Awaited<ReturnType<typeof getUpcomingMaintenance>>, TError = ErrorType<void>>(motorcycleId: string, params: undefined | GetUpcomingMaintenanceParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getUpcomingMaintenance>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getUpcomingMaintenance>>, TError, Awaited<ReturnType<typeof getUpcomingMaintenance>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetUpcomingMaintenance<TData = Awaited<ReturnType<typeof getUpcomingMaintenance>>, TError = ErrorType<void>>(motorcycleId: string, params?: GetUpcomingMaintenanceParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getUpcomingMaintenance>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getUpcomingMaintenance>>, TError, Awaited<ReturnType<typeof getUpcomingMaintenance>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetUpcomingMaintenance<TData = Awaited<ReturnType<typeof getUpcomingMaintenance>>, TError = ErrorType<void>>(motorcycleId: string, params?: GetUpcomingMaintenanceParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getUpcomingMaintenance>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetDueMaintenanceUrl: (motorcycleId: string, params?: GetDueMaintenanceParams) => string;
export declare const getDueMaintenance: (motorcycleId: string, params?: GetDueMaintenanceParams, options?: Parameters<typeof customFetch>[1]) => Promise<MaintenanceOverview>;
export declare const getGetDueMaintenanceQueryKey: (motorcycleId: string, params?: GetDueMaintenanceParams) => readonly [`/api/motorcycles/${string}/maintenance/due`, ...GetDueMaintenanceParams[]];
export declare const getGetDueMaintenanceQueryOptions: <TData = Awaited<ReturnType<typeof getDueMaintenance>>, TError = ErrorType<void>>(motorcycleId: string, params?: GetDueMaintenanceParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getDueMaintenance>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getDueMaintenance>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetDueMaintenanceQueryResult = NonNullable<Awaited<ReturnType<typeof getDueMaintenance>>>;
export type GetDueMaintenanceQueryError = ErrorType<void>;
export declare function useGetDueMaintenance<TData = Awaited<ReturnType<typeof getDueMaintenance>>, TError = ErrorType<void>>(motorcycleId: string, params: undefined | GetDueMaintenanceParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getDueMaintenance>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getDueMaintenance>>, TError, Awaited<ReturnType<typeof getDueMaintenance>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetDueMaintenance<TData = Awaited<ReturnType<typeof getDueMaintenance>>, TError = ErrorType<void>>(motorcycleId: string, params?: GetDueMaintenanceParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getDueMaintenance>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getDueMaintenance>>, TError, Awaited<ReturnType<typeof getDueMaintenance>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetDueMaintenance<TData = Awaited<ReturnType<typeof getDueMaintenance>>, TError = ErrorType<void>>(motorcycleId: string, params?: GetDueMaintenanceParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getDueMaintenance>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetMaintenanceHistoryUrl: (motorcycleId: string, params?: GetMaintenanceHistoryParams) => string;
export declare const getMaintenanceHistory: (motorcycleId: string, params?: GetMaintenanceHistoryParams, options?: Parameters<typeof customFetch>[1]) => Promise<MaintenanceHistoryResponse>;
export declare const getGetMaintenanceHistoryQueryKey: (motorcycleId: string, params?: GetMaintenanceHistoryParams) => readonly [`/api/motorcycles/${string}/maintenance/history`, ...GetMaintenanceHistoryParams[]];
export declare const getGetMaintenanceHistoryQueryOptions: <TData = Awaited<ReturnType<typeof getMaintenanceHistory>>, TError = ErrorType<unknown>>(motorcycleId: string, params?: GetMaintenanceHistoryParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceHistory>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceHistory>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMaintenanceHistoryQueryResult = NonNullable<Awaited<ReturnType<typeof getMaintenanceHistory>>>;
export type GetMaintenanceHistoryQueryError = ErrorType<unknown>;
export declare function useGetMaintenanceHistory<TData = Awaited<ReturnType<typeof getMaintenanceHistory>>, TError = ErrorType<unknown>>(motorcycleId: string, params: undefined | GetMaintenanceHistoryParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceHistory>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMaintenanceHistory>>, TError, Awaited<ReturnType<typeof getMaintenanceHistory>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMaintenanceHistory<TData = Awaited<ReturnType<typeof getMaintenanceHistory>>, TError = ErrorType<unknown>>(motorcycleId: string, params?: GetMaintenanceHistoryParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceHistory>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMaintenanceHistory>>, TError, Awaited<ReturnType<typeof getMaintenanceHistory>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMaintenanceHistory<TData = Awaited<ReturnType<typeof getMaintenanceHistory>>, TError = ErrorType<unknown>>(motorcycleId: string, params?: GetMaintenanceHistoryParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceHistory>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetMaintenanceItemUrl: (motorcycleId: string, ruleId: string, params?: GetMaintenanceItemParams) => string;
export declare const getMaintenanceItem: (motorcycleId: string, ruleId: string, params?: GetMaintenanceItemParams, options?: Parameters<typeof customFetch>[1]) => Promise<MaintenanceItem>;
export declare const getGetMaintenanceItemQueryKey: (motorcycleId: string, ruleId: string, params?: GetMaintenanceItemParams) => readonly [`/api/motorcycles/${string}/maintenance/items/${string}`, ...GetMaintenanceItemParams[]];
export declare const getGetMaintenanceItemQueryOptions: <TData = Awaited<ReturnType<typeof getMaintenanceItem>>, TError = ErrorType<void>>(motorcycleId: string, ruleId: string, params?: GetMaintenanceItemParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceItem>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceItem>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMaintenanceItemQueryResult = NonNullable<Awaited<ReturnType<typeof getMaintenanceItem>>>;
export type GetMaintenanceItemQueryError = ErrorType<void>;
export declare function useGetMaintenanceItem<TData = Awaited<ReturnType<typeof getMaintenanceItem>>, TError = ErrorType<void>>(motorcycleId: string, ruleId: string, params: undefined | GetMaintenanceItemParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceItem>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMaintenanceItem>>, TError, Awaited<ReturnType<typeof getMaintenanceItem>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMaintenanceItem<TData = Awaited<ReturnType<typeof getMaintenanceItem>>, TError = ErrorType<void>>(motorcycleId: string, ruleId: string, params?: GetMaintenanceItemParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceItem>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMaintenanceItem>>, TError, Awaited<ReturnType<typeof getMaintenanceItem>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMaintenanceItem<TData = Awaited<ReturnType<typeof getMaintenanceItem>>, TError = ErrorType<void>>(motorcycleId: string, ruleId: string, params?: GetMaintenanceItemParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMaintenanceItem>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCompleteMaintenanceUrl: (motorcycleId: string) => string;
export declare const completeMaintenance: (motorcycleId: string, maintenanceCompletionRequest: MaintenanceCompletionRequest, options?: Parameters<typeof customFetch>[1]) => Promise<MaintenanceCompletionResponse>;
export declare const getCompleteMaintenanceMutationKey: () => readonly ["completeMaintenance"];
export declare const getCompleteMaintenanceMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof completeMaintenance>>, TError, CompleteMaintenanceMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof completeMaintenance>>, TError, CompleteMaintenanceMutationVariables, TContext>;
export type CompleteMaintenanceMutationResult = NonNullable<Awaited<ReturnType<typeof completeMaintenance>>>;
export type CompleteMaintenanceMutationBody = BodyType<MaintenanceCompletionRequest>;
export type CompleteMaintenanceMutationError = ErrorType<void>;
export type CompleteMaintenanceMutationVariables = {
    motorcycleId: string;
    data: BodyType<MaintenanceCompletionRequest>;
};
export declare const useCompleteMaintenance: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof completeMaintenance>>, TError, CompleteMaintenanceMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof completeMaintenance>>, TError, CompleteMaintenanceMutationVariables, TContext>;
export declare const getDiscoverWorkshopsUrl: (params?: DiscoverWorkshopsParams) => string;
export declare const discoverWorkshops: (params?: DiscoverWorkshopsParams, options?: Parameters<typeof customFetch>[1]) => Promise<WorkshopDiscoveryResponse>;
export declare const getDiscoverWorkshopsQueryKey: (params?: DiscoverWorkshopsParams) => readonly ["/api/workshops", ...DiscoverWorkshopsParams[]];
export declare const getDiscoverWorkshopsQueryOptions: <TData = Awaited<ReturnType<typeof discoverWorkshops>>, TError = ErrorType<void>>(params?: DiscoverWorkshopsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof discoverWorkshops>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof discoverWorkshops>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type DiscoverWorkshopsQueryResult = NonNullable<Awaited<ReturnType<typeof discoverWorkshops>>>;
export type DiscoverWorkshopsQueryError = ErrorType<void>;
export declare function useDiscoverWorkshops<TData = Awaited<ReturnType<typeof discoverWorkshops>>, TError = ErrorType<void>>(params: undefined | DiscoverWorkshopsParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof discoverWorkshops>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof discoverWorkshops>>, TError, Awaited<ReturnType<typeof discoverWorkshops>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useDiscoverWorkshops<TData = Awaited<ReturnType<typeof discoverWorkshops>>, TError = ErrorType<void>>(params?: DiscoverWorkshopsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof discoverWorkshops>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof discoverWorkshops>>, TError, Awaited<ReturnType<typeof discoverWorkshops>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useDiscoverWorkshops<TData = Awaited<ReturnType<typeof discoverWorkshops>>, TError = ErrorType<void>>(params?: DiscoverWorkshopsParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof discoverWorkshops>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateWorkshopUrl: () => string;
export declare const createWorkshop: (workshopCreateRequest: WorkshopCreateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<WorkshopProfile>;
export declare const getCreateWorkshopMutationKey: () => readonly ["createWorkshop"];
export declare const getCreateWorkshopMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createWorkshop>>, TError, CreateWorkshopMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createWorkshop>>, TError, CreateWorkshopMutationVariables, TContext>;
export type CreateWorkshopMutationResult = NonNullable<Awaited<ReturnType<typeof createWorkshop>>>;
export type CreateWorkshopMutationBody = BodyType<WorkshopCreateRequest>;
export type CreateWorkshopMutationError = ErrorType<void>;
export type CreateWorkshopMutationVariables = {
    data: BodyType<WorkshopCreateRequest>;
};
export declare const useCreateWorkshop: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createWorkshop>>, TError, CreateWorkshopMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createWorkshop>>, TError, CreateWorkshopMutationVariables, TContext>;
export declare const getGetPublicWorkshopProfileUrl: (publicId: string) => string;
export declare const getPublicWorkshopProfile: (publicId: string, options?: Parameters<typeof customFetch>[1]) => Promise<WorkshopProfile>;
export declare const getGetPublicWorkshopProfileQueryKey: (publicId: string) => readonly [`/api/workshops/${string}`];
export declare const getGetPublicWorkshopProfileQueryOptions: <TData = Awaited<ReturnType<typeof getPublicWorkshopProfile>>, TError = ErrorType<void>>(publicId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicWorkshopProfile>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getPublicWorkshopProfile>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetPublicWorkshopProfileQueryResult = NonNullable<Awaited<ReturnType<typeof getPublicWorkshopProfile>>>;
export type GetPublicWorkshopProfileQueryError = ErrorType<void>;
export declare function useGetPublicWorkshopProfile<TData = Awaited<ReturnType<typeof getPublicWorkshopProfile>>, TError = ErrorType<void>>(publicId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicWorkshopProfile>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getPublicWorkshopProfile>>, TError, Awaited<ReturnType<typeof getPublicWorkshopProfile>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetPublicWorkshopProfile<TData = Awaited<ReturnType<typeof getPublicWorkshopProfile>>, TError = ErrorType<void>>(publicId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicWorkshopProfile>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getPublicWorkshopProfile>>, TError, Awaited<ReturnType<typeof getPublicWorkshopProfile>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetPublicWorkshopProfile<TData = Awaited<ReturnType<typeof getPublicWorkshopProfile>>, TError = ErrorType<void>>(publicId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicWorkshopProfile>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetPublicWorkshopProfilePageUrl: (publicId: string) => string;
export declare const getPublicWorkshopProfilePage: (publicId: string, options?: Parameters<typeof customFetch>[1]) => Promise<string>;
export declare const getGetPublicWorkshopProfilePageQueryKey: (publicId: string) => readonly [`/api/workshops/${string}/page`];
export declare const getGetPublicWorkshopProfilePageQueryOptions: <TData = Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>, TError = ErrorType<void>>(publicId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetPublicWorkshopProfilePageQueryResult = NonNullable<Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>>;
export type GetPublicWorkshopProfilePageQueryError = ErrorType<void>;
export declare function useGetPublicWorkshopProfilePage<TData = Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>, TError = ErrorType<void>>(publicId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>, TError, Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetPublicWorkshopProfilePage<TData = Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>, TError = ErrorType<void>>(publicId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>, TError, Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetPublicWorkshopProfilePage<TData = Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>, TError = ErrorType<void>>(publicId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicWorkshopProfilePage>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getResolveWorkshopQrUrl: (credential: string) => string;
export declare const resolveWorkshopQr: (credential: string, options?: Parameters<typeof customFetch>[1]) => Promise<WorkshopQrResolution>;
export declare const getResolveWorkshopQrQueryKey: (credential: string) => readonly [`/api/workshops/qr/${string}`];
export declare const getResolveWorkshopQrQueryOptions: <TData = Awaited<ReturnType<typeof resolveWorkshopQr>>, TError = ErrorType<void>>(credential: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof resolveWorkshopQr>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof resolveWorkshopQr>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ResolveWorkshopQrQueryResult = NonNullable<Awaited<ReturnType<typeof resolveWorkshopQr>>>;
export type ResolveWorkshopQrQueryError = ErrorType<void>;
export declare function useResolveWorkshopQr<TData = Awaited<ReturnType<typeof resolveWorkshopQr>>, TError = ErrorType<void>>(credential: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof resolveWorkshopQr>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof resolveWorkshopQr>>, TError, Awaited<ReturnType<typeof resolveWorkshopQr>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useResolveWorkshopQr<TData = Awaited<ReturnType<typeof resolveWorkshopQr>>, TError = ErrorType<void>>(credential: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof resolveWorkshopQr>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof resolveWorkshopQr>>, TError, Awaited<ReturnType<typeof resolveWorkshopQr>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useResolveWorkshopQr<TData = Awaited<ReturnType<typeof resolveWorkshopQr>>, TError = ErrorType<void>>(credential: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof resolveWorkshopQr>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getIssueWorkshopQrUrl: (publicId: string) => string;
export declare const issueWorkshopQr: (publicId: string, options?: Parameters<typeof customFetch>[1]) => Promise<WorkshopQrIssued>;
export declare const getIssueWorkshopQrMutationKey: () => readonly ["issueWorkshopQr"];
export declare const getIssueWorkshopQrMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof issueWorkshopQr>>, TError, IssueWorkshopQrMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof issueWorkshopQr>>, TError, IssueWorkshopQrMutationVariables, TContext>;
export type IssueWorkshopQrMutationResult = NonNullable<Awaited<ReturnType<typeof issueWorkshopQr>>>;
export type IssueWorkshopQrMutationError = ErrorType<void>;
export type IssueWorkshopQrMutationVariables = {
    publicId: string;
};
export declare const useIssueWorkshopQr: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof issueWorkshopQr>>, TError, IssueWorkshopQrMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof issueWorkshopQr>>, TError, IssueWorkshopQrMutationVariables, TContext>;
export declare const getRotateWorkshopQrUrl: (publicId: string) => string;
export declare const rotateWorkshopQr: (publicId: string, options?: Parameters<typeof customFetch>[1]) => Promise<WorkshopQrIssued>;
export declare const getRotateWorkshopQrMutationKey: () => readonly ["rotateWorkshopQr"];
export declare const getRotateWorkshopQrMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof rotateWorkshopQr>>, TError, RotateWorkshopQrMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof rotateWorkshopQr>>, TError, RotateWorkshopQrMutationVariables, TContext>;
export type RotateWorkshopQrMutationResult = NonNullable<Awaited<ReturnType<typeof rotateWorkshopQr>>>;
export type RotateWorkshopQrMutationError = ErrorType<void>;
export type RotateWorkshopQrMutationVariables = {
    publicId: string;
};
export declare const useRotateWorkshopQr: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof rotateWorkshopQr>>, TError, RotateWorkshopQrMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof rotateWorkshopQr>>, TError, RotateWorkshopQrMutationVariables, TContext>;
export declare const getRevokeWorkshopQrUrl: (publicId: string, credentialId: string) => string;
export declare const revokeWorkshopQr: (publicId: string, credentialId: string, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getRevokeWorkshopQrMutationKey: () => readonly ["revokeWorkshopQr"];
export declare const getRevokeWorkshopQrMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof revokeWorkshopQr>>, TError, RevokeWorkshopQrMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof revokeWorkshopQr>>, TError, RevokeWorkshopQrMutationVariables, TContext>;
export type RevokeWorkshopQrMutationResult = NonNullable<Awaited<ReturnType<typeof revokeWorkshopQr>>>;
export type RevokeWorkshopQrMutationError = ErrorType<void>;
export type RevokeWorkshopQrMutationVariables = {
    publicId: string;
    credentialId: string;
};
export declare const useRevokeWorkshopQr: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof revokeWorkshopQr>>, TError, RevokeWorkshopQrMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof revokeWorkshopQr>>, TError, RevokeWorkshopQrMutationVariables, TContext>;
export declare const getSearchMapPlacesUrl: (params: SearchMapPlacesParams) => string;
/**
 * @summary Search bounded motorcycle-relevant places
 */
export declare const searchMapPlaces: (params: SearchMapPlacesParams, options?: Parameters<typeof customFetch>[1]) => Promise<MapPlacesResponse>;
export declare const getSearchMapPlacesQueryKey: (params?: SearchMapPlacesParams) => readonly ["/api/map/search", ...SearchMapPlacesParams[]];
export declare const getSearchMapPlacesQueryOptions: <TData = Awaited<ReturnType<typeof searchMapPlaces>>, TError = ErrorType<void>>(params: SearchMapPlacesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof searchMapPlaces>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof searchMapPlaces>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type SearchMapPlacesQueryResult = NonNullable<Awaited<ReturnType<typeof searchMapPlaces>>>;
export type SearchMapPlacesQueryError = ErrorType<void>;
export declare function useSearchMapPlaces<TData = Awaited<ReturnType<typeof searchMapPlaces>>, TError = ErrorType<void>>(params: SearchMapPlacesParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof searchMapPlaces>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof searchMapPlaces>>, TError, Awaited<ReturnType<typeof searchMapPlaces>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useSearchMapPlaces<TData = Awaited<ReturnType<typeof searchMapPlaces>>, TError = ErrorType<void>>(params: SearchMapPlacesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof searchMapPlaces>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof searchMapPlaces>>, TError, Awaited<ReturnType<typeof searchMapPlaces>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useSearchMapPlaces<TData = Awaited<ReturnType<typeof searchMapPlaces>>, TError = ErrorType<void>>(params: SearchMapPlacesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof searchMapPlaces>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getSearchPublicMapPlacesUrl: (params: SearchPublicMapPlacesParams) => string;
/**
 * @summary Search public provider places without authentication
 */
export declare const searchPublicMapPlaces: (params: SearchPublicMapPlacesParams, options?: Parameters<typeof customFetch>[1]) => Promise<PublicMapPlacesResponse>;
export declare const getSearchPublicMapPlacesQueryKey: (params?: SearchPublicMapPlacesParams) => readonly ["/api/map/public-search", ...SearchPublicMapPlacesParams[]];
export declare const getSearchPublicMapPlacesQueryOptions: <TData = Awaited<ReturnType<typeof searchPublicMapPlaces>>, TError = ErrorType<void>>(params: SearchPublicMapPlacesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof searchPublicMapPlaces>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof searchPublicMapPlaces>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type SearchPublicMapPlacesQueryResult = NonNullable<Awaited<ReturnType<typeof searchPublicMapPlaces>>>;
export type SearchPublicMapPlacesQueryError = ErrorType<void>;
export declare function useSearchPublicMapPlaces<TData = Awaited<ReturnType<typeof searchPublicMapPlaces>>, TError = ErrorType<void>>(params: SearchPublicMapPlacesParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof searchPublicMapPlaces>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof searchPublicMapPlaces>>, TError, Awaited<ReturnType<typeof searchPublicMapPlaces>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useSearchPublicMapPlaces<TData = Awaited<ReturnType<typeof searchPublicMapPlaces>>, TError = ErrorType<void>>(params: SearchPublicMapPlacesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof searchPublicMapPlaces>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof searchPublicMapPlaces>>, TError, Awaited<ReturnType<typeof searchPublicMapPlaces>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useSearchPublicMapPlaces<TData = Awaited<ReturnType<typeof searchPublicMapPlaces>>, TError = ErrorType<void>>(params: SearchPublicMapPlacesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof searchPublicMapPlaces>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGeocodeMapLocationUrl: () => string;
/**
 * Returns ordinary locations separately from motorcycle-service places. Results do not imply a verified workshop, dealer, manufacturer branch, or motorcycle access.
 * @summary Forward or reverse geocode through the selected provider
 */
export declare const geocodeMapLocation: (mapGeocodeRequest: MapGeocodeRequest, options?: Parameters<typeof customFetch>[1]) => Promise<MapGeocodeResponse>;
export declare const getGeocodeMapLocationMutationKey: () => readonly ["geocodeMapLocation"];
export declare const getGeocodeMapLocationMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof geocodeMapLocation>>, TError, GeocodeMapLocationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof geocodeMapLocation>>, TError, GeocodeMapLocationMutationVariables, TContext>;
export type GeocodeMapLocationMutationResult = NonNullable<Awaited<ReturnType<typeof geocodeMapLocation>>>;
export type GeocodeMapLocationMutationBody = BodyType<MapGeocodeRequest>;
export type GeocodeMapLocationMutationError = ErrorType<void>;
export type GeocodeMapLocationMutationVariables = {
    data: BodyType<MapGeocodeRequest>;
};
/**
* @summary Forward or reverse geocode through the selected provider
*/
export declare const useGeocodeMapLocation: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof geocodeMapLocation>>, TError, GeocodeMapLocationMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof geocodeMapLocation>>, TError, GeocodeMapLocationMutationVariables, TContext>;
export declare const getGetMapConfigurationUrl: () => string;
/**
 * @summary Get deployment-controlled map tiles, attribution, and availability
 */
export declare const getMapConfiguration: (options?: Parameters<typeof customFetch>[1]) => Promise<MapMetadata>;
export declare const getGetMapConfigurationQueryKey: () => readonly ["/api/map/config"];
export declare const getGetMapConfigurationQueryOptions: <TData = Awaited<ReturnType<typeof getMapConfiguration>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMapConfiguration>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMapConfiguration>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMapConfigurationQueryResult = NonNullable<Awaited<ReturnType<typeof getMapConfiguration>>>;
export type GetMapConfigurationQueryError = ErrorType<unknown>;
export declare function useGetMapConfiguration<TData = Awaited<ReturnType<typeof getMapConfiguration>>, TError = ErrorType<unknown>>(options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMapConfiguration>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMapConfiguration>>, TError, Awaited<ReturnType<typeof getMapConfiguration>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMapConfiguration<TData = Awaited<ReturnType<typeof getMapConfiguration>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMapConfiguration>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMapConfiguration>>, TError, Awaited<ReturnType<typeof getMapConfiguration>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMapConfiguration<TData = Awaited<ReturnType<typeof getMapConfiguration>>, TError = ErrorType<unknown>>(options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMapConfiguration>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListNearbyMapPlacesUrl: (params: ListNearbyMapPlacesParams) => string;
/**
 * @summary Find bounded nearby motorcycle-related places
 */
export declare const listNearbyMapPlaces: (params: ListNearbyMapPlacesParams, options?: Parameters<typeof customFetch>[1]) => Promise<MapPlacesResponse>;
export declare const getListNearbyMapPlacesQueryKey: (params?: ListNearbyMapPlacesParams) => readonly ["/api/map/nearby", ...ListNearbyMapPlacesParams[]];
export declare const getListNearbyMapPlacesQueryOptions: <TData = Awaited<ReturnType<typeof listNearbyMapPlaces>>, TError = ErrorType<void>>(params: ListNearbyMapPlacesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listNearbyMapPlaces>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listNearbyMapPlaces>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListNearbyMapPlacesQueryResult = NonNullable<Awaited<ReturnType<typeof listNearbyMapPlaces>>>;
export type ListNearbyMapPlacesQueryError = ErrorType<void>;
export declare function useListNearbyMapPlaces<TData = Awaited<ReturnType<typeof listNearbyMapPlaces>>, TError = ErrorType<void>>(params: ListNearbyMapPlacesParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listNearbyMapPlaces>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listNearbyMapPlaces>>, TError, Awaited<ReturnType<typeof listNearbyMapPlaces>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListNearbyMapPlaces<TData = Awaited<ReturnType<typeof listNearbyMapPlaces>>, TError = ErrorType<void>>(params: ListNearbyMapPlacesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listNearbyMapPlaces>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listNearbyMapPlaces>>, TError, Awaited<ReturnType<typeof listNearbyMapPlaces>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListNearbyMapPlaces<TData = Awaited<ReturnType<typeof listNearbyMapPlaces>>, TError = ErrorType<void>>(params: ListNearbyMapPlacesParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listNearbyMapPlaces>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetMapRouteUrl: (params: GetMapRouteParams) => string;
/**
 * @summary Preview a bounded route between two points
 */
export declare const getMapRoute: (params: GetMapRouteParams, options?: Parameters<typeof customFetch>[1]) => Promise<MapRouteResponse>;
export declare const getGetMapRouteQueryKey: (params?: GetMapRouteParams) => readonly ["/api/map/routes", ...GetMapRouteParams[]];
export declare const getGetMapRouteQueryOptions: <TData = Awaited<ReturnType<typeof getMapRoute>>, TError = ErrorType<void>>(params: GetMapRouteParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMapRoute>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMapRoute>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMapRouteQueryResult = NonNullable<Awaited<ReturnType<typeof getMapRoute>>>;
export type GetMapRouteQueryError = ErrorType<void>;
export declare function useGetMapRoute<TData = Awaited<ReturnType<typeof getMapRoute>>, TError = ErrorType<void>>(params: GetMapRouteParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMapRoute>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMapRoute>>, TError, Awaited<ReturnType<typeof getMapRoute>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMapRoute<TData = Awaited<ReturnType<typeof getMapRoute>>, TError = ErrorType<void>>(params: GetMapRouteParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMapRoute>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMapRoute>>, TError, Awaited<ReturnType<typeof getMapRoute>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMapRoute<TData = Awaited<ReturnType<typeof getMapRoute>>, TError = ErrorType<void>>(params: GetMapRouteParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMapRoute>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getPostMapRouteUrl: () => string;
/**
 * @summary Preview a bounded route using a provider-neutral JSON contract
 */
export declare const postMapRoute: (mapRouteRequest: MapRouteRequest, options?: Parameters<typeof customFetch>[1]) => Promise<MapRouteResponse>;
export declare const getPostMapRouteMutationKey: () => readonly ["postMapRoute"];
export declare const getPostMapRouteMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof postMapRoute>>, TError, PostMapRouteMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof postMapRoute>>, TError, PostMapRouteMutationVariables, TContext>;
export type PostMapRouteMutationResult = NonNullable<Awaited<ReturnType<typeof postMapRoute>>>;
export type PostMapRouteMutationBody = BodyType<MapRouteRequest>;
export type PostMapRouteMutationError = ErrorType<void>;
export type PostMapRouteMutationVariables = {
    data: BodyType<MapRouteRequest>;
};
/**
* @summary Preview a bounded route using a provider-neutral JSON contract
*/
export declare const usePostMapRoute: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof postMapRoute>>, TError, PostMapRouteMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof postMapRoute>>, TError, PostMapRouteMutationVariables, TContext>;
export declare const getGetMapRouteAliasUrl: (params: GetMapRouteAliasParams) => string;
/**
 * @summary Route preview alias
 */
export declare const getMapRouteAlias: (params: GetMapRouteAliasParams, options?: Parameters<typeof customFetch>[1]) => Promise<MapRouteResponse>;
export declare const getGetMapRouteAliasQueryKey: (params?: GetMapRouteAliasParams) => readonly ["/api/map/route", ...GetMapRouteAliasParams[]];
export declare const getGetMapRouteAliasQueryOptions: <TData = Awaited<ReturnType<typeof getMapRouteAlias>>, TError = ErrorType<void>>(params: GetMapRouteAliasParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMapRouteAlias>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMapRouteAlias>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMapRouteAliasQueryResult = NonNullable<Awaited<ReturnType<typeof getMapRouteAlias>>>;
export type GetMapRouteAliasQueryError = ErrorType<void>;
export declare function useGetMapRouteAlias<TData = Awaited<ReturnType<typeof getMapRouteAlias>>, TError = ErrorType<void>>(params: GetMapRouteAliasParams, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMapRouteAlias>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMapRouteAlias>>, TError, Awaited<ReturnType<typeof getMapRouteAlias>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMapRouteAlias<TData = Awaited<ReturnType<typeof getMapRouteAlias>>, TError = ErrorType<void>>(params: GetMapRouteAliasParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMapRouteAlias>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMapRouteAlias>>, TError, Awaited<ReturnType<typeof getMapRouteAlias>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMapRouteAlias<TData = Awaited<ReturnType<typeof getMapRouteAlias>>, TError = ErrorType<void>>(params: GetMapRouteAliasParams, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMapRouteAlias>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getPostMapRouteAliasUrl: () => string;
/**
 * @summary Route preview alias using a provider-neutral JSON contract
 */
export declare const postMapRouteAlias: (mapRouteRequest: MapRouteRequest, options?: Parameters<typeof customFetch>[1]) => Promise<MapRouteResponse>;
export declare const getPostMapRouteAliasMutationKey: () => readonly ["postMapRouteAlias"];
export declare const getPostMapRouteAliasMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof postMapRouteAlias>>, TError, PostMapRouteAliasMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof postMapRouteAlias>>, TError, PostMapRouteAliasMutationVariables, TContext>;
export type PostMapRouteAliasMutationResult = NonNullable<Awaited<ReturnType<typeof postMapRouteAlias>>>;
export type PostMapRouteAliasMutationBody = BodyType<MapRouteRequest>;
export type PostMapRouteAliasMutationError = ErrorType<void>;
export type PostMapRouteAliasMutationVariables = {
    data: BodyType<MapRouteRequest>;
};
/**
* @summary Route preview alias using a provider-neutral JSON contract
*/
export declare const usePostMapRouteAlias: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof postMapRouteAlias>>, TError, PostMapRouteAliasMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof postMapRouteAlias>>, TError, PostMapRouteAliasMutationVariables, TContext>;
export declare const getGetMotorcyclePassportPreviewUrl: (motorcycleId: string) => string;
export declare const getMotorcyclePassportPreview: (motorcycleId: string, options?: Parameters<typeof customFetch>[1]) => Promise<Passport>;
export declare const getGetMotorcyclePassportPreviewQueryKey: (motorcycleId: string) => readonly [`/api/motorcycles/${string}/passport/preview`];
export declare const getGetMotorcyclePassportPreviewQueryOptions: <TData = Awaited<ReturnType<typeof getMotorcyclePassportPreview>>, TError = ErrorType<void>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcyclePassportPreview>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getMotorcyclePassportPreview>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetMotorcyclePassportPreviewQueryResult = NonNullable<Awaited<ReturnType<typeof getMotorcyclePassportPreview>>>;
export type GetMotorcyclePassportPreviewQueryError = ErrorType<void>;
export declare function useGetMotorcyclePassportPreview<TData = Awaited<ReturnType<typeof getMotorcyclePassportPreview>>, TError = ErrorType<void>>(motorcycleId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcyclePassportPreview>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcyclePassportPreview>>, TError, Awaited<ReturnType<typeof getMotorcyclePassportPreview>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcyclePassportPreview<TData = Awaited<ReturnType<typeof getMotorcyclePassportPreview>>, TError = ErrorType<void>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcyclePassportPreview>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getMotorcyclePassportPreview>>, TError, Awaited<ReturnType<typeof getMotorcyclePassportPreview>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetMotorcyclePassportPreview<TData = Awaited<ReturnType<typeof getMotorcyclePassportPreview>>, TError = ErrorType<void>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getMotorcyclePassportPreview>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getListMotorcyclePassportSharesUrl: (motorcycleId: string) => string;
export declare const listMotorcyclePassportShares: (motorcycleId: string, options?: Parameters<typeof customFetch>[1]) => Promise<PassportShareMetadata[]>;
export declare const getListMotorcyclePassportSharesQueryKey: (motorcycleId: string) => readonly [`/api/motorcycles/${string}/passport/shares`];
export declare const getListMotorcyclePassportSharesQueryOptions: <TData = Awaited<ReturnType<typeof listMotorcyclePassportShares>>, TError = ErrorType<void>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcyclePassportShares>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof listMotorcyclePassportShares>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type ListMotorcyclePassportSharesQueryResult = NonNullable<Awaited<ReturnType<typeof listMotorcyclePassportShares>>>;
export type ListMotorcyclePassportSharesQueryError = ErrorType<void>;
export declare function useListMotorcyclePassportShares<TData = Awaited<ReturnType<typeof listMotorcyclePassportShares>>, TError = ErrorType<void>>(motorcycleId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcyclePassportShares>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof listMotorcyclePassportShares>>, TError, Awaited<ReturnType<typeof listMotorcyclePassportShares>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListMotorcyclePassportShares<TData = Awaited<ReturnType<typeof listMotorcyclePassportShares>>, TError = ErrorType<void>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcyclePassportShares>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof listMotorcyclePassportShares>>, TError, Awaited<ReturnType<typeof listMotorcyclePassportShares>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useListMotorcyclePassportShares<TData = Awaited<ReturnType<typeof listMotorcyclePassportShares>>, TError = ErrorType<void>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof listMotorcyclePassportShares>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateMotorcyclePassportShareUrl: (motorcycleId: string) => string;
export declare const createMotorcyclePassportShare: (motorcycleId: string, passportShareCreateRequest: PassportShareCreateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<PassportShareIssued>;
export declare const getCreateMotorcyclePassportShareMutationKey: () => readonly ["createMotorcyclePassportShare"];
export declare const getCreateMotorcyclePassportShareMutationOptions: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcyclePassportShare>>, TError, CreateMotorcyclePassportShareMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createMotorcyclePassportShare>>, TError, CreateMotorcyclePassportShareMutationVariables, TContext>;
export type CreateMotorcyclePassportShareMutationResult = NonNullable<Awaited<ReturnType<typeof createMotorcyclePassportShare>>>;
export type CreateMotorcyclePassportShareMutationBody = BodyType<PassportShareCreateRequest>;
export type CreateMotorcyclePassportShareMutationError = ErrorType<void>;
export type CreateMotorcyclePassportShareMutationVariables = {
    motorcycleId: string;
    data: BodyType<PassportShareCreateRequest>;
};
export declare const useCreateMotorcyclePassportShare: <TError = ErrorType<void>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcyclePassportShare>>, TError, CreateMotorcyclePassportShareMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createMotorcyclePassportShare>>, TError, CreateMotorcyclePassportShareMutationVariables, TContext>;
export declare const getUpdateMotorcyclePassportShareUrl: (motorcycleId: string, shareId: string) => string;
export declare const updateMotorcyclePassportShare: (motorcycleId: string, shareId: string, passportSharePatchRequest: PassportSharePatchRequest, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getUpdateMotorcyclePassportShareMutationKey: () => readonly ["updateMotorcyclePassportShare"];
export declare const getUpdateMotorcyclePassportShareMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMotorcyclePassportShare>>, TError, UpdateMotorcyclePassportShareMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateMotorcyclePassportShare>>, TError, UpdateMotorcyclePassportShareMutationVariables, TContext>;
export type UpdateMotorcyclePassportShareMutationResult = NonNullable<Awaited<ReturnType<typeof updateMotorcyclePassportShare>>>;
export type UpdateMotorcyclePassportShareMutationBody = BodyType<PassportSharePatchRequest>;
export type UpdateMotorcyclePassportShareMutationError = ErrorType<void | GarageLockedResponse>;
export type UpdateMotorcyclePassportShareMutationVariables = {
    motorcycleId: string;
    shareId: string;
    data: BodyType<PassportSharePatchRequest>;
};
export declare const useUpdateMotorcyclePassportShare: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMotorcyclePassportShare>>, TError, UpdateMotorcyclePassportShareMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof updateMotorcyclePassportShare>>, TError, UpdateMotorcyclePassportShareMutationVariables, TContext>;
export declare const getRevokeMotorcyclePassportShareUrl: (motorcycleId: string, shareId: string) => string;
export declare const revokeMotorcyclePassportShare: (motorcycleId: string, shareId: string, options?: Parameters<typeof customFetch>[1]) => Promise<void>;
export declare const getRevokeMotorcyclePassportShareMutationKey: () => readonly ["revokeMotorcyclePassportShare"];
export declare const getRevokeMotorcyclePassportShareMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof revokeMotorcyclePassportShare>>, TError, RevokeMotorcyclePassportShareMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof revokeMotorcyclePassportShare>>, TError, RevokeMotorcyclePassportShareMutationVariables, TContext>;
export type RevokeMotorcyclePassportShareMutationResult = NonNullable<Awaited<ReturnType<typeof revokeMotorcyclePassportShare>>>;
export type RevokeMotorcyclePassportShareMutationError = ErrorType<void | GarageLockedResponse>;
export type RevokeMotorcyclePassportShareMutationVariables = {
    motorcycleId: string;
    shareId: string;
};
export declare const useRevokeMotorcyclePassportShare: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof revokeMotorcyclePassportShare>>, TError, RevokeMotorcyclePassportShareMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof revokeMotorcyclePassportShare>>, TError, RevokeMotorcyclePassportShareMutationVariables, TContext>;
export declare const getGetPublicMotorcyclePassportUrl: (credential: string) => string;
export declare const getPublicMotorcyclePassport: (credential: string, options?: Parameters<typeof customFetch>[1]) => Promise<Passport>;
export declare const getGetPublicMotorcyclePassportByPublicShareIdPageUrl: (publicShareId: string) => string;
export declare const getPublicMotorcyclePassportByPublicShareIdPage: (publicShareId: string, options?: Parameters<typeof customFetch>[1]) => Promise<string>;
export declare const getGetPublicMotorcyclePassportByPublicShareIdPageQueryKey: (publicShareId: string) => readonly [`/api/passport/s/${string}`];
export declare const getGetPublicMotorcyclePassportByPublicShareIdPageQueryOptions: <TData = Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>, TError = ErrorType<void>>(publicShareId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetPublicMotorcyclePassportByPublicShareIdPageQueryResult = NonNullable<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>>;
export type GetPublicMotorcyclePassportByPublicShareIdPageQueryError = ErrorType<void>;
export declare function useGetPublicMotorcyclePassportByPublicShareIdPage<TData = Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>, TError = ErrorType<void>>(publicShareId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>, TError, Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetPublicMotorcyclePassportByPublicShareIdPage<TData = Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>, TError = ErrorType<void>>(publicShareId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>, TError, Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetPublicMotorcyclePassportByPublicShareIdPage<TData = Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>, TError = ErrorType<void>>(publicShareId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareIdPage>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetPublicMotorcyclePassportByPublicShareIdUrl: (publicShareId: string) => string;
export declare const getPublicMotorcyclePassportByPublicShareId: (publicShareId: string, options?: Parameters<typeof customFetch>[1]) => Promise<Passport>;
export declare const getGetPublicMotorcyclePassportByPublicShareIdQueryKey: (publicShareId: string) => readonly [`/api/passport/s/${string}.json`];
export declare const getGetPublicMotorcyclePassportByPublicShareIdQueryOptions: <TData = Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>, TError = ErrorType<void>>(publicShareId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetPublicMotorcyclePassportByPublicShareIdQueryResult = NonNullable<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>>;
export type GetPublicMotorcyclePassportByPublicShareIdQueryError = ErrorType<void>;
export declare function useGetPublicMotorcyclePassportByPublicShareId<TData = Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>, TError = ErrorType<void>>(publicShareId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>, TError, Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetPublicMotorcyclePassportByPublicShareId<TData = Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>, TError = ErrorType<void>>(publicShareId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>, TError, Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetPublicMotorcyclePassportByPublicShareId<TData = Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>, TError = ErrorType<void>>(publicShareId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getPublicMotorcyclePassportByPublicShareId>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getGetOwnMotorcycleSaleListingUrl: (motorcycleId: string) => string;
export declare const getOwnMotorcycleSaleListing: (motorcycleId: string, options?: Parameters<typeof customFetch>[1]) => Promise<SaleListing>;
export declare const getGetOwnMotorcycleSaleListingQueryKey: (motorcycleId: string) => readonly [`/api/motorcycles/${string}/sale-listings`];
export declare const getGetOwnMotorcycleSaleListingQueryOptions: <TData = Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}) => UseQueryOptions<Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>, TError, TData> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export type GetOwnMotorcycleSaleListingQueryResult = NonNullable<Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>>;
export type GetOwnMotorcycleSaleListingQueryError = ErrorType<void | GarageLockedResponse>;
export declare function useGetOwnMotorcycleSaleListing<TData = Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options: {
    query: Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>, TError, TData>> & Pick<DefinedInitialDataOptions<Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>, TError, Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): DefinedUseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetOwnMotorcycleSaleListing<TData = Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>, TError, TData>> & Pick<UndefinedInitialDataOptions<Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>, TError, Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>>, 'initialData'>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare function useGetOwnMotorcycleSaleListing<TData = Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>, TError = ErrorType<void | GarageLockedResponse>>(motorcycleId: string, options?: {
    query?: Partial<UseQueryOptions<Awaited<ReturnType<typeof getOwnMotorcycleSaleListing>>, TError, TData>>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient): UseQueryResult<TData, TError> & {
    queryKey: DataTag<QueryKey, TData, TError>;
};
export declare const getCreateMotorcycleSaleListingUrl: (motorcycleId: string) => string;
export declare const createMotorcycleSaleListing: (motorcycleId: string, saleListingCreateRequest: SaleListingCreateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<SaleListing>;
export declare const getCreateMotorcycleSaleListingMutationKey: () => readonly ["createMotorcycleSaleListing"];
export declare const getCreateMotorcycleSaleListingMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleSaleListing>>, TError, CreateMotorcycleSaleListingMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleSaleListing>>, TError, CreateMotorcycleSaleListingMutationVariables, TContext>;
export type CreateMotorcycleSaleListingMutationResult = NonNullable<Awaited<ReturnType<typeof createMotorcycleSaleListing>>>;
export type CreateMotorcycleSaleListingMutationBody = BodyType<SaleListingCreateRequest>;
export type CreateMotorcycleSaleListingMutationError = ErrorType<void | GarageLockedResponse>;
export type CreateMotorcycleSaleListingMutationVariables = {
    motorcycleId: string;
    data: BodyType<SaleListingCreateRequest>;
};
export declare const useCreateMotorcycleSaleListing: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof createMotorcycleSaleListing>>, TError, CreateMotorcycleSaleListingMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof createMotorcycleSaleListing>>, TError, CreateMotorcycleSaleListingMutationVariables, TContext>;
export declare const getUpdateMotorcycleSaleListingUrl: (motorcycleId: string, listingId: string) => string;
export declare const updateMotorcycleSaleListing: (motorcycleId: string, listingId: string, saleListingUpdateRequest: SaleListingUpdateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<SaleListing>;
export declare const getUpdateMotorcycleSaleListingMutationKey: () => readonly ["updateMotorcycleSaleListing"];
export declare const getUpdateMotorcycleSaleListingMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMotorcycleSaleListing>>, TError, UpdateMotorcycleSaleListingMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateMotorcycleSaleListing>>, TError, UpdateMotorcycleSaleListingMutationVariables, TContext>;
export type UpdateMotorcycleSaleListingMutationResult = NonNullable<Awaited<ReturnType<typeof updateMotorcycleSaleListing>>>;
export type UpdateMotorcycleSaleListingMutationBody = BodyType<SaleListingUpdateRequest>;
export type UpdateMotorcycleSaleListingMutationError = ErrorType<void | GarageLockedResponse>;
export type UpdateMotorcycleSaleListingMutationVariables = {
    motorcycleId: string;
    listingId: string;
    data: BodyType<SaleListingUpdateRequest>;
};
export declare const useUpdateMotorcycleSaleListing: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMotorcycleSaleListing>>, TError, UpdateMotorcycleSaleListingMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof updateMotorcycleSaleListing>>, TError, UpdateMotorcycleSaleListingMutationVariables, TContext>;
export declare const getUpdateMotorcycleSaleListingPrivacyUrl: (motorcycleId: string, listingId: string) => string;
export declare const updateMotorcycleSaleListingPrivacy: (motorcycleId: string, listingId: string, saleListingUpdateRequest: SaleListingUpdateRequest, options?: Parameters<typeof customFetch>[1]) => Promise<SaleListing>;
export declare const getUpdateMotorcycleSaleListingPrivacyMutationKey: () => readonly ["updateMotorcycleSaleListingPrivacy"];
export declare const getUpdateMotorcycleSaleListingPrivacyMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMotorcycleSaleListingPrivacy>>, TError, UpdateMotorcycleSaleListingPrivacyMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof updateMotorcycleSaleListingPrivacy>>, TError, UpdateMotorcycleSaleListingPrivacyMutationVariables, TContext>;
export type UpdateMotorcycleSaleListingPrivacyMutationResult = NonNullable<Awaited<ReturnType<typeof updateMotorcycleSaleListingPrivacy>>>;
export type UpdateMotorcycleSaleListingPrivacyMutationBody = BodyType<SaleListingUpdateRequest>;
export type UpdateMotorcycleSaleListingPrivacyMutationError = ErrorType<void | GarageLockedResponse>;
export type UpdateMotorcycleSaleListingPrivacyMutationVariables = {
    motorcycleId: string;
    listingId: string;
    data: BodyType<SaleListingUpdateRequest>;
};
export declare const useUpdateMotorcycleSaleListingPrivacy: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof updateMotorcycleSaleListingPrivacy>>, TError, UpdateMotorcycleSaleListingPrivacyMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof updateMotorcycleSaleListingPrivacy>>, TError, UpdateMotorcycleSaleListingPrivacyMutationVariables, TContext>;
export declare const getActivateMotorcycleSaleListingUrl: (motorcycleId: string, listingId: string) => string;
export declare const activateMotorcycleSaleListing: (motorcycleId: string, listingId: string, saleListingOperationRequest: SaleListingOperationRequest, options?: Parameters<typeof customFetch>[1]) => Promise<SaleListing>;
export declare const getActivateMotorcycleSaleListingMutationKey: () => readonly ["activateMotorcycleSaleListing"];
export declare const getActivateMotorcycleSaleListingMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof activateMotorcycleSaleListing>>, TError, ActivateMotorcycleSaleListingMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof activateMotorcycleSaleListing>>, TError, ActivateMotorcycleSaleListingMutationVariables, TContext>;
export type ActivateMotorcycleSaleListingMutationResult = NonNullable<Awaited<ReturnType<typeof activateMotorcycleSaleListing>>>;
export type ActivateMotorcycleSaleListingMutationBody = BodyType<SaleListingOperationRequest>;
export type ActivateMotorcycleSaleListingMutationError = ErrorType<void | GarageLockedResponse>;
export type ActivateMotorcycleSaleListingMutationVariables = {
    motorcycleId: string;
    listingId: string;
    data: BodyType<SaleListingOperationRequest>;
};
export declare const useActivateMotorcycleSaleListing: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof activateMotorcycleSaleListing>>, TError, ActivateMotorcycleSaleListingMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof activateMotorcycleSaleListing>>, TError, ActivateMotorcycleSaleListingMutationVariables, TContext>;
export declare const getArchiveMotorcycleSaleListingUrl: (motorcycleId: string, listingId: string) => string;
export declare const archiveMotorcycleSaleListing: (motorcycleId: string, listingId: string, saleListingOperationRequest: SaleListingOperationRequest, options?: Parameters<typeof customFetch>[1]) => Promise<SaleListing>;
export declare const getArchiveMotorcycleSaleListingMutationKey: () => readonly ["archiveMotorcycleSaleListing"];
export declare const getArchiveMotorcycleSaleListingMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof archiveMotorcycleSaleListing>>, TError, ArchiveMotorcycleSaleListingMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof archiveMotorcycleSaleListing>>, TError, ArchiveMotorcycleSaleListingMutationVariables, TContext>;
export type ArchiveMotorcycleSaleListingMutationResult = NonNullable<Awaited<ReturnType<typeof archiveMotorcycleSaleListing>>>;
export type ArchiveMotorcycleSaleListingMutationBody = BodyType<SaleListingOperationRequest>;
export type ArchiveMotorcycleSaleListingMutationError = ErrorType<void | GarageLockedResponse>;
export type ArchiveMotorcycleSaleListingMutationVariables = {
    motorcycleId: string;
    listingId: string;
    data: BodyType<SaleListingOperationRequest>;
};
export declare const useArchiveMotorcycleSaleListing: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof archiveMotorcycleSaleListing>>, TError, ArchiveMotorcycleSaleListingMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof archiveMotorcycleSaleListing>>, TError, ArchiveMotorcycleSaleListingMutationVariables, TContext>;
export declare const getMarkMotorcycleSaleListingSoldUrl: (motorcycleId: string, listingId: string) => string;
export declare const markMotorcycleSaleListingSold: (motorcycleId: string, listingId: string, saleListingOperationRequest: SaleListingOperationRequest, options?: Parameters<typeof customFetch>[1]) => Promise<SaleListing>;
export declare const getMarkMotorcycleSaleListingSoldMutationKey: () => readonly ["markMotorcycleSaleListingSold"];
export declare const getMarkMotorcycleSaleListingSoldMutationOptions: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof markMotorcycleSaleListingSold>>, TError, MarkMotorcycleSaleListingSoldMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}) => UseMutationOptions<Awaited<ReturnType<typeof markMotorcycleSaleListingSold>>, TError, MarkMotorcycleSaleListingSoldMutationVariables, TContext>;
export type MarkMotorcycleSaleListingSoldMutationResult = NonNullable<Awaited<ReturnType<typeof markMotorcycleSaleListingSold>>>;
export type MarkMotorcycleSaleListingSoldMutationBody = BodyType<SaleListingOperationRequest>;
export type MarkMotorcycleSaleListingSoldMutationError = ErrorType<void | GarageLockedResponse>;
export type MarkMotorcycleSaleListingSoldMutationVariables = {
    motorcycleId: string;
    listingId: string;
    data: BodyType<SaleListingOperationRequest>;
};
export declare const useMarkMotorcycleSaleListingSold: <TError = ErrorType<void | GarageLockedResponse>, TContext = unknown>(options?: {
    mutation?: UseMutationOptions<Awaited<ReturnType<typeof markMotorcycleSaleListingSold>>, TError, MarkMotorcycleSaleListingSoldMutationVariables, TContext>;
    request?: SecondParameter<typeof customFetch>;
}, queryClient?: QueryClient) => UseMutationResult<Awaited<ReturnType<typeof markMotorcycleSaleListingSold>>, TError, MarkMotorcycleSaleListingSoldMutationVariables, TContext>;
export declare const getGetPublicMotorcycleSaleListingUrl: (credential: string) => string;
export declare const getPublicMotorcycleSaleListing: (credential: string, options?: Parameters<typeof customFetch>[1]) => Promise<PublicSalePage>;
export declare const getGetPublicMotorcycleSaleListingPageUrl: (credential: string) => string;
export declare const getPublicMotorcycleSaleListingPage: (credential: string, options?: Parameters<typeof customFetch>[1]) => Promise<string>;
export declare const getGetPublicMotorcyclePassportPageUrl: (credential: string) => string;
export declare const getPublicMotorcyclePassportPage: (credential: string, options?: Parameters<typeof customFetch>[1]) => Promise<string>;
export {};
//# sourceMappingURL=api.d.ts.map