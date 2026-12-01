import { StyleSheet, View } from 'react-native';

import { formatDay } from '../../domain/dates/dates';
import type { Expense } from '../../domain/expenses/expense';
import type { DayGroup } from '../../domain/expenses/summary';
import { formatColones } from '../../domain/money/formatColones';
import { capitalizeFirst } from '../../domain/text/capitalizeFirst';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { CategoryPill } from '../components/CategoryPill';
import { useTheme } from '../theme/ThemeProvider';
import { spacing } from '../theme/tokens';

export function DayCard({ group, now }: { group: DayGroup<Expense>; now: number }) {
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <AppText variant="label">{capitalizeFirst(formatDay(group.day, now))}</AppText>
        <AppText variant="label" color="onSurfaceVariant">{formatColones(group.total)}</AppText>
      </View>
      <Card style={styles.card}>
        {group.expenses.map((expense, index) => (
          <ExpenseRow key={expense.id} expense={expense} separated={index > 0} />
        ))}
      </Card>
    </View>
  );
}

function ExpenseRow({ expense, separated }: { expense: Expense; separated: boolean }) {
  const { palette } = useTheme();
  const { categories, description, amount } = expense;
  return (
    <View
      accessible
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
          {categories.map(({ id, name }) => <CategoryPill key={id} name={name} />)}
        </View>
      </View>
      <AppText variant="heading">{formatColones(amount)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.xs,
  },
  card: { paddingVertical: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md },
  texts: { flex: 1, gap: spacing.xs },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
