import { StyleSheet, Text } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius } from '../theme/tokens';
import { PressableScale } from './PressableScale';

interface IconButtonProps {
  glyph: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  glyphSize?: number;
}

export function IconButton({ glyph, label, onPress, disabled = false, glyphSize = 24 }: IconButtonProps) {
  const { palette } = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      android_ripple={{ color: palette.outline, borderless: true, radius: MIN_TOUCH / 2 }}
      style={[styles.button, { opacity: disabled ? 0.3 : 1 }]}
    >
      <Text style={{ color: palette.onSurface, fontSize: glyphSize }} maxFontSizeMultiplier={1.2}>
        {glyph}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: {
    width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: radius.full,
    alignItems: 'center', justifyContent: 'center',
  },
});
