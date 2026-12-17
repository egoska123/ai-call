import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
export default defineConfig({
  plugins: [react(), tailwind()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (/recharts|d3-|victory|redux|immer|reselect/.test(id))
              return "charts";
            if (/radix-ui|@floating-ui|@hugeicons/.test(id)) return "ui";
            if (/zod|react-hook-form/.test(id)) return "forms";
            if (/react-dom|react-router|scheduler/.test(id))
              return "react-runtime";
          }
        },
      },
    },
  },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
