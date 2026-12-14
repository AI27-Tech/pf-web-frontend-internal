/* Contenido del panel inferior del dashboard (maqueta). */
import { useState, type ReactNode } from 'react';
import { CalendarClock, Clock, Pencil } from 'lucide-react';
import { Modal, Skeleton, Timeline } from '@ai27-tech/ui';
import { useSession } from '@/context/SessionContext';
import { ApiError, esProhibido } from '@/lib/api/errors';
import { ErrorTransicion } from '@/lib/api/viajeDetalle';
import { EstadoViaje, esTerminal } from '@/lib/contracts/viajeDetalle';
import { puede } from '@/lib/permisos';
import { formatearFechaHora } from '@/lib/fechas';
import { EtaForm } from '@/features/viajes/detalle/etaForm';
import { FechaHoraForm } from '@/features/viajes/detalle/fechaHoraForm';
import { useDetalleViaje } from '@/features/viajes/detalle/useDetalleViaje';
import { MENSAJE_VIAJE_NO_DISPONIBLE } from './useAvisosDashboard';
import { etiquetaTipoServicio } from '@/features/viajes/crear/tipoServicio';
import { pasosSeguimiento } from '@/features/viajes/detalle/seguimiento';
import styles from '@/features/viajes/detalle/progresoViaje.module.css';

const VACIO = '—';

function IconoEditar({
  etiqueta,
  onClick,
}: {
  readonly etiqueta: string;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="boton-editar-detalle"
      aria-label={etiqueta}
      title={etiqueta}
      onClick={onClick}
    >
      <Pencil size={16} aria-hidden="true" />
    </button>
  );
}

function Dato({
  etiqueta,
  icono,
  accion,
  children,
}: {
  readonly etiqueta: string;
  readonly icono?: ReactNode;
  readonly accion?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <div style={{ minWidth: 0 }}>
      <p
        className="ui-text-body-sm"
        style={{
          margin: 0,
          minHeight: '1.5rem',
          whiteSpace: 'nowrap',
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--ui-space-1)',
          color: 'var(--ui-color-text-muted)',
          fontSize: '0.75rem',
        }}
      >
        {icono}
        {etiqueta}
        {accion}
      </p>
      <div
        className="ui-text-body-sm"
        style={{
          color: 'var(--ui-color-text)',
        }}
      >
        {children}
      </div>
    </div>
  );
}

function CargandoPanel() {
  const bloque = (anchoEtiqueta: string, anchoValor: string) => (
    <div style={{ minWidth: 0 }}>
      <Skeleton variant="text" width={anchoEtiqueta} height="0.75rem" />
      <div style={{ marginTop: 'var(--ui-space-2)' }}>
        <Skeleton variant="text" width={anchoValor} height="0.875rem" />
      </div>
    </div>
  );
  return (
    <div
      role="status"
      aria-label="Cargando el detalle del viaje"
      style={{
        display: 'grid',
        gridTemplateColumns: '4fr minmax(9rem, 1fr)',
        gap: 'var(--ui-space-4)',
        alignItems: 'stretch',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 'var(--ui-space-3)',
          minWidth: 0,
        }}
      >
        <div
          style={{
            paddingTop: 'var(--ui-space-3)',
            display: 'flex',
            justifyContent: 'space-between',
            gap: 'var(--ui-space-2)',
          }}
        >
          {[0, 1, 2, 3, 4].map((paso) => (
            <div
              key={paso}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 'var(--ui-space-2)',
              }}
            >
              <Skeleton variant="circle" width={28} height={28} />
              <Skeleton variant="text" width="70%" height="0.75rem" />
            </div>
          ))}
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'auto auto minmax(0, 1fr)',
            columnGap: 'var(--ui-space-4, 1rem)',
          }}
        >
          {bloque('10rem', '9rem')}
          {bloque('6rem', '8rem')}
          {bloque('7rem', '10rem')}
        </div>
      </div>
      <div
        style={{
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--ui-space-3)',
          paddingLeft: 'var(--ui-space-4)',
          borderLeft: '1px solid var(--ui-color-border)',
        }}
      >
        {bloque('3rem', '90%')}
        {bloque('4rem', '80%')}
        {bloque('4rem', '70%')}
      </div>
    </div>
  );
}

