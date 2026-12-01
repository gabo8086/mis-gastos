import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react';

import { loadThemeVariant, saveThemeVariant } from '../../data/preferences/themePreference';
import type { ThemeVariant } from '../../domain/theme/themeVariant';
import { palettes, type Palette } from './palettes';

interface ThemeContextValue {
  variant: ThemeVariant;
  palette: Palette;
  /** Aplica la paleta al instante; la promesa falla si no se pudo guardar. */
  setVariant: (variant: ThemeVariant) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

interface ThemeProviderProps {
  /** Paleta fija inicial; si falta, se lee la preferencia guardada. */
  initialVariant?: ThemeVariant;
  children: ReactNode;
}

/** Espera la preferencia guardada antes de mostrar, para no cambiar de color al abrir. */
export function ThemeProvider({ initialVariant, children }: ThemeProviderProps) {
  const [variant, setCurrent] = useState<ThemeVariant | null>(initialVariant ?? null);

  useEffect(() => {
    if (initialVariant) return;
    let active = true;
    loadThemeVariant().then((loaded) => { if (active) setCurrent(loaded); });
    return () => { active = false; };
  }, [initialVariant]);

  const setVariant = useCallback((next: ThemeVariant) => {
    setCurrent(next);
    return saveThemeVariant(next);
  }, []);

  const value = useMemo(
    () => variant && { variant, palette: palettes[variant], setVariant },
    [variant, setVariant],
  );

  if (!value) return null;
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme debe usarse dentro de ThemeProvider');
  }
  return value;
}
