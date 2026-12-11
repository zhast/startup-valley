import { defineConfig } from "vite";
import { cpSync, existsSync, mkdirSync } from "node:fs";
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
        // Copy worker.js, bridge.js, and SQLite WASM assets into dist-app so preview/deploy is self-contained.
        if (existsSync(distWorkerDir)) {
          mkdirSync(distAppDir, { recursive: true });
          cpSync(distWorkerDir, distAppDir, { recursive: true });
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
