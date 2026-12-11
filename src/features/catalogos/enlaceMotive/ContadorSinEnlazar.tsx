/*
 * Contador «N sin enlazar» de la cabecera de Catálogos (R11.8, DEC-169 #4). Es informativo y
 * neutro: sin icono ni color de alerta. Cuenta los vehículos de Motive pendientes de enlazar y
 * reutiliza la consulta del modal (`useSinEnlazar`), así que no hace otra petición. Mientras carga
 * o si falla no muestra nada. Si la lista llegó al tope de páginas, la cifra es parcial y se escribe
 * «N+». El criterio de «en reserva» ya está definido (DEC-173 #3), pero el contador incluye
 * temporalmente todos los pendientes hasta que un servicio lo calcule (DEC-173 #4).
 */
import { Badge } from '@ai27-tech/ui';
import { useSinEnlazar } from './useEnlaceMotive';

export function ContadorSinEnlazar() {
  const lista = useSinEnlazar();
  if (lista.data === undefined) return null;
  return (
    <Badge variant="neutral" appearance="soft">
      {lista.data.length}
      {lista.parcial ? '+' : ''} sin enlazar
    </Badge>
  );
}
