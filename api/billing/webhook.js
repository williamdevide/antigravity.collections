/**
 * Vercel Serverless Function: POST /api/billing/webhook
 * Recebe notificações de pagamento e assinatura do Asaas.
 * Valida o header `asaas-access-token` com comparação em tempo constante (timingSafeEqual).
 */

import crypto from 'node:crypto';
import { checkRateLimit, getClientIp } from '../_lib/security.js';

const SUPPORTED_EVENTS = new Map([
  ['PAYMENT_CONFIRMED', 'active'],
  ['PAYMENT_RECEIVED', 'active'],
  ['PAYMENT_OVERDUE', 'past_due'],
  ['SUBSCRIPTION_DELETED', 'canceled'],
  ['SUBSCRIPTION_INACTIVATED', 'canceled']
]);

function isValidWebhookToken(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(String(provided), 'utf8');
  const b = Buffer.from(String(expected), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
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
  const nextStatus = SUPPORTED_EVENTS.get(event) || 'ignored';

  const rawRef = String(body.payment?.externalReference || body.subscription?.externalReference || '');
  const [uid, planId] = rawRef ? rawRef.split(':') : ['', ''];

  // Log estruturado sem PII (sem e-mail, sem CPF, sem token)
  console.log(JSON.stringify({
    service: 'hq-collections-billing-webhook',
    event,
    nextStatus,
    hasUid: Boolean(uid),
    planId: planId || null,
    ts: new Date().toISOString()
  }));

  return res.status(200).json({
    received: true,
    event,
    status: nextStatus
  });
}
