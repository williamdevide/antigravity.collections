import React, { useState } from 'react';
import { Check, Barcode, ArrowRight, BookOpen } from 'lucide-react';

const POPULAR_BR_SERIES = [
  { name: 'Wolverine', publisher: 'Marvel', type: 'Mensal', brazilPublisher: 'Panini', mainHero: 'X-Men' },
  { name: 'Batman', publisher: 'DC', type: 'Mensal', brazilPublisher: 'Panini', mainHero: 'Batman' },
  { name: 'Homem-Aranha', publisher: 'Marvel', type: 'Mensal', brazilPublisher: 'Panini', mainHero: 'Homem-Aranha' },
  { name: 'One Piece', publisher: 'Panini Mangás', type: 'Mangá', brazilPublisher: 'Panini Mangás', mainHero: 'One Piece' },
  { name: 'Naruto Gold', publisher: 'Panini Mangás', type: 'Mangá', brazilPublisher: 'Panini Mangás', mainHero: 'Naruto' },
  { name: 'Sandman', publisher: 'Vertigo', type: 'Encadernado', brazilPublisher: 'Panini', mainHero: 'Sandman' },
  { name: 'Berserk', publisher: 'Panini Mangás', type: 'Mangá', brazilPublisher: 'Panini Mangás', mainHero: 'Berserk' },
  { name: 'Turma da Mônica', publisher: 'MSP', type: 'Mensal', brazilPublisher: 'Panini', mainHero: 'Turma da Mônica' }
];

/**
 * Onboarding rápido de 30s exibido apenas quando a coleção do usuário está vazia.
 * Aplica Gradiente de Meta + Efeito IKEA para entregar valor imediato com capas reais.
 */
export default function OnboardingWizard({ onAddSelectedSeries, onOpenScanner, onSkip }) {
  const [selected, setSelected] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const toggleSeries = (name) => {
    setSelected(prev =>
      prev.includes(name) ? prev.filter(item => item !== name) : [...prev, name]
    );
  };

  const handleConfirm = async () => {
    if (selected.length === 0) return;
    setSubmitting(true);
    try {
      const chosen = POPULAR_BR_SERIES.filter(s => selected.includes(s.name));
      await onAddSelectedSeries?.(chosen);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="surface-card border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm">
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[var(--accent)]">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Primeiros passos • 30 segundos</span>
        </span>
        <h2 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
          Monte sua estante em 1 clique
        </h2>
        <p className="text-xs text-[var(--text-secondary)] max-w-xl">
          Selecione as séries brasileiras que você já acompanha. Criaremos os cards e buscaremos as capas oficiais automaticamente em segundo plano.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {POPULAR_BR_SERIES.map((series) => {
          const active = selected.includes(series.name);
          return (
            <button
              key={series.name}
              type="button"
              onClick={() => toggleSeries(series.name)}
              aria-pressed={active}
              className={`min-h-[68px] p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                active
                  ? 'border-[var(--accent)] bg-[var(--accent)]/12'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)] leading-tight">{series.name}</span>
                <span className={`w-4 h-4 rounded-full shrink-0 flex items-center justify-center border ${
                  active ? 'bg-[var(--accent)] border-[var(--accent)] text-white' : 'border-[var(--border-subtle)]'
                }`}>
                  {active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </span>
              </div>
              <span className="text-[10px] text-[var(--text-secondary)] mt-1">
                {series.publisher} • {series.type}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onOpenScanner}
            className="min-h-[42px] px-3.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5"
          >
            <Barcode className="w-4 h-4 text-[var(--accent)]" />
            <span>Escanear ISBN</span>
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[42px] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Pular por enquanto
          </button>
        </div>

        <button
          type="button"
          disabled={selected.length === 0 || submitting}
          onClick={handleConfirm}
          className="min-h-[42px] px-5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 transition"
        >
          <span>
            {submitting
              ? 'Criando...'
              : selected.length === 0
                ? 'Selecione ao menos 1 série'
                : `Adicionar ${selected.length} série${selected.length === 1 ? '' : 's'}`}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
