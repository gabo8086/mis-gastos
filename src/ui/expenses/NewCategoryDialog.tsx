import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import type { Category } from '../../domain/categories/category';
import { checkCategoryName, MAX_CATEGORY_NAME_LENGTH } from '../../domain/categories/categoryName';
import { AppText } from '../components/AppText';
import { Dialog, DialogButton } from '../components/Dialog';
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
    <Dialog title="Nueva categoría" onClose={onClose}>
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
        <DialogButton label="Cancelar" onPress={onClose} />
        <DialogButton label="Crear" kind="filled" disabled={saving} onPress={submit} />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: MIN_TOUCH + 4, borderWidth: 2, borderRadius: radius.md,
    paddingHorizontal: spacing.lg, fontSize: 16,
  },
  hint: { minHeight: 36 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
});
