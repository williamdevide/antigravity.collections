import React, { useState } from 'react';
import {
  ArrowRight,
  Barcode,
  BookOpenCheck,
  Check,
  ChevronDown,
  Compass,
  FileSpreadsheet,
  Image as ImageIcon,
  Layers,
  Lock,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wallet,
  WifiOff,
  X
} from 'lucide-react';
import { APP_NAME, APP_VERSION } from '../version';
import { PLANS } from '../services/billingService';
import AppLogo from './AppLogo';
import InteractiveHeroDemo from './landing/InteractiveHeroDemo';
import SavingsCalculator from './landing/SavingsCalculator';
import ProductShowcaseGallery from './landing/ProductShowcaseGallery';

const SUPPORTED_PUBLISHERS = [
  'Panini',
  'Panini Mangás',
  'JBC',
  'NewPOP',
  'Pipoca & Nanquim',
  'DarkSide',
  'Devir',
  'Comix Zone',
  'Mythos',
  'Conrad',
  'Quadrinhos na Cia',
  'HarperCollins',
  'MSP'
];

const BEFORE_ITEMS = [
  'Planilhas manuais desatualizadas no celular na frente da banca',
  'Apps em inglês sem mensais brasileiras, JBC, NewPOP ou Pipoca & Nanquim',
  'Risco constante de comprar edição duplicada ou esquecer o último volume',
  'Zero visibilidade de quanto já foi investido no acervo em reais'
];

const AFTER_ITEMS = [
  'Estante inteira no bolso em 1 toque, mesmo com sinal fraco (offline-first)',
  'Catálogo adaptado ao Brasil com capas oficiais Panini CloudFront e Open Library',
  '4 estágios claros (Tenho, Lido, Desejo, Não tenho) + toggle Editar independente',
  'Valor estimado do acervo em R$, wishlist organizada e backup JSON/CSV livre'
];

const COLLECTOR_PERSONAS = [
  {
    id: 'banca',
    title: 'Mensais na Banca',
    tag: 'Séries contínuas',
    image: '/media/persona-banca.webp',
    alt: 'Colecionador conferindo revistas mensais de quadrinhos em uma banca de jornal brasileira',
    pain: 'Sabe aquela dúvida diante da prateleira sobre ter comprado o número 17 ou o 18? Consulte a sequência inteira em segundos e mantenha a assinatura em dia sem duplicatas.',
    highlight: 'Scanner ISSN-977 + Modo Lista rápido'
  },
  {
    id: 'manga',
    title: 'Mangás & Boxes',
    tag: 'Longas coleções',
    image: '/media/persona-manga.webp',
    alt: 'Estante organizada com volumes numerados de mangás brasileiros e boxes de colecionador',
    pain: 'Acompanhe dezenas de volumes de séries longas da Panini Mangás, JBC e NewPOP, marque o que já leu e veja exatamente quais faltam para completar cada arco.',
    highlight: 'Grade 2:3 + Modo Pilha de Gibis'
  },
  {
    id: 'graphic-novel',
    title: 'Graphic Novels & One-Shots',
    tag: 'Edições definitivas',
    image: '/media/persona-graphic-novel.webp',
    alt: 'Graphic novels e encadernados em capa dura dispostos sobre mesa editorial bem iluminada',
    pain: 'Ao bipar o ISBN de um volume único, o cadastro reconhece autor ou universo literário, marca como encerrada na edição #01 e busca a capa oficial automaticamente.',
    highlight: 'Auto One-Shot + Finanças em R$'
  }
];

