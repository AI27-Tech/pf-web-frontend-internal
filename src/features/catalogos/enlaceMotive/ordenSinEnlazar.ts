/*
 * Orden de las opciones del selector de vehículos de Motive (R7.2, D-9; DEC-169 #2). El contrato ordena por `vehicle_id`
 * y no garantiza el orden por `number`, así que el panel lo aplica.
 */

// [PROPUESTA D-9] Comparación alfanumérica natural: `B2` va antes que `B10`.
const comparador = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

type ConNumero = { readonly number?: string | null | undefined };

function numeroDe(elemento: ConNumero): string | null {
  const numero = elemento.number?.trim();
  return numero ? numero : null;
}

/**
 * Ordena ascendente por `number` y deja al final los que no lo traen (`null`, ausente o vacío).
 * Entre iguales y entre los vacíos conserva el orden de llegada. No muta la entrada.
 */
export function ordenSinEnlazar<T extends ConNumero>(items: readonly T[]): T[] {
  return items
    .map((elemento, posicion) => ({ elemento, posicion, numero: numeroDe(elemento) }))
    .sort((a, b) => {
      if (a.numero === null && b.numero === null) return a.posicion - b.posicion;
      if (a.numero === null) return 1;
      if (b.numero === null) return -1;
      return comparador.compare(a.numero, b.numero) || a.posicion - b.posicion;
    })
    .map(({ elemento }) => elemento);
}
