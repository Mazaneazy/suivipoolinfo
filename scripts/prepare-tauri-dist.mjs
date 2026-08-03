// TanStack Start's SPA prerender writes the static shell as `_shell.html`
// instead of `index.html` (its convention for SPA fallback pages). Tauri's
// bundler expects a conventional static site with `index.html` at the root
// of `frontendDist`, so this copies the prerendered shell into place after
// every `vite build`.
import { copyFile, access } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(root, "..", "dist", "client");
const shell = path.join(clientDir, "_shell.html");
const index = path.join(clientDir, "index.html");

try {
  await access(shell);
} catch {
  console.error(
    `[prepare-tauri-dist] Expected ${shell} to exist after \`vite build\`. ` +
      "Did the TanStack Start SPA prerender step run (spa.enabled in vite.config.ts)?",
  );
  process.exit(1);
}

await copyFile(shell, index);
console.log(`[prepare-tauri-dist] Copied ${path.relative(root, shell)} -> ${path.relative(root, index)}`);
