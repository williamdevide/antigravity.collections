import React, { useEffect, useState } from 'react';
import {
  Eye,
  ScanEye,
  LayoutGrid,
  Pencil,
  Info,
  Check
} from 'lucide-react';

const DISPLAY_MODE_OPTIONS = [
  { id: 'lista', label: 'Lista', icon: Eye },
  { id: 'capas', label: 'Capas', icon: ScanEye },
  { id: 'grade', label: 'Grade', icon: LayoutGrid }
];

const MILKFED_THEME_OPTIONS = [
  { id: 'dark', label: 'Dark', fullName: 'Dark (Padrão)', dot: '#0F1117', ring: '#FF6B00' },
  { id: 'graphite', label: 'Grafite', fullName: 'Grafite Titânio', dot: '#262C36', ring: '#FFE600' },
  { id: 'light', label: 'Light', fullName: 'Light (Claro)', dot: '#FFFFFF', ring: '#C2410C' },
  { id: 'sepia', label: 'Bege', fullName: 'Bege Conforto', dot: '#F5EFEB', ring: '#B45309' }
];

const STAGE_ORDER = ['none', 'owned', 'read', 'wishlist'];

const STAGE_META = {
  none: {
    label: 'Falta',
    shortLabel: 'Falta',
    ringColor: 'var(--border-subtle)'
  },
  owned: {
    label: 'Tenho',
    shortLabel: 'Tenho',
    ringColor: '#F59E0B'
  },
  read: {
    label: 'Lido',
    shortLabel: 'Lido',
    ringColor: '#0EA5E9'
  },
  wishlist: {
    label: 'Desejo',
    shortLabel: 'Desejo',
    ringColor: '#E11D48'
  }
};

const INITIAL_ISSUES = [
  { number: 1, label: '01', arc: 'Armas de Sangue', stage: 'read', accentStripe: '#DC2626' },
  { number: 2, label: '02', arc: 'Rastro de Aço', stage: 'read', accentStripe: '#B91C1C' },
  { number: 3, label: '03', arc: 'Frio no Norte', stage: 'read', accentStripe: '#0369A1' },
  { number: 4, label: '04', arc: 'Wendigo', stage: 'owned', accentStripe: '#0F766E' },
  { number: 5, label: '05', arc: 'Fúria Ancestral', stage: 'owned', accentStripe: '#C2410C' },
  { number: 6, label: '06', arc: 'Adamantium', stage: 'wishlist', accentStripe: '#BE123C' },
  { number: 7, label: '07', arc: 'Exílio', stage: 'none', accentStripe: '#334155' },
  { number: 8, label: '08', arc: 'Guerra Fria', stage: 'none', accentStripe: '#475569' },
  { number: 9, label: '09', arc: 'Confronto', stage: 'none', accentStripe: '#991B1B' },
  { number: 10, label: '10', arc: 'Acerto Final', stage: 'none', accentStripe: '#1E293B' }
];

function getNextStage(current) {
  const idx = STAGE_ORDER.indexOf(current);
  if (idx === -1) return 'owned';
  return STAGE_ORDER[(idx + 1) % STAGE_ORDER.length];
}

function getIssuePillClasses(stage) {
  switch (stage) {
    case 'read':
      return 'bg-amber-400 text-slate-950 border-2 border-sky-500 shadow-sm';
    case 'owned':
      return 'bg-amber-400 text-slate-950 border border-amber-500 shadow-sm';
    case 'wishlist':
      return 'bg-rose-500/15 text-[var(--text-primary)] border-2 border-rose-500';
    default:
      return 'bg-[var(--bg-surface)] text-[var(--text-muted)] border border-[var(--border-subtle)] hover:border-[var(--text-secondary)]';
  }
}

function getCoverBorderClasses(stage) {
  switch (stage) {
    case 'read':
      return 'border-2 border-sky-500';
    case 'owned':
      return 'border-2 border-amber-500';
    case 'wishlist':
      return 'border-2 border-rose-500';
    default:
      return 'border border-[var(--border-subtle)]';
  }
}

function getStageBadgeClasses(stage) {
  switch (stage) {
    case 'read':
      return 'bg-sky-600 text-white';
    case 'owned':
      return 'bg-amber-400 text-slate-950';
    case 'wishlist':
      return 'bg-rose-600 text-white';
    default:
      return 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]';
  }
}

