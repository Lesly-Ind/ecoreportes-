import { Tabs } from 'expo-router/js-tabs';
import { SQLiteProvider } from 'expo-sqlite';
import { Text } from 'react-native';

import { Colores } from '@/constants/colores';
import { migrarBaseDeDatos } from '@/db/database';

export default function RootLayout() {
  return (
    // Abre (o crea) el archivo ecoreporte.db y ejecuta la migración antes de mostrar las pantallas
    <SQLiteProvider databaseName="ecoreporte.db" onInit={migrarBaseDeDatos}>
      <Tabs
        screenOptions={{
          headerStyle: { backgroundColor: Colores.primario },
          headerTintColor: '#FFFFFF',
          tabBarActiveTintColor: Colores.primario,
          tabBarInactiveTintColor: Colores.textoSuave,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Reportes',
            tabBarIcon: () => <Text style={{ fontSize: 20 }}>📋</Text>,
          }}
        />
        <Tabs.Screen
          name="perfil"
          options={{
            title: 'Mi perfil',
            tabBarIcon: () => <Text style={{ fontSize: 20 }}>👤</Text>,
          }}
        />
      </Tabs>
    </SQLiteProvider>
  );
}