import { StyleSheet, View } from 'react-native';

import { AppText } from '../components/AppText';
import { PressableScale } from '../components/PressableScale';
import { palettes, themeLabels, type ThemeVariant } from '../theme/palettes';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';

const variants = Object.keys(palettes) as ThemeVariant[];

/** Provisional: pasará a una pantalla de ajustes. */
export function ThemePicker() {
  const { variant, palette, setVariant } = useTheme();
  return (
    <View style={styles.section}>
      <AppText variant="label" color="onSurfaceVariant">Colores de la app</AppText>
      <View accessibilityRole="radiogroup" style={styles.options}>
        {variants.map((option) => {
          const selected = option === variant;
          return (
            <PressableScale
              key={option}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => setVariant(option)}
              style={[
                styles.option,
                {
                  backgroundColor: selected ? palette.primaryContainer : palette.surface,
                  borderColor: selected ? palette.primary : palette.outline,
                },
              ]}
            >
              <View style={[styles.swatch, { backgroundColor: palettes[option].primary }]} />
              <AppText variant="caption" color={selected ? 'onPrimaryContainer' : 'onSurface'}>
                {themeLabels[option]}
              </AppText>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    minHeight: MIN_TOUCH, paddingHorizontal: spacing.md, borderWidth: 1, borderRadius: radius.full,
  },
  swatch: { width: 16, height: 16, borderRadius: radius.full },
});
