import React, { useEffect } from 'react';
import {
  X,
  User,
  Settings,
  Mic,
  Image as ImageIcon,
  LogOut,
  ChevronRight,
  Cloud,
  Database,
  Info,
  Scale,
  BarChart3,
  Crown,
  Download,
  Upload,
  ScanBarcode,
  Share2
} from 'lucide-react';
import { APP_NAME, APP_VERSION } from '../version';
import AppLogo from './AppLogo';

export default function DrawerMenu({
  isOpen,
  onClose,
  currentUser,
  coverStats,
  missingMetadataCount = 0,
  onOpenProfile,
  onOpenSettings,
  onOpenVoice,
  onOpenCoverSearch,
  onOpenMissingData,
  onOpenStats,
  onOpenPlans,
  onOpenImport,
  onOpenBatchIsbn,
  onOpenShare,
  onOpenAbout,
  onOpenLegal,
  canInstallPwa = false,
  onInstallPwa,
  onLogout
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const userInitial = currentUser?.displayName
    ? currentUser.displayName.charAt(0).toUpperCase()
    : currentUser?.email
      ? currentUser.email.charAt(0).toUpperCase()
      : 'U';

  const userEmail = currentUser?.email || 'Modo visitante local';
  const userName = currentUser?.displayName || (currentUser?.email ? currentUser.email.split('@')[0] : 'Visitante');

  const navItems = [
    {
      label: 'Meu Perfil',
      desc: 'Conta, backup JSON/CSV e LGPD',
      icon: User,
      onClick: onOpenProfile
    },
    {
      label: 'Entrada por Voz',
      desc: 'Cadastre HQs falando em português',
      icon: Mic,
      onClick: onOpenVoice
    },
    {
      label: 'Status de Capas',
      desc: 'Curadoria e progresso de imagens',
      icon: ImageIcon,
      badge: `${coverStats?.percentage || 0}%`,
      onClick: onOpenCoverSearch
    },
    {
      label: 'Completar Faltantes',
      desc: 'Preencher campos vazios e sinopses',
      icon: Database,
      badge: missingMetadataCount > 0 ? `${missingMetadataCount}` : null,
      onClick: onOpenMissingData
    },
    {
      label: 'Importar Coleção',
      desc: 'JSON/CSV com mesclagem segura',
      icon: Upload,
      onClick: onOpenImport
    },
    {
      label: 'Scanner em Lote',
      desc: 'Modo pilha de gibis (ISBN/ISSN)',
      icon: ScanBarcode,
      onClick: onOpenBatchIsbn
    },
    {
      label: 'Compartilhar Estante',
      desc: 'Link público LGPD ou Card PNG',
      icon: Share2,
      onClick: onOpenShare
    },
    {
      label: 'Estatísticas & Finanças',
      desc: 'Valor do acervo (R$), leitura e wishlist',
      icon: BarChart3,
      onClick: onOpenStats
    },
    {
      label: 'Plano & Assinatura',
      desc: 'Free vs Pro (Pix/Cartão via Asaas)',
      icon: Crown,
      onClick: onOpenPlans
    },
    ...(canInstallPwa && onInstallPwa ? [{
      label: 'Instalar App (PWA)',
      desc: 'Acesso rápido offline na tela inicial',
      icon: Download,
      onClick: onInstallPwa
    }] : []),
    {
      label: 'Configurações',
      desc: 'Temas Milkfed, densidade e vibração',
      icon: Settings,
      onClick: onOpenSettings
    },
    {
      label: 'Sobre o App',
      desc: 'Milkfed Devs && Reqs Lords',
      icon: Info,
      onClick: onOpenAbout
    },
    {
      label: 'Termos & Privacidade',
      desc: 'LGPD e direitos do usuário',
      icon: Scale,
      onClick: onOpenLegal
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      <aside className="relative w-80 max-w-[85vw] bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] p-5 shadow-2xl flex flex-col justify-between z-10 overflow-y-auto">
        <div className="space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-2.5">
              <AppLogo size="sm" />
              <div>
                <h3 className="text-sm font-extrabold text-[var(--text-primary)]">{APP_NAME}</h3>
                <span className="text-[10px] text-[var(--accent)] font-mono font-semibold">v{APP_VERSION}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar menu"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Card do usuário */}
          <div className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl p-3.5 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[var(--accent)] text-white font-black text-lg flex items-center justify-center shrink-0">
              {currentUser?.photoURL ? (
                <img src={currentUser.photoURL} alt={userName} className="w-full h-full rounded-xl object-cover" />
              ) : (
                userInitial
              )}
            </div>
            <div className="overflow-hidden min-w-0 flex-1">
              <h4 className="text-xs font-bold text-[var(--text-primary)] truncate">{userName}</h4>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">{userEmail}</p>
              <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--status-success)]">
                <Cloud className="w-3 h-3" />
                <span>{currentUser ? 'Sincronizado' : 'Local'}</span>
              </span>
            </div>
          </div>

          {/* Navegação unificada sem excesso de cores */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              if (!item.onClick) return null;
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => { onClose(); item.onClick(); }}
                  className="w-full min-h-[48px] flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-left transition group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-[var(--text-primary)] truncate">{item.label}</span>
                        {item.badge && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[var(--accent)]/15 text-[var(--accent)]">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-[var(--text-secondary)] block truncate">{item.desc}</span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent)] shrink-0 transition" />
                </button>
              );
            })}
          </nav>
        </div>

        {/* Rodapé institucional Milkfed */}
        <div className="border-t border-[var(--border-subtle)] pt-4 mt-6 space-y-3">
          {currentUser && (
            <button
              type="button"
              onClick={() => { onClose(); onLogout(); }}
              className="w-full min-h-[42px] px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-500 text-xs font-bold flex items-center justify-center gap-2 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Sair da Conta</span>
            </button>
          )}
          <p className="text-center text-[10px] text-[var(--text-muted)] font-mono">
            Milkfed Devs &amp;&amp; Reqs Lords
          </p>
        </div>
      </aside>
    </div>
  );
}
