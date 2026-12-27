/**
 * Vercel Serverless Function: POST /api/billing/webhook
 * Recebe notificações de pagamento e assinatura do Asaas.
 * Valida o header `asaas-access-token` com comparação em tempo constante (timingSafeEqual).
 */

import crypto from 'node:crypto';
import { checkRateLimit, getClientIp } from '../_lib/security.js';
import { isFirestoreAdminConfigured, upsertUserEntitlement } from '../_lib/firestoreAdmin.js';

const UID_REGEX = /^[A-Za-z0-9_-]{6,128}$/;
const ALLOWED_PLANS = new Set(['pro_monthly', 'pro_yearly']);

const SUPPORTED_EVENTS = new Map([
  ['PAYMENT_CONFIRMED', 'active'],
  ['PAYMENT_RECEIVED', 'active'],
  ['PAYMENT_OVERDUE', 'past_due'],
  ['SUBSCRIPTION_DELETED', 'canceled'],
  ['SUBSCRIPTION_INACTIVATED', 'canceled']
]);

function isValidWebhookToken(provided, expected) {
  if (!provided || !expected) return false;
  // Compara digests SHA-256 em tempo constante para não vazar o comprimento do token
  const hashA = crypto.createHash('sha256').update(String(provided), 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(String(expected), 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export default async function handler(req, res) {
  // Endpoint server-to-server: sem headers CORS permissivos
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    return res.status(405).json({ received: false, error: 'Método não permitido. Use POST.' });
  }

  const limit = checkRateLimit(`billing:webhook:${getClientIp(req)}`, {
    maxRequests: 60,
    windowMs: 60_000
  });
  res.setHeader('X-RateLimit-Remaining', String(limit.remaining));
  if (!limit.allowed) {
    return res.status(429).json({ received: false, error: 'Limite de requisições excedido.' });
  }

  const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN || '';
  const providedToken = req.headers?.['asaas-access-token'] || '';

  if (!isValidWebhookToken(providedToken, expectedToken)) {
    return res.status(401).json({ received: false, error: 'Token de webhook inválido ou não configurado.' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const event = String(body.event || '').toUpperCase().trim();
  const eventId = String(body.id || '').trim().slice(0, 120);
  const nextStatus = SUPPORTED_EVENTS.get(event) || 'ignored';

  const rawRef = String(body.payment?.externalReference || body.subscription?.externalReference || '').trim();
  const [rawUid = '', rawPlanId = ''] = rawRef ? rawRef.split(':') : ['', ''];
  const uid = rawUid.trim();
  const candidatePlan = rawPlanId.trim();
  const planId = ALLOWED_PLANS.has(candidatePlan) ? candidatePlan : 'pro_monthly';
  const hasUid = Boolean(uid);
  const isValidUid = hasUid && UID_REGEX.test(uid);
  const invalidUid = hasUid && !isValidUid;

  let persisted = false;
  let persistReason = null;
  let writeFailedWhenConfigured = false;

  if (isValidUid && nextStatus !== 'ignored') {
    try {
      const result = await upsertUserEntitlement(uid, {
        plan: planId,
        status: nextStatus,
        provider: 'asaas',
        subscriptionId: String(body.subscription?.id || body.payment?.subscription || '').slice(0, 80),
        lastEvent: event,
        lastEventId: eventId || undefined,
        updatedAt: new Date().toISOString()
      });
      persisted = Boolean(result?.persisted);
      persistReason = result?.reason || null;
    } catch {
      persisted = false;
      persistReason = 'firestore-write-error';
      writeFailedWhenConfigured = isFirestoreAdminConfigured();
    }
  }

  // Log estruturado sem PII (sem e-mail, sem CPF, sem chave/token, sem erro bruto)
  console.log(JSON.stringify({
    service: 'hq-collections-billing-webhook',
    event,
    nextStatus,
    hasUid,
    invalidUid,
    planId: hasUid ? planId : null,
    persisted,
    persistReason,
    ts: new Date().toISOString()
  }));

  // Se Service Account está configurada e a escrita falhou, retorna 503 para o Asaas reenviar
  if (writeFailedWhenConfigured) {
    return res.status(503).json({
      received: false,
      event,
      status: nextStatus,
      persisted: false,
      error: 'Falha temporária ao persistir assinatura. Tente novamente.'
    });
  }

  return res.status(200).json({
    received: true,
    event,
    status: nextStatus,
    persisted
  });
}
