import type { SQLiteDatabase } from 'expo-sqlite';

// Versión actual del esquema. Súbela cuando cambies las tablas.
const VERSION_BD = 1;

/**
 * Crea o actualiza las tablas. Se ejecuta UNA vez al abrir la app
 * (la llama <SQLiteProvider onInit={migrarBaseDeDatos}>).
 */
export async function migrarBaseDeDatos(db: SQLiteDatabase): Promise<void> {
  const fila = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const versionActual = fila?.user_version ?? 0;

  if (versionActual >= VERSION_BD) return; // ya está al día

  if (versionActual === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS reportes (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        titulo     TEXT    NOT NULL,
        categoria  TEXT    NOT NULL,
        barrio     TEXT    NOT NULL,
        resuelto   INTEGER NOT NULL DEFAULT 0,
        creado_en  TEXT    NOT NULL
      );
    `);
  }

  await db.execAsync(`PRAGMA user_version = ${VERSION_BD}`);
}