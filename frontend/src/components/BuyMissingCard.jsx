import React from 'react';
import { ExternalLink, ShoppingBag } from 'lucide-react';
import { buildAffiliateLinks, hasActiveAffiliateTags } from '../services/affiliateService';

/**
 * Card discreto "Onde comprar esta edição" (Amazon BR, Panini BR e Shopee BR).
 * Exibe aviso transparente de link de afiliado quando houver tag configurada.
 */
export default function BuyMissingCard({
  title,
  issueNum,
  brazilPublisher = '',
  isbn = '',
  compact = false
}) {
  const links = buildAffiliateLinks({ title, issueNum, brazilPublisher, isbn });
  const anyAffiliated = hasActiveAffiliateTags();

  return (
    <div className={`rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] ${compact ? 'p-2.5 space-y-2' : 'p-3.5 space-y-2.5'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-[var(--text-primary)] flex items-center gap-1.5">
          <ShoppingBag className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
          <span>Onde comprar esta edição</span>
        </span>
        {issueNum ? (
          <span className="text-[10px] font-mono text-[var(--text-muted)]">
            #{String(issueNum).padStart(2, '0')}
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {links.map((store) => (
          <a
            key={store.id}
            href={store.url}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="min-h-[38px] px-2 py-1.5 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-center transition flex flex-col items-center justify-center gap-0.5 group"
          >
            <span className="text-[11px] font-bold text-[var(--text-primary)] flex items-center gap-1 leading-none">
              <span>{store.name}</span>
              <ExternalLink className="w-2.5 h-2.5 text-[var(--text-muted)] group-hover:text-[var(--accent)] shrink-0" />
            </span>
            {!compact && (
              <span className="text-[9px] text-[var(--text-secondary)] leading-none">{store.badge}</span>
            )}
          </a>
        ))}
      </div>

      <p className="text-[10px] text-[var(--text-muted)] leading-snug">
        {anyAffiliated
          ? 'Transparência: alguns links acima são de afiliado e podem gerar comissão sem custo extra para você, ajudando a manter o app ativo.'
          : 'Links diretos de busca nas lojas oficiais e marketplaces.'}
      </p>
    </div>
  );
}
