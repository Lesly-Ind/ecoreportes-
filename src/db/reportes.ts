import type { SQLiteDatabase } from 'expo-sqlite';

export type ReporteNuevo = {
  titulo: string;
  categoria: string;
  barrio: string;
};

export type Reporte = ReporteNuevo & {
  id: number;
  resuelto: boolean;
  creado_en: string;
};

type ReporteFila = Omit<Reporte, 'resuelto'> & {
  resuelto: number;
};

const CATEGORIAS_VALIDAS = ['Basura', 'Agua', 'Aire', 'Ruido', 'Otro'];

export function validarReporte(reporte: ReporteNuevo): string | null {
  if (reporte.titulo.trim().length < 4) {
    return 'El título debe tener al menos 4 caracteres.';
  }
  if (!CATEGORIAS_VALIDAS.includes(reporte.categoria)) {
    return 'Selecciona una categoría válida.';
  }
  if (reporte.barrio.trim().length < 2) {
    return 'Indica el barrio donde ocurre el problema.';
  }
  return null;
}

export async function listarReportes(db: SQLiteDatabase): Promise<Reporte[]> {
  const filas = await db.getAllAsync<ReporteFila>(
    'SELECT id, titulo, categoria, barrio, resuelto, creado_en FROM reportes ORDER BY id DESC'
  );
  return filas.map((fila) => ({ ...fila, resuelto: fila.resuelto === 1 }));
}

export async function crearReporte(
  db: SQLiteDatabase,
  reporte: ReporteNuevo
): Promise<void> {
  await db.runAsync(
    'INSERT INTO reportes (titulo, categoria, barrio, creado_en) VALUES (?, ?, ?, ?)',
    reporte.titulo.trim(),
    reporte.categoria,
    reporte.barrio.trim(),
    new Date().toISOString()
  );
}

export async function cambiarEstadoReporte(
  db: SQLiteDatabase,
  id: number,
  resuelto: boolean
): Promise<void> {
  await db.runAsync('UPDATE reportes SET resuelto = ? WHERE id = ?', resuelto ? 1 : 0, id);
}

export async function eliminarReporte(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM reportes WHERE id = ?', id);
}
