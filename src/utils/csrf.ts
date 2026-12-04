/**
 * Client-side Double-Submit CSRF token reader.
 * Reads the non-httpOnly `shopit_csrf` cookie issued alongside the httpOnly session cookie
 * and attaches it as `x-csrf-token` on mutating requests.
 */
export function getCsrfToken(): string {
  if (typeof document === 'undefined' || !document.cookie) return '';
  const pairs = document.cookie.split(';');
  for (const part of pairs) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === 'shopit_csrf') {
      const rawVal = part.slice(eqIdx + 1).trim();
      try {
        return decodeURIComponent(rawVal);
      } catch {
        return rawVal;
      }
    }
  }
  return '';
}

export function withCsrfHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const csrfToken = getCsrfToken();
  return {
    ...(csrfToken ? { 'x-csrf-token': csrfToken } : {}),
    ...extra,
  };
}
