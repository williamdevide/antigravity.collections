import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Maximize2,
  X,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  LayoutGrid,
  Wallet,
  Share2,
  Smartphone
} from 'lucide-react';

const VIDEO_MOMENTS = [
  { id: 'lista', label: 'Lista', timeLabel: '01', desc: '4 estágios e One-Shot Concluída' },
  { id: 'grade', label: 'Grade/Editar', timeLabel: '02', desc: 'Capas e toggle independente' },
  { id: 'financas', label: 'Finanças R$', timeLabel: '03', desc: 'Gasto, valor estimado e Wishlist' },
  { id: 'compartilhar', label: 'Compartilhar LGPD', timeLabel: '04', desc: 'Vitrine opt-in e card PNG' },
  { id: 'mobile', label: 'Mobile', timeLabel: '05', desc: 'Conferência rápida na banca' }
];

const SHOWCASE_SCREENS = [
  {
    id: 'lista',
    tabLabel: 'Lista',
    icon: ListChecks,
    src: '/media/screen-lista.webp',
    title: 'Modo Lista — 4 estágios + One-Shot Concluída',
    description:
      'Controle Falta, Tenho, Lido e Desejo com leitura limpa. Obras fechadas e edições únicas recebem marcação automática de conclusão.',
    alt: 'Captura real do Modo Lista no HQ Collections mostrando séries com os 4 estágios de leitura e etiqueta One-Shot concluída.',
    isPortrait: false
  },
  {
    id: 'grade',
    tabLabel: 'Grade + Editar',
    icon: LayoutGrid,
    src: '/media/screen-grade.webp',
    title: 'Modo Grade + Editar independente com capas',
    description:
      'Navegue pela estante visual sem risco de toque acidental. Quando quiser atualizar vários volumes, ative o botão Editar no topo.',
    alt: 'Captura real do Modo Grade com capas organizadas em colunas e botão Editar independente no cabeçalho do HQ Collections.',
    isPortrait: false
  },
  {
    id: 'financas',
    tabLabel: 'Finanças R$',
    icon: Wallet,
    src: '/media/screen-financas.webp',
    title: 'Estatísticas & Finanças em R$ + Wishlist',
    description:
      'Acompanhe o valor estimado do acervo em reais, percentual de leitura por série e o orçamento necessário para fechar sua lista de desejos.',
    alt: 'Captura real do painel de Estatísticas e Finanças em reais com métricas do acervo e lista de desejos no HQ Collections.',
    isPortrait: false
  },
  {
    id: 'compartilhar',
    tabLabel: 'Compartilhar',
    icon: Share2,
    src: '/media/screen-compartilhar.webp',
    title: 'Vitrine Pública Opt-In LGPD + Card PNG',
    description:
      'Compartilhe apenas quando ativar explicitamente o link público. Você também pode gerar um card em PNG pronto para redes e grupos.',
    alt: 'Captura real do recurso de Vitrine Pública opt-in com controles de privacidade LGPD e exportação de card em PNG.',
    isPortrait: false
  },
  {
    id: 'mobile',
    tabLabel: 'Mobile 390px',
    icon: Smartphone,
    src: '/media/screen-mobile.webp',
    title: 'Mobile 390px — feito para usar na banca',
    description:
      'Layout pensado para uso com uma mão na frente da prateleira: toques generosos, carregamento rápido e instalação como PWA offline-first.',
    alt: 'Captura real da interface mobile de 390px do HQ Collections otimizada para uso rápido na banca.',
    isPortrait: true
  }
];

