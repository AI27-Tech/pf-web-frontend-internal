/*
 * Dashboard de monitoreo (E8-T17, Bloque B). Solo viajes y estatus en V1 (DT-09, DEC-136 #1;
 * incidencias y alertas quedan fuera). Los rótulos son de trabajo, pendientes de aprobación de
 * Producto.
 *
 * Dos vistas (DEC-136): «En curso» (por omisión) agrupa las filas de
 * `reporteViajes?en_curso=true`; «Últimos 7 días» suma `reporteEstados` del mismo rango,
 * rotulado como cambios de estado. La frescura (`stale`, `proyeccion_al`) se muestra siempre:
 * un tablero atrasado se ve atrasado (DEC-033, bff.yaml).
 */
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  Alert,
  Card,
  CardBody,
  EmptyState,
  FilterBar,
  Inline,
  PageHeader,
  SkeletonText,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  type FilterDefinition,
} from '@ai27-tech/ui';
import { Truck, UsersRound } from 'lucide-react';

import { BloqueError } from '@/components/feedback/BloqueError';
import { RequiereCapacidad } from '@/components/permisos/RequiereCapacidad';
import { useSession } from '@/context/SessionContext';
import { useMiAlcance } from '@/features/viajes/useMiAlcance';
import { esTerminal } from '@/lib/contracts/viajeDetalle';
import { ESTADOS_VIAJE, EstadoViaje } from '@/lib/contracts/viajes';
import { puede } from '@/lib/permisos';
import { FilaKpis } from './FilaKpis';
import {
  filtrarViajes,
  FILTROS_INICIALES,
  type FiltrosViajes,
  type Periodo,
} from './filtrosViajes';
import { IndicadorFrescura } from './IndicadorFrescura';
import { TAMANOS_PAGINA, ajustarPagina } from './paginar';
import { TarjetaCambiosEstado } from './TarjetaCambiosEstado';
import { TarjetaViajes } from './TarjetaViajes';
import { useDashboardMonitoreo, type VistaSeleccionable } from './useDashboardMonitoreo';

const TITULO = 'Dashboard de Monitoreo';
const DESCRIPCION =
  'Viajes y estatus de la operación. Incidencias y alertas no se muestran en esta versión.';

const OPCIONES_PERIODO = [
  { value: '', label: 'Todos' },
  { value: 'hoy', label: 'Hoy' },
  { value: 'semana', label: 'Esta semana' },
  { value: 'mes', label: 'Este mes' },
];

/** `PATRULLA_EN_CAMINO` es inalcanzable en V1 (paquete de estados generado): no se ofrece. */
const ESTADOS_V1 = ESTADOS_VIAJE.filter((estado) => estado !== EstadoViaje.PatrullaEnCamino);

/**
 * Estados que puede traer cada vista. Con `en_curso=true` el bff solo devuelve viajes no
 * terminales (bff.yaml `reporteViajes`), así que CERRADO y CANCELADO_POR_CLIENTE no se ofrecen.
 */
const ESTADOS_POR_VISTA: Readonly<Record<VistaSeleccionable, readonly string[]>> = {
  en_curso: ESTADOS_V1.filter((estado) => !esTerminal(estado)),
  rango: ESTADOS_V1,
};

/**
 * Filtros de la barra según la vista. En «En curso» ningún viaje tiene `cerrado_en`, así que la
 * fecha solo puede ser la de creación y se rotula así. En «Últimos 7 días» coincide si la
 * creación o el cierre caen en el periodo.
 */
function filtrosDeVista(vista: VistaSeleccionable): FilterDefinition[] {
  return [
    {
      key: 'estado',
      label: 'Estado',
      options: [
        { value: '', label: 'Todos' },
        ...ESTADOS_POR_VISTA[vista].map((estado) => ({ value: estado, label: estado })),
      ],
    },
    {
      key: 'fecha',
      label: vista === 'en_curso' ? 'Creado' : 'Creado o cerrado',
      options: OPCIONES_PERIODO,
    },
  ];
}

function aPeriodo(valor: string): Periodo {
  return valor === 'hoy' || valor === 'semana' || valor === 'mes' ? valor : 'todos';
}

function aVista(valor: string): VistaSeleccionable {
  return valor === 'rango' ? 'rango' : 'en_curso';
}

/**
 * El título siempre se muestra, también a roles sin acceso. Solo el contenido se bloquea: así
 * la ruta se puede verificar sin mostrar datos. Sin acceso, no hay consultas al `bff`.
 */
export function DashboardMonitoreo() {
  return (
    <Stack gap={4}>
      <PageHeader title={TITULO} description={DESCRIPCION} />
      <RequiereCapacidad capacidad="monitoreo.dashboard">
        <DashboardAutorizado />
      </RequiereCapacidad>
    </Stack>
  );
}

