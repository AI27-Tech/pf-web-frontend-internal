/*
 * Estado del viaje como `Badge`: nombre de negocio y color del mapa único `ESTADO_BADGE`.
 * Un token desconocido se muestra tal cual con `neutral`.
 */
import { Badge } from '@ai27-tech/ui';
import { badgeDeEstado } from '@/features/monitoreo/dashboard/estadoBadge';
import { nombreEstado } from './detalle/seguimiento';

interface EstadoViajeBadgeProps {
  readonly estado: string;
  readonly 'data-testid'?: string;
}

export function EstadoViajeBadge({ estado, 'data-testid': testId }: EstadoViajeBadgeProps) {
  const descriptor = badgeDeEstado(estado);
  return (
    <Badge
      data-testid={testId}
      dot={descriptor.dot}
      variant={descriptor.variant}
      appearance={descriptor.appearance}
      pulse={descriptor.pulse}
    >
      {nombreEstado(estado)}
    </Badge>
  );
}
