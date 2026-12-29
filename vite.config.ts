import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react()],
  // Relative paths, so the build works from a subfolder such as GitHub Pages
  base: "./",
  // The PDF engine and fonts are large by nature and load after the page does
  build: { chunkSizeWarningLimit: 2000 },
  test: { include: ["test/**/*.test.{ts,tsx}"], testTimeout: 30_000 },
})
