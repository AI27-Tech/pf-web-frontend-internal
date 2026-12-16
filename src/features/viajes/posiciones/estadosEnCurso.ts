import { EstadoViaje } from '@/lib/contracts/viajeDetalle';

/** Estados del viaje con posición de la escolta (brief del corte C): solo en ellos hay polling. */
export const ESTADOS_EN_CURSO: readonly string[] = [
  EstadoViaje.EnEmbarque,
  EstadoViaje.EnTransito,
  EstadoViaje.EnDestino,
  EstadoViaje.EnDescarga,
];
