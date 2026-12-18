import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colores } from '@/constants/colores';
import type { Reporte } from '@/db/reportes';
import FotoReporte from '@/components/FotoReporte';

type Props = {
  reporte: Reporte;
  onCambiarEstado: () => void;
  onEliminar: () => void;
};

const iconosCategoria: Record<string, string> = {
  Basura: '🗑️',
  Agua: '💧',
  Aire: '🌫️',
  Ruido: '🔊',
  Otro: '📍',
};

export default function ReporteItem({ reporte, onCambiarEstado, onEliminar }: Props) {
  return (
    <View style={styles.tarjeta}>
      <Text style={styles.icono} accessibilityLabel={`Categoría: ${reporte.categoria}`}>
        {iconosCategoria[reporte.categoria] ?? '📍'}
      </Text>
      <View style={styles.contenido}>
        <Text style={[styles.titulo, reporte.resuelto && styles.tituloResuelto]}>
          {reporte.titulo}
        </Text>
        <Text style={styles.detalle}>
          {reporte.categoria} · {reporte.barrio}
        </Text>
        <Text style={[styles.estado, reporte.resuelto && styles.estadoResuelto]}>
          {reporte.resuelto ? 'Resuelto' : 'Pendiente'}
        </Text>
        {reporte.foto_uri ? <FotoReporte referencia={reporte.foto_uri} /> : null}
      </View>
      <View style={styles.acciones}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={reporte.resuelto ? 'Marcar como pendiente' : 'Marcar como resuelto'}
          onPress={onCambiarEstado}
          style={({ pressed }) => [styles.boton, styles.botonResolver, pressed && styles.presionado]}
        >
          <Text style={styles.textoBotonResolver}>{reporte.resuelto ? '↶' : '✓'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Eliminar reporte: ${reporte.titulo}`}
          onPress={onEliminar}
          style={({ pressed }) => [styles.boton, styles.botonEliminar, pressed && styles.presionado]}
        >
          <Text style={styles.textoBotonEliminar}>×</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    alignItems: 'center',
    backgroundColor: Colores.tarjeta,
    borderColor: Colores.borde,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
    padding: 14,
  },
  icono: {
    fontSize: 24,
  },
  contenido: {
    flex: 1,
    gap: 4,
  },
  titulo: {
    color: Colores.texto,
    fontSize: 16,
    fontWeight: '700',
  },
  tituloResuelto: {
    textDecorationLine: 'line-through',
    color: Colores.textoSuave,
  },
  detalle: {
    color: Colores.textoSuave,
    fontSize: 13,
  },
  estado: {
    color: Colores.primario,
    fontSize: 12,
    fontWeight: '600',
  },
  estadoResuelto: {
    color: Colores.exito,
  },
  acciones: {
    gap: 8,
  },
  boton: {
    alignItems: 'center',
    borderRadius: 10,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  botonResolver: {
    backgroundColor: '#DCFCE7',
  },
  botonEliminar: {
    backgroundColor: '#FEE2E2',
  },
  textoBotonResolver: {
    color: Colores.exito,
    fontSize: 22,
    fontWeight: '700',
  },
  textoBotonEliminar: {
    color: Colores.error,
    fontSize: 26,
    lineHeight: 28,
  },
  presionado: {
    opacity: 0.65,
  },
});
