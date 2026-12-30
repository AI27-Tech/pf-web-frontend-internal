/* Tabla de unidades del roster para asignar la escolta al crear el viaje. */

import { EmptyState, SkeletonText, Table } from '@ai27-tech/ui';
import type { Column } from '@ai27-tech/ui';

import { BloqueError } from '@/components/feedback/BloqueError';
import type { Unidad } from '@/lib/contracts/unidades';
import { custodiosLegibles, vehiculoLegible } from '../unidadLegible';
import { columnaClienteUnidad } from '../detalle/columnaClienteUnidad';

const columnasUnidades: Column<Unidad>[] = [
  { key: 'vehiculo_id', header: 'Vehículo', cell: (unidad: Unidad) => vehiculoLegible(unidad) },
  {
    key: 'custodios_ids',
    header: 'Custodios',
    cell: (unidad: Unidad) => custodiosLegibles(unidad),
  },
  { key: 'tipo', header: 'Tipo', accessor: 'tipo' as const },
];

export interface RosterUnidadesProps {
  readonly unidades: Unidad[];
  /** Cliente elegido para el viaje, para marcar las unidades prestadas. '' si aún no hay. */
  readonly clienteId: string;
  readonly nombresCliente: ReadonlyMap<string, string>;
  readonly cargando: boolean;
  readonly error: Error | null;
  readonly seleccionadas: Set<string>;
  readonly enviando: boolean;
  readonly onSelectionChange: (ids: Set<string>) => void;
  readonly onReintentar: () => void;
}

export function RosterUnidades({
  unidades,
  clienteId,
  nombresCliente,
  cargando,
  error,
  seleccionadas,
  enviando,
  onSelectionChange,
  onReintentar,
}: RosterUnidadesProps) {
  if (cargando)
    return (
      <div role="status" aria-label="Cargando unidades del roster">
        <SkeletonText lines={3} />
      </div>
    );
  if (error) {
    return (
      <BloqueError mensaje="No se pudo cargar el roster de unidades." onReintentar={onReintentar} />
    );
  }
  // Solo unidades `activa`, igual que el detalle: `operacion` responde 409 al asignar una
  // inactiva (internal/asignacion/servicio.go), y el viaje quedaría creado sin escolta.
  const asignables = unidades.filter((unidad) => unidad.activa);
  if (asignables.length === 0)
    return <EmptyState size="sm" title="No hay unidades disponibles para seleccionar." />;

  return (
    <div aria-label={`${seleccionadas.size} unidades seleccionadas`}>
      <Table<Unidad>
        columns={[...columnasUnidades, columnaClienteUnidad(nombresCliente, clienteId)]}
        data={asignables}
        rowKey={(unidad) => unidad.id}
        selectedKeys={seleccionadas}
        onSelectionChange={(keys) => {
          if (!enviando) onSelectionChange(new Set([...keys].map(String)));
        }}
        aria-label="Unidades completas del roster"
        density="compact"
      />
    </div>
  );
}
