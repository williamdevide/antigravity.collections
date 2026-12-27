import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  isFirestoreAdminConfigured,
  toFirestoreValue,
  toFirestoreFields,
  upsertUserEntitlement
} from '../../../api/_lib/firestoreAdmin.js';
import webhookHandler from '../../../api/billing/webhook.js';
import { getUserPlanStatus, FREE_LIMITS } from '../services/billingService.js';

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

describe('firestoreAdmin, entitlements e webhook Asaas v2.2.0', () => {
  const envKeys = [
    'ASAAS_WEBHOOK_TOKEN',
    'FIREBASE_SERVICE_ACCOUNT_JSON',
    'FIREBASE_ADMIN_CLIENT_EMAIL',
    'FIREBASE_ADMIN_PRIVATE_KEY'
  ];
  const savedEnv = {};

  beforeEach(() => {
    for (const key of envKeys) {
      savedEnv[key] = process.env[key];
    }
    process.env.ASAAS_WEBHOOK_TOKEN = 'segredo-teste-asaas-v22';
    delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    delete process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
    delete process.env.FIREBASE_ADMIN_PRIVATE_KEY;
  });

  afterEach(() => {
    for (const key of envKeys) {
      if (savedEnv[key] === undefined) delete process.env[key];
      else process.env[key] = savedEnv[key];
    }
    vi.restoreAllMocks();
  });

  it('converte tipos JS para campos tipados da REST API do Firestore', () => {
    const sampleDate = new Date('2026-12-27T12:00:00.000Z');
    expect(toFirestoreValue('pro_yearly')).toEqual({ stringValue: 'pro_yearly' });
    expect(toFirestoreValue(true)).toEqual({ booleanValue: true });
    expect(toFirestoreValue(42)).toEqual({ integerValue: '42' });
    expect(toFirestoreValue(12.9)).toEqual({ doubleValue: 12.9 });
    expect(toFirestoreValue(null)).toEqual({ nullValue: null });
    expect(toFirestoreValue(Number.NaN)).toEqual({ nullValue: null });
    expect(toFirestoreValue(sampleDate)).toEqual({ timestampValue: '2026-12-27T12:00:00.000Z' });
    expect(toFirestoreValue(['a', 1])).toEqual({
      arrayValue: {
        values: [{ stringValue: 'a' }, { integerValue: '1' }]
      }
    });

    const fields = toFirestoreFields({
      plan: 'pro_monthly',
      active: true,
      ignored: undefined,
      meta: { count: 3 }
    });
    expect(fields).toEqual({
      plan: { stringValue: 'pro_monthly' },
      active: { booleanValue: true },
      meta: { mapValue: { fields: { count: { integerValue: '3' } } } }
    });
    expect('ignored' in fields).toBe(false);
  });

  it('retorna persisted: false sem erro quando credencial Admin não está configurada', async () => {
    expect(isFirestoreAdminConfigured()).toBe(false);
    const result = await upsertUserEntitlement('user_valid_123', {
      plan: 'pro_yearly',
      status: 'active',
      provider: 'asaas',
      subscriptionId: 'sub_123',
      lastEvent: 'PAYMENT_CONFIRMED'
    });
    expect(result).toEqual({
      persisted: false,
      reason: 'service-account-not-configured'
    });
  });

  it('aplica entitlement active, past_due e canceled corretamente em getUserPlanStatus', () => {
    const overComics = Array.from({ length: FREE_LIMITS.maxSeries + 2 }, (_, i) => ({
      id: `s-${i}`,
      ownedNumbers: [1]
    }));
    const env = { VITE_BILLING_ENFORCE_LIMITS: 'true' };

    const activeMonthly = getUserPlanStatus(
      { email: 'leitor@teste.com' },
      overComics,
      env,
      { status: 'active', plan: 'pro_monthly' }
    );
    expect(activeMonthly.isPro).toBe(true);
    expect(activeMonthly.planId).toBe('pro_monthly');
    expect(activeMonthly.planLabel).toBe('Pro Mensal');
    expect(activeMonthly.subscriptionStatus).toBe('active');
    expect(activeMonthly.limitReached).toBe(false);

    const activeYearly = getUserPlanStatus(
      { email: 'leitor@teste.com' },
      overComics,
      env,
      { status: 'active', plan: 'pro_yearly' }
    );
    expect(activeYearly.isPro).toBe(true);
    expect(activeYearly.planId).toBe('pro_yearly');
    expect(activeYearly.planLabel).toBe('Pro Anual');
    expect(activeYearly.subscriptionStatus).toBe('active');
    expect(activeYearly.limitReached).toBe(false);

    const pastDue = getUserPlanStatus(
      { email: 'leitor@teste.com' },
      overComics,
      env,
      { status: 'past_due', plan: 'pro_monthly' }
    );
    expect(pastDue.isPro).toBe(false);
    expect(pastDue.subscriptionStatus).toBe('past_due');
    expect(pastDue.limitReached).toBe(true);

    const canceled = getUserPlanStatus(
      { email: 'leitor@teste.com' },
      overComics,
      env,
      { status: 'canceled', plan: 'pro_yearly' }
    );
    expect(canceled.isPro).toBe(false);
    expect(canceled.subscriptionStatus).toBe('canceled');
    expect(canceled.limitReached).toBe(true);

    const betaNoEntitlement = getUserPlanStatus(
      { email: 'beta@teste.com' },
      [],
      { VITE_BILLING_ENFORCE_LIMITS: 'false' }
    );
    expect(betaNoEntitlement.subscriptionStatus).toBe('beta');
    expect(betaNoEntitlement.isPro).toBe(true);

    const founderNoEntitlement = getUserPlanStatus(
      { email: 'fundador@teste.com' },
      [],
      { VITE_BILLING_ENFORCE_LIMITS: 'true', VITE_FOUNDER_EMAILS: 'fundador@teste.com' }
    );
    expect(founderNoEntitlement.subscriptionStatus).toBe('founder');
    expect(founderNoEntitlement.isPro).toBe(true);
  });

  it('webhook retorna 200 com persisted: false sem credencial e sem erro', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const res = makeRes();

    await webhookHandler({
      method: 'POST',
      headers: { 'asaas-access-token': 'segredo-teste-asaas-v22' },
      body: {
        event: 'PAYMENT_CONFIRMED',
        payment: {
          externalReference: 'validUid_123:pro_yearly',
          subscription: 'sub_abc',
          customerEmail: 'nao-logar@exemplo.com'
        }
      }
    }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      received: true,
      event: 'PAYMENT_CONFIRMED',
      status: 'active',
      persisted: false
    });
    expect(logSpy).toHaveBeenCalledTimes(1);
    const logged = logSpy.mock.calls[0][0];
    expect(logged).toContain('"persisted":false');
    expect(logged).not.toContain('nao-logar@exemplo.com');
    expect(logged).not.toContain('segredo-teste-asaas-v22');
  });

  it('webhook rejeita silenciosamente uid inválido sem persistir', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const res = makeRes();

    await webhookHandler({
      method: 'POST',
      headers: { 'asaas-access-token': 'segredo-teste-asaas-v22' },
      body: {
        event: 'PAYMENT_CONFIRMED',
        payment: { externalReference: '../bad/uid!:pro_monthly' }
      }
    }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      received: true,
      event: 'PAYMENT_CONFIRMED',
      status: 'active',
      persisted: false
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(logSpy).toHaveBeenCalledTimes(1);
    const parsedLog = JSON.parse(logSpy.mock.calls[0][0]);
    expect(parsedLog.invalidUid).toBe(true);
    expect(parsedLog.persisted).toBe(false);
  });
});
