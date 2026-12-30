import { Link } from '@tanstack/react-router';
import { WifiOff } from 'lucide-react';
import { Alert } from '@ai27-tech/ui';
import { AlertaEmergenciasActivas } from '@/features/emergencias/activacion/AlertaEmergenciasActivas';
import { AvisoActivacionEmergencia } from '@/features/viajes/AvisoActivacionEmergencia';
import { formatearFechaHora } from '@/lib/fechas';
import type { EmergenciaViaje } from '@/lib/contracts/emergencias';
import type { CondicionAbierta, ViajeDetalle } from '@/lib/contracts/viajeDetalle';
import { avisoCanalCaido, textoCanalCaido } from './canalSenal';

export interface AvisosViajeProps {
  readonly id: string;
  readonly desactualizado: boolean;
  readonly condiciones: readonly CondicionAbierta[];
  readonly canal: ViajeDetalle['canal'];
  readonly casosEmergencia: readonly EmergenciaViaje[];
}

/**
 * Avisos de arriba del detalle, en este orden: refresco fallido, INCIDENCIA, SIN_SENAL,
 * canal caído, emergencias y resultado de la activación. El orden lo fija
 * `tests/viajes/DetalleViajeAvisos.test.tsx`.
 */
export function AvisosViaje({
  id,
  desactualizado,
  condiciones,
  canal,
  casosEmergencia,
}: AvisosViajeProps) {
  const incidenciaAbierta = condiciones.find((c) => c.tipo === 'INCIDENCIA');
  const sinSenalAbierta = condiciones.find((c) => c.tipo === 'SIN_SENAL');
  const canalCaido = avisoCanalCaido(canal);
  return (
    <>
      {/* Refresco fallido de forma seguida: lo de abajo puede estar viejo (E2-T14, PR #56). */}
      {desactualizado && (
        <Alert variant="warning" title="No se pudo actualizar">
          Mostramos los últimos datos recibidos; seguimos intentando.
        </Alert>
      )}
      {/* Incidencia abierta: aviso arriba del detalle, con enlace al histórico (E8-T8). */}
      {incidenciaAbierta && (
        <Alert variant="warning">
          {`Incidencia abierta desde ${formatearFechaHora(incidenciaAbierta.abierta_en)}. `}
          <Link
            to="/viajes/$id/historico"
            params={{ id }}
            style={{ color: 'var(--ui-color-primary)', textDecoration: 'underline' }}
          >
            Ver histórico
          </Link>
        </Alert>
      )}
      {/* Sin señal: la condición la abre y la cierra operacion; el panel solo la presenta. */}
      {sinSenalAbierta && (
        <Alert variant="warning" title="Sin señal">
          {`Sin señal de la escolta desde ${formatearFechaHora(sinSenalAbierta.abierta_en)}. `}
          {
            'Una unidad dejó de reportar su posición; la condición se cierra sola cuando todas vuelven a reportar.'
          }
        </Alert>
      )}
      {/* Canal caído (E2-T15, DEC-170): aviso aparte de las condiciones, no es una condición ni un
          estado del viaje. Se retira solo cuando el detalle deja de traer `caido`. */}
      {canalCaido && (
        <Alert variant="warning" icon={<WifiOff size={18} aria-hidden="true" />}>
          {`${textoCanalCaido(canalCaido)}. `}
          La falta de posiciones no indica que la unidad perdió la señal.
        </Alert>
      )}
      {/* Emergencias abiertas del viaje, junto a la alerta de incidencia. */}
      <AlertaEmergenciasActivas casos={casosEmergencia} />
      {/* Error de la última activación. */}
      <AvisoActivacionEmergencia />
    </>
  );
}
