import { formatCategoryNames, type Category } from './category';
import { checkCategoryName, MAX_CATEGORY_NAME_LENGTH } from './categoryName';
import { toggleCategory, visibleCategories } from './selection';

const list = (...names: string[]): Category[] => names.map((name) => ({ id: name, name }));

describe('formatCategoryNames', () => {
  it('une los nombres', () => {
    expect(formatCategoryNames(list('Ocio', 'Comida'))).toBe('Ocio + Comida');
  });
});

describe('checkCategoryName', () => {
  const existing = list('Comida', 'Educación');

  it('limpia espacios sobrantes', () => {
    expect(checkCategoryName('  Regalos   y  fiestas ', existing)).toEqual({
      ok: true, name: 'Regalos y fiestas',
    });
  });

  it.each(['', '   '])('rechaza el nombre vacío %p', (input) => {
    expect(checkCategoryName(input, existing)).toEqual({ ok: false, error: 'Escribe un nombre' });
  });

  it.each(['comida', ' COMIDA ', 'Cómida'])('detecta %p como repetida', (input) => {
    expect(checkCategoryName(input, existing)).toEqual({
      ok: false, error: 'Ya existe la categoría «Comida»',
    });
  });

  it('detecta repetidas aunque falte la tilde', () => {
    expect(checkCategoryName('educacion', existing).ok).toBe(false);
  });

  it('limita el largo', () => {
    expect(checkCategoryName('a'.repeat(MAX_CATEGORY_NAME_LENGTH), []).ok).toBe(true);
    expect(checkCategoryName('a'.repeat(MAX_CATEGORY_NAME_LENGTH + 1), []).ok).toBe(false);
  });
});

describe('toggleCategory', () => {
  it('marca varias en el orden elegido', () => {
    expect(toggleCategory(toggleCategory([], 'ocio'), 'comida')).toEqual(['ocio', 'comida']);
  });

  it('quita una categoría al tocarla otra vez', () => {
    expect(toggleCategory(['ocio', 'comida'], 'ocio')).toEqual(['comida']);
  });
});

describe('visibleCategories', () => {
  const categories = list('a', 'b', 'c', 'd', 'e');

  it('muestra las primeras y las marcadas', () => {
    expect(visibleCategories(categories, ['e'], 2)).toEqual(list('a', 'b', 'e'));
  });

  it('muestra todas si solo se ocultaría una', () => {
    expect(visibleCategories(categories, [], 4)).toEqual(categories);
  });
});
