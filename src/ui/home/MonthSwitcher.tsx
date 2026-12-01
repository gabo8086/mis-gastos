import { StyleSheet, View } from 'react-native';

import { formatMonth, isSameMonth, monthOf, shiftMonth } from '../../domain/dates/dates';
import { capitalizeFirst } from '../../domain/text/capitalizeFirst';
import { AppText } from '../components/AppText';
import { IconButton } from '../components/IconButton';
import { useExpenses } from '../expenses/ExpensesProvider';

export function MonthSwitcher() {
  const { month, setMonth } = useExpenses();
  const isCurrent = isSameMonth(month, monthOf(Date.now()));

  return (
    <View style={styles.row}>
      <IconButton
        glyph="‹"
        glyphSize={36}
        label="Mes anterior"
        onPress={() => setMonth(shiftMonth(month, -1))}
      />
      <AppText variant="heading" accessibilityLiveRegion="polite">
        {capitalizeFirst(formatMonth(month))}
      </AppText>
      <IconButton
        glyph="›"
        glyphSize={36}
        label="Mes siguiente"
        disabled={isCurrent}
        onPress={() => setMonth(shiftMonth(month, 1))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
