import { Pressable, StyleSheet } from 'react-native';

import { formatColones } from '../../domain/money/formatColones';
import { AppText } from '../components/AppText';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';

interface AmountFieldProps {
  amount: number;
  active: boolean;
  message?: string;
  /** Sin acción, el campo solo muestra el monto. */
  onPress?: () => void;
}

export function AmountField({ amount, active, message, onPress }: AmountFieldProps) {
  const { palette } = useTheme();
  const borderColor = message ? palette.error : active ? palette.primary : palette.outline;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`Monto: ${amount} colones`}
      accessibilityHint={onPress && 'Muestra el teclado para escribir el monto'}
      accessibilityLiveRegion="polite"
      style={[styles.field, { backgroundColor: palette.surface, borderColor, boxShadow: palette.shadow }]}
    >
      <AppText variant="label" color="onSurfaceVariant">¿Cuánto gastaste?</AppText>
      <AppText
        variant="display"
        color={amount > 0 ? 'primary' : 'onSurfaceVariant'}
        adjustsFontSizeToFit
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
      >
        {formatColones(amount)}
      </AppText>
      {message && (
        <AppText variant="label" color="error" accessibilityLiveRegion="assertive">⚠ {message}</AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    alignItems: 'center', borderWidth: 2, borderRadius: radius.lg,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
  },
});
