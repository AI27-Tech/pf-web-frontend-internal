import { useState } from 'react';

import {
  ErrorAutorizacionInsuficiente,
  ErrorCondicionYaAbierta,
  ErrorIncidenciaNoDisponible,
} from '@/lib/api/historicoViaje';
import type { Incidencia, IncidenciaEntrada } from '@/lib/contracts/historicoViaje';

import type { Avisar, AvisarFallo, HistoricoVm } from '../tiposSeccion';

/** Modales y envíos de marcar y resolver una incidencia. */
export function useIncidencias(h: HistoricoVm, avisar: Avisar, avisarFallo: AvisarFallo) {
  const [incidenciaAResolver, setIncidenciaAResolver] = useState<Incidencia | null>(null);
  const [incidenciaAbierta, setIncidenciaAbierta] = useState(false);

  const abrirIncidencia = async (entrada: IncidenciaEntrada) => {
    try {
      await h.abrirIncidencia(entrada);
      setIncidenciaAbierta(false);
      avisar('Incidencia marcada.', 'success');
    } catch (error) {
      if (error instanceof ErrorCondicionYaAbierta) {
        // Reenviar no cambia el resultado: el modal se cierra y la lista se relee (hook).
        setIncidenciaAbierta(false);
        avisar('Ya existe una incidencia abierta para este viaje.', 'error');
      } else {
        avisarFallo(error, 'No se pudo marcar la incidencia.');
      }
    }
  };

  const confirmarResolucion = async (resolucion: string) => {
    if (!incidenciaAResolver) return;
    try {
      await h.resolverIncidencia(incidenciaAResolver.id, { resolucion });
      setIncidenciaAResolver(null);
      avisar('Incidencia resuelta.', 'success');
    } catch (error) {
      if (error instanceof ErrorAutorizacionInsuficiente) {
        avisar('No tienes autorización para resolver incidencias.', 'error');
      } else if (error instanceof ErrorIncidenciaNoDisponible) {
        // El hook ya relee las incidencias; no se sale de la vista.
        avisar('La incidencia ya fue resuelta o no existe.', 'error');
      } else {
        avisar('No se pudo resolver la incidencia.', 'error');
      }
      setIncidenciaAResolver(null);
    }
  };

  return {
    incidenciaAbierta,
    setIncidenciaAbierta,
    incidenciaAResolver,
    setIncidenciaAResolver,
    abrirIncidencia,
    confirmarResolucion,
  };
}
