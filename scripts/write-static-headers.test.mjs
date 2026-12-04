import assert from "node:assert/strict";
import test from "node:test";
import { RELEASE_HEADER, SECURITY_HEADERS } from "../next.config.ts";
import { renderStaticHeaders } from "./write-static-headers.mjs";

test("the static export carries every security header the Next.js server sends", () => {
  const rendered = renderStaticHeaders(SECURITY_HEADERS, RELEASE_HEADER);
  assert.match(rendered, /^\/\*\n/);
  for (const { key, value } of SECURITY_HEADERS) assert.ok(rendered.includes(`  ${key}: ${value}\n`), key);
  assert.match(rendered, /\/sw\.js\n {2}Cache-Control: no-cache, no-store, must-revalidate/);
  assert.match(rendered, /\/_next\/static\/\*\n {2}Cache-Control: public, max-age=31536000, immutable/);
});

test("the iOS shell's meta policy is the header policy minus header-only directives", async () => {
  const { metaContentSecurityPolicy } = await import("../app/content-security-policy.ts");
  const header = SECURITY_HEADERS.find(({ key }) => key === "Content-Security-Policy")?.value ?? "";
  const meta = metaContentSecurityPolicy();
  assert.doesNotMatch(meta, /frame-ancestors/);
  assert.equal(
    meta,
    header
      .split("; ")
      .filter((directive) => !directive.startsWith("frame-ancestors"))
      .join("; "),
  );
});
