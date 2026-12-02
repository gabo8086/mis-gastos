import { StyleSheet, View } from 'react-native';

import { formatShortDay } from '../../domain/dates/shortDay';
import { formatPhone, formatRecipient } from '../../domain/sinpe/bcrSms';
import { formatColones } from '../../domain/money/formatColones';
import type { PendingSinpe } from '../../data/sinpe/sinpeRepository';
import { AppText } from '../components/AppText';
import { Card } from '../components/Card';
import { DialogButton } from '../components/Dialog';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';

interface SinpeCardProps {
  sinpe: PendingSinpe;
  now: number;
  onAdd: () => void;
  onDismiss: () => void;
}

/** Un SINPE detectado, con lo necesario para decidir si es un gasto. */
export function SinpeCard({ sinpe, now, onAdd, onDismiss }: SinpeCardProps) {
  const { palette } = useTheme();
  const { amount, recipient, reason, phone, dateMillis, possibleDuplicate } = sinpe;
  const to = formatRecipient(recipient);
  const details = [reason && `«${reason}»`, phone && formatPhone(phone)].filter(Boolean).join(' · ');

  return (
    <Card style={styles.card}>
      <View
        accessible
        accessibilityLabel={[formatColones(amount), `a ${to}`, reason, formatShortDay(dateMillis, now)]
          .filter(Boolean)
          .join(', ')}
        style={styles.info}
      >
        <View style={styles.line}>
          <AppText variant="heading">{formatColones(amount)}</AppText>
          <AppText variant="caption" color="onSurfaceVariant">{formatShortDay(dateMillis, now)}</AppText>
        </View>
        <AppText variant="bodyStrong" numberOfLines={1}>a {to}</AppText>
        {details !== '' && (
          <AppText variant="caption" color="onSurfaceVariant" numberOfLines={1}>{details}</AppText>
        )}
      </View>
      {possibleDuplicate && (
        <View style={[styles.warning, { backgroundColor: palette.secondaryContainer }]}>
          <AppText variant="caption" color="onSecondaryContainer">
            ⚠ Ya tienes un gasto de {formatColones(amount)} ese día. Revisa que no sea el mismo.
          </AppText>
        </View>
      )}
      <View style={styles.actions}>
        <DialogButton label="Descartar" onPress={onDismiss} />
        <DialogButton label="Agregar" kind="filled" onPress={onAdd} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  info: { gap: spacing.xs },
  line: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  warning: { borderRadius: radius.sm, padding: spacing.sm },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm },
});