function DashboardAutorizado() {
  const { usuario } = useSession();
  const d = useDashboardMonitoreo();
  const [pagina, setPagina] = useState(1);
  const [tamano, setTamano] = useState<number>(TAMANOS_PAGINA[0]);
  const [filtros, setFiltros] = useState<FiltrosViajes>(FILTROS_INICIALES);
  const filas = d.viajes
    ? filtrarViajes(d.viajes.filas, filtros, new Date(), d.vista === 'rango')
    : null;
  const total = filas?.length ?? 0;
  const paginaVigente = ajustarPagina(pagina, total, tamano);

  const errorBloqueante = !d.esProhibido && d.error && !d.viajes ? d.error : null;
  const mostrarContenido = !d.esProhibido && !errorBloqueante;
  // B-04 (DEC-149 #24): con el reporte vacío, un rol con alcance propio distingue "sin clientes
  // asignados" de "sin viajes". Otro rol no emite la petición.
  const alcance = useMiAlcance(
    mostrarContenido && d.vacio && puede(usuario?.rol, 'alcance.leerPropio'),
  );

  const cambiarFiltro = (clave: string, valor: string) => {
    setPagina(1);
    if (clave === 'estado') setFiltros((f) => ({ ...f, estado: valor }));
    if (clave === 'fecha') setFiltros((f) => ({ ...f, periodo: aPeriodo(valor) }));
  };
  const cambiarTamano = (nuevo: number) => {
    setTamano(nuevo);
    setPagina(1);
  };
  // Cada vista ofrece estados distintos: al cambiar se limpian los filtros y la página.
  const cambiarVista = (valor: string) => {
    setPagina(1);
    setFiltros(FILTROS_INICIALES);
    d.cambiarVista(aVista(valor));
  };

  return (
    <Tabs value={d.vista} onChange={cambiarVista}>
      <Stack gap={4}>
        <TabList aria-label="Vista del dashboard">
          <Tab value="en_curso">En curso</Tab>
          <Tab value="rango">Últimos 7 días</Tab>
        </TabList>
        <TabPanel value={d.vista}>
          <Stack gap={4}>
            <FilterBar
              filters={filtrosDeVista(d.vista)}
              filterValues={{
                estado: filtros.estado,
                fecha: filtros.periodo === 'todos' ? '' : filtros.periodo,
              }}
              onFilterChange={cambiarFiltro}
              onClear={() => {
                setPagina(1);
                setFiltros(FILTROS_INICIALES);
              }}
              showActiveFilterChips={false}
            />
            {d.esProhibido && (
              <Alert variant="danger">No tienes autorización para ver este reporte.</Alert>
            )}
            {errorBloqueante && (
              <Card variant="outlined">
                <CardBody>
                  <BloqueError
                    mensaje="No se pudo cargar el dashboard."
                    onReintentar={d.reintentar}
                  />
                </CardBody>
              </Card>
            )}
            {mostrarContenido && (d.viajes || d.estados) && (
              <Inline gap={4} align="center" aria-label="Frescura del reporte">
                {d.viajes && (
                  <Inline gap={2} align="center" wrap={false}>
                    <span className="ui-text-body-xs">Viajes:</span>
                    <IndicadorFrescura proyeccion={d.viajes} />
                  </Inline>
                )}
                {d.estados && (
                  <Inline gap={2} align="center" wrap={false}>
                    <span className="ui-text-body-xs">Cambios de estado:</span>
                    <IndicadorFrescura proyeccion={d.estados} />
                  </Inline>
                )}
              </Inline>
            )}
            {mostrarContenido && d.vacio && <MensajeVacio vista={d.vista} alcance={alcance} />}
            {mostrarContenido && !d.vacio && (
              <div
                role={d.cargando ? 'status' : undefined}
                aria-label={d.cargando ? 'Cargando el dashboard' : undefined}
              >
                <Stack gap={4}>
                  <FilaKpis vista={d.vista} viajes={d.viajes} estados={d.estados} />
                  {d.vista === 'rango' && <TarjetaCambiosEstado estados={d.estados} />}
                  <TarjetaViajes
                    filas={filas}
                    pagina={paginaVigente}
                    tamano={tamano}
                    onPaginaChange={setPagina}
                    onTamanoChange={cambiarTamano}
                    enlaceVerTodos={
                      <Link to="/viajes" className="text-primary ui-text-body-sm underline">
                        Ver todos los viajes
                      </Link>
                    }
                  />
                </Stack>
              </div>
            )}
          </Stack>
        </TabPanel>
      </Stack>
    </Tabs>
  );
}

/** Vacío del reporte: "sin clientes asignados" (alcance sin clientes) es distinto de "sin viajes". */
function MensajeVacio({
  vista,
  alcance,
}: {
  readonly vista: VistaSeleccionable;
  readonly alcance: ReturnType<typeof useMiAlcance>;
}) {
  if (alcance.isFetching) {
    return (
      <div role="status" aria-label="Revisando tus clientes asignados">
        <SkeletonText lines={2} />
      </div>
    );
  }
  if (alcance.data && alcance.data.clientes_efectivos_ids.length === 0) {
    return (
      <EmptyState
        size="sm"
        icon={<UsersRound size={20} aria-hidden="true" />}
        title="Sin clientes asignados"
        description="Todavía no tienes clientes en tu alcance. Pide que te los asignen."
      />
    );
  }
  return (
    <EmptyState
      size="sm"
      icon={<Truck size={20} aria-hidden="true" />}
      title="Sin viajes para mostrar."
      description={
        vista === 'en_curso' ? 'No hay viajes en curso.' : 'No hay viajes en los últimos 7 días.'
      }
    />
  );
}
