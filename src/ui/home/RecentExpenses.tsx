import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { formatShortDay } from '../../domain/dates/shortDay';
import type { Expense } from '../../domain/expenses/expense';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { OutlineButton } from '../components/OutlineButton';
import { ExpenseRow } from '../expenses/ExpenseRow';
import { spacing } from '../theme/tokens';

const RECENT_COUNT = 3;

interface RecentExpensesProps {
  /** Del más reciente al más antiguo. */
  expenses: readonly Expense[];
  now: number;
}

/** Los últimos gastos del mes; el resto se abre aparte para no alargar el inicio. */
export function RecentExpenses({ expenses, now }: RecentExpensesProps) {
  const router = useRouter();
  const hiddenCount = expenses.length - RECENT_COUNT;

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <AppText variant="heading" accessibilityRole="header">Últimos gastos</AppText>
        <AppText variant="caption" color="onSurfaceVariant">Toca uno para editarlo</AppText>
      </View>
      <Card style={styles.card}>
        {expenses.slice(0, RECENT_COUNT).map((expense, index) => (
          <ExpenseRow
            key={expense.id}
            expense={expense}
            separated={index > 0}
            day={formatShortDay(expense.dateMillis, now)}
          />
        ))}
      </Card>
      {hiddenCount > 0 && (
        <OutlineButton label={`Ver más (${hiddenCount})`} onPress={() => router.push('/expenses')} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  card: { paddingVertical: spacing.xs },
});
