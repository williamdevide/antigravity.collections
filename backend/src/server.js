import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import scrapeCoverHandler from '../../api/scrape-cover.js';
import enrichComicHandler from '../../api/enrich-comic.js';
import imageProxyHandler from '../../api/image-proxy.js';
import billingCheckoutHandler from '../../api/billing/checkout.js';
import billingWebhookHandler from '../../api/billing/webhook.js';
import { applyCorsHeaders } from '../../api/_lib/security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, '../../.env');
if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else {
  dotenv.config();
}

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json({ limit: '64kb' }));
app.use((req, res, next) => {
  applyCorsHeaders(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
});

// Rota de Health Check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'online',
    timestamp: new Date().toISOString(),
    service: 'HQ Collections API (Backend Local)',
    environment: process.env.NODE_ENV || 'development'
  });
});

// Delegação única para as funções serverless oficiais em /api
app.all('/api/scrape-cover', (req, res) => scrapeCoverHandler(req, res));
app.all('/api/enrich-comic', (req, res) => enrichComicHandler(req, res));
app.get('/api/image-proxy', (req, res) => imageProxyHandler(req, res));
app.all('/api/billing/checkout', (req, res) => billingCheckoutHandler(req, res));
app.all('/api/billing/webhook', (req, res) => billingWebhookHandler(req, res));

app.listen(PORT, () => {
  console.log(`[Backend Local] HQ Collections API rodando na porta ${PORT}`);
});
