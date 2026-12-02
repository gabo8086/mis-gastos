import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../components/AppText';
import { PressableScale } from '../components/PressableScale';
import { usePendingSinpeCount } from '../expenses/queries';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';

/** Aviso en el inicio cuando hay SINPE detectados por confirmar. */
export function SinpeBanner() {
  const router = useRouter();
  const { palette } = useTheme();
  const query = usePendingSinpeCount();
  const count = query.status === 'ready' ? query.data : 0;
  if (count === 0) return null;

  const text = count === 1 ? '1 SINPE por confirmar' : `${count} SINPE por confirmar`;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${text}. Revisar`}
      onPress={() => router.push('/sinpe')}
      style={[styles.banner, { backgroundColor: palette.secondaryContainer }]}
    >
      <View style={styles.texts}>
        <AppText variant="bodyStrong" color="onSecondaryContainer">{text}</AppText>
        <AppText variant="caption" color="onSecondaryContainer">Encontrados en tus SMS del banco</AppText>
      </View>
      <AppText variant="label" color="onSecondaryContainer">Revisar ›</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: MIN_TOUCH,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.lg,
  },
  texts: { flex: 1 },
});
