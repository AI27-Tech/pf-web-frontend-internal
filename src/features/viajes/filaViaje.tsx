/*
 * Columnas y celdas de la tabla de viajes (E8-T7).
 *
 * Define las columnas de la `Table` de @ai27-tech/ui. Ninguna columna es
 * sortable: el orden lo fija el bff (P10).
 *
 * P15: el estado de progreso y las condiciones ortogonales se renderizan en
 * COLUMNAS SEPARADAS. El estado no se normaliza en el modelo (Requirement 1.5):
 * la celda muestra su nombre de negocio (`nombreEstado`) con el badge del estado.
 * Cada condición activa sería un `Badge` en su propia columna (Requirement 2.1–2.4),
 * hoy oculta porque el listado no las trae. Las celdas llevan `data-testid`
 * distinguibles para verificar que una condición nunca ocupa el slot de estado.
 *
 * E8-T8: la fila completa navega al detalle con el ratón (`onRowClick` en `BandejaViajes`) y el
 * `<Link>` de la celda Cliente es el punto de entrada del teclado y de los lectores de pantalla.
 */

import { Badge, Inline } from '@ai27-tech/ui';
import type { Column } from '@ai27-tech/ui';
import { Link } from '@tanstack/react-router';
import { formatearFechaHora } from '@/lib/fechas';

import { EstadoViajeBadge } from './EstadoViajeBadge';
import { etiquetaCondicion, varianteCondicion } from './etiquetas';
import type { ViajeVista } from './viajeVista';
import estilos from './filaViaje.module.css';

/**
 * Columna de condiciones activas (P15: separada del estado). No se monta en la bandeja
 * mientras `ViajeResumen` no las traiga (BRECHA-CONTRATO, ver `obtenerColumnasViaje`).
 */
export const columnaCondiciones: Column<ViajeVista> = {
  key: 'condiciones',
  header: 'Condiciones',
  cell: (v) => (
    <Inline gap={1} data-testid="condiciones">
      {(v.condiciones_activas ?? []).map((c) => (
        <Badge key={c} variant={varianteCondicion(c)} dot>
          {etiquetaCondicion(c)}
        </Badge>
      ))}
    </Inline>
  ),
};

/** Nombre del cliente; si falta, su id; sin cliente, un guion. */
export function textoCliente(v: ViajeVista): string {
  return v.cliente ? (v.cliente.nombre ?? v.cliente.id) : '—';
}

/** Origen y destino final, con `+n` si hay más paradas; sin destinos, el destino es `—`. */
export function textoRuta(v: ViajeVista): string {
  const destinoFinal = v.destinos.at(-1) ?? '—';
  const otros = v.destinos.length - 1;
  return `${v.origen} → ${destinoFinal}${otros > 0 ? ` +${otros}` : ''}`;
}

/** Ruta con todas las paradas, para `title` y para el nombre accesible del enlace. */
export function textoRutaCompleta(v: ViajeVista): string {
  return [v.origen, ...(v.destinos.length > 0 ? v.destinos : ['—'])].join(' → ');
}

/** Fecha del servicio en la zona del panel (DEC-156); sin fecha, «Sin fecha». */
export function textoFechaServicio(v: ViajeVista): string {
  return v.fechaServicio ? formatearFechaHora(v.fechaServicio) : 'Sin fecha';
}

/** Económicos de la escolta (o el id si falta); sin unidades, "Sin escolta". */
export function textoEscolta(v: ViajeVista): string {
  return v.unidades.length > 0
    ? v.unidades.map((u) => u.economico ?? u.id).join(', ')
    : 'Sin escolta';
}

/**
 * Factory que retorna las columnas de la tabla de viajes con navegación integrada.
 *
 * Las columnas dependen del contexto de navegación (useNavigate), así que se
 * generan dentro de un hook en el componente padre (BandejaViajes).
 */
export function obtenerColumnasViaje(): Column<ViajeVista>[] {
  return [
    {
      key: 'cliente',
      header: 'Cliente',
      // El enlace es la entrada del teclado; el clic del ratón lo atiende onRowClick de la
      // fila, así que stopPropagation evita navegar dos veces.
      cell: (v) => (
        <Link
          to="/viajes/$id"
          params={{ id: v.id }}
          className={estilos.enlace}
          aria-label={`${textoCliente(v)}, ${textoRutaCompleta(v)}`}
          data-testid="cliente"
          onClick={(evento) => evento.stopPropagation()}
        >
          {textoCliente(v)}
        </Link>
      ),
    },
    {
      key: 'ruta',
      header: 'Ruta',
      cell: (v) => (
        <span data-testid="ruta" title={textoRutaCompleta(v)}>
          {textoRuta(v)}
        </span>
      ),
    },
    {
      key: 'fecha',
      header: 'Fecha de servicio',
      cell: (v) => <span data-testid="fecha-servicio">{textoFechaServicio(v)}</span>,
    },
    {
      key: 'estado',
      header: 'Estado',
      // Mismo mapa estado a Badge que el dashboard de monitorista (ESTADO_BADGE), con el
      // nombre de negocio del estado; un token desconocido se muestra tal cual.
      cell: (v) => <EstadoViajeBadge data-testid="estado" estado={v.estado} />,
    },
    {
      key: 'escolta',
      header: 'Escolta',
      cell: (v) => <span data-testid="escolta">{textoEscolta(v)}</span>,
    },
    // BRECHA-CONTRATO: ViajeResumen no trae condiciones activas, así que la columna
    // «Condiciones» siempre saldría vacía y se oculta. columnaCondiciones queda lista para
    // cuando el listado las publique.
  ];
}
