import { StyleSheet } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export function OutlineButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { palette } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.button, { borderColor: palette.outline }]}
    >
      <AppText variant="label" color="primary">{label}</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: spacing.xl, borderWidth: 1, borderRadius: radius.full,
  },
});
