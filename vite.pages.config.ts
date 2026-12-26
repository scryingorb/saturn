import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const base = process.env.PAGES_BASE_PATH || "/saturn/";
if (!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base)) throw new Error("Invalid PAGES_BASE_PATH.");

export default defineConfig({
  base,
  // No environment variables are implicitly exposed to the static client.
  envPrefix: [],
  plugins: [react(), {
    name: "reject-server-code-in-pages",
    resolveId(source) {
      if (source === "cloudflare:workers" || /(?:^|\/)server\//.test(source) || /\/api\/.*\/route/.test(source)) {
        throw new Error(`Server module cannot enter the Pages bundle: ${source}`);
      }
      return null;
    },
  }],
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  build: { outDir: "pages-dist", emptyOutDir: true, sourcemap: false },
});
