import { StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

interface StateMessageProps {
  icon: string;
  title: string;
  body: string;
  action?: { label: string; onPress: () => void };
}

/** Mensaje para pantallas vacías o con error. */
export function StateMessage({ icon, title, body, action }: StateMessageProps) {
  const { palette } = useTheme();
  return (
    <View style={styles.container}>
      <View style={[styles.circle, { backgroundColor: palette.secondaryContainer }]}>
        <AppText style={styles.icon} maxFontSizeMultiplier={1.2}>{icon}</AppText>
      </View>
      <AppText variant="heading" style={styles.centered}>{title}</AppText>
      <AppText color="onSurfaceVariant" style={styles.centered}>{body}</AppText>
      {action && (
        <PressableScale
          accessibilityRole="button"
          onPress={action.onPress}
          style={[styles.action, { borderColor: palette.outline }]}
        >
          <AppText variant="label" color="primary">{action.label}</AppText>
        </PressableScale>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', gap: spacing.sm, padding: spacing.xl },
  circle: {
    width: 88, height: 88, borderRadius: radius.full, marginBottom: spacing.sm,
    alignItems: 'center', justifyContent: 'center',
  },
  icon: { fontSize: 38, lineHeight: 48 },
  centered: { textAlign: 'center' },
  action: {
    minHeight: MIN_TOUCH, justifyContent: 'center', marginTop: spacing.sm,
    paddingHorizontal: spacing.xl, borderWidth: 1, borderRadius: radius.full,
  },
});