export default function InteractiveHeroDemo() {
  const [displayMode, setDisplayMode] = useState('lista');
  const [isEditMode, setIsEditMode] = useState(false);
  const [issues, setIssues] = useState(INITIAL_ISSUES);
  const [lockedHintVisible, setLockedHintVisible] = useState(false);
  const [activeTheme, setActiveTheme] = useState(() => {
    if (typeof document === 'undefined') return 'dark';
    const current = document.documentElement.getAttribute('data-theme');
    return MILKFED_THEME_OPTIONS.some((t) => t.id === current) ? current : 'dark';
  });

  useEffect(() => {
    if (!lockedHintVisible) return undefined;
    const timer = window.setTimeout(() => {
      setLockedHintVisible(false);
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [lockedHintVisible]);

  const handleSelectTheme = (themeId) => {
    setActiveTheme(themeId);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', themeId);
    }
  };

  const handleIssueClick = (issueNumber) => {
    if (!isEditMode) {
      setLockedHintVisible(true);
      return;
    }
    setLockedHintVisible(false);
    setIssues((prev) =>
      prev.map((item) =>
        item.number === issueNumber ? { ...item, stage: getNextStage(item.stage) } : item
      )
    );
  };

  const acquiredCount = issues.filter((i) => i.stage === 'owned' || i.stage === 'read').length;
  const readCount = issues.filter((i) => i.stage === 'read').length;
  const wishlistCount = issues.filter((i) => i.stage === 'wishlist').length;
  const progressPct = Math.round((acquiredCount / issues.length) * 100);

  return (
    <div
      className="surface-card border border-[var(--border-subtle)] rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm"
      aria-label="Demonstração interativa do HQ Collections"
    >
      {/* Topo editorial: 3 modos + toggle Editar independente */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
        <div
          role="tablist"
          aria-label="Modos de visualização"
          className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] gap-0.5"
        >
          {DISPLAY_MODE_OPTIONS.map((mode) => {
            const Icon = mode.icon;
            const isActive = displayMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setDisplayMode(mode.id)}
                className={`min-h-[40px] px-2.5 sm:px-3 rounded-lg text-[11px] font-bold flex items-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  isActive
                    ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}
                  aria-hidden="true"
                />
                <span>{mode.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-pressed={isEditMode}
          onClick={() => {
            const next = !isEditMode;
            setIsEditMode(next);
            if (next) setLockedHintVisible(false);
          }}
          className={`min-h-[40px] px-3 rounded-xl text-[11px] font-bold flex items-center gap-1.5 border focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
            isEditMode
              ? 'bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white border-[var(--accent)]'
              : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border-[var(--border-subtle)]'
          }`}
        >
          <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isEditMode ? 'Editando' : 'Editar'}</span>
        </button>
      </div>

      {/* Cabeçalho da série demonstrativa */}
      <div className="p-3.5 sm:p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-extrabold text-[var(--text-primary)] tracking-tight">
                Wolverine (2025)
              </h3>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-700 text-white">
                Marvel
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Panini Comics Brasil • Mensal em andamento
            </p>
          </div>

          <div className="text-right shrink-0">
            <div className="text-xs font-mono font-bold text-[var(--text-primary)]" aria-live="polite">
              {acquiredCount}/10 adquiridas
            </div>
            <div className="text-[10px] font-mono text-[var(--text-muted)]">
              {readCount} lidas • {wishlistCount} desejo
            </div>
          </div>
        </div>

        {/* Barra de progresso limpa */}
        <div className="h-1.5 w-full rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
            aria-hidden="true"
          />
        </div>

        {/* Modo Lista */}
        {displayMode === 'lista' && (
          <div className="grid grid-cols-5 gap-2" role="group" aria-label="Edições de Wolverine (2025)">
            {issues.map((issue) => (
              <button
                key={issue.number}
                type="button"
                onClick={() => handleIssueClick(issue.number)}
                title={`#${issue.label} — ${issue.arc} (${STAGE_META[issue.stage].label})`}
                aria-label={`Edição ${issue.label}, estado ${STAGE_META[issue.stage].label}${
                  isEditMode ? '. Clique para avançar o estado.' : '. Ative Editar para alterar.'
                }`}
                className={`min-h-[42px] rounded-xl font-mono text-xs font-bold flex flex-col items-center justify-center transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${getIssuePillClasses(
                  issue.stage
                )}`}
              >
                <span className="leading-none">#{issue.label}</span>
                <span className="text-[9px] font-sans font-semibold leading-tight mt-0.5 opacity-90">
                  {STAGE_META[issue.stage].shortLabel}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Modo Capas */}
        {displayMode === 'capas' && (
          <div
            className="grid grid-cols-2 sm:grid-cols-5 gap-2"
            role="group"
            aria-label="Capas de Wolverine (2025)"
          >
            {issues.map((issue) => (
              <button
                key={issue.number}
                type="button"
                onClick={() => handleIssueClick(issue.number)}
                aria-label={`Capa edição ${issue.label}, estado ${STAGE_META[issue.stage].label}`}
                className={`group min-h-[112px] rounded-xl bg-[var(--bg-surface)] p-2 flex flex-col justify-between text-left transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${getCoverBorderClasses(
                  issue.stage
                )}`}
              >
                <div className="space-y-1.5">
                  <div
                    className="h-1.5 w-full rounded-full"
                    style={{ backgroundColor: issue.accentStripe }}
                    aria-hidden="true"
                  />
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold text-[var(--text-primary)]">
                      #{issue.label}
                    </span>
                    <span className="text-[9px] font-mono text-[var(--text-muted)]">2025</span>
                  </div>
                  <div className="text-[10px] font-bold leading-snug text-[var(--text-primary)] line-clamp-2">
                    {issue.arc}
                  </div>
                </div>
                <span
                  className={`inline-flex items-center justify-center w-full py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide ${getStageBadgeClasses(
                    issue.stage
                  )}`}
                >
                  {STAGE_META[issue.stage].shortLabel}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Modo Grade */}
        {displayMode === 'grade' && (
          <div
            className="grid grid-cols-5 gap-1.5"
            role="group"
            aria-label="Grade compacta de capas de Wolverine (2025)"
          >
            {issues.map((issue) => (
              <button
                key={issue.number}
                type="button"
                onClick={() => handleIssueClick(issue.number)}
                title={`#${issue.label} — ${issue.arc} (${STAGE_META[issue.stage].label})`}
                aria-label={`Grade edição ${issue.label}, estado ${STAGE_META[issue.stage].label}`}
                className={`relative aspect-[2/3] min-h-[64px] rounded-lg bg-[var(--bg-surface)] overflow-hidden flex flex-col justify-between p-1.5 text-left transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${getCoverBorderClasses(
                  issue.stage
                )}`}
              >
                <div
                  className="absolute inset-x-0 top-0 h-8 opacity-90"
                  style={{ backgroundColor: issue.accentStripe }}
                  aria-hidden="true"
                />
                <span className="relative z-10 font-mono text-[10px] font-extrabold text-white drop-shadow-sm">
                  #{issue.label}
                </span>
                <div className="relative z-10 flex items-center justify-between gap-1 pt-2">
                  <span className="text-[8px] font-bold uppercase tracking-tight text-[var(--text-secondary)] truncate">
                    WLV
                  </span>
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                    style={{
                      backgroundColor:
                        issue.stage === 'none' ? 'var(--bg-elevated)' : STAGE_META[issue.stage].ringColor
                    }}
                    aria-hidden="true"
                  />
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Dica discreta de segurança / instrução de edição */}
        <div
          aria-live="polite"
          className={`min-h-[28px] px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center gap-1.5 ${
            lockedHintVisible
              ? 'border-accent-soft bg-accent-soft text-[var(--text-primary)] font-medium'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
          }`}
        >
          <Info
            className={`w-3.5 h-3.5 shrink-0 ${lockedHintVisible || isEditMode ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}
            aria-hidden="true"
          />
          {isEditMode ? (
            <span>
              Clique em qualquer edição para ciclar: <strong className="text-[var(--text-primary)]">Falta → Tenho → Lido → Desejo</strong>.
            </span>
          ) : (
            <span>Ative &ldquo;Editar&rdquo; para alterar edições sem cliques acidentais.</span>
          )}
        </div>
      </div>

      {/* Legenda dos 4 estágios */}
      <div className="grid grid-cols-4 gap-1.5 text-[10px]">
        <div className="px-2 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[var(--text-secondary)] truncate">Falta</span>
        </div>
        <div className="px-2 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-amber-500 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[var(--text-secondary)] truncate">Tenho</span>
        </div>
        <div className="px-2 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-sky-500 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[var(--text-secondary)] truncate">Lido</span>
        </div>
        <div className="px-2 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500/20 border-2 border-rose-500 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[var(--text-secondary)] truncate">Desejo</span>
        </div>
      </div>

      {/* Seletor compacto dos 4 temas oficiais Milkfed */}
      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[var(--text-secondary)]">
            Teste os 4 temas ao vivo na página
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            {MILKFED_THEME_OPTIONS.find((t) => t.id === activeTheme)?.fullName}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Temas oficiais Milkfed">
          {MILKFED_THEME_OPTIONS.map((theme) => {
            const isActive = activeTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectTheme(theme.id)}
                title={`Aplicar tema ${theme.fullName}`}
                className={`min-h-[40px] px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  isActive
                    ? 'border-[var(--accent)] bg-accent-soft text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0 border"
                  style={{ backgroundColor: theme.dot, borderColor: theme.ring }}
                  aria-hidden="true"
                />
                <span className="truncate">{theme.label}</span>
                {isActive && <Check className="w-3 h-3 text-[var(--accent)] shrink-0 hidden sm:block" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
