import type { ThemeVariant } from '../../domain/theme/themeVariant';

export interface Palette {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  background: string;
  surface: string;
  surfaceVariant: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  error: string;
  onError: string;
  errorContainer: string;
  /** Fondo de la tarjeta destacada; `hero` es el color de respaldo del degradado. */
  hero: string;
  heroGradient: string;
  onHero: string;
  /** Fondo y texto de los avisos flotantes. */
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  shadow: string;
}

const greenAmber: Palette = {
  primary: '#2E7D32',
  onPrimary: '#FFFFFF',
  primaryContainer: '#A5D6A7',
  onPrimaryContainer: '#002106',
  secondary: '#FF8F00',
  onSecondary: '#000000',
  secondaryContainer: '#FFE0B2',
  onSecondaryContainer: '#2A1800',
  background: '#F7FAF5',
  surface: '#FFFFFF',
  surfaceVariant: '#E8EFE4',
  onSurface: '#1A1C19',
  onSurfaceVariant: '#4A5147',
  outline: '#C3CCBE',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  hero: '#2E7D32',
  heroGradient: 'linear-gradient(135deg, #1B5E20 0%, #2E7D32 60%, #43803A 100%)',
  onHero: '#FFFFFF',
  inverseSurface: '#2F312D',
  inverseOnSurface: '#F0F1EB',
  inversePrimary: '#FFB95C',
  shadow: '0px 2px 10px rgba(26, 60, 28, 0.10)',
};

const blueWhite: Palette = {
  primary: '#0D47A1',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D6E3FF',
  onPrimaryContainer: '#001A41',
  secondary: '#1976D2',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#E3EEFF',
  onSecondaryContainer: '#001B3D',
  background: '#F3F6FC',
  surface: '#FFFFFF',
  surfaceVariant: '#EFF2F7',
  onSurface: '#191C20',
  onSurfaceVariant: '#454B57',
  outline: '#C2CAD8',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  hero: '#0D47A1',
  heroGradient: 'linear-gradient(135deg, #0A3680 0%, #0D47A1 55%, #1767BD 100%)',
  onHero: '#FFFFFF',
  inverseSurface: '#2D3137',
  inverseOnSurface: '#EFF0F7',
  inversePrimary: '#9CC5FF',
  shadow: '0px 2px 10px rgba(13, 50, 110, 0.10)',
};

/** Versión oscura de la familia azul. */
const dark: Palette = {
  primary: '#9CC5FF',
  onPrimary: '#00305F',
  primaryContainer: '#00458A',
  onPrimaryContainer: '#D6E3FF',
  secondary: '#9FCAFF',
  onSecondary: '#00315B',
  secondaryContainer: '#104881',
  onSecondaryContainer: '#D6E3FF',
  background: '#111318',
  surface: '#1B1E24',
  surfaceVariant: '#2A2F38',
  onSurface: '#E2E2E6',
  onSurfaceVariant: '#B4BAC6',
  outline: '#3B424D',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#5C1512',
  hero: '#00458A',
  heroGradient: 'linear-gradient(135deg, #00305F 0%, #00458A 60%, #10569F 100%)',
  onHero: '#E3EDFF',
  inverseSurface: '#E2E2E6',
  inverseOnSurface: '#2D3137',
  inversePrimary: '#0D47A1',
  shadow: '0px 2px 10px rgba(0, 0, 0, 0.45)',
};

export const palettes: Record<ThemeVariant, Palette> = { greenAmber, blueWhite, dark };

export const themeLabels: Record<ThemeVariant, string> = {
  greenAmber: 'Verde y Ámbar',
  blueWhite: 'Azul y Blanco',
  dark: 'Oscuro',
};
