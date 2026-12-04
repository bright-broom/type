/**
 * The single Content-Security-Policy for every delivery path: Next.js response
 * headers, the static export's `_headers`, and the `<meta>` tag the iOS shell
 * relies on because a bundled WebView receives no response headers at all.
 */
export function contentSecurityPolicyDirectives(options: { development: boolean }): ReadonlyArray<string> {
  return [
    "default-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "script-src 'self' 'unsafe-inline'" + (options.development ? " 'unsafe-eval'" : ""),
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
  ];
}

/** Directives a `<meta>` policy ignores (and browsers warn about) are left to headers. */
const HEADER_ONLY_DIRECTIVES = ["frame-ancestors"];

export function metaContentSecurityPolicy(): string {
  return contentSecurityPolicyDirectives({ development: false })
    .filter((directive) => !HEADER_ONLY_DIRECTIVES.some((name) => directive.startsWith(`${name} `)))
    .join("; ");
}
