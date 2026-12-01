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
}

export type ThemeVariant = 'greenAmber' | 'blueWhite' | 'dark';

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
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceVariant: '#EFF2F7',
  onSurface: '#191C20',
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
  surface: '#15171C',
  surfaceVariant: '#20242B',
  onSurface: '#E2E2E6',
};

export const palettes: Record<ThemeVariant, Palette> = { greenAmber, blueWhite, dark };

export const themeLabels: Record<ThemeVariant, string> = {
  greenAmber: 'Verde y Ámbar',
  blueWhite: 'Azul y Blanco',
  dark: 'Oscuro',
};
