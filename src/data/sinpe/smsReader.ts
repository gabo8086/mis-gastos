import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

import type { SmsMessage } from '../../domain/sinpe/bcrSms';
import type { SmsBox, SmsSource } from './scanSinpe';

// Lo genera plugins/withSmsReader.js; no existe en Expo Go ni en la web.
interface NativeSmsReader {
  read(box: SmsBox, since: number, like: string): Promise<SmsMessage[]>;
}

const native = NativeModules.MisGastosSms as NativeSmsReader | undefined;

export type SmsPermission = 'granted' | 'denied' | 'blocked';

/** Solo la app instalada (APK) puede leer SMS. */
export function canReadSms(): boolean {
  return Platform.OS === 'android' && native != null;
}

export const smsSource: SmsSource = {
  read(box, since, like) {
    if (!native) return Promise.reject(new Error('Leer SMS no está disponible.'));
    return native.read(box, since, like);
  },
};

export async function hasSmsPermission(): Promise<boolean> {
  if (!canReadSms()) return false;
  return PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.READ_SMS);
}

/**
 * Pide el permiso. `blocked` significa que Android ya no muestra el diálogo, o que lo
 * restringe por ser una app instalada fuera de la Play Store.
 */
export async function requestSmsPermission(): Promise<SmsPermission> {
  if (!canReadSms()) return 'blocked';
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_SMS);
  if (result === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
  if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return 'blocked';
  return 'denied';
}
