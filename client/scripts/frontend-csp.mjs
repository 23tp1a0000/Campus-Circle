const DEFAULT_API_BASE_URL = 'http://localhost:8000/api/v1';

function getApiOrigin(apiBaseUrl) {
  if (!/^https?:\/\//i.test(apiBaseUrl)) return null;

  const url = new URL(apiBaseUrl);
  return url.origin;
}

export function buildFrontendCsp(apiBaseUrl = DEFAULT_API_BASE_URL) {
  const apiOrigin = getApiOrigin(apiBaseUrl);
  const apiSources = apiOrigin ? ` ${apiOrigin}` : '';

  return [
    "default-src 'self'",
    "script-src 'self'",
    "object-src 'none'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    `connect-src 'self'${apiSources}`,
    `img-src 'self' data: blob:${apiSources}`,
    `media-src 'self' blob:${apiSources}`,
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

export function createFrontendCspPlugin({ apiBaseUrl, enabled = true } = {}) {
  const policy = buildFrontendCsp(apiBaseUrl);

  return {
    name: 'campuscircle-frontend-csp',
    transformIndexHtml(html) {
      if (!enabled) return html;

      const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
      const charsetMeta = html.match(/<meta\s+charset=[^>]+>/i);
      if (charsetMeta) {
        // A CSP meta only governs resources parsed after it. Keep the charset
        // declaration first, then install the policy before stylesheet/scripts.
        return html.replace(charsetMeta[0], `${charsetMeta[0]}\n    ${meta}`);
      }

      const headStart = html.match(/<head(?:\s[^>]*)?>/i);
      if (headStart) return html.replace(headStart[0], `${headStart[0]}\n    ${meta}`);
      throw new Error('Cannot add the CampusCircle CSP: index.html has no <head> element.');
    },
  };
}
