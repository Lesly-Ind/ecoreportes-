import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE_ANTIGUA = '@ecoreporte/perfil';
const CLAVE_MIGRACION = '@ecoreporte/perfil_migrado_a_usuario';

export type Perfil = {
  barrio: string;
};

export const PERFIL_VACIO: Perfil = { barrio: '' };

function clavePerfil(usuarioId: number): string {
  return '@ecoreporte/perfil/' + usuarioId;
}

export function validarPerfil(perfil: Perfil): string | null {
  if (perfil.barrio.trim().length < 2) {
    return 'Indica un barrio de al menos 2 caracteres.';
  }
  return null;
}

export async function guardarPerfil(usuarioId: number, perfil: Perfil): Promise<void> {
  const error = validarPerfil(perfil);
  if (error) throw new Error(error);
  await AsyncStorage.setItem(
    clavePerfil(usuarioId),
    JSON.stringify({ barrio: perfil.barrio.trim() })
  );
}

async function migrarBarrioAnteriorUnaVez(usuarioId: number): Promise<Perfil | null> {
  const migracionRealizada = await AsyncStorage.getItem(CLAVE_MIGRACION);
  if (migracionRealizada === '1') return null;

  const textoAnterior = await AsyncStorage.getItem(CLAVE_ANTIGUA);
  let barrioAnterior = '';
  if (textoAnterior) {
    try {
      const anterior: unknown = JSON.parse(textoAnterior);
      if (
        anterior !== null &&
        typeof anterior === 'object' &&
        'barrio' in anterior &&
        typeof anterior.barrio === 'string'
      ) {
        barrioAnterior = anterior.barrio.trim();
      }
    } catch {
      barrioAnterior = '';
    }
  }

  const perfil = barrioAnterior.length >= 2 ? { barrio: barrioAnterior } : PERFIL_VACIO;
  if (perfil.barrio) {
    await AsyncStorage.setItem(clavePerfil(usuarioId), JSON.stringify(perfil));
  }
  await AsyncStorage.setItem(CLAVE_MIGRACION, '1');
  return perfil.barrio ? perfil : null;
}

export async function obtenerPerfil(usuarioId: number): Promise<Perfil> {
  const guardado = await AsyncStorage.getItem(clavePerfil(usuarioId));
  if (guardado !== null) {
    try {
      const perfil: unknown = JSON.parse(guardado);
      if (
        perfil !== null &&
        typeof perfil === 'object' &&
        'barrio' in perfil &&
        typeof perfil.barrio === 'string'
      ) {
        return { barrio: perfil.barrio };
      }
    } catch {
      return PERFIL_VACIO;
    }
    return PERFIL_VACIO;
  }

  return (await migrarBarrioAnteriorUnaVez(usuarioId)) ?? PERFIL_VACIO;
}
