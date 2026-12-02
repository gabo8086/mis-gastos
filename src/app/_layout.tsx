import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';

import { DATABASE_NAME } from '../data/db/database';
import { migrateDatabase } from '../data/db/migrations';
import { DEFAULT_THEME_VARIANT } from '../domain/theme/themeVariant';
import { SnackbarProvider } from '../ui/components/Snackbar';
import { StateMessage } from '../ui/components/StateMessage';
import { ExpensesProvider } from '../ui/expenses/ExpensesProvider';
import { SinpeProvider } from '../ui/sinpe/SinpeProvider';
import { ThemeProvider, useTheme } from '../ui/theme/ThemeProvider';

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <ThemeProvider initialVariant={DEFAULT_THEME_VARIANT}>
      <View style={styles.error}>
        <StateMessage
          icon="🛠️"
          title="La app no pudo continuar"
          body="Tus gastos guardados no se borraron. Intenta de nuevo; si sigue igual, cierra la app y vuelve a abrirla."
          action={{ label: 'Intentar de nuevo', onPress: retry }}
        />
      </View>
    </ThemeProvider>
  );
}

function RootNavigator() {
  const { variant, palette } = useTheme();
  return (
    <>
      <StatusBar style={variant === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="add-expense" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="expense/[id]" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="quick-expense" options={{ animation: 'fade' }} />
        <Stack.Screen name="expenses" />
        <Stack.Screen name="category-summary" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="categories" />
        <Stack.Screen name="backup" />
        <Stack.Screen name="sinpe/index" />
        <Stack.Screen name="sinpe/[receipt]" options={{ animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrateDatabase}>
        <ExpensesProvider>
          <SinpeProvider>
            <SnackbarProvider>
              <RootNavigator />
            </SnackbarProvider>
          </SinpeProvider>
        </ExpensesProvider>
      </SQLiteProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  error: { flex: 1, justifyContent: 'center' },
});
