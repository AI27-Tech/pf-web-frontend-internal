import { Badge } from '@ai27-tech/ui';
import type { BadgeProps } from '@ai27-tech/ui';
import type { EmergenciaReaccion, EstadoEmergencia } from '@/lib/contracts/emergencias';
import {
  ETIQUETA_ESTADO_EMERGENCIA,
  ETIQUETA_ORIGEN_EMERGENCIA,
  etiquetaResponsable,
} from './etiquetas';

const VARIANTE_ESTADO: Record<EstadoEmergencia, NonNullable<BadgeProps['variant']>> = {
  abierta: 'alert',
  en_atencion: 'warning',
  resuelta: 'secure',
  cerrada: 'neutral',
};

/** Estado del caso con color por urgencia. Una emergencia abierta pulsa para llamar la atención. */
export function EstadoEmergenciaBadge({ estado }: { estado: EstadoEmergencia }) {
  return (
    <Badge variant={VARIANTE_ESTADO[estado]} dot pulse={estado === 'abierta'}>
      {ETIQUETA_ESTADO_EMERGENCIA[estado]}
    </Badge>
  );
}

export function OrigenEmergenciaBadge({ origen }: { origen: EmergenciaReaccion['origen'] }) {
  return (
    <Badge variant="info" appearance="outline">
      {ETIQUETA_ORIGEN_EMERGENCIA[origen]}
    </Badge>
  );
}

/** Responsable del caso: «Tú» destaca, «Sin reclamar» avisa y «Otra persona» queda neutro. */
export function ResponsableBadge({
  caso,
  sujetoId,
}: {
  caso: EmergenciaReaccion;
  sujetoId: string;
}) {
  const etiqueta = etiquetaResponsable(caso, sujetoId);
  if (!caso.reclamo_activo) return <Badge variant="warning">{etiqueta}</Badge>;
  if (caso.reclamo_activo.responsable_id === sujetoId) {
    return <Badge variant="info">{etiqueta}</Badge>;
  }
  return (
    <Badge variant="neutral" appearance="outline">
      {etiqueta}
    </Badge>
  );
}