export default function ProductShowcaseGallery() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [shouldAutoPlay, setShouldAutoPlay] = useState(false);
  const videoRef = useRef(null);
  const galleryRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotionPreference = () => {
      setShouldAutoPlay(!mq.matches);
    };
    syncMotionPreference();

    if (mq.addEventListener) {
      mq.addEventListener('change', syncMotionPreference);
      return () => mq.removeEventListener('change', syncMotionPreference);
    }
    return undefined;
  }, []);

  useEffect(() => {
    if (shouldAutoPlay && videoRef.current) {
      const maybePromise = videoRef.current.play?.();
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {});
      }
    }
  }, [shouldAutoPlay]);

  useEffect(() => {
    if (!isLightboxOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsLightboxOpen(false);
      } else if (event.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % SHOWCASE_SCREENS.length);
      } else if (event.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + SHOWCASE_SCREENS.length) % SHOWCASE_SCREENS.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLightboxOpen]);

  const activeScreen = SHOWCASE_SCREENS[activeIndex];

  const handleSelectPrev = () => {
    setActiveIndex((prev) => (prev - 1 + SHOWCASE_SCREENS.length) % SHOWCASE_SCREENS.length);
  };

  const handleSelectNext = () => {
    setActiveIndex((prev) => (prev + 1) % SHOWCASE_SCREENS.length);
  };

  const handleMomentClick = (screenId) => {
    const idx = SHOWCASE_SCREENS.findIndex((item) => item.id === screenId);
    if (idx !== -1) {
      setActiveIndex(idx);
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      galleryRef.current?.scrollIntoView?.({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'nearest'
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* Bloco 1: Vídeo real de demonstração em moldura editorial */}
      <div className="surface-card border border-[var(--border-subtle)] rounded-2xl overflow-hidden shadow-sm">
        <div className="px-4 py-2.5 bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-subtle)]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-subtle)]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-subtle)]" />
            </div>
            <span className="font-mono text-[11px] text-[var(--text-secondary)] truncate">
              hq-collections.app — demonstração real
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent)] shrink-0">
            <Play className="w-3 h-3" aria-hidden="true" />
            Vídeo MP4
          </span>
        </div>

        <div className="bg-black/95">
          <video
            ref={videoRef}
            src="/media/demo-hq-collections.mp4"
            poster="/media/demo-poster.jpg"
            muted
            loop
            playsInline
            controls
            preload="metadata"
            autoPlay={shouldAutoPlay}
            aria-label="Vídeo real de demonstração do HQ Collections percorrendo Lista, Grade, Finanças, Compartilhar LGPD e Mobile."
            className="w-full max-h-[540px] object-contain block mx-auto"
          />
        </div>

        <div className="p-3 sm:p-4 bg-[var(--bg-surface)] border-t border-[var(--border-subtle)]">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2" aria-label="Momentos do vídeo">
            {VIDEO_MOMENTS.map((moment) => {
              const isSelected = activeScreen.id === moment.id;
              return (
                <button
                  key={moment.id}
                  type="button"
                  onClick={() => handleMomentClick(moment.id)}
                  className={`min-h-[48px] p-2.5 rounded-xl border text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    isSelected
                      ? 'border-[var(--accent)] bg-accent-soft'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold text-[var(--accent)]">
                      {moment.timeLabel}
                    </span>
                    <span className="text-[11px] font-bold text-[var(--text-primary)] truncate">
                      {moment.label}
                    </span>
                  </div>
                  <p className="text-[10px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                    {moment.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bloco 2: Galeria interativa dos 5 screenshots reais */}
      <div
        ref={galleryRef}
        className="surface-card border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Screenshots reais da plataforma"
            className="flex flex-wrap items-center gap-1.5"
          >
            {SHOWCASE_SCREENS.map((screen, index) => {
              const Icon = screen.icon;
              const isActive = index === activeIndex;
              return (
                <button
                  key={screen.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveIndex(index)}
                  className={`min-h-[40px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    isActive
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{screen.tabLabel}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-bold flex items-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
            <span>Ampliar tela cheia</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center pt-1">
          <div className="lg:col-span-8">
            <button
              type="button"
              onClick={() => setIsLightboxOpen(true)}
              aria-label={`Ampliar imagem: ${activeScreen.title}`}
              className="group w-full rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-center p-2 sm:p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {activeScreen.isPortrait ? (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-app)] p-1.5 shadow-sm">
                  <img
                    src={activeScreen.src}
                    alt={activeScreen.alt}
                    loading="lazy"
                    className="max-h-[420px] w-auto object-contain rounded-xl block"
                  />
                </div>
              ) : (
                <img
                  src={activeScreen.src}
                  alt={activeScreen.alt}
                  loading="lazy"
                  className="w-full aspect-[16/10] object-cover object-top rounded-lg block transition-transform duration-300 group-hover:scale-[1.01]"
                />
              )}
            </button>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="space-y-2">
              <span className="font-mono text-[11px] font-bold text-[var(--accent)] uppercase tracking-wider">
                Tela {activeIndex + 1} de {SHOWCASE_SCREENS.length}
              </span>
              <h3 className="text-lg font-extrabold tracking-tight text-[var(--text-primary)] leading-snug">
                {activeScreen.title}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                {activeScreen.description}
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleSelectPrev}
                className="min-h-[40px] px-3.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-bold flex items-center gap-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Anterior</span>
              </button>
              <button
                type="button"
                onClick={handleSelectNext}
                className="min-h-[40px] px-3.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-bold flex items-center gap-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <span>Próxima</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox fullscreen */}
      {isLightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Visualização ampliada: ${activeScreen.title}`}
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[92vh] surface-card border border-[var(--border-subtle)] rounded-2xl overflow-hidden flex flex-col shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono text-[10px] font-bold text-[var(--accent)] uppercase tracking-wider">
                  Screenshot {activeIndex + 1} / {SHOWCASE_SCREENS.length}
                </div>
                <h4 className="text-sm font-extrabold text-[var(--text-primary)] truncate">
                  {activeScreen.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsLightboxOpen(false)}
                aria-label="Fechar visualização ampliada"
                className="min-h-[40px] min-w-[40px] px-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Fechar (Esc)</span>
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-black/95 p-3 sm:p-5 flex items-center justify-center">
              <img
                src={activeScreen.src}
                alt={activeScreen.alt}
                loading="lazy"
                className="max-h-[70vh] w-auto max-w-full object-contain rounded-lg"
              />
            </div>

            <div className="px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-[var(--text-secondary)] max-w-xl">
                {activeScreen.description}
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleSelectPrev}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-bold flex items-center gap-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Anterior</span>
                </button>
                <button
                  type="button"
                  onClick={handleSelectNext}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-bold flex items-center gap-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                >
                  <span>Próxima</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
