export * from "./generated/api";
export * from "./generated/api.schemas";
export {
  ApiNetworkError,
  ApiError,
  ResponseParseError,
  customFetch,
  getApiFailureKind,
  setBaseUrl,
  setAuthTokenGetter,
} from "./custom-fetch";
export type { ApiFailureKind, AuthTokenGetter } from "./custom-fetch";

// Explicit scoped generated Health exports supersede the old generated contract.
export { getGetMotorcycleHealthUrl, getMotorcycleHealth, getGetMotorcycleHealthQueryKey, getGetMotorcycleHealthQueryOptions, useGetMotorcycleHealth, getRecalculateMotorcycleHealthUrl, recalculateMotorcycleHealth, getRecalculateMotorcycleHealthMutationKey, getRecalculateMotorcycleHealthMutationOptions, useRecalculateMotorcycleHealth, getGetMotorcycleHealthCategoriesUrl, getMotorcycleHealthCategories, getGetMotorcycleHealthCategoriesQueryKey, getGetMotorcycleHealthCategoriesQueryOptions, useGetMotorcycleHealthCategories, getGetMotorcycleHealthExplanationUrl, getMotorcycleHealthExplanation, getGetMotorcycleHealthExplanationQueryKey, getGetMotorcycleHealthExplanationQueryOptions, useGetMotorcycleHealthExplanation, getGetMotorcycleHealthHistoryUrl, getMotorcycleHealthHistory, getGetMotorcycleHealthHistoryQueryKey, getGetMotorcycleHealthHistoryQueryOptions, useGetMotorcycleHealthHistory } from "./generated/health-temporal";
export type { GetMotorcycleHealthQueryResult, GetMotorcycleHealthQueryError, RecalculateMotorcycleHealthMutationResult, RecalculateMotorcycleHealthMutationError, RecalculateMotorcycleHealthMutationVariables, GetMotorcycleHealthCategoriesQueryResult, GetMotorcycleHealthCategoriesQueryError, GetMotorcycleHealthExplanationQueryResult, GetMotorcycleHealthExplanationQueryError, GetMotorcycleHealthHistoryQueryResult, GetMotorcycleHealthHistoryQueryError } from "./generated/health-temporal";
export { HealthCode, HealthResultKind, HealthStatus, HealthCategoryId, HealthEvaluationMetadataCalculationVersion, StoredHealthSnapshotResultKind } from "./generated/health-temporal.schemas";
export type { HealthCategory, HealthEvaluationMetadata, HealthExplanation, HealthSnapshot, StoredHealthSnapshot, HealthCategoriesResponse, HealthHistoryResponse, GetMotorcycleHealthParams, GetMotorcycleHealthDefault, RecalculateMotorcycleHealthParams, RecalculateMotorcycleHealthDefault, GetMotorcycleHealthCategoriesParams, GetMotorcycleHealthCategoriesDefault, GetMotorcycleHealthExplanationParams, GetMotorcycleHealthExplanationDefault, GetMotorcycleHealthHistoryParams, GetMotorcycleHealthHistoryDefault } from "./generated/health-temporal.schemas";
