import { parseThemeVariant, THEME_VARIANTS } from './themeVariant';

describe('parseThemeVariant', () => {
  it.each(THEME_VARIANTS)('reconoce %p', (variant) => {
    expect(parseThemeVariant(variant)).toBe(variant);
  });

  it.each([null, '', 'morado'])('usa verde y ámbar si la preferencia es %p', (value) => {
    expect(parseThemeVariant(value)).toBe('greenAmber');
  });
});
