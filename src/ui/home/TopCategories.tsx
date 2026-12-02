import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { summarizeByCategory } from '../../domain/expenses/categorySummary';
import type { Expense } from '../../domain/expenses/expense';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { OutlineButton } from '../components/OutlineButton';
import { spacing } from '../theme/tokens';
import { CategoryTotalRow } from './CategoryTotalRow';

const TOP_COUNT = 3;

export const OVERLAP_NOTE = 'Un gasto con varias categorías cuenta completo en cada una.';

/** Las categorías con más gasto del mes; el resto se abre aparte. */
export function TopCategories({ expenses }: { expenses: readonly Expense[] }) {
  const router = useRouter();
  const { categories, overlaps } = summarizeByCategory(expenses);
  const hiddenCount = categories.length - TOP_COUNT;

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <AppText variant="heading" accessibilityRole="header">Por categoría</AppText>
        {overlaps && <AppText variant="caption" color="onSurfaceVariant">Pueden sumar más que el total</AppText>}
      </View>
      <Card style={styles.card}>
        {categories.slice(0, TOP_COUNT).map((item, index) => (
          <CategoryTotalRow key={item.category.id} item={item} separated={index > 0} />
        ))}
      </Card>
      {hiddenCount > 0 && (
        <OutlineButton
          label={`Ver todas (${hiddenCount} más)`}
          onPress={() => router.push('/category-summary')}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: spacing.sm, paddingHorizontal: spacing.xs,
  },
  card: { paddingVertical: spacing.xs },
});
