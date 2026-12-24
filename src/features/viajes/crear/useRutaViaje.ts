/*
 * Estado de la sección «Ruta del viaje» de crear viaje.
 *
 * Ruta: origen → destinos intermedios (opcionales, numerados y reordenables) → destino
 * final. `destinos` lleva `[...intermedios, destinoFinal]`, que es lo que se envía.
 */

import { useState } from 'react';

/** Destino intermedio en captura. El `id` es estable para poder reordenar la lista. */
export interface DestinoCaptura {
  readonly id: string;
  readonly nombre: string;
}

let secuenciaDestino = 0;
const nuevoDestino = (): DestinoCaptura => ({ id: `destino-${++secuenciaDestino}`, nombre: '' });

export interface RutaViaje {
  readonly origen: string;
  readonly setOrigen: (origen: string) => void;
  /** Destinos intermedios, en orden. Vacío = sin ellos (el interruptor va apagado). */
  readonly paradas: readonly DestinoCaptura[];
  /** El interruptor está activo exactamente cuando hay al menos un destino intermedio. */
  readonly conParadas: boolean;
  /** Activar abre el primer destino; desactivar descarta todos. */
  readonly alternarParadas: (activo: boolean) => void;
  readonly actualizarParada: (id: string, nombre: string) => void;
  readonly reordenarParadas: (ids: readonly string[]) => void;
  /** Al quitar el último, la ruta vuelve a ser origen → destino final. */
  readonly quitarParada: (id: string) => void;
  readonly agregarParada: () => void;
  /** El destino final: siempre existe y siempre es el último punto de la ruta. */
  readonly destino: string;
  readonly setDestino: (destino: string) => void;
  /** Los destinos intermedios, en su orden actual, y el destino final al último. */
  readonly destinos: readonly string[];
  /** Origen, destino final y cada destino intermedio capturados. */
  readonly completa: boolean;
}

export function useRutaViaje(): RutaViaje {
  const [origen, setOrigen] = useState('');
  const [paradas, setParadas] = useState<readonly DestinoCaptura[]>([]);
  const [destino, setDestino] = useState('');

  return {
    origen,
    setOrigen,
    paradas,
    conParadas: paradas.length > 0,
    alternarParadas: (activo) => setParadas(activo ? [nuevoDestino()] : []),
    actualizarParada: (id, nombre) =>
      setParadas((prev) => prev.map((p) => (p.id === id ? { ...p, nombre } : p))),
    reordenarParadas: (ids) =>
      setParadas((prev) => ids.flatMap((id) => prev.find((p) => p.id === id) ?? [])),
    quitarParada: (id) => setParadas((prev) => prev.filter((p) => p.id !== id)),
    agregarParada: () => setParadas((prev) => [...prev, nuevoDestino()]),
    destino,
    setDestino,
    destinos: [...paradas.map((p) => p.nombre), destino],
    completa:
      origen.trim() !== '' && destino.trim() !== '' && paradas.every((p) => p.nombre.trim() !== ''),
  };
}
