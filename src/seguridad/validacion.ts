export type DatosRegistro = {
  nombre: string;
  correo: string;
  contrasena: string;
  confirmarContrasena: string;
};

export type DatosLogin = {
  correo: string;
  contrasena: string;
};

export const EXPRESION_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizarCorreo(correo: string): string {
  return correo.trim().toLowerCase();
}

export function validarRegistro(datos: DatosRegistro): string | null {
  if (datos.nombre.trim().length < 3) {
    return 'El nombre debe tener al menos 3 caracteres.';
  }
  if (!EXPRESION_CORREO.test(normalizarCorreo(datos.correo))) {
    return 'Ingresa un correo electrónico válido.';
  }
  if (datos.contrasena.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres.';
  }
  if (!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(datos.contrasena)) {
    return 'La contraseña debe incluir al menos una letra.';
  }
  if (!/[0-9]/.test(datos.contrasena)) {
    return 'La contraseña debe incluir al menos un número.';
  }
  if (datos.contrasena !== datos.confirmarContrasena) {
    return 'Las contraseñas no coinciden.';
  }
  return null;
}

export function validarLogin(correo: string, contrasena: string): string | null {
  if (!EXPRESION_CORREO.test(normalizarCorreo(correo))) {
    return 'Ingresa un correo electrónico válido.';
  }
  if (contrasena.length === 0) {
    return 'Ingresa tu contraseña.';
  }
  return null;
}
