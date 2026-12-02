import { StyleSheet, View } from 'react-native';

import { formatShare, type CategoryTotal } from '../../domain/expenses/categorySummary';
import { formatColones } from '../../domain/money/formatColones';
import { expensesLabel } from '../../domain/text/counts';
import { AppText } from '../components/AppText';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';

interface CategoryTotalRowProps {
  item: CategoryTotal;
  separated: boolean;
}

/** Nombre, monto y una barra con la parte del total del mes. */
export function CategoryTotalRow({ item, separated }: CategoryTotalRowProps) {
  const { palette } = useTheme();
  const { category, total, count, share } = item;
  const detail = `${expensesLabel(count)} · ${formatShare(share)} del mes`;

  return (
    <View
      accessible
      accessibilityLabel={`${category.name}, ${formatColones(total)}, ${detail}`}
      style={[
        styles.row,
        separated && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.outline },
      ]}
    >
      <View style={styles.line}>
        <AppText variant="bodyStrong" numberOfLines={1} style={styles.name}>{category.name}</AppText>
        <AppText variant="heading">{formatColones(total)}</AppText>
      </View>
      <View style={[styles.track, { backgroundColor: palette.surfaceVariant }]}>
        <View
          style={[
            styles.fill,
            { backgroundColor: palette.primary, width: `${Math.min(share, 1) * 100}%` },
          ]}
        />
      </View>
      <AppText variant="caption" color="onSurfaceVariant">{detail}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingVertical: spacing.md, gap: spacing.xs },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  name: { flex: 1 },
  track: { height: 8, borderRadius: radius.full, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.full },
});
