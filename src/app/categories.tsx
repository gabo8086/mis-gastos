import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { CategoryUsage } from '../domain/categories/category';
import { AppText } from '../ui/components/AppText';
import { CategoryPill } from '../ui/components/CategoryPill';
import { IconButton } from '../ui/components/IconButton';
import { PressableScale } from '../ui/components/PressableScale';
import { SnackbarHost, useSnackbar } from '../ui/components/Snackbar';
import { StateMessage } from '../ui/components/StateMessage';
import { useExpenses } from '../ui/expenses/ExpensesProvider';
import { NewCategoryDialog } from '../ui/expenses/NewCategoryDialog';
import { useCategoryUsage } from '../ui/expenses/queries';
import { CategoryDialog } from '../ui/settings/CategoryDialog';
import { useTheme } from '../ui/theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../ui/theme/tokens';

export default function CategoriesScreen() {
  const router = useRouter();
  const { palette } = useTheme();
  const query = useCategoryUsage();
  const showSnackbar = useSnackbar();
  const { addCategory, editCategory, removeCategory } = useExpenses();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<CategoryUsage | null>(null);

  const categories = query.status === 'ready' ? query.data : [];

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <IconButton glyph="‹" glyphSize={36} label="Volver" onPress={() => router.back()} />
        <AppText variant="title" accessibilityRole="header" style={styles.title}>Categorías</AppText>
      </View>

      <View style={styles.screen}>
        {query.status === 'error' ? (
          <StateMessage
            icon="⚠️"
            title="No se pudieron cargar las categorías"
            body="Siguen guardadas en el teléfono."
            action={{ label: 'Intentar de nuevo', onPress: query.retry }}
          />
        ) : (
          <FlatList
            data={categories}
            keyExtractor={({ id }) => id}
            contentContainerStyle={styles.list}
            ListHeaderComponent={
              <AppText variant="caption" color="onSurfaceVariant">
                De la más usada a la menos usada. Toca una para renombrarla o eliminarla.
              </AppText>
            }
            renderItem={({ item }) => <CategoryRow category={item} onPress={() => setEditing(item)} />}
          />
        )}
        <SnackbarHost />
      </View>

      {query.status === 'ready' && (
        <View style={styles.footer}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Nueva categoría"
            onPress={() => setCreating(true)}
            style={[styles.add, { backgroundColor: palette.primary, boxShadow: palette.shadow }]}
          >
            <AppText variant="heading" color="onPrimary">+  Nueva categoría</AppText>
          </PressableScale>
        </View>
      )}

      {creating && (
        <NewCategoryDialog
          existing={categories}
          hint="Estará disponible al registrar un gasto."
          onCreate={async (name) => {
            await addCategory(name);
            showSnackbar({ text: `Categoría creada: ${name}` });
          }}
          onClose={() => setCreating(false)}
        />
      )}
      {editing && (
        <CategoryDialog
          category={editing}
          others={categories.filter(({ id }) => id !== editing.id)}
          onRename={async (name) => {
            await editCategory(editing.id, name);
            showSnackbar({ text: `«${editing.name}» ahora se llama «${name}»` });
          }}
          onDelete={async (moveToId) => {
            await removeCategory(editing.id, moveToId);
            showSnackbar({ text: `Categoría eliminada: ${editing.name}` });
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </SafeAreaView>
  );
}

function CategoryRow({ category, onPress }: { category: CategoryUsage; onPress: () => void }) {
  const { palette } = useTheme();
  const { name, expenseCount } = category;
  const usage = expenseCount === 0 ? 'Sin gastos' : expenseCount === 1 ? '1 gasto' : `${expenseCount} gastos`;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${usage}`}
      accessibilityHint="Renombrar o eliminar"
      onPress={onPress}
      style={[styles.row, { backgroundColor: palette.surface, boxShadow: palette.shadow }]}
    >
      <View style={styles.name}><CategoryPill name={name} /></View>
      <AppText variant="caption" color="onSurfaceVariant">{usage}</AppText>
      <AppText variant="title" color="onSurfaceVariant" maxFontSizeMultiplier={1.2}>›</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm,
  },
  title: { flex: 1 },
  list: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: spacing.sm },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: MIN_TOUCH,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md,
  },
  name: { flex: 1, alignItems: 'flex-start' },
  footer: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  add: { minHeight: 56, borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
});