export function PanelDetalleViaje({
  viajeId,
  nombresCliente = {},
  avisar,
  avisarFalloDeAccion,
}: {
  readonly viajeId: string;
  readonly nombresCliente?: Readonly<Record<string, string>>;
  readonly avisar: (mensaje: string, tipo?: 'success' | 'error') => void;
  readonly avisarFalloDeAccion: (err: unknown) => boolean;
}) {
  const { usuario } = useSession();
  const d = useDetalleViaje(viajeId);
  const viaje = d.viaje;
  const [modal, setModal] = useState<'eta' | 'fecha' | null>(null);

  const confirmarEta = async (eta: string) => {
    try {
      await d.fijarEta(eta);
      setModal(null);
      avisar('ETA actualizado correctamente', 'success');
    } catch (err) {
      if (err instanceof ApiError && err.kind === 'noAutorizado') throw err;
      let mensaje = 'No se pudo guardar el ETA. Por favor, reintenta.';
      if (esProhibido(err)) {
        mensaje = 'No tienes permiso para fijar el ETA de este viaje.';
        avisarFalloDeAccion(err);
      } else if (avisarFalloDeAccion(err)) {
        mensaje = MENSAJE_VIAJE_NO_DISPONIBLE;
      } else if (err instanceof ErrorTransicion) {
        mensaje = 'El viaje ya no admite cambios: está en un estado terminal.';
        avisar('No se puede fijar ETA en un viaje terminal.');
      } else if (err instanceof ApiError && err.kind === 'invalido') {
        mensaje = 'El ETA no es válido. Revisa la fecha y hora.';
        avisar('Error al guardar el ETA.');
      } else {
        avisar('Error al guardar el ETA.');
      }
      throw new Error(mensaje, { cause: err });
    }
  };

  const confirmarFecha = async (fecha: string) => {
    try {
      await d.completarFechaHora(fecha);
      setModal(null);
      avisar('Fecha y hora del servicio registrada', 'success');
    } catch (err) {
      if (err instanceof ApiError && err.kind === 'noAutorizado') throw err;
      let mensaje = 'No se pudo guardar la fecha y hora. Por favor, reintenta.';
      if (esProhibido(err)) {
        mensaje = 'No tienes permiso para cambiar la fecha y hora del servicio.';
        avisarFalloDeAccion(err);
      } else if (avisarFalloDeAccion(err)) {
        mensaje = MENSAJE_VIAJE_NO_DISPONIBLE;
      } else if (err instanceof ErrorTransicion) {
        mensaje = 'El viaje ya no admite cambios: está en un estado terminal.';
        avisar('No se pudo registrar la fecha y hora.');
      } else if (err instanceof ApiError && err.kind === 'invalido') {
        mensaje = 'La fecha y hora del servicio debe ser posterior a este momento.';
        avisar('No se pudo registrar la fecha y hora.');
      } else {
        avisar('Error al guardar la fecha y hora.');
      }
      throw new Error(mensaje, { cause: err });
    }
  };

  if (d.error && !viaje) {
    return (
      <p className="ui-text-body-sm" style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}>
        No se pudo cargar el detalle del viaje.
      </p>
    );
  }
  if (!viaje) return <CargandoPanel />;

  const cliente = viaje.cliente_id ? (nombresCliente[viaje.cliente_id] ?? viaje.cliente_id) : null;

  const terminal = esTerminal(viaje.estado as EstadoViaje);
  const puedeEditarEta = puede(usuario?.rol, 'viaje.eta') && !terminal;
  const puedeEditarFecha = puede(usuario?.rol, 'viaje.fechaHora') && !terminal;
  const tenue = { color: 'var(--ui-color-text-muted)', fontSize: '0.75rem' } as const;
  const valorRuta = { color: 'var(--ui-color-text)' } as const;

  return (
    <>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '4fr minmax(9rem, 1fr)',
          gap: 'var(--ui-space-4)',
          alignItems: 'stretch',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            gap: 'var(--ui-space-2)',
            minWidth: 0,
          }}
        >
          <div style={{ paddingTop: 'var(--ui-space-3)', marginInline: '-2.2rem' }}>
            <Timeline
              className={styles.progreso}
              orientation="horizontal"
              items={pasosSeguimiento(viaje.estado)}
              minItemWidth="4rem"
              stackBelow={0}
              aria-label="Progreso del viaje"
            />
          </div>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              columnGap: 'var(--ui-space-4, 1rem)',
              rowGap: 'var(--ui-space-2)',
              paddingLeft: 'max(0px, calc((100% + 4.4rem) / 10 - 4.2rem))',
            }}
          >
            <Dato
              etiqueta="Fecha y hora del servicio"
              icono={<CalendarClock size={14} aria-hidden style={{ flex: 'none' }} />}
              accion={
                puedeEditarFecha ? (
                  <IconoEditar
                    etiqueta="Editar fecha y hora del servicio"
                    onClick={() => setModal('fecha')}
                  />
                ) : undefined
              }
            >
              <strong>
                {viaje.fecha_hora_servicio
                  ? formatearFechaHora(viaje.fecha_hora_servicio)
                  : 'Sin fecha'}
              </strong>
            </Dato>
            <Dato
              etiqueta="ETA estimado"
              icono={<Clock size={14} aria-hidden style={{ flex: 'none' }} />}
              accion={
                puedeEditarEta ? (
                  <IconoEditar etiqueta="Editar ETA estimado" onClick={() => setModal('eta')} />
                ) : undefined
              }
            >
              <strong>
                {viaje.eta_estimado ? formatearFechaHora(viaje.eta_estimado) : 'Sin ETA'}
              </strong>
            </Dato>
            <Dato etiqueta="Datos del servicio">
              <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 'var(--ui-space-3)' }}>
                <span>
                  Cliente: <strong>{cliente ?? VACIO}</strong>
                </span>
                <span>
                  Tipo: <strong>{etiquetaTipoServicio(viaje.tipo_servicio) ?? VACIO}</strong>
                </span>
              </div>
            </Dato>
          </div>
        </div>
        <div
          aria-label="Ruta"
          role="group"
          style={{
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--ui-space-2)',
            paddingLeft: 'var(--ui-space-4)',
            borderLeft: '1px solid var(--ui-color-border)',
          }}
        >
          <div>
            <div className="ui-text-body-xs" style={tenue}>
              Origen
            </div>
            <div className="ui-text-body-sm" style={valorRuta}>
              {viaje.origen}
            </div>
          </div>
          {viaje.destinos.map((destino, indice) => (
            <div key={destino.numero_envio ?? `parada-${indice}`}>
              <div className="ui-text-body-xs" style={tenue}>
                Parada {indice + 1}
              </div>
              <div className="ui-text-body-sm" style={valorRuta}>
                {destino.nombre}
              </div>
              {destino.numero_envio && (
                <div className="ui-text-body-xs" style={tenue}>
                  Envío: {destino.numero_envio}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <Modal open={modal === 'eta'} onClose={() => setModal(null)} title="Fijar ETA manual">
        <EtaForm
          etaActual={viaje.eta_estimado ?? undefined}
          onConfirm={confirmarEta}
          onCancel={() => setModal(null)}
        />
      </Modal>
      <Modal
        open={modal === 'fecha'}
        onClose={() => setModal(null)}
        title="Completar fecha y hora del servicio"
      >
        <FechaHoraForm
          fechaHoraActual={viaje.fecha_hora_servicio ?? undefined}
          onConfirm={confirmarFecha}
          onCancel={() => setModal(null)}
        />
      </Modal>
    </>
  );
}
