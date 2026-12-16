import { defineConfig } from "vite";
export default defineConfig({
  build: {
    outDir: "artifacts/v40/dist",
    emptyOutDir: true,
    rollupOptions: { input: "genesis.html" },
  },
});
