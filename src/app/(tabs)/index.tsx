import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import ReporteItem from '@/components/ReporteItem';
import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';
import {
  cambiarEstadoReporte,
  crearReporte,
  eliminarReporte,
  listarReportesPorCategoria,
  validarReporte,
  type CategoriaReporte,
  type Reporte,
} from '@/db/reportes';
import { borrarFoto, guardarFoto } from '@/storage/fotos';

const categorias: CategoriaReporte[] = ['Todas', 'Basura', 'Agua', 'Aire', 'Ruido', 'Otro'];
const categoriasFormulario = categorias.filter((opcion) => opcion !== 'Todas');

export default function ReportesScreen() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<CategoriaReporte>('Basura');
  const [filtro, setFiltro] = useState<CategoriaReporte>('Todas');
  const [barrio, setBarrio] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [foto, setFoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [seleccionandoFoto, setSeleccionandoFoto] = useState(false);
  const usuarioId = usuario?.id;

  const seleccionarFoto = async (camara: boolean) => {
    if (seleccionandoFoto || guardando) return;
    setSeleccionandoFoto(true);
    setError(null);
    try {
      if (camara && Platform.OS !== 'web') {
        const permiso = await ImagePicker.requestCameraPermissionsAsync();
        if (!permiso.granted) {
          setError('Se necesita permiso de cámara. Puedes habilitarlo en los ajustes del dispositivo.');
          return;
        }
      }
      const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.85 };
      const resultado = camara
        ? await ImagePicker.launchCameraAsync(opciones)
        : await ImagePicker.launchImageLibraryAsync(opciones);
      if (!resultado.canceled && resultado.assets[0]) {
        setFoto(resultado.assets[0]);
      }
    } catch (e) {
      setError('No se pudo abrir la fotografía. ' + String(e));
    } finally {
      setSeleccionandoFoto(false);
    }
  };

  const cargar = useCallback(async () => {
    if (usuarioId === undefined) {
      setReportes([]);
      setCargando(false);
      return;
    }
    setCargando(true);
    try {
      const lista = await listarReportesPorCategoria(db, usuarioId, filtro);
      setReportes(lista);
      setError(null);
    } catch (e) {
      setError('No se pudieron cargar los reportes. ' + String(e));
    } finally {
      setCargando(false);
    }
  }, [db, filtro, usuarioId]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar])
  );

  const guardar = async () => {
    if (usuarioId === undefined) return;
    const datos = { titulo, categoria, barrio };
    const errorValidacion = validarReporte(datos);
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    setGuardando(true);
    setError(null);
    let fotoGuardada: string | null = null;
    try {
      if (foto) {
        fotoGuardada = await guardarFoto(foto.uri, foto.fileName ?? foto.uri);
      }
      await crearReporte(db, usuarioId, { ...datos, foto_uri: fotoGuardada });
      fotoGuardada = null;
      setTitulo('');
      setFoto(null);
      await cargar();
    } catch (e) {
      if (fotoGuardada) {
        await borrarFoto(fotoGuardada).catch(() => {});
      }
      setError('No se pudo guardar el reporte. ' + String(e));
    } finally {
      setGuardando(false);
    }
  };

  const actualizarEstado = async (reporte: Reporte) => {
    if (usuarioId === undefined) return;
    setError(null);
    try {
      await cambiarEstadoReporte(db, reporte.id, usuarioId, !reporte.resuelto);
      await cargar();
    } catch (e) {
      setError('No se pudo actualizar el reporte. ' + String(e));
    }
  };

  const borrar = async (reporte: Reporte) => {
    if (usuarioId === undefined) return;
    setError(null);
    try {
      await eliminarReporte(db, reporte.id, usuarioId);
      if (reporte.foto_uri) {
        await borrarFoto(reporte.foto_uri).catch(() => {});
      }
      await cargar();
    } catch (e) {
      setError('No se pudo eliminar el reporte. ' + String(e));
    }
  };

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={styles.contenidoLista}
      data={reportes}
      keyExtractor={(item) => String(item.id)}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <Text style={styles.encabezado}>Cuida tu comunidad</Text>
          <Text style={styles.subtitulo}>Registra un problema ambiental de tu barrio.</Text>

          <View style={styles.formulario}>
            <Text style={styles.tituloFormulario}>Nuevo reporte</Text>
            <Text style={styles.etiqueta}>¿Qué sucede?</Text>
            <TextInput
              accessibilityLabel="Título del reporte"
              onChangeText={setTitulo}
              placeholder="Ej. Basura acumulada en el parque"
              placeholderTextColor={Colores.textoSuave}
              returnKeyType="done"
              style={styles.entrada}
              value={titulo}
            />

            <Text style={styles.etiqueta}>Categoría</Text>
            <View style={styles.categorias}>
              {categoriasFormulario.map((opcion) => {
                const seleccionada = categoria === opcion;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: seleccionada }}
                    key={opcion}
                    onPress={() => setCategoria(opcion)}
                    style={[styles.chip, seleccionada && styles.chipSeleccionado]}
                  >
                    <Text style={[styles.textoChip, seleccionada && styles.textoChipSeleccionado]}>
                      {opcion}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.etiqueta}>Barrio</Text>
            <TextInput
              accessibilityLabel="Barrio donde ocurre el problema"
              onChangeText={setBarrio}
              placeholder="Nombre del barrio"
              placeholderTextColor={Colores.textoSuave}
              returnKeyType="done"
              style={styles.entrada}
              value={barrio}
            />

            <Text style={styles.etiqueta}>Fotografía (opcional)</Text>
            <View style={styles.botonesFoto}>
              <Pressable
                accessibilityRole="button"
                disabled={seleccionandoFoto || guardando}
                onPress={() => void seleccionarFoto(false)}
                style={({ pressed }) => [styles.botonFoto, pressed && styles.botonPresionado]}
              >
                <Text style={styles.textoBotonFoto}>
                  {foto ? 'Cambiar fotografía' : 'Seleccionar fotografía'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={seleccionandoFoto || guardando}
                onPress={() => void seleccionarFoto(true)}
                style={({ pressed }) => [styles.botonFoto, pressed && styles.botonPresionado]}
              >
                <Text style={styles.textoBotonFoto}>Tomar fotografía</Text>
              </Pressable>
            </View>
            {foto ? (
              <View style={styles.vistaFoto}>
                <Image
                  accessibilityLabel="Vista previa de la fotografía"
                  source={{ uri: foto.uri }}
                  resizeMode="contain"
                  style={styles.fotoPrevia}
                />
                <Pressable
                  accessibilityRole="button"
                  disabled={guardando || seleccionandoFoto}
                  onPress={() => setFoto(null)}
                  style={styles.quitarFoto}
                >
                  <Text style={styles.textoQuitarFoto}>Eliminar fotografía</Text>
                </Pressable>
              </View>
            ) : null}

            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Pressable
              accessibilityRole="button"
              disabled={guardando || seleccionandoFoto}
              onPress={() => void guardar()}
              style={({ pressed }) => [
                styles.botonGuardar,
                (pressed || guardando) && styles.botonPresionado,
              ]}
            >
              {guardando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.textoBotonGuardar}>Guardar reporte</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.encabezadoLista}>
            <View>
              <Text style={styles.tituloLista}>Reportes de la comunidad</Text>
              <Text style={styles.cantidad}>
                {reportes.length} {reportes.length === 1 ? 'reporte encontrado' : 'reportes encontrados'}
              </Text>
            </View>
          </View>
          <View style={styles.filtros} accessibilityLabel="Filtrar reportes por categoría">
            {categorias.map((opcion) => {
              const seleccionada = filtro === opcion;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: seleccionada }}
                  key={opcion}
                  onPress={() => setFiltro(opcion)}
                  style={[styles.chipFiltro, seleccionada && styles.chipFiltroSeleccionado]}
                >
                  <Text
                    style={[
                      styles.textoChipFiltro,
                      seleccionada && styles.textoChipFiltroSeleccionado,
                    ]}
                  >
                    {opcion}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {error ? <Text style={styles.errorLista}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        cargando ? (
          <ActivityIndicator color={Colores.primario} style={styles.cargando} />
        ) : (
          <Text style={styles.vacio}>
            {filtro === 'Todas'
              ? 'Todavía no hay reportes. ¡Crea el primero!'
              : 'Aún no hay reportes de ' + filtro + '. Puedes elegir otra categoría.'}
          </Text>
        )
      }
      renderItem={({ item }) => (
        <ReporteItem
          reporte={item}
          onCambiarEstado={() => void actualizarEstado(item)}
          onEliminar={() => void borrar(item)}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  lista: {
    backgroundColor: Colores.fondo,
    flex: 1,
  },
  contenidoLista: {
    padding: 18,
    paddingBottom: 32,
  },
  encabezado: {
    color: Colores.texto,
    fontSize: 29,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitulo: {
    color: Colores.textoSuave,
    fontSize: 15,
    lineHeight: 21,
    marginBottom: 18,
    marginTop: 5,
  },
  formulario: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 18,
    borderWidth: 1,
    gap: 10,
    marginBottom: 22,
    padding: 16,
  },
  tituloFormulario: {
    color: Colores.texto,
    fontSize: 19,
    fontWeight: '700',
    marginBottom: 2,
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
    minHeight: 46,
    paddingHorizontal: 12,
  },
  botonesFoto: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  botonFoto: {
    borderColor: Colores.borde,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
  },
  textoBotonFoto: {
    color: Colores.primario,
    fontSize: 14,
    fontWeight: '600',
  },
  vistaFoto: {
    gap: 6,
  },
  fotoPrevia: {
    backgroundColor: Colores.fondo,
    borderRadius: 10,
    height: 180,
    width: '100%',
  },
  quitarFoto: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
  },
  textoQuitarFoto: {
    color: Colores.error,
    fontSize: 14,
    fontWeight: '600',
  },
  categorias: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderColor: Colores.borde,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  chipSeleccionado: {
    backgroundColor: Colores.primario,
    borderColor: Colores.primario,
  },
  textoChip: {
    color: Colores.textoSuave,
    fontSize: 13,
    fontWeight: '600',
  },
  textoChipSeleccionado: {
    color: '#FFFFFF',
  },
  encabezadoLista: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  tituloLista: {
    color: Colores.texto,
    fontSize: 19,
    fontWeight: '700',
  },
  cantidad: {
    color: Colores.textoSuave,
    fontSize: 13,
    marginTop: 3,
  },
  filtros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  chipFiltro: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  chipFiltroSeleccionado: {
    backgroundColor: Colores.primario,
    borderColor: Colores.primario,
  },
  textoChipFiltro: {
    color: Colores.textoSuave,
    fontSize: 13,
    fontWeight: '600',
  },
  textoChipFiltroSeleccionado: {
    color: '#FFFFFF',
  },
  error: {
    color: Colores.error,
    fontSize: 14,
  },
  errorLista: {
    color: Colores.error,
    fontSize: 14,
    marginBottom: 10,
  },
  botonGuardar: {
    alignItems: 'center',
    backgroundColor: Colores.primario,
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 48,
    marginTop: 2,
  },
  textoBotonGuardar: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  botonPresionado: {
    opacity: 0.7,
  },
  cargando: {
    marginTop: 20,
  },
  vacio: {
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 14,
    borderWidth: 1,
    color: Colores.textoSuave,
    fontSize: 14,
    lineHeight: 21,
    padding: 18,
    textAlign: 'center',
  },
});