const FAQS = [
  {
    q: 'Funciona para mangás, encadernados e revistas de banca brasileiras?',
    a: 'Sim. Além de Marvel, DC e Vertigo, o HQ Collections foi desenhado para o mercado brasileiro: séries mensais, mangás, boxes, omnibus e graphic novels de editoras como Panini, Panini Mangás, JBC, NewPOP, Pipoca & Nanquim, DarkSide, Devir, Comix Zone, Mythos, Conrad, Quadrinhos na Cia, HarperCollins e MSP.'
  },
  {
    q: 'Preciso pagar ou informar cartão de crédito para começar?',
    a: 'Não. O plano Grátis comporta até 50 séries ou 250 edições sem prazo de expiração e sem pedido de cartão. Você também pode clicar em "Explorar sem conta" para conhecer a interface antes de criar seu cadastro.'
  },
  {
    q: 'Como funcionam as capas oficiais e o scanner de código de barras?',
    a: 'O sistema consulta capas oficiais via Panini CloudFront e Open Library em paralelo, salvando no catálogo compartilhado para agilizar novas buscas. O scanner aceita ISBN-10/13 para encadernados e ISSN-977 com add-on de edição para revistas de banca, além do Modo Pilha para cadastrar vários volumes seguidos.'
  },
  {
    q: 'Meus dados ficam presos se eu quiser sair ou trocar de ferramenta?',
    a: 'Nunca. Seguimos a política Zero Lock-In: você exporta toda a coleção em JSON ou CSV (compatível com Excel e planilhas) com preservação de estrutura, e também pode excluir sua conta e todos os dados em 1 clique dentro de Meu Perfil.'
  },
  {
    q: 'A Vitrine Pública expõe meus preços, e-mail ou informações pessoais?',
    a: 'Não. O compartilhamento (?share=) é 100% opt-in (LGPD): só fica visível quando você decide gerar o link. Mesmo ativo, ele nunca exibe valores pagos, e-mail ou dados sensíveis — apenas títulos, capas e quantidades para mostrar sua estante ou gerar um Card PNG.'
  },
  {
    q: 'O aplicativo funciona na banca quando o sinal de internet está ruim?',
    a: 'Sim. O HQ Collections é um PWA offline-first instalável na tela inicial do celular ou desktop. As telas e sua coleção ficam acessíveis rapidamente mesmo em ambientes com conexão instável.'
  }
];

/**
 * Landing Page Comercial Cinematográfica — HQ Collections v2.4.0
 * Construída sob wdk-design (/unslop), wdk-milkfed (4 temas WCAG AAA) e wdk-psicologia-marketing
 * (ética, zero dark patterns, zero prova social inventada, zero escassez falsa, 100% LGPD).
 */
