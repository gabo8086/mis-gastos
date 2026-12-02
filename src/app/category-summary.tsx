import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isSameMonth, monthOf } from '../domain/dates/dates';
import { summarizeByCategory } from '../domain/expenses/categorySummary';
import { formatColones } from '../domain/money/formatColones';
import { expensesLabel } from '../domain/text/counts';
import { AppText } from '../ui/components/AppText';
import { Card } from '../ui/components/Card';
import { IconButton } from '../ui/components/IconButton';
import { StateMessage } from '../ui/components/StateMessage';
import { useMonthExpenses } from '../ui/expenses/queries';
import { CategoryTotalRow } from '../ui/home/CategoryTotalRow';
import { EmptyMonth } from '../ui/home/EmptyMonth';
import { MonthSwitcher } from '../ui/home/MonthSwitcher';
import { OVERLAP_NOTE } from '../ui/home/TopCategories';
import { spacing } from '../ui/theme/tokens';

export default function CategorySummaryScreen() {
  const router = useRouter();
  const query = useMonthExpenses();

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <IconButton glyph="‹" glyphSize={36} label="Volver" onPress={() => router.back()} />
        <AppText variant="title" accessibilityRole="header">Por categoría</AppText>
      </View>
      <View style={styles.month}>
        <MonthSwitcher />
      </View>
      {query.status === 'error' && (
        <StateMessage
          icon="⚠️"
          title="No se pudieron cargar tus gastos"
          body="Siguen guardados en el teléfono."
          action={{ label: 'Intentar de nuevo', onPress: query.retry }}
        />
      )}
      {query.status === 'ready' && (
        <Summary
          expenses={query.data.expenses}
          isCurrentMonth={isSameMonth(query.data.month, monthOf(Date.now()))}
        />
      )}
    </SafeAreaView>
  );
}

type Expenses = Parameters<typeof summarizeByCategory>[0];

function Summary({ expenses, isCurrentMonth }: { expenses: Expenses; isCurrentMonth: boolean }) {
  const { monthTotal, categories, overlaps } = summarizeByCategory(expenses);
  if (expenses.length === 0) {
    return (
      <View style={styles.content}>
        <EmptyMonth isCurrent={isCurrentMonth} />
      </View>
    );
  }

  return (
    <FlatList
      data={categories}
      keyExtractor={({ category }) => category.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={
        <AppText color="onSurfaceVariant" style={styles.total}>
          Total del mes: <AppText variant="bodyStrong">{formatColones(monthTotal)}</AppText> en{' '}
          {expensesLabel(expenses.length)}
        </AppText>
      }
      renderItem={({ item }) => (
        <Card style={styles.card}>
          <CategoryTotalRow item={item} separated={false} />
        </Card>
      )}
      ItemSeparatorComponent={() => <View style={styles.gap} />}
      ListFooterComponent={
        overlaps ? (
          <AppText variant="caption" color="onSurfaceVariant" style={styles.note}>
            {OVERLAP_NOTE} Por eso las categorías pueden sumar más que el total.
          </AppText>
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
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  total: { paddingHorizontal: spacing.xs, paddingBottom: spacing.md },
  card: { paddingVertical: spacing.xs },
  gap: { height: spacing.sm },
  note: { paddingHorizontal: spacing.xs, paddingTop: spacing.md },
});
