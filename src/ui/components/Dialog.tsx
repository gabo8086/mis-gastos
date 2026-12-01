import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** Ventana centrada que se cierra al tocar fuera o con el botón Atrás. */
export function Dialog({ title, onClose, children }: DialogProps) {
  const { palette } = useTheme();
  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <Pressable accessible={false} style={styles.backdrop} onPress={onClose} />
        <View accessibilityViewIsModal style={[styles.dialog, { backgroundColor: palette.surface }]}>
          <AppText variant="title" accessibilityRole="header">{title}</AppText>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface DialogButtonProps {
  label: string;
  kind?: 'text' | 'filled' | 'danger';
  disabled?: boolean;
  onPress: () => void;
}

export function DialogButton({ label, kind = 'text', disabled = false, onPress }: DialogButtonProps) {
  const { palette } = useTheme();
  const backgroundColor = { text: 'transparent', filled: palette.primary, danger: palette.error }[kind];
  const color = ({ text: 'primary', filled: 'onPrimary', danger: 'onError' } as const)[kind];
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, { backgroundColor, opacity: disabled ? 0.6 : 1 }]}
    >
      <AppText variant="label" color={color}>{label}</AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  backdrop: {
    position: 'absolute', top: 0, right: 0, bottom: 0, left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  dialog: { borderRadius: radius.xl, padding: spacing.xl, gap: spacing.md },
  button: {
    minHeight: MIN_TOUCH, justifyContent: 'center', alignItems: 'center',
    paddingHorizontal: spacing.xl, borderRadius: radius.full,
  },
});
