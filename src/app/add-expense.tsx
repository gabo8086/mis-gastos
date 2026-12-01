import { usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  Alert, Keyboard, KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatCategoryNames, type Category } from '../domain/categories/category';
import { toggleCategory } from '../domain/categories/selection';
import { startOfDay } from '../domain/dates/dates';
import {
  hasUnsavedInput, MAX_DESCRIPTION_LENGTH, toNewExpense, validateExpenseForm, type ExpenseForm,
} from '../domain/expenses/expenseForm';
import { applyAmountKey, MAX_AMOUNT, type AmountKey } from '../domain/money/amountInput';
import { formatColones } from '../domain/money/formatColones';
import { AppText } from '../ui/components/AppText';
import { IconButton } from '../ui/components/IconButton';
import { PressableScale } from '../ui/components/PressableScale';
import { useSnackbar } from '../ui/components/Snackbar';
import { AmountField } from '../ui/expenses/AmountField';
import { AmountKeypad } from '../ui/expenses/AmountKeypad';
import { CategoryPicker } from '../ui/expenses/CategoryPicker';
import { DayPicker } from '../ui/expenses/DayPicker';
import { useExpenses } from '../ui/expenses/ExpensesProvider';
import { NewCategoryDialog } from '../ui/expenses/NewCategoryDialog';
import { useCategories } from '../ui/expenses/queries';
import { useTheme } from '../ui/theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../ui/theme/tokens';

