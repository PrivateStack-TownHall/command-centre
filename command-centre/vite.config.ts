import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

export default defineConfig({
  server: {
    port: 5000,
  },

  plugins: [react(), tailwindcss()],

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },

  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("recharts") || id.includes("d3-")) {
            return "vendor-charts";
          }
          if (id.includes("framer-motion")) return "motion-vendor";
          if (id.includes("@tanstack/")) return "query-table-vendor";
          if (id.includes("radix-ui") || id.includes("lucide-react")) {
            return "ui-vendor";
          }
          if (
            id.includes("react-dom") ||
            id.includes("react-router") ||
            /node_modules[\\/]react[\\/]/.test(id)
          ) {
            return "react-vendor";
          }
        },
      },
    },
  },
});
