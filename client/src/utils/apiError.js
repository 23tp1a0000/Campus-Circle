// The backend returns error bodies in one of three shapes:
//   1. a plain string                       -> { detail: "message" }
//   2. a structured app error                -> { detail: { code, message } }
//   3. request-validation errors (422)       -> { detail: [{ field, message }, ...] }
// These helpers normalize all three for display.

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const detail = error?.response?.data?.detail;
  if (!detail) return error?.message === 'Network Error'
    ? 'Unable to reach the server. Please check your connection and try again.'
    : fallback;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) return detail[0]?.message || fallback;
  if (typeof detail === 'object' && detail.message) return detail.message;
  return fallback;
}

export function getErrorCode(error) {
  const detail = error?.response?.data?.detail;
  if (detail && typeof detail === 'object' && !Array.isArray(detail)) return detail.code || null;
  return null;
}

export function getFieldErrors(error) {
  const detail = error?.response?.data?.detail;
  if (!Array.isArray(detail)) return {};
  const fields = {};
  for (const item of detail) {
    if (item?.field && !fields[item.field]) fields[item.field] = item.message;
  }
  return fields;
}

export function getStatus(error) {
  return error?.response?.status ?? null;
}

export function getRetryAfterSeconds(error) {
  const header = error?.response?.headers?.['retry-after'];
  const parsed = Number.parseInt(header, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}
