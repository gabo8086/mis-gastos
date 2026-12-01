import { StyleSheet, View } from 'react-native';

import { formatMonth, type Month } from '../../domain/dates/dates';
import type { MonthSummary } from '../../domain/expenses/summary';
import { formatColones } from '../../domain/money/formatColones';
import { AppText } from '../components/AppText';
import { useTheme } from '../theme/ThemeProvider';
import { radius, spacing } from '../theme/tokens';

export function HeroCard({ month, summary }: { month: Month; summary: MonthSummary }) {
  const { palette } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.hero,
          backgroundImage: palette.heroGradient,
          boxShadow: palette.shadow,
        },
      ]}
    >
      <View style={[styles.circle, styles.circleLarge, { backgroundColor: palette.onHero }]} />
      <View style={[styles.circle, styles.circleSmall, { backgroundColor: palette.onHero }]} />

      <AppText variant="label" color="onHero" style={styles.muted}>
        Total de {formatMonth(month)}
      </AppText>
      <AppText variant="display" color="onHero" adjustsFontSizeToFit numberOfLines={1}>
        {formatColones(summary.total)}
      </AppText>

      <View style={styles.stats}>
        <Stat value={String(summary.count)} label={summary.count === 1 ? 'Gasto' : 'Gastos'} />
        <Stat value={formatColones(summary.dailyAverage)} label="Promedio por día" />
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const { palette } = useTheme();
  return (
    <View accessible style={styles.stat}>
      <View style={[styles.statBackground, { backgroundColor: palette.onHero }]} />
      <AppText variant="heading" color="onHero" adjustsFontSizeToFit numberOfLines={1}>
        {value}
      </AppText>
      <AppText variant="caption" color="onHero" style={styles.muted}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: spacing.xl, overflow: 'hidden', gap: spacing.xs },
  circle: { position: 'absolute', borderRadius: radius.full, opacity: 0.07 },
  circleLarge: { width: 200, height: 200, top: -80, right: -60 },
  circleSmall: { width: 120, height: 120, bottom: -50, right: 70 },
  muted: { opacity: 0.88 },
  stats: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  stat: { flex: 1, borderRadius: radius.md, padding: spacing.md, overflow: 'hidden' },
  statBackground: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, opacity: 0.13 },
});
