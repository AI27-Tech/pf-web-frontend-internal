import { Badge, Button, EmptyState, SkeletonTable, Table } from '@ai27-tech/ui';
import type { Column } from '@ai27-tech/ui';

import { BloqueError } from '@/components/feedback/BloqueError';
import { formatearFechaHora } from '@/lib/fechas';
import type { Estadia } from '@/lib/contracts/historicoViaje';

import { duracionEstadia } from '../duracionEstadia';
import { ETIQUETA_EJE, ETIQUETA_MOTIVO } from '../etiquetas';
import { formatearDuracion, VARIANTE_EJE } from '../presentacion';
import type { HistoricoVm } from '../tiposSeccion';
import { useAhora } from '../useAhora';

/**
 * Estadías en tabla a ancho completo. Las abiertas muestran el tiempo transcurrido y la
 * acción de cerrar; la duración nunca se califica (DEC-038).
 */
export function EstadiasTabla({
  estado,
  onCerrar,
}: {
  readonly estado: HistoricoVm['estadias'];
  /** Sin `onCerrar` (rol de solo lectura) la tabla no ofrece cerrar. */
  readonly onCerrar: ((estadia: Estadia) => void) | undefined;
}) {
  const ahora = useAhora(60_000);

  if (estado.cargando) {
    return (
      <div role="status" aria-label="Cargando estadías">
        <SkeletonTable rows={3} columns={6} density="compact" />
      </div>
    );
  }
  if (estado.error) {
    return (
      <BloqueError mensaje="No se pudieron cargar las estadías." onReintentar={estado.reintentar} />
    );
  }

  const items = estado.datos?.items ?? [];
  const columnas: Column<Estadia>[] = [
    { key: 'motivo', header: 'Motivo', cell: (e) => ETIQUETA_MOTIVO[e.motivo] },
    {
      key: 'autorizacion',
      header: 'Autorización',
      cell: (e) => (
        <Badge variant={VARIANTE_EJE[e.eje_autorizacion]}>{ETIQUETA_EJE[e.eje_autorizacion]}</Badge>
      ),
    },
    { key: 'inicio', header: 'Inicio', cell: (e) => formatearFechaHora(e.inicio) },
    {
      key: 'cierre',
      header: 'Cierre',
      cell: (e) => (e.cierre ? formatearFechaHora(e.cierre) : '—'),
    },
    {
      key: 'duracion',
      header: 'Duración',
      cell: (e) =>
        e.cierre === null || e.cierre === undefined
          ? `En curso: ${formatearDuracion(Math.max(0, ahora - Date.parse(e.inicio)))}`
          : formatearDuracion(duracionEstadia(e)),
    },
    {
      key: 'estado',
      header: 'Estado',
      cell: (e) => {
        const abierta = e.cierre === null || e.cierre === undefined;
        return (
          <Badge variant={abierta ? 'warning' : 'neutral'}>{abierta ? 'Abierta' : 'Cerrada'}</Badge>
        );
      },
    },
    {
      key: 'accion',
      header: '',
      cell: (e) =>
        onCerrar && (e.cierre === null || e.cierre === undefined) ? (
          <Button variant="secondary" size="sm" type="button" onClick={() => onCerrar(e)}>
            Cerrar
          </Button>
        ) : null,
    },
  ];

  return (
    <div style={{ maxHeight: '20rem', overflowY: 'auto' }}>
      <Table<Estadia>
        columns={columnas}
        data={items}
        rowKey={(e) => e.id}
        stickyHeader
        density="compact"
        aria-label="Estadías del viaje"
        emptyState={<EmptyState size="sm" title="Aún no hay estadías registradas." />}
      />
    </div>
  );
}
