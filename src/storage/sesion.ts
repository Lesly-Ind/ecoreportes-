import { Platform } from 'react-native';

const CLAVE_TOKEN = 'ecoreporte_token';

export async function guardarToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    // localStorage se usa solo para la demostración web y no protege el token como SecureStore.
    if (typeof localStorage === 'undefined') {
      throw new Error('El almacenamiento web no está disponible.');
    }
    localStorage.setItem(CLAVE_TOKEN, token);
    return;
  }

  const SecureStore = await import('expo-secure-store');
  await SecureStore.setItemAsync(CLAVE_TOKEN, token);
}

export async function leerToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    // localStorage se usa solo para la demostración web y no protege el token como SecureStore.
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(CLAVE_TOKEN);
  }

  const SecureStore = await import('expo-secure-store');
  return SecureStore.getItemAsync(CLAVE_TOKEN);
}

export async function borrarToken(): Promise<void> {
  if (Platform.OS === 'web') {
    // localStorage se usa solo para la demostración web y no protege el token como SecureStore.
    if (typeof localStorage !== 'undefined') localStorage.removeItem(CLAVE_TOKEN);
    return;
  }

  const SecureStore = await import('expo-secure-store');
  await SecureStore.deleteItemAsync(CLAVE_TOKEN);
}
