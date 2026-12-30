import { useNavigate } from '@tanstack/react-router';
import { esNoEncontrado, esProhibido } from '@/lib/api/errors';
import type { Avisar, AvisarFalloDeAccion } from './tiposSeccion';

/** Avisos de un `403` y un `404` al ejecutar una acción (Requirement T2.3 y T2.4). */
export const MENSAJE_ACCION_SIN_PERMISO = 'No tienes permiso para realizar esta acción.';
export const MENSAJE_VIAJE_NO_DISPONIBLE = 'Este viaje ya no está disponible.';

/**
 * 403 y 404 comunes a toda acción (T2.3, T2.4): avisa y deja la pantalla intacta; si el viaje
 * ya no existe para el usuario, vuelve a la lista.
 */
export function useAvisarFalloAccion(avisar: Avisar): AvisarFalloDeAccion {
  const navigate = useNavigate();
  return (err) => {
    if (esProhibido(err)) {
      avisar(MENSAJE_ACCION_SIN_PERMISO, 'error');
      return true;
    }
    if (esNoEncontrado(err)) {
      avisar(MENSAJE_VIAJE_NO_DISPONIBLE, 'error');
      void navigate({ to: '/viajes' });
      return true;
    }
    return false;
  };
}
