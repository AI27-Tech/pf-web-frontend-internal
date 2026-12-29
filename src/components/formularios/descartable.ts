/*
 * Contexto entre `ModalDescartable` y el formulario que contiene: el formulario avisa si tiene
 * datos sin enviar y el modal pide confirmar antes de cerrarse (X, Esc, clic afuera o Cancelar).
 */
import { createContext, useContext, useEffect } from 'react';
import { useCapturaPendiente } from '@/lib/capturaPendiente';

export interface DescartableValor {
  readonly marcarSucio: (sucio: boolean) => void;
  readonly pedirCierre: () => void;
}

export const DescartableContext = createContext<DescartableValor | null>(null);

/**
 * Registra el formulario como captura pendiente (confirmar al salir de la pantalla) y, dentro de
 * un `ModalDescartable`, hace que cerrar el modal con datos pida confirmación.
 * Devuelve la acción de «Cancelar»: fuera de un `ModalDescartable` es `onCancel` tal cual.
 */
export function useDescartable(sucio: boolean, onCancel: () => void): () => void {
  const ctx = useContext(DescartableContext);
  useCapturaPendiente(sucio);
  const marcarSucio = ctx?.marcarSucio;
  useEffect(() => {
    marcarSucio?.(sucio);
    return () => marcarSucio?.(false);
  }, [marcarSucio, sucio]);
  return ctx ? ctx.pedirCierre : onCancel;
}
