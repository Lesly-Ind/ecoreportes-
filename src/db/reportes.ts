import type { SQLiteDatabase } from 'expo-sqlite';

export type ReporteNuevo = {
  titulo: string;
  categoria: string;
  barrio: string;
  foto_uri?: string | null;
};

export type Reporte = ReporteNuevo & {
  id: number;
  usuario_id: number;
  resuelto: boolean;
  creado_en: string;
};

export type CategoriaReporte = 'Todas' | 'Basura' | 'Agua' | 'Aire' | 'Ruido' | 'Otro';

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

function convertirFilas(filas: ReporteFila[]): Reporte[] {
  return filas.map((fila) => ({ ...fila, resuelto: fila.resuelto === 1 }));
}

export async function listarReportes(
  db: SQLiteDatabase,
  usuarioId: number
): Promise<Reporte[]> {
  const filas = await db.getAllAsync<ReporteFila>(
    'SELECT id, usuario_id, titulo, categoria, barrio, foto_uri, resuelto, creado_en FROM reportes WHERE usuario_id = ? ORDER BY id DESC',
    usuarioId
  );
  return convertirFilas(filas);
}

export async function listarReportesPorCategoria(
  db: SQLiteDatabase,
  usuarioId: number,
  categoria: CategoriaReporte
): Promise<Reporte[]> {
  if (categoria === 'Todas') return listarReportes(db, usuarioId);

  const filas = await db.getAllAsync<ReporteFila>(
    'SELECT id, usuario_id, titulo, categoria, barrio, foto_uri, resuelto, creado_en FROM reportes WHERE usuario_id = ? AND categoria = ? ORDER BY id DESC',
    usuarioId,
    categoria
  );
  return convertirFilas(filas);
}

export async function crearReporte(
  db: SQLiteDatabase,
  usuarioId: number,
  reporte: ReporteNuevo
): Promise<void> {
  await db.runAsync(
    'INSERT INTO reportes (usuario_id, titulo, categoria, barrio, creado_en, foto_uri) VALUES (?, ?, ?, ?, ?, ?)',
    usuarioId,
    reporte.titulo.trim(),
    reporte.categoria,
    reporte.barrio.trim(),
    new Date().toISOString(),
    reporte.foto_uri ?? null
  );
}

export async function cambiarEstadoReporte(
  db: SQLiteDatabase,
  id: number,
  usuarioId: number,
  resuelto: boolean
): Promise<void> {
  await db.runAsync(
    'UPDATE reportes SET resuelto = ? WHERE id = ? AND usuario_id = ?',
    resuelto ? 1 : 0,
    id,
    usuarioId
  );
}

export async function eliminarReporte(
  db: SQLiteDatabase,
  id: number,
  usuarioId: number
): Promise<void> {
  await db.runAsync('DELETE FROM reportes WHERE id = ? AND usuario_id = ?', id, usuarioId);
}
