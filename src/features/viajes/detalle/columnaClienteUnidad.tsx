/*
 * Columna «Cliente de la unidad» de los selectores de escolta (alta y detalle).
 *
 * `Unidad.cliente_id` es el cliente al que sirve la unidad (DEC-149 #2): sirve para
 * asignar la escolta y reconocer el préstamo (bff.yaml `Unidad`). Si el cliente de la
 * unidad no es el del viaje, se marca «Préstamo». La marca solo informa: no bloquea la
 * selección, porque ninguna regla publicada prohíbe asignar una unidad prestada.
 */

import { Badge, Inline } from '@ai27-tech/ui';
import type { Column } from '@ai27-tech/ui';

import type { Cliente } from '@/lib/contracts/clientes';
import type { Unidad } from '@/lib/contracts/unidades';

/** Nombre por id de cliente, para mostrar nombres en lugar de ids. */
export function nombresDeClientes(clientes: readonly Cliente[]): ReadonlyMap<string, string> {
  return new Map(clientes.map((cliente) => [cliente.id, cliente.nombre]));
}

/** La unidad sirve a un cliente distinto del cliente del viaje. Sin alguno de los dos, no. */
export function esPrestamo(unidad: Unidad, clienteViajeId: string | null | undefined): boolean {
  return Boolean(unidad.cliente_id && clienteViajeId && unidad.cliente_id !== clienteViajeId);
}

export function columnaClienteUnidad(
  nombres: ReadonlyMap<string, string>,
  clienteViajeId: string | null | undefined,
): Column<Unidad> {
  return {
    key: 'cliente_id',
    header: 'Cliente de la unidad',
    cell: (unidad) => {
      if (!unidad.cliente_id) return <span className="ui-text-body-sm">Sin cliente</span>;
      const nombre = nombres.get(unidad.cliente_id) ?? unidad.cliente_id;
      return (
        <Inline gap={2} align="center">
          <span className="ui-text-body-sm">{nombre}</span>
          {esPrestamo(unidad, clienteViajeId) && (
            <Badge variant="warning" appearance="soft" size="sm">
              Préstamo
            </Badge>
          )}
        </Inline>
      );
    },
  };
}
