import { describe, it, expect } from 'vitest';
import {
  resolveInitialDisplayMode,
  persistDisplayMode,
  DISPLAY_MODE_STORAGE_KEY,
  LEGACY_APP_MODE_STORAGE_KEY
} from '../utils/displayMode.js';
import { isValidHexColor, MILKFED_THEMES } from '../components/SettingsModal.jsx';
import { COMIC_TYPES, PUBLISHERS } from '../utils/comicTaxonomy.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v))
  };
}

describe('displayMode desassociado de isEditMode & temas Milkfed', () => {
  it('migra valor legado "edicao" para "consulta" (evitando abrir em modo edição)', () => {
    const store = createMemoryStorage({ [LEGACY_APP_MODE_STORAGE_KEY]: 'edicao' });
    expect(resolveInitialDisplayMode(store)).toBe('consulta');
  });

  it('preserva modos válidos de visualização legados e novos', () => {
    expect(resolveInitialDisplayMode(createMemoryStorage({ [LEGACY_APP_MODE_STORAGE_KEY]: 'capas' }))).toBe('capas');
    expect(resolveInitialDisplayMode(createMemoryStorage({ [LEGACY_APP_MODE_STORAGE_KEY]: 'capas_total' }))).toBe('capas_total');

    const store = createMemoryStorage();
    persistDisplayMode('capas_total', store);
    expect(store.getItem(DISPLAY_MODE_STORAGE_KEY)).toBe('capas_total');
    expect(resolveInitialDisplayMode(store)).toBe('capas_total');
  });

  it('ignora tentativa de salvar "edicao" em displayMode', () => {
    const store = createMemoryStorage({ [DISPLAY_MODE_STORAGE_KEY]: 'capas' });
    persistDisplayMode('edicao', store);
    expect(store.getItem(DISPLAY_MODE_STORAGE_KEY)).toBe('capas');
  });

  it('expõe exatamente os 4 temas oficiais Milkfed e valida hex', () => {
    expect(MILKFED_THEMES.map(t => t.id)).toEqual(['dark', 'graphite', 'light', 'sepia']);
    expect(isValidHexColor('#FF6B00')).toBe(true);
    expect(isValidHexColor('red')).toBe(false);
    expect(isValidHexColor('#fff')).toBe(false);
  });

  it('mantém tipos/editoras legados e adiciona catálogo brasileiro e mangás', () => {
    expect(COMIC_TYPES).toEqual(expect.arrayContaining(['Mensal', 'Especial', 'Minissérie', 'Coleção', 'Mangá', 'Encadernado', 'Omnibus', 'Box', 'One-Shot']));
    expect(PUBLISHERS).toEqual(expect.arrayContaining(['Marvel', 'DC', 'Vertigo', 'Crossover', 'Outras', 'Panini', 'Panini Mangás', 'JBC', 'NewPOP', 'Mythos', 'Pipoca & Nanquim', 'DarkSide', 'Comix Zone', 'Devir', 'Conrad', 'Abril', 'MSP']));
  });
});
