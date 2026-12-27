/**
 * Vercel Serverless Function: POST /api/billing/checkout
 * Cria assinatura recorrente no Asaas (Pix, Cartão de Crédito ou Boleto + NFS-e).
 * Enquanto ASAAS_API_KEY não estiver configurada, opera em modo 'soft-launch' sem bloquear usuários.
 */

import { applyCorsHeaders, guardApiRequest, isSafeHttpsUrl } from '../_lib/security.js';

const PLAN_PRICES = {
  pro_monthly: { value: 12.9, cycle: 'MONTHLY', description: 'HQ Collections Pro — Mensal' },
  pro_yearly: { value: 119.0, cycle: 'YEARLY', description: 'HQ Collections Pro — Anual (23% OFF)' }
};

const VALID_BILLING_TYPES = new Set(['UNDEFINED', 'PIX', 'CREDIT_CARD', 'BOLETO']);

function getAsaasBaseUrl() {
  return process.env.ASAAS_ENV === 'production'
    ? 'https://api.asaas.com/v3'
    : 'https://sandbox.asaas.com/api/v3';
}

function getNextDueDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

async function asaasFetch(endpoint, apiKey, options = {}) {
  const controller = new AbortController();
  const tid = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${getAsaasBaseUrl()}${endpoint}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        access_token: apiKey,
        'User-Agent': 'HQCollections/2.1',
        ...(options.headers || {})
      }
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(tid);
  }
}

export default async function handler(req, res) {
  applyCorsHeaders(req, res);

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Método não permitido. Use POST.' });
  }

  const guard = await guardApiRequest(req, res, {
    maxAuth: 20,
    maxAnon: 10,
    windowMs: 60_000,
    scope: 'billing:checkout'
  });
  if (!guard.ok) return;

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const planId = String(body.plan || '').trim();
  const plan = PLAN_PRICES[planId];
  if (!plan) {
    return res.status(400).json({ ok: false, error: 'Plano inválido. Escolha "pro_monthly" ou "pro_yearly".' });
  }

  const rawBilling = String(body.billingType || 'UNDEFINED').toUpperCase();
  const billingType = VALID_BILLING_TYPES.has(rawBilling) ? rawBilling : 'UNDEFINED';
  const apiKey = process.env.ASAAS_API_KEY || '';

  // Soft-launch: sem ASAAS_API_KEY configurada, libera acesso completo no período Beta Fundador
  if (!apiKey) {
    return res.status(200).json({
      ok: true,
      mode: 'soft-launch',
      plan: planId,
      value: plan.value,
      cycle: plan.cycle,
      message: 'Checkout Asaas pronto para ativação. Durante o Beta Fundador você já possui acesso completo liberado.'
    });
  }

  const user = guard.user;
  if (!user?.uid) {
    return res.status(401).json({ ok: false, error: 'Faça login na sua conta para assinar o plano Pro.' });
  }

  try {
    // 1. Busca ou cria cliente no Asaas vinculado ao UID do Firebase
    let customerId = null;
    if (user.uid) {
      const refRes = await asaasFetch(`/customers?externalReference=${encodeURIComponent(user.uid)}`, apiKey);
      if (refRes.ok && refRes.data?.data?.[0]?.id) {
        customerId = refRes.data.data[0].id;
      }
    }
    if (!customerId && user.email && user.emailVerified === true) {
      const searchRes = await asaasFetch(`/customers?email=${encodeURIComponent(user.email)}`, apiKey);
      if (searchRes.ok && searchRes.data?.data?.[0]?.id) {
        customerId = searchRes.data.data[0].id;
      }
    }

    if (!customerId) {
      const cpfCnpj = String(body.cpfCnpj || '').replace(/\D/g, '').slice(0, 14);
      const createCust = await asaasFetch('/customers', apiKey, {
        method: 'POST',
        body: JSON.stringify({
          name: String(body.name || user.email?.split('@')[0] || 'Colecionador HQ').slice(0, 100),
          email: user.email || undefined,
          cpfCnpj: cpfCnpj || undefined,
          externalReference: user.uid,
          notificationDisabled: false
        })
      });
      if (!createCust.ok || !createCust.data?.id) {
        return res.status(502).json({
          ok: false,
          error: createCust.data?.errors?.[0]?.description || 'Não foi possível criar seu cadastro de cobrança no Asaas.'
        });
      }
      customerId = createCust.data.id;
    }

    // 2. Cria assinatura recorrente no Asaas
    const subRes = await asaasFetch('/subscriptions', apiKey, {
      method: 'POST',
      body: JSON.stringify({
        customer: customerId,
        billingType,
        value: plan.value,
        nextDueDate: getNextDueDate(),
        cycle: plan.cycle,
        description: plan.description,
        externalReference: `${user.uid}:${planId}`
      })
    });

    if (!subRes.ok || !subRes.data?.id) {
      return res.status(502).json({
        ok: false,
        error: subRes.data?.errors?.[0]?.description || 'Não foi possível iniciar a assinatura no Asaas.'
      });
    }

    // 3. Tenta obter o link da primeira cobrança para redirecionamento imediato
    let paymentUrl = null;
    const payRes = await asaasFetch(`/subscriptions/${encodeURIComponent(subRes.data.id)}/payments`, apiKey);
    const candidateUrl = payRes.ok ? payRes.data?.data?.[0]?.invoiceUrl : null;
    if (candidateUrl && isSafeHttpsUrl(candidateUrl)) {
      paymentUrl = candidateUrl;
    }

    return res.status(200).json({
      ok: true,
      mode: 'asaas',
      plan: planId,
      subscriptionId: subRes.data.id,
      paymentUrl,
      message: paymentUrl
        ? 'Assinatura criada! Redirecionando para o pagamento seguro no Asaas.'
        : 'Assinatura criada no Asaas! Verifique seu e-mail para concluir o pagamento.'
    });
  } catch (err) {
    console.error('[api/billing/checkout] Erro interno:', err?.message || err);
    return res.status(500).json({ ok: false, error: 'Erro interno ao comunicar com o gateway de pagamento.' });
  }
}
