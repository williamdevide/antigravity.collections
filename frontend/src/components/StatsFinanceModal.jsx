import React, { useEffect, useMemo, useState } from 'react';
import { X, BarChart3, Wallet, Bookmark, Check, BookOpen, Layers } from 'lucide-react';
import { computeCollectionStats, formatBRL, parseBRLInput } from '../utils/financeStats';
import BuyMissingCard from './BuyMissingCard';

export default function StatsFinanceModal({
  isOpen,
  onClose,
  comics = [],
  onUpdateCoverPrice
}) {
  const [tab, setTab] = useState('overview'); // 'overview' | 'finance' | 'wishlist'
  const [priceDrafts, setPriceDrafts] = useState({});
  const [savedId, setSavedId] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const stats = useMemo(() => computeCollectionStats(comics), [comics]);

  if (!isOpen) return null;

  const handleSavePrice = async (comic) => {
    const raw = priceDrafts[comic.id] !== undefined ? priceDrafts[comic.id] : (comic.coverPrice ?? '');
    const parsed = parseBRLInput(raw);
    await onUpdateCoverPrice?.(comic.id, parsed);
    setSavedId(comic.id);
    setTimeout(() => setSavedId(null), 1500);
  };

  const maxPubCount = Math.max(1, ...stats.byPublisher.map(p => p.count));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="surface-card border border-[var(--border-subtle)] w-full max-w-3xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent)]/15 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
                Estatísticas &amp; Finanças
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Resumo do acervo, valor estimado em reais e lista de desejos
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar estatísticas"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Abas */}
        <div className="flex border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 gap-2 overflow-x-auto">
          {[
            { id: 'overview', label: 'Visão Geral', icon: BarChart3 },
            { id: 'finance', label: 'Valores (R$)', icon: Wallet },
            { id: 'wishlist', label: `Wishlist (${stats.totalWishlist})`, icon: Bookmark }
          ].map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`min-h-[42px] px-3.5 text-xs font-bold border-b-2 flex items-center gap-1.5 whitespace-nowrap transition ${
                  tab === item.id
                    ? 'border-[var(--accent)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <span className="text-[10px] font-semibold text-[var(--text-secondary)] flex items-center gap-1">
                <Layers className="w-3 h-3 text-[var(--accent)]" /> Séries
              </span>
              <p className="text-xl font-extrabold font-mono text-[var(--text-primary)] mt-1">{stats.totalSeries}</p>
              <span className="text-[10px] text-[var(--text-muted)]">{stats.completedSeries} concluídas</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <span className="text-[10px] font-semibold text-[var(--text-secondary)] flex items-center gap-1">
                <BookOpen className="w-3 h-3 text-[var(--accent)]" /> Edições
              </span>
              <p className="text-xl font-extrabold font-mono text-[var(--text-primary)] mt-1">{stats.totalAcquired}</p>
              <span className="text-[10px] text-[var(--status-success)]">{stats.readPct}% lidas</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <span className="text-[10px] font-semibold text-[var(--text-secondary)] flex items-center gap-1">
                <Bookmark className="w-3 h-3 text-pink-500" /> Desejos
              </span>
              <p className="text-xl font-extrabold font-mono text-[var(--text-primary)] mt-1">{stats.totalWishlist}</p>
              <span className="text-[10px] text-[var(--text-muted)]">na wishlist</span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <span className="text-[10px] font-semibold text-[var(--text-secondary)] flex items-center gap-1">
                <Wallet className="w-3 h-3 text-[var(--status-success)]" /> Estimado
              </span>
              <p className="text-lg font-extrabold font-mono text-[var(--text-primary)] mt-1 truncate">
                {formatBRL(stats.totalEstimatedValue)}
              </p>
              <span className="text-[10px] text-[var(--text-muted)]">{stats.pricedIssuesCount} ed. precificadas</span>
            </div>
          </div>

          {tab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
                <h3 className="text-xs font-bold text-[var(--text-primary)]">Edições por Editora</h3>
                {stats.byPublisher.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">Nenhuma edição adquirida ainda.</p>
                ) : (
                  <div className="space-y-2">
                    {stats.byPublisher.map((p) => (
                      <div key={p.name} className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="font-semibold text-[var(--text-primary)] truncate">{p.name}</span>
                          <span className="font-mono text-[var(--text-secondary)]">{p.count} ed.</span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--accent)]"
                            style={{ width: `${Math.max(4, Math.round((p.count / maxPubCount) * 100))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
                <h3 className="text-xs font-bold text-[var(--text-primary)]">Séries por Formato</h3>
                {stats.byType.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">Cadastre séries para ver a distribuição.</p>
                ) : (
                  <div className="space-y-2">
                    {stats.byType.map((t) => (
                      <div key={t.name} className="flex items-center justify-between text-xs py-1 border-b border-[var(--border-subtle)] last:border-b-0">
                        <span className="font-semibold text-[var(--text-primary)]">{t.name}</span>
                        <span className="font-mono font-bold text-[var(--accent)]">{t.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'finance' && (
            <div className="space-y-3">
              <p className="text-xs text-[var(--text-secondary)]">
                Defina o <strong>preço de capa médio (R$)</strong> de cada série para estimar automaticamente o valor total do seu acervo (útil para controle de gastos e seguro).
              </p>
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {comics.map((c) => {
                  const val = priceDrafts[c.id] !== undefined
                    ? priceDrafts[c.id]
                    : (typeof c.coverPrice === 'number' ? String(c.coverPrice).replace('.', ',') : '');
                  return (
                    <div key={c.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[var(--text-primary)] truncate">{c.name}</p>
                        <p className="text-[10px] text-[var(--text-secondary)]">{c.publisher} • {c.type}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs text-[var(--text-muted)] font-mono">R$</span>
                        <input
                          type="text"
                          inputMode="decimal"
                          placeholder="0,00"
                          value={val}
                          onChange={(e) => setPriceDrafts(prev => ({ ...prev, [c.id]: e.target.value }))}
                          className="w-20 min-h-[36px] px-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)] text-right focus:outline-none focus:border-[var(--accent)]"
                        />
                        <button
                          type="button"
                          onClick={() => handleSavePrice(c)}
                          className="min-h-[36px] px-2.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold flex items-center gap-1"
                        >
                          {savedId === c.id ? <Check className="w-3.5 h-3.5" /> : 'Salvar'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="space-y-3">
              {stats.wishlistItems.length === 0 ? (
                <div className="p-6 text-center rounded-xl bg-[var(--bg-elevated)] border border-dashed border-[var(--border-subtle)] space-y-1">
                  <Bookmark className="w-7 h-7 text-[var(--text-muted)] mx-auto" />
                  <p className="text-xs font-semibold text-[var(--text-primary)]">Nenhuma edição na lista de desejos ainda</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">Ative o modo Editar e toque 3 vezes em uma edição para marcá-la como Desejo.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {stats.wishlistItems.map((item) => (
                    <div key={`${item.comicId}_${item.issueNum}`} className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          {item.title} <span className="font-mono text-[var(--accent)]">#{String(item.issueNum).padStart(2, '0')}</span>
                        </span>
                        <span className="text-[10px] text-[var(--text-secondary)]">
                          {item.publisher}{item.estimatedPrice ? ` • ${formatBRL(item.estimatedPrice)}` : ''}
                        </span>
                      </div>
                      <BuyMissingCard
                        compact
                        title={item.title}
                        issueNum={item.issueNum}
                        brazilPublisher={item.brazilPublisher}
                        isbn={item.isbn}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
