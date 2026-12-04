import AsyncStorage from '@react-native-async-storage/async-storage';

// AsyncStorage guarda pares clave → texto. Usamos un prefijo para ordenar las claves.
const CLAVE_PERFIL = '@ecoreporte/perfil';

export type Perfil = {
  nombre: string;
  barrio: string;
  correo: string;
};

export const PERFIL_VACIO: Perfil = { nombre: '', barrio: '', correo: '' };

export function validarPerfil(p: Perfil): string | null {
  if (p.nombre.trim().length < 3) return 'El nombre debe tener al menos 3 caracteres.';
  if (p.correo.trim() !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.correo.trim()))
    return 'El correo no tiene un formato válido.';
  return null;
}

export async function guardarPerfil(perfil: Perfil): Promise<void> {
  // Solo se puede guardar texto: convertimos el objeto a JSON
  await AsyncStorage.setItem(CLAVE_PERFIL, JSON.stringify(perfil));
}

export async function obtenerPerfil(): Promise<Perfil> {
  const texto = await AsyncStorage.getItem(CLAVE_PERFIL);
  if (texto === null) return PERFIL_VACIO; // primera vez: no hay nada guardado
  try {
    return { ...PERFIL_VACIO, ...JSON.parse(texto) };
  } catch {
    return PERFIL_VACIO; // dato corrupto: no rompemos la app
  }
}

export async function borrarPerfil(): Promise<void> {
  await AsyncStorage.removeItem(CLAVE_PERFIL);
}