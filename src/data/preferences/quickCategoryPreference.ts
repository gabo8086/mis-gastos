import Storage from 'expo-sqlite/kv-store';

import { DEFAULT_QUICK_CATEGORY_ID } from '../../domain/categories/quickCategory';

const QUICK_CATEGORY_KEY = 'quickCategoryId';

/** Si la preferencia no se puede leer, usa la inicial. */
export async function loadQuickCategoryId(): Promise<string> {
  try {
    return (await Storage.getItemAsync(QUICK_CATEGORY_KEY)) ?? DEFAULT_QUICK_CATEGORY_ID;
  } catch {
    return DEFAULT_QUICK_CATEGORY_ID;
  }
}

export function saveQuickCategoryId(id: string): Promise<void> {
  return Storage.setItemAsync(QUICK_CATEGORY_KEY, id);
}
