import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { defineConfig, type Plugin } from 'vite';

/** Serves root `/api/*.mjs` serverless handlers locally during `vite dev`. */
function localVercelApiPlugin(): Plugin {
  const apiDir = path.resolve(import.meta.dirname || __dirname, '..', 'api');
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res, next) => {
        const cleanUrl = (req.url || '/').split('?')[0].replace(/^\/+/, '').replace(/\/+$/, '');
        if (!cleanUrl || cleanUrl.startsWith('_')) return next();
        const file = path.join(apiDir, `${cleanUrl}.mjs`);
        if (!fs.existsSync(file)) return next();
        try {
          const mod = await import(`${pathToFileURL(file).href}?t=${fs.statSync(file).mtimeMs}`);
          if (typeof mod.default === 'function') {
            await mod.default(req, res);
            return;
          }
        } catch (err: any) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: false, error: err?.message || 'API error' }));
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), localVercelApiPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname || __dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
