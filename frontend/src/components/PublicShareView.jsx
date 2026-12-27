import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  BookOpen,
  Bookmark,
  Layers,
  Loader2,
  Link2Off,
  ArrowLeft,
  Sparkles,
  Filter
} from 'lucide-react';
import AppLogo from './AppLogo';
import BuyMissingCard from './BuyMissingCard';
import { isSafePublicCoverUrl, loadPublicShare } from '../services/shareService';

function PublicSeriesCard({ item, mode }) {
  const [imgFailed, setImgFailed] = useState(false);
  const [selectedWishNum, setSelectedWishNum] = useState(() =>
    Array.isArray(item.wishlistNumbers) && item.wishlistNumbers.length > 0
      ? item.wishlistNumbers[0]
      : null
  );

  const hasSafeCover = !imgFailed && isSafePublicCoverUrl(item.coverUrl);
  const wishlist = Array.isArray(item.wishlistNumbers) ? item.wishlistNumbers : [];
  const activeWish = selectedWishNum && wishlist.includes(selectedWishNum)
    ? selectedWishNum
    : (wishlist[0] ?? null);

  return (
    <article className="surface-card border border-[var(--border-subtle)] rounded-2xl overflow-hidden flex flex-col">
      <div className="p-4 flex gap-3.5">
        {/* Capa pública segura ou placeholder */}
        <div className="w-[72px] h-[106px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] shrink-0 overflow-hidden flex items-center justify-center">
          {hasSafeCover ? (
            <img
              src={item.coverUrl}
              alt={`Capa de ${item.name}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <BookOpen className="w-6 h-6 text-[var(--text-muted)]" />
          )}
        </div>

        {/* Metadados */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <h3 className="text-sm font-extrabold text-[var(--text-primary)] leading-snug line-clamp-2">
            {item.name}
          </h3>

          <div className="flex flex-wrap gap-1.5">
            {item.publisher && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                {item.publisher}
              </span>
            )}
            {item.brazilPublisher && item.brazilPublisher !== item.publisher && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                {item.brazilPublisher}
              </span>
            )}
            {item.type && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[var(--accent)]/10 text-[var(--accent)]">
                {item.type}
              </span>
            )}
          </div>

          {item.mainHero && (
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Personagem: <span className="text-[var(--text-secondary)]">{item.mainHero}</span>
            </p>
          )}

          {mode === 'collection' && (
            <div className="flex items-center gap-3 pt-1 text-[11px] font-mono">
              <span className="text-[var(--text-primary)] font-bold">
                {item.ownedCount || 0} <span className="text-[var(--text-muted)] font-sans font-normal">ed.</span>
              </span>
              <span className="text-[var(--status-success)] font-bold">
                {item.readCount || 0} <span className="text-[var(--text-muted)] font-sans font-normal">lidas</span>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Wishlist + BuyMissingCard para presentes */}
      {wishlist.length > 0 && (
        <div className="px-4 pb-4 pt-2 border-t border-[var(--border-subtle)]/70 space-y-2.5 mt-auto">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--text-secondary)]">
            <Bookmark className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Edições na Wishlist ({wishlist.length})</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {wishlist.slice(0, 18).map((num) => {
              const selected = num === activeWish;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setSelectedWishNum(num)}
                  className={`px-2 py-1 rounded-lg font-mono text-[11px] font-bold border transition ${
                    selected
                      ? 'bg-[var(--accent)] text-[#0B1120] border-[var(--accent)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--accent)]'
                  }`}
                >
                  #{String(num).padStart(2, '0')}
                </button>
              );
            })}
            {wishlist.length > 18 && (
              <span className="px-2 py-1 text-[10px] font-mono text-[var(--text-muted)]">
                +{wishlist.length - 18}
              </span>
            )}
          </div>

          <BuyMissingCard
            title={item.name}
            issueNum={activeWish}
            brazilPublisher={item.brazilPublisher || item.publisher || ''}
            compact
          />
        </div>
      )}
    </article>
  );
}

/**
 * Tela pública somente leitura para /?share=<codigo>, sem exigir autenticação.
 */
export default function PublicShareView({ shareId, onExitShare }) {
  const [result, setResult] = useState({ shareId: null, status: 'loading', data: null });
  const [query, setQuery] = useState('');
  const [publisherFilter, setPublisherFilter] = useState('ALL');

  useEffect(() => {
    let active = true;

    loadPublicShare(shareId)
      .then((data) => {
        if (!active) return;
        setResult(
          data
            ? { shareId, status: 'ready', data }
            : { shareId, status: 'not-found', data: null }
        );
      })
      .catch(() => {
        if (!active) return;
        setResult({ shareId, status: 'error', data: null });
      });

    return () => {
      active = false;
    };
  }, [shareId]);

  const status = result.shareId === shareId ? result.status : 'loading';
  const shareData = result.shareId === shareId ? result.data : null;

  const publishers = useMemo(() => {
    if (!shareData?.items) return [];
    const set = new Set();
    shareData.items.forEach((it) => {
      if (it.publisher) set.add(it.publisher);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [shareData]);

  const filteredItems = useMemo(() => {
    if (!shareData?.items) return [];
    const term = query.trim().toLowerCase();
    return shareData.items.filter((item) => {
      if (publisherFilter !== 'ALL' && item.publisher !== publisherFilter) return false;
      if (!term) return true;
      return (
        item.name.toLowerCase().includes(term) ||
        item.publisher.toLowerCase().includes(term) ||
        item.brazilPublisher.toLowerCase().includes(term) ||
        item.mainHero.toLowerCase().includes(term)
      );
    });
  }, [shareData, query, publisherFilter]);

  const formattedDate = useMemo(() => {
    if (!shareData?.updatedAt) return '';
    try {
      return new Date(shareData.updatedAt).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return '';
    }
  }, [shareData]);

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AppLogo size="sm" />
            <div className="min-w-0">
              <div className="text-sm font-black tracking-tight leading-none">HQ Collections</div>
              <div className="text-[10px] text-[var(--text-muted)] truncate mt-0.5">
                Vitrine pública • Somente leitura
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitShare}
            className="min-h-[38px] px-3.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0B1120] text-xs font-extrabold flex items-center gap-1.5 shrink-0 transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Criar minha estante grátis</span>
            <span className="sm:hidden">Criar estante</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {status === 'loading' && (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[var(--accent)]" />
            <p className="text-sm text-[var(--text-secondary)]">Carregando lista pública...</p>
          </div>
        )}

        {(status === 'not-found' || status === 'error') && (
          <div className="max-w-md mx-auto my-12 surface-card border border-[var(--border-subtle)] rounded-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center mx-auto text-[var(--text-muted)]">
              <Link2Off className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-base font-extrabold text-[var(--text-primary)]">
                Link não encontrado ou revogado
              </h1>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {status === 'error'
                  ? 'Não foi possível carregar esta vitrine agora. Verifique sua conexão e tente novamente.'
                  : 'Este endereço pode estar incorreto ou o colecionador optou por desativar o compartilhamento.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onExitShare}
              className="min-h-[42px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0B1120] text-xs font-extrabold inline-flex items-center gap-2 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Voltar para a página inicial</span>
            </button>
          </div>
        )}

        {status === 'ready' && shareData && (
          <>
            {/* Hero da vitrine */}
            <section className="surface-card border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30">
                  {shareData.mode === 'wishlist' ? <Bookmark className="w-3 h-3" /> : <Layers className="w-3 h-3" />}
                  {shareData.mode === 'wishlist' ? 'Lista de Desejos' : 'Estante Pública (sem R$)'}
                </span>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)]">
                  {shareData.displayName}
                </h1>
                <p className="text-xs text-[var(--text-secondary)]">
                  {shareData.mode === 'wishlist'
                    ? 'Escolha uma edição desejada abaixo para encontrar onde comprar e presentear.'
                    : 'Resumo público do acervo, sem informações financeiras ou dados pessoais.'}
                  {formattedDate ? ` • Atualizado em ${formattedDate}` : ''}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center min-w-[84px]">
                  <div className="text-[10px] font-semibold text-[var(--text-secondary)]">Séries</div>
                  <div className="text-lg font-black font-mono text-[var(--text-primary)]">
                    {shareData.stats.totalSeries}
                  </div>
                </div>
                {shareData.mode === 'collection' ? (
                  <>
                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center min-w-[84px]">
                      <div className="text-[10px] font-semibold text-[var(--text-secondary)]">Edições</div>
                      <div className="text-lg font-black font-mono text-[var(--text-primary)]">
                        {shareData.stats.totalOwned}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center min-w-[84px]">
                      <div className="text-[10px] font-semibold text-[var(--text-secondary)]">Lidas</div>
                      <div className="text-lg font-black font-mono text-[var(--accent)]">
                        {shareData.stats.readPct}%
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center min-w-[84px]">
                      <div className="text-[10px] font-semibold text-[var(--text-secondary)]">Desejos</div>
                      <div className="text-lg font-black font-mono text-[var(--accent)]">
                        {shareData.stats.totalWishlist}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center min-w-[84px]">
                      <div className="text-[10px] font-semibold text-[var(--text-secondary)]">Editoras</div>
                      <div className="text-lg font-black font-mono text-[var(--text-primary)]">
                        {publishers.length}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* Filtros */}
            <section className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar série, editora ou personagem..."
                  className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>

              {publishers.length > 1 && (
                <div className="relative sm:w-56">
                  <Filter className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={publisherFilter}
                    onChange={(e) => setPublisherFilter(e.target.value)}
                    aria-label="Filtrar por editora"
                    className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  >
                    <option value="ALL">Todas as editoras</option>
                    {publishers.map((pub) => (
                      <option key={pub} value={pub}>{pub}</option>
                    ))}
                  </select>
                </div>
              )}
            </section>

            {/* Lista de séries */}
            {filteredItems.length === 0 ? (
              <div className="surface-card border border-[var(--border-subtle)] rounded-2xl p-8 text-center text-xs text-[var(--text-secondary)]">
                Nenhuma série encontrada para este filtro.
              </div>
            ) : (
              <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredItems.map((item, idx) => (
                  <PublicSeriesCard
                    key={`${item.name}-${item.publisher}-${idx}`}
                    item={item}
                    mode={shareData.mode}
                  />
                ))}
              </section>
            )}

            {/* Banner convite */}
            <section className="surface-card border border-[var(--border-subtle)] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-0.5">
                <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
                  Também coleciona quadrinhos?
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Organize suas séries, controle edições lidas e compartilhe sua wishlist sem expor seus gastos.
                </p>
              </div>
              <button
                type="button"
                onClick={onExitShare}
                className="min-h-[42px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#0B1120] text-xs font-extrabold shrink-0 transition"
              >
                Criar minha estante grátis
              </button>
            </section>
          </>
        )}
      </main>

      {/* Rodapé institucional */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] py-5 px-4 text-center">
        <p className="text-[11px] font-semibold text-[var(--text-muted)]">
          HQ Collections • <span className="text-[var(--text-secondary)]">Milkfed Devs &amp;&amp; Reqs Lords</span>
        </p>
      </footer>
    </div>
  );
}
