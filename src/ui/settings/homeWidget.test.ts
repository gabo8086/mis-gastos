import { Linking, Platform } from 'react-native';

import { canAddWidget } from './homeWidget';

describe('canAddWidget', () => {
  const platform = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    Platform.OS = 'android';
  });

  afterEach(() => {
    Platform.OS = platform;
  });

  it('se ofrece cuando la app instalada puede atender el enlace', async () => {
    jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
    expect(await canAddWidget()).toBe(true);
  });

  it('no se ofrece donde el enlace no existe, como en Expo Go', async () => {
    jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(false);
    expect(await canAddWidget()).toBe(false);
  });

  it('no se ofrece si la consulta falla', async () => {
    jest.spyOn(Linking, 'canOpenURL').mockRejectedValue(new Error('sin respuesta'));
    expect(await canAddWidget()).toBe(false);
  });

  it('no se consulta fuera de Android', async () => {
    Platform.OS = 'ios';
    const canOpen = jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
    expect(await canAddWidget()).toBe(false);
    expect(canOpen).not.toHaveBeenCalled();
  });
});
