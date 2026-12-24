import { ApiError, esNoEncontrado } from '@/lib/api/errors';
import { BloqueError } from '@/components/feedback/BloqueError';
import { NoEncontrado } from './NoEncontrado';

interface EstadoErrorProps {
  /** Error de la petición; define si el fallo es de red, 404 o del servidor. */
  readonly error: unknown;
  /** Texto del fallo propio de la pantalla (p. ej. «No se pudo cargar el listado de viajes.»). */
  readonly mensaje: string;
  readonly onReintentar: () => void;
}

/** Reintentar solo ayuda si el fallo es de conexión o del servidor; un 4xx se repetiría igual. */
function sePuedeReintentar(error: unknown): boolean {
  return !(error instanceof ApiError) || error.kind === 'red' || error.kind === 'degradado';
}

/**
 * Estado de error (`role="alert"` por el `Alert`). Distingue tres casos: 404 (`NoEncontrado`,
 * sin reintento), red (con pista de conexión y reintento) y falla del servidor (reintento).
 * Un 401 y un 403 no pasan por aquí: la pantalla delega la sesión o muestra `SinPermiso`.
 */
export function EstadoError({ error, mensaje, onReintentar }: EstadoErrorProps) {
  if (esNoEncontrado(error)) return <NoEncontrado />;
  const esRed = error instanceof ApiError && error.kind === 'red';
  return (
    <BloqueError
      mensaje={esRed ? `${mensaje} Revisa tu conexión.` : mensaje}
      onReintentar={sePuedeReintentar(error) ? onReintentar : undefined}
    />
  );
}
