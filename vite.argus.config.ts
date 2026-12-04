import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

const repository = fileURLToPath(new URL(".", import.meta.url));

// A separate build graph: never import the Agent Canvas root or its providers.
export default defineConfig({
  root: resolve(repository, "argus"),
  base: "./",
  publicDir: false,
  envDir: resolve(repository, "argus"),
  envPrefix: "ARGUS_PUBLIC_",
  resolve: {
    alias: [
      {
        find: "#/utils/utils",
        replacement: resolve(repository, "argus/classnames.ts"),
      },
      { find: "#", replacement: resolve(repository, "src") },
    ],
  },
  plugins: [tailwindcss()],
  build: {
    outDir: resolve(repository, "dist-argus"),
    emptyOutDir: true,
    sourcemap: false,
  },
  server: { host: "127.0.0.1", strictPort: true },
  preview: { host: "127.0.0.1", strictPort: true },
});
