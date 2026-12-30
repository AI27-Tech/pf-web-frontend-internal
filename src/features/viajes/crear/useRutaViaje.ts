/*
 * Estado de la sección «Ruta del viaje» de crear viaje.
 *
 * Ruta: origen → destinos intermedios (opcionales, numerados y reordenables) → destino
 * final. `destinos` lleva `[...intermedios, destinoFinal]`, que es lo que se envía.
 * Cada destino lleva un número de envío opcional, en texto libre.
 */

import { useState } from 'react';

import type { DestinoCrearViaje } from './adaptadorCrearViaje';

/** Destino intermedio en captura. El `id` es estable para poder reordenar la lista. */
export interface DestinoCaptura extends DestinoCrearViaje {
  readonly id: string;
}

let secuenciaDestino = 0;
const nuevoDestino = (): DestinoCaptura => ({
  id: `destino-${++secuenciaDestino}`,
  nombre: '',
  numeroEnvio: '',
});

export interface RutaViaje {
  readonly origen: string;
  readonly setOrigen: (origen: string) => void;
  /** Destinos intermedios, en orden. Vacío = sin ellos (el interruptor va apagado). */
  readonly paradas: readonly DestinoCaptura[];
  /** El interruptor está activo exactamente cuando hay al menos un destino intermedio. */
  readonly conParadas: boolean;
  /** Activar abre el primer destino; desactivar descarta todos. */
  readonly alternarParadas: (activo: boolean) => void;
  readonly actualizarParada: (id: string, cambios: Partial<DestinoCrearViaje>) => void;
  readonly reordenarParadas: (ids: readonly string[]) => void;
  /** Al quitar el último, la ruta vuelve a ser origen → destino final. */
  readonly quitarParada: (id: string) => void;
  readonly agregarParada: () => void;
  /** El destino final: siempre existe y siempre es el último punto de la ruta. */
  readonly destino: string;
  readonly setDestino: (destino: string) => void;
  readonly numeroEnvioDestino: string;
  readonly setNumeroEnvioDestino: (numeroEnvio: string) => void;
  /** Los destinos intermedios, en su orden actual, y el destino final al último. */
  readonly destinos: readonly DestinoCrearViaje[];
  /** Origen, destino final y cada destino intermedio capturados. */
  readonly completa: boolean;
}

export function useRutaViaje(): RutaViaje {
  const [origen, setOrigen] = useState('');
  const [paradas, setParadas] = useState<readonly DestinoCaptura[]>([]);
  const [destino, setDestino] = useState('');
  const [numeroEnvioDestino, setNumeroEnvioDestino] = useState('');

  return {
    origen,
    setOrigen,
    paradas,
    conParadas: paradas.length > 0,
    alternarParadas: (activo) => setParadas(activo ? [nuevoDestino()] : []),
    actualizarParada: (id, cambios) =>
      setParadas((prev) => prev.map((p) => (p.id === id ? { ...p, ...cambios } : p))),
    reordenarParadas: (ids) =>
      setParadas((prev) => ids.flatMap((id) => prev.find((p) => p.id === id) ?? [])),
    quitarParada: (id) => setParadas((prev) => prev.filter((p) => p.id !== id)),
    agregarParada: () => setParadas((prev) => [...prev, nuevoDestino()]),
    destino,
    setDestino,
    numeroEnvioDestino,
    setNumeroEnvioDestino,
    destinos: [
      ...paradas.map(({ nombre, numeroEnvio }) => ({ nombre, numeroEnvio })),
      { nombre: destino, numeroEnvio: numeroEnvioDestino },
    ],
    completa:
      origen.trim() !== '' && destino.trim() !== '' && paradas.every((p) => p.nombre.trim() !== ''),
  };
}
