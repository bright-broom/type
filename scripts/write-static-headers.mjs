#!/usr/bin/env node
/**
 * Static hosting has no `headers()` hook, so the export carries the same policy as a
 * Cloudflare-style `_headers` file. Generated from next.config.ts so the CSP and
 * security headers cannot drift between the Vercel build and the static export.
 */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { RELEASE_HEADER, SECURITY_HEADERS, SERVICE_WORKER_CACHE_CONTROL } from "../next.config.ts";

/** Hashed build output never changes under the same URL. */
const IMMUTABLE_ASSET_CACHE_CONTROL = "public, max-age=31536000, immutable";

export function renderStaticHeaders(securityHeaders, releaseHeader) {
  const rule = (path, headers) => [path, ...headers.map(({ key, value }) => `  ${key}: ${value}`)].join("\n");
  return [
    rule("/*", [...securityHeaders, releaseHeader]),
    rule("/sw.js", [{ key: "Cache-Control", value: SERVICE_WORKER_CACHE_CONTROL }]),
    rule("/_next/static/*", [{ key: "Cache-Control", value: IMMUTABLE_ASSET_CACHE_CONTROL }]),
    "",
  ].join("\n\n");
}

// Compared as URLs so a checkout path with spaces or Japanese still runs the CLI.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const outputDirectory = process.argv[2] ?? "out";
  await writeFile(join(outputDirectory, "_headers"), renderStaticHeaders(SECURITY_HEADERS, RELEASE_HEADER));
  console.log(`Wrote ${join(outputDirectory, "_headers")}`);
}
