import React from 'react';
import {
  Menu,
  Eye,
  ScanEye,
  LayoutGrid,
  Pencil,
  Check,
  Image as ImageIcon,
  Cloud,
  HardDrive,
  ChevronDown
} from 'lucide-react';
import { APP_NAME, APP_VERSION } from '../version';
import AppLogo from './AppLogo';

const VIEW_MODES = [
  { id: 'consulta', label: 'Lista', title: 'Modo Lista com dezenas e bolinhas', icon: Eye },
  { id: 'capas', label: 'Capas', title: 'Modo Galeria de últimas capas', icon: ScanEye },
  { id: 'capas_total', label: 'Grade', title: 'Modo Grade Total com todas as capas', icon: LayoutGrid }
];

export default function HeaderBar({
  currentUser,
  displayMode,
  onChangeDisplayMode,
  isEditMode,
  onToggleEditMode,
  coverStats,
  isScrapingActive,
  onOpenCoverSearch,
  onOpenDrawer,
  connectionStatus,
  totalComics,
  totalIssuesOwned
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        {/* Marca + Menu Lateral */}
        <button
          type="button"
          onClick={onOpenDrawer}
          className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer hover:opacity-90 transition min-h-[40px]"
          title="Abrir menu lateral"
          aria-label="Abrir menu lateral"
        >
          <div className="relative shrink-0">
            <AppLogo size="sm" displayMode={displayMode} isEditMode={isEditMode} />
            <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)]">
              <Menu className="w-2.5 h-2.5" />
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-[var(--text-primary)] truncate flex items-center gap-1">
                <span>{APP_NAME}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent)] transition" />
              </h1>
              <span className="hidden sm:inline-block text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--accent)] border border-[var(--border-subtle)]">
                v{APP_VERSION}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] truncate leading-none mt-0.5">
              {currentUser?.displayName
                ? currentUser.displayName
                : currentUser?.email
                  ? currentUser.email.split('@')[0]
                  : 'Acervo local'}
            </p>
          </div>
        </button>

        {/* Controles Centrais: Segmented Control (3 Modos) + Toggle Editar Independente */}
        <div className="flex items-center gap-2 order-3 sm:order-2 w-full sm:w-auto justify-between sm:justify-center">
          <div
            role="group"
            aria-label="Modos de visualização"
            className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] gap-0.5"
          >
            {VIEW_MODES.map((m) => {
              const Icon = m.icon;
              const active = displayMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeDisplayMode(m.id)}
                  aria-pressed={active}
                  title={m.title}
                  className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-[var(--accent)]' : ''}`} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleEditMode}
            aria-pressed={isEditMode}
            title={isEditMode ? 'Sair do Modo Edição' : 'Ativar Modo Edição (funciona nos 3 modos)'}
            className={`min-h-[42px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition active:scale-95 shrink-0 ${
              isEditMode
                ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-sm'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            {isEditMode ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : <Pencil className="w-3.5 h-3.5" />}
            <span>{isEditMode ? 'Editando' : 'Editar'}</span>
          </button>
        </div>

        {/* Direita: Progresso de Capas + Status Conexão */}
        <div className="flex items-center gap-2 order-2 sm:order-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCoverSearch}
            className="min-h-[40px] flex items-center gap-1.5 px-2.5 rounded-xl text-xs bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] transition"
            title={`Capas fixadas: ${coverStats.percentage}% (${coverStats.fixedCount}/${coverStats.totalIssues})`}
            aria-label="Status da busca de capas"
          >
            <ImageIcon className={`w-3.5 h-3.5 text-[var(--accent)] shrink-0 ${isScrapingActive ? 'animate-pulse' : ''}`} />
            <span className="font-mono font-bold text-[11px]">{coverStats.percentage}%</span>
          </button>

          <div className="hidden md:flex flex-col items-end text-right border-l border-[var(--border-subtle)] pl-2.5">
            <span className={`flex items-center gap-1 text-[11px] font-semibold ${
              connectionStatus.status === 'connected' ? 'text-[var(--status-success)]' : 'text-[var(--accent)]'
            }`}>
              {connectionStatus.status === 'connected' ? <Cloud className="w-3 h-3" /> : <HardDrive className="w-3 h-3" />}
              <span>{connectionStatus.status === 'connected' ? 'Nuvem' : 'Local'}</span>
            </span>
            <span className="text-[10px] font-mono text-[var(--text-secondary)]">
              {totalComics} HQs • {totalIssuesOwned} ed.
            </span>
          </div>
        </div>
      </div>

      {/* Faixa discreta quando o Modo Edição está ativo */}
      {isEditMode && (
        <div className="border-t border-[var(--accent)]/30 bg-[var(--accent)]/10 px-3 sm:px-5 py-1.5">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-[var(--text-primary)]">
              Modo edição ativo — toque em edições para alternar Tenho, Lido e Desejo, ou arraste cards para reordenar.
            </span>
            <button
              type="button"
              onClick={onToggleEditMode}
              className="font-bold text-[var(--accent)] hover:underline shrink-0"
            >
              Concluir
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
