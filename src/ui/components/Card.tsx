import { StyleSheet, View, type ViewProps } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';

export function Card({ style, ...props }: ViewProps) {
  const { palette } = useTheme();
  return (
    <View
      {...props}
      style={[styles.card, { backgroundColor: palette.surface, boxShadow: palette.shadow }, style]}
    />
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: spacing.lg },
});
