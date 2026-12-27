import React, { useMemo, useState } from 'react';
import { Calculator, ShieldCheck, CheckCircle2, Info } from 'lucide-react';

const PRO_ANNUAL_COST = 119.0;

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

function formatBRL(value) {
  return brlFormatter.format(Number.isFinite(value) ? value : 0);
}

function sanitizeNumber(value, fallback, min, max) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return Math.max(min, Math.min(max, fallback));
  return Math.max(min, Math.min(max, num));
}

/**
 * Calcula gastos anuais e economia líquida transparente em relação ao Pro Anual (R$ 119,00/ano).
 * Função pura exportada para testes unitários.
 */
export function calculateCollectorSavings({
  monthlyIssues = 6,
  avgPriceBRL = 24.9,
  duplicatePerYear = 3
} = {}) {
  const safeMonthlyIssues = sanitizeNumber(monthlyIssues, 6, 1, 40);
  const safeAvgPriceBRL = sanitizeNumber(avgPriceBRL, 24.9, 5, 150);
  const safeDuplicatePerYear = sanitizeNumber(duplicatePerYear, 3, 0, 20);

  const monthlySpend = safeMonthlyIssues * safeAvgPriceBRL;
  const annualSpend = monthlySpend * 12;
  const annualWaste = safeDuplicatePerYear * safeAvgPriceBRL;
  const proAnnualCost = PRO_ANNUAL_COST;
  const proDailyCost = PRO_ANNUAL_COST / 365;
  const netAnnualSavings = annualWaste - PRO_ANNUAL_COST;
  const paysForItself = annualWaste >= PRO_ANNUAL_COST;
  const breakEvenDuplicates = Math.ceil(PRO_ANNUAL_COST / Math.max(1, safeAvgPriceBRL));

  return {
    monthlyIssues: safeMonthlyIssues,
    avgPriceBRL: safeAvgPriceBRL,
    duplicatePerYear: safeDuplicatePerYear,
    monthlySpend,
    annualSpend,
    annualWaste,
    proAnnualCost,
    proDailyCost,
    netAnnualSavings,
    paysForItself,
    breakEvenDuplicates
  };
}

