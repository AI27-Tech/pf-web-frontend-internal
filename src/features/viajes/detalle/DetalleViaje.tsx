/*
 * Presentacion del detalle del viaje -- avance y ETA manual (E8-T8).
 *
 * Compone la pantalla del detalle: cabecera con estado y condiciones, lista de
 * acciones, formulario de ETA, y avisos de carrera/error con Toast.
 *
 * Ramifica el 401 (delega al AppShell sin pintar error) y el 403 (sin permiso,
 * sin cerrar sesión) antes del error generico.
 * Estado de carga y error con opcion de reintento. Bucle multi-parada visible
 * desde los destinos del detalle (nombre + numero_envio).
 *
 * Solo componentes de @ai27-tech/ui: Badge, Button, Modal, Card, Toast, etc.
 * No crea componentes nuevos; afordancia faltante se reporta como brecha.
 */

import { useEffect, useState } from 'react';
import { CalendarClock, Clock } from 'lucide-react';

import {
  Button,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  Grid,
  Timeline,
  Stat,
  Stack,
} from '@ai27-tech/ui';
import { useNavigate } from '@tanstack/react-router';
import { EstadoError, EstadoVacio, SinPermiso, TarjetaEstado } from '@/components/estados';
import { useSession } from '@/context/SessionContext';
import { ContenedorAvisos, useAvisos } from '@/lib/avisos';
import { tomarAvisoPendiente } from '@/lib/avisos/avisoPendiente';
import type { CondicionAbierta, ViajeInterno } from '@/lib/contracts/viajeDetalle';
import { EstadoViaje, esTerminal } from '@/lib/contracts/viajeDetalle';

import { CierreViajeModal } from './CierreViajeModal';
import { AccionesViaje } from './AccionesViaje';
import { AsignacionViaje } from './AsignacionViaje';
import { nombresDeClientes } from './columnaClienteUnidad';
import { etiquetaTipoServicio } from '../crear/tipoServicio';
import { EtaViaje } from './EtaViaje';
import { pasosSeguimiento } from './seguimiento';
import { FechaHoraViaje } from './FechaHoraViaje';
import { AvisosViaje } from './AvisosViaje';
import { RutaViaje } from './RutaViaje';
import { DelegacionSesion, EstadoCargando } from './estadosDetalle';
import { ViajeNoEncontrado } from '../ViajeNoEncontrado';
import { useDetalleViaje } from './useDetalleViaje';
import { useAsignacionViaje } from './useAsignacionViaje';
import { useCierreViaje } from './useCierreViaje';
import { useEtaViaje } from './useEtaViaje';
import { useFechaHoraViaje } from './useFechaHoraViaje';
import { useTransicionViaje } from './useTransicionViaje';
import { useAvisarFalloAccion } from './useAvisarFalloAccion';
import { SeccionPosicionesViaje } from '../posiciones/SeccionPosicionesViaje';
import styles from './progresoViaje.module.css';
import { SeccionEmergenciasViaje } from '@/features/emergencias/activacion/SeccionEmergenciasViaje';
import { useEmergenciasViaje } from '@/features/emergencias/activacion/useEmergenciasViaje';
import { puede } from '@/lib/permisos';
import { useActivacionEmergencia } from '@/features/viajes/activacionEmergenciaContexto';
import { formatearFechaHora } from '@/lib/fechas';

export interface DetalleViajeProps {
  readonly id: string;
}

/**
 * Componente principal de presentacion del detalle del viaje.
 *
 * Logica de ramificacion (Req 7.3, 7.1, 7.2, 5.1):
 * 1. Si 401: delega a sesion (logout + redirige a /login)
 * 2. Si 403: avisa la falta de permiso, sin cerrar la sesion
 * 3. Si otro error: muestra Card + boton reintento
 * 4. Si cargando y sin datos: indicador de carga
 * 5. Si datos: renderiza cabecera, acciones, modal, ETA, avisos
 */
