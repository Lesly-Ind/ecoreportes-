import { useEffect, useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import Campo from '@/components/Campo';
import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';

export default function LoginScreen() {
  const { iniciarSesion, bloqueadoHasta } = useSesion();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [ahora, setAhora] = useState(0);

  useEffect(() => {
    if (bloqueadoHasta === null) return;
    const temporizador = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(temporizador);
  }, [bloqueadoHasta]);

  const segundosRestantes =
    bloqueadoHasta === null
      ? 0
      : Math.min(30, Math.max(0, Math.ceil((bloqueadoHasta - ahora) / 1000)));

  const ingresar = async () => {
    setEnviando(true);
    setError(null);
    try {
      await iniciarSesion(correo, contrasena);
    } catch (error) {
      setAhora(Date.now());
      setError(error instanceof Error ? error.message : 'No se pudo iniciar sesión.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <View style={styles.encabezado}>
        <Text style={styles.titulo}>EcoReporte Cuenca</Text>
        <Text style={styles.subtitulo}>Inicia sesión para cuidar tu comunidad.</Text>
      </View>

      <View style={styles.formulario}>
        <Campo
          etiqueta="Correo electrónico"
          accessibilityLabel="Correo electrónico"
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          onChangeText={setCorreo}
          value={correo}
        />
        <Campo
          etiqueta="Contraseña"
          accessibilityLabel="Contraseña"
          autoComplete="current-password"
          esContrasena
          onChangeText={setContrasena}
          onSubmitEditing={() => void ingresar()}
          returnKeyType="done"
          value={contrasena}
        />

        {segundosRestantes > 0 ? (
          <Text style={styles.aviso}>
            Inicio bloqueado. Vuelve a intentarlo en {segundosRestantes} segundos.
          </Text>
        ) : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable
          accessibilityRole="button"
          disabled={enviando || segundosRestantes > 0}
          onPress={() => void ingresar()}
          style={({ pressed }) => [
            styles.boton,
            (pressed || enviando || segundosRestantes > 0) && styles.presionado,
          ]}
        >
          <Text style={styles.textoBoton}>{enviando ? 'Ingresando…' : 'Iniciar sesión'}</Text>
        </Pressable>
        <View style={styles.enlaceFila}>
          <Text style={styles.textoSuave}>¿Todavía no tienes una cuenta?</Text>
          <Link href="/registro" style={styles.enlace}>
            Regístrate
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
  encabezado: {
    marginBottom: 22,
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
    marginTop: 5,
  },
  formulario: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 18,
    borderWidth: 1,
    gap: 16,
    padding: 18,
  },
  aviso: {
    color: Colores.error,
    fontSize: 14,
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
