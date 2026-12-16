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
import { useQuery } from '@tanstack/react-query';
import { lazy, Suspense, useMemo, useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Alert, PageHeader, Skeleton, Stack } from '@ai27-tech/ui';
import { BloqueError } from '@/components/feedback/BloqueError';
import { SinPermiso } from '@/components/permisos/SinPermiso';
import { useSession } from '@/context/SessionContext';
import { useNombresCliente } from '@/features/conversaciones/useNombresCliente';
import { ApiError, esProhibido } from '@/lib/api/errors';
import { obtenerFicha } from '@/lib/api/fichaTecnica';
import { puede } from '@/lib/permisos';
import { ESTADOS_EN_CURSO } from '@/features/viajes/posiciones/estadosEnCurso';
import {
  ETIQUETA_ULTIMA_CONOCIDA,
  textoMovimiento,
  textoRumbo,
  textoVelocidad,
} from '@/features/viajes/posiciones/formatoPosicion';
import { textoHoraPosicion } from '@/features/viajes/posiciones/textoHoraPosicion';
import { usePosicionesViaje } from '@/features/viajes/posiciones/usePosicionesViaje';
import { custodiosLegibles } from '@/features/viajes/unidadLegible';
import type { SeccionMarca } from '@/features/viajes/posiciones/MapaPosiciones';
import { MenuAccionesViaje } from './MenuAccionesViaje';
import { PanelDetalleViaje } from './PanelDetalleViaje';
import { PanelHistoricoViaje } from './PanelHistoricoViaje';
import { PanelRutaViaje } from './PanelRutaViaje';
import { FilaKpis } from './FilaKpis';
import { FiltrosDashboard } from './FiltrosDashboard';
import { filtrarViajes, FILTROS_INICIALES, type FiltrosViajes } from './filtrosViajes';
import { TAMANOS_PAGINA, ajustarPagina } from './paginar';
import { TarjetaViajes } from './TarjetaViajes';
import { ToastsDashboard } from './ToastsDashboard';
import { useAvisosDashboard } from './useAvisosDashboard';
import { useDashboardMonitoreo } from './useDashboardMonitoreo';

const MapaPosiciones = lazy(() => import('@/features/viajes/posiciones/MapaPosiciones'));

const TITULO = 'Dashboard de Monitoreo';
/** Ancho del panel lateral del detalle (maqueta). */
const ANCHO_LATERAL = '28rem';

/** Alto del panel inferior, en rem. */
const ALTO_INFERIOR_REM = 14;

/** Ancho de la lista flotante. */
const ANCHO_LISTA = 'min(34rem, calc(100% - 2 * var(--ui-space-4)))';

const VACIO = '—';

