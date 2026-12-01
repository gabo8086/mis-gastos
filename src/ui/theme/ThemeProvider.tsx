import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { palettes, type Palette, type ThemeVariant } from './palettes';

interface ThemeContextValue {
  variant: ThemeVariant;
  palette: Palette;
  setVariant: (variant: ThemeVariant) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [variant, setVariant] = useState<ThemeVariant>('blueWhite');
  const value = useMemo(() => ({ variant, palette: palettes[variant], setVariant }), [variant]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useTheme debe usarse dentro de ThemeProvider');
  }
  return value;
}
