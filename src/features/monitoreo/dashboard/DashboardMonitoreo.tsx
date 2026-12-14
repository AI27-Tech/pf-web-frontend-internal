/*
 * Dashboard de monitoreo, rediseño (rama `feat/dashboard-redesign`, referencia: Vista de flota de
 * Motive). Maqueta: el mapa ocupa toda el área de contenido, con la escolta de UN viaje (el primero
 * en curso con posición del reporte). Las posiciones de todos los viajes dependen de una lectura
 * de flota que el contrato aún no tiene (ver
 * `.scratch/feat-dashboard-redesign/brief-endpoint-flota.md`).
 *
 * Arriba, una sección con el título y los selects Estado y Creado (`FiltrosDashboard`) a la
 * izquierda y los indicadores de viajes en tránsito y aprobados (`FilaKpis`) a la derecha. Debajo,
 * la lista de viajes (`TarjetaViajes`), sección aparte pegada a la izquierda, y el mapa.
 *
 * Desconectado por ahora: la frescura del reporte (`IndicadorFrescura`, en esta carpeta).
 */
import { lazy, Suspense, useMemo, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Alert, PageHeader, Skeleton, Stack } from '@ai27-tech/ui';
import { BloqueError } from '@/components/feedback/BloqueError';
import { SinPermiso } from '@/components/permisos/SinPermiso';
import { useSession } from '@/context/SessionContext';
import { useNombresCliente } from '@/features/conversaciones/useNombresCliente';
import { ApiError, esProhibido } from '@/lib/api/errors';
import { puede } from '@/lib/permisos';
import { ESTADOS_EN_CURSO } from '@/features/viajes/posiciones/estadosEnCurso';
import { usePosicionesViaje } from '@/features/viajes/posiciones/usePosicionesViaje';
import { vehiculoLegible } from '@/features/viajes/unidadLegible';
import { FilaKpis } from './FilaKpis';
import { FiltrosDashboard } from './FiltrosDashboard';
import { filtrarViajes, FILTROS_INICIALES, type FiltrosViajes } from './filtrosViajes';
import { TAMANOS_PAGINA, ajustarPagina } from './paginar';
import { TarjetaViajes } from './TarjetaViajes';
import { useDashboardMonitoreo } from './useDashboardMonitoreo';

const MapaPosiciones = lazy(() => import('@/features/viajes/posiciones/MapaPosiciones'));

const TITULO = 'Dashboard de Monitoreo';
/** Ancho del panel lateral del detalle (maqueta). */
const ANCHO_LATERAL = '22rem';

/** Ancho de la lista flotante. */
const ANCHO_LISTA = 'min(34rem, calc(100% - 2 * var(--ui-space-4)))';

/**
 * El título siempre se muestra, también a roles sin acceso. Solo el contenido se bloquea: así
 * la ruta se puede verificar sin mostrar datos. Sin acceso, no hay consultas al `bff`.
 */
export function DashboardMonitoreo() {
  const { usuario } = useSession();
  if (!puede(usuario?.rol, 'monitoreo.dashboard')) {
    return (
      <Stack gap={4}>
        <PageHeader title={TITULO} />
        <SinPermiso />
      </Stack>
    );
  }
  return <DashboardAutorizado />;
}

