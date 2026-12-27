/**
 * Serviço de Planos e Assinaturas (Freemium + Pro BRL via Asaas).
 * Modo Soft-Launch: enquanto VITE_BILLING_ENFORCE_LIMITS !== 'true', nenhum usuário atual é bloqueado.
 */

import { getAuthHeaders } from '../firebase.js';

export const FREE_LIMITS = {
  maxSeries: 50,
  maxIssues: 250
};

export const PLANS = [
  {
    id: 'free',
    name: 'Grátis',
    priceLabel: 'R$ 0',
    periodLabel: 'para sempre',
    monthlyEquivalent: null,
    highlight: false,
    description: 'Ideal para começar a organizar suas séries e wishlist.',
    features: [
      `Até ${FREE_LIMITS.maxSeries} séries ou ${FREE_LIMITS.maxIssues} edições`,
      '3 modos de visualização + Toggle Editar independente',
      'Busca automática de capas (Panini GraphQL & Web)',
      'Scanner ISBN-10/13, ISSN-977 e entrada por voz PT-BR',
      'Backup JSON/CSV e 4 temas Milkfed com contraste AAA'
    ]
  },
  {
    id: 'pro_monthly',
    name: 'Pro Mensal',
    priceLabel: 'R$ 12,90',
    periodLabel: '/mês',
    monthlyEquivalent: 'Menos que 1 gibi mensal',
    highlight: false,
    description: 'Para coleções em crescimento com flexibilidade total.',
    features: [
      'Séries e edições ilimitadas',
      'Controle financeiro e valor estimado do acervo',
      'Enriquecimento prioritário em lote',
      'Suporte prioritário por e-mail',
      'Cancele quando quiser em 1 clique'
    ]
  },
  {
    id: 'pro_yearly',
    name: 'Pro Anual',
    priceLabel: 'R$ 119,00',
    periodLabel: '/ano',
    monthlyEquivalent: 'Equivale a R$ 9,92/mês • 23% de desconto',
    highlight: true,
    badge: 'Melhor valor',
    description: 'Cobrança única anual via Pix, cartão ou boleto.',
    features: [
      'Tudo do Pro Mensal sem limites',
      'Economize R$ 35,80 por ano (23% OFF)',
      'Acesso antecipado aos novos recursos da Fase 3',
      'Exportação completa para seguro residencial',
      'Nota fiscal automática via Asaas'
    ]
  }
];

function getFounderEmails(envOverride = null) {
  const env = envOverride || import.meta.env || {};
  const raw = String(env.VITE_FOUNDER_EMAILS || '');
  return new Set(
    raw
      .split(',')
      .map(s => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

function countOwnedIssues(comics = []) {
  return comics.reduce((acc, c) => {
    const fromStates = Object.entries(c.issueStates || {})
      .filter(([, s]) => s === 'owned' || s === 'read')
      .map(([n]) => Number(n));
    const unique = new Set([...(c.ownedNumbers || []).map(Number), ...fromStates]);
    return acc + unique.size;
  }, 0);
}

export function getUserPlanStatus(user, comics = [], envOverride = null, entitlement = null) {
  const env = envOverride || import.meta.env || {};
  const enforceLimits = String(env.VITE_BILLING_ENFORCE_LIMITS || 'false').toLowerCase() === 'true';
  const founders = getFounderEmails(env);
  const email = String(user?.email || '').trim().toLowerCase();
  const isFounder = Boolean(email && founders.has(email));

  const seriesCount = Array.isArray(comics) ? comics.length : 0;
  const issuesCount = countOwnedIssues(Array.isArray(comics) ? comics : []);
  const overFreeLimit = seriesCount > FREE_LIMITS.maxSeries || issuesCount > FREE_LIMITS.maxIssues;
  const hasActiveEntitlement = entitlement?.status === 'active';
  const subscriptionStatus = entitlement?.status || (isFounder ? 'founder' : (!enforceLimits ? 'beta' : 'free'));

  const planId = hasActiveEntitlement
    ? (entitlement.plan || 'pro_monthly')
    : (isFounder ? 'founder_pro' : (!enforceLimits ? 'beta_founder' : 'free'));
  const planLabel = hasActiveEntitlement
    ? (entitlement.plan === 'pro_yearly' ? 'Pro Anual' : 'Pro Mensal')
    : (isFounder ? 'Pro Fundador' : (!enforceLimits ? 'Beta Fundador (Liberado)' : 'Grátis'));
  const isPro = hasActiveEntitlement || isFounder || !enforceLimits;
  const limitReached = hasActiveEntitlement ? false : (enforceLimits && !isFounder && overFreeLimit);

  return {
    planId,
    planLabel,
    isFounder,
    isPro,
    enforceLimits,
    subscriptionStatus,
    seriesCount,
    issuesCount,
    seriesPct: Math.min(100, Math.round((seriesCount / FREE_LIMITS.maxSeries) * 100)),
    issuesPct: Math.min(100, Math.round((issuesCount / FREE_LIMITS.maxIssues) * 100)),
    limitReached
  };
}

export async function requestAsaasCheckout(planId, billingType = 'UNDEFINED', extra = {}) {
  const authHeaders = await getAuthHeaders().catch(() => ({}));
  const res = await fetch('/api/billing/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({
      plan: planId,
      billingType,
      name: extra.name || undefined,
      cpfCnpj: extra.cpfCnpj || undefined
    })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Não foi possível iniciar o checkout agora.');
  }
  return data;
}
