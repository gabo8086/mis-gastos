import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import {
  initSinpeCursor, loadSinpeEnabled, saveSinpeEnabled, sinpeCursor,
} from '../../data/preferences/sinpePreference';
import { scanSinpe } from '../../data/sinpe/scanSinpe';
import { setSinpeStatus } from '../../data/sinpe/sinpeRepository';
import {
  canReadSms, hasSmsPermission, requestSmsPermission, smsSource, type SmsPermission,
} from '../../data/sinpe/smsReader';
import { monthOf, monthRange } from '../../domain/dates/dates';

/**
 * `unavailable`: Expo Go o web. `needs-permission`: activado, pero Android no deja leer
 * los SMS (lo negaron o es un ajuste restringido).
 */
export type SinpeStatus = 'loading' | 'unavailable' | 'off' | 'needs-permission' | 'on';

interface SinpeContextValue {
  status: SinpeStatus;
  /** Cambia cada vez que cambian los SINPE pendientes. */
  revision: number;
  scanning: boolean;
  /** El último intento de leer los SMS falló. */
  scanFailed: boolean;
  enable: () => Promise<SmsPermission>;
  disable: () => Promise<void>;
  /** Busca SINPE nuevos; devuelve cuántos encontró. */
  scan: () => Promise<number>;
  dismiss: (receipt: string) => Promise<void>;
  restore: (receipt: string) => Promise<void>;
}

const SinpeContext = createContext<SinpeContextValue | null>(null);

export function SinpeProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [status, setStatus] = useState<SinpeStatus>('loading');
  const [revision, setRevision] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [scanFailed, setScanFailed] = useState(false);
  const scanningRef = useRef(false);

  const bump = useCallback(() => setRevision((current) => current + 1), []);

  const scan = useCallback(async () => {
    if (scanningRef.current) return 0;
    scanningRef.current = true;
    setScanning(true);
    try {
      const added = await scanSinpe(db, smsSource, sinpeCursor);
      setScanFailed(false);
      if (added > 0) bump();
      return added;
    } catch (error) {
      setScanFailed(true);
      throw error;
    } finally {
      scanningRef.current = false;
      setScanning(false);
    }
  }, [db, bump]);

  /** Revisa el estado y, si se puede, busca SINPE nuevos. */
  const refresh = useCallback(async () => {
    if (!canReadSms()) {
      setStatus('unavailable');
      return;
    }
    if (!(await loadSinpeEnabled())) {
      setStatus('off');
      return;
    }
    if (!(await hasSmsPermission())) {
      setStatus('needs-permission');
      return;
    }
    setStatus('on');
    await scan().catch(() => undefined);
  }, [scan]);

  useEffect(() => {
    refresh();
    // Al volver a la app, por ejemplo desde los mensajes o desde los ajustes.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  const enable = useCallback(async () => {
    // La primera vez revisa desde el inicio del mes, aunque el permiso llegue después.
    await initSinpeCursor(monthRange(monthOf(Date.now())).start);
    await saveSinpeEnabled(true);
    const permission = await requestSmsPermission();
    if (permission !== 'granted') {
      setStatus('needs-permission');
      return permission;
    }
    setStatus('on');
    await scan().catch(() => undefined);
    return permission;
  }, [scan]);

  const disable = useCallback(async () => {
    await saveSinpeEnabled(false);
    setStatus('off');
  }, []);

  const dismiss = useCallback(async (receipt: string) => {
    await setSinpeStatus(db, receipt, 'dismissed');
    bump();
  }, [db, bump]);

  const restore = useCallback(async (receipt: string) => {
    await setSinpeStatus(db, receipt, 'pending');
    bump();
  }, [db, bump]);

  const value = useMemo(
    () => ({ status, revision, scanning, scanFailed, enable, disable, scan, dismiss, restore }),
    [status, revision, scanning, scanFailed, enable, disable, scan, dismiss, restore],
  );
  return <SinpeContext.Provider value={value}>{children}</SinpeContext.Provider>;
}

export function useSinpe(): SinpeContextValue {
  const value = useContext(SinpeContext);
  if (!value) throw new Error('useSinpe debe usarse dentro de SinpeProvider');
  return value;
}
