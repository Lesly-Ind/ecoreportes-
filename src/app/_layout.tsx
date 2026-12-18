import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';

import { SesionProvider, useSesion } from '@/context/SesionContext';
import { migrarBaseDeDatos } from '@/db/database';

function NavegacionRaiz() {
  const { usuario } = useSesion();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!usuario} redirectTo="/(tabs)">
        <Stack.Screen name="login" />
        <Stack.Screen name="registro" />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(usuario)} redirectTo="/login">
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="ecoreporte.db" onInit={migrarBaseDeDatos}>
      <SesionProvider>
        <NavegacionRaiz />
      </SesionProvider>
    </SQLiteProvider>
  );
}