function DashboardAutorizado() {
  const { usuario } = useSession();
  const d = useDashboardMonitoreo();

  const [panelAbierto, setPanelAbierto] = useState(true);
  // Viaje con el que se abrieron los paneles de detalle (maqueta: aún sin contenido).
  const [viajeSeleccionado, setViajeSeleccionado] = useState<string | null>(null);
  const hayDetalle = viajeSeleccionado !== null;
  const [pagina, setPagina] = useState(1);
  const [tamano, setTamano] = useState<number>(TAMANOS_PAGINA[0]);

  // Nombres de cliente: solo con dos o más clientes distintos en el reporte y con permiso para
  // listarlos.
  const idsClientes = [
    ...new Set(
      (d.viajes?.filas ?? []).flatMap((fila) => (fila.cliente_id ? [fila.cliente_id] : [])),
    ),
  ];
  const nombres = useNombresCliente(
    idsClientes.length > 1 && puede(usuario?.rol, 'clientes.listar'),
  );
  const [filtros, setFiltros] = useState<FiltrosViajes>(FILTROS_INICIALES);
  const filas = d.viajes ? filtrarViajes(d.viajes.filas, filtros, new Date()) : null;
  const paginaVigente = ajustarPagina(pagina, filas?.length ?? 0, tamano);

  // Maqueta: un solo viaje, el primero en curso con posición.
  const viajeId = d.viajes?.filas.find((fila) => ESTADOS_EN_CURSO.includes(fila.estado))?.viaje_id;
  const posiciones = usePosicionesViaje(viajeId ?? '', {
    habilitado: Boolean(viajeId) && !d.esProhibido && puede(usuario?.rol, 'viaje.posiciones.ver'),
    enCurso: true,
  });

  const marcas = useMemo(() => {
    const etiquetas = new Map(posiciones.escolta.map((u) => [u.id, vehiculoLegible(u)]));
    return posiciones.posiciones.map((p) => ({
      unidadId: p.unidad_id,
      etiqueta: etiquetas.get(p.unidad_id) ?? p.unidad_id,
      lat: p.lat,
      lon: p.lon,
    }));
  }, [posiciones.posiciones, posiciones.escolta]);

  // Un 403 de posiciones no rompe el dashboard: el mapa queda sin marcas.
  const errorPosiciones = posiciones.error && !esProhibido(posiciones.error);
  const degradado = posiciones.error instanceof ApiError && posiciones.error.kind === 'degradado';
  const errorReporte = !d.esProhibido && d.error && !d.viajes;
  const cargando = d.cargando || (Boolean(viajeId) && posiciones.cargando);

  const sinReporte = d.esProhibido || errorReporte;

  return (
    <div
      data-contenido-completo
      style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
    >
      <div
        style={{
          backgroundColor: 'var(--ui-color-surface)',
          borderBottom: '1px solid var(--ui-color-border)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--ui-space-4)',
            padding: 'var(--ui-space-3) var(--ui-space-6)',
          }}
        >
          <PageHeader title={TITULO} />
          {!sinReporte && <FilaKpis viajes={d.viajes} />}
        </div>
        {(sinReporte || errorPosiciones) && (
          <div
            style={{
              display: 'grid',
              gap: 'var(--ui-space-3)',
              padding: '0 var(--ui-space-6) var(--ui-space-3)',
            }}
          >
            {d.esProhibido && (
              <Alert variant="danger">No tienes autorización para ver este reporte.</Alert>
            )}
            {errorReporte && (
              <BloqueError mensaje="No se pudo cargar el dashboard." onReintentar={d.reintentar} />
            )}
            {errorPosiciones && (
              <Alert variant="warning">
                {degradado
                  ? 'El seguimiento GPS no está disponible por ahora.'
                  : 'No se pudo cargar la posición de la escolta.'}
              </Alert>
            )}
          </div>
        )}
      </div>
      <div style={{ position: 'relative', flex: 1, minHeight: 0 }}>
        <div
          className="mapa-dashboard"
          data-detalle={hayDetalle}
          style={{ '--ancho-panel-derecho': ANCHO_LATERAL, height: '100%' } as CSSProperties}
          aria-busy={cargando}
          aria-label={cargando ? 'Cargando el mapa' : undefined}
        >
          <Suspense fallback={<Skeleton width="100%" height="100%" />}>
            <MapaPosiciones
              marcas={marcas}
              alto="100%"
              radio="0"
              posicionZoom="topright"
              etiqueta="Mapa de las escoltas en curso"
            />
          </Suspense>
        </div>
        {/* Lista de viajes flotante sobre el mapa, por encima de los paneles de Leaflet. */}
        {!sinReporte && (
          <div
            className="panel-lista-flotante"
            data-abierto={panelAbierto && !hayDetalle}
            style={{
              position: 'absolute',
              top: 'var(--ui-space-4)',
              left: 'var(--ui-space-4)',
              bottom: 'var(--ui-space-4)',
              zIndex: 1000,
              width: ANCHO_LISTA,
            }}
          >
            <aside
              id="panel-lista-viajes"
              aria-label="Lista de viajes"
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: 'var(--ui-color-surface)',
                borderRadius: 'var(--ui-radius-md, 8px)',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.35)',
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: 'var(--ui-space-3)' }}>
                <FiltrosDashboard
                  filtros={filtros}
                  onChange={(nuevos) => {
                    setPagina(1);
                    setFiltros(nuevos);
                  }}
                />
              </div>
              <div style={{ flex: 1, minHeight: 0 }}>
                <TarjetaViajes
                  filas={filas}
                  nombresCliente={nombres}
                  pagina={paginaVigente}
                  tamano={tamano}
                  onPaginaChange={setPagina}
                  onTamanoChange={(nuevo) => {
                    setTamano(nuevo);
                    setPagina(1);
                  }}
                  onSeleccionar={setViajeSeleccionado}
                />
              </div>
            </aside>
            <button
              type="button"
              className="boton-lista-flotante"
              aria-label={
                hayDetalle
                  ? 'Volver a la lista de viajes'
                  : panelAbierto
                    ? 'Ocultar la lista de viajes'
                    : 'Mostrar la lista de viajes'
              }
              aria-expanded={hayDetalle ? undefined : panelAbierto}
              aria-controls={hayDetalle ? undefined : 'panel-lista-viajes'}
              onClick={() =>
                hayDetalle ? setViajeSeleccionado(null) : setPanelAbierto((abierto) => !abierto)
              }
            >
              {panelAbierto && !hayDetalle ? (
                <ChevronLeft size={16} aria-hidden="true" />
              ) : (
                <ChevronRight size={16} aria-hidden="true" />
              )}
            </button>
          </div>
        )}
        {/* Paneles de detalle del viaje (maqueta, sin contenido): uno inferior y uno derecho. */}
        {!sinReporte && (
          <>
            <div
              className="panel-inferior-flotante"
              data-abierto={hayDetalle}
              aria-hidden="true"
              style={{ right: `calc(var(--ui-space-4) * 2 + ${ANCHO_LATERAL})` }}
            />
            <div
              className="panel-derecho-flotante"
              data-abierto={hayDetalle}
              aria-hidden="true"
              style={{ width: ANCHO_LATERAL }}
            />
          </>
        )}
      </div>
    </div>
  );
}