/** El tracto cuenta como informado si algún campo trae texto. */
function tractoInformado(tracto: Record<string, unknown> | null): boolean {
  return Object.values(tracto ?? {}).some((valor) => String(valor ?? '').trim().length > 0);
}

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
  // Viaje con el que se abrieron los paneles de detalle (maqueta: aún sin contenido).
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

  // Maqueta: un solo viaje, el primero en curso con posición.
  const viajeId = d.viajes?.filas.find((fila) => ESTADOS_EN_CURSO.includes(fila.estado))?.viaje_id;
  const posiciones = usePosicionesViaje(viajeId ?? '', {
    habilitado: Boolean(viajeId) && !d.esProhibido && puede(usuario?.rol, 'viaje.posiciones.ver'),
    enCurso: true,
  });

  // Ficha del viaje abierto: tracto del flotante del punto. Solo con un viaje seleccionado.
  const verDetalleEnMapa = viajeSeleccionado !== null && viajeSeleccionado === viajeId;
  const accessToken = sesion?.accessToken ?? '';
  const ficha = useQuery({
    queryKey: ['ficha', viajeId],
    queryFn: () => obtenerFicha(viajeId ?? '', accessToken),
    retry: false,
    enabled: verDetalleEnMapa && accessToken.length > 0 && puede(usuario?.rol, 'viaje.ficha.ver'),
  });
  const tracto = ficha.data?.tracto ?? null;

  const marcas = useMemo(() => {
    const unidades = new Map(posiciones.escolta.map((u) => [u.id, u]));
    return posiciones.posiciones.map((p) => {
      const unidad = unidades.get(p.unidad_id);
      // Líneas extra del resumen: posición vieja (503) y unidad sin señal (DEC-165, PR #42 y #56).
      const sinSenal = p.movimiento === 'sin_senal';
      const avisos = [
        ...(posiciones.ultimaConocida ? [{ etiqueta: '', valor: ETIQUETA_ULTIMA_CONOCIDA }] : []),
        ...(sinSenal
          ? [{ etiqueta: '', valor: textoMovimiento('sin_senal', p.located_at) ?? '' }]
          : []),
      ];
      const resumen: SeccionMarca | undefined = unidad
        ? {
            titulo: 'Escolta',
            filas: [
              { etiqueta: 'Viaje', valor: viajeId ?? VACIO },
              { etiqueta: 'Unidad', valor: unidad.vehiculo?.economico || unidad.vehiculo_id },
              ...avisos,
            ],
          }
        : undefined;
      const estado = sinSenal ? null : textoMovimiento(p.movimiento, p.located_at);
      const posicion: SeccionMarca = {
        titulo: 'Posición',
        filas: [
          ...(estado ? [{ etiqueta: 'Estado', valor: estado }] : []),
          { etiqueta: 'Reporte', valor: textoHoraPosicion(p.located_at) },
          { etiqueta: 'Velocidad', valor: textoVelocidad(p.velocidad) },
          { etiqueta: 'Rumbo', valor: textoRumbo(p.rumbo) },
          ...(p.direccion ? [{ etiqueta: 'Dirección', valor: p.direccion }] : []),
        ],
      };
      const completa = verDetalleEnMapa && fichaExpandida;
      const secciones: SeccionMarca[] | undefined = !resumen
        ? undefined
        : completa
          ? [
              {
                ...resumen,
                filas: [
                  ...resumen.filas,
                  ...(unidad && unidad.custodios_ids.length > 0
                    ? custodiosLegibles(unidad)
                        .split(', ')
                        .map((nombre) => ({ etiqueta: 'Custodio', valor: nombre }))
                    : [{ etiqueta: 'Custodio', valor: VACIO }]),
                ],
              },
              posicion,
              {
                titulo: 'Tracto',
                filas: tractoInformado(tracto)
                  ? [
                      { etiqueta: 'Placas', valor: tracto?.placas || VACIO },
                      { etiqueta: 'Económico', valor: tracto?.economico || VACIO },
                      { etiqueta: 'Marca', valor: tracto?.marca || VACIO },
                      { etiqueta: 'Modelo', valor: tracto?.modelo || VACIO },
                      { etiqueta: 'Color', valor: tracto?.color || VACIO },
                    ]
                  : [
                      {
                        etiqueta: '',
                        valor: ficha.isPending ? 'Cargando…' : 'Sin tracto informado.',
                      },
                    ],
              },
            ]
          : [{ ...resumen, titulo: '', enLinea: true }];
      return {
        unidadId: p.unidad_id,
        etiqueta: unidad && viajeId ? viajeId : p.unidad_id,
        lat: p.lat,
        lon: p.lon,
        ultimaConocida: posiciones.ultimaConocida,
        ...(sinSenal && { sinSenal }),
        ...(secciones && { secciones }),
        ...(secciones && verDetalleEnMapa && { alternable: { expandida: fichaExpandida } }),
      };
    });
  }, [
    posiciones.posiciones,
    posiciones.escolta,
    posiciones.ultimaConocida,
    verDetalleEnMapa,
    fichaExpandida,
    viajeId,
    tracto,
    ficha.isPending,
  ]);

  const relleno = rellenoPaneles(hayDetalle, panelAbierto);

  const unidadEnfocada = verDetalleEnMapa ? marcas[0]?.unidadId : undefined;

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
            flexWrap: 'wrap',
            gap: 'var(--ui-space-3) var(--ui-space-4)',
            padding: 'var(--ui-space-3) var(--ui-space-6)',
          }}
        >
          <PageHeader title={TITULO} />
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
                  ? posiciones.ultimaConocida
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
              onMarcaClick={() => seleccionarViaje(viajeId ?? null)}
              onAlternarFicha={() => setFichaExpandida((abierta) => !abierta)}
              etiqueta="Mapa de las escoltas en curso"
            />
          </Suspense>
        </div>
        {verDetalleEnMapa && !cargando && !posiciones.error && marcas.length === 0 && (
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
