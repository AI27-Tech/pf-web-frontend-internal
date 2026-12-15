import { useEffect, useRef } from 'react';
import { useRouter, useRouterState } from '@tanstack/react-router';

import {
  buildScreenTitle,
  resolveScreenIdentity,
  resolveScreenTitle,
} from '@/lib/navigation/screenMetadata';

// El router procesa popstate dentro de su propio listener. Esta señal se registra
// al cargar el módulo, antes de que arranque el router, para no perder el atrás/adelante.
let historyNavigationPending = false;

if (typeof window !== 'undefined') {
  window.addEventListener(
    'popstate',
    () => {
      historyNavigationPending = true;
    },
    true,
  );
}

/** Enfoca el encabezado principal después de un cambio de pantalla. */
function focusMainHeading() {
  const main =
    document.getElementById('contenido-principal') ?? document.querySelector<HTMLElement>('main');
  const target = main?.querySelector<HTMLElement>('h1') ?? main;
  if (!target) return;

  target.tabIndex = -1;
  target.focus();
}

/**
 * Mantiene el título de la pestaña sincronizado con la pantalla actual y lleva
 * el foco al encabezado cuando la persona navega y el router termina de pintar.
 * No renderiza contenido.
 */
export function ScreenAccessibility() {
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const search = useRouterState({ select: (state) => state.location.search });
  const identity = resolveScreenIdentity(pathname, search);
  const title = buildScreenTitle(resolveScreenTitle(pathname, search));
  const previousIdentity = useRef(identity);
  const allowFocus = useRef(false);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    const allowNextRender = () => {
      allowFocus.current = true;
    };
    const cancelPendingFrame = () => {
      if (frame.current === null) return;
      cancelAnimationFrame(frame.current);
      frame.current = null;
    };

    // La navegación puede venir de ratón, teclado, tecnología de asistencia o atrás/adelante.
    window.addEventListener('pointerdown', allowNextRender, true);
    window.addEventListener('keydown', allowNextRender, true);
    window.addEventListener('click', allowNextRender, true);

    const unsubscribe = router.subscribe('onRendered', () => {
      const location = router.state.location;
      const nextIdentity = resolveScreenIdentity(location.pathname, location.search);
      const changed = nextIdentity !== previousIdentity.current;
      const userInitiated = allowFocus.current || historyNavigationPending;

      previousIdentity.current = nextIdentity;
      allowFocus.current = false;
      historyNavigationPending = false;
      if (!changed || !userInitiated) return;

      cancelPendingFrame();
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        focusMainHeading();
      });
    });

    return () => {
      unsubscribe();
      cancelPendingFrame();
      window.removeEventListener('pointerdown', allowNextRender, true);
      window.removeEventListener('keydown', allowNextRender, true);
      window.removeEventListener('click', allowNextRender, true);
    };
  }, [router]);

  return null;
}
