import type { SQLiteDatabase } from 'expo-sqlite';

const VERSION_BD = 3;

export async function migrarBaseDeDatos(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON');

  const fila = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const versionActual = fila?.user_version ?? 0;
  if (versionActual >= VERSION_BD) return;

  if (versionActual === 0) {
    await db.execAsync('PRAGMA journal_mode = WAL');
  }

  await db.withTransactionAsync(async () => {
    if (versionActual === 0) {
      // Versión 1: esquema original de reportes de la Semana 7.
      await db.execAsync(
        'CREATE TABLE IF NOT EXISTS reportes (' +
          'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
          'titulo TEXT NOT NULL, ' +
          'categoria TEXT NOT NULL, ' +
          'barrio TEXT NOT NULL, ' +
          'resuelto INTEGER NOT NULL DEFAULT 0, ' +
          'creado_en TEXT NOT NULL)'
      );
      await db.execAsync('PRAGMA user_version = 1');
    }

    if (versionActual < 2) {
      // Versión 2: cuentas, sesiones y propietario de reportes.
      await db.execAsync(
        'CREATE TABLE IF NOT EXISTS usuarios (' +
          'id INTEGER PRIMARY KEY AUTOINCREMENT, ' +
          'nombre TEXT NOT NULL, ' +
          'correo TEXT NOT NULL UNIQUE, ' +
          'hash TEXT NOT NULL, ' +
          'sal TEXT NOT NULL, ' +
          'creado_en TEXT NOT NULL)'
      );
      await db.execAsync(
        'CREATE TABLE IF NOT EXISTS sesiones (' +
          'token TEXT PRIMARY KEY, ' +
          'usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE, ' +
          'expira_en TEXT NOT NULL)'
      );
      await db.execAsync(
        'ALTER TABLE reportes ADD COLUMN usuario_id INTEGER REFERENCES usuarios(id)'
      );
    }

    if (versionActual < 3) {
      // Las filas existentes conservan sus datos y reciben NULL en foto_uri.
      await db.execAsync('ALTER TABLE reportes ADD COLUMN foto_uri TEXT');
    }

    await db.execAsync('PRAGMA user_version = 3');
  });
}
