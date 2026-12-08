import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';

import ReporteItem from '@/components/ReporteItem';
import { Colores } from '@/constants/colores';
import {
  cambiarEstadoReporte,
  crearReporte,
  eliminarReporte,
  listarReportesPorCategoria,
  validarReporte,
  type CategoriaReporte,
  type Reporte,
} from '@/db/reportes';

const categorias: CategoriaReporte[] = ['Todas', 'Basura', 'Agua', 'Aire', 'Ruido', 'Otro'];
const categoriasFormulario = categorias.filter((opcion) => opcion !== 'Todas');

export default function ReportesScreen() {
  const db = useSQLiteContext();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<CategoriaReporte>('Basura');
  const [filtro, setFiltro] = useState<CategoriaReporte>('Todas');
  const [barrio, setBarrio] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const lista = await listarReportesPorCategoria(db, filtro);
      setReportes(lista);
      setError(null);
    } catch (e) {
      setError(`No se pudieron cargar los reportes. ${String(e)}`);
    } finally {
      setCargando(false);
    }
  }, [db, filtro]);

  useFocusEffect(
    useCallback(() => {
      void cargar();
    }, [cargar])
  );

  const guardar = async () => {
    const datos = { titulo, categoria, barrio };
    const errorValidacion = validarReporte(datos);
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    setGuardando(true);
    setError(null);
    try {
      await crearReporte(db, datos);
      setTitulo('');
      await cargar();
    } catch (e) {
      setError(`No se pudo guardar el reporte. ${String(e)}`);
    } finally {
      setGuardando(false);
    }
  };

  const actualizarEstado = async (reporte: Reporte) => {
    setError(null);
    try {
      await cambiarEstadoReporte(db, reporte.id, !reporte.resuelto);
      await cargar();
    } catch (e) {
      setError(`No se pudo actualizar el reporte. ${String(e)}`);
    }
  };

  const borrar = async (reporte: Reporte) => {
    setError(null);
    try {
      await eliminarReporte(db, reporte.id);
      await cargar();
    } catch (e) {
      setError(`No se pudo eliminar el reporte. ${String(e)}`);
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

            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Pressable
              accessibilityRole="button"
              disabled={guardando}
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
              : `Aún no hay reportes de ${filtro}. Puedes elegir otra categoría.`}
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
