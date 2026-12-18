import * as Crypto from 'expo-crypto';

export const ITERACIONES = 1000;

function aHexadecimal(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function generarSal(): Promise<string> {
  return aHexadecimal(await Crypto.getRandomBytesAsync(16));
}

export async function generarToken(): Promise<string> {
  return aHexadecimal(await Crypto.getRandomBytesAsync(32));
}

export async function hashContrasena(
  contrasena: string,
  sal: string,
  iteraciones: number = ITERACIONES
): Promise<string> {
  let hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    contrasena + ':' + sal
  );
  for (let vuelta = 1; vuelta < iteraciones; vuelta += 1) {
    hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      hash + ':' + sal
    );
  }
  return hash;
}

export function compararSeguro(a: string, b: string): boolean {
  const longitud = Math.max(a.length, b.length);
  let diferencia = a.length ^ b.length;
  for (let indice = 0; indice < longitud; indice += 1) {
    diferencia |= (a.charCodeAt(indice) || 0) ^ (b.charCodeAt(indice) || 0);
  }
  return diferencia === 0;
}
