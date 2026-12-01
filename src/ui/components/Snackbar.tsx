import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { MIN_TOUCH, radius, spacing } from '../theme/tokens';
import { AppText } from './AppText';

interface SnackbarMessage {
  text: string;
  action?: { label: string; onPress: () => void };
}

type ShowSnackbar = (message: SnackbarMessage) => void;

interface SnackbarContextValue {
  message: SnackbarMessage | null;
  show: ShowSnackbar;
  dismiss: () => void;
}

const VISIBLE_MS = 7000;

const SnackbarContext = createContext<SnackbarContextValue | null>(null);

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

  const value = useMemo(() => ({ message, show, dismiss }), [message, show, dismiss]);
  return <SnackbarContext.Provider value={value}>{children}</SnackbarContext.Provider>;
}

/**
 * Muestra el aviso al pie de su contenedor. Solo lo incluyen las pantallas
 * donde no tapa controles.
 */
export function SnackbarHost() {
  const { message, dismiss } = useSnackbarContext();
  return message && <SnackbarView message={message} onDismiss={dismiss} />;
}

function SnackbarView({ message, onDismiss }: { message: SnackbarMessage; onDismiss: () => void }) {
  const { palette } = useTheme();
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

function useSnackbarContext(): SnackbarContextValue {
  const value = useContext(SnackbarContext);
  if (!value) throw new Error('useSnackbar debe usarse dentro de SnackbarProvider');
  return value;
}

export function useSnackbar(): ShowSnackbar {
  return useSnackbarContext().show;
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: spacing.xs,
    flexDirection: 'row', alignItems: 'center',
    minHeight: 56, paddingLeft: spacing.lg, paddingRight: spacing.sm,
    borderRadius: radius.sm, boxShadow: '0px 4px 16px rgba(0, 0, 0, 0.25)',
  },
  text: { flex: 1, paddingVertical: spacing.md },
  action: { minHeight: MIN_TOUCH, paddingHorizontal: spacing.md, justifyContent: 'center' },
});
