import { StyleSheet, View } from 'react-native';

import { THEME_VARIANTS, type ThemeVariant } from '../../domain/theme/themeVariant';
import { AppText } from '../components/AppText';
import { PressableScale } from '../components/PressableScale';
import { palettes, themeLabels } from '../theme/palettes';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';

interface ThemePickerProps {
  selected: ThemeVariant;
  onSelect: (variant: ThemeVariant) => void;
}

export function ThemePicker({ selected, onSelect }: ThemePickerProps) {
  const { palette } = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={styles.options}>
      {THEME_VARIANTS.map((option) => {
        const isSelected = option === selected;
        return (
          <PressableScale
            key={option}
            accessibilityRole="radio"
            accessibilityLabel={themeLabels[option]}
            accessibilityState={{ checked: isSelected }}
            onPress={() => onSelect(option)}
            style={[
              styles.option,
              {
                backgroundColor: palette.surface,
                borderColor: isSelected ? palette.primary : 'transparent',
                boxShadow: palette.shadow,
              },
            ]}
          >
            <PalettePreview variant={option} />
            <AppText variant="bodyStrong" style={styles.label}>{themeLabels[option]}</AppText>
            {isSelected && <AppText variant="label" color="primary">✓ En uso</AppText>}
          </PressableScale>
        );
      })}
    </View>
  );
}

/** Miniatura con los colores reales de la paleta. */
function PalettePreview({ variant }: { variant: ThemeVariant }) {
  const colors = palettes[variant];
  return (
    <View style={[styles.preview, { backgroundColor: colors.background, borderColor: colors.outline }]}>
      <View style={[styles.previewHero, { backgroundColor: colors.hero }]} />
      <View style={styles.previewRow}>
        <View style={[styles.previewPill, { backgroundColor: colors.primary }]} />
        <View style={[styles.previewPill, { backgroundColor: colors.secondaryContainer }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  options: { gap: spacing.md },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.lg,
    padding: spacing.md, borderWidth: 2, borderRadius: radius.lg,
  },
  label: { flex: 1 },
  preview: {
    width: 72, height: 56, padding: 6, gap: 6, borderWidth: 1, borderRadius: radius.sm,
  },
  previewHero: { flex: 1, borderRadius: 6 },
  previewRow: { flexDirection: 'row', gap: 4 },
  previewPill: { flex: 1, height: 10, borderRadius: radius.full },
});