export default function LandingPage({ onOpenAuth, onGuestExplore, onOpenLegal, onOpenAbout }) {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const toggleFaq = (idx) => {
    setOpenFaqIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* 1. Header Sticky Limpo */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] surface-header backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <a href="#demonstracao" className="flex items-center gap-2.5 min-h-[40px]">
            <AppLogo size="sm" />
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-[var(--text-primary)]">
              {APP_NAME}
            </span>
            <span className="hidden sm:inline-block font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent)]">
              v{APP_VERSION}
            </span>
          </a>

          <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-6 text-xs font-semibold text-[var(--text-secondary)]">
            <a href="#demonstracao" className="hover:text-[var(--text-primary)] transition py-2">Demonstração</a>
            <a href="#telas" className="hover:text-[var(--text-primary)] transition py-2">Telas</a>
            <a href="#economia" className="hover:text-[var(--text-primary)] transition py-2">Economia</a>
            <a href="#planos" className="hover:text-[var(--text-primary)] transition py-2">Planos</a>
            <a href="#faq" className="hover:text-[var(--text-primary)] transition py-2">Dúvidas</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[40px] px-3.5 rounded-xl text-xs font-bold text-[var(--text-primary)] bg-transparent hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-subtle)]"
            >
              Entrar
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="min-h-[40px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold whitespace-nowrap"
            >
              Criar conta grátis
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* 2. Hero Cinematográfico Assimétrico */}
        <section
          id="demonstracao"
          className="relative overflow-hidden border-b border-[var(--border-subtle)]"
        >
          {/* Imagem editorial de fundo com overlay via tokens CSS (contraste AAA em Dark, Grafite, Light e Bege) */}
          <img
            src="/media/hero-editorial.webp"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-30 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(105deg, var(--bg-app) 12%, color-mix(in srgb, var(--bg-app) 90%, transparent) 55%, color-mix(in srgb, var(--bg-app) 78%, transparent) 100%)'
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-28 pointer-events-none"
            style={{
              background: 'linear-gradient(to top, var(--bg-app), transparent)'
            }}
          />

          <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            <div className="lg:col-span-6 space-y-6">
              <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)] border border-[var(--border-subtle)] surface-pill px-3 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                Catálogo editorial para o Brasil
              </span>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.07] text-[var(--text-primary)]">
                Pare de comprar gibi repetido. Domine toda a sua estante em 3 segundos.
              </h1>

              <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed">
                Organize séries mensais, mangás, boxes e graphic novels em uma tela rápida — com capas oficiais brasileiras, scanner ISBN/ISSN, controle em R$ e funcionamento offline direto na banca.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="min-h-[48px] px-6 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold inline-flex items-center gap-2 transition"
                >
                  <span>Criar minha estante grátis</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onGuestExplore}
                  className="min-h-[48px] px-5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm font-semibold inline-flex items-center gap-2 transition"
                >
                  <Compass className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                  <span>Explorar sem conta</span>
                </button>
              </div>

              {/* Efeito Pratfall: honestidade direta sobre o que o app escolheu NÃO ser */}
              <div className="pt-2 space-y-1.5 border-t border-subtle-soft max-w-lg">
                <p className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--status-success)] shrink-0" aria-hidden="true" />
                  <span>Sem feed de rede social, sem spoilers, sem anúncios invasivos.</span>
                </p>
                <p className="text-[11px] font-mono text-[var(--text-muted)]">
                  Grátis até 50 séries ou 250 edições • Sem cartão de crédito • 4 temas Milkfed
                </p>
              </div>
            </div>

            {/* Demonstração Viva Interativa */}
            <div className="lg:col-span-6">
              <InteractiveHeroDemo />
            </div>
          </div>
        </section>

        {/* 3. Faixa de Editoras Brasileiras Suportadas */}
        <section
          aria-label="Editoras brasileiras suportadas"
          className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-3">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[var(--text-muted)] text-center sm:text-left">
              Editoras e selos brasileiros suportados nativamente
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              {SUPPORTED_PUBLISHERS.map((pub) => (
                <span
                  key={pub}
                  className="px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
                >
                  {pub}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Seção #economia — O Custo Invisível do Caos (Antes vs. Depois + SavingsCalculator) */}
        <section id="economia" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-10">
          <div className="max-w-2xl space-y-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
              Economia real no acervo
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
              O custo invisível do caos
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Algumas poucas edições duplicadas por ano custam mais caro do que manter um catálogo dedicado. Compare a rotina antiga com o controle em 1 toque e faça a conta com os seus próprios números.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Antes vs Depois */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Antes
                  </span>
                  <span className="font-mono text-[10px] text-[var(--status-danger)] font-semibold">
                    Planilhas e apps em inglês
                  </span>
                </div>
                <ul className="space-y-2.5">
                  {BEFORE_ITEMS.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                      <X className="w-4 h-4 text-[var(--status-danger)] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-surface)] border border-accent-soft space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                    Depois
                  </span>
                  <span className="font-mono text-[10px] text-[var(--status-success)] font-semibold">
                    Controle em 1 toque na banca
                  </span>
                </div>
                <ul className="space-y-2.5">
                  {AFTER_ITEMS.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-xs text-[var(--text-primary)] leading-relaxed">
                      <Check className="w-4 h-4 text-[var(--status-success)] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Calculadora Interativa */}
            <div className="lg:col-span-7">
              <SavingsCalculator />
            </div>
          </div>
        </section>

        {/* 5. Seção #telas — Veja a Plataforma Funcionando de Verdade */}
        <section id="telas" className="border-y border-[var(--border-subtle)] surface-band">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-8">
            <div className="max-w-2xl space-y-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                Capturas e vídeo reais
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
                Veja a plataforma funcionando de verdade
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Nada de mockups fictícios. Explore o vídeo de demonstração e as 5 telas reais da aplicação em desktop e mobile.
              </p>
            </div>

            <ProductShowcaseGallery />
          </div>
        </section>

        {/* 6. Bento Grid Assimétrico de Diferenciais */}
        <section id="recursos" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-8">
          <div className="max-w-2xl space-y-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
              Arquitetura pensada para o acervo
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Recursos objetivos, zero ruído
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Cada ferramenta resolve um problema concreto de quem compra, organiza, lê e preserva quadrinhos no Brasil.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Card Largo (2 col -> 7/12) */}
            <article className="lg:col-span-7 p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)]">
                  <ImageIcon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
                  Capas Oficiais Panini CloudFront + Open Library
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-w-xl">
                  Motor híbrido com extração direta via GraphQL da Panini Brasil em alta resolução (CloudFront) e fallback bibliográfico imediato na Open Library — evitando placeholders e buscas manuais repetitivas.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 font-mono text-[10px] font-semibold">
                {['Panini GraphQL', 'CloudFront HD', 'Open Library', 'Cache compartilhado'].map((pill) => (
                  <span
                    key={pill}
                    className="px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  >
                    {pill}
                  </span>
                ))}
              </div>
            </article>

            {/* Card Alto / Destaque (row-span-2 -> 5/12) */}
            <article className="lg:col-span-5 lg:row-span-2 p-6 rounded-2xl bg-[var(--bg-surface)] border border-accent-soft flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-accent-soft border border-accent-soft flex items-center justify-center text-[var(--accent)]">
                    <Barcode className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent)]">
                    Destaque v2.4
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
                  Cadastro Inteligente ISBN/ISSN + Modo Pilha + Auto One-Shot
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  Aponte a câmera para o código de barras de encadernados ou revistas de banca com add-on de edição. O sistema identifica editora brasileira, herói ou autor principal e já sugere capa e status de volume único.
                </p>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
                {[
                  {
                    icon: Barcode,
                    title: 'ISBN-10/13 e ISSN-977',
                    desc: 'Reconhece revistas de banca com add-on numérico e voz PT-BR.'
                  },
                  {
                    icon: Layers,
                    title: 'Modo Pilha de Gibis',
                    desc: 'Escaneie vários exemplares seguidos e revise tudo antes de salvar.'
                  },
                  {
                    icon: BookOpenCheck,
                    title: 'Auto One-Shot',
                    desc: 'Detecta volumes únicos sem numeração e marca a edição #01 concluída.'
                  }
                ].map((step) => {
                  const StepIcon = step.icon;
                  return (
                    <div
                      key={step.title}
                      className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-start gap-3"
                    >
                      <StepIcon className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-[var(--text-primary)]">{step.title}</p>
                        <p className="text-[11px] text-[var(--text-secondary)] leading-snug">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>

            {/* Finanças em R$ */}
            <article className="lg:col-span-4 p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5">
              <div className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)]">
                <Wallet className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">Finanças em R$</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Registre preço de capa por série ou individual por edição, acompanhe o valor estimado do acervo, percentual lido e sua wishlist pronta para compra.
              </p>
            </article>

            {/* Vitrine Pública LGPD + Card PNG */}
            <article className="lg:col-span-3 p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5">
              <div className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)]">
                <Share2 className="w-4 h-4" aria-hidden="true" />
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
                Vitrine Pública LGPD (?share=) + Card PNG
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Link opt-in sem preços nem e-mail para compartilhar sua estante e gerar Card PNG 1080×1350 pronto para WhatsApp e redes.
              </p>
            </article>

            {/* Importador JSON/CSV Aditivo */}
            <article className="lg:col-span-6 p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)] shrink-0">
                <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
                  Importador JSON/CSV Aditivo
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Importe backups ou planilhas compatíveis com RFC-4180 usando mesclagem aditiva segura: suas edições já marcadas são preservadas sem sobrescritas destrutivas.
                </p>
              </div>
            </article>

            {/* PWA Offline-First */}
            <article className="lg:col-span-6 p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)] shrink-0">
                <WifiOff className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm sm:text-base font-extrabold text-[var(--text-primary)]">
                  PWA Offline-First
                </h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Instale na tela inicial do celular ou desktop direto pelo navegador. Rápido na banca, no metrô ou em eventos com sinal instável.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* 7. Feito para cada tipo de colecionador (3 Personas BR com fotos 4:3) */}
        <section className="border-t border-[var(--border-subtle)] surface-band">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-8">
            <div className="max-w-2xl space-y-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                Perfis de coleção
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
                Feito para cada tipo de colecionador
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Do gibi mensal no caminho do trabalho à edição definitiva em capa dura na estante de casa.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {COLLECTOR_PERSONAS.map((persona) => (
                <article
                  key={persona.id}
                  className="rounded-2xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col"
                >
                  <div className="relative overflow-hidden bg-[var(--bg-elevated)] aspect-[4/3]">
                    <img
                      src={persona.image}
                      alt={persona.alt}
                      loading="lazy"
                      className="w-full h-full object-cover aspect-[4/3]"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                        {persona.tag}
                      </span>
                      <h3 className="text-base font-extrabold text-[var(--text-primary)]">
                        {persona.title}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {persona.pain}
                      </p>
                    </div>
                    <p className="pt-3 border-t border-[var(--border-subtle)] font-mono text-[11px] font-semibold text-[var(--text-primary)] flex items-center gap-2">
                      <Smartphone className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                      <span>{persona.highlight}</span>
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 8. Seção #planos — Planos Transparentes em BRL */}
        <section id="planos" className="border-t border-[var(--border-subtle)]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-xl space-y-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                  Preços claros em reais
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  Planos transparentes em BRL
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Sem letras miúdas, sem cronômetro falso e sem cobrança surpresa. Comece grátis e evolua somente quando sua estante pedir espaço ilimitado.
                </p>
              </div>
              <div className="px-4 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-accent-soft text-xs">
                <span className="font-mono font-bold text-[var(--accent)]">R$ 0,33/dia</span>
                <span className="text-[var(--text-secondary)]"> (R$ 119,00 cobrado anualmente • 23% OFF)</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              {PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className={`p-6 rounded-2xl border flex flex-col justify-between gap-6 ${
                    plan.highlight
                      ? 'border-[var(--accent)] bg-[var(--bg-surface)] ring-accent-soft'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-base font-extrabold text-[var(--text-primary)]">{plan.name}</h3>
                      {plan.badge && (
                        <span className="font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-[var(--accent)] text-white">
                          {plan.badge}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-extrabold font-mono text-[var(--text-primary)]">
                          {plan.priceLabel}
                        </span>
                        <span className="text-xs text-[var(--text-secondary)]">{plan.periodLabel}</span>
                      </div>
                      {plan.id === 'pro_yearly' ? (
                        <p className="text-[11px] font-semibold font-mono text-[var(--accent)]">
                          R$ 0,33/dia (R$ 119,00 cobrado anualmente • 23% OFF)
                        </p>
                      ) : plan.monthlyEquivalent ? (
                        <p className="text-[11px] font-semibold text-[var(--accent)]">{plan.monthlyEquivalent}</p>
                      ) : null}
                      <p className="text-xs text-[var(--text-secondary)] pt-1">{plan.description}</p>
                    </div>

                    <ul className="space-y-2 text-xs text-[var(--text-secondary)]">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-[var(--status-success)] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className={`w-full min-h-[44px] rounded-xl text-xs font-bold transition ${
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

            {/* Selo Zero Lock-In */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-success-soft border border-success-soft flex items-center justify-center text-[var(--status-success)] shrink-0">
                  <Lock className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-0.5">
                  <h3 className="text-sm font-extrabold text-[var(--text-primary)]">
                    Compromisso Zero Lock-In (LGPD)
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Sua coleção é sua. Exporte tudo em JSON/CSV compatível com Excel ou exclua sua conta definitivamente em 1 clique direto em Meu Perfil.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="min-h-[40px] px-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] transition shrink-0"
              >
                Ler política LGPD
              </button>
            </div>
          </div>
        </section>

        {/* 9a. FAQ Accordion Interativo */}
        <section id="faq" className="border-t border-[var(--border-subtle)] surface-band">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-20 space-y-8">
            <div className="text-center space-y-2">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                Transparência total
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                Perguntas frequentes
              </h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                const panelId = `faq-panel-${idx}`;
                const btnId = `faq-trigger-${idx}`;
                return (
                  <div
                    key={item.q}
                    className={`rounded-2xl border bg-[var(--bg-surface)] transition ${
                      isOpen ? 'border-accent-soft' : 'border-[var(--border-subtle)]'
                    }`}
                  >
                    <h3>
                      <button
                        id={btnId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleFaq(idx)}
                        className="w-full min-h-[56px] px-5 py-4 flex items-center justify-between gap-4 text-left"
                      >
                        <span className="text-sm font-bold text-[var(--text-primary)]">{item.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[var(--text-secondary)] shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-[var(--accent)]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    {isOpen && (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={btnId}
                        className="px-5 pb-5 pt-0 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed border-t border-subtle-soft"
                      >
                        <p className="pt-3">{item.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 9b. Banner CTA Final Cinematográfico (Regra Pico-Fim) */}
        <section className="relative overflow-hidden border-t border-[var(--border-subtle)]">
          <img
            src="/media/hero-editorial.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-25 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(to bottom, var(--bg-app), color-mix(in srgb, var(--bg-app) 84%, transparent) 50%, var(--bg-app))'
            }}
          />

          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center space-y-6">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)] px-3 py-1 rounded-full surface-pill border border-[var(--border-subtle)]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sua estante pronta em menos de 1 minuto</span>
            </span>

            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-[var(--text-primary)]">
              Da próxima visita à banca para diante, você sabe exatamente o que já tem na prateleira.
            </h2>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-xl mx-auto leading-relaxed">
              Crie sua conta gratuita sem cartão ou explore a demonstração completa agora mesmo.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="min-h-[48px] px-7 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-bold inline-flex items-center gap-2 transition"
              >
                <span>Criar minha estante grátis</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onGuestExplore}
                className="min-h-[48px] px-6 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm font-semibold inline-flex items-center gap-2 transition"
              >
                <Compass className="w-4 h-4 text-[var(--accent)]" aria-hidden="true" />
                <span>Explorar sem conta</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* 9c. Rodapé Editorial Milkfed */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-md">
              <div className="flex items-center gap-2.5">
                <AppLogo size="sm" />
                <span className="font-extrabold text-sm text-[var(--text-primary)]">{APP_NAME}</span>
                <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                  v{APP_VERSION}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Gerenciador editorial de quadrinhos, mangás e encadernados brasileiros com privacidade LGPD e quatro temas de alto contraste.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[var(--text-secondary)]">
              <button
                type="button"
                onClick={onOpenAbout}
                className="min-h-[40px] px-2 hover:text-[var(--text-primary)] transition"
              >
                Sobre
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('privacy')}
                className="min-h-[40px] px-2 hover:text-[var(--text-primary)] transition"
              >
                Privacidade (LGPD)
              </button>
              <button
                type="button"
                onClick={() => onOpenLegal('terms')}
                className="min-h-[40px] px-2 hover:text-[var(--text-primary)] transition"
              >
                Termos de Uso
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
            <span>Zero anúncios invasivos • Zero Lock-In • Exportação JSON/CSV livre</span>
            <span className="font-mono font-semibold text-[var(--text-secondary)]">
              Milkfed Devs &amp;&amp; Reqs Lords
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
