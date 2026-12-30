/*
 * Captura pendiente: las pantallas con datos sin enviar se registran aquí mientras los
 * tienen. Solo vive en memoria: no se guarda nada en el navegador (el borrador local
 * está pendiente de decisión de Producto y Seguridad).
 *
 * Lo leen `GuardaCaptura` (confirmar antes de salir) y `SessionContext` (avisar en el
 * login que la captura no se envió cuando la sesión se corta).
 */
import { useEffect } from 'react';

const registradas = new Set<symbol>();

/** True si alguna pantalla montada tiene datos capturados sin enviar. */
export function hayCapturaPendiente(): boolean {
  return registradas.size > 0;
}

/** Registra la pantalla como "con captura" mientras `hayCaptura` sea true. */
export function useCapturaPendiente(hayCaptura: boolean): void {
  useEffect(() => {
    if (!hayCaptura) return;
    const marca = Symbol('captura');
    registradas.add(marca);
    return () => {
      registradas.delete(marca);
    };
  }, [hayCaptura]);
}
