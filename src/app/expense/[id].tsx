import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatCategoryNames } from '../../domain/categories/category';
import type { Expense } from '../../domain/expenses/expense';
import {
  hasChanges, toEditedExpense, toExpenseForm, toNewExpenseValues,
} from '../../domain/expenses/expenseEdit';
import { formatColones } from '../../domain/money/formatColones';
import { AppText } from '../../ui/components/AppText';
import { PressableScale } from '../../ui/components/PressableScale';
import { useSnackbar } from '../../ui/components/Snackbar';
import { StateMessage } from '../../ui/components/StateMessage';
import { DeleteExpenseDialog } from '../../ui/expenses/DeleteExpenseDialog';
import { ExpenseFormScreen, type SubmitExpense } from '../../ui/expenses/ExpenseFormScreen';
import { useExpenses } from '../../ui/expenses/ExpensesProvider';
import { useExpense } from '../../ui/expenses/queries';
import { MIN_TOUCH, spacing } from '../../ui/theme/tokens';

export default function EditExpenseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const query = useExpense(id);

  if (query.status === 'loading') return null;
  if (query.status === 'error' || !query.data) {
    return (
      <SafeAreaView style={styles.message}>
        {query.status === 'error' ? (
          <StateMessage
            icon="⚠️"
            title="No se pudo abrir el gasto"
            body="Sigue guardado en el teléfono."
            action={{ label: 'Intentar de nuevo', onPress: query.retry }}
          />
        ) : (
          <StateMessage
            icon="🔎"
            title="Este gasto ya no existe"
            body="Es posible que se haya eliminado."
            action={{ label: 'Volver al inicio', onPress: () => router.dismissTo('/') }}
          />
        )}
      </SafeAreaView>
    );
  }
  return <EditExpense expense={query.data} />;
}

function EditExpense({ expense }: { expense: Expense }) {
  const showSnackbar = useSnackbar();
  const { editExpense, removeExpense } = useExpenses();
  const [openedAt] = useState(() => Date.now());
  const [initial] = useState(() => toExpenseForm(expense));
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const undo = async () => {
    try {
      await editExpense(expense.id, toNewExpenseValues(expense));
      showSnackbar({ text: 'Cambios deshechos' });
    } catch {
      showSnackbar({ text: 'No se pudo deshacer. Los cambios siguen guardados.' });
    }
  };

  const submit: SubmitExpense = async (edited, categories, form) => {
    if (!hasChanges(form, expense)) return;
    await editExpense(expense.id, edited);
    showSnackbar({
      text: `Actualizado: ${formatColones(edited.amount)} en ${formatCategoryNames(categories)}`,
      action: { label: 'Deshacer', onPress: undo },
    });
  };

  const remove = async () => {
    await removeExpense(expense.id);
    setConfirmingDelete(false);
    setDeleted(true);
    showSnackbar({ text: `Gasto eliminado: ${formatColones(expense.amount)}` });
  };

  return (
    <>
      <ExpenseFormScreen
        title="Editar gasto"
        openedAt={openedAt}
        initial={initial}
        isDirty={(form) => hasChanges(form, expense)}
        toExpense={(form, now) => toEditedExpense(form, expense, now)}
        submitLabel={() => 'Guardar cambios'}
        onSubmit={submit}
        closing={deleted}
        headerAction={
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Eliminar gasto"
            onPress={() => setConfirmingDelete(true)}
            style={styles.delete}
          >
            <AppText variant="label" color="error">Eliminar</AppText>
          </PressableScale>
        }
      />
      {confirmingDelete && (
        <DeleteExpenseDialog
          expense={expense}
          onDelete={remove}
          onClose={() => setConfirmingDelete(false)}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  message: { flex: 1, justifyContent: 'center' },
  delete: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: spacing.md },
});
