/*
 * Presentación de la bandeja operativa de viajes (E8-T7).
 *
 * Compone `FilterBar` (filtro de estado), `Table` (con las columnas de `filaViaje` y los
 * estados de carga/vacío) y la navegación por cursor del bff. Resuelve los cuatro estados
 * de UI y delega el 401 al flujo de sesión del AppShell.
 *
 * Toda la lógica (query, estado de vista, acciones) vive en `useBandejaViajes`; aquí solo
 * se mapea ese contrato a los componentes de @ai27-tech/ui. No se crean componentes de
 * interfaz nuevos.
 */

import { useEffect } from 'react';

import { Button, FilterBar, Inline, PageHeader, Stack, Table } from '@ai27-tech/ui';
import type { FilterDefinition } from '@ai27-tech/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';

import { EstadoCarga, EstadoError, EstadoVacio, SinPermiso } from '@/components/estados';
import { useSession } from '@/context/SessionContext';
import { puede } from '@/lib/permisos';
import { ESTADOS_VIAJE, EstadoViaje } from '@/lib/contracts/viajes';
import { nombreEstado } from './detalle/seguimiento';
import { obtenerColumnasViaje } from './filaViaje';
import { useBandejaViajes } from './useBandejaViajes';
import { useMiAlcance } from './useMiAlcance';
import type { ViajeVista } from './viajeVista';

/**
 * Filtro de estado del `FilterBar` (Requirement 3.1).
 *
 * Las opciones salen del enum `EstadoViaje` (`ESTADOS_VIAJE`) sin `PATRULLA_EN_CAMINO`:
 * el paquete generado lo declara inalcanzable en V1 y filtrar por él nunca devuelve
 * nada. Su etiqueta y su badge se conservan por si el bff llega a mandarlo. El "sin
 * filtro" lo da el `placeholder`; limpiar usa `onClear`/`showClear` del `FilterBar`.
 */
const ESTADOS_FILTRO_BANDEJA = ESTADOS_VIAJE.filter(
  (estado) => estado !== EstadoViaje.PatrullaEnCamino,
);

const filtroEstado: FilterDefinition = {
  key: 'estado',
  label: 'Estado',
  placeholder: 'Todos los estados',
  options: ESTADOS_FILTRO_BANDEJA.map((e) => ({ label: nombreEstado(e), value: e })),
};

