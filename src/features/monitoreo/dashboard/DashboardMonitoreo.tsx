/*
 * Dashboard de monitoreo (E8-T17, Bloque B). Solo viajes y estatus en V1 (DT-09, DEC-136 #1;
 * incidencias y alertas quedan fuera). Los rótulos son de trabajo, pendientes de aprobación de
 * Producto.
 *
 * Una sola vista: los viajes en curso (`reporteViajes?en_curso=true`, DEC-136 #2), con los
 * filtros de estado, cliente y fecha de creación. La frescura (`stale`, `proyeccion_al`) se
 * muestra siempre: un tablero atrasado se ve atrasado (DEC-033, bff.yaml).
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
  type FilterDefinition,
} from '@ai27-tech/ui';
import { Truck, UsersRound } from 'lucide-react';
import { BloqueError } from '@/components/feedback/BloqueError';
import { RequiereCapacidad } from '@/components/permisos/RequiereCapacidad';
import { useSession } from '@/context/SessionContext';
import { useNombresCliente } from '@/features/conversaciones/useNombresCliente';
import { nombreEstado } from '@/features/viajes/detalle/seguimiento';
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
import { TarjetaViajes } from './TarjetaViajes';
import { useDashboardMonitoreo } from './useDashboardMonitoreo';

const TITULO = 'Dashboard de Monitoreo';
const DESCRIPCION =
  'Viajes y estatus de la operación. Incidencias y alertas no se muestran en esta versión.';

const OPCION_TODOS = { value: '', label: 'Todos' };

const OPCIONES_PERIODO = [
  OPCION_TODOS,
  { value: 'hoy', label: 'Hoy' },
  { value: 'semana', label: 'Esta semana' },
  { value: 'mes', label: 'Este mes' },
];

/**
 * Estados que puede traer el reporte. Con `en_curso=true` el bff solo devuelve viajes no
 * terminales (bff.yaml `reporteViajes`), así que CERRADO y CANCELADO_POR_CLIENTE no se ofrecen.
 * `PATRULLA_EN_CAMINO` es inalcanzable en V1 (paquete de estados generado): tampoco.
 */
const ESTADOS_EN_CURSO = ESTADOS_VIAJE.filter(
  (estado) => estado !== EstadoViaje.PatrullaEnCamino && !esTerminal(estado),
);

/** Cliente por el que se puede filtrar: solo los que aparecen en el reporte. */
interface OpcionCliente {
  readonly id: string;
  readonly nombre: string;
}

/**
 * Filtros de la barra. Estado y fecha de creación siempre; cliente solo si el reporte trae viajes
 * de dos o más clientes (con uno, el filtro no distingue nada). Las opciones salen del propio
 * reporte y no del catálogo: `listarClientes` devuelve todos los activos, sin alcance.
 */
function filtrosDashboard(clientes: readonly OpcionCliente[]): FilterDefinition[] {
  const filtros: FilterDefinition[] = [
    {
      key: 'estado',
      label: 'Estado',
      options: [
        OPCION_TODOS,
        ...ESTADOS_EN_CURSO.map((estado) => ({ value: estado, label: nombreEstado(estado) })),
      ],
    },
  ];
  if (clientes.length > 1) {
    filtros.push({
      key: 'cliente',
      label: 'Cliente',
      variant: 'searchable',
      options: [OPCION_TODOS, ...clientes.map(({ id, nombre }) => ({ value: id, label: nombre }))],
    });
  }
  filtros.push({ key: 'fecha', label: 'Creado', options: OPCIONES_PERIODO });
  return filtros;
}

function aPeriodo(valor: string): Periodo {
  return valor === 'hoy' || valor === 'semana' || valor === 'mes' ? valor : 'todos';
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

  // Ids de cliente distintos del reporte. Solo con dos o más se ofrece el filtro y se piden los
  // nombres.
  const idsClientes = [
    ...new Set(
      (d.viajes?.filas ?? []).flatMap((fila) => (fila.cliente_id ? [fila.cliente_id] : [])),
    ),
  ];
  const hayFiltroCliente = idsClientes.length > 1;
  const nombres = useNombresCliente(hayFiltroCliente && puede(usuario?.rol, 'clientes.listar'));
  const clientes: OpcionCliente[] = idsClientes
    .map((id) => ({ id, nombre: nombres[id] ?? id }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  const filas = d.viajes ? filtrarViajes(d.viajes.filas, filtros, new Date()) : null;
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
    if (clave === 'cliente') setFiltros((f) => ({ ...f, cliente: valor }));
    if (clave === 'fecha') setFiltros((f) => ({ ...f, periodo: aPeriodo(valor) }));
  };
  const cambiarTamano = (nuevo: number) => {
    setTamano(nuevo);
    setPagina(1);
  };

  return (
    <Stack gap={4}>
      <FilterBar
        filters={filtrosDashboard(clientes)}
        filterValues={{
          estado: filtros.estado,
          cliente: filtros.cliente,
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
            <BloqueError mensaje="No se pudo cargar el dashboard." onReintentar={d.reintentar} />
          </CardBody>
        </Card>
      )}
      {mostrarContenido && d.viajes && (
        <Inline gap={4} align="center" aria-label="Frescura del reporte">
          <Inline gap={2} align="center" wrap={false}>
            <span className="ui-text-body-xs">Viajes:</span>
            <IndicadorFrescura proyeccion={d.viajes} />
          </Inline>
        </Inline>
      )}
      {mostrarContenido && d.vacio && <MensajeVacio alcance={alcance} />}
      {mostrarContenido && !d.vacio && (
        <div
          role={d.cargando ? 'status' : undefined}
          aria-label={d.cargando ? 'Cargando el dashboard' : undefined}
        >
          <Stack gap={4}>
            <FilaKpis viajes={d.viajes} />
            <TarjetaViajes
              filas={filas}
              nombresCliente={nombres}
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
  );
}

/** Vacío del reporte: "sin clientes asignados" (alcance sin clientes) es distinto de "sin viajes". */
function MensajeVacio({ alcance }: { readonly alcance: ReturnType<typeof useMiAlcance> }) {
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
      description="No hay viajes en curso."
    />
  );
}
