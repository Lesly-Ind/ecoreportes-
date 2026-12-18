import { randomUUID } from 'expo-crypto';
import { Platform } from 'react-native';

const PREFIJO = 'ecoreporte-foto:';
const BD_WEB = 'ecoreporte-fotos';
const ALMACEN_WEB = 'fotos';

function abrirFotosWeb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const solicitud = indexedDB.open(BD_WEB, 1);
    solicitud.onupgradeneeded = () => {
      solicitud.result.createObjectStore(ALMACEN_WEB);
    };
    solicitud.onsuccess = () => resolve(solicitud.result);
    solicitud.onerror = () => reject(solicitud.error);
  });
}

async function guardarFotoWeb(id: string, contenido: Blob): Promise<void> {
  const db = await abrirFotosWeb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ALMACEN_WEB, 'readwrite');
      tx.objectStore(ALMACEN_WEB).put(contenido, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function leerFotoWeb(id: string): Promise<Blob | null> {
  const db = await abrirFotosWeb();
  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const solicitud = db.transaction(ALMACEN_WEB, 'readonly').objectStore(ALMACEN_WEB).get(id);
      solicitud.onsuccess = () => resolve((solicitud.result as Blob | undefined) ?? null);
      solicitud.onerror = () => reject(solicitud.error);
    });
  } finally {
    db.close();
  }
}

export async function guardarFoto(uriOrigen: string, nombreOriginal?: string | null): Promise<string> {
  const extension = nombreOriginal?.match(/\.([a-zA-Z0-9]{1,8})$/)?.[1]?.toLowerCase();
  const nombre = randomUUID() + (extension ? '.' + extension : '');

  if (Platform.OS === 'web') {
    const respuesta = await fetch(uriOrigen);
    if (!respuesta.ok) throw new Error('No se pudo leer la fotografía.');
    await guardarFotoWeb(nombre, await respuesta.blob());
  } else {
    const { File, Paths } = await import('expo-file-system');
    await new File(uriOrigen).copy(new File(Paths.document, nombre));
  }
  return PREFIJO + nombre;
}

export async function obtenerFotoUri(referencia: string): Promise<{ uri: string; liberar: () => void } | null> {
  if (!referencia.startsWith(PREFIJO)) return null;
  const nombre = referencia.slice(PREFIJO.length);
  if (!/^[a-zA-Z0-9.-]+$/.test(nombre)) return null;

  if (Platform.OS === 'web') {
    const foto = await leerFotoWeb(nombre);
    if (!foto) return null;
    const uri = URL.createObjectURL(foto);
    return { uri, liberar: () => URL.revokeObjectURL(uri) };
  }

  const { File, Paths } = await import('expo-file-system');
  const archivo = new File(Paths.document, nombre);
  return archivo.exists ? { uri: archivo.uri, liberar: () => {} } : null;
}

export async function borrarFoto(referencia: string): Promise<void> {
  if (!referencia.startsWith(PREFIJO)) return;
  const nombre = referencia.slice(PREFIJO.length);
  if (!/^[a-zA-Z0-9.-]+$/.test(nombre)) return;

  if (Platform.OS === 'web') {
    const db = await abrirFotosWeb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(ALMACEN_WEB, 'readwrite');
        tx.objectStore(ALMACEN_WEB).delete(nombre);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  } else {
    const { File, Paths } = await import('expo-file-system');
    const archivo = new File(Paths.document, nombre);
    if (archivo.exists) await archivo.delete();
  }
}
