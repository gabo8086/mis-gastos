import type { Category } from '../../domain/categories/category';

/**
 * Categorías iniciales. Los ids son fijos para que dos dispositivos compartan
 * las mismas categorías al combinar respaldos.
 */
export const DEFAULT_CATEGORIES: readonly Category[] = [
  { id: '5b0f6f0e-0001-4c1a-9a51-6d6973676101', name: 'Comida', icon: '🍽️' },
  { id: '5b0f6f0e-0002-4c1a-9a51-6d6973676102', name: 'Compras', icon: '🛍️' },
  { id: '5b0f6f0e-0003-4c1a-9a51-6d6973676103', name: 'SINPE', icon: '💳' },
  { id: '5b0f6f0e-0004-4c1a-9a51-6d6973676104', name: 'Transporte', icon: '🚌' },
  { id: '5b0f6f0e-0005-4c1a-9a51-6d6973676105', name: 'Servicios', icon: '💡' },
  { id: '5b0f6f0e-0006-4c1a-9a51-6d6973676106', name: 'Salud', icon: '💊' },
  { id: '5b0f6f0e-0007-4c1a-9a51-6d6973676107', name: 'Ocio', icon: '🎉' },
  { id: '5b0f6f0e-0008-4c1a-9a51-6d6973676108', name: 'Otros', icon: '📦' },
];