export default function SavingsCalculator() {
  const [monthlyIssues, setMonthlyIssues] = useState(6);
  const [duplicatePerYear, setDuplicatePerYear] = useState(3);
  const [priceInput, setPriceInput] = useState('24.90');

  const numericPrice = useMemo(() => {
    const normalized = String(priceInput).replace(',', '.').trim();
    const parsed = Number(normalized);
    if (!Number.isFinite(parsed)) return 24.9;
    return parsed;
  }, [priceInput]);

  const metrics = useMemo(
    () =>
      calculateCollectorSavings({
        monthlyIssues,
        avgPriceBRL: numericPrice,
        duplicatePerYear
      }),
    [monthlyIssues, numericPrice, duplicatePerYear]
  );

  const handlePriceBlur = () => {
    setPriceInput(metrics.avgPriceBRL.toFixed(2));
  };

  return (
    <div className="surface-card border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-accent-soft border border-accent-soft flex items-center justify-center text-[var(--accent)]">
            <Calculator className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
              Simulador de desperdício evitável
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Sem promessa exagerada — faça a conta com os seus próprios números.
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-2.5 py-1 rounded-full">
          <ShieldCheck className="w-3.5 h-3.5 text-[var(--status-success)]" aria-hidden="true" />
          Cálculo transparente
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controles */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="calc-monthly-issues"
                className="text-xs sm:text-sm font-bold text-[var(--text-primary)]"
              >
                Quantos gibis/mangás você compra por mês?
              </label>
              <span className="font-mono text-sm font-extrabold text-[var(--accent)] shrink-0">
                {monthlyIssues} {monthlyIssues === 1 ? 'edição' : 'edições'}
              </span>
            </div>
            <input
              id="calc-monthly-issues"
              type="range"
              min={1}
              max={30}
              step={1}
              value={monthlyIssues}
              onChange={(e) => setMonthlyIssues(Number(e.target.value))}
              aria-valuetext={`${monthlyIssues} edições por mês`}
              className="w-full h-2.5 rounded-lg bg-[var(--bg-elevated)] accent-[var(--accent)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            />
            <div className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
              <span>1/mês</span>
              <span>15/mês</span>
              <span>30/mês</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <label
                htmlFor="calc-duplicates-year"
                className="text-xs sm:text-sm font-bold text-[var(--text-primary)]"
              >
                Quantas edições repetidas ou perdidas por ano?
              </label>
              <span className="font-mono text-sm font-extrabold text-[var(--accent)] shrink-0">
                {duplicatePerYear} {duplicatePerYear === 1 ? 'edição' : 'edições'}
              </span>
            </div>
            <input
              id="calc-duplicates-year"
              type="range"
              min={0}
              max={12}
              step={1}
              value={duplicatePerYear}
              onChange={(e) => setDuplicatePerYear(Number(e.target.value))}
              aria-valuetext={`${duplicatePerYear} edições repetidas ou perdidas por ano`}
              className="w-full h-2.5 rounded-lg bg-[var(--bg-elevated)] accent-[var(--accent)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            />
            <div className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
              <span>0/ano</span>
              <span>6/ano</span>
              <span>12/ano</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <label htmlFor="calc-avg-price" className="text-xs font-bold text-[var(--text-primary)]">
              Preço médio por edição (R$ 5,00 a R$ 150,00)
            </label>
            <div className="flex items-center gap-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2.5 min-h-[40px] focus-within:border-[var(--accent)]">
              <span className="font-mono text-xs font-bold text-[var(--text-muted)]">R$</span>
              <input
                id="calc-avg-price"
                type="number"
                inputMode="decimal"
                min={5}
                max={150}
                step={0.1}
                value={priceInput}
                onChange={(e) => setPriceInput(e.target.value)}
                onBlur={handlePriceBlur}
                className="w-20 bg-transparent font-mono text-sm font-bold text-[var(--text-primary)] text-right focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Resultados em JetBrains Mono */}
        <div className="lg:col-span-5 space-y-3" aria-live="polite">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-baseline justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Investimento anual no acervo
                </div>
                <div className="font-mono text-[10px] text-[var(--text-muted)]">
                  {formatBRL(metrics.monthlySpend)}/mês estimado
                </div>
              </div>
              <div className="font-mono text-lg font-extrabold text-[var(--text-primary)] shrink-0">
                {formatBRL(metrics.annualSpend)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-baseline justify-between gap-3">
              <div>
                <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Desperdício anual evitável
                </div>
                <div className="font-mono text-[10px] text-[var(--text-muted)]">
                  {metrics.duplicatePerYear} × {formatBRL(metrics.avgPriceBRL)}
                </div>
              </div>
              <div className="font-mono text-lg font-extrabold text-[var(--accent)] shrink-0">
                {formatBRL(metrics.annualWaste)}
              </div>
            </div>
          </div>

          <div
            className={`p-4 rounded-xl border space-y-2 ${
              metrics.paysForItself
                ? 'border-success-soft bg-success-soft'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Pro Anual
              </span>
              <div className="text-right">
                <div className="font-mono text-base font-extrabold text-[var(--text-primary)] leading-tight">
                  {formatBRL(metrics.proAnnualCost)}/ano
                </div>
                <div className="font-mono text-[10px] text-[var(--text-secondary)]">
                  equivale a {formatBRL(metrics.proDailyCost)}/dia
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] flex items-start gap-2 text-xs leading-relaxed">
              {metrics.paysForItself ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-[var(--text-primary)]">
                    Evitando essas compras repetidas, o Pro Anual se paga e gera economia líquida estimada de{' '}
                    <span className="font-mono font-extrabold text-[var(--status-success)]">
                      {formatBRL(metrics.netAnnualSavings)}/ano
                    </span>
                    .
                  </p>
                </>
              ) : (
                <>
                  <Info className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="text-[var(--text-secondary)]">
                    No seu cenário atual, o plano <strong className="text-[var(--text-primary)]">Grátis</strong> (até 50 séries ou 250 edições) pode ser suficiente. O Pro Anual se paga evitando{' '}
                    <span className="font-mono font-bold text-[var(--text-primary)]">
                      {metrics.breakEvenDuplicates}
                    </span>{' '}
                    {metrics.breakEvenDuplicates === 1 ? 'edição repetida' : 'edições repetidas'} por ano.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
