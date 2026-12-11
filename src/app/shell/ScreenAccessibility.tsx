import { useEffect, useRef } from 'react';
import { useRouter, useRouterState } from '@tanstack/react-router';

import {
  buildScreenTitle,
  resolveScreenIdentity,
  resolveScreenTitle,
} from '@/lib/navigation/screenMetadata';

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
 * el foco al encabezado cuando el router termina de renderizar la nueva ruta.
 * No renderiza contenido.
 */
export function ScreenAccessibility() {
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const search = useRouterState({ select: (state) => state.location.search });
  const identity = resolveScreenIdentity(pathname, search);
  const previousIdentity = useRef(identity);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    document.title = buildScreenTitle(resolveScreenTitle(pathname, search));
  }, [pathname, search]);

  useEffect(() => {
    const cancelPendingFrame = () => {
      if (frame.current === null) return;
      cancelAnimationFrame(frame.current);
      frame.current = null;
    };

    const unsubscribe = router.subscribe('onRendered', () => {
      const location = router.state.location;
      const nextIdentity = resolveScreenIdentity(location.pathname, location.search);
      if (nextIdentity === previousIdentity.current) return;
      previousIdentity.current = nextIdentity;

      cancelPendingFrame();
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        focusMainHeading();
      });
    });

    return () => {
      unsubscribe();
      cancelPendingFrame();
    };
  }, [router]);

  return null;
}
