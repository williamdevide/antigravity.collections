import path from 'node:path';
import { pathToFileURL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

function readJsonBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      if (chunks.length === 0) return resolve(undefined);
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        resolve(undefined);
      }
    });
    req.on('error', () => resolve(undefined));
  });
}

function apiDevPlugin() {
  const apiRoot = path.resolve(process.cwd(), '../api');
  return {
    name: 'api-dev-server',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url || '';
        const routeMap = [
          { prefix: '/api/scrape-cover', file: 'scrape-cover.js' },
          { prefix: '/api/enrich-comic', file: 'enrich-comic.js' },
          { prefix: '/api/image-proxy', file: 'image-proxy.js' },
          { prefix: '/api/billing/checkout', file: 'billing/checkout.js' },
          { prefix: '/api/billing/webhook', file: 'billing/webhook.js' }
        ];
        const match = routeMap.find(r => url.startsWith(r.prefix));
        if (!match) return next();

        try {
          // pathToFileURL absoluto para não quebrar quando o Vite compila o config em node_modules/.vite-temp/
          const absFile = pathToFileURL(path.join(apiRoot, match.file)).href;
          const handlerModule = await import(/* @vite-ignore */ absFile);
          const urlObj = new URL(url, 'http://localhost');
          const query = Object.fromEntries(urlObj.searchParams.entries());
          const body = req.method === 'POST' ? await readJsonBody(req) : undefined;

          const mockReq = {
            method: req.method,
            headers: req.headers,
            socket: req.socket,
            query,
            body
          };

          const mockRes = {
            statusCode: 200,
            status(code) {
              this.statusCode = code;
              res.statusCode = code;
              return this;
            },
            setHeader(name, value) {
              res.setHeader(name, value);
              return this;
            },
            json(data) {
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
              res.statusCode = this.statusCode || 200;
              res.end(JSON.stringify(data));
              return this;
            },
            end(data) {
              res.statusCode = this.statusCode || res.statusCode || 200;
              res.end(data);
              return this;
            }
          };

          return handlerModule.default(mockReq, mockRes);
        } catch (err) {
          console.error('[Vite API Dev Plugin] Erro:', err?.message || err);
          return next();
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), apiDevPlugin()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (
            normalized.includes('/node_modules/firebase/') ||
            normalized.includes('/node_modules/@firebase/')
          ) {
            return 'vendor-firebase';
          }
          if (normalized.includes('/node_modules/html5-qrcode/')) {
            return 'vendor-scanner';
          }
          if (normalized.includes('/node_modules/lucide-react/')) {
            return 'vendor-icons';
          }
          if (
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/react/')
          ) {
            return 'vendor-react';
          }
        }
      }
    }
  },
  test: {
    environment: 'node',
    globals: true
  }
});
