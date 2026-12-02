import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import type { Category } from '../../domain/categories/category';
import { AppText } from '../components/AppText';
import { Dialog, DialogButton } from '../components/Dialog';
import { PressableScale } from '../components/PressableScale';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';

interface QuickCategoryDialogProps {
  categories: readonly Category[];
  selectedId: string | undefined;
  onSelect: (id: string) => Promise<void>;
  onClose: () => void;
}

export function QuickCategoryDialog({
  categories, selectedId, onSelect, onClose,
}: QuickCategoryDialogProps) {
  const { palette } = useTheme();
  const [failed, setFailed] = useState(false);
  const busyRef = useRef(false);

  const select = async (id: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    try {
      await onSelect(id);
      onClose();
    } catch {
      busyRef.current = false;
      setFailed(true);
    }
  };

  return (
    <Dialog title="Gasto rápido" onClose={onClose}>
      <AppText>El gasto rápido solo pide el monto. ¿En qué categoría se guarda?</AppText>
      <ScrollView style={styles.scroll}>
        <View accessibilityRole="radiogroup" style={styles.pills}>
          {categories.map(({ id, name }) => {
            const selected = id === selectedId;
            return (
              <PressableScale
                key={id}
                accessibilityRole="radio"
                accessibilityLabel={name}
                accessibilityState={{ checked: selected }}
                onPress={() => select(id)}
                style={[
                  styles.pill,
                  { backgroundColor: selected ? palette.primary : palette.secondaryContainer },
                ]}
              >
                <AppText variant="label" color={selected ? 'onPrimary' : 'onSecondaryContainer'}>
                  {name}
                </AppText>
              </PressableScale>
            );
          })}
        </View>
      </ScrollView>
      {failed && (
        <AppText variant="label" color="error" accessibilityLiveRegion="assertive">
          ⚠ No se pudo guardar. Intenta de nuevo.
        </AppText>
      )}
      <AppText variant="caption" color="onSurfaceVariant">
        Para usarlo fuera de la app, mantén presionado el ícono de Mis Gastos y toca «Gasto rápido».
        En Configuración también puedes agregar un widget al inicio.
      </AppText>
      <View style={styles.actions}>
        <DialogButton label="Cerrar" onPress={onClose} />
      </View>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  scroll: { maxHeight: 260 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pill: {
    minHeight: MIN_TOUCH, justifyContent: 'center',
    paddingHorizontal: spacing.lg, borderRadius: radius.full,
  },
  actions: { flexDirection: 'row', justifyContent: 'flex-end' },
});
