import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';

import type { CategoryUsage } from '../../domain/categories/category';
import { checkCategoryName, MAX_CATEGORY_NAME_LENGTH } from '../../domain/categories/categoryName';
import { AppText } from '../components/AppText';
import { Dialog, DialogButton } from '../components/Dialog';
import { PressableScale } from '../components/PressableScale';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';

interface CategoryDialogProps {
  category: CategoryUsage;
  others: readonly CategoryUsage[];
  onRename: (name: string) => Promise<void>;
  onDelete: (moveToId: string | null) => Promise<void>;
  onClose: () => void;
}

type Step = 'edit' | 'delete' | 'confirm';

/**
 * Renombra o elimina una categoría. Eliminar pide dos confirmaciones; si tiene
 * gastos, la primera elige a qué categoría pasan.
 */
export function CategoryDialog({ category, others, onRename, onDelete, onClose }: CategoryDialogProps) {
  const { palette } = useTheme();
  const [step, setStep] = useState<Step>('edit');
  const [input, setInput] = useState(category.name);
  const [moveToId, setMoveToId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);

  const { name, expenseCount } = category;
  const moveTo = others.find(({ id }) => id === moveToId);
  const expensesLabel = expenseCount === 1 ? '1 gasto' : `${expenseCount} gastos`;

  const run = async (task: () => Promise<void>, failure: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      await task();
      onClose();
    } catch {
      busyRef.current = false;
      setBusy(false);
      setError(failure);
    }
  };

  const rename = () => {
    const result = checkCategoryName(input, others);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    if (result.name === name) {
      onClose();
      return;
    }
    run(() => onRename(result.name), 'No se pudo guardar. Intenta de nuevo.');
  };

  const continueDelete = () => {
    if (expenseCount > 0 && !moveTo) {
      setError('Elige a qué categoría pasarlos');
      return;
    }
    setError(null);
    setStep('confirm');
  };

  const errorText = error && (
    <AppText variant="label" color="error" accessibilityLiveRegion="assertive">⚠ {error}</AppText>
  );

  if (step === 'edit') {
    return (
      <Dialog title="Editar categoría" onClose={onClose}>
        <TextInput
          value={input}
          onChangeText={(text) => {
            setInput(text);
            setError(null);
          }}
          onSubmitEditing={rename}
          accessibilityLabel="Nombre de la categoría"
          maxLength={MAX_CATEGORY_NAME_LENGTH}
          autoCapitalize="sentences"
          returnKeyType="done"
          style={[
            styles.input,
            {
              color: palette.onSurface,
              backgroundColor: palette.background,
              borderColor: error ? palette.error : palette.primary,
            },
          ]}
        />
        {errorText || (
          <AppText variant="caption" color="onSurfaceVariant">
            El cambio se verá en todos sus gastos.
          </AppText>
        )}
        <View style={styles.actions}>
          <DialogButton label="Cancelar" onPress={onClose} />
          <DialogButton label="Guardar" kind="filled" disabled={busy} onPress={rename} />
        </View>
        {others.length > 0 ? (
          <PressableScale
            accessibilityRole="button"
            onPress={() => {
              setError(null);
              setStep('delete');
            }}
            style={[styles.delete, { borderTopColor: palette.outline }]}
          >
            <AppText variant="label" color="error">Eliminar categoría</AppText>
          </PressableScale>
        ) : (
          <AppText variant="caption" color="onSurfaceVariant">
            Es la única categoría, por eso no se puede eliminar.
          </AppText>
        )}
      </Dialog>
    );
  }

  if (step === 'delete') {
    return (
      <Dialog title={`¿Eliminar «${name}»?`} onClose={onClose}>
        {expenseCount === 0 ? (
          <AppText>Ningún gasto la usa.</AppText>
        ) : (
          <>
            <AppText>
              Está en {expensesLabel}. ¿A qué categoría {expenseCount === 1 ? 'lo' : 'los'} pasamos?
            </AppText>
            <ScrollView style={styles.targets}>
              <View accessibilityRole="radiogroup" style={styles.pills}>
                {others.map((other) => {
                  const selected = other.id === moveToId;
                  return (
                    <PressableScale
                      key={other.id}
                      accessibilityRole="radio"
                      accessibilityLabel={other.name}
                      accessibilityState={{ checked: selected }}
                      onPress={() => {
                        setMoveToId(selected ? null : other.id);
                        setError(null);
                      }}
                      style={[
                        styles.pill,
                        { backgroundColor: selected ? palette.primary : palette.secondaryContainer },
                      ]}
                    >
                      <AppText variant="label" color={selected ? 'onPrimary' : 'onSecondaryContainer'}>
                        {other.name}
                      </AppText>
                    </PressableScale>
                  );
                })}
              </View>
            </ScrollView>
          </>
        )}
        {errorText}
        <View style={styles.actions}>
          <DialogButton label="Cancelar" onPress={onClose} />
          <DialogButton label="Sí, eliminar" kind="danger" onPress={continueDelete} />
        </View>
      </Dialog>
    );
  }

  // «Cancelar» queda donde estaba el botón anterior, por si hay un doble toque.
  return (
    <Dialog title="Confirma otra vez" onClose={onClose}>
      <AppText>
        {moveTo
          ? `Se eliminará «${name}» y ${expenseCount === 1 ? 'su gasto pasará' : `sus ${expensesLabel} pasarán`} a «${moveTo.name}». `
          : `Se eliminará «${name}». `}
        Esta acción no se puede deshacer.
      </AppText>
      {errorText}
      <View style={styles.actions}>
        <DialogButton
          label={busy ? 'Eliminando…' : 'Eliminar'}
          kind="danger"
          disabled={busy}
          onPress={() =>
            run(() => onDelete(moveTo?.id ?? null), 'No se pudo eliminar. No se cambió nada; intenta de nuevo.')
          }
        />
        <DialogButton label="Cancelar" onPress={onClose} />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: MIN_TOUCH + 4, borderWidth: 2, borderRadius: radius.md,
    paddingHorizontal: spacing.lg, fontSize: 16,
  },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  delete: {
    minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center',
    borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.sm,
  },
  targets: { maxHeight: 220 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pill: {
    minHeight: MIN_TOUCH, justifyContent: 'center',
    paddingHorizontal: spacing.lg, borderRadius: radius.full,
  },
});
