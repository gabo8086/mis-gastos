import { StyleSheet, View } from 'react-native';

import { AppText } from '../components/AppText';
import { PressableScale } from '../components/PressableScale';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';

interface SettingsLinkProps {
  title: string;
  detail: string;
  onPress: () => void;
}

export function SettingsLink({ title, detail, onPress }: SettingsLinkProps) {
  const { palette } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      onPress={onPress}
      style={[styles.link, { backgroundColor: palette.surface, boxShadow: palette.shadow }]}
    >
      <View style={styles.texts}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" color="onSurfaceVariant">{detail}</AppText>
      </View>
      <AppText variant="title" color="onSurfaceVariant" maxFontSizeMultiplier={1.2}>›</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: MIN_TOUCH,
    padding: spacing.lg, borderRadius: radius.lg,
  },
  texts: { flex: 1 },
});
