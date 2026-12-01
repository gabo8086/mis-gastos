import { INITIAL_CATEGORIES } from '../../data/db/migrations';
import { DEFAULT_QUICK_CATEGORY_ID, resolveQuickCategory } from './quickCategory';

const categories = [{ id: 'a', name: 'Comida' }, { id: 'b', name: 'Otros' }];

describe('resolveQuickCategory', () => {
  it('usa la categoría elegida', () => {
    expect(resolveQuickCategory(categories, 'b')).toEqual(categories[1]);
  });

  it('usa la más usada si la elegida ya no existe', () => {
    expect(resolveQuickCategory(categories, 'borrada')).toEqual(categories[0]);
  });

  it('devuelve null si no hay categorías', () => {
    expect(resolveQuickCategory([], 'b')).toBeNull();
  });

  it('por defecto es «Otros»', () => {
    const initial = INITIAL_CATEGORIES.find(({ id }) => id === DEFAULT_QUICK_CATEGORY_ID);
    expect(initial?.name).toBe('Otros');
  });
});
