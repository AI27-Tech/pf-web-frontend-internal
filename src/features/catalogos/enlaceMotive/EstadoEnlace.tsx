/*
 * Estado de enlace de un vehículo con Motive. «Sin enlazar» es neutro, sin color de alerta (DEC-163 #9):
 * un vehículo pendiente de enlazar es un estado normal.
 */
import { Badge } from '@ai27-tech/ui';

export function EstadoEnlace({ enlazado }: { readonly enlazado: boolean }) {
  return enlazado ? (
    <Badge variant="secure" appearance="soft">
      Enlazado
    </Badge>
  ) : (
    <Badge variant="neutral" appearance="soft">
      Sin enlazar
    </Badge>
  );
}
