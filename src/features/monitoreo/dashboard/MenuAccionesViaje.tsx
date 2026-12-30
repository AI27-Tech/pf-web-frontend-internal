/*
 * Menú de acciones del viaje seleccionado. Los botones son los mismos del viaje individual (`Button` en sus mismas
 * variantes y `AccionEmergencia`); la lógica de envío es la del hook `useDetalleViaje`.
 */
import { useState } from 'react';
import { Button, Modal, Skeleton } from '@ai27-tech/ui';
import { useSession } from '@/context/SessionContext';
import { ApiError } from '@/lib/api/errors';
import {
  ErrorAsignacion,
  ErrorTransicion,
  MENSAJE_CONFLICTO_ASIGNACION,
} from '@/lib/api/viajeDetalle';
import { EstadoViaje } from '@/lib/contracts/viajeDetalle';
import type { MotivoCierre } from '@/lib/contracts/cierreViaje';
import { AccionEmergencia } from '@/features/emergencias/activacion/AccionEmergencia';
import { puedeActivar, puedeMostrarActivacion } from '@/features/emergencias/afordancias';
import { accionesPermitidas } from '@/features/viajes/detalle/accionesTransicion';
import { AsignacionForm } from '@/features/viajes/detalle/asignacionForm';
import { requiereCausa } from '@/features/viajes/detalle/causaTransicion';
import { CausaForm } from '@/features/viajes/detalle/causaForm';
import { CierreForm } from '@/features/viajes/detalle/cierreForm';
import {
  bloqueoDeCierre,
  tipoDeCierre,
  ventanaTrasCierre,
} from '@/features/viajes/detalle/cierreViaje';
import { nombresDeClientes } from '@/features/viajes/detalle/columnaClienteUnidad';
import { nombreEstado, siguientePaso } from '@/features/viajes/detalle/seguimiento';
import { useDetalleViaje } from '@/features/viajes/detalle/useDetalleViaje';
import { MENSAJE_VIAJE_NO_DISPONIBLE } from './useAvisosDashboard';

function etiquetaAccion(accion: EstadoViaje, principal: boolean): string {
  if (accion === EstadoViaje.Asignado) return 'Asignar escolta';
  if (accion === EstadoViaje.Cerrado) return 'Cerrar servicio';
  return principal ? `Avanzar a: ${nombreEstado(accion)}` : `Pasar a: ${nombreEstado(accion)}`;
}

export interface MenuAccionesViajeProps {
  readonly viajeId: string;
  readonly avisar: (mensaje: string, tipo?: 'success' | 'error') => void;
  readonly avisarFalloDeAccion: (err: unknown) => boolean;
}

