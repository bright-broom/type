# ADR-026: Static export for static hosting and the iOS shell

## Status

Accepted — 2026-12-04

## Context

Every route is prerendered (`○ Static` in `next build`); the app has no API route,
middleware, image optimization, or server data. Two needs depend on that property:

- Distribution as an iOS app requires the web app as bundled files, because App Store
  review rejects thin wrappers around a remote website and the local-first boundary
  (ADR-003, ADR-024) forbids a runtime network dependency.
- Hosting was compared between Vercel and Cloudflare. Vercel Hobby is limited to
  non-commercial personal use; Cloudflare serves static assets free and without a
  request cap on both plans. Moving hosts must not change security headers.

## Decision

- `TYPELOOP_STATIC_EXPORT=1 next build` (`npm run build:static`) writes `out/`. The
  default `npm run build` is unchanged, so the Vercel deployment keeps `headers()`.
- `scripts/write-static-headers.mjs` renders `out/_headers` from the same
  `SECURITY_HEADERS` and cache rules exported by `next.config.ts`. A test asserts that
  every server header appears in the static policy, so the two cannot drift.
- `wrangler.jsonc` deploys `out/` as Workers static assets with
  `auto-trailing-slash`, so `/takken` resolves `takken.html` without a redirect and
  the service-worker route inventory stays valid. No Worker script runs.
- The iOS app is a Capacitor 8 shell (`ios/`) around `out/`. Capacitor packages are
  devDependencies: nothing from them is imported by the web bundle. Capacitor 9 needs
  Node 24; it is deferred until the toolchain moves off Node 22.
- The shell loads no remote URL, declares an empty privacy manifest
  (`PrivacyInfo.xcprivacy`), and sets `ITSAppUsesNonExemptEncryption = false`.
  `CapacitorCookies` keeps the appearance cookie working in WKWebView.
- `@capacitor/cli` depends on a `tar` 7 release with High advisories. An override pins
  `tar@^8.1.2`; `cap add ios` and `cap sync` were verified with it.

## Alternatives

- **OpenNext on Cloudflare Workers.** Unnecessary for a fully static app and would add
  a Worker runtime and per-request billing for no server feature.
- **Remote-URL WebView or PWA-only distribution.** A remote URL violates the
  local-first boundary and invites App Store guideline 4.2 rejection; a PWA alone
  cannot be listed in the App Store.
- **React Native rewrite.** Duplicates the domain and UI layers for no product gain.

## Consequences

- Hosting can move to Cloudflare by connecting the repository and running
  `npm run build:static`; until then Vercel remains production.
- Native deep links to sub-routes fall back to the app root inside the shell; in-app
  navigation is client-side and unaffected.
- Service workers do not run under the `capacitor://` scheme. The shell already holds
  every asset locally, so offline play is unaffected.
- Building and submitting the iOS app still requires macOS, Xcode, and an Apple
  Developer Program membership owned by a human; see `docs/ios-release.md`.
