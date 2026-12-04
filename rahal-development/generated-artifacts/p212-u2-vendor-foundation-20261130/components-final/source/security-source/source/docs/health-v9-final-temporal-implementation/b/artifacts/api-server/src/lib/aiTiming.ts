/**
 * Server-side AI timing diagnostics. Values are monotonic elapsed milliseconds,
 * never wall-clock timestamps. The diagnostic payload deliberately contains no
 * request text, identifiers, coordinates, or provider response data.
 */
export type AiTimingStage =
  | "request_start"
  | "context_load_start"
  | "context_loaded"
  | "provider_start"
  | "first_token"
  | "response_complete";

export type AiTimingSnapshot = {
  streaming: false;
  request_start: 0;
  context_load_start: number | null;
  context_loaded: number | null;
  provider_start: number | null;
  first_token: null;
  response_complete: number | null;
};

export function createAiTiming(): {
  mark: (stage: AiTimingStage) => void;
  snapshot: () => AiTimingSnapshot;
} {
  const startedAt = performance.now();
  const values: Record<AiTimingStage, number | null> = {
    request_start: 0,
    context_load_start: null,
    context_loaded: null,
    provider_start: null,
    first_token: null,
    response_complete: null,
  };
  return {
    mark(stage) {
      if (stage === "request_start") return;
      if (values[stage] === null) values[stage] = Math.max(0, Math.round(performance.now() - startedAt));
    },
    snapshot() {
      return {
        streaming: false,
        request_start: 0,
        context_load_start: values.context_load_start,
        context_loaded: values.context_loaded,
        provider_start: values.provider_start,
        first_token: null,
        response_complete: values.response_complete,
      };
    },
  };
}