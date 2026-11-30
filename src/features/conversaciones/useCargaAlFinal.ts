import { useEffect, useRef } from 'react';

interface Opciones {
  /** Hay más por cargar y no hay una carga ni un error en curso. */
  activo: boolean;
  onCargar: () => void;
  /** Cantidad de elementos pintados: al cambiar se vuelve a observar (ver nota abajo). */
  elementos: number;
}

/**
 * Pide la siguiente página cuando el final de una lista con scroll propio entra en vista.
 *
 * Devuelve dos refs: `raiz` va en el contenedor con scroll y `fin` en un marcador al final de
 * la lista. `IntersectionObserver` solo avisa cuando cambia la visibilidad, así que si tras
 * cargar una página el marcador sigue a la vista (lista corta, pantalla alta) no volvería a
 * avisar: por eso el observador se recrea cuando cambia `elementos`, y su primera lectura
 * decide si falta otra página. Sin `IntersectionObserver` (jsdom) no hace nada; el enlace
 * "Cargar más" sigue funcionando.
 */
export function useCargaAlFinal({ activo, onCargar, elementos }: Opciones) {
  const raiz = useRef<HTMLDivElement>(null);
  const fin = useRef<HTMLDivElement>(null);
  const alCargar = useRef(onCargar);
  useEffect(() => {
    alCargar.current = onCargar;
  }, [onCargar]);

  useEffect(() => {
    const marcador = fin.current;
    if (!activo || !marcador || typeof IntersectionObserver === 'undefined') return;
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) alCargar.current();
      },
      // Se adelanta un poco para que la siguiente página llegue antes de tocar el final.
      { root: raiz.current, rootMargin: '0px 0px 160px 0px' },
    );
    observador.observe(marcador);
    return () => observador.disconnect();
  }, [activo, elementos]);

  return { raiz, fin };
}
