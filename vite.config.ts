import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { toNodeHandler } from 'better-auth/node';
import { auth } from './auth.ts';

const betterAuthPlugin = (): Plugin => ({
  name: 'better-auth-server',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url && req.url.startsWith('/api/auth')) {
        toNodeHandler(auth)(req, res);
      } else {
        next();
      }
    });
  },
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), betterAuthPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "."),
    },
  },
});
