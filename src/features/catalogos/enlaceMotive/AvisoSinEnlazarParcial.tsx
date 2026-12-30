/*
 * Aviso del tope de páginas (DEC-169 #8, DEC-173 #5). Si el recorrido de «sin enlazar» llegó al tope
 * y quedaban páginas, hay más pendientes de los que se cargaron y la cifra del contador es parcial.
 * No se muestra mientras la lista está completa.
 */
import { Alert } from '@ai27-tech/ui';
import { useSinEnlazar } from './useEnlaceMotive';

export const TEXTO_LISTA_PARCIAL =
  'Hay más vehículos de Motive pendientes de enlazar de los que se cargaron. La cifra del contador es parcial.';

export function AvisoSinEnlazarParcial() {
  const lista = useSinEnlazar();
  if (!lista.parcial) return null;
  return <Alert variant="warning">{TEXTO_LISTA_PARCIAL}</Alert>;
}
