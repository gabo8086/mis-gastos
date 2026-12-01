import Storage from 'expo-sqlite/kv-store';

import { parseThemeVariant, type ThemeVariant } from '../../domain/theme/themeVariant';

const THEME_KEY = 'themeVariant';

/** Si la preferencia no se puede leer, usa la paleta inicial. */
export async function loadThemeVariant(): Promise<ThemeVariant> {
  try {
    return parseThemeVariant(await Storage.getItemAsync(THEME_KEY));
  } catch {
    return parseThemeVariant(null);
  }
}

export function saveThemeVariant(variant: ThemeVariant): Promise<void> {
  return Storage.setItemAsync(THEME_KEY, variant);
}
