import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';
import { AppText } from './AppText';

/** Nombre de categoría en un óvalo, solo para mostrar. */
export function CategoryPill({ name }: { name: string }) {
  const { palette } = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: palette.secondaryContainer }]}>
      <AppText variant="caption" color="onSecondaryContainer" numberOfLines={1}>{name}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: 2 },
});
