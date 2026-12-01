export const THEME_VARIANTS = ['greenAmber', 'blueWhite', 'dark'] as const;

export type ThemeVariant = (typeof THEME_VARIANTS)[number];

export const DEFAULT_THEME_VARIANT: ThemeVariant = 'greenAmber';

/** Interpreta la preferencia guardada; si falta o no se reconoce, usa la inicial. */
export function parseThemeVariant(value: string | null): ThemeVariant {
  return THEME_VARIANTS.find((variant) => variant === value) ?? DEFAULT_THEME_VARIANT;
}
