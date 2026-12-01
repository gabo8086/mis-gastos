import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatCategoryNames } from '../../domain/categories/category';
import type { Expense } from '../../domain/expenses/expense';
import { formatColones } from '../../domain/money/formatColones';
import { AppText } from '../components/AppText';
import { Dialog, DialogButton } from '../components/Dialog';
import { spacing } from '../theme/tokens';

interface DeleteExpenseDialogProps {
  expense: Expense;
  onDelete: () => Promise<void>;
  onClose: () => void;
}

/**
 * Pide dos confirmaciones. En la segunda, «Cancelar» queda donde estaba el botón
 * de continuar, para que un doble toque accidental no elimine el gasto.
 */
export function DeleteExpenseDialog({ expense, onDelete, onClose }: DeleteExpenseDialogProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [deleting, setDeleting] = useState(false);
  const [failed, setFailed] = useState(false);
  const deletingRef = useRef(false);

  const confirm = async () => {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    setFailed(false);
    try {
      await onDelete();
    } catch {
      deletingRef.current = false;
      setDeleting(false);
      setFailed(true);
    }
  };

  const details = `${formatColones(expense.amount)} en ${formatCategoryNames(expense.categories)}`;

  if (step === 1) {
    return (
      <Dialog title="¿Eliminar este gasto?" onClose={onClose}>
        <AppText variant="bodyStrong">{details}</AppText>
        {expense.description !== '' && (
          <AppText color="onSurfaceVariant">{expense.description}</AppText>
        )}
        <View style={styles.actions}>
          <DialogButton label="Cancelar" onPress={onClose} />
          <DialogButton label="Sí, eliminar" kind="danger" onPress={() => setStep(2)} />
        </View>
      </Dialog>
    );
  }

  return (
    <Dialog title="Confirma otra vez" onClose={onClose}>
      <AppText>
        Se eliminará {details}. Esta acción no se puede deshacer.
      </AppText>
      {failed && (
        <AppText variant="label" color="error" accessibilityLiveRegion="assertive">
          ⚠ No se pudo eliminar. El gasto sigue guardado; intenta de nuevo.
        </AppText>
      )}
      <View style={styles.actions}>
        <DialogButton
          label={deleting ? 'Eliminando…' : 'Eliminar'}
          kind="danger"
          disabled={deleting}
          onPress={confirm}
        />
        <DialogButton label="Cancelar" onPress={onClose} />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
});
