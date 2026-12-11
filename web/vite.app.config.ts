import { defineConfig } from "vite";
import { cpSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const distWorkerDir = resolve(import.meta.dirname, "dist");
const distAppDir = resolve(import.meta.dirname, "dist-app");

const COOP_HEADERS = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

export default defineConfig({
  base: "./",
  publicDir: "public",
  server: {
    host: "127.0.0.1",
    port: 4174,
    strictPort: true,
    headers: COOP_HEADERS,
  },
  preview: {
    host: "127.0.0.1",
    port: 4174,
    strictPort: true,
    headers: COOP_HEADERS,
  },
  plugins: [
    {
      name: "copy-offline-worker-runtime",
      closeBundle() {
        // Copy only worker.js, bridge.js, and SQLite WASM assets (NEVER overwrite dist-app/index.html!).
        if (!existsSync(distWorkerDir)) return;
        mkdirSync(resolve(distAppDir, "assets"), { recursive: true });
        for (const f of ["worker.js", "bridge.js"]) {
          const src = resolve(distWorkerDir, f);
          if (existsSync(src)) cpSync(src, resolve(distAppDir, f));
        }
        const workerAssets = resolve(distWorkerDir, "assets");
        if (existsSync(workerAssets)) {
          for (const f of readdirSync(workerAssets)) {
            if (f.startsWith("sqlite3")) {
              cpSync(resolve(workerAssets, f), resolve(distAppDir, "assets", f));
            }
          }
        }
      },
    },
  ],
  build: {
    target: "es2022",
    outDir: "dist-app",
    emptyOutDir: true,
    chunkSizeWarningLimit: 1200,
  },
});
