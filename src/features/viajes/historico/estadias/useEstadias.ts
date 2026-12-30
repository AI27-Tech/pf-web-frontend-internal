import { useState } from 'react';

import { ErrorEstadiaNoDisponible, ErrorEstadiaYaCerrada } from '@/lib/api/historicoViaje';
import type { Estadia } from '@/lib/contracts/historicoViaje';

import type { Avisar, AvisarFallo, HistoricoVm } from '../tiposSeccion';

/** Modales y envíos de abrir y cerrar una estadía. */
export function useEstadias(h: HistoricoVm, avisar: Avisar, avisarFallo: AvisarFallo) {
  const [estadiaACerrar, setEstadiaACerrar] = useState<Estadia | null>(null);
  const [estadiaAbierta, setEstadiaAbierta] = useState(false);

  const abrirEstadia = async (entrada: Parameters<typeof h.abrirEstadia>[0]) => {
    try {
      await h.abrirEstadia(entrada);
      setEstadiaAbierta(false);
      avisar('Estadía abierta.', 'success');
    } catch (error) {
      avisarFallo(error, 'No se pudo abrir la estadía.');
    }
  };

  // El cierre es definitivo: la confirmación ya pidió la decisión, así que el modal se cierra
  // siempre que la llamada termina. Un error se avisa con su toast.
  const confirmarCierreEstadia = async () => {
    if (!estadiaACerrar) return;
    try {
      await h.cerrarEstadia(estadiaACerrar.id);
      avisar('Estadía cerrada.', 'success');
    } catch (error) {
      // El hook ya relee las estadías en ambos casos; aquí solo se avisa, sin navegar.
      if (error instanceof ErrorEstadiaYaCerrada) {
        avisar('La estadía ya estaba cerrada.', 'error');
      } else if (error instanceof ErrorEstadiaNoDisponible) {
        avisar('La estadía ya estaba cerrada o no existe.', 'error');
      } else {
        avisarFallo(error, 'No se pudo cerrar la estadía.');
      }
    }
    setEstadiaACerrar(null);
  };

  return {
    estadiaAbierta,
    setEstadiaAbierta,
    estadiaACerrar,
    setEstadiaACerrar,
    abrirEstadia,
    confirmarCierreEstadia,
  };
}
