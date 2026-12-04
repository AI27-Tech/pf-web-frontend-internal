import type { Adjunto } from '@/lib/contracts/adjuntos';

/**
 * Intervalo de sondeo mientras haya escaneo pendiente. Valor de trabajo, configurable y
 * pendiente de confirmar; no es un dato del contrato.
 */
export const INTERVALO_SONDEO_ESCANEO_MS = 5_000;

/**
 * Tiempo máximo que se sondea un mismo conjunto de adjuntos `pendiente`. Valor de trabajo,
 * no del contrato: pasado este tiempo el sondeo se detiene hasta que el conjunto cambie
 * (p. ej. una subida nueva) o el usuario vuelva a cargar la lista.
 *
 * BRECHA-CONTRATO: el contrato (bff.yaml, `estado_escaneo`) supone un escaneo que termina
 * en `limpio` o `infectado`, pero operacion (rama pf-op-m, internal/adjuntos/servicio.go)
 * no tiene escáner y deja todo adjunto en `pendiente` para siempre. Sin este tope el
 * sondeo no se detendría nunca (pregunta abierta 10; el criterio final lo define Producto).
 */
export const LIMITE_SONDEO_ESCANEO_MS = 120_000;

/**
 * Verdadero si hay al menos un adjunto `pendiente`. Con 0 pendientes, incluida la lista
 * vacía, el sondeo se detiene.
 */
export function hayEscaneoPendiente(items: readonly Pick<Adjunto, 'estado_escaneo'>[]): boolean {
  return items.some((adjunto) => adjunto.estado_escaneo === 'pendiente');
}

/** Conjunto de pendientes que se está sondeando y desde cuándo (marca de la lectura). */
export interface SeguimientoSondeo {
  readonly firma: string;
  readonly desde: number;
}

export interface DecisionSondeo {
  /** Milisegundos hasta la siguiente lectura, o `false` para no volver a leer. */
  readonly intervalo: number | false;
  readonly seguimiento: SeguimientoSondeo | null;
}

/** Firma estable del conjunto de adjuntos `pendiente`: cambia si entra o sale uno. */
function firmaPendientes(items: readonly Pick<Adjunto, 'id' | 'estado_escaneo'>[]): string {
  return items
    .filter((adjunto) => adjunto.estado_escaneo === 'pendiente')
    .map((adjunto) => adjunto.id)
    .sort()
    .join('|');
}

/**
 * Decide si se vuelve a leer la lista. Se sondea mientras haya pendientes, pero un mismo
 * conjunto de pendientes solo se sondea `limiteMs` contados desde la primera lectura que
 * lo mostró (`leidoEn`, la marca de la lectura, no el reloj). Si el conjunto cambia, la
 * ventana vuelve a empezar.
 */
export function decidirSondeoEscaneo(
  items: readonly Pick<Adjunto, 'id' | 'estado_escaneo'>[],
  leidoEn: number,
  previo: SeguimientoSondeo | null,
  intervaloMs: number = INTERVALO_SONDEO_ESCANEO_MS,
  limiteMs: number = LIMITE_SONDEO_ESCANEO_MS,
): DecisionSondeo {
  const firma = firmaPendientes(items);
  if (firma === '') return { intervalo: false, seguimiento: null };
  const seguimiento = previo?.firma === firma ? previo : { firma, desde: leidoEn };
  const agotado = leidoEn - seguimiento.desde >= limiteMs;
  return { intervalo: agotado ? false : intervaloMs, seguimiento };
}
