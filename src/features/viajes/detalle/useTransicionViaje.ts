import { useState } from 'react';
import { ErrorTransicion } from '@/lib/api/viajeDetalle';
import { EstadoViaje } from '@/lib/contracts/viajeDetalle';
import { requiereCausa } from './causaTransicion';
import { nombreEstado } from './seguimiento';
import type { Avisar, AvisarFalloDeAccion, DetalleVm } from './tiposSeccion';

export interface OpcionesTransicion {
  /** Abre el formulario de asignación de la escolta (la transición a ASIGNADO). */
  readonly abrirAsignacion: () => void;
  /** Abre el formulario de motivo de cierre (la transición a CERRADO). */
  readonly abrirCierre: () => void;
}

/** Transiciones del viaje y el modal de causa de las que la requieren. */
export function useTransicionViaje(
  d: DetalleVm,
  avisar: Avisar,
  avisarFalloDeAccion: AvisarFalloDeAccion,
  { abrirAsignacion, abrirCierre }: OpcionesTransicion,
) {
  /** Destino pendiente de confirmar con causa; null si no hay modal de causa abierto. */
  const [causaPendiente, setCausaPendiente] = useState<EstadoViaje | null>(null);

  // Envío real de la transición (con causa opcional). Clasifica el 409 por el
  // código REAL devuelto por el wrapper (Req 3.3).
  const enviarTransicion = async (a_estado: EstadoViaje, causa?: string) => {
    try {
      await d.transicionar(a_estado, causa);
      avisar(`Estado del viaje actualizado: ${nombreEstado(a_estado)}.`, 'success');
    } catch (err) {
      if (avisarFalloDeAccion(err)) {
        // 403 y 404 ya avisados (E8): el detalle queda intacto.
      } else if (err instanceof ErrorTransicion) {
        // Requirement 3.3: avisos de carrera (409) sin romper la UI. El hook ya relee el
        // detalle. `operacion` -m manda `conflicto` genérico, que cae en
        // `transicion_no_permitida` (BRECHA-CONTRATO en lib/api/viajeDetalle.ts).
        if (err.codigo === 'viaje_en_estado_terminal') {
          avisar('No se puede transicionar un viaje terminal.', 'error');
        } else {
          avisar(
            'La transición ya no es posible en el estado actual. Se actualizó el detalle.',
            'error',
          );
        }
      } else {
        avisar('Error al transicionar el viaje.', 'error');
      }
      // Repropaga para que el modal de causa muestre el error en su campo.
      throw err;
    }
  };

  // Clic en una acción: si el destino requiere causa (Req 2.5 / 4.1), abre el
  // modal de causa; si no, envía la transición directo.
  const accionar = async (a_estado: EstadoViaje) => {
    // CERRADO requiere motivo_cierre; nunca se envía como transición genérica.
    if (a_estado === EstadoViaje.Cerrado) {
      abrirCierre();
      return;
    }

    // ASIGNADO es la acción de reservar la escolta; la transición se confirma
    // atómicamente junto con las unidades seleccionadas por el formulario.
    if (a_estado === EstadoViaje.Asignado) {
      abrirAsignacion();
      return;
    }

    if (requiereCausa(a_estado)) {
      setCausaPendiente(a_estado);
      return;
    }
    try {
      await enviarTransicion(a_estado);
    } catch {
      // Ya notificado por aviso; sin modal que actualizar.
    }
  };

  // Confirmación desde el modal de causa.
  const confirmarCausa = async (causa: string) => {
    if (!causaPendiente) return;
    await enviarTransicion(causaPendiente, causa);
    setCausaPendiente(null);
  };

  return {
    causaPendiente,
    cancelarCausa: () => setCausaPendiente(null),
    accionar,
    confirmarCausa,
  };
}

export type UsoTransicionViaje = ReturnType<typeof useTransicionViaje>;
