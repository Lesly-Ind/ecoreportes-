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
import {
  guardarPerfil,
  obtenerPerfil,
  validarPerfil,
  type Perfil,
} from '@/storage/perfil';

export default function PerfilScreen() {
  const [perfil, setPerfil] = useState<Perfil>({ nombre: '', barrio: '', correo: '' });
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;

    const cargarPerfil = async () => {
      try {
        const guardado = await obtenerPerfil();
        if (activo) {
          setPerfil(guardado);
          setMensaje(null);
        }
      } catch (e) {
        if (activo) {
          setMensaje(`No se pudo leer el perfil. ${String(e)}`);
        }
      } finally {
        if (activo) setCargando(false);
      }
    };

    void cargarPerfil();
    return () => {
      activo = false;
    };
  }, []);

  const actualizar = (campo: keyof Perfil, valor: string) => {
    setPerfil((actual) => ({ ...actual, [campo]: valor }));
  };

  const guardar = async () => {
    const errorValidacion = validarPerfil(perfil);
    if (errorValidacion) {
      setMensaje(errorValidacion);
      return;
    }

    setGuardando(true);
    setMensaje(null);
    try {
      await guardarPerfil(perfil);
      setMensaje('Perfil guardado correctamente.');
    } catch (e) {
      setMensaje(`No se pudo guardar el perfil. ${String(e)}`);
    } finally {
      setGuardando(false);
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
    <ScrollView
      contentContainerStyle={styles.contenido}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.encabezado}>Mi perfil</Text>
      <Text style={styles.subtitulo}>
        Guarda tus datos para tenerlos disponibles en este dispositivo.
      </Text>

      <View style={styles.formulario}>
        <Text style={styles.etiqueta}>Nombre</Text>
        <TextInput
          accessibilityLabel="Nombre"
          autoCapitalize="words"
          onChangeText={(valor) => actualizar('nombre', valor)}
          placeholder="Tu nombre"
          placeholderTextColor={Colores.textoSuave}
          style={styles.entrada}
          value={perfil.nombre}
        />

        <Text style={styles.etiqueta}>Barrio</Text>
        <TextInput
          accessibilityLabel="Barrio"
          autoCapitalize="words"
          onChangeText={(valor) => actualizar('barrio', valor)}
          placeholder="Tu barrio"
          placeholderTextColor={Colores.textoSuave}
          style={styles.entrada}
          value={perfil.barrio}
        />

        <Text style={styles.etiqueta}>Correo electrónico (opcional)</Text>
        <TextInput
          accessibilityLabel="Correo electrónico"
          autoCapitalize="none"
          keyboardType="email-address"
          onChangeText={(valor) => actualizar('correo', valor)}
          placeholder="nombre@correo.com"
          placeholderTextColor={Colores.textoSuave}
          style={styles.entrada}
          value={perfil.correo}
        />

        {mensaje ? (
          <Text style={mensaje === 'Perfil guardado correctamente.' ? styles.exito : styles.error}>
            {mensaje}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          disabled={guardando}
          onPress={() => void guardar()}
          style={({ pressed }) => [styles.boton, (pressed || guardando) && styles.botonDeshabilitado]}
        >
          {guardando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.textoBoton}>Guardar perfil</Text>
          )}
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
  botonDeshabilitado: {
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
