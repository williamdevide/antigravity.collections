/**
 * Utilitário puro para separar o Modo de Visualização ('consulta' | 'capas' | 'capas_total')
 * do Modo de Edição (isEditMode: boolean, sempre inicia false ao abrir o app).
 * Garante migração retrocompatível do localStorage antigo ('hq_collections_app_mode').
 */

export const DISPLAY_MODES = ['consulta', 'capas', 'capas_total'];
export const DISPLAY_MODE_STORAGE_KEY = 'hq_collections_display_mode';
export const LEGACY_APP_MODE_STORAGE_KEY = 'hq_collections_app_mode';

export function resolveInitialDisplayMode(storage = null) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store) return 'consulta';

  try {
    const saved = store.getItem(DISPLAY_MODE_STORAGE_KEY);
    if (DISPLAY_MODES.includes(saved)) {
      return saved;
    }

    // Migração retrocompatível: se o usuário estava em 'edicao', abre em 'consulta' (com isEditMode=false)
    const legacy = store.getItem(LEGACY_APP_MODE_STORAGE_KEY);
    if (legacy === 'capas' || legacy === 'capas_total' || legacy === 'consulta') {
      return legacy;
    }
    return 'consulta';
  } catch {
    return 'consulta';
  }
}

export function persistDisplayMode(mode, storage = null) {
  const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
  if (!store || !DISPLAY_MODES.includes(mode)) return;
  try {
    store.setItem(DISPLAY_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignora quota/privacidade restrita
  }
}
