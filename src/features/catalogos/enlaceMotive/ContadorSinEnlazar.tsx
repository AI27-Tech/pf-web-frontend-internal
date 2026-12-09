/*
 * Contador «N sin enlazar» de la cabecera de Catálogos (R11, D-10; decisión del Lead del
 * 2026-12-08). Es informativo y neutro: sin icono ni color de alerta. Reutiliza la consulta de la
 * lista (`useSinEnlazar`), así que no hace otra petición. Mientras carga o si falla no muestra nada.
 */
import { Badge } from '@ai27-tech/ui';
import { useSinEnlazar } from './useEnlaceMotive';

export function ContadorSinEnlazar() {
  const lista = useSinEnlazar();
  if (lista.data === undefined) return null;
  return (
    <Badge variant="neutral" appearance="soft">
      {lista.data.length} sin enlazar
    </Badge>
  );
}
