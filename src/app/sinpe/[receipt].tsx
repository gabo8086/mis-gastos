import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatCategoryNames } from '../../domain/categories/category';
import { formsDiffer } from '../../domain/expenses/expenseEdit';
import { formatColones } from '../../domain/money/formatColones';
import { toSinpeExpense, toSinpeForm } from '../../domain/sinpe/sinpeExpense';
import { useSnackbar } from '../../ui/components/Snackbar';
import { StateMessage } from '../../ui/components/StateMessage';
import { ExpenseFormScreen, type SubmitExpense } from '../../ui/expenses/ExpenseFormScreen';
import { useExpenses } from '../../ui/expenses/ExpensesProvider';
import { useSinpeDraft, type SinpeDraft } from '../../ui/expenses/queries';

export default function AddSinpeScreen() {
  const { receipt } = useLocalSearchParams<{ receipt: string }>();
  const router = useRouter();
  const query = useSinpeDraft(receipt);

  if (query.status === 'loading') return null;
  if (query.status === 'error' || !query.data) {
    return (
      <SafeAreaView style={styles.message}>
        {query.status === 'error' ? (
          <StateMessage
            icon="⚠️"
            title="No se pudo abrir el SINPE"
            body="Sigue en la lista de pendientes."
            action={{ label: 'Intentar de nuevo', onPress: query.retry }}
          />
        ) : (
          <StateMessage
            icon="🔎"
            title="Este SINPE ya no está pendiente"
            body="Es posible que ya se haya agregado o descartado."
            action={{ label: 'Volver', onPress: () => router.back() }}
          />
        )}
      </SafeAreaView>
    );
  }
  return <AddSinpe draft={query.data} />;
}

function AddSinpe({ draft }: { draft: SinpeDraft }) {
  const showSnackbar = useSnackbar();
  const { addSinpeExpense } = useExpenses();
  const { detection } = draft;
  const [openedAt] = useState(() => Date.now());
  const [initial] = useState(() => toSinpeForm(detection, draft.categoryIds));

  const submit: SubmitExpense = async (expense, categories) => {
    await addSinpeExpense(detection.receipt, expense);
    showSnackbar({
      text: `Guardado: ${formatColones(expense.amount)} en ${formatCategoryNames(categories)}`,
    });
  };

  return (
    <ExpenseFormScreen
      title="Agregar SINPE"
      openedAt={openedAt}
      initial={initial}
      isDirty={(form) => formsDiffer(form, initial)}
      toExpense={(form, now) => toSinpeExpense(form, detection, now)}
      submitLabel={(amount) => (amount > 0 ? `Guardar ${formatColones(amount)}` : 'Guardar gasto')}
      onSubmit={submit}
    />
  );
}

const styles = StyleSheet.create({
  message: { flex: 1, justifyContent: 'center' },
});
