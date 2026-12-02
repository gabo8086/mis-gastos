import Storage from 'expo-sqlite/kv-store';

import type { ScanCursor } from '../sinpe/scanSinpe';

const ENABLED_KEY = 'sinpe.enabled';
const CURSOR_KEY = 'sinpe.cursor';

/** Si no se puede leer, se considera desactivado. */
export async function loadSinpeEnabled(): Promise<boolean> {
  try {
    return (await Storage.getItemAsync(ENABLED_KEY)) === '1';
  } catch {
    return false;
  }
}

export function saveSinpeEnabled(enabled: boolean): Promise<void> {
  return Storage.setItemAsync(ENABLED_KEY, enabled ? '1' : '0');
}

/** Fija desde cuándo revisar, solo la primera vez que se activa. */
export async function initSinpeCursor(start: number): Promise<void> {
  if ((await Storage.getItemAsync(CURSOR_KEY)) === null) {
    await Storage.setItemAsync(CURSOR_KEY, String(start));
  }
}

export const sinpeCursor: ScanCursor = {
  /** Si falta, empieza ahora: nunca revisa todo el historial. */
  async load() {
    const stored = await Storage.getItemAsync(CURSOR_KEY);
    const value = stored === null ? NaN : Number(stored);
    return Number.isSafeInteger(value) ? value : Date.now();
  },
  save: (millis) => Storage.setItemAsync(CURSOR_KEY, String(millis)),
};
