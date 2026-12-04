import type { CapacitorConfig } from "@capacitor/cli";

/**
 * iOS shell around the static export (`npm run build:static`). The app runs
 * entirely from bundled files: no remote URL, no server, and no network access,
 * which keeps the local-first boundary of ADR-003/ADR-024 intact on device.
 */
const config: CapacitorConfig = {
  appId: "io.github.brightbroom.typeloop",
  appName: "TypeLoop",
  webDir: "out",
  backgroundColor: "#111a2e",
  ios: {
    contentInset: "automatic",
    // Typing practice relies on the software keyboard; let the page resize with it.
    scrollEnabled: true,
  },
  plugins: {
    // Appearance is stored in a first-party cookie; WKWebView needs the native cookie bridge.
    CapacitorCookies: { enabled: true },
  },
};

export default config;
