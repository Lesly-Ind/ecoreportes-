import type { SQLiteDatabase } from 'expo-sqlite';

import { compararSeguro, generarSal, generarToken, hashContrasena } from '@/seguridad/cifrado';
import {
  normalizarCorreo,
  validarLogin,
  validarRegistro,
  type DatosRegistro,
} from '@/seguridad/validacion';

export type Usuario = {
  id: number;
  nombre: string;
  correo: string;
};

type UsuarioCredencial = Usuario & {
  hash: string;
  sal: string;
};

export const MENSAJE_CREDENCIALES_INVALIDAS = 'Correo o contraseña incorrectos.';
const DURACION_SESION_MS = 7 * 24 * 60 * 60 * 1000;

export async function registrarUsuario(
  db: SQLiteDatabase,
  datos: DatosRegistro
): Promise<Usuario> {
  const error = validarRegistro(datos);
  if (error) throw new Error(error);

  const correo = normalizarCorreo(datos.correo);
  const sal = await generarSal();
  const hash = await hashContrasena(datos.contrasena, sal);
  let usuarioCreado: Usuario | null = null;

  await db.withTransactionAsync(async () => {
    const existente = await db.getFirstAsync<{ id: number }>(
      'SELECT id FROM usuarios WHERE correo = ?',
      correo
    );
    if (existente) throw new Error('Este correo ya está registrado.');

    const primerUsuario = await db.getFirstAsync<{ id: number }>(
      'SELECT id FROM usuarios ORDER BY id ASC LIMIT 1'
    );
    const resultado = await db.runAsync(
      'INSERT INTO usuarios (nombre, correo, hash, sal, creado_en) VALUES (?, ?, ?, ?, ?)',
      datos.nombre.trim(),
      correo,
      hash,
      sal,
      new Date().toISOString()
    );
    usuarioCreado = {
      id: resultado.lastInsertRowId,
      nombre: datos.nombre.trim(),
      correo,
    };

    if (!primerUsuario) {
      await db.runAsync(
        'UPDATE reportes SET usuario_id = ? WHERE usuario_id IS NULL',
        resultado.lastInsertRowId
      );
    }
  });

  if (!usuarioCreado) throw new Error('No se pudo crear la cuenta.');
  return usuarioCreado;
}

export async function verificarCredenciales(
  db: SQLiteDatabase,
  correo: string,
  contrasena: string
): Promise<Usuario | null> {
  const error = validarLogin(correo, contrasena);
  if (error) throw new Error(error);

  const usuario = await db.getFirstAsync<UsuarioCredencial>(
    'SELECT id, nombre, correo, hash, sal FROM usuarios WHERE correo = ?',
    normalizarCorreo(correo)
  );
  if (!usuario) return null;

  const hashCalculado = await hashContrasena(contrasena, usuario.sal);
  if (!compararSeguro(hashCalculado, usuario.hash)) return null;

  return { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo };
}

export async function crearSesion(db: SQLiteDatabase, usuarioId: number): Promise<string> {
  const token = await generarToken();
  const expiraEn = new Date(Date.now() + DURACION_SESION_MS).toISOString();
  await db.runAsync(
    'INSERT INTO sesiones (token, usuario_id, expira_en) VALUES (?, ?, ?)',
    token,
    usuarioId,
    expiraEn
  );
  return token;
}

export async function usuarioDeSesion(
  db: SQLiteDatabase,
  token: string
): Promise<Usuario | null> {
  const ahora = new Date().toISOString();
  const usuario = await db.getFirstAsync<Usuario>(
    'SELECT usuarios.id, usuarios.nombre, usuarios.correo ' +
      'FROM sesiones INNER JOIN usuarios ON usuarios.id = sesiones.usuario_id ' +
      'WHERE sesiones.token = ? AND sesiones.expira_en > ?',
    token,
    ahora
  );
  if (!usuario) {
    await db.runAsync(
      'DELETE FROM sesiones WHERE token = ? AND expira_en <= ?',
      token,
      ahora
    );
    return null;
  }
  return usuario;
}

export async function eliminarSesion(db: SQLiteDatabase, token: string): Promise<void> {
  await db.runAsync('DELETE FROM sesiones WHERE token = ?', token);
}
