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
          // Keep the React entry points and their CJS helpers together.
          // Otherwise UI imports can make React and ReactDOM load each other.
          if (id.includes("commonjsHelpers.js") ||
              /\/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler|react-compiler-runtime)\//.test(id))
            return "react-runtime";
          if (id.includes("node_modules")) {
            if (/recharts|d3-|victory|redux|immer|reselect/.test(id))
              return "charts";
            if (/radix-ui|@floating-ui|@hugeicons|@tanstack/.test(id)) return "ui";
            if (/zod|react-hook-form/.test(id)) return "forms";
          }
        },
      },
    },
  },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
