import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatColones } from '../domain/money/formatColones';
import { palettes, themeLabels, type ThemeVariant } from '../ui/theme/palettes';
import { useTheme } from '../ui/theme/ThemeProvider';

const variants = Object.keys(palettes) as ThemeVariant[];

/** Pantalla provisional de la base: se reemplaza por el dashboard. */
export default function HomeScreen() {
  const { variant, palette, setVariant } = useTheme();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: palette.background }]}>
      <Text style={[styles.title, { color: palette.onSurface }]}>Mis Gastos</Text>

      <View style={[styles.card, { backgroundColor: palette.primary }]}>
        <Text style={{ color: palette.onPrimary }}>Monto de ejemplo</Text>
        <Text style={[styles.amount, { color: palette.onPrimary }]}>{formatColones(12200)}</Text>
      </View>

      <View style={styles.chips}>
        {variants.map((option) => {
          const selected = option === variant;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setVariant(option)}
              style={[
                styles.chip,
                { backgroundColor: selected ? palette.secondary : palette.surfaceVariant },
              ]}
            >
              <Text style={{ color: selected ? palette.onSecondary : palette.onSurface }}>
                {themeLabels[option]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 16 },
  title: { fontSize: 22, fontWeight: 'bold' },
  card: { borderRadius: 20, padding: 20, gap: 4 },
  amount: { fontSize: 28, fontWeight: 'bold' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 16, minHeight: 48, justifyContent: 'center' },
});
