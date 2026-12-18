import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Colores } from '@/constants/colores';
import {
  crearSesion,
  eliminarSesion,
  MENSAJE_CREDENCIALES_INVALIDAS,
  registrarUsuario,
  usuarioDeSesion,
  verificarCredenciales,
  type Usuario,
} from '@/db/usuarios';
import { validarLogin, type DatosRegistro } from '@/seguridad/validacion';
import { borrarToken, guardarToken, leerToken } from '@/storage/sesion';
import { obtenerPerfil } from '@/storage/perfil';

type SesionContextValue = {
  usuario: Usuario | null;
  cargando: boolean;
  bloqueadoHasta: number | null;
  registrar: (datos: DatosRegistro) => Promise<void>;
  iniciarSesion: (correo: string, contrasena: string) => Promise<void>;
  cerrarSesion: () => Promise<void>;
};

const SesionContext = createContext<SesionContextValue | undefined>(undefined);
const CLAVE_BLOQUEO_LOGIN = '@ecoreporte/login_bloqueo';

async function guardarBloqueo(intentos: number, bloqueadoHasta: number | null): Promise<void> {
  try {
    await AsyncStorage.setItem(CLAVE_BLOQUEO_LOGIN, JSON.stringify({ intentos, bloqueadoHasta }));
  } catch {
    // El bloqueo en memoria sigue activo aunque el dispositivo no permita persistirlo.
  }
}

async function limpiarBloqueo(): Promise<void> {
  try {
    await AsyncStorage.removeItem(CLAVE_BLOQUEO_LOGIN);
  } catch {
    // No se guardan contraseñas en esta clave; el estado en memoria ya se reinició.
  }
}

export function SesionProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [fallidos, setFallidos] = useState(0);
  const [bloqueadoHasta, setBloqueadoHasta] = useState<number | null>(null);

  useEffect(() => {
    let activo = true;

    const restaurar = async () => {
      try {
        const bloqueoGuardado = await AsyncStorage.getItem(CLAVE_BLOQUEO_LOGIN);
        if (bloqueoGuardado) {
          const estado: unknown = JSON.parse(bloqueoGuardado);
          if (
            estado !== null &&
            typeof estado === 'object' &&
            'intentos' in estado &&
            typeof estado.intentos === 'number' &&
            'bloqueadoHasta' in estado &&
            (typeof estado.bloqueadoHasta === 'number' || estado.bloqueadoHasta === null)
          ) {
            if (estado.bloqueadoHasta !== null) {
              if (estado.bloqueadoHasta > Date.now()) {
                if (activo) {
                  setFallidos(0);
                  setBloqueadoHasta(estado.bloqueadoHasta);
                }
              } else {
                await limpiarBloqueo();
              }
            } else if (estado.intentos >= 0 && estado.intentos < 3) {
              if (activo) setFallidos(estado.intentos);
            } else {
              await limpiarBloqueo();
            }
          } else {
            await limpiarBloqueo();
          }
        }
        const token = await leerToken();
        if (token) {
          const usuarioGuardado = await usuarioDeSesion(db, token);
          if (usuarioGuardado) {
            if (activo) setUsuario(usuarioGuardado);
          } else {
            await borrarToken();
          }
        }
      } catch {
        try {
          await borrarToken();
        } catch {
          // Si el almacenamiento seguro falla, la app continúa en la ruta pública.
        }
      } finally {
        if (activo) setCargando(false);
      }
    };

    void restaurar();
    return () => {
      activo = false;
    };
  }, [db]);

  const registrar = useCallback(
    async (datos: DatosRegistro) => {
      const nuevoUsuario = await registrarUsuario(db, datos);
      try {
        await obtenerPerfil(nuevoUsuario.id);
      } catch {
        // Si falla la copia, el perfil antiguo queda intacto y podrá reintentarse al abrir Mi perfil.
      }
      const token = await crearSesion(db, nuevoUsuario.id);
      try {
        await guardarToken(token);
      } catch (error) {
        await eliminarSesion(db, token);
        throw error;
      }
      setFallidos(0);
      setBloqueadoHasta(null);
      await limpiarBloqueo();
      setUsuario(nuevoUsuario);
    },
    [db]
  );

  const iniciarSesion = useCallback(
    async (correo: string, contrasena: string) => {
      const errorValidacion = validarLogin(correo, contrasena);
      if (errorValidacion) throw new Error(errorValidacion);

      const ahora = Date.now();
      if (bloqueadoHasta !== null && bloqueadoHasta > ahora) {
        const segundos = Math.ceil((bloqueadoHasta - ahora) / 1000);
        throw new Error('Espera ' + segundos + ' segundos antes de volver a intentarlo.');
      }
      if (bloqueadoHasta !== null) {
        setBloqueadoHasta(null);
        await limpiarBloqueo();
      }

      const usuarioVerificado = await verificarCredenciales(db, correo, contrasena);
      if (!usuarioVerificado) {
        const intentos = fallidos + 1;
        if (intentos >= 3) {
          setFallidos(0);
          setBloqueadoHasta(ahora + 30_000);
          await guardarBloqueo(0, ahora + 30_000);
          throw new Error('Demasiados intentos. Espera 30 segundos para volver a intentarlo.');
        }
        setFallidos(intentos);
        await guardarBloqueo(intentos, null);
        throw new Error(MENSAJE_CREDENCIALES_INVALIDAS);
      }

      const token = await crearSesion(db, usuarioVerificado.id);
      try {
        await guardarToken(token);
      } catch (error) {
        await eliminarSesion(db, token);
        throw error;
      }
      setFallidos(0);
      setBloqueadoHasta(null);
      await limpiarBloqueo();
      setUsuario(usuarioVerificado);
    },
    [bloqueadoHasta, db, fallidos]
  );

  const cerrarSesion = useCallback(async () => {
    try {
      const token = await leerToken();
      if (token) await eliminarSesion(db, token);
    } finally {
      try {
        await borrarToken();
      } finally {
        setUsuario(null);
        setFallidos(0);
        setBloqueadoHasta(null);
        await limpiarBloqueo();
      }
    }
  }, [db]);

  if (cargando) {
    return (
      <View style={styles.cargando}>
        <ActivityIndicator color={Colores.primario} />
        <Text style={styles.texto}>Comprobando sesión…</Text>
      </View>
    );
  }

  return (
    <SesionContext.Provider
      value={{ usuario, cargando, bloqueadoHasta, registrar, iniciarSesion, cerrarSesion }}
    >
      {children}
    </SesionContext.Provider>
  );
}

export function useSesion(): SesionContextValue {
  const contexto = useContext(SesionContext);
  if (!contexto) throw new Error('useSesion debe utilizarse dentro de SesionProvider.');
  return contexto;
}

const styles = StyleSheet.create({
  cargando: {
    alignItems: 'center',
    backgroundColor: Colores.fondo,
    flex: 1,
    gap: 12,
    justifyContent: 'center',
  },
  texto: {
    color: Colores.textoSuave,
    fontSize: 14,
  },
});
