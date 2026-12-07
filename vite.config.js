import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // App.js intentionally contains JSX because the project was requested with App.js.
  esbuild: { loader: "jsx", include: /src\\/.*\\.js$/ },
  optimizeDeps: { esbuildOptions: { loader: { ".js": "jsx" } } },
  server: { host: "0.0.0.0" }
});
