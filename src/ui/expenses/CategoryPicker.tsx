import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Category } from '../../domain/categories/category';
import { visibleCategories } from '../../domain/categories/selection';
import { AppText } from '../components/AppText';
import { PressableScale } from '../components/PressableScale';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';

/** Cuántas se ven antes de «Ver todas», para no esconder la fecha y la nota. */
const COLLAPSED_LIMIT = 9;
const PILL_HEIGHT = 40;
const PILL_SLOP = (MIN_TOUCH - PILL_HEIGHT) / 2;

interface CategoryPickerProps {
  categories: readonly Category[];
  selectedIds: readonly string[];
  message?: string;
  onToggle: (id: string) => void;
  onCreate: () => void;
}

export function CategoryPicker({
  categories, selectedIds, message, onToggle, onCreate,
}: CategoryPickerProps) {
  const { palette } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const visible = expanded
    ? categories
    : visibleCategories(categories, selectedIds, COLLAPSED_LIMIT);
  const hiddenCount = categories.length - visible.length;

  return (
    <View style={styles.section}>
      <View style={styles.titleRow}>
        {message ? (
          <AppText variant="label" color="error" accessibilityLiveRegion="assertive" style={styles.title}>
            ⚠ {message}
          </AppText>
        ) : (
          <AppText variant="label" style={styles.title}>
            Categorías{' '}
            <AppText variant="caption" color="onSurfaceVariant">(puedes elegir varias)</AppText>
          </AppText>
        )}
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Crear categoría nueva"
          onPress={onCreate}
          style={styles.create}
        >
          <AppText variant="label" color="primary">+ Nueva</AppText>
        </PressableScale>
      </View>

      <View style={styles.pills}>
        {visible.map(({ id, name }) => {
          const selected = selectedIds.includes(id);
          return (
            <PressableScale
              key={id}
              accessibilityRole="checkbox"
              accessibilityLabel={name}
              accessibilityState={{ checked: selected }}
              hitSlop={{ top: PILL_SLOP, bottom: PILL_SLOP }}
              onPress={() => onToggle(id)}
              style={[
                styles.pill,
                {
                  backgroundColor: selected ? palette.primary : palette.secondaryContainer,
                  borderColor: selected ? palette.primary : palette.secondaryContainer,
                },
              ]}
            >
              <AppText
                variant="label"
                color={selected ? 'onPrimary' : 'onSecondaryContainer'}
                numberOfLines={1}
              >
                {name}
              </AppText>
            </PressableScale>
          );
        })}
        {hiddenCount > 0 && (
          <PressableScale
            accessibilityRole="button"
            hitSlop={{ top: PILL_SLOP, bottom: PILL_SLOP }}
            onPress={() => setExpanded(true)}
            style={[styles.pill, { borderColor: palette.outline }]}
          >
            <AppText variant="label" color="onSurfaceVariant">Ver todas (+{hiddenCount})</AppText>
          </PressableScale>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flex: 1 },
  create: { minHeight: PILL_HEIGHT, justifyContent: 'center', paddingLeft: spacing.md },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pill: {
    minHeight: PILL_HEIGHT, justifyContent: 'center', paddingHorizontal: spacing.lg,
    borderWidth: 1, borderRadius: radius.full, maxWidth: '100%',
  },
});
