import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { StyleSheet, View } from 'react-native';

import { addDays, formatDay, startOfDay } from '../../domain/dates/dates';
import { capitalizeFirst } from '../../domain/text/capitalizeFirst';
import { AppText } from '../components/AppText';
import { PressableScale } from '../components/PressableScale';
import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';

interface DayPickerProps {
  day: number;
  now: number;
  onSelect: (day: number) => void;
}

export function DayPicker({ day, now, onSelect }: DayPickerProps) {
  const today = startOfDay(now);
  const yesterday = addDays(now, -1);
  const isOther = day !== today && day !== yesterday;

  const openCalendar = () =>
    DateTimePickerAndroid.open({
      mode: 'date',
      value: new Date(day),
      maximumDate: new Date(now),
      firstDayOfWeek: 1,
      positiveButton: { label: 'Aceptar' },
      negativeButton: { label: 'Cancelar' },
      onValueChange: (_event, date) => onSelect(startOfDay(date.getTime())),
    });

  return (
    <View accessibilityRole="radiogroup" style={styles.options}>
      <AppText variant="label">¿Cuándo?</AppText>
      <DayOption label="Hoy" selected={day === today} onPress={() => onSelect(today)} />
      <DayOption label="Ayer" selected={day === yesterday} onPress={() => onSelect(yesterday)} />
      <DayOption
        label={isOther ? capitalizeFirst(formatDay(day, now)) : 'Otro día'}
        hint="Abre el calendario"
        selected={isOther}
        onPress={openCalendar}
      />
    </View>
  );
}

interface DayOptionProps {
  label: string;
  hint?: string;
  selected: boolean;
  onPress: () => void;
}

function DayOption({ label, hint, selected, onPress }: DayOptionProps) {
  const { palette } = useTheme();
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityHint={hint}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[
        styles.option,
        {
          backgroundColor: selected ? palette.primaryContainer : palette.surface,
          borderColor: selected ? palette.primary : palette.outline,
        },
      ]}
    >
      <AppText variant="label" color={selected ? 'onPrimaryContainer' : 'onSurface'}>{label}</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  option: {
    minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: spacing.lg,
    borderWidth: 1, borderRadius: radius.full,
  },
});
