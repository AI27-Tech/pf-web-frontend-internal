import { useEffect, useState } from 'react';

/** Tiempo actual que se actualiza cada `intervaloMs`; alimenta la duración de lo abierto. */
export function useAhora(intervaloMs: number): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), intervaloMs);
    return () => clearInterval(id);
  }, [intervaloMs]);
  return ahora;
}
