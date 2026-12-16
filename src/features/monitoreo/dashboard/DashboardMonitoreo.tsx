/*
 * Dashboard de monitoreo, rediseño (rama `feat/dashboard-redesign`, referencia: Vista de flota de
 * Motive). El mapa de las escoltas ocupa toda el área de contenido y el resto flota sobre él.
 *
 * Cabecera: título con la frescura del reporte (`IndicadorFrescura`) y, a la derecha, los
 * indicadores de viajes (`FilaKpis`) o, con un viaje abierto, su menú de acciones
 * (`MenuAccionesViaje`). Los avisos de error del reporte y de la posición van debajo.
 *
 * Mapa: un punto por cada viaje en curso del reporte, con el número del viaje; un clic abre ese
 * viaje. Hoy son una o dos lecturas por viaje (`usePosicionesViajes`); la lectura de flota que
 * las reemplaza espera al contrato (`.scratch/feat-dashboard-redesign/brief-endpoint-flota.md`).
 *
 * Lista flotante a la izquierda (`TarjetaViajes`, con los filtros de `FiltrosDashboard`): al
 * abrir un viaje se oculta. Con un viaje abierto aparecen el detalle abajo (`PanelDetalleViaje`)
 * y, a la derecha, el histórico y la ruta (`PanelHistoricoViaje`, `PanelRutaViaje`).
 */
import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useMemo, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Alert, Inline, PageHeader, Skeleton, Stack } from '@ai27-tech/ui';
import { BloqueError } from '@/components/feedback/BloqueError';
import { SinPermiso } from '@/components/permisos/SinPermiso';
import { useSession } from '@/context/SessionContext';
import { useNombresCliente } from '@/features/conversaciones/useNombresCliente';
import { ApiError, esProhibido } from '@/lib/api/errors';
import { obtenerFicha } from '@/lib/api/fichaTecnica';
import { useMiAlcance } from '@/features/viajes/useMiAlcance';
import { puede } from '@/lib/permisos';
import { ESTADOS_EN_CURSO } from '@/features/viajes/posiciones/estadosEnCurso';
import { usePosicionesViajes } from '@/features/viajes/posiciones/usePosicionesViajes';
import { construirMarcas } from './marcasMapa';
import { MensajeVacio } from './MensajeVacio';
import { MenuAccionesViaje } from './MenuAccionesViaje';
import { PanelDetalleViaje } from './PanelDetalleViaje';
import { PanelHistoricoViaje } from './PanelHistoricoViaje';
import { PanelRutaViaje } from './PanelRutaViaje';
import { FilaKpis } from './FilaKpis';
import { FiltrosDashboard } from './FiltrosDashboard';
import { IndicadorFrescura } from './IndicadorFrescura';
import { filtrarViajes, FILTROS_INICIALES, type FiltrosViajes } from './filtrosViajes';
import { TAMANOS_PAGINA, ajustarPagina } from './paginar';
import { TarjetaViajes } from './TarjetaViajes';
import { ToastsDashboard } from './ToastsDashboard';
import { useAvisosDashboard } from './useAvisosDashboard';
import { useDashboardMonitoreo } from './useDashboardMonitoreo';

const MapaPosiciones = lazy(() => import('@/features/viajes/posiciones/MapaPosiciones'));

const TITULO = 'Dashboard de Monitoreo';
/** Ancho del panel derecho (histórico y ruta). */
const ANCHO_LATERAL = '28rem';

/** Alto del panel inferior, en rem. */
const ALTO_INFERIOR_REM = 14;

/** Ancho de la lista flotante. */
const ANCHO_LISTA = 'min(34rem, calc(100% - 2 * var(--ui-space-4)))';

