import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Linking, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatColones } from '../../domain/money/formatColones';
import { AppText } from '../../ui/components/AppText';
import { Card } from '../../ui/components/Card';
import { IconButton } from '../../ui/components/IconButton';
import { OutlineButton } from '../../ui/components/OutlineButton';
import { PressableScale } from '../../ui/components/PressableScale';
import { SnackbarHost, useSnackbar } from '../../ui/components/Snackbar';
import { StateMessage } from '../../ui/components/StateMessage';
import { usePendingSinpe } from '../../ui/expenses/queries';
import { useSinpe } from '../../ui/sinpe/SinpeProvider';
import { SinpeCard } from '../../ui/sinpe/SinpeCard';
import { useTheme } from '../../ui/theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../../ui/theme/tokens';

export default function SinpeScreen() {
  const router = useRouter();
  const { status } = useSinpe();

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <IconButton glyph="‹" glyphSize={36} label="Volver" onPress={() => router.back()} />
        <AppText variant="title" accessibilityRole="header">SINPE por SMS</AppText>
      </View>
      <View style={styles.screen}>
        {status === 'unavailable' && (
          <StateMessage
            icon="📱"
            title="Solo en la app instalada"
            body="Leer SMS necesita la app instalada desde el APK. En Expo Go no está disponible."
          />
        )}
        {status === 'off' && <Intro />}
        {status === 'needs-permission' && <PermissionHelp />}
        {status === 'on' && <PendingList />}
        <SnackbarHost />
      </View>
    </SafeAreaView>
  );
}

const PRIVACY_POINTS = [
  'Solo lee las confirmaciones del BCR («Ha enviado … por SINPE Movil») y los «Pase» que enviaste.',
  'Nada sale del teléfono: la app no tiene acceso a internet.',
  'Ningún SINPE se agrega solo: tú confirmas cada uno y eliges la categoría.',
];

function Intro() {
  const { enable } = useSinpe();
  const [busy, setBusy] = useState(false);

  const activate = async () => {
    setBusy(true);
    try {
      await enable();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <AppText>
        Mis Gastos puede encontrar tus SINPE en los SMS del banco y dejarte el gasto listo para
        confirmar. Empieza por los de este mes.
      </AppText>
      <Card style={styles.points}>
        {PRIVACY_POINTS.map((point) => (
          <AppText key={point}>✓ {point}</AppText>
        ))}
      </Card>
      <PrimaryButton label={busy ? 'Activando…' : 'Activar'} disabled={busy} onPress={activate} />
      <AppText variant="caption" color="onSurfaceVariant">
        Android te pedirá permiso para leer tus SMS.
      </AppText>
    </ScrollView>
  );
}

const PERMISSION_STEPS = [
  'Toca «Abrir ajustes».',
  'Toca ⋮ arriba a la derecha y elige «Permitir ajustes restringidos». Confirma con tu huella o PIN.',
  'Entra a «Permisos» → «SMS» y elige «Permitir».',
  'Vuelve a Mis Gastos: la búsqueda empieza sola.',
];

function PermissionHelp() {
  const { enable, disable } = useSinpe();

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <AppText>
        Falta el permiso para leer SMS. Android lo bloquea en las apps instaladas fuera de la Play
        Store, así que hay que permitirlo a mano:
      </AppText>
      <Card style={styles.points}>
        {PERMISSION_STEPS.map((step, index) => (
          <AppText key={step}>{index + 1}. {step}</AppText>
        ))}
      </Card>
      <PrimaryButton label="Abrir ajustes" onPress={() => Linking.openSettings()} />
      <OutlineButton label="Pedir el permiso otra vez" onPress={() => enable()} />
      <PressableScale accessibilityRole="button" onPress={disable} style={styles.textButton}>
        <AppText variant="label" color="primary">No usar SINPE por SMS</AppText>
      </PressableScale>
    </ScrollView>
  );
}

function PendingList() {
  const router = useRouter();
  const showSnackbar = useSnackbar();
  const { scan, scanning, scanFailed, dismiss, restore, disable } = useSinpe();
  const query = usePendingSinpe();
  const now = Date.now();

  const searchNow = async () => {
    try {
      const added = await scan();
      showSnackbar({
        text: added === 0
          ? 'No hay SINPE nuevos.'
          : added === 1 ? 'Se encontró 1 SINPE nuevo.' : `Se encontraron ${added} SINPE nuevos.`,
      });
    } catch {
      showSnackbar({ text: 'No se pudieron leer los SMS. Intenta de nuevo.' });
    }
  };

  const discard = async (receipt: string, amount: number) => {
    try {
      await dismiss(receipt);
      showSnackbar({
        text: `SINPE de ${formatColones(amount)} descartado`,
        action: { label: 'Deshacer', onPress: () => restore(receipt) },
      });
    } catch {
      showSnackbar({ text: 'No se pudo descartar. Intenta de nuevo.' });
    }
  };

  if (query.status === 'error') {
    return (
      <StateMessage
        icon="⚠️"
        title="No se pudieron cargar los SINPE"
        body="Tus gastos no cambiaron."
        action={{ label: 'Intentar de nuevo', onPress: query.retry }}
      />
    );
  }
  const pending = query.status === 'ready' ? query.data : [];

  return (
    <FlatList
      data={pending}
      keyExtractor={({ receipt }) => receipt}
      contentContainerStyle={styles.list}
      ListHeaderComponent={
        pending.length > 0 ? (
          <AppText color="onSurfaceVariant">
            Toca «Agregar» para revisar la categoría y guardarlo como gasto.
          </AppText>
        ) : undefined
      }
      ListEmptyComponent={
        query.status === 'ready' ? (
          <StateMessage
            icon="✅"
            title="Nada por confirmar"
            body="Cada vez que abres la app se buscan los SINPE nuevos."
          />
        ) : undefined
      }
      renderItem={({ item }) => (
        <SinpeCard
          sinpe={item}
          now={now}
          onAdd={() => router.push({ pathname: '/sinpe/[receipt]', params: { receipt: item.receipt } })}
          onDismiss={() => discard(item.receipt, item.amount)}
        />
      )}
      ListFooterComponent={
        <View style={styles.footer}>
          {scanFailed && (
            <AppText variant="label" color="error" accessibilityLiveRegion="assertive">
              ⚠ No se pudieron leer los SMS la última vez.
            </AppText>
          )}
          <OutlineButton label={scanning ? 'Buscando…' : 'Buscar ahora'} onPress={searchNow} />
          <PressableScale accessibilityRole="button" onPress={disable} style={styles.textButton}>
            <AppText variant="label" color="primary">Desactivar SINPE por SMS</AppText>
          </PressableScale>
        </View>
      }
    />
  );
}

function PrimaryButton({ label, disabled = false, onPress }: {
  label: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { palette } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.primary, { backgroundColor: palette.primary, opacity: disabled ? 0.6 : 1 }]}
    >
      <AppText variant="heading" color="onPrimary">{label}</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm,
  },
  content: { padding: spacing.lg, gap: spacing.md },
  points: { gap: spacing.sm },
  list: { padding: spacing.lg, gap: spacing.md },
  footer: { gap: spacing.sm, paddingTop: spacing.sm },
  primary: {
    minHeight: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center',
  },
  textButton: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
});
