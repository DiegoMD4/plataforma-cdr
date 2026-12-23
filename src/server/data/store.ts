import "server-only";

import type { DatosCDR } from "@/lib/dominio";
import { crearDatosDemo } from "./seed";

/**
 * Store en memoria del prototipo.
 *
 * Se guarda en globalThis para conservar los cambios entre recargas en
 * desarrollo. Los datos se reinician al reiniciar el servidor.
 * Al conectar la base de datos, sustituir este módulo por el cliente real.
 */
const globalParaStore = globalThis as unknown as {
  __cdrConnectStore?: DatosCDR;
};

export function getStore(): DatosCDR {
  if (!globalParaStore.__cdrConnectStore) {
    globalParaStore.__cdrConnectStore = crearDatosDemo();
  }
  return globalParaStore.__cdrConnectStore;
}

/** Solo para pruebas locales: restablece los datos demo. */
export function reiniciarStoreDemo(): void {
  globalParaStore.__cdrConnectStore = undefined;
}
