// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  // No Cloudflare Workers deployment target for a desktop app — disable the
  // nitro adapter so TanStack Start falls back to its default Node build
  // output (dist/server/server.js), which is what the SPA prerender preview
  // server expects. Leaving nitro's cloudflare-module preset on writes to
  // .output/ instead and breaks prerendering with a module-not-found error.
  nitro: false,
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
    // SPA mode: prerenders a static shell and disables server-side rendering/
    // server functions at runtime. This app has no server functions (all data
    // access goes through the Supabase client SDK), so the build becomes a
    // pure static bundle (HTML/CSS/JS) with no Node server required — exactly
    // what's needed to embed the app in a Tauri desktop shell.
    spa: { enabled: true },
  },
  // The Lovable sandbox config always sets server.host to "::" (IPv6 any).
  // The SPA prerender step spins up a Vite preview server that inherits
  // server.host by default, which fails on hosts/containers without IPv6.
  // Force the preview server to IPv4 loopback explicitly.
  vite: {
    preview: { host: "127.0.0.1" },
  },
});
