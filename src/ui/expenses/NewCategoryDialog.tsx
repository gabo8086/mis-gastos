import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';

import type { Category } from '../../domain/categories/category';
import { checkCategoryName, MAX_CATEGORY_NAME_LENGTH } from '../../domain/categories/categoryName';
import { AppText } from '../components/AppText';
import { PressableScale } from '../components/PressableScale';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';

interface NewCategoryDialogProps {
  existing: readonly Category[];
  onCreate: (name: string) => Promise<void>;
  onClose: () => void;
}

export function NewCategoryDialog({ existing, onCreate, onClose }: NewCategoryDialogProps) {
  const { palette } = useTheme();
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (saving) return;
    const result = checkCategoryName(input, existing);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSaving(true);
    try {
      await onCreate(result.name);
      onClose();
    } catch {
      setSaving(false);
      setError('No se pudo crear. Intenta de nuevo.');
    }
  };

  return (
    <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <Pressable accessible={false} style={styles.backdrop} onPress={onClose} />
        <View accessibilityViewIsModal style={[styles.dialog, { backgroundColor: palette.surface }]}>
          <AppText variant="title" accessibilityRole="header">Nueva categoría</AppText>
          <TextInput
            autoFocus
            value={input}
            onChangeText={(text) => {
              setInput(text);
              setError(null);
            }}
            onSubmitEditing={submit}
            placeholder="Por ejemplo: Mascotas"
            placeholderTextColor={palette.onSurfaceVariant}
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
          <View style={styles.hint}>
            {error ? (
              <AppText variant="label" color="error" accessibilityLiveRegion="assertive">⚠ {error}</AppText>
            ) : (
              <AppText variant="caption" color="onSurfaceVariant">
                Quedará marcada en este gasto y disponible para los próximos.
              </AppText>
            )}
          </View>
          <View style={styles.actions}>
            <PressableScale accessibilityRole="button" onPress={onClose} style={styles.button}>
              <AppText variant="label" color="primary">Cancelar</AppText>
            </PressableScale>
            <PressableScale
              accessibilityRole="button"
              accessibilityState={{ disabled: saving, busy: saving }}
              disabled={saving}
              onPress={submit}
              style={[styles.button, { backgroundColor: palette.primary }]}
            >
              <AppText variant="label" color="onPrimary">Crear</AppText>
            </PressableScale>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  backdrop: {
    position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  dialog: { borderRadius: radius.xl, padding: spacing.xl, gap: spacing.md },
  input: {
    minHeight: MIN_TOUCH + 4, borderWidth: 2, borderRadius: radius.md,
    paddingHorizontal: spacing.lg, fontSize: 16,
  },
  hint: { minHeight: 36 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
  button: {
    minHeight: MIN_TOUCH, justifyContent: 'center',
    paddingHorizontal: spacing.xl, borderRadius: radius.full,
  },
});
