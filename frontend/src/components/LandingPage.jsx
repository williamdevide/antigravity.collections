import React from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  LayoutGrid,
  Pencil,
  ScanEye,
  ShieldCheck,
  Barcode,
  Wallet,
  WifiOff,
  Compass,
  Image as ImageIcon,
  Layers
} from 'lucide-react';
import { APP_NAME, APP_VERSION } from '../version';
import { PLANS } from '../services/billingService';
import AppLogo from './AppLogo';

/**
 * Landing Page Comercial — HQ Collections v2.1.0
 * Construída sob wdk-design (/unslop), wdk-milkfed e wdk-psicologia-marketing (ética + LGPD, zero dark patterns).
 * Exibida exclusivamente para visitantes deslogados; usuários autenticados entram direto na estante.
 */
export default function LandingPage({ onOpenAuth, onGuestExplore, onOpenLegal, onOpenAbout }) {
  const features = [
    {
      icon: ImageIcon,
      title: 'Capas oficiais Panini Brasil',
      desc: 'Integração direta via GraphQL Magento 2 + catálogo compartilhado para evitar buscas repetidas.'
    },
    {
      icon: Barcode,
      title: 'Scanner ISBN-13 e ISSN-977',
      desc: 'Reconhece encadernados e revistas de banca brasileiras com add-on de edição e entrada por voz PT-BR.'
    },
    {
      icon: Layers,
      title: 'Visualização e Edição independentes',
      desc: 'Alterne entre Lista, Capas e Grade livremente. O botão Editar funciona nos 3 modos sem cliques acidentais.'
    },
    {
      icon: Wallet,
      title: 'Valor estimado do acervo',
      desc: 'Registre o preço de capa por série, acompanhe percentual de leitura e veja sua wishlist pronta para compra.'
    },
    {
      icon: WifiOff,
      title: 'PWA offline-first instalável',
      desc: 'Instale direto na tela inicial do celular ou desktop. Rápido na banca mesmo com sinal fraco.'
    },
    {
      icon: ShieldCheck,
      title: 'Privacidade LGPD de verdade',
      desc: 'Coleção isolada por usuário, exportação completa em JSON/CSV e exclusão definitiva de conta em 1 clique.'
    }
  ];

  const faqs = [
    {
      q: 'Funciona para mangás e encadernados brasileiros?',
      a: 'Sim. Além de Marvel, DC e Vertigo, suportamos Mangás, Encadernados, Omnibus, Boxes e editoras brasileiras como Panini, Panini Mangás, JBC, NewPOP, Mythos, Pipoca & Nanquim, DarkSide, Comix Zone, Devir, Conrad, Abril e MSP.'
    },
    {
      q: 'Preciso pagar para começar?',
      a: 'Não. O plano Grátis comporta até 50 séries ou 250 edições sem prazo de expiração e sem cartão de crédito. Durante o Beta Fundador o acesso está liberado.'
    },
    {
      q: 'Meus dados ficam presos no aplicativo?',
      a: 'Nunca. Você pode baixar toda a sua coleção a qualquer momento em JSON ou planilha CSV compatível com Excel, direto em Meu Perfil.'
    }
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Header limpo */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AppLogo size="sm" />
            <span className="font-extrabold text-sm sm:text-base tracking-tight">{APP_NAME}</span>
            <span className="hidden sm:inline-block font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent)]">
              v{APP_VERSION}
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-[var(--text-secondary)]">
            <a href="#recursos" className="hover:text-[var(--text-primary)] transition">Recursos</a>
            <a href="#planos" className="hover:text-[var(--text-primary)] transition">Planos</a>
            <a href="#faq" className="hover:text-[var(--text-primary)] transition">Dúvidas</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition"
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="min-h-[40px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition"
            >
              Criar conta
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Hero assimétrico (Lei de Hick: 1 promessa + 1 CTA principal) */}
        <section className="py-12 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-block font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)] border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-3 py-1 rounded-full">
              Feito para colecionadores do Brasil
            </span>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-[var(--text-primary)]">
              Nunca mais compre uma edição repetida na banca.
            </h1>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed">
              Controle suas séries mensais, mangás, encadernados e lista de desejos em uma única tela rápida — com capas oficiais brasileiras, scanner de código de barras e valor estimado do acervo.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="min-h-[48px] px-6 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold flex items-center gap-2 transition"
              >
                <span>Criar minha estante grátis</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onGuestExplore}
                className="min-h-[48px] px-5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm font-semibold flex items-center gap-2 transition"
              >
                <Compass className="w-4 h-4 text-[var(--accent)]" />
                <span>Explorar sem conta</span>
              </button>
            </div>

            <p className="text-xs text-[var(--text-muted)]">
              Grátis até 50 séries ou 250 edições • Sem cartão de crédito • Sem barulho de rede social
            </p>
          </div>

          {/* Mockup Editorial real do Header + Estágios */}
          <div className="lg:col-span-5">
            <div className="surface-card border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                <div className="inline-flex items-center p-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] gap-0.5 text-[11px] font-bold">
                  <span className="px-2 py-1 rounded bg-[var(--bg-surface)] text-[var(--text-primary)] flex items-center gap-1">
                    <Eye className="w-3 h-3 text-[var(--accent)]" /> Lista
                  </span>
                  <span className="px-2 py-1 text-[var(--text-secondary)] flex items-center gap-1">
                    <ScanEye className="w-3 h-3" /> Capas
                  </span>
                  <span className="px-2 py-1 text-[var(--text-secondary)] flex items-center gap-1">
                    <LayoutGrid className="w-3 h-3" /> Grade
                  </span>
                </div>
                <span className="px-2.5 py-1.5 rounded-lg bg-[var(--accent)] text-white text-[11px] font-bold flex items-center gap-1">
                  <Pencil className="w-3 h-3" /> Editar
                </span>
              </div>

              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-primary)]">Wolverine (2025)</span>
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-red-600 text-white">Marvel</span>
                  </div>
                  <div className="grid grid-cols-10 gap-1 text-[10px] font-mono font-bold">
                    {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'].map((num, idx) => (
                      <span
                        key={num}
                        className={`h-7 rounded-full flex items-center justify-center ${
                          idx < 3
                            ? 'bg-amber-400 text-slate-950 border-2 border-cyan-400'
                            : idx < 5
                              ? 'bg-amber-400 text-slate-950'
                              : idx === 5
                                ? 'bg-slate-900 text-pink-300 border-2 border-pink-500'
                                : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                        }`}
                      >
                        {num}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-[10px]">
                  <div className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                    <span className="font-semibold text-[var(--text-secondary)]">Tenho</span>
                  </div>
                  <div className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-cyan-400 shrink-0" />
                    <span className="font-semibold text-[var(--text-secondary)]">Lido</span>
                  </div>
                  <div className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border-2 border-pink-500 shrink-0" />
                    <span className="font-semibold text-[var(--text-secondary)]">Desejo</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Contraste Antes vs Depois */}
        <section className="py-10 border-t border-[var(--border-subtle)]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
              <span className="text-[11px] font-mono font-bold uppercase text-[var(--text-muted)]">Antes</span>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Planilhas soltas, apps em inglês e edições duplicadas</h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Catálogos americanos não listam mensal brasileira nem mangás da JBC/NewPOP. Na frente da banca você perde tempo conferindo anotações e acaba comprando o mesmo número duas vezes.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--accent)]/40 space-y-2">
              <span className="text-[11px] font-mono font-bold uppercase text-[var(--accent)]">Com HQ Collections</span>
              <h2 className="text-base font-bold text-[var(--text-primary)]">Sua estante inteira no bolso em 1 toque</h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Veja em segundos o que você tem, já leu e quer comprar. Foque no acervo sem distrações sociais, com capas oficiais e backup em JSON/CSV sempre à mão.
              </p>
            </div>
          </div>
        </section>

        {/* Recursos */}
        <section id="recursos" className="py-12 border-t border-[var(--border-subtle)] space-y-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-2xl font-extrabold tracking-tight">Tudo que o colecionador brasileiro precisa</h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Projetado com simplicidade radical para funcionar tanto no celular na banca quanto no desktop em casa.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="p-5 rounded-2xl surface-card border border-[var(--border-subtle)] space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-[var(--accent)]/15 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">{feat.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Planos Transparentes */}
        <section id="planos" className="py-12 border-t border-[var(--border-subtle)] space-y-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-2xl font-extrabold tracking-tight">Preços claros em reais</h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Sem letras miúdas, sem escassez falsa. Comece grátis e evolua quando sua estante crescer.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`p-5 rounded-2xl border flex flex-col justify-between gap-5 ${
                  plan.highlight
                    ? 'border-[var(--accent)] bg-[var(--accent)]/5'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold">{plan.name}</h3>
                    {plan.badge && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent)] text-white">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-3xl font-extrabold font-mono">{plan.priceLabel}</span>
                    <span className="text-xs text-[var(--text-secondary)] ml-1">{plan.periodLabel}</span>
                    {plan.monthlyEquivalent && (
                      <p className="text-[11px] font-semibold text-[var(--accent)] mt-0.5">{plan.monthlyEquivalent}</p>
                    )}
                  </div>
                  <ul className="space-y-1.5 text-xs text-[var(--text-secondary)]">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[var(--status-success)] shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className={`w-full min-h-[42px] rounded-xl text-xs font-bold transition ${
                    plan.highlight
                      ? 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white'
                      : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                  }`}
                >
                  {plan.id === 'free' ? 'Começar grátis' : `Assinar ${plan.name}`}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-12 border-t border-[var(--border-subtle)] space-y-5">
          <h2 className="text-2xl font-extrabold tracking-tight">Perguntas frequentes</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {faqs.map((item) => (
              <div key={item.q} className="p-4 rounded-2xl surface-card border border-[var(--border-subtle)] space-y-1.5">
                <h3 className="text-xs font-bold text-[var(--text-primary)]">{item.q}</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Rodapé Milkfed */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <AppLogo size="xs" />
            <span className="font-bold text-[var(--text-primary)]">{APP_NAME}</span>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">v{APP_VERSION}</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <button type="button" onClick={onOpenAbout} className="hover:text-[var(--text-primary)]">Sobre</button>
            <button type="button" onClick={() => onOpenLegal('privacy')} className="hover:text-[var(--text-primary)]">Privacidade (LGPD)</button>
            <button type="button" onClick={() => onOpenLegal('terms')} className="hover:text-[var(--text-primary)]">Termos de Uso</button>
          </div>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">Milkfed Devs &amp;&amp; Reqs Lords</span>
        </div>
      </footer>
    </div>
  );
}
