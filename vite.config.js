import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The browser calls same-origin /api/... ; Vite forwards it to the proxy
// server on :8787 so there are no CORS headaches and no key in the frontend.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:8787",
    },
  },
});
