import { StyleSheet, Text, type TextProps } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import type { Palette } from '../theme/palettes';

type Variant = 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'label' | 'caption';
type TextColor = Exclude<keyof Palette, 'heroGradient' | 'shadow'>;

interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: TextColor;
}

export function AppText({ variant = 'body', color = 'onSurface', style, ...props }: AppTextProps) {
  const { palette } = useTheme();
  return <Text {...props} style={[styles[variant], { color: palette[color] }, style]} />;
}

const styles = StyleSheet.create({
  display: { fontSize: 40, lineHeight: 48, fontWeight: '800', letterSpacing: -0.5 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  heading: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18 },
});
