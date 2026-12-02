import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Backup } from '../../domain/backup/backup';
import {
  describeAdditions, describeExpenses, shortDate, summarizeBackup,
} from '../../domain/backup/importPlan';
import { categoriesLabel, expensesLabel } from '../../domain/text/counts';
import { AppText } from '../components/AppText';
import { Dialog, DialogButton } from '../components/Dialog';
import { PressableScale } from '../components/PressableScale';
import type { ImportPreview } from '../expenses/ExpensesProvider';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, spacing } from '../theme/tokens';

interface ImportDialogProps {
  backup: Backup;
  preview: ImportPreview;
  onCombine: () => Promise<void>;
  onReplace: () => Promise<void>;
  /** Recibe el mensaje para mostrar cuando la importación terminó bien. */
  onDone: (message: string) => void;
  onClose: () => void;
}

const FAILED = 'No se pudo importar. Tus datos no cambiaron; intenta de nuevo.';

/**
 * Muestra qué trae el respaldo y deja combinar o reemplazar. Reemplazar borra los
 * gastos del teléfono, por eso pide una segunda confirmación si hay alguno.
 */
export function ImportDialog({
  backup, preview, onCombine, onReplace, onDone, onClose,
}: ImportDialogProps) {
  const { palette } = useTheme();
  const [confirmingReplace, setConfirmingReplace] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const now = Date.now();
  const summary = summarizeBackup(backup);
  const { plan, localExpenseCount } = preview;
  const additions = describeAdditions(plan);

  const run = async (task: () => Promise<void>, message: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      await task();
      onDone(message);
    } catch {
      busyRef.current = false;
      setBusy(false);
      setError(FAILED);
    }
  };

  const combine = () => run(onCombine, `Listo: se agregaron ${additions}.`);

  const replace = () =>
    run(onReplace, `Listo: ahora tienes ${expensesLabel(summary.expenseCount)} del respaldo.`);

  const errorText = error && (
    <AppText variant="label" color="error" accessibilityLiveRegion="assertive">⚠ {error}</AppText>
  );

  if (confirmingReplace) {
    // «Cancelar» queda donde estaba el botón anterior, por si hay un doble toque.
    return (
      <Dialog title="Confirma otra vez" onClose={onClose}>
        <AppText>
          Se borrarán tus {expensesLabel(localExpenseCount)} y tus categorías actuales, y quedará solo
          lo del respaldo. Esta acción no se puede deshacer.
        </AppText>
        {errorText}
        <View style={styles.actions}>
          <DialogButton
            label={busy ? 'Reemplazando…' : 'Reemplazar'}
            kind="danger"
            disabled={busy}
            onPress={replace}
          />
          <DialogButton label="Cancelar" onPress={onClose} />
        </View>
      </Dialog>
    );
  }

  const nothingToAdd = additions === '';
  let combineDetail = 'Todo lo del respaldo ya está en el teléfono.';
  if (!nothingToAdd) {
    combineDetail = `Se agregarán ${additions}.`;
    const skipped = plan.skippedExpenses;
    if (skipped > 0) {
      combineDetail += ` ${expensesLabel(skipped)} ya ${skipped === 1 ? 'estaba' : 'estaban'}.`;
    }
  }

  return (
    <Dialog title="¿Importar este respaldo?" onClose={onClose}>
      <View>
        <AppText variant="bodyStrong">{describeExpenses(summary, now)}</AppText>
        <AppText variant="caption" color="onSurfaceVariant">
          {categoriesLabel(summary.categoryCount)} · creado el{' '}
          {shortDate(Date.parse(backup.exportedAt), true)}
        </AppText>
      </View>
      <AppText>
        <AppText variant="bodyStrong">Combinar</AppText> agrega lo que falta, sin borrar ni
        duplicar. {combineDetail}
      </AppText>
      {errorText}
      <View style={styles.actions}>
        <DialogButton label="Cancelar" onPress={onClose} />
        <DialogButton
          label={busy ? 'Combinando…' : 'Combinar'}
          kind="filled"
          disabled={busy || nothingToAdd}
          onPress={combine}
        />
      </View>
      <PressableScale
        accessibilityRole="button"
        accessibilityHint="Borra los gastos del teléfono y deja solo los del respaldo"
        disabled={busy}
        onPress={() => {
          if (localExpenseCount > 0) {
            setError(null);
            setConfirmingReplace(true);
          } else {
            replace();
          }
        }}
        style={[styles.replace, { borderTopColor: palette.outline }]}
      >
        <AppText variant="label" color="error">Reemplazar todo</AppText>
        <AppText variant="caption" color="onSurfaceVariant">
          {localExpenseCount > 0
            ? `Borra tus ${expensesLabel(localExpenseCount)} y deja solo los del respaldo`
            : 'Deja las categorías y gastos del respaldo'}
        </AppText>
      </PressableScale>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  replace: {
    minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm,
  },
});
