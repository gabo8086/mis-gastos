import { Directory, File } from 'expo-file-system';

const JSON_TYPE = 'application/json';

/** El sistema lanza un error al cancelar el selector; aquí se distingue de un fallo real. */
function isCancelled(error: unknown): boolean {
  return error instanceof Error && /cancel/i.test(`${error.message} ${(error as { code?: string }).code ?? ''}`);
}

/**
 * Pide una carpeta y guarda ahí el archivo. Devuelve el nombre con que quedó guardado
 * (Android le agrega un número si ya existe uno igual), o `null` si el usuario canceló.
 */
export async function saveBackupFile(name: string, content: string): Promise<string | null> {
  let directory: Directory;
  try {
    directory = await Directory.pickDirectoryAsync();
  } catch (error) {
    if (isCancelled(error)) return null;
    throw error;
  }
  const file = directory.createFile(name, JSON_TYPE);
  file.write(content);
  return file.name;
}

/** Pide un archivo JSON y devuelve su texto, o `null` si el usuario canceló. */
export async function pickBackupFile(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: [JSON_TYPE] });
  if (picked.canceled) return null;
  return picked.result.text();
}