export function MenuAccionesViaje({
  viajeId,
  avisar,
  avisarFalloDeAccion,
}: MenuAccionesViajeProps) {
  const { usuario } = useSession();
  const [asignacionAbierta, setAsignacionAbierta] = useState(false);
  const [cierreAbierto, setCierreAbierto] = useState(false);
  const [causaPendiente, setCausaPendiente] = useState<EstadoViaje | null>(null);
  const d = useDetalleViaje(viajeId, { habilitarRoster: asignacionAbierta });

  const viaje = d.viaje;
  if (!viaje) {
    if (d.error) return null;
    return (
      <div role="status" aria-label="Cargando las acciones del viaje" className="menu-acciones">
        <Skeleton variant="rect" width="9rem" height="2.25rem" />
        <Skeleton variant="rect" width="7rem" height="2.25rem" />
      </div>
    );
  }

  const accionesVisibles = accionesPermitidas(d.acciones, usuario?.rol);
  const tipoCierre = tipoDeCierre(viaje.estado as EstadoViaje);
  const bloqueoCierre = tipoCierre
    ? bloqueoDeCierre(viaje.estado as EstadoViaje, d.condicionesActivas ?? [])
    : null;

  const siguienteEstado = siguientePaso(viaje.estado);
  const accionPrincipal: EstadoViaje | undefined =
    accionesVisibles.find((a) => a === siguienteEstado) ??
    accionesVisibles.find((a) => !requiereCausa(a));
  const secundarias = accionesVisibles.filter((a) => a !== accionPrincipal && !requiereCausa(a));
  const destructivas = accionesVisibles.filter((a) => requiereCausa(a));
  const motivoBloqueo = (a: EstadoViaje): string | null =>
    a === EstadoViaje.Cerrado && bloqueoCierre ? bloqueoCierre : null;

  const mostrarEmergencia =
    puedeMostrarActivacion(usuario?.rol ?? null, viaje.estado) &&
    puedeActivar(usuario?.rol ?? null, viaje.estado);

  const enviarTransicion = async (a_estado: EstadoViaje, causa?: string) => {
    try {
      await d.transicionar(a_estado, causa);
      avisar(`Estado del viaje actualizado: ${nombreEstado(a_estado)}.`, 'success');
    } catch (err) {
      if (!avisarFalloDeAccion(err)) {
        if (err instanceof ErrorTransicion) {
          avisar(
            err.codigo === 'viaje_en_estado_terminal'
              ? 'No se puede transicionar un viaje terminal.'
              : 'La transición ya no es posible en el estado actual. Se actualizó el detalle.',
          );
        } else {
          avisar('Error al transicionar el viaje.');
        }
      }
      throw err;
    }
  };
  const manejarAccion = async (a_estado: EstadoViaje) => {
    if (a_estado === EstadoViaje.Cerrado) {
      setCierreAbierto(true);
      return;
    }
    if (a_estado === EstadoViaje.Asignado) {
      setAsignacionAbierta(true);
      return;
    }
    if (requiereCausa(a_estado)) {
      setCausaPendiente(a_estado);
      return;
    }
    await enviarTransicion(a_estado).catch(() => undefined);
  };

  const confirmarCausa = async (causa: string) => {
    if (!causaPendiente) return;
    await enviarTransicion(causaPendiente, causa);
    setCausaPendiente(null);
  };

  const confirmarAsignacion = async (unidades_ids: string[]) => {
    if (unidades_ids.length === 0) {
      throw new Error('Selecciona al menos una unidad para asignar.');
    }
    try {
      await d.asignarEscolta(unidades_ids);
      setAsignacionAbierta(false);
      avisar('Escolta asignada correctamente', 'success');
    } catch (err) {
      if (err instanceof ApiError && err.kind === 'noAutorizado') throw err;
      let mensaje = 'No se pudo asignar la escolta. Por favor, reintenta.';
      if (err instanceof ErrorAsignacion) {
        mensaje = MENSAJE_CONFLICTO_ASIGNACION;
        avisar('No se pudo asignar la escolta.');
      } else if (err instanceof ApiError && err.kind === 'invalido') {
        mensaje = viaje.fecha_hora_servicio
          ? 'Una de las unidades seleccionadas ya no existe en el roster. Se actualizó la lista; revisa la selección.'
          : 'El viaje no tiene fecha y hora del servicio. Complétala antes de asignar la escolta.';
        avisar('No se pudo asignar la escolta.');
      } else if (err instanceof ApiError && err.kind === 'prohibido') {
        mensaje = 'No tienes permiso para asignar la escolta de este viaje.';
        avisar(mensaje);
      } else if (avisarFalloDeAccion(err)) {
        mensaje = MENSAJE_VIAJE_NO_DISPONIBLE;
      } else {
        avisar('No se pudo asignar la escolta.');
      }
      throw new Error(mensaje, { cause: err });
    }
  };

  const confirmarCierre = async (motivo: MotivoCierre) => {
    try {
      await d.cerrarServicio(motivo);
      setCierreAbierto(false);
      avisar(
        `Servicio cerrado. La conversación aceptará mensajes durante ${ventanaTrasCierre(motivo)} y después pasará a sólo lectura.`,
        'success',
      );
    } catch (err) {
      let mensaje = 'No se pudo cerrar el servicio. Revisa tu conexión e inténtalo de nuevo.';
      if (err instanceof ErrorTransicion) {
        if (err.codigo === 'cierre_anticipado_requiere_incidencia') {
          mensaje = 'El cierre anticipado requiere una incidencia abierta';
        } else if (err.codigo === 'cierre_anticipado_solo_por_incidencia') {
          mensaje = 'El cierre anticipado solo es válido por incidencia';
        } else {
          mensaje =
            'El cierre no es posible en el estado actual del viaje. Se actualizó el detalle; puedes reintentar.';
        }
        avisar(mensaje);
      } else if (err instanceof ApiError && err.status === 400) {
        mensaje = 'El motivo de cierre no es válido';
        avisar(mensaje);
      } else if (err instanceof ApiError && err.status === 403) {
        mensaje = 'El cierre requiere Jefe Operativo o Administrador';
        avisar(mensaje);
      } else if (avisarFalloDeAccion(err)) {
        mensaje = MENSAJE_VIAJE_NO_DISPONIBLE;
      } else {
        avisar(mensaje);
      }
      throw new Error(mensaje, { cause: err });
    }
  };

  const item = (accion: EstadoViaje, principal: boolean) => (
    <Button
      key={accion}
      variant={principal ? 'primary' : destructivas.includes(accion) ? 'danger' : 'secondary'}
      onClick={() => void manejarAccion(accion)}
    >
      {etiquetaAccion(accion, principal)}
    </Button>
  );
  const ordenadas = [
    ...(accionPrincipal ? [accionPrincipal] : []),
    ...secundarias,
    ...destructivas,
  ].filter((accion) => motivoBloqueo(accion) === null);
  const hayItems = ordenadas.length > 0 || mostrarEmergencia;

  return (
    <>
      {hayItems && (
        <div role="group" aria-label="Acciones del viaje" className="menu-acciones">
          {ordenadas.map((accion) => item(accion, accion === accionPrincipal))}
          {mostrarEmergencia && (
            <AccionEmergencia
              viajeId={viajeId}
              onActivada={() => avisar('Emergencia activada.', 'success')}
              onAviso={(aviso) => avisar(aviso.mensaje)}
              onViajeTerminal={() => void d.reintentar()}
            />
          )}
        </div>
      )}

      <Modal
        open={asignacionAbierta}
        onClose={() => setAsignacionAbierta(false)}
        title="Asignar escolta"
      >
        <AsignacionForm
          unidades={d.unidades}
          cargando={d.cargandoUnidades}
          error={d.errorUnidades}
          enviando={d.asignandoEscolta}
          onConfirm={confirmarAsignacion}
          onCancel={() => setAsignacionAbierta(false)}
          onReintentar={d.reintentarUnidades}
          clienteViajeId={viaje.cliente_id}
          nombresCliente={nombresDeClientes(d.clientes)}
        />
      </Modal>
      <Modal open={cierreAbierto} onClose={() => setCierreAbierto(false)} title="Cerrar servicio">
        {tipoCierre && (
          <CierreForm
            tipo={tipoCierre}
            onConfirm={confirmarCierre}
            onCancel={() => setCierreAbierto(false)}
          />
        )}
      </Modal>
      <Modal
        open={causaPendiente !== null}
        onClose={() => setCausaPendiente(null)}
        title="Confirmar transición"
      >
        {causaPendiente && (
          <CausaForm
            destino={causaPendiente}
            onConfirm={confirmarCausa}
            onCancel={() => setCausaPendiente(null)}
          />
        )}
      </Modal>
    </>
  );
}
