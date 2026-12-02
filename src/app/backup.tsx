import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { pickBackupFile, saveBackupFile } from '../data/backup/backupFiles';
import {
  backupFileName, createBackup, parseBackup, serializeBackup, type Backup,
} from '../domain/backup/backup';
import { countExpenses } from '../domain/backup/importPlan';
import { AppText } from '../ui/components/AppText';
import { IconButton } from '../ui/components/IconButton';
import { useExpenses, type ImportPreview } from '../ui/expenses/ExpensesProvider';
import { ImportDialog } from '../ui/settings/ImportDialog';
import { SettingsLink } from '../ui/settings/SettingsLink';
import { useTheme } from '../ui/theme/ThemeProvider';
import { radius, spacing } from '../ui/theme/tokens';

type Notice = { kind: 'success' | 'error'; text: string };

export default function BackupScreen() {
  const router = useRouter();
  const { palette } = useTheme();
  const { readBackup, previewImport, combineImport, replaceImport } = useExpenses();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);
  const [pending, setPending] = useState<{ backup: Backup; preview: ImportPreview } | null>(null);
  const busyRef = useRef(false);

  /** Evita abrir dos selectores de archivos a la vez. */
  const guard = async (kind: 'export' | 'import', task: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(kind);
    setNotice(null);
    try {
      await task();
    } finally {
      busyRef.current = false;
      setBusy(null);
    }
  };

  const exportBackup = () =>
    guard('export', async () => {
      try {
        const now = Date.now();
        const { categories, expenses } = await readBackup();
        const content = serializeBackup(createBackup(categories, expenses, now));
        const savedAs = await saveBackupFile(backupFileName(now), content);
        if (savedAs !== null) {
          setNotice({
            kind: 'success',
            text: `Guardado «${savedAs}» con ${countExpenses(expenses.length)}.`,
          });
        }
      } catch {
        setNotice({
          kind: 'error',
          text: 'No se pudo guardar el respaldo. Prueba con otra carpeta.',
        });
      }
    });

  const importBackup = () =>
    guard('import', async () => {
      try {
        const text = await pickBackupFile();
        if (text === null) return;
        const result = parseBackup(text);
        if (!result.ok) {
          setNotice({ kind: 'error', text: result.error });
          return;
        }
        setPending({ backup: result.backup, preview: await previewImport(result.backup) });
      } catch {
        setNotice({
          kind: 'error',
          text: 'No se pudo leer el archivo. Tus datos no cambiaron.',
        });
      }
    });

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <IconButton glyph="‹" glyphSize={36} label="Volver" onPress={() => router.back()} />
        <AppText variant="title" accessibilityRole="header">Respaldo</AppText>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText color="onSurfaceVariant">
          Tus gastos solo están en este teléfono. Guarda un respaldo de vez en cuando en una
          carpeta que elijas, para no perderlos si cambias o pierdes el teléfono.
        </AppText>
        <SettingsLink
          title={busy === 'export' ? 'Exportando…' : 'Exportar respaldo'}
          detail="Guarda un archivo con todos tus gastos y categorías"
          onPress={exportBackup}
        />
        <SettingsLink
          title={busy === 'import' ? 'Abriendo…' : 'Importar respaldo'}
          detail="Recupera gastos de un archivo de respaldo"
          onPress={importBackup}
        />
        {notice && (
          <View
            style={[
              styles.notice,
              {
                backgroundColor:
                  notice.kind === 'success' ? palette.primaryContainer : palette.errorContainer,
              },
            ]}
          >
            <AppText
              accessibilityLiveRegion="polite"
              color={notice.kind === 'success' ? 'onPrimaryContainer' : 'onSurface'}
            >
              {notice.kind === 'success' ? '✓ ' : '⚠ '}
              {notice.text}
            </AppText>
          </View>
        )}
      </ScrollView>

      {pending && (
        <ImportDialog
          backup={pending.backup}
          preview={pending.preview}
          onCombine={() => combineImport(pending.preview.plan)}
          onReplace={() => replaceImport(pending.backup)}
          onDone={(text) => {
            setPending(null);
            setNotice({ kind: 'success', text });
          }}
          onClose={() => setPending(null)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm,
  },
  content: { padding: spacing.lg, gap: spacing.md },
  notice: { borderRadius: radius.md, padding: spacing.md },
});
