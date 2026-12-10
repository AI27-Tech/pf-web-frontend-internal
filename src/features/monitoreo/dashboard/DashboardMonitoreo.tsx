/*
 * Dashboard de monitoreo, rediseño (rama `feat/dashboard-redesign`, referencia: Vista de flota de
 * Motive). Primera parte, maqueta: el mapa ocupa toda el área de contenido y el título va en un
 * panel de ancho completo arriba. Muestra la escolta de UN viaje, el primero en curso con posición del
 * reporte. Es una maqueta de cómo quedará; las posiciones de todos los viajes dependen de una
 * lectura de flota que el contrato aún no tiene (ver
 * `.scratch/feat-dashboard-redesign/brief-endpoint-flota.md`).
 *
 * La lista de viajes (`TarjetaViajes`) va pegada a la izquierda, junto al mapa. Desconectados por ahora y por
 * partes: fila de KPIs, filtros y frescura del reporte (`FilaKpis`, `filtrosViajes`,
 * `IndicadorFrescura`, en esta carpeta).
 */
import { lazy, Suspense, useMemo, useState } from 'react';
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
import { TAMANOS_PAGINA, ajustarPagina } from './paginar';
import { TarjetaViajes } from './TarjetaViajes';
import { useDashboardMonitoreo } from './useDashboardMonitoreo';

const MapaPosiciones = lazy(() => import('@/features/viajes/posiciones/MapaPosiciones'));

const TITULO = 'Dashboard de Monitoreo';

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
  const filas = d.viajes?.filas ?? null;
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

  return (
    <div
      data-contenido-completo
      style={{ display: 'flex', flexDirection: 'column', height: '100%' }}
    >
      <div
        style={{
          padding: 'var(--ui-space-3) var(--ui-space-6)',
          backgroundColor: 'var(--ui-color-surface)',
          borderBottom: '1px solid var(--ui-color-border)',
        }}
      >
        <PageHeader title={TITULO} />
        {(d.esProhibido || errorReporte || errorPosiciones) && (
          <div
            style={{ display: 'grid', gap: 'var(--ui-space-3)', marginTop: 'var(--ui-space-3)' }}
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
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {!errorReporte && !d.esProhibido && (
          <aside
            aria-label="Lista de viajes"
            style={{
              flexShrink: 0,
              width: 'min(34rem, 50%)',
              backgroundColor: 'var(--ui-color-surface)',
            }}
          >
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
            />
          </aside>
        )}
        <div
          aria-busy={cargando}
          aria-label={cargando ? 'Cargando el mapa' : undefined}
          style={{ flex: 1, minWidth: 0 }}
        >
          <Suspense fallback={<Skeleton width="100%" height="100%" />}>
            <MapaPosiciones
              marcas={marcas}
              alto="100%"
              radio="0"
              etiqueta="Mapa de las escoltas en curso"
            />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
