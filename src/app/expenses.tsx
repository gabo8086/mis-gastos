import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isSameMonth, monthOf } from '../domain/dates/dates';
import type { Expense } from '../domain/expenses/expense';
import { countExpenses, takeDays } from '../domain/expenses/paging';
import { groupByDay } from '../domain/expenses/summary';
import { AppText } from '../ui/components/AppText';
import { IconButton } from '../ui/components/IconButton';
import { OutlineButton } from '../ui/components/OutlineButton';
import { SnackbarHost } from '../ui/components/Snackbar';
import { StateMessage } from '../ui/components/StateMessage';
import { useMonthExpenses } from '../ui/expenses/queries';
import { DayCard } from '../ui/home/DayCard';
import { EmptyMonth } from '../ui/home/EmptyMonth';
import { MonthSwitcher } from '../ui/home/MonthSwitcher';
import { spacing } from '../ui/theme/tokens';

const PAGE_SIZE = 10;

export default function ExpensesScreen() {
  const router = useRouter();
  const query = useMonthExpenses();

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <IconButton glyph="‹" glyphSize={36} label="Volver" onPress={() => router.back()} />
        <AppText variant="title" accessibilityRole="header">Gastos del mes</AppText>
      </View>
      <View style={styles.month}>
        <MonthSwitcher />
      </View>
      <View style={styles.screen}>
        {query.status === 'error' && (
          <StateMessage
            icon="⚠️"
            title="No se pudieron cargar tus gastos"
            body="Siguen guardados en el teléfono."
            action={{ label: 'Intentar de nuevo', onPress: query.retry }}
          />
        )}
        {query.status === 'ready' && (
          <ExpenseList
            key={`${query.data.month.year}-${query.data.month.month}`}
            expenses={query.data.expenses}
            isCurrentMonth={isSameMonth(query.data.month, monthOf(Date.now()))}
          />
        )}
        <SnackbarHost />
      </View>
    </SafeAreaView>
  );
}

interface ExpenseListProps {
  expenses: readonly Expense[];
  isCurrentMonth: boolean;
}

/** Muestra los gastos por tandas para evitar un desplazamiento largo. */
function ExpenseList({ expenses, isCurrentMonth }: ExpenseListProps) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const now = Date.now();
  const visible = takeDays(groupByDay(expenses), limit);
  const shownCount = countExpenses(visible);
  const hiddenCount = expenses.length - shownCount;

  return (
    <FlatList
      data={visible}
      keyExtractor={(group) => String(group.day)}
      renderItem={({ item }) => <DayCard group={item} now={now} />}
      contentContainerStyle={styles.list}
      ListEmptyComponent={<EmptyMonth isCurrent={isCurrentMonth} />}
      ListFooterComponent={
        hiddenCount > 0 ? (
          <OutlineButton
            label={`Ver más (${hiddenCount})`}
            onPress={() => setLimit(shownCount + PAGE_SIZE)}
          />
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm,
  },
  month: { paddingHorizontal: spacing.lg },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg },
});
