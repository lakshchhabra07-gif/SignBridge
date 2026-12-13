import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],

  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;

          if (
            id.includes("/recharts/") ||
            id.includes("/d3-") ||
            id.includes("/victory-vendor/")
          ) {
            return "charts";
          }

          if (
            id.includes("/react/") ||
            id.includes("/react-dom/") ||
            id.includes("/scheduler/")
          ) {
            return "react-vendor";
          }

          if (id.includes("/framer-motion/") || id.includes("/motion-")) {
            return "motion-vendor";
          }
        },
      },
    },
  },

  server: {
    port: 5173,
    open: false,

    proxy: {
  "/api": {
    target: "http://localhost:5000",
    changeOrigin: true,
  },
},

  preview: {
    open: false,
    host: "0.0.0.0",
    port: Number(process.env.PORT) || 8080,
  },
});
