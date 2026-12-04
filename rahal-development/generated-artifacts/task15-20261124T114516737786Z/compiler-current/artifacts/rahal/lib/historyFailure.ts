export function historyFailureDetail(error: unknown) {
  if (!error || typeof error !== 'object') return 'HISTORY_UNAVAILABLE';
  const value = error as { message?: unknown; status?: unknown; data?: unknown; name?: unknown };
  if (value.message === 'history-auth-required') return 'AUTHENTICATION_REQUIRED';
  const status = Number(value.status);
  const data = value.data && typeof value.data === 'object'
    ? value.data as Record<string, unknown>
    : {};
  const code = typeof data.code === 'string' ? data.code : '';
  if (Number.isInteger(status) && status > 0) return `HTTP ${status}${code ? ` · ${code}` : ''}`;
  if (
    value.name === 'ApiNetworkError' ||
    typeof value.message === 'string' && /network|offline|connection|timeout/i.test(value.message)
  ) return 'NETWORK_UNAVAILABLE';
  return 'HISTORY_UNAVAILABLE';
}