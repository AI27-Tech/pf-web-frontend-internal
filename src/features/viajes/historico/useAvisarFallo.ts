import { useNavigate } from '@tanstack/react-router';

import { esNoEncontrado } from '@/lib/api/errors';
import { ErrorAutorizacionInsuficiente } from '@/lib/api/historicoViaje';

import type { Avisar, AvisarFallo } from './tiposSeccion';

/**
 * Un 403 en una acción se dice como falta de permiso y un 404, como viaje que ya no está
 * disponible (vuelve a la lista); la vista y la sesión siguen (T2.3, T2.4).
 */
export function useAvisarFallo(avisar: Avisar): AvisarFallo {
  const navigate = useNavigate();
  return (error, mensaje) => {
    if (esNoEncontrado(error)) {
      avisar('Este viaje ya no está disponible.', 'error');
      void navigate({ to: '/viajes' });
      return;
    }
    avisar(
      error instanceof ErrorAutorizacionInsuficiente
        ? 'No tienes permiso para esta acción en este viaje.'
        : mensaje,
      'error',
    );
  };
}
