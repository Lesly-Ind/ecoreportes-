import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { Colores } from '@/constants/colores';

type Props = TextInputProps & {
  etiqueta: string;
  esContrasena?: boolean;
};

export default function Campo({ etiqueta, esContrasena = false, style, ...props }: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.grupo}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <View style={styles.fila}>
        <TextInput
          {...props}
          secureTextEntry={esContrasena && !visible}
          placeholderTextColor={Colores.textoSuave}
          style={[styles.entrada, style]}
        />
        {esContrasena ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            onPress={() => setVisible((actual) => !actual)}
            style={styles.botonVer}
          >
            <Text style={styles.textoVer}>{visible ? 'Ocultar' : 'Mostrar'}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: {
    gap: 7,
  },
  etiqueta: {
    color: Colores.texto,
    fontSize: 14,
    fontWeight: '600',
  },
  fila: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  entrada: {
    backgroundColor: Colores.fondo,
    borderColor: Colores.borde,
    borderRadius: 10,
    borderWidth: 1,
    color: Colores.texto,
    flex: 1,
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  botonVer: {
    marginLeft: -74,
    minWidth: 68,
    paddingHorizontal: 5,
    paddingVertical: 10,
  },
  textoVer: {
    color: Colores.primario,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
});