export function BandejaViajes() {
  const b = useBandejaViajes();
  const { usuario } = useSession();
  const navigate = useNavigate();
  const columnasViaje = obtenerColumnasViaje();
  // B-04: solo con la lista vacía y un rol que tiene alcance propio se pregunta cuáles son sus
  // clientes. Con cualquier otro rol la petición no se emite. Con un filtro activo, la lista
  // vacía se explica por el filtro y no por el alcance.
  const listaVacia =
    !b.cargando && b.error === null && b.filas.length === 0 && !b.estadoSeleccionado;
  const alcance = useMiAlcance(listaVacia && puede(usuario?.rol, 'alcance.leerPropio'));

  // Requirement 7.3: un 401 no pinta el error genérico del listado; se delega al flujo de
  // sesión del AppShell (logout limpia el TokenStore y la guarda _private redirige a /login
  // conservando ?redirect=).
  if (b.esNoAutorizado) {
    return <DelegacionSesion />;
  }

  // Requirement 7.1/7.2: un fallo se muestra en lugar de la tabla; el encabezado y el filtro
  // siguen visibles y el reintento conserva el filtro vigente. Un 403 no es sesión vencida:
  // se avisa la falta de permiso y la sesión sigue.
  const fallo = b.esProhibido ? (
    <SinPermiso descripcion="No tienes permiso para ver el listado de viajes." />
  ) : b.error ? (
    <EstadoError
      error={b.error}
      mensaje="No se pudo cargar el listado de viajes."
      onReintentar={b.reintentar}
      coleccion
    />
  ) : null;
  return (
    <Stack gap={4}>
      <PageHeader
        title="Viajes"
        actions={
          puede(usuario?.rol, 'viaje.crear') && (
            <Button
              variant="primary"
              type="button"
              onClick={() => void navigate({ to: '/viajes/crear' })}
            >
              Crear viaje
            </Button>
          )
        }
      />

      {/*
        Barra de filtros siempre montada (Req 3.5/6.2). Cambiar el valor reejecuta con
        `estado` y reinicia la paginación (Req 3.2/4.5). No hay búsqueda de texto: el
        contrato del bff solo admite `estado`.
      */}
      <FilterBar
        filters={[filtroEstado]}
        filterValues={{ estado: b.estadoSeleccionado ?? '' }}
        onFilterChange={(_key: string, value: string) => b.cambiarFiltro(value || undefined)}
        onClear={() => b.cambiarFiltro(undefined)}
        showClear={Boolean(b.estadoSeleccionado)}
        showActiveFilterChips
      />

      {fallo ?? (
        <Table<ViajeVista>
          columns={columnasViaje}
          data={[...b.filas]}
          loading={b.cargando} // Requirement 5.1
          emptyState={
            <MensajeVacio
              alcance={alcance}
              hayFiltro={Boolean(b.estadoSeleccionado)}
              onLimpiarFiltro={() => b.cambiarFiltro(undefined)}
              puedeCrear={puede(usuario?.rol, 'viaje.crear')}
              onCrear={() => void navigate({ to: '/viajes/crear' })}
            />
          } // Requirement 6.1
          aria-label="Bandeja de viajes"
          density="comfortable"
          rowKey={(v) => v.id}
          hoverable="accent"
          onRowClick={(v) => void navigate({ to: '/viajes/$id', params: { id: v.id } })}
        />
      )}

      {/*
        Requirement 4: el bff pagina por cursor opaco y no publica su tamaño de página ni
        un total. No se deriva un total de un tamaño supuesto: solo se ofrece "Anterior"
        (si ya se avanzó) y "Siguiente" (si llegó `cursor_siguiente`). Avanzar usa el
        cursor recibido (Req 4.2); retroceder reusa el cursor visitado.
      */}
      {!fallo && (b.pagina > 1 || b.cursorSiguiente) && (
        <Inline gap={2} justify="end" align="center" aria-label="Paginación de viajes">
          <Button
            variant="secondary"
            size="sm"
            type="button"
            disabled={b.pagina <= 1}
            onClick={() => b.irAPagina(b.pagina - 1)}
          >
            <ChevronLeft size={16} aria-hidden="true" />
            Anterior
          </Button>
          <span className="ui-text-body-sm" aria-live="polite">
            Página {b.pagina}
          </span>
          <Button
            variant="secondary"
            size="sm"
            type="button"
            disabled={!b.cursorSiguiente}
            onClick={() => b.irAPagina(b.pagina + 1)}
          >
            Siguiente
            <ChevronRight size={16} aria-hidden="true" />
          </Button>
        </Inline>
      )}
    </Stack>
  );
}

/**
 * Estado vacío (Req 6.1/6.2). Con filtro activo, «sin resultados» y «Limpiar filtro»; sin
 * filtro, «sin viajes» con la acción que corresponde al rol (crear, si tiene la capacidad).
 */
function MensajeVacio({
  alcance,
  hayFiltro,
  onLimpiarFiltro,
  puedeCrear,
  onCrear,
}: {
  readonly alcance: ReturnType<typeof useMiAlcance>;
  readonly hayFiltro: boolean;
  readonly onLimpiarFiltro: () => void;
  readonly puedeCrear: boolean;
  readonly onCrear: () => void;
}) {
  if (hayFiltro) {
    return (
      <EstadoVacio
        titulo="Sin resultados"
        descripcion="Ningún viaje coincide con el filtro."
        accion={
          <Button variant="secondary" size="sm" type="button" onClick={onLimpiarFiltro}>
            Limpiar filtro
          </Button>
        }
      />
    );
  }
  // B-04: "sin clientes asignados" (el alcance no tiene clientes) es distinto de "sin viajes".
  if (alcance.isFetching) {
    return <EstadoCarga etiqueta="Cargando alcance" />;
  }
  if (alcance.data && alcance.data.clientes_efectivos_ids.length === 0) {
    return (
      <EstadoVacio
        titulo="Sin clientes asignados"
        descripcion="Todavía no tienes clientes en tu alcance. Pide que te los asignen."
      />
    );
  }
  return (
    <EstadoVacio
      titulo="Sin viajes"
      descripcion="No hay viajes en tu alcance."
      accion={
        puedeCrear ? (
          <Button variant="primary" size="sm" type="button" onClick={onCrear}>
            Crear viaje
          </Button>
        ) : undefined
      }
    />
  );
}
/**
 * Delegación de sesión en 401 (Req 7.3). No pinta error: cierra la sesión local y deja que
 * la guarda `_private` redirija a /login conservando el destino.
 */
function DelegacionSesion() {
  const { logout } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    void (async () => {
      await logout();
      void navigate({ to: '/login', search: { redirect: '/viajes' } });
    })();
  }, [logout, navigate]);

  return null;
}