export default function AddExpenseScreen() {
  const router = useRouter();
  const { palette } = useTheme();
  const showSnackbar = useSnackbar();
  const { addExpense, removeExpense, addCategory } = useExpenses();
  const categories = useCategories();

  const [openedAt] = useState(() => Date.now());
  const [form, setForm] = useState<ExpenseForm>({
    amount: 0, categoryIds: [], day: startOfDay(openedAt), description: '',
  });
  const [limitReached, setLimitReached] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [finished, setFinished] = useState(false);
  const savingRef = useRef(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const errors = showErrors ? validateExpenseForm(form) : {};
  const limitMessage = limitReached ? `El máximo es ${formatColones(MAX_AMOUNT)}` : undefined;
  const update = (changes: Partial<ExpenseForm>) => setForm((current) => ({ ...current, ...changes }));

  usePreventRemove(!finished && hasUnsavedInput(form), ({ repeat }) => {
    Alert.alert('¿Descartar este gasto?', 'Lo que escribiste no se ha guardado.', [
      { text: 'Seguir editando', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          setFinished(true);
          repeat();
        },
      },
    ]);
  });

  const pressKey = (key: AmountKey) => {
    const result = applyAmountKey(form.amount, key);
    update({ amount: result.amount });
    setLimitReached(result.limitReached);
  };

  const clearAmount = () => {
    update({ amount: 0 });
    setLimitReached(false);
  };

  const toggle = (id: string) =>
    setForm((current) => ({ ...current, categoryIds: toggleCategory(current.categoryIds, id) }));

  const createCategory = async (name: string) => {
    const id = await addCategory(name);
    toggle(id);
  };

  const undo = async (id: string) => {
    try {
      await removeExpense(id);
      showSnackbar({ text: 'Gasto eliminado' });
    } catch {
      showSnackbar({ text: 'No se pudo deshacer. El gasto sigue guardado.' });
    }
  };

  const save = async () => {
    if (savingRef.current) return;
    const expense = toNewExpense(form, Date.now());
    if (!expense || categories.status !== 'ready') {
      setShowErrors(true);
      scrollRef.current?.scrollTo({ y: 0 });
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setSaveFailed(false);
    try {
      const id = await addExpense(expense);
      const names = formatCategoryNames(selectedCategories(categories.data, expense.categoryIds));
      showSnackbar({
        text: `Guardado: ${formatColones(expense.amount)} en ${names}`,
        action: { label: 'Deshacer', onPress: () => undo(id) },
      });
      setFinished(true);
    } catch {
      savingRef.current = false;
      setSaving(false);
      setSaveFailed(true);
    }
  };

  // Tras guardar, sale cuando el aviso de cambios sin guardar ya está desactivado.
  const leaveAfterSave = finished && saving;
  useEffect(() => {
    if (leaveAfterSave) router.back();
  }, [leaveAfterSave, router]);

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <View style={styles.header}>
          <IconButton glyph="✕" label="Cerrar sin guardar" onPress={() => router.back()} />
          <AppText variant="title" accessibilityRole="header">Nuevo gasto</AppText>
        </View>

        <View style={styles.amount}>
          <AmountField
            amount={form.amount}
            active={!editingNote}
            message={limitMessage ?? errors.amount}
            onPress={Keyboard.dismiss}
          />
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.screen}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {categories.status === 'ready' && (
            <CategoryPicker
              categories={categories.data}
              selectedIds={form.categoryIds}
              message={errors.categories}
              onToggle={toggle}
              onCreate={() => setCreatingCategory(true)}
            />
          )}
          {categories.status === 'error' && (
            <View style={[styles.banner, { backgroundColor: palette.errorContainer }]}>
              <AppText style={styles.bannerText}>No se pudieron cargar las categorías.</AppText>
              <PressableScale accessibilityRole="button" onPress={categories.retry} style={styles.retry}>
                <AppText variant="label" color="error">Reintentar</AppText>
              </PressableScale>
            </View>
          )}

          <DayPicker day={form.day} now={openedAt} onSelect={(day) => update({ day })} />

          <View style={styles.note}>
            <AppText variant="label">Nota</AppText>
            <TextInput
              value={form.description}
              onChangeText={(description) => update({ description })}
              onFocus={() => setEditingNote(true)}
              onBlur={() => setEditingNote(false)}
              placeholder="Opcional. Ej.: almuerzo familiar"
              placeholderTextColor={palette.onSurfaceVariant}
              accessibilityLabel="Nota, opcional"
              maxLength={MAX_DESCRIPTION_LENGTH}
              returnKeyType="done"
              style={[
                styles.input,
                {
                  color: palette.onSurface,
                  backgroundColor: palette.surface,
                  borderColor: editingNote ? palette.primary : palette.outline,
                },
              ]}
            />
          </View>
        </ScrollView>

        <View style={[styles.panel, { backgroundColor: palette.surface, boxShadow: palette.shadow }]}>
          {saveFailed && (
            <View style={[styles.banner, { backgroundColor: palette.errorContainer }]}>
              <AppText accessibilityLiveRegion="assertive" style={styles.bannerText}>
                No se pudo guardar. Lo que escribiste sigue aquí; intenta de nuevo.
              </AppText>
            </View>
          )}
          {!editingNote && <AmountKeypad onKey={pressKey} onClear={clearAmount} />}
          <PressableScale
            accessibilityRole="button"
            accessibilityState={{ busy: saving, disabled: saving }}
            disabled={saving}
            onPress={save}
            style={[styles.save, { backgroundColor: palette.primary, opacity: saving ? 0.6 : 1 }]}
          >
            <AppText variant="heading" color="onPrimary">
              {saving
                ? 'Guardando…'
                : form.amount > 0
                  ? `Guardar ${formatColones(form.amount)}`
                  : 'Guardar gasto'}
            </AppText>
          </PressableScale>
        </View>
      </KeyboardAvoidingView>

      {creatingCategory && categories.status === 'ready' && (
        <NewCategoryDialog
          existing={categories.data}
          onCreate={createCategory}
          onClose={() => setCreatingCategory(false)}
        />
      )}
    </SafeAreaView>
  );
}

function selectedCategories(categories: readonly Category[], ids: readonly string[]): Category[] {
  return ids.flatMap((id) => categories.find((category) => category.id === id) ?? []);
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm,
  },
  amount: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  content: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs, gap: spacing.md },
  note: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  input: {
    flex: 1, minHeight: MIN_TOUCH, borderWidth: 1, borderRadius: radius.md,
    paddingHorizontal: spacing.lg, fontSize: 16,
  },
  banner: {
    flexDirection: 'row', alignItems: 'center', borderRadius: radius.sm, padding: spacing.md,
  },
  bannerText: { flex: 1 },
  retry: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: spacing.md },
  panel: {
    gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md,
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl,
  },
  save: {
    minHeight: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center',
  },
});
