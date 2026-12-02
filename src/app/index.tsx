import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { isSameMonth, monthOf } from '../domain/dates/dates';
import { summarizeMonth } from '../domain/expenses/summary';
import { AppText } from '../ui/components/AppText';
import { IconButton } from '../ui/components/IconButton';
import { PressableScale } from '../ui/components/PressableScale';
import { SnackbarHost } from '../ui/components/Snackbar';
import { StateMessage } from '../ui/components/StateMessage';
import { useMonthExpenses } from '../ui/expenses/queries';
import { EmptyMonth } from '../ui/home/EmptyMonth';
import { HeroCard } from '../ui/home/HeroCard';
import { MonthSwitcher } from '../ui/home/MonthSwitcher';
import { RecentExpenses } from '../ui/home/RecentExpenses';
import { SinpeBanner } from '../ui/home/SinpeBanner';
import { TopCategories } from '../ui/home/TopCategories';
import { useTheme } from '../ui/theme/ThemeProvider';
import { radius, spacing } from '../ui/theme/tokens';

/** El selector de variante pide el símbolo como texto y no como emoji. */
const GEAR = '⚙︎';

export default function HomeScreen() {
  const router = useRouter();
  const { palette } = useTheme();
  const query = useMonthExpenses();

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <View style={[styles.logo, { backgroundColor: palette.primaryContainer }]}>
          <AppText variant="title" color="onPrimaryContainer" maxFontSizeMultiplier={1.2}>₡</AppText>
        </View>
        <AppText variant="title" accessibilityRole="header" style={styles.title}>Mis Gastos</AppText>
        <IconButton
          glyph={GEAR}
          glyphSize={28}
          label="Configuración"
          onPress={() => router.push('/settings')}
        />
      </View>

      <View style={styles.screen}>
        {query.status === 'error' ? (
          <StateMessage
            icon="⚠️"
            title="No se pudieron cargar tus gastos"
            body="Siguen guardados en el teléfono."
            action={{ label: 'Intentar de nuevo', onPress: query.retry }}
          />
        ) : (
          <MonthContent data={query.status === 'ready' ? query.data : null} />
        )}
        <SnackbarHost />
      </View>

      <View style={styles.footer}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Agregar gasto"
          onPress={() => router.push('/add-expense')}
          style={[styles.addButton, { backgroundColor: palette.primary, boxShadow: palette.shadow }]}
        >
          <AppText variant="heading" color="onPrimary">+  Agregar gasto</AppText>
        </PressableScale>
      </View>
    </SafeAreaView>
  );
}

type MonthData = Extract<ReturnType<typeof useMonthExpenses>, { status: 'ready' }>['data'];

function MonthContent({ data }: { data: MonthData | null }) {
  const now = Date.now();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <SinpeBanner />
      <View style={styles.month}>
        <MonthSwitcher />
        {data && (
          <HeroCard month={data.month} summary={summarizeMonth(data.expenses, data.month, now)} />
        )}
      </View>
      {data &&
        (data.expenses.length > 0 ? (
          <>
            <RecentExpenses expenses={data.expenses} now={now} />
            <TopCategories expenses={data.expenses} />
          </>
        ) : (
          <EmptyMonth isCurrent={isSameMonth(data.month, monthOf(now))} />
        ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
    paddingHorizontal: spacing.lg, paddingVertical: spacing.sm,
  },
  logo: {
    width: 44, height: 44, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center',
  },
  title: { flex: 1 },
  content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg },
  month: { gap: spacing.sm },
  footer: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  addButton: {
    minHeight: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center',
  },
});
