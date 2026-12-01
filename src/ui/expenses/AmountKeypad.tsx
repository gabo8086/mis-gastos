import { StyleSheet, View } from 'react-native';

import type { AmountKey } from '../../domain/money/amountInput';
import { AppText } from '../components/AppText';
import { PressableScale } from '../components/PressableScale';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';

const ROWS: readonly (readonly AmountKey[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['000', '0', 'backspace'],
];

const LABELS: Partial<Record<AmountKey, string>> = {
  '000': 'Tres ceros',
  backspace: 'Borrar último dígito',
};

interface AmountKeypadProps {
  onKey: (key: AmountKey) => void;
  onClear: () => void;
}

export function AmountKeypad({ onKey, onClear }: AmountKeypadProps) {
  const { palette } = useTheme();

  return (
    <View style={styles.keypad}>
      {ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((key) => (
            <PressableScale
              key={key}
              accessibilityRole="button"
              accessibilityLabel={LABELS[key] ?? key}
              accessibilityHint={key === 'backspace' ? 'Mantén presionado para borrar todo' : undefined}
              onPress={() => onKey(key)}
              onLongPress={key === 'backspace' ? onClear : undefined}
              style={[styles.key, { backgroundColor: palette.surfaceVariant }]}
            >
              <AppText variant="title" maxFontSizeMultiplier={1.2}>
                {key === 'backspace' ? '⌫' : key}
              </AppText>
            </PressableScale>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  keypad: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  key: {
    flex: 1, height: MIN_TOUCH, borderRadius: radius.md,
    alignItems: 'center', justifyContent: 'center',
  },
});
