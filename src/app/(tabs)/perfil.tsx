import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';
import { obtenerPerfil, guardarPerfil, validarPerfil, type Perfil } from '@/storage/perfil';

export default function PerfilScreen() {
  const { usuario, cerrarSesion } = useSesion();
  const [perfil, setPerfil] = useState<Perfil>({ barrio: '' });
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    if (!usuario) return;

    const cargarPerfil = async () => {
      try {
        const guardado = await obtenerPerfil(usuario.id);
        if (activo) {
          setPerfil(guardado);
          setMensaje(null);
        }
      } catch (error) {
        if (activo) setMensaje('No se pudo leer el barrio. ' + String(error));
      } finally {
        if (activo) setCargando(false);
      }
    };

    void cargarPerfil();
    return () => {
      activo = false;
    };
  }, [usuario]);

  const guardar = async () => {
    if (!usuario) return;
    const error = validarPerfil(perfil);
    if (error) {
      setMensaje(error);
      return;
    }

    setGuardando(true);
    setMensaje(null);
    try {
      await guardarPerfil(usuario.id, perfil);
      setMensaje('Barrio guardado correctamente.');
    } catch (error) {
      setMensaje('No se pudo guardar el barrio. ' + String(error));
    } finally {
      setGuardando(false);
    }
  };

  const salir = async () => {
    try {
      await cerrarSesion();
    } catch (error) {
      setMensaje('No se pudo cerrar sesión correctamente. ' + String(error));
    }
  };

  if (cargando) {
    return (
      <View style={styles.cargando}>
        <ActivityIndicator color={Colores.primario} />
        <Text style={styles.textoSuave}>Cargando perfil…</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Text style={styles.encabezado}>Mi perfil</Text>
      <Text style={styles.subtitulo}>Datos de tu cuenta en este dispositivo.</Text>

      <View style={styles.formulario}>
        <Text style={styles.etiqueta}>Nombre</Text>
        <Text style={styles.dato}>{usuario?.nombre ?? ''}</Text>

        <Text style={styles.etiqueta}>Correo electrónico</Text>
        <Text style={styles.dato}>{usuario?.correo ?? ''}</Text>

        <Text style={styles.etiqueta}>Barrio</Text>
        <TextInput
          accessibilityLabel="Barrio"
          autoCapitalize="words"
          onChangeText={(barrio) => setPerfil({ barrio })}
          placeholder="Tu barrio"
          placeholderTextColor={Colores.textoSuave}
          style={styles.entrada}
          value={perfil.barrio}
        />

        {mensaje ? (
          <Text style={mensaje.includes('correctamente') ? styles.exito : styles.error}>
            {mensaje}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={guardando}
          onPress={() => void guardar()}
          style={({ pressed }) => [styles.boton, (pressed || guardando) && styles.presionado]}
        >
          {guardando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.textoBoton}>Guardar barrio</Text>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => void salir()}
          style={({ pressed }) => [styles.botonSecundario, pressed && styles.presionado]}
        >
          <Text style={styles.textoBotonSecundario}>Cerrar sesión</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: {
    backgroundColor: Colores.fondo,
    flexGrow: 1,
    padding: 20,
  },
  encabezado: {
    color: Colores.texto,
    fontSize: 26,
    fontWeight: '800',
  },
  subtitulo: {
    color: Colores.textoSuave,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
    marginTop: 4,
  },
  formulario: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    padding: 18,
  },
  etiqueta: {
    color: Colores.texto,
    fontSize: 14,
    fontWeight: '600',
  },
  dato: {
    backgroundColor: Colores.fondo,
    borderColor: Colores.borde,
    borderRadius: 10,
    borderWidth: 1,
    color: Colores.textoSuave,
    fontSize: 15,
    minHeight: 46,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  entrada: {
    backgroundColor: Colores.fondo,
    borderColor: Colores.borde,
    borderRadius: 10,
    borderWidth: 1,
    color: Colores.texto,
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  error: {
    color: Colores.error,
    fontSize: 14,
  },
  exito: {
    color: Colores.exito,
    fontSize: 14,
    fontWeight: '600',
  },
  boton: {
    alignItems: 'center',
    backgroundColor: Colores.primario,
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: 4,
    minHeight: 48,
  },
  textoBoton: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  botonSecundario: {
    alignItems: 'center',
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.error,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 48,
  },
  textoBotonSecundario: {
    color: Colores.error,
    fontSize: 15,
    fontWeight: '700',
  },
  presionado: {
    opacity: 0.65,
  },
  cargando: {
    alignItems: 'center',
    backgroundColor: Colores.fondo,
    flex: 1,
    gap: 12,
    justifyContent: 'center',
  },
  textoSuave: {
    color: Colores.textoSuave,
    fontSize: 14,
  },
});
