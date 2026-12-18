import { useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import Campo from '@/components/Campo';
import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';
import type { DatosRegistro } from '@/seguridad/validacion';

const DATOS_INICIALES: DatosRegistro = {
  nombre: '',
  correo: '',
  contrasena: '',
  confirmarContrasena: '',
};

export default function RegistroScreen() {
  const { registrar } = useSesion();
  const [datos, setDatos] = useState<DatosRegistro>(DATOS_INICIALES);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const actualizar = (campo: keyof DatosRegistro, valor: string) => {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
  };

  const requisitos = [
    { texto: 'Al menos 8 caracteres', cumple: datos.contrasena.length >= 8 },
    { texto: 'Al menos una letra', cumple: /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(datos.contrasena) },
    { texto: 'Al menos un número', cumple: /[0-9]/.test(datos.contrasena) },
  ];

  const crearCuenta = async () => {
    setEnviando(true);
    setError(null);
    try {
      await registrar(datos);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo registrar la cuenta.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Text style={styles.titulo}>Crear cuenta</Text>
      <Text style={styles.subtitulo}>Regístrate para guardar tus reportes de forma personal.</Text>

      <View style={styles.formulario}>
        <Campo
          etiqueta="Nombre"
          accessibilityLabel="Nombre"
          autoCapitalize="words"
          autoComplete="name"
          onChangeText={(valor) => actualizar('nombre', valor)}
          value={datos.nombre}
        />
        <Campo
          etiqueta="Correo electrónico"
          accessibilityLabel="Correo electrónico"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          onChangeText={(valor) => actualizar('correo', valor)}
          value={datos.correo}
        />
        <Campo
          etiqueta="Contraseña"
          accessibilityLabel="Contraseña"
          autoComplete="new-password"
          esContrasena
          onChangeText={(valor) => actualizar('contrasena', valor)}
          value={datos.contrasena}
        />
        <View style={styles.requisitos}>
          {requisitos.map((requisito) => (
            <Text
              key={requisito.texto}
              style={requisito.cumple ? styles.requisitoCumplido : styles.requisito}
            >
              {requisito.cumple ? '✓ ' : '• '}
              {requisito.texto}
            </Text>
          ))}
        </View>
        <Campo
          etiqueta="Confirmar contraseña"
          accessibilityLabel="Confirmar contraseña"
          autoComplete="new-password"
          esContrasena
          onChangeText={(valor) => actualizar('confirmarContrasena', valor)}
          value={datos.confirmarContrasena}
        />

        {datos.confirmarContrasena.length > 0 &&
        datos.confirmarContrasena !== datos.contrasena ? (
          <Text style={styles.error}>Las contraseñas no coinciden.</Text>
        ) : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable
          accessibilityRole="button"
          disabled={enviando}
          onPress={() => void crearCuenta()}
          style={({ pressed }) => [styles.boton, (pressed || enviando) && styles.presionado]}
        >
          <Text style={styles.textoBoton}>{enviando ? 'Creando cuenta…' : 'Crear cuenta'}</Text>
        </Pressable>
        <View style={styles.enlaceFila}>
          <Text style={styles.textoSuave}>¿Ya tienes una cuenta?</Text>
          <Link href="/login" style={styles.enlace}>
            Inicia sesión
          </Link>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: {
    backgroundColor: Colores.fondo,
    flexGrow: 1,
    justifyContent: 'center',
    padding: 22,
  },
  titulo: {
    color: Colores.texto,
    fontSize: 28,
    fontWeight: '800',
  },
  subtitulo: {
    color: Colores.textoSuave,
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 20,
    marginTop: 5,
  },
  formulario: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 18,
    borderWidth: 1,
    gap: 14,
    padding: 18,
  },
  requisitos: {
    backgroundColor: Colores.fondo,
    borderRadius: 10,
    gap: 4,
    padding: 10,
  },
  requisito: {
    color: Colores.textoSuave,
    fontSize: 13,
  },
  requisitoCumplido: {
    color: Colores.exito,
    fontSize: 13,
    fontWeight: '600',
  },
  error: {
    color: Colores.error,
    fontSize: 14,
  },
  boton: {
    alignItems: 'center',
    backgroundColor: Colores.primario,
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 48,
  },
  textoBoton: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  presionado: {
    opacity: 0.65,
  },
  enlaceFila: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    justifyContent: 'center',
  },
  textoSuave: {
    color: Colores.textoSuave,
    fontSize: 14,
  },
  enlace: {
    color: Colores.primario,
    fontSize: 14,
    fontWeight: '700',
  },
});
