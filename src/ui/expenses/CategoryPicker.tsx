import { StyleSheet, View } from 'react-native';

import type { Category } from '../../domain/categories/category';
import { AppText } from '../components/AppText';
import { CategoryBadge } from '../components/CategoryBadge';
import { PressableScale } from '../components/PressableScale';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';

interface CategoryPickerProps {
  categories: readonly Category[];
  selectedId: string | null;
  message?: string;
  onSelect: (id: string) => void;
}

export function CategoryPicker({ categories, selectedId, message, onSelect }: CategoryPickerProps) {
  const { palette } = useTheme();
  return (
    <View style={styles.section}>
      <View style={styles.titleRow}>
        <AppText variant="label">Categoría</AppText>
        {message && (
          <AppText variant="label" color="error" accessibilityLiveRegion="assertive">⚠ {message}</AppText>
        )}
      </View>
      <View accessibilityRole="radiogroup" style={styles.grid}>
        {categories.map(({ id, name, icon }) => {
          const selected = id === selectedId;
          return (
            <View key={id} style={styles.cell}>
              <PressableScale
                accessibilityRole="radio"
                accessibilityLabel={name}
                accessibilityState={{ checked: selected }}
                onPress={() => onSelect(id)}
                style={[
                  styles.option,
                  {
                    backgroundColor: selected ? palette.primaryContainer : palette.surface,
                    borderColor: selected ? palette.primary : 'transparent',
                    boxShadow: palette.shadow,
                  },
                ]}
              >
                <CategoryBadge icon={icon} size={32} />
                <AppText
                  variant="caption"
                  color={selected ? 'onPrimaryContainer' : 'onSurface'}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.2}
                  style={selected && styles.selectedText}
                >
                  {name}
                </AppText>
              </PressableScale>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -spacing.xs },
  cell: { width: '25%', padding: spacing.xs },
  option: {
    alignItems: 'center', gap: 2, minHeight: 64,
    paddingVertical: spacing.xs + 1, borderWidth: 2, borderRadius: radius.md,
  },
  selectedText: { fontWeight: '700' },
});
