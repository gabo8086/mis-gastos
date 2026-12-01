import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/tokens';

export function CategoryBadge({ icon, size = 44 }: { icon: string; size?: number }) {
  const { palette } = useTheme();
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={[styles.badge, { width: size, height: size, backgroundColor: palette.secondaryContainer }]}
    >
      <Text style={{ fontSize: size * 0.45 }} maxFontSizeMultiplier={1.2}>{icon}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: radius.full, alignItems: 'center', justifyContent: 'center' },
});
