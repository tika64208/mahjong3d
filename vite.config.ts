import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "./",
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 750,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/src/i18n/")) {
            return "i18n";
          }
          if (id.includes("node_modules/react") || id.includes("node_modules/react-dom") || id.includes("node_modules/scheduler")) {
            return "react-vendor";
          }
          if (
            id.includes("node_modules/@react-three") ||
            id.includes("node_modules/react-reconciler") ||
            id.includes("node_modules/its-fine") ||
            id.includes("node_modules/suspend-react") ||
            id.includes("node_modules/react-use-measure")
          ) {
            return "r3f-vendor";
          }
          if (id.includes("node_modules/three/examples")) {
            return "three-extras";
          }
          if (id.includes("node_modules/three")) {
            return "three-core";
          }
        },
      },
    },
  },
});
