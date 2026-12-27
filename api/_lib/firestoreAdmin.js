/**
 * Cliente mínimo da REST API do Firestore via Service Account (JWT RS256).
 * Evita adicionar o firebase-admin pesado no bundle das Serverless Functions.
 */

import crypto from 'node:crypto';

const UID_REGEX = /^[A-Za-z0-9_-]{6,128}$/;

function resolveProjectId() {
  return String(
    process.env.FIREBASE_PROJECT_ID ||
    process.env.VITE_FIREBASE_PROJECT_ID ||
    'antigravitycollections'
  ).trim();
}

const OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const DATASTORE_SCOPE = 'https://www.googleapis.com/auth/datastore';
const FETCH_TIMEOUT_MS = 8000;

let tokenCache = {
  clientEmail: '',
  accessToken: '',
  expiresAtMs: 0
};

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function normalizePrivateKey(key) {
  return String(key || '').replace(/\\n/g, '\n').trim();
}

function getServiceAccountCredentials() {
  const rawJson = String(process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    try {
      const jsonText = rawJson.startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf8');
      const parsed = JSON.parse(jsonText);
      const clientEmail = String(parsed?.client_email || '').trim();
      const privateKey = normalizePrivateKey(parsed?.private_key);
      if (clientEmail && privateKey) {
        return {
          clientEmail,
          privateKey,
          projectId: String(parsed?.project_id || resolveProjectId()).trim()
        };
      }
    } catch {
      return null;
    }
  }

  const clientEmail = String(process.env.FIREBASE_ADMIN_CLIENT_EMAIL || '').trim();
  const privateKey = normalizePrivateKey(process.env.FIREBASE_ADMIN_PRIVATE_KEY);
  if (clientEmail && privateKey) {
    return {
      clientEmail,
      privateKey,
      projectId: resolveProjectId()
    };
  }

  return null;
}

export function isFirestoreAdminConfigured() {
  return Boolean(getServiceAccountCredentials());
}

/**
 * Converte um valor JS para o formato tipado da REST API v1 do Firestore.
 */
export function toFirestoreValue(v) {
  if (v === null || v === undefined) {
    return { nullValue: null };
  }
  if (typeof v === 'boolean') {
    return { booleanValue: v };
  }
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return { nullValue: null };
    if (Number.isInteger(v) && Number.isSafeInteger(v)) {
      return { integerValue: String(v) };
    }
    return { doubleValue: v };
  }
  if (typeof v === 'string') {
    return { stringValue: v };
  }
  if (v instanceof Date) {
    return { timestampValue: v.toISOString() };
  }
  if (Array.isArray(v)) {
    return { arrayValue: { values: v.map((item) => toFirestoreValue(item)) } };
  }
  if (typeof v === 'object') {
    return { mapValue: { fields: toFirestoreFields(v) } };
  }
  return { stringValue: String(v) };
}

/**
 * Converte um objeto simples no mapa `fields` do Firestore (ignora propriedades undefined).
 */
export function toFirestoreFields(obj) {
  const fields = {};
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return fields;
  }
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) continue;
    fields[key] = toFirestoreValue(value);
  }
  return fields;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function getAccessToken(creds) {
  const nowMs = Date.now();
  if (
    tokenCache.accessToken &&
    tokenCache.clientEmail === creds.clientEmail &&
    nowMs < tokenCache.expiresAtMs
  ) {
    return tokenCache.accessToken;
  }

  const nowSec = Math.floor(nowMs / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(JSON.stringify({
    iss: creds.clientEmail,
    scope: DATASTORE_SCOPE,
    aud: OAUTH_TOKEN_URL,
    iat: nowSec,
    exp: nowSec + 3600
  }));
  const signingInput = `${header}.${claim}`;

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(creds.privateKey));
  const assertion = `${signingInput}.${signature}`;

  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion
  }).toString();

  const res = await fetchWithTimeout(OAUTH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });

  if (!res.ok) {
    throw new Error(`Falha ao autenticar Service Account (HTTP ${res.status}).`);
  }

  const data = await res.json();
  const accessToken = String(data?.access_token || '');
  const expiresInSec = Number(data?.expires_in) || 3600;
  if (!accessToken) {
    throw new Error('Resposta OAuth sem access_token.');
  }

  // Cache em memória até exp - 60s
  tokenCache = {
    clientEmail: creds.clientEmail,
    accessToken,
    expiresAtMs: nowMs + Math.max(0, expiresInSec - 60) * 1000
  };
  return accessToken;
}

/**
 * Grava/atualiza o entitlement de assinatura do usuário em users/{uid}/entitlements/subscription.
 * Sem credencial configurada, retorna { persisted: false, reason: 'service-account-not-configured' }.
 */
export async function upsertUserEntitlement(uid, data = {}) {
  if (!UID_REGEX.test(String(uid || '').trim())) {
    return { persisted: false, reason: 'invalid-uid' };
  }

  const creds = getServiceAccountCredentials();
  if (!creds) {
    return { persisted: false, reason: 'service-account-not-configured' };
  }

  const payload = {
    plan: String(data.plan || 'pro_monthly').slice(0, 40),
    status: String(data.status || 'free').slice(0, 40),
    provider: String(data.provider || 'asaas').slice(0, 40),
    subscriptionId: String(data.subscriptionId || '').slice(0, 80),
    lastEvent: String(data.lastEvent || '').slice(0, 60),
    ...(data.lastEventId ? { lastEventId: String(data.lastEventId).slice(0, 120) } : {}),
    updatedAt: String(data.updatedAt || new Date().toISOString())
  };

  const maskParams = Object.keys(payload)
    .map((field) => `updateMask.fieldPaths=${encodeURIComponent(field)}`)
    .join('&');

  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(creds.projectId)}` +
    `/databases/(default)/documents/users/${encodeURIComponent(uid)}/entitlements/subscription?${maskParams}`;

  const accessToken = await getAccessToken(creds);
  const res = await fetchWithTimeout(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ fields: toFirestoreFields(payload) })
  });

  if (res.status === 401) {
    tokenCache = { clientEmail: '', accessToken: '', expiresAtMs: 0 };
  }
  if (!res.ok) {
    throw new Error(`Falha ao gravar entitlement no Firestore (HTTP ${res.status}).`);
  }

  return { persisted: true };
}
