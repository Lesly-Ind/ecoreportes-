import { useEffect, useState } from 'react';
import { Image, StyleSheet } from 'react-native';

import { obtenerFotoUri } from '@/storage/fotos';

export default function FotoReporte({ referencia }: { referencia: string }) {
  const [uri, setUri] = useState<string | null>(null);

  useEffect(() => {
    let activo = true;
    let liberar: (() => void) | undefined;
    const cargar = async () => {
      try {
        const foto = await obtenerFotoUri(referencia);
        if (!activo) {
          foto?.liberar();
          return;
        }
        liberar = foto?.liberar;
        setUri(foto?.uri ?? null);
      } catch {
        if (activo) setUri(null);
      }
    };
    void cargar();
    return () => {
      activo = false;
      liberar?.();
    };
  }, [referencia]);

  return uri ? (
    <Image accessibilityLabel="Fotografía del reporte" source={{ uri }} resizeMode="contain" style={styles.foto} />
  ) : null;
}

const styles = StyleSheet.create({
  foto: {
    height: 110,
    marginTop: 6,
    width: '100%',
  },
});
