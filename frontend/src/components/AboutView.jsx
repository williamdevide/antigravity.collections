import React, { useEffect, useState } from 'react';
import { X, Mail, ExternalLink, Layers, Cpu, WifiOff, ShieldCheck, ArrowLeft } from 'lucide-react';
import { APP_NAME, APP_VERSION } from '../version';
import AppLogo from './AppLogo';

export default function AboutView({ isOpen, onClose }) {
  const [logoZoomOpen, setLogoZoomOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (logoZoomOpen) setLogoZoomOpen(false);
        else onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, logoZoomOpen, onClose]);

  if (!isOpen) return null;

  const pillars = [
    { icon: Layers, title: 'Engenharia de Requisitos', desc: 'Arquitetura orientada ao fluxo real do colecionador brasileiro.' },
    { icon: WifiOff, title: 'Offline-First & Performance', desc: 'Cache em memória + sincronização segura com o Cloud Firestore.' },
    { icon: Cpu, title: 'IA & Automação', desc: 'Busca multi-fonte inteligente, catálogo compartilhado e voz PT-BR.' },
    { icon: ShieldCheck, title: 'Segurança & LGPD', desc: 'Isolamento multi-tenant, portabilidade JSON/CSV e exclusão de conta.' }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg-app)] text-[var(--text-primary)] overflow-y-auto">
      <div className="max-w-3xl mx-auto p-5 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-3">
            <AppLogo size="sm" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-extrabold tracking-tight">{APP_NAME}</h1>
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30">
                  v{APP_VERSION}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">Informações institucionais e autoria</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-3.5 rounded-xl surface-elevated border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar</span>
          </button>
        </div>

        {/* Card do Idealizador */}
        <div className="surface-card border border-[var(--border-subtle)] rounded-2xl p-5 flex flex-col sm:flex-row items-center gap-5">
          <div
            className="w-20 h-20 rounded-full p-[3px] shrink-0"
            style={{ background: 'linear-gradient(135deg, #FF6B00, #FFE600, #00E676)' }}
          >
            <div className="w-full h-full rounded-full overflow-hidden bg-[var(--bg-elevated)] flex items-center justify-center text-xl font-black text-[var(--text-primary)]">
              WK
            </div>
          </div>
          <div className="flex-1 text-center sm:text-left space-y-1.5">
            <span className="inline-block text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30 font-semibold">
              Desenvolvedor &amp; Idealizador
            </span>
            <h2 className="text-base sm:text-lg font-bold">Professor William Devidé Komel</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Instrutor de Desenvolvimento de Sistemas | Engenheiro de Software
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <a
                href="mailto:williamdevide@gmail.com"
                className="min-h-[36px] px-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-xs font-medium flex items-center gap-1.5 transition"
              >
                <Mail className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span className="font-mono">williamdevide@gmail.com</span>
              </a>
              <a
                href="https://www.linkedin.com/in/williamdevide"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[36px] px-3 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <span>LinkedIn</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Card Milkfed Devs && Reqs Lords */}
        <div className="surface-card border border-[var(--border-subtle)] rounded-2xl p-5 space-y-4">
          <button
            type="button"
            onClick={() => setLogoZoomOpen(true)}
            className="w-full text-left flex items-center gap-4 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition"
          >
            <div className="w-14 h-14 rounded-xl bg-[#0F1117] border border-[#2E3445] flex items-center justify-center shrink-0">
              <span className="font-mono font-black text-lg tracking-tighter text-[#FF6B00]">MF</span>
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm sm:text-base font-extrabold tracking-tight text-[var(--text-primary)]">
                Milkfed Devs &amp;&amp; Reqs Lords
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Software House &amp; Tech Consulting • Engineering &amp; Requirements Mastery
              </p>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 italic">
                Engenharia de Software de Alta Precisão, Requisitos Refinados e Soluções Guiadas por IA
              </p>
            </div>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {pillars.map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.title} className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
                    <Icon className="w-4 h-4 text-[var(--accent)]" />
                    <span>{p.title}</span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Stack e Versão */}
        <div className="surface-card border border-[var(--border-subtle)] rounded-2xl p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Arquitetura &amp; Histórico Recente
          </h3>
          <div className="flex flex-wrap gap-2 font-mono text-[11px]">
            {['React 19', 'Vite 8', 'Tailwind CSS 3', 'Firebase Auth/Firestore', 'Vitest', 'Vercel Serverless'].map(tech => (
              <span key={tech} className="px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
                {tech}
              </span>
            ))}
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            <strong className="text-[var(--text-primary)] font-mono">v2.0.0:</strong> Modo Editar desassociado dos 3 modos de visualização, motor Panini Brasil via GraphQL Magento 2, catálogo compartilhado, suporte a ISBN-10/13 e ISSN-977, 4 temas oficiais Milkfed com contraste WCAG, layout responsivo desktop e conformidade LGPD.
          </p>
        </div>
      </div>

      {/* Modal Ampliado da Marca */}
      {logoZoomOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-6"
          onClick={() => setLogoZoomOpen(false)}
        >
          <div
            className="bg-[#0F1117] border border-[#2E3445] rounded-2xl p-8 max-w-sm w-full text-center space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLogoZoomOpen(false)}
              aria-label="Fechar marca"
              className="absolute top-3 right-3 p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-28 h-28 mx-auto rounded-2xl bg-[#161922] border-2 border-[#FF6B00] flex items-center justify-center">
              <span className="font-mono font-black text-4xl tracking-tighter text-[#FF6B00]">MF</span>
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-[#F0F4F8]">Milkfed Devs &amp;&amp; Reqs Lords</h3>
              <p className="text-xs text-[#94A3B8]">Pressione Esc para fechar</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
