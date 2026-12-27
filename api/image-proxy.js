/**
 * Vercel Serverless Function: /api/image-proxy
 * Proxy seguro de imagens com allowlist estrita de domínios HTTPS (anti-SSRF).
 * Resolve bloqueios de hotlink/CORS de capas oficiais (ex.: Panini Brasil / CloudFront / Metron).
 */

import { applyCorsHeaders, checkRateLimit, getClientIp } from './_lib/security.js';

export const ALLOWED_IMAGE_HOSTS = new Set([
  'panini.com.br',
  'www.panini.com.br',
  'd14d9vp3wdof84.cloudfront.net',
  'books.google.com',
  'covers.openlibrary.org',
  'archive.org',
  'static.wikia.nocookie.net',
  'http2.mlstatic.com',
  'static.metron.cloud'
]);

const OPEN_LIBRARY_ARCHIVE_HOST_RE = /^ia\d+\.us\.archive\.org$/;

const ALLOWED_CONTENT_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif'
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const REQUEST_TIMEOUT_MS = 6000;

/**
 * Verifica se uma URL pode ser buscada pelo proxy sem risco de SSRF.
 */
export function isAllowedProxyUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''));
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();

    // Bloqueia explicitamente endereços IP literais, loopback e metadados de nuvem
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^\d+\.\d+\.\d+\.\d+$/.test(host)
    ) {
      return false;
    }

    return ALLOWED_IMAGE_HOSTS.has(host) || OPEN_LIBRARY_ARCHIVE_HOST_RE.test(host);
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  applyCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const limit = checkRateLimit(`img:${getClientIp(req)}`, { maxRequests: 120, windowMs: 60_000 });
  if (!limit.allowed) {
    return res.status(429).json({ error: 'Muitas requisições de imagem. Tente em breve.' });
  }

  const targetUrl = String(req.query?.url || '').trim();
  if (!isAllowedProxyUrl(targetUrl)) {
    return res.status(400).json({ error: 'Domínio de imagem não autorizado pelo proxy.' });
  }

  try {
    let currentUrl = targetUrl;
    let upstream = null;

    // Segue manualmente até 2 redirects validando a allowlist em cada salto (anti-SSRF redirect)
    for (let hop = 0; hop < 3; hop++) {
      const controller = new AbortController();
      const tid = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
      let resFetch;
      try {
        resFetch = await fetch(currentUrl, {
          signal: controller.signal,
          redirect: 'manual',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
            'Accept': 'image/avif,image/webp,image/apng,image/jpeg,image/png,*/*;q=0.8',
            'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
            'Referer': 'https://panini.com.br/'
          }
        });
      } finally {
        clearTimeout(tid);
      }

      if (resFetch.status >= 300 && resFetch.status < 400) {
        const location = resFetch.headers.get('location');
        if (!location) break;
        const resolved = new URL(location, currentUrl).toString();
        if (!isAllowedProxyUrl(resolved)) {
          return res.status(403).json({ error: 'Redirecionamento para domínio não autorizado.' });
        }
        currentUrl = resolved;
        continue;
      }

      upstream = resFetch;
      break;
    }

    if (!upstream || !upstream.ok) {
      return res.status(upstream?.status || 502).json({ error: 'Não foi possível carregar a imagem oficial.' });
    }

    const rawContentType = (upstream.headers.get('content-type') || '').toLowerCase();
    const mimeType = rawContentType.split(';')[0].trim();
    if (!ALLOWED_CONTENT_TYPES.has(mimeType)) {
      return res.status(415).json({ error: 'Formato de imagem não suportado pelo proxy.' });
    }

    const declaredLength = parseInt(upstream.headers.get('content-length') || '0', 10);
    if (declaredLength > MAX_IMAGE_BYTES) {
      return res.status(413).json({ error: 'Imagem excede o limite permitido.' });
    }

    const arrayBuffer = await upstream.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_IMAGE_BYTES) {
      return res.status(413).json({ error: 'Imagem excede o limite permitido.' });
    }

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    res.setHeader('Cache-Control', 'public, max-age=604800, s-maxage=604800');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.statusCode = 200;
    return res.end(Buffer.from(arrayBuffer));
  } catch (err) {
    if (err?.name === 'AbortError') {
      return res.status(504).json({ error: 'Tempo esgotado ao buscar a imagem.' });
    }
    return res.status(502).json({ error: 'Falha ao obter imagem externa.' });
  }
}
