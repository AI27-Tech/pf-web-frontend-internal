/*
 * Formulario de selección de la escolta (E8-T10).
 *
 * La unidad se elige completa: vehículo y custodios ya vienen empaquetados en
 * el roster. La lista muestra SOLO las unidades `activa` (el contrato describe
 * `activa` como "disponible para asignarse", así que una inactiva no es
 * asignable y no se ofrece). La aptitud detallada no forma parte del contrato
 * del roster y no gatea (DEC-055). Comportamiento conservador a falta de una
 * regla de negocio publicada sobre el listado de inactivas (pendiente de
 * confirmar con Operación: si debe ocultarlas aquí, filtrarlas en el `bff`, o
 * rechazarlas al asignar). `operacion` -m responde 409 al asignar una inactiva.
 * La columna «Cliente de la unidad» marca el préstamo sin bloquearlo (DEC-149 #2/#3).
 * Solo compone componentes publicados por @ai27-tech/ui.
 */

import { useState } from 'react';

import { Alert, Button, Card, CardBody, Form, FormActions, Stack, Table } from '@ai27-tech/ui';
import type { Column } from '@ai27-tech/ui';

import { BloqueError } from '@/components/feedback/BloqueError';
import { esProhibido } from '@/lib/api/errors';
import type { Unidad } from '@/lib/contracts/unidades';
import { custodiosLegibles, vehiculoLegible } from '../unidadLegible';
import { columnaClienteUnidad } from './columnaClienteUnidad';
import { mensajeLegible } from './mensajeError';

export interface AsignacionFormProps {
  readonly unidades: Unidad[];
  readonly cargando: boolean;
  readonly error: Error | null;
  readonly enviando: boolean;
  readonly onConfirm: (unidades_ids: string[]) => Promise<void>;
  readonly onCancel: () => void;
  readonly onReintentar: () => void;
  /** Cliente del viaje, para marcar las unidades prestadas de otro cliente. */
  readonly clienteViajeId?: string | null | undefined;
  /** Nombre por id de cliente; sin nombre se muestra el id. */
  readonly nombresCliente?: ReadonlyMap<string, string>;
}

const SIN_NOMBRES: ReadonlyMap<string, string> = new Map();

const columnasBase: Column<Unidad>[] = [
  {
    key: 'vehiculo_id',
    header: 'Vehículo',
    cell: (unidad) => vehiculoLegible(unidad),
  },
  {
    key: 'custodios_ids',
    header: 'Custodios',
    cell: (unidad) => custodiosLegibles(unidad),
  },
  {
    key: 'tipo',
    header: 'Tipo',
    accessor: 'tipo',
  },
];

/** Selecciona una o más unidades y confirma la asignación atómica. */
export function AsignacionForm({
  unidades,
  cargando,
  error,
  enviando,
  onConfirm,
  onCancel,
  onReintentar,
  clienteViajeId,
  nombresCliente = SIN_NOMBRES,
}: AsignacionFormProps) {
  const [seleccionadas, setSeleccionadas] = useState<Set<string>>(new Set());
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const columnas = [...columnasBase, columnaClienteUnidad(nombresCliente, clienteViajeId)];

  // El roster de asignación solo ofrece unidades `activa` (disponibles para
  // asignarse). Las inactivas no se muestran. Si no queda ninguna activa, se
  // cae al estado "sin unidades disponibles".
  const unidadesAsignables = unidades.filter((unidad) => unidad.activa);

  // `seleccionadas` solo cambia por clics del usuario. Si el roster se refresca
  // (p. ej. tras un 409/400) y una unidad deja de ser asignable, seguiría en el
  // `Set` y se reenviaría. La selección vigente es la intersección con el roster
  // actual; se deriva en cada render, sin efecto.
  const idsAsignables = new Set(unidadesAsignables.map((unidad) => unidad.id));
  const vigentes = new Set([...seleccionadas].filter((id) => idsAsignables.has(id)));

  const handleConfirm = async () => {
    if (vigentes.size === 0) {
      setErrorEnvio('Selecciona al menos una unidad para asignar.');
      return;
    }

    try {
      setErrorEnvio(null);
      await onConfirm([...vigentes]);
    } catch (submissionError) {
      // Nunca el mensaje técnico de un `ApiError` (`POST /viajes/… → 400`).
      setErrorEnvio(
        mensajeLegible(submissionError, 'No se pudo asignar la escolta. Por favor, reintenta.'),
      );
    }
  };

  if (cargando) {
    return (
      <Card>
        <CardBody>
          <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
            Cargando unidades del roster...
          </p>
        </CardBody>
      </Card>
    );
  }

  if (esProhibido(error)) {
    return <Alert variant="danger">No tienes permiso para consultar el roster de unidades.</Alert>;
  }

  if (error) {
    return (
      <BloqueError mensaje="No se pudo cargar el roster de unidades." onReintentar={onReintentar} />
    );
  }

  const sinUnidades = unidadesAsignables.length === 0;
  const bloqueado = enviando || sinUnidades || vigentes.size === 0;

  return (
    <Stack
      as={Form}
      gap={3}
      onSubmit={(event) => {
        event.preventDefault();
        void handleConfirm();
      }}
    >
      {sinUnidades ? (
        <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
          Sin unidades disponibles para asignar.
        </p>
      ) : (
        <Table<Unidad>
          columns={columnas}
          data={unidadesAsignables}
          rowKey={(unidad) => unidad.id}
          selectedKeys={vigentes}
          onSelectionChange={(keys) => setSeleccionadas(new Set([...keys].map(String)))}
          aria-label="Unidades del roster"
          emptyState="Sin unidades disponibles para asignar."
          density="compact"
        />
      )}

      {errorEnvio && <Alert variant="danger">{errorEnvio}</Alert>}

      {!sinUnidades && vigentes.size === 0 && !enviando && (
        <p className="ui-text-body-xs" style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}>
          Selecciona al menos una unidad.
        </p>
      )}

      <FormActions align="end">
        <Button variant="secondary" onClick={onCancel} disabled={enviando} type="button">
          Cancelar
        </Button>
        <Button variant="primary" disabled={bloqueado} type="submit">
          {enviando ? 'Asignando...' : 'Confirmar asignación'}
        </Button>
      </FormActions>
    </Stack>
  );
}
