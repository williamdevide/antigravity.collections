import React, { useEffect, useState } from 'react';
import { X, Check, Crown, Loader2, ShieldCheck, AlertCircle, ExternalLink } from 'lucide-react';
import { PLANS, getUserPlanStatus, requestAsaasCheckout } from '../services/billingService';

export default function PlansModal({ isOpen, onClose, currentUser, comics = [], entitlement = null }) {
  const [loadingPlan, setLoadingPlan] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [billingType, setBillingType] = useState('PIX');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const status = getUserPlanStatus(currentUser, comics, null, entitlement);

  const handleSelectPlan = async (planId) => {
    if (planId === 'free') {
      onClose?.();
      return;
    }
    setLoadingPlan(planId);
    setFeedback(null);
    try {
      const res = await requestAsaasCheckout(planId, billingType, {
        name: currentUser?.displayName || undefined
      });
      if (res.mode === 'asaas' && res.paymentUrl) {
        setFeedback({
          type: 'success',
          message: res.message,
          url: res.paymentUrl
        });
      } else {
        setFeedback({
          type: 'info',
          message: res.message || 'Durante o período Beta Fundador você já tem acesso completo liberado.'
        });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Não foi possível iniciar o pagamento agora.'
      });
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="surface-card border border-[var(--border-subtle)] w-full max-w-4xl rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Crown className="w-5 h-5 text-[var(--accent)]" />
              <h2 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                Planos HQ Collections
              </h2>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30">
                Seu plano: {status.planLabel}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Transparente, em reais, via Pix, cartão ou boleto. Cancele em 1 clique quando quiser.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar planos"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Aviso discreto para assinatura em atraso ou cancelada */}
        {(status.subscriptionStatus === 'past_due' || status.subscriptionStatus === 'canceled') && (
          <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs flex items-start gap-2 text-[var(--text-primary)]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
            <p>
              {status.subscriptionStatus === 'past_due'
                ? 'Há um pagamento pendente na sua assinatura. Regularize abaixo para manter o acesso Pro sem interrupções.'
                : 'Sua assinatura Pro está cancelada. Você pode reativar quando quiser escolhendo um dos planos abaixo.'}
            </p>
          </div>
        )}

        {/* Uso Atual */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-semibold">
              <span className="text-[var(--text-secondary)]">Séries cadastradas</span>
              <span className="font-mono text-[var(--text-primary)]">{status.seriesCount} / 50 (Free)</span>
            </div>
            <div className="h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden border border-[var(--border-subtle)]">
              <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${status.seriesPct}%` }} />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-semibold">
              <span className="text-[var(--text-secondary)]">Edições adquiridas</span>
              <span className="font-mono text-[var(--text-primary)]">{status.issuesCount} / 250 (Free)</span>
            </div>
            <div className="h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden border border-[var(--border-subtle)]">
              <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${status.issuesPct}%` }} />
            </div>
          </div>
        </div>

        {/* Forma de pagamento preferida */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">Forma de pagamento (Asaas Brasil):</span>
          <div className="inline-flex p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] gap-1">
            {[
              { id: 'PIX', label: 'Pix' },
              { id: 'CREDIT_CARD', label: 'Cartão' },
              { id: 'BOLETO', label: 'Boleto' }
            ].map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBillingType(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition ${
                  billingType === opt.id
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {feedback && (
          <div className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
            feedback.type === 'error'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-500'
              : 'bg-[var(--accent)]/10 border-[var(--accent)]/30 text-[var(--text-primary)]'
          }`}>
            {feedback.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> : <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent)]" />}
            <div className="space-y-1.5">
              <p>{feedback.message}</p>
              {(() => {
                try {
                  const u = new URL(String(feedback.url || ''));
                  const isAsaas = u.protocol === 'https:' && (u.hostname === 'asaas.com' || u.hostname.endsWith('.asaas.com'));
                  if (!isAsaas) return null;
                  return (
                    <a
                      href={u.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[var(--accent)] hover:underline"
                    >
                      <span>Abrir pagamento seguro no Asaas</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  );
                } catch {
                  return null;
                }
              })()}
            </div>
          </div>
        )}

        {/* Grade de Planos */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl p-5 border flex flex-col justify-between gap-4 ${
                plan.highlight
                  ? 'border-[var(--accent)] bg-[var(--accent)]/5'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[var(--text-primary)]">{plan.name}</h3>
                  {plan.badge && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent)] text-white">
                      {plan.badge}
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-extrabold font-mono text-[var(--text-primary)]">{plan.priceLabel}</span>
                    <span className="text-xs text-[var(--text-secondary)]">{plan.periodLabel}</span>
                  </div>
                  {plan.monthlyEquivalent && (
                    <p className="text-[11px] font-semibold text-[var(--accent)] mt-0.5">{plan.monthlyEquivalent}</p>
                  )}
                  <p className="text-[11px] text-[var(--text-secondary)] mt-1">{plan.description}</p>
                </div>

                <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[var(--status-success)] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={loadingPlan === plan.id}
                onClick={() => handleSelectPlan(plan.id)}
                className={`w-full min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                  plan.highlight
                    ? 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white'
                    : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                }`}
              >
                {loadingPlan === plan.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span>{plan.id === 'free' ? 'Continuar no Grátis' : `Escolher ${plan.name}`}</span>
                )}
              </button>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-[var(--text-muted)] flex items-center justify-center gap-1.5 text-center">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--status-success)] shrink-0" />
          <span>Sem fidelidade oculta, sem cobrança surpresa. Pagamento processado com segurança via Asaas Brasil.</span>
        </p>
      </div>
    </div>
  );
}
