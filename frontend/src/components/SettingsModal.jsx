import React, { useEffect, useState } from 'react';
import {
  X,
  Settings,
  Check,
  RotateCcw,
  Save,
  Sliders,
  Smartphone,
  Sun,
  Moon,
  BookOpen,
  Contrast
} from 'lucide-react';

/**
 * 4 Temas Oficiais — Milkfed Devs && Reqs Lords (wdk-milkfed)
 * Regra de contraste obrigatória:
 *   - Escuros (dark, graphite): letras e objetos claros
 *   - Claros (light, sepia): letras e objetos fortes (WCAG AAA)
 */
export const MILKFED_THEMES = [
  {
    id: 'dark',
    name: 'Dark (Padrão)',
    description: 'Fundo profundo com texto claro e acento laranja Milkfed.',
    icon: Moon,
    swatches: ['#0F1117', '#161922', '#FF6B00', '#F0F4F8'],
    colors: {
      viewModeBg: '#0F1117',
      editModeBg: '#161922',
      coversModeBg: '#0F1117',
      fullCoversModeBg: '#12151E'
    }
  },
  {
    id: 'graphite',
    name: 'Grafite Titânio',
    description: 'Dark suave com contraste confortável para longas sessões.',
    icon: Contrast,
    swatches: ['#1E232B', '#262C36', '#FF6B00', '#FFE600'],
    colors: {
      viewModeBg: '#1E232B',
      editModeBg: '#262C36',
      coversModeBg: '#1E232B',
      fullCoversModeBg: '#222832'
    }
  },
  {
    id: 'light',
    name: 'Light (Claro)',
    description: 'Interface clara com letras e bordas fortes de alto contraste.',
    icon: Sun,
    swatches: ['#F4F6F9', '#FFFFFF', '#111827', '#C2410C'],
    colors: {
      viewModeBg: '#F4F6F9',
      editModeBg: '#E9ECEF',
      coversModeBg: '#F4F6F9',
      fullCoversModeBg: '#EDF0F4'
    }
  },
  {
    id: 'sepia',
    name: 'Bege Conforto',
    description: 'Tom papel quente para leitura descansada com texto escuro forte.',
    icon: BookOpen,
    swatches: ['#F5EFEB', '#FAF6F1', '#2C2420', '#C2410C'],
    colors: {
      viewModeBg: '#F5EFEB',
      editModeBg: '#EDE4DC',
      coversModeBg: '#F5EFEB',
      fullCoversModeBg: '#F0E8E1'
    }
  }
];

export const COLOR_PRESETS = MILKFED_THEMES;

export const DEFAULT_USER_SETTINGS = {
  theme: 'dark',
  viewModeBg: '#0F1117',
  editModeBg: '#161922',
  coversModeBg: '#0F1117',
  fullCoversModeBg: '#12151E',
  density: 'normal',
  hapticFeedback: true
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function isValidHexColor(val) {
  return HEX_COLOR_RE.test(String(val || '').trim());
}

export default function SettingsModal({
  isOpen,
  onClose,
  currentSettings,
  onSaveSettings
}) {
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_USER_SETTINGS,
    ...(currentSettings || {})
  }));
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSettings({
        ...DEFAULT_USER_SETTINGS,
        ...(currentSettings || {})
      });
    }
  }, [isOpen, currentSettings]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelectTheme = (themeObj) => {
    setSettings(prev => ({
      ...prev,
      theme: themeObj.id,
      ...themeObj.colors
    }));
  };

  const handleResetDefaults = () => {
    setSettings(DEFAULT_USER_SETTINGS);
  };

  const handleSave = () => {
    const safeSettings = {
      ...settings,
      theme: MILKFED_THEMES.some(t => t.id === settings.theme) ? settings.theme : 'dark',
      viewModeBg: isValidHexColor(settings.viewModeBg) ? settings.viewModeBg : DEFAULT_USER_SETTINGS.viewModeBg,
      editModeBg: isValidHexColor(settings.editModeBg) ? settings.editModeBg : DEFAULT_USER_SETTINGS.editModeBg,
      coversModeBg: isValidHexColor(settings.coversModeBg) ? settings.coversModeBg : DEFAULT_USER_SETTINGS.coversModeBg,
      fullCoversModeBg: isValidHexColor(settings.fullCoversModeBg) ? settings.fullCoversModeBg : DEFAULT_USER_SETTINGS.fullCoversModeBg
    };
    onSaveSettings(safeSettings);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="surface-card border border-[var(--border-subtle)] w-full max-w-lg rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent)]/15 border border-[var(--accent)]/40 flex items-center justify-center text-[var(--accent)]">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">Configurações</h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Temas de alto contraste, densidade e resposta tátil</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. 4 Temas Oficiais Milkfed */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[var(--text-primary)]">
              Temas Visuais (Contraste Verificado)
            </label>
            <span className="text-[10px] font-mono text-[var(--text-muted)]">4 opções</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {MILKFED_THEMES.map((themeObj) => {
              const isSelected = (settings.theme || 'dark') === themeObj.id;
              const Icon = themeObj.icon;
              return (
                <button
                  key={themeObj.id}
                  type="button"
                  onClick={() => handleSelectTheme(themeObj)}
                  className={`p-3.5 rounded-xl border text-left transition ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>{themeObj.name}</span>
                    </span>
                    {isSelected && (
                      <span className="w-4 h-4 rounded-full bg-[var(--accent)] text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] leading-snug mb-2.5">
                    {themeObj.description}
                  </p>
                  <div className="flex items-center gap-1.5">
                    {themeObj.swatches.map((hex) => (
                      <span
                        key={hex}
                        className="w-5 h-5 rounded-md border border-black/20"
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Densidade e Feedback Tátil (agora realmente aplicados no app!) */}
        <div className="space-y-3 bg-[var(--bg-elevated)] p-4 rounded-xl border border-[var(--border-subtle)]">
          <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Densidade e Resposta</span>
          </label>

          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'compact', label: 'Compacto' },
              { id: 'normal', label: 'Normal' },
              { id: 'relaxed', label: 'Amplo' }
            ].map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSettings(prev => ({ ...prev, density: item.id }))}
                className={`min-h-[40px] rounded-lg text-xs font-bold border transition ${
                  settings.density === item.id
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <label className="flex items-center justify-between pt-1 cursor-pointer gap-3">
            <span className="text-xs text-[var(--text-primary)] flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              <span>Feedback tátil (vibração em toques)</span>
            </span>
            <input
              type="checkbox"
              checked={Boolean(settings.hapticFeedback)}
              onChange={(e) => setSettings(prev => ({ ...prev, hapticFeedback: e.target.checked }))}
              className="w-4 h-4 rounded accent-[var(--accent)] cursor-pointer"
            />
          </label>
        </div>

        {/* Rodapé */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-semibold transition flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Padrão</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-semibold transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[42px] px-5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition flex items-center gap-1.5"
            >
              {savedSuccess ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              <span>{savedSuccess ? 'Salvo' : 'Salvar'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
