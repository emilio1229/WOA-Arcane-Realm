import { defineConfig } from "vite";

export default defineConfig({
  server: { host: "0.0.0.0", port: 5173, strictPort: true },
  preview: { host: "0.0.0.0", port: 4173 },
  build: { rollupOptions: { input: { main: "index.html", idle: "idle.html", arcaneRealm: "arcane-realm.html" } } },
});