import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ThemeVariant } from '../domain/theme/themeVariant';
import { AppText } from '../ui/components/AppText';
import { IconButton } from '../ui/components/IconButton';
import { useExpenses } from '../ui/expenses/ExpensesProvider';
import { useSinpe, type SinpeStatus } from '../ui/sinpe/SinpeProvider';
import { useCategories, useQuickCategory } from '../ui/expenses/queries';
import { QuickCategoryDialog } from '../ui/settings/QuickCategoryDialog';
import { SettingsLink } from '../ui/settings/SettingsLink';
import { ThemePicker } from '../ui/settings/ThemePicker';
import { canAddWidget, requestWidget } from '../ui/settings/homeWidget';
import { useTheme } from '../ui/theme/ThemeProvider';
import { spacing } from '../ui/theme/tokens';

export default function SettingsScreen() {
  const router = useRouter();
  const { variant, setVariant } = useTheme();
  const [saveFailed, setSaveFailed] = useState(false);
  const { setQuickCategory } = useExpenses();
  const categories = useCategories();
  const quickCategory = useQuickCategory();
  const [choosingQuick, setChoosingQuick] = useState(false);
  const { status: sinpeStatus } = useSinpe();
  const [widgetAvailable, setWidgetAvailable] = useState(false);
  const [widgetFailed, setWidgetFailed] = useState(false);
  const quickName = quickCategory.status === 'ready' ? quickCategory.data?.name : undefined;

  useEffect(() => {
    let active = true;
    canAddWidget().then((available) => {
      if (active) setWidgetAvailable(available);
    });
    return () => {
      active = false;
    };
  }, []);

  const addWidget = async () => {
    try {
      await requestWidget();
      setWidgetFailed(false);
    } catch {
      setWidgetFailed(true);
    }
  };

  const select = async (next: ThemeVariant) => {
    try {
      await setVariant(next);
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <IconButton glyph="‹" glyphSize={36} label="Volver" onPress={() => router.back()} />
        <AppText variant="title" accessibilityRole="header">Configuración</AppText>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <SettingsLink
          title="Categorías"
          detail="Crear, renombrar o eliminar"
          onPress={() => router.push('/categories')}
        />
        <SettingsLink
          title="Respaldo"
          detail="Exportar o importar tus gastos"
          onPress={() => router.push('/backup')}
        />
        <SettingsLink
          title="SINPE por SMS"
          detail={SINPE_DETAIL[sinpeStatus]}
          onPress={() => router.push('/sinpe')}
        />
        <SettingsLink
          title="Gasto rápido"
          detail={quickName ? `Se guarda en ${quickName}` : 'Elegir categoría'}
          onPress={() => setChoosingQuick(true)}
        />
        {widgetAvailable && (
          <SettingsLink
            title="Agregar widget al inicio"
            detail="Un botón para registrar un gasto rápido"
            onPress={addWidget}
          />
        )}
        {widgetFailed && (
          <AppText variant="label" color="error" accessibilityLiveRegion="assertive">
            ⚠ No se pudo agregar. Mantén presionado un espacio vacío de la pantalla de inicio y elige
            «Widgets».
          </AppText>
        )}
        <View>
          <AppText variant="heading" accessibilityRole="header">Colores</AppText>
          {saveFailed ? (
            <AppText variant="label" color="error" accessibilityLiveRegion="assertive">
              ⚠ No se pudo guardar. Los colores volverán a los anteriores al cerrar la app.
            </AppText>
          ) : (
            <AppText variant="caption" color="onSurfaceVariant">
              El cambio se aplica y se guarda al instante.
            </AppText>
          )}
        </View>
        <ThemePicker selected={variant} onSelect={select} />
      </ScrollView>

      {choosingQuick && categories.status === 'ready' && (
        <QuickCategoryDialog
          categories={categories.data}
          selectedId={quickCategory.status === 'ready' ? quickCategory.data?.id : undefined}
          onSelect={setQuickCategory}
          onClose={() => setChoosingQuick(false)}
        />
      )}
    </SafeAreaView>
  );
}

const SINPE_DETAIL: Record<SinpeStatus, string> = {
  loading: 'Revisando…',
  unavailable: 'Solo en la app instalada',
  off: 'Desactivado',
  'needs-permission': 'Falta el permiso para leer SMS',
  on: 'Activado',
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm,
  },
  content: { padding: spacing.lg, gap: spacing.md },
});
