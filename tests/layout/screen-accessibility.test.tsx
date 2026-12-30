import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ScreenAccessibility } from '@/app/shell/ScreenAccessibility';
import { BandejaEmergencias } from '@/features/emergencias/BandejaEmergencias';

const router = vi.hoisted(() => {
  const listeners = new Set<() => void>();
  return {
    pathname: '/viajes',
    search: {} as Record<string, unknown>,
    get state() {
      return { location: { pathname: this.pathname, search: this.search } };
    },
    subscribe(type: string, listener: () => void) {
      if (type !== 'onRendered') return () => {};
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    emitRendered() {
      for (const listener of [...listeners]) listener();
    },
    resetListeners() {
      listeners.clear();
    },
  };
});

vi.mock('@/context/SessionContext', () => ({ useSession: () => ({ usuario: null }) }));
vi.mock('@/features/emergencias/useBandejaEmergencias', () => ({
  useBandejaEmergencias: () => ({
    items: [
      { id: 'em-1', estado: 'abierta' },
      { id: 'em-2', estado: 'abierta' },
    ],
    cursor: null,
    cargando: false,
    cargandoMas: false,
    error: null,
    desactualizada: false,
    actualizadoEn: null,
    cargarMas: vi.fn(),
    reintentar: vi.fn(),
  }),
}));
vi.mock('@/features/emergencias/ListaCasos', () => ({ ListaCasos: () => null }));
vi.mock('@/features/emergencias/EstadisticasBandeja', () => ({
  EstadisticasBandeja: () => null,
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children?: unknown }) => <a>{children as never}</a>,
  useRouter: () => router,
  useRouterState: ({
    select,
  }: {
    select: (state: { location: { pathname: string; search: Record<string, unknown> } }) => unknown;
  }) => select({ location: { pathname: router.pathname, search: router.search } }),
}));

let nextFrameId = 0;
let frames = new Map<number, FrameRequestCallback>();

function flushAnimationFrame() {
  const pending = [...frames.values()];
  frames.clear();
  for (const callback of pending) callback(0);
}

function completeNavigation({ userInitiated = true }: { userInitiated?: boolean } = {}) {
  act(() => {
    if (userInitiated) window.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    router.emitRendered();
    flushAnimationFrame();
  });
}

function View({
  title,
  withHeading = true,
}: {
  readonly title: string;
  readonly withHeading?: boolean;
}) {
  return (
    <>
      <ScreenAccessibility />
      <main>
        {withHeading && <h1>{title}</h1>}
        <button type="button">Acción</button>
      </main>
    </>
  );
}

beforeEach(() => {
  router.pathname = '/viajes';
  router.search = {};
  router.resetListeners();
  nextFrameId = 0;
  frames = new Map();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    nextFrameId += 1;
    frames.set(nextFrameId, callback);
    return nextFrameId;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frames.delete(id);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.title = '';
});

describe('ScreenAccessibility', () => {
  it('fija el título en la carga inicial sin mover el foco', () => {
    render(<View title="Viajes" />);

    expect(document.title).toBe('Viajes · AI27 · Panel interno');
    expect(document.activeElement).toBe(document.body);
  });

  it('no mueve el foco en la redirección automática de la carga inicial', () => {
    router.pathname = '/';
    const view = render(<View title="Cargando" />);
    router.pathname = '/monitoreo/dashboard';
    view.rerender(<View title="Dashboard de Monitoreo" />);

    completeNavigation({ userInitiated: false });

    expect(screen.getByRole('heading', { name: 'Dashboard de Monitoreo' })).not.toHaveFocus();

    router.pathname = '/catalogos';
    view.rerender(<View title="Catálogos" />);
    completeNavigation();

    expect(screen.getByRole('heading', { name: 'Catálogos' })).toHaveFocus();
  });

  it('conserva el contador del título cuando cambia un query param sin cambiar el título', () => {
    router.pathname = '/emergencias';
    const view = render(<View title="Emergencias" />);
    document.title = '(2) Emergencias · AI27 · Panel interno';
    router.search = { filtro: 'abiertas' };

    view.rerender(<View title="Emergencias" />);
    completeNavigation();

    expect(document.title).toBe('(2) Emergencias · AI27 · Panel interno');
  });

  it('mueve el foco al h1 cuando cambia la pantalla', () => {
    const view = render(<View title="Viajes" />);
    router.pathname = '/catalogos';

    view.rerender(<View title="Catálogos" />);
    act(() => flushAnimationFrame());

    const heading = screen.getByRole('heading', { name: 'Catálogos' });
    expect(heading).not.toHaveFocus();

    completeNavigation();

    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(heading).toHaveFocus();
  });

  it('mueve el foco cuando la navegación viene de atrás o adelante', () => {
    const view = render(<View title="Viajes" />);
    router.pathname = '/catalogos';

    view.rerender(<View title="Catálogos" />);
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
      router.emitRendered();
      flushAnimationFrame();
    });

    expect(screen.getByRole('heading', { name: 'Catálogos' })).toHaveFocus();
  });

  it('solo enfoca el destino final si llegan navegaciones antes del cuadro', () => {
    const view = render(<View title="Viajes" />);
    router.pathname = '/catalogos';
    view.rerender(<View title="Catálogos" />);
    act(() => {
      window.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      router.emitRendered();
    });
    expect(frames.size).toBe(1);

    router.pathname = '/emergencias';
    view.rerender(<View title="Emergencias" />);
    completeNavigation();

    expect(frames.size).toBe(0);
    expect(screen.getByRole('heading', { name: 'Emergencias' })).toHaveFocus();
  });

  it('no conserva el título anterior al navegar a una ruta desconocida', () => {
    const view = render(<View title="Viajes" />);
    router.pathname = '/ruta-inexistente';

    view.rerender(<View title="Ruta desconocida" />);
    completeNavigation();

    expect(document.title).toBe('AI27 · Panel interno');
  });

  it('conserva el foco cuando solo cambia un query param de selección', () => {
    router.pathname = '/conversaciones';
    const view = render(<View title="Conversaciones" />);
    const action = screen.getByRole('button', { name: 'Acción' });
    action.focus();
    router.search = { conversacion: 'CNV-1' };

    view.rerender(<View title="Conversaciones" />);
    completeNavigation();

    expect(action).toHaveFocus();
  });

  it('enfoca el main como respaldo cuando la pantalla no tiene h1', () => {
    const view = render(<View title="Sin permiso" withHeading={false} />);
    router.pathname = '/reportes';

    view.rerender(<View title="Sin permiso" withHeading={false} />);
    completeNavigation();

    const main = screen.getByRole('main');
    expect(main).toHaveAttribute('tabindex', '-1');
    expect(main).toHaveFocus();
  });

  it('actualiza título y foco al abrir el detalle de una solicitud', () => {
    router.pathname = '/solicitudes';
    const view = render(<View title="Solicitudes" />);
    router.search = { id: 'SOL-9' };

    view.rerender(<View title="Solicitud SOL-9" />);
    completeNavigation();

    expect(document.title).toBe('Solicitud SOL-9 · AI27 · Panel interno');
    expect(screen.getByRole('heading', { name: 'Solicitud SOL-9' })).toHaveFocus();
  });

  it('conserva el contador de emergencias al entrar desde otra pantalla', () => {
    const view = render(<View title="Viajes" />);
    router.pathname = '/emergencias';
    view.rerender(
      <>
        <View title="Emergencias" />
        <BandejaEmergencias />
      </>,
    );
    completeNavigation();
    expect(document.title).toBe('(2) Emergencias · AI27 · Panel interno');
  });
});
