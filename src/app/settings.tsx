import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ThemeVariant } from '../domain/theme/themeVariant';
import { AppText } from '../ui/components/AppText';
import { IconButton } from '../ui/components/IconButton';
import { SettingsLink } from '../ui/settings/SettingsLink';
import { ThemePicker } from '../ui/settings/ThemePicker';
import { useTheme } from '../ui/theme/ThemeProvider';
import { spacing } from '../ui/theme/tokens';

export default function SettingsScreen() {
  const router = useRouter();
  const { variant, setVariant } = useTheme();
  const [saveFailed, setSaveFailed] = useState(false);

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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm,
  },
  content: { padding: spacing.lg, gap: spacing.md },
});
