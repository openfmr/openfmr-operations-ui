import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3001, // Operations UI runs on 3001 (Clinical UI uses 3000)
    host: true, // Expose to network so Docker containers can reach the dev server
  },
});
