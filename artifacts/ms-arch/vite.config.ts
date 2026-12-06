import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// In production Vercel serves /api/* from the serverless function; in local
// dev this proxy points at the Express API server.
const apiTarget = process.env["API_PROXY_TARGET"] ?? "http://127.0.0.1:8080";
// Comma-separated list of extra hosts allowed to reach the dev server
// (remote preview panels proxy through their own hostname).
const previewHosts = (process.env["VITE_PREVIEW_HOST"] ?? "")
  .split(",")
  .map((host) => host.trim())
  .filter(Boolean);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 21230,
    strictPort: false,
    allowedHosts: previewHosts,
    proxy: {
      "/api": { target: apiTarget, changeOrigin: true },
    },
  },
  preview: {
    host: "0.0.0.0",
    port: 21230,
    allowedHosts: previewHosts,
  },
});
