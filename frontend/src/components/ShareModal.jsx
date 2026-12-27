import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Share2,
  Link2,
  Copy,
  Check,
  Download,
  MessageCircle,
  ShieldCheck,
  Trash2,
  Loader2,
  Bookmark,
  Layers,
  Info
} from 'lucide-react';
import {
  buildPublicSharePayload,
  buildWhatsAppShareText,
  getSavedShareMeta,
  publishPublicShare,
  revokePublicShare,
  renderCollectionShareCardPng
} from '../services/shareService';

/**
 * Modal de compartilhamento público opt-in (LGPD).
 * Permite escolher entre "Só Wishlist" e "Estante Completa (sem R$)",
 * gerar/revogar link público, copiar, enviar no WhatsApp e baixar Card PNG 1080x1350.
 */
export default function ShareModal({
  isOpen,
  onClose,
  comics = [],
  user = null,
  defaultDisplayName = ''
}) {
  if (!isOpen) return null;
  const key = `${user?.uid || 'guest'}:${defaultDisplayName}`;
  return (
    <ShareModalInner
      key={key}
      onClose={onClose}
      comics={comics}
      user={user}
      defaultDisplayName={defaultDisplayName}
    />
  );
}

function ShareModalInner({
  onClose,
  comics = [],
  user = null,
  defaultDisplayName = ''
}) {
  const isGuest = !user || user.isAnonymous || user.uid === 'guest' || !user.uid;
  const initialMeta = !isGuest ? getSavedShareMeta(user.uid) : null;

  const [mode, setMode] = useState(() =>
    initialMeta?.mode === 'collection' || initialMeta?.mode === 'wishlist'
      ? initialMeta.mode
      : 'wishlist'
  );
  const [displayName, setDisplayName] = useState(() =>
    !isGuest
      ? (initialMeta?.displayName || user.displayName || defaultDisplayName || '')
      : (defaultDisplayName || '')
  );
  const [savedMeta, setSavedMeta] = useState(initialMeta);
  const [busy, setBusy] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [generatingPng, setGeneratingPng] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const previewPayload = useMemo(
    () => buildPublicSharePayload(comics, { mode, displayName }),
    [comics, mode, displayName]
  );

  const activeUrl = savedMeta?.url || '';

  const handlePublish = async () => {
    if (isGuest) return;
    setBusy(true);
    setFeedback(null);
    try {
      const result = await publishPublicShare(user.uid, comics, { mode, displayName });
      setSavedMeta({
        shareId: result.shareId,
        url: result.url,
        mode: result.payload.mode,
        displayName: result.payload.displayName,
        updatedAt: result.payload.updatedAt,
        itemCount: result.payload.items.length
      });
      setFeedback({ type: 'success', text: 'Link público atualizado com sucesso.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Não foi possível gerar o link público agora.'
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    if (!activeUrl) return;
    try {
      await navigator.clipboard.writeText(activeUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setFeedback({ type: 'error', text: 'Não foi possível copiar automaticamente. Selecione o link acima.' });
    }
  };

  const handleWhatsApp = () => {
    const text = buildWhatsAppShareText(previewPayload, activeUrl);
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadPng = () => {
    setGeneratingPng(true);
    setFeedback(null);
    try {
      const dataUrl = renderCollectionShareCardPng(comics, { mode, displayName });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `hq-collections-${mode}-1080x1350.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setFeedback({ type: 'success', text: 'Card PNG (1080x1350) baixado com sucesso.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Não foi possível gerar o Card PNG neste navegador.'
      });
    } finally {
      setGeneratingPng(false);
    }
  };

  const handleRevoke = async () => {
    if (isGuest || !savedMeta?.shareId) return;
    setRevoking(true);
    setFeedback(null);
    try {
      await revokePublicShare(user.uid, savedMeta.shareId);
      setSavedMeta(null);
      setFeedback({ type: 'success', text: 'Link público revogado e removido da nuvem.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Não foi possível revogar o link agora.'
      });
    } finally {
      setRevoking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="surface-card border border-[var(--border-subtle)] w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent)]/15 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h2 id="share-modal-title" className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
                Compartilhar Estante &amp; Wishlist
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Opt-in explícito: você escolhe exatamente o que vai para o link ou card
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar compartilhamento"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Seletor de modo */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              O que compartilhar
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode('wishlist')}
                className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 ${
                  mode === 'wishlist'
                    ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <Bookmark className={`w-4 h-4 shrink-0 mt-0.5 ${mode === 'wishlist' ? 'text-[var(--accent)]' : ''}`} />
                <div>
                  <div className="text-xs font-extrabold">Só Wishlist (Presentes/Trocas)</div>
                  <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                    Apenas séries e edições desejadas. Não revela sua estante inteira.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setMode('collection')}
                className={`p-3 rounded-xl border text-left transition flex items-start gap-2.5 ${
                  mode === 'collection'
                    ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <Layers className={`w-4 h-4 shrink-0 mt-0.5 ${mode === 'collection' ? 'text-[var(--accent)]' : ''}`} />
                <div>
                  <div className="text-xs font-extrabold">Estante Completa (sem R$)</div>
                  <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                    Séries, quantidades lidas/adquiridas e wishlist (máx. 300 séries).
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Nome exibido */}
          <div className="space-y-1.5">
            <label htmlFor="share-display-name" className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Nome exibido (opcional)
            </label>
            <input
              id="share-display-name"
              type="text"
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Colecionador"
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          {/* Prévia rápida */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="text-[var(--text-secondary)]">Resumo incluído:</span>
            <span className="font-mono font-bold text-[var(--text-primary)]">
              {mode === 'wishlist'
                ? `${previewPayload.stats.totalSeries} séries • ${previewPayload.stats.totalWishlist} desejos`
                : `${previewPayload.stats.totalSeries} séries • ${previewPayload.stats.totalOwned} edições • ${previewPayload.stats.readPct}% lidas`}
            </span>
          </div>

          {/* Aviso visitante */}
          {isGuest && (
            <div className="rounded-xl border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 p-3 flex items-start gap-2.5 text-xs text-[var(--text-primary)]">
              <Info className="w-4 h-4 text-[var(--status-warning)] shrink-0 mt-0.5" />
              <p className="leading-snug">
                Você está em modo visitante: gerar link público online exige login.
                Mesmo sem conta, o <strong>Card PNG (1080x1350)</strong> e o envio pelo <strong>WhatsApp</strong> funcionam normalmente!
              </p>
            </div>
          )}

          {/* Link público ativo */}
          {!isGuest && activeUrl && (
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[var(--status-success)] flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Link público ativo</span>
                </span>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">
                  {savedMeta?.mode === 'collection' ? 'Estante' : 'Wishlist'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={activeUrl}
                  aria-label="URL do link público"
                  className="flex-1 min-w-0 min-h-[38px] px-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="min-h-[38px] px-3 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5 shrink-0 transition"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[var(--status-success)]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copiado' : 'Copiar Link'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Feedback */}
          {feedback && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                feedback.type === 'error'
                  ? 'border-[var(--status-danger)]/40 bg-[var(--status-danger)]/10 text-[var(--status-danger)]'
                  : 'border-[var(--status-success)]/40 bg-[var(--status-success)]/10 text-[var(--status-success)]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Ações */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isGuest || busy}
              onClick={handlePublish}
              className="min-h-[44px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-[#0B1120] text-xs font-extrabold flex items-center justify-center gap-2 transition"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
              <span>{activeUrl ? 'Atualizar Link Público' : 'Gerar/Atualizar Link Público'}</span>
            </button>

            <button
              type="button"
              onClick={handleWhatsApp}
              className="min-h-[44px] px-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-extrabold flex items-center justify-center gap-2 transition"
            >
              <MessageCircle className="w-4 h-4 text-[var(--status-success)]" />
              <span>Enviar no WhatsApp</span>
            </button>

            <button
              type="button"
              disabled={generatingPng}
              onClick={handleDownloadPng}
              className="min-h-[44px] px-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-extrabold flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {generatingPng ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 text-[var(--accent)]" />}
              <span>Baixar Card PNG (1080x1350)</span>
            </button>

            <button
              type="button"
              disabled={isGuest || !activeUrl || revoking}
              onClick={handleRevoke}
              className="min-h-[44px] px-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--status-danger)]/15 border border-[var(--border-subtle)] hover:border-[var(--status-danger)]/50 text-[var(--status-danger)] text-xs font-extrabold flex items-center justify-center gap-2 transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {revoking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              <span>Revogar Link Agora</span>
            </button>
          </div>

          {/* Aviso LGPD */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[var(--status-success)] shrink-0 mt-0.5" />
            <p className="text-[11px] text-[var(--text-secondary)] leading-snug">
              <strong>Privacidade LGPD:</strong> preços em R$, e-mail, identificador da conta e capas privadas (uploads manuais/Base64) nunca são compartilhados no link público, no WhatsApp ou no Card PNG. Você pode revogar o link a qualquer momento em 1 clique.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
