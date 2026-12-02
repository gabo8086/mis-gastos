import {
  BACKUP_APP, BACKUP_VERSION, backupFileName, createBackup, parseBackup, serializeBackup,
  type Backup,
} from './backup';

const food = { id: 'cat-comida', name: 'Comida' };
const fun = { id: 'cat-ocio', name: 'Ocio' };
const unused = { id: 'cat-mascotas', name: 'Mascotas' };
const lunch = {
  id: 'gasto-1', amount: 7200, categoryIds: [fun.id, food.id], description: 'Almuerzo',
  dateMillis: 1728918000000,
};

function backupJson(changes: Record<string, unknown> = {}): string {
  return JSON.stringify({
    app: BACKUP_APP,
    version: 1,
    exportedAt: '2026-10-14T15:00:00Z',
    categories: [fun, food, unused],
    expenses: [lunch],
    ...changes,
  });
}

function errorOf(text: string): string {
  const result = parseBackup(text);
  if (result.ok) throw new Error('Se esperaba un respaldo inválido');
  return result.error;
}

describe('createBackup', () => {
  it('usa el formato acordado, con todas las categorías', () => {
    const backup = createBackup([fun, food, unused], [lunch], Date.UTC(2026, 9, 14, 15, 0, 0, 123));
    expect(backup).toEqual({
      app: 'expense-buddy',
      version: 1,
      exportedAt: '2026-10-14T15:00:00Z',
      categories: [fun, food, unused],
      expenses: [lunch],
    });
  });

  it('no incluye campos de más', () => {
    const backup = createBackup(
      [{ ...food, expenseCount: 3 } as typeof food],
      [{ ...lunch, categories: [] } as typeof lunch],
      0,
    );
    expect(Object.keys(backup.categories[0])).toEqual(['id', 'name']);
    expect(Object.keys(backup.expenses[0])).toEqual([
      'id', 'amount', 'categoryIds', 'description', 'dateMillis',
    ]);
  });

  it('se puede leer de vuelta sin cambios', () => {
    const backup = createBackup([fun, food, unused], [lunch], Date.now());
    expect(parseBackup(serializeBackup(backup))).toEqual({ ok: true, backup });
  });
});

describe('backupFileName', () => {
  it('lleva la fecha local del día', () => {
    expect(backupFileName(new Date(2026, 0, 5, 23, 59).getTime()))
      .toBe('expense-buddy-respaldo-2026-01-05.json');
  });
});

describe('parseBackup', () => {
  it('acepta un respaldo válido e ignora campos desconocidos', () => {
    const result = parseBackup(backupJson({ extra: true }));
    expect(result.ok).toBe(true);
    const { backup } = result as { backup: Backup };
    expect(backup.version).toBe(BACKUP_VERSION);
    expect(backup.categories).toEqual([fun, food, unused]);
    expect(backup.expenses).toEqual([lunch]);
    expect(backup).not.toHaveProperty('extra');
  });

  it('acepta un respaldo sin gastos', () => {
    expect(parseBackup(backupJson({ expenses: [] })).ok).toBe(true);
  });

  it.each([
    ['texto que no es JSON', 'hola'],
    ['JSON de otra app', JSON.stringify({ app: 'otra', version: 1 })],
    ['una lista', '[]'],
    ['sin versión', backupJson({ version: undefined })],
    ['versión con decimales', backupJson({ version: 1.5 })],
  ])('rechaza %s', (_case, text) => {
    expect(errorOf(text)).toBe('Este archivo no es un respaldo de Mis Gastos.');
  });

  it('pide actualizar la app si el respaldo es de una versión más nueva', () => {
    expect(errorOf(backupJson({ version: 2 }))).toMatch(/versión más nueva/);
  });

  it.each([
    ['sin fecha de creación', { exportedAt: 'ayer' }, 'no tiene fecha de creación'],
    ['sin categorías', { categories: undefined }, 'faltan las categorías'],
    ['categoría repetida', { categories: [food, food] }, 'la categoría 2 está repetida'],
    ['categoría sin nombre', { categories: [{ id: 'x', name: '  ' }] }, 'la categoría 1 no tiene un nombre válido'],
    ['categoría sin id', { categories: [{ name: 'Comida' }] }, 'la categoría 1 no tiene identificador'],
    ['sin gastos', { expenses: null }, 'faltan los gastos'],
    ['gasto repetido', { expenses: [lunch, lunch] }, 'el gasto 2 está repetido'],
    ['monto con decimales', { expenses: [{ ...lunch, amount: 7200.5 }] }, 'el gasto 1 tiene un monto inválido'],
    ['monto en texto', { expenses: [{ ...lunch, amount: '7200' }] }, 'el gasto 1 tiene un monto inválido'],
    ['monto cero', { expenses: [{ ...lunch, amount: 0 }] }, 'el gasto 1 tiene un monto inválido'],
    ['monto sobre el máximo', { expenses: [{ ...lunch, amount: 1_000_000_000 }] }, 'el gasto 1 tiene un monto inválido'],
    ['nota que no es texto', { expenses: [{ ...lunch, description: null }] }, 'el gasto 1 tiene una nota inválida'],
    ['fecha inválida', { expenses: [{ ...lunch, dateMillis: '2026-10-14' }] }, 'el gasto 1 tiene una fecha inválida'],
    ['gasto sin categoría', { expenses: [{ ...lunch, categoryIds: [] }] }, 'el gasto 1 no tiene categoría'],
    ['categoría repetida en un gasto', { expenses: [{ ...lunch, categoryIds: [food.id, food.id] }] }, 'el gasto 1 repite una categoría'],
    ['categoría inexistente', { expenses: [{ ...lunch, categoryIds: ['otra'] }] }, 'el gasto 1 usa una categoría que no está en el respaldo'],
  ])('rechaza un respaldo %s y dice por qué', (_case, changes, detail) => {
    expect(errorOf(backupJson(changes))).toBe(
      `El respaldo está dañado: ${detail}. Tus datos no cambiaron.`,
    );
  });

  it('limpia los espacios de los nombres', () => {
    const result = parseBackup(backupJson({ categories: [{ id: 'x', name: '  Mis   cosas ' }], expenses: [] }));
    expect(result.ok && result.backup.categories).toEqual([{ id: 'x', name: 'Mis cosas' }]);
  });
});
