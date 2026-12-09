import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { configDefaults } from "vitest/config";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    globals: false,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    // *.parity.test.ts compara com a API real: rode `npm run test:parity` (backend no ar)
    exclude: process.env.RUN_PARITY
      ? configDefaults.exclude
      : [...configDefaults.exclude, "src/**/*.parity.test.ts"],
  },
});
