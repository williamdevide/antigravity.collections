/**
 * Utilitários compartilhados de segurança para as Serverless Functions (/api/*)
 * - CORS com allowlist (nunca combina '*' com Allow-Credentials: true)
 * - Rate limiter em memória por UID ou IP
 * - Verificação opcional/configurável de Firebase ID Token (RS256 via certificados públicos Google)
 * - Helpers de sanitização e parsing seguro
 */

import crypto from 'node:crypto';

const DEFAULT_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || 'antigravitycollections';
const GOOGLE_CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let certCache = { certs: {}, expiresAt: 0 };
const RATE_LIMIT_STORE = new Map();
const MAX_RATE_KEYS = 2000;

function getAllowedOrigins() {
  const envRaw = process.env.ALLOWED_ORIGINS || '';
  const list = envRaw
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
  return list;
}

export function isLocalOrigin(origin = '') {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(String(origin).trim());
}

/**
 * Aplica cabeçalhos CORS estritos sem combinar '*' com Credentials: true.
 */
export function applyCorsHeaders(req, res) {
  const origin = req?.headers?.origin || '';
  const allowed = getAllowedOrigins();

  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (origin && (allowed.includes(origin) || isLocalOrigin(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  } else if (allowed.length === 0) {
    // Sem allowlist explícita configurada (ex.: preview Vercel/dev): sem Credentials
    res.setHeader('Access-Control-Allow-Origin', origin || '*');
  }
}

export function getClientIp(req) {
  const fwd = req?.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req?.socket?.remoteAddress || req?.ip || 'local';
}

/**
 * Rate limiter simples por janela deslizante em memória.
 */
export function checkRateLimit(key, { maxRequests = 60, windowMs = 60_000 } = {}) {
  const now = Date.now();
  if (RATE_LIMIT_STORE.size > MAX_RATE_KEYS) {
    for (const [k, v] of RATE_LIMIT_STORE.entries()) {
      if (now - v.resetAt > 0) RATE_LIMIT_STORE.delete(k);
    }
    if (RATE_LIMIT_STORE.size > MAX_RATE_KEYS) {
      const oldest = RATE_LIMIT_STORE.keys().next().value;
      if (oldest) RATE_LIMIT_STORE.delete(oldest);
    }
  }

  let entry = RATE_LIMIT_STORE.get(key);
  if (!entry || now >= entry.resetAt) {
    entry = { count: 0, resetAt: now + windowMs };
    RATE_LIMIT_STORE.set(key, entry);
  }
  entry.count += 1;
  const remaining = Math.max(0, maxRequests - entry.count);
  return {
    allowed: entry.count <= maxRequests,
    remaining,
    resetAt: entry.resetAt
  };
}

function base64UrlDecode(str) {
  const norm = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 ? '='.repeat(4 - (norm.length % 4)) : '';
  return Buffer.from(norm + pad, 'base64');
}

async function getGooglePublicCerts() {
  if (Date.now() < certCache.expiresAt && Object.keys(certCache.certs).length > 0) {
    return certCache.certs;
  }
  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), 5000);
  let res;
  try {
    res = await fetch(GOOGLE_CERTS_URL, { signal: controller.signal });
  } finally {
    clearTimeout(tid);
  }
  if (!res.ok) throw new Error('Falha ao obter certificados públicos do Firebase Auth.');
  const certs = await res.json();
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const ttlMs = maxAgeMatch ? Math.max(60, parseInt(maxAgeMatch[1], 10)) * 1000 : 3600_000;
  certCache = { certs, expiresAt: Date.now() + ttlMs };
  return certs;
}

/**
 * Valida assinatura RS256 e claims de um Firebase ID Token sem precisar do Admin SDK pesado.
 */
export async function verifyFirebaseIdToken(token, projectId = DEFAULT_PROJECT_ID) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8'));
    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8'));

    if (header.alg !== 'RS256' || !header.kid) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp < nowSec) return null;
    if (payload.iat && payload.iat > nowSec + 300) return null;
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string') return null;

    const certs = await getGooglePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const isValid = verifier.verify(cert, base64UrlDecode(parts[2]));
    return isValid
      ? {
          uid: payload.sub,
          email: payload.email || null,
          emailVerified: Boolean(payload.email_verified)
        }
      : null;
  } catch {
    return null;
  }
}

/**
 * Middleware lógico para proteger /api/*:
 * - Valida token Bearer quando enviado (e exige em produção se REQUIRE_API_AUTH === 'true').
 * - Aplica rate limit mais generoso para autenticados e mais restrito para anônimos locais.
 */
export async function guardApiRequest(req, res, { maxAuth = 90, maxAnon = 25, windowMs = 60_000, scope = 'default' } = {}) {
  const authHeader = req?.headers?.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  let user = null;

  if (bearerToken) {
    user = await verifyFirebaseIdToken(bearerToken);
    if (!user && process.env.REQUIRE_API_AUTH === 'true') {
      res.status(401).json({ error: 'Token de autenticação inválido ou expirado.' });
      return { ok: false };
    }
  } else if (process.env.REQUIRE_API_AUTH === 'true') {
    // Não confia no header Origin (facilmente forjável fora do browser)
    res.status(401).json({ error: 'Autenticação necessária para acessar este recurso.' });
    return { ok: false };
  }

  const key = user ? `${scope}:uid:${user.uid}` : `${scope}:ip:${getClientIp(req)}`;
  const limit = checkRateLimit(key, { maxRequests: user ? maxAuth : maxAnon, windowMs });
  res.setHeader('X-RateLimit-Remaining', String(limit.remaining));

  if (!limit.allowed) {
    res.status(429).json({ error: 'Limite de requisições atingido. Aguarde alguns instantes.' });
    return { ok: false };
  }

  return { ok: true, user };
}

/**
 * Sanitiza string simples limitando comprimento máximo contra payloads abusivos.
 */
export function sanitizeQueryText(value, maxLen = 150) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

/**
 * Faz parsing seguro da lista de URLs rejeitadas.
 * Suporta separador '|' (evita quebrar vírgulas em URLs da Panini/Cloudinary) ou array via POST JSON.
 */
export function parseRejectedUrls(rawRejected) {
  if (Array.isArray(rawRejected)) {
    return rawRejected
      .map(u => String(u || '').trim())
      .filter(u => u.startsWith('https://') || u.startsWith('/api/image-proxy'))
      .slice(0, 30);
  }
  const str = String(rawRejected || '').trim();
  if (!str) return [];

  // Usa '|' quando presente; caso contrário, separa apenas vírgulas seguidas de início de URL
  const parts = str.includes('|')
    ? str.split('|')
    : str.split(/,(?=https?:\/\/|\/api\/image-proxy)/i);

  return parts
    .map(u => {
      try {
        return decodeURIComponent(u.trim());
      } catch {
        return u.trim();
      }
    })
    .filter(u => u.startsWith('https://') || u.startsWith('/api/image-proxy'))
    .slice(0, 30);
}

/**
 * Valida URL externa HTTPS para evitar esquemas javascript:, data:, file: etc.
 */
export function isSafeHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || ''));
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
