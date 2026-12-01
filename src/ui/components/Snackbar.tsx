import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';
import { AppText } from './AppText';

interface SnackbarMessage {
  text: string;
  action?: { label: string; onPress: () => void };
}

type ShowSnackbar = (message: SnackbarMessage) => void;

const VISIBLE_MS = 7000;
/** Deja libre el botón principal de la pantalla. */
const BOTTOM_OFFSET = 88;

const SnackbarContext = createContext<ShowSnackbar | null>(null);

export function SnackbarProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<SnackbarMessage | null>(null);
  const show = useCallback<ShowSnackbar>((next) => {
    setMessage({ ...next });
    AccessibilityInfo.announceForAccessibility(
      next.action ? `${next.text}. ${next.action.label} disponible.` : next.text,
    );
  }, []);
  const dismiss = useCallback(() => setMessage(null), []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(dismiss, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message, dismiss]);

  return (
    <SnackbarContext.Provider value={show}>
      {children}
      {message && <SnackbarView message={message} onDismiss={dismiss} />}
    </SnackbarContext.Provider>
  );
}

function SnackbarView({ message, onDismiss }: { message: SnackbarMessage; onDismiss: () => void }) {
  const { palette } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: 180, useNativeDriver: true }).start();
  }, [message, progress]);

  const translateY = useMemo(
    () => progress.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }),
    [progress],
  );

  return (
    <Animated.View
      style={[
        styles.container,
        {
          bottom: bottom + BOTTOM_OFFSET,
          backgroundColor: palette.inverseSurface,
          opacity: progress,
          transform: [{ translateY }],
        },
      ]}
    >
      <AppText color="inverseOnSurface" style={styles.text}>{message.text}</AppText>
      {message.action && (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            onDismiss();
            message.action?.onPress();
          }}
          style={styles.action}
        >
          <AppText variant="label" color="inversePrimary">{message.action.label}</AppText>
        </Pressable>
      )}
    </Animated.View>
  );
}

export function useSnackbar(): ShowSnackbar {
  const show = useContext(SnackbarContext);
  if (!show) throw new Error('useSnackbar debe usarse dentro de SnackbarProvider');
  return show;
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute', left: spacing.lg, right: spacing.lg,
    flexDirection: 'row', alignItems: 'center',
    minHeight: 56, paddingLeft: spacing.lg, paddingRight: spacing.sm,
    borderRadius: radius.sm, boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.25)',
  },
  text: { flex: 1, paddingVertical: spacing.md },
  action: { minHeight: MIN_TOUCH, paddingHorizontal: spacing.md, justifyContent: 'center' },
});