export function DetalleViaje({ id }: DetalleViajeProps) {
  const { casoActivado } = useActivacionEmergencia();
  const { usuario } = useSession();
  const navigate = useNavigate();
  // Una sola lista de casos para la alerta y el carril. Solo roles con carril la piden.
  const tieneCarril = puede(usuario?.rol, 'emergencia.verDeViaje');
  const emergencias = useEmergenciasViaje(id, { habilitado: tieneCarril });
  /** true cuando el modal de selección de unidades está abierto (E8-T10). */
  const [modalAsignacionAbierto, setModalAsignacionAbierto] = useState(false);
  const d = useDetalleViaje(id, { habilitarRoster: modalAsignacionAbierto });
  const { avisos, avisar, cerrar: cerrarAviso } = useAvisos();
  // El aviso que dejó la pantalla anterior se muestra aquí.
  useEffect(() => {
    const pendiente = tomarAvisoPendiente();
    if (pendiente) avisar(pendiente.mensaje, pendiente.variante);
  }, [avisar]);
  const avisarFalloDeAccion = useAvisarFalloAccion(avisar);
  const eta = useEtaViaje(d, avisar, avisarFalloDeAccion);
  const fechaHora = useFechaHoraViaje(d, avisar, avisarFalloDeAccion);
  const cierre = useCierreViaje(d, avisar, avisarFalloDeAccion);
  const asignacion = useAsignacionViaje(d, avisar, avisarFalloDeAccion, () =>
    setModalAsignacionAbierto(false),
  );
  const transicion = useTransicionViaje(d, avisar, avisarFalloDeAccion, {
    abrirAsignacion: () => setModalAsignacionAbierto(true),
    abrirCierre: cierre.abrir,
  });

  // Requirement 7.3: delegacion de 401 a la sesion del AppShell
  if (d.esNoAutorizado) {
    return <DelegacionSesion />;
  }

  // Un 403 no es sesión vencida: se dice y la sesión sigue.
  if (d.esProhibido) {
    return (
      <TarjetaEstado>
        <SinPermiso descripcion="No tienes permiso para ver el detalle de este viaje." />
      </TarjetaEstado>
    );
  }

  // Un 404 es "no encontrado" (no existe o queda fuera del alcance): no sugiere un permiso.
  if (d.esNoEncontrado) {
    return (
      <ViajeNoEncontrado
        accion={
          <Button
            variant="secondary"
            type="button"
            onClick={() => void navigate({ to: '/viajes' })}
          >
            Volver a viajes
          </Button>
        }
      />
    );
  }

  // Requirement 7.1/7.2: error generico con reintento
  if (d.error) {
    return (
      <EstadoError
        error={d.error}
        mensaje="No se pudo cargar el detalle del viaje."
        onReintentar={d.reintentar}
      />
    );
  }

  // Requirement 5.1: indicador de carga
  if (d.cargando) {
    return <EstadoCargando />;
  }

  // Si no hay datos tras carga, mostrar estado vacio
  if (!d.viaje) {
    return (
      <TarjetaEstado>
        <EstadoVacio compacto titulo="No hay datos disponibles para este viaje." />
      </TarjetaEstado>
    );
  }

  const viajeInterno: ViajeInterno = d.viaje;
  const condicionesActivas: CondicionAbierta[] = d.condicionesActivas ?? [];
  // Req 4.1: el ETA solo se ofrece cuando el viaje NO está en estado terminal.
  const viajeTerminal = esTerminal(viajeInterno.estado as EstadoViaje);
  const puedeFijarEta = puede(usuario?.rol, 'viaje.eta') && !viajeTerminal;

  // Catálogo en caché: solo lo usa la asignación para reconocer un préstamo.
  const nombresCliente = nombresDeClientes(d.clientes);
  // Mismo criterio que la bandeja: nombre, si falta su id, sin cliente un guion (DEC-184).
  // `cliente_id` cubre al BFF que aún no llena `cliente`.
  const clienteViaje =
    viajeInterno.cliente?.nombre ?? viajeInterno.cliente?.id ?? viajeInterno.cliente_id ?? '—';

  // Corregir la fecha y hora del servicio: JO y ADM, mientras el viaje no sea terminal (M4).
  const puedeCorregirFechaHora = puede(usuario?.rol, 'viaje.fechaHora') && !viajeTerminal;

  return (
    <Stack gap={4}>
      <AvisosViaje
        id={id}
        desactualizado={d.desactualizado}
        condiciones={condicionesActivas}
        canal={d.canal}
        casosEmergencia={emergencias.casos}
      />

      <Card>
        <CardHeader>
          <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
            Progreso
          </p>
        </CardHeader>
        <CardBody>
          <Timeline
            className={styles.progreso}
            orientation="horizontal"
            items={pasosSeguimiento(viajeInterno.estado)}
            minItemWidth="6rem"
            stackBelow={640}
            aria-label="Progreso del viaje"
          />
        </CardBody>
      </Card>

      <Grid minItemWidth="22rem" gap={4}>
        <Stack gap={4}>
          <Grid minItemWidth="12rem" gap={4}>
            <Stat
              label="Fecha y hora del servicio"
              value={
                viajeInterno.fecha_hora_servicio
                  ? formatearFechaHora(viajeInterno.fecha_hora_servicio)
                  : 'Sin fecha'
              }
              icon={<CalendarClock size={18} aria-hidden="true" />}
            />
            <Stat
              label="ETA estimado (no en vivo)"
              value={
                viajeInterno.eta_estimado
                  ? formatearFechaHora(viajeInterno.eta_estimado)
                  : 'Sin ETA'
              }
              helpText="Valor indicativo"
              icon={<Clock size={18} aria-hidden="true" />}
            />
          </Grid>

          {/* Cliente y tipo de servicio: el monitorista los visualiza (DEC-104 #4, bff.yaml). */}
          <Card>
            <CardHeader>
              <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
                Datos del servicio
              </p>
            </CardHeader>
            <CardBody>
              <DescriptionList
                aria-label="Datos del servicio"
                columns={2}
                items={[
                  { label: 'Cliente', value: clienteViaje },
                  {
                    label: 'Tipo de servicio',
                    value: etiquetaTipoServicio(viajeInterno.tipo_servicio),
                  },
                ]}
              />
            </CardBody>
          </Card>

          <RutaViaje
            origen={viajeInterno.origen}
            destinos={viajeInterno.destinos}
            estado={viajeInterno.estado}
          />

          <FechaHoraViaje
            fechaHora={fechaHora}
            fechaHoraActual={viajeInterno.fecha_hora_servicio}
            puedeCorregir={puedeCorregirFechaHora}
          />

          {viajeInterno.estado === EstadoViaje.Cerrado && (
            <Card variant="outlined">
              <CardBody>
                <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
                  Este viaje está cerrado.
                </p>
              </CardBody>
            </Card>
          )}
        </Stack>

        <Stack gap={4}>
          <AccionesViaje
            estado={viajeInterno.estado}
            condiciones={condicionesActivas}
            rol={usuario?.rol}
            acciones={d.acciones}
            transicion={transicion}
          />

          <EtaViaje eta={eta} etaActual={viajeInterno.eta_estimado} puedeFijar={puedeFijarEta} />

          {/* Modal de selección y asignación de la escolta (E8-T10). */}
          <SeccionEmergenciasViaje
            viajeId={id}
            rol={usuario?.rol ?? null}
            casoActivado={casoActivado}
            emergencias={emergencias}
          />
        </Stack>
      </Grid>
      {/* Posición de la escolta (DEC-159, corte C), debajo de las columnas por decisión del Lead. */}
      <SeccionPosicionesViaje
        viajeId={id}
        rol={usuario?.rol ?? null}
        estado={viajeInterno.estado}
      />
      <AsignacionViaje
        abierta={modalAsignacionAbierto}
        onCerrar={() => setModalAsignacionAbierto(false)}
        d={d}
        asignacion={asignacion}
        clienteViajeId={viajeInterno.cliente_id}
        nombresCliente={nombresCliente}
      />

      <CierreViajeModal cierre={cierre} estado={viajeInterno.estado} />

      {/* Toast para avisos de carrera, exito y error (Req 4.1, 4.3, 6.2) */}
      <ContenedorAvisos avisos={avisos} onCerrar={cerrarAviso} />
    </Stack>
  );
}
