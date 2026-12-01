import { useState } from 'react';

import { formatCategoryNames } from '../domain/categories/category';
import { startOfDay } from '../domain/dates/dates';
import { hasUnsavedInput, toNewExpense } from '../domain/expenses/expenseForm';
import { formatColones } from '../domain/money/formatColones';
import { useSnackbar } from '../ui/components/Snackbar';
import { ExpenseFormScreen, type SubmitExpense } from '../ui/expenses/ExpenseFormScreen';
import { useExpenses } from '../ui/expenses/ExpensesProvider';

export default function AddExpenseScreen() {
  const showSnackbar = useSnackbar();
  const { addExpense, removeExpense } = useExpenses();
  const [openedAt] = useState(() => Date.now());
  const [initial] = useState(() => ({
    amount: 0, categoryIds: [], day: startOfDay(openedAt), description: '',
  }));

  const undo = async (id: string) => {
    try {
      await removeExpense(id);
      showSnackbar({ text: 'Gasto eliminado' });
    } catch {
      showSnackbar({ text: 'No se pudo deshacer. El gasto sigue guardado.' });
    }
  };

  const submit: SubmitExpense = async (expense, categories) => {
    const id = await addExpense(expense);
    showSnackbar({
      text: `Guardado: ${formatColones(expense.amount)} en ${formatCategoryNames(categories)}`,
      action: { label: 'Deshacer', onPress: () => undo(id) },
    });
  };

  return (
    <ExpenseFormScreen
      title="Nuevo gasto"
      openedAt={openedAt}
      initial={initial}
      isDirty={hasUnsavedInput}
      toExpense={toNewExpense}
      submitLabel={(amount) => (amount > 0 ? `Guardar ${formatColones(amount)}` : 'Guardar gasto')}
      onSubmit={submit}
    />
  );
}
