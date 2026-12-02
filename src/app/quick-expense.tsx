import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { BackHandler, Platform, StyleSheet, ToastAndroid, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { startOfDay } from '../domain/dates/dates';
import { toNewExpense } from '../domain/expenses/expenseForm';
import { applyAmountKey, MAX_AMOUNT, type AmountKey } from '../domain/money/amountInput';
import { formatColones } from '../domain/money/formatColones';
import { AppText } from '../ui/components/AppText';
import { IconButton } from '../ui/components/IconButton';
import { PressableScale } from '../ui/components/PressableScale';
import { StateMessage } from '../ui/components/StateMessage';
import { AmountField } from '../ui/expenses/AmountField';
import { AmountKeypad } from '../ui/expenses/AmountKeypad';
import { useExpenses } from '../ui/expenses/ExpensesProvider';
import { useQuickCategory } from '../ui/expenses/queries';
import { useTheme } from '../ui/theme/ThemeProvider';
import { radius, spacing } from '../ui/theme/tokens';

/** Se abre desde el widget o el atajo del ícono: pide solo el monto y sale de la app. */
export default function QuickExpenseScreen() {
  const router = useRouter();
  const { palette } = useTheme();
  const { addExpense } = useExpenses();
  const quickCategory = useQuickCategory();
  const category = quickCategory.status === 'ready' ? quickCategory.data : null;

  const [amount, setAmount] = useState(0);
  const [message, setMessage] = useState<string>();
  const [saveFailed, setSaveFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  /** Deja la app en una pantalla normal, por si se abre después, y sale. */
  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
    BackHandler.exitApp();
  };

  const pressKey = (key: AmountKey) => {
    const result = applyAmountKey(amount, key);
    setAmount(result.amount);
    setMessage(result.limitReached ? `El máximo es ${formatColones(MAX_AMOUNT)}` : undefined);
  };

  const save = async () => {
    if (savingRef.current || !category) return;
    const now = Date.now();
    const expense = toNewExpense(
      { amount, categoryIds: [category.id], day: startOfDay(now), description: '' },
      now,
    );
    if (!expense) {
      setMessage('Escribe cuánto gastaste');
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setSaveFailed(false);
    try {
      await addExpense(expense);
      if (Platform.OS === 'android') {
        ToastAndroid.show(
          `Guardado: ${formatColones(amount)} en ${category.name}`,
          ToastAndroid.LONG,
        );
      }
      leave();
    } catch {
      savingRef.current = false;
      setSaving(false);
      setSaveFailed(true);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <IconButton glyph="✕" label="Cerrar sin guardar" onPress={leave} />
        <AppText variant="title" accessibilityRole="header">Gasto rápido</AppText>
      </View>

      {quickCategory.status === 'error' ? (
        <StateMessage
          icon="⚠️"
          title="No se pudo preparar el gasto"
          body="Tus gastos guardados no cambiaron."
          action={{ label: 'Intentar de nuevo', onPress: quickCategory.retry }}
        />
      ) : (
        <View style={styles.body}>
          <AmountField amount={amount} active message={message} />
          {category && (
            <AppText color="onSurfaceVariant" style={styles.detail}>
              Se guarda hoy en <AppText variant="bodyStrong">{category.name}</AppText>. Puedes
              completarlo después en la app.
            </AppText>
          )}
        </View>
      )}

      <View style={[styles.panel, { backgroundColor: palette.surface, boxShadow: palette.shadow }]}>
        {saveFailed && (
          <View style={[styles.banner, { backgroundColor: palette.errorContainer }]}>
            <AppText accessibilityLiveRegion="assertive">
              No se pudo guardar. El monto sigue aquí; intenta de nuevo.
            </AppText>
          </View>
        )}
        <AmountKeypad
          onKey={pressKey}
          onClear={() => {
            setAmount(0);
            setMessage(undefined);
          }}
        />
        <PressableScale
          accessibilityRole="button"
          accessibilityState={{ busy: saving, disabled: saving || !category }}
          disabled={saving || !category}
          onPress={save}
          style={[styles.save, { backgroundColor: palette.primary, opacity: saving ? 0.6 : 1 }]}
        >
          <AppText variant="heading" color="onPrimary">
            {saving ? 'Guardando…' : amount > 0 ? `Guardar ${formatColones(amount)}` : 'Guardar gasto'}
          </AppText>
        </PressableScale>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm,
  },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.lg, gap: spacing.md },
  detail: { textAlign: 'center' },
  banner: { borderRadius: radius.sm, padding: spacing.md },
  panel: {
    gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
  },
  save: {
    minHeight: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center',
  },
});
