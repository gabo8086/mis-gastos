import { Linking, Platform } from 'react-native';

// Lo atiende la actividad que genera plugins/withQuickExpenseWidget.js.
const PIN_URL = 'misgastos-widget://pin';

/** Solo existe en la app instalada, no en Expo Go. */
export async function canAddWidget(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  try {
    return await Linking.canOpenURL(PIN_URL);
  } catch {
    return false;
  }
}

/** Android muestra su propia confirmación antes de agregarlo. */
export async function requestWidget(): Promise<void> {
  await Linking.openURL(PIN_URL);
}
