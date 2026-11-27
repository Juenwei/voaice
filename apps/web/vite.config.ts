import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { toNodeHandler } from 'better-auth/node';
const betterAuthPlugin = (): Plugin => ({
  name: 'better-auth-server',
  async configureServer(server) {
    const { auth } = await import('./auth.ts');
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
  envPrefix: ['VITE_', 'BETTER_AUTH_URL'],
  plugins: [react(), tailwindcss(), betterAuthPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "."),
    },
  },
});
