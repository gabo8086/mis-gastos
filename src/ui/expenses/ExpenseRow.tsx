import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { formatCategoryNames } from '../../domain/categories/category';
import type { Expense } from '../../domain/expenses/expense';
import { formatColones } from '../../domain/money/formatColones';
import { AppText } from '../components/AppText';
import { CategoryPill } from '../components/CategoryPill';
import { PressableScale } from '../components/PressableScale';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, spacing } from '../theme/tokens';

interface ExpenseRowProps {
  expense: Expense;
  separated: boolean;
  /** Fecha corta; se omite si la lista ya está agrupada por día. */
  day?: string;
}

/** Fila de un gasto; al tocarla se abre para editarlo. */
export function ExpenseRow({ expense, separated, day }: ExpenseRowProps) {
  const router = useRouter();
  const { palette } = useTheme();
  const { id, categories, description, amount } = expense;
  const label = [formatColones(amount), description, formatCategoryNames(categories), day]
    .filter(Boolean)
    .join(', ');

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Abre el gasto para editarlo o eliminarlo"
      onPress={() => router.push({ pathname: '/expense/[id]', params: { id } })}
      style={[
        styles.row,
        separated && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.outline },
      ]}
    >
      <View style={styles.texts}>
        {description !== '' && (
          <AppText variant="bodyStrong" numberOfLines={2}>{description}</AppText>
        )}
        <View style={styles.pills}>
          {categories.map((category) => <CategoryPill key={category.id} name={category.name} />)}
        </View>
      </View>
      <View style={styles.amount}>
        <AppText variant="heading">{formatColones(amount)}</AppText>
        {day && <AppText variant="caption" color="onSurfaceVariant">{day}</AppText>}
      </View>
      <AppText variant="title" color="onSurfaceVariant" maxFontSizeMultiplier={1.2}>›</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    minHeight: MIN_TOUCH, paddingVertical: spacing.md,
  },
  texts: { flex: 1, gap: spacing.xs },
  amount: { alignItems: 'flex-end' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