/** Zona del mapa que tapan los paneles flotantes. */
function rellenoPaneles(detalle: boolean, listaAbierta: boolean) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  if (detalle)
    return {
      derecha: (parseFloat(ANCHO_LATERAL) + 2) * rem,
      abajo: (1.75 + ALTO_INFERIOR_REM + 1) * rem,
    };
  if (listaAbierta) return { izquierda: Math.min(34 * rem, window.innerWidth - 2 * rem) + 2 * rem };
  return {};
}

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
  const { usuario, sesion } = useSession();
  const d = useDashboardMonitoreo();
  const { avisos, avisar, avisarFalloDeAccion, cerrarAviso } = useAvisosDashboard();

  const [panelAbierto, setPanelAbierto] = useState(true);
  // Viaje abierto: con él se muestran los paneles de detalle, histórico y ruta.
  const [viajeSeleccionado, setViajeSeleccionado] = useState<string | null>(null);
  const hayDetalle = viajeSeleccionado !== null;
  // Último viaje abierto.
  const [ultimoViaje, setUltimoViaje] = useState<string | null>(null);
  const seleccionarViaje = (id: string | null) => {
    setViajeSeleccionado(id);
    if (id) setUltimoViaje(id);
  };
  const [fichaExpandida, setFichaExpandida] = useState(true);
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

  // Mapa: la escolta de CADA viaje en curso del reporte, ligada al número de su viaje. Hoy son
  // una o dos lecturas por viaje; la lectura de flota (`brief-endpoint-flota.md`) las reemplaza.
  const viajesEnCurso = [
    ...new Set(
      (d.viajes?.filas ?? [])
        .filter((fila) => ESTADOS_EN_CURSO.includes(fila.estado))
        .map((fila) => fila.viaje_id),
    ),
  ];
  const flota = usePosicionesViajes(viajesEnCurso, {
    habilitado: !d.esProhibido && puede(usuario?.rol, 'viaje.posiciones.ver'),
  });

  // Ficha técnica del viaje abierto: el tracto del flotante del punto.
  const accessToken = sesion?.accessToken ?? '';
  const viajeEnMapa =
    viajeSeleccionado !== null && viajesEnCurso.includes(viajeSeleccionado)
      ? viajeSeleccionado
      : null;
  const ficha = useQuery({
    queryKey: ['ficha', viajeEnMapa],
    queryFn: () => obtenerFicha(viajeEnMapa ?? '', accessToken),
    retry: false,
    enabled:
      viajeEnMapa !== null && accessToken.length > 0 && puede(usuario?.rol, 'viaje.ficha.ver'),
  });
  const tracto = ficha.data?.tracto ?? null;

  const { marcas, viajePorUnidad, primeraUnidadPorViaje } = useMemo(
    () =>
      construirMarcas(flota.viajes, {
        seleccionado: viajeEnMapa,
        fichaExpandida,
        tracto,
        tractoCargando: ficha.isPending,
      }),
    [flota.viajes, viajeEnMapa, fichaExpandida, tracto, ficha.isPending],
  );

  const relleno = rellenoPaneles(hayDetalle, panelAbierto);

  const unidadEnfocada = viajeSeleccionado
    ? primeraUnidadPorViaje.get(viajeSeleccionado)
    : undefined;

  // Un 403 de posiciones no rompe el dashboard: ese viaje queda sin marcas.
  const errorDePosiciones = flota.viajes.find((v) => v.error && !esProhibido(v.error))?.error;
  const errorPosiciones = Boolean(errorDePosiciones);
  const degradado = errorDePosiciones instanceof ApiError && errorDePosiciones.kind === 'degradado';
  const hayUltimaConocida = flota.viajes.some((v) => v.ultimaConocida);
  // El viaje abierto no trae posición: se explica en el mapa.
  const abiertoSinPosicion =
    viajeSeleccionado !== null &&
    !flota.cargando &&
    !flota.viajes.find((v) => v.viajeId === viajeSeleccionado)?.error &&
    !primeraUnidadPorViaje.has(viajeSeleccionado);
  const errorReporte = !d.esProhibido && d.error && !d.viajes;
  const cargando = d.cargando || flota.cargando;

  const sinReporte = d.esProhibido || errorReporte;

  // Con el reporte vacío, un rol con alcance propio distingue «sin clientes asignados» de «sin
  // viajes» (DEC-149 #24). Otro rol no emite la petición.
  const alcance = useMiAlcance(!sinReporte && d.vacio && puede(usuario?.rol, 'alcance.leerPropio'));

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
            flexWrap: 'wrap',
            gap: 'var(--ui-space-3) var(--ui-space-4)',
            padding: 'var(--ui-space-3) var(--ui-space-6)',
          }}
        >
          <PageHeader
            title={TITULO}
            {...(!sinReporte &&
              d.viajes && {
                // Un tablero atrasado se ve atrasado (DEC-033): la frescura se muestra siempre.
                description: (
                  <Inline gap={2} align="center" wrap={false} aria-label="Frescura del reporte">
                    <IndicadorFrescura proyeccion={d.viajes} />
                  </Inline>
                ),
              })}
          />
          {/* Con un viaje abierto, el menú de acciones ocupa el lugar de los indicadores. */}
          {!sinReporte &&
            (viajeSeleccionado !== null ? (
              <MenuAccionesViaje
                key={viajeSeleccionado}
                viajeId={viajeSeleccionado}
                avisar={avisar}
                avisarFalloDeAccion={avisarFalloDeAccion}
              />
            ) : (
              <FilaKpis viajes={d.viajes} />
            ))}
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
                  ? hayUltimaConocida
                    ? 'No se pudo actualizar la posición de la escolta. Se muestra la última posición conocida de cada unidad.'
                    : 'No se pudo consultar la posición de la escolta por ahora. Se mostrará en cuanto el servicio responda.'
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
              {...(unidadEnfocada && { unidadEnfocada })}
              rellenoPaneles={relleno}
              onMarcaClick={(unidadId) => seleccionarViaje(viajePorUnidad.get(unidadId) ?? null)}
              onAlternarFicha={() => setFichaExpandida((abierta) => !abierta)}
              etiqueta="Mapa de las escoltas en curso"
            />
          </Suspense>
        </div>
        {abiertoSinPosicion && (
          <div
            role="status"
            className="ficha-vidrio ui-text-body-xs"
            style={{
              position: 'absolute',
              top: 'var(--ui-space-4)',
              left: '4rem',
              zIndex: 1000,
              padding: '8px 12px',
              maxWidth: '18rem',
            }}
          >
            <strong>Sin posición de la escolta</strong>
            <div style={{ color: 'var(--ui-color-text-muted)' }}>
              Se muestra cuando el viaje está en curso y la escolta reporta posición.
            </div>
          </div>
        )}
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
              className="lista-vidrio"
              aria-label="Lista de viajes"
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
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
                  onSeleccionar={seleccionarViaje}
                  {...(d.vacio && { vacio: <MensajeVacio alcance={alcance} /> })}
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
        {/* Paneles del viaje abierto: el detalle abajo y el histórico a la derecha. */}
        {!sinReporte && (
          <>
            <div
              className="panel-inferior-flotante"
              data-abierto={hayDetalle}
              role="region"
              aria-label="Detalle del viaje"
              style={{ right: `calc(var(--ui-space-4) * 2 + ${ANCHO_LATERAL})` }}
            >
              {ultimoViaje && (
                <PanelDetalleViaje
                  viajeId={ultimoViaje}
                  nombresCliente={nombres}
                  avisar={avisar}
                  avisarFalloDeAccion={avisarFalloDeAccion}
                />
              )}
            </div>
            <div
              className="panel-derecho-flotante"
              data-abierto={hayDetalle}
              role="region"
              aria-label="Histórico del viaje"
              style={{ width: ANCHO_LATERAL }}
            >
              {ultimoViaje && (
                <>
                  <div className="panel-derecho-flotante__historico">
                    <PanelHistoricoViaje
                      viajeId={ultimoViaje}
                      avisar={avisar}
                      avisarFalloDeAccion={avisarFalloDeAccion}
                    />
                  </div>
                  <div className="panel-derecho-flotante__ruta">
                    <PanelRutaViaje viajeId={ultimoViaje} />
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
      <ToastsDashboard avisos={avisos} onCerrar={cerrarAviso} />
    </div>
  );
}
