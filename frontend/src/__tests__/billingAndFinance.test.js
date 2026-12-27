import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getUserPlanStatus, FREE_LIMITS } from '../services/billingService.js';
import { computeCollectionStats, formatBRL, parseBRLInput } from '../utils/financeStats.js';
import webhookHandler from '../../../api/billing/webhook.js';
import checkoutHandler from '../../../api/billing/checkout.js';
import { checkRateLimit } from '../../../api/_lib/security.js';

function makeRes() {
  return {
    statusCode: 200,
    headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(d) { this.body = d; return this; },
    end(d) { this.raw = d; return this; }
  };
}

describe('billingService, financeStats & webhook Asaas v2.1.0', () => {
  const prevToken = process.env.ASAAS_WEBHOOK_TOKEN;

  beforeEach(() => {
    process.env.ASAAS_WEBHOOK_TOKEN = 'segredo-teste-asaas-123';
  });

  afterEach(() => {
    if (prevToken === undefined) delete process.env.ASAAS_WEBHOOK_TOKEN;
    else process.env.ASAAS_WEBHOOK_TOKEN = prevToken;
  });

  it('reconhece fundador com Pro vitalício e modo soft-launch sem bloqueio', () => {
    const founder = getUserPlanStatus(
      { email: 'fundador@exemplo.com' },
      [],
      { VITE_BILLING_ENFORCE_LIMITS: 'true', VITE_FOUNDER_EMAILS: 'fundador@exemplo.com' }
    );
    expect(founder.isFounder).toBe(true);
    expect(founder.isPro).toBe(true);
    expect(founder.limitReached).toBe(false);

    const betaComics = Array.from({ length: FREE_LIMITS.maxSeries + 5 }, (_, i) => ({ id: `c${i}`, ownedNumbers: [1] }));
    const soft = getUserPlanStatus({ email: 'user@teste.com' }, betaComics, { VITE_BILLING_ENFORCE_LIMITS: 'false' });
    expect(soft.isPro).toBe(true);
    expect(soft.limitReached).toBe(false);

    const enforced = getUserPlanStatus({ email: 'user@teste.com' }, betaComics, { VITE_BILLING_ENFORCE_LIMITS: 'true' });
    expect(enforced.limitReached).toBe(true);
  });

  it('calcula estatísticas, percentual de leitura, wishlist e valor estimado em BRL', () => {
    const stats = computeCollectionStats([
      {
        id: 'w1',
        name: 'Wolverine',
        publisher: 'Marvel',
        type: 'Mensal',
        coverPrice: 15,
        issuePrices: { 1: 20 },
        ownedNumbers: [1, 2],
        issueStates: { 1: 'read', 2: 'owned', 3: 'wishlist' }
      }
    ]);
    expect(stats.totalSeries).toBe(1);
    expect(stats.totalAcquired).toBe(2);
    expect(stats.totalRead).toBe(1);
    expect(stats.readPct).toBe(50);
    expect(stats.totalWishlist).toBe(1);
    expect(stats.totalEstimatedValue).toBe(35); // #1=20 (específico) + #2=15 (coverPrice)
    expect(stats.wishlistItems[0].issueNum).toBe(3);
    expect(parseBRLInput('14,90')).toBe(14.9);
    expect(parseBRLInput('R$ 1.250,50')).toBe(1250.5);
    expect(formatBRL(35)).toContain('35,00');
  });

  it('valida token do webhook Asaas em tempo constante', async () => {
    const rBad = makeRes();
    await webhookHandler({ method: 'POST', headers: { 'asaas-access-token': 'errado' }, body: { event: 'PAYMENT_CONFIRMED' } }, rBad);
    expect(rBad.statusCode).toBe(401);

    const rOk = makeRes();
    await webhookHandler({
      method: 'POST',
      headers: { 'asaas-access-token': 'segredo-teste-asaas-123' },
      body: { event: 'PAYMENT_CONFIRMED', payment: { externalReference: 'uid123:pro_yearly' } }
    }, rOk);
    expect(rOk.statusCode).toBe(200);
    expect(rOk.body.received).toBe(true);
    expect(rOk.body.status).toBe('active');
  });

  it('isola rate limit de /api/billing/checkout da busca de capas em segundo plano', async () => {
    const prevKey = process.env.ASAAS_API_KEY;
    delete process.env.ASAAS_API_KEY;
    const prevAuth = process.env.REQUIRE_API_AUTH;
    delete process.env.REQUIRE_API_AUTH;
    try {
      // Simula busca de capas saturando o escopo default para o mesmo IP
      for (let i = 0; i < 30; i += 1) {
        checkRateLimit('default:ip:10.0.0.99', { maxRequests: 25, windowMs: 60_000 });
      }
      const res = makeRes();
      await checkoutHandler({
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.99' },
        body: { plan: 'pro_yearly', billingType: 'PIX' }
      }, res);
      expect(res.statusCode).toBe(200);
      expect(res.body.ok).toBe(true);
      expect(res.body.mode).toBe('soft-launch');
    } finally {
      if (prevKey !== undefined) process.env.ASAAS_API_KEY = prevKey;
      if (prevAuth !== undefined) process.env.REQUIRE_API_AUTH = prevAuth;
    }
  });
});
