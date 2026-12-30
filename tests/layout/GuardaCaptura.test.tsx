/*
 * GuardaCaptura: abre un modal para confirmar al salir de una pantalla con datos sin enviar y no
 * molesta cuando no hay captura, cuando no hay sesión (el corte ya avisa en el login) o
 * cuando solo cambian los parámetros de la misma pantalla.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Link,
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { GuardaCaptura } from '@/app/shell/GuardaCaptura';
import { tokenStore } from '@/lib/api/tokenStore';
import { parseSesion } from '@/lib/contracts';
import { hayCapturaPendiente, useCapturaPendiente } from '@/lib/capturaPendiente';
import { createSessionWire } from '@/mocks/data';

function Formulario({ conDatos }: { readonly conDatos: boolean }) {
  useCapturaPendiente(conDatos);
  return <Link to="/viajes">Ir a otra</Link>;
}

async function montar(conDatos: boolean) {
  const raiz = createRootRoute({
    component: () => (
      <>
        <GuardaCaptura />
        <Outlet />
      </>
    ),
  });
  const rutas = [
    createRoute({
      getParentRoute: () => raiz,
      path: '/',
      component: () => <Formulario conDatos={conDatos} />,
    }),
    createRoute({ getParentRoute: () => raiz, path: '/viajes', component: () => <p>Otra</p> }),
  ];
  const router = createRouter({
    routeTree: raiz.addChildren(rutas),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  render(<RouterProvider router={router} />);
  await screen.findByText('Ir a otra');
  return router;
}

describe('GuardaCaptura', () => {
  beforeEach(() => {
    tokenStore.guardar(parseSesion(createSessionWire('operador')));
  });
  afterEach(() => tokenStore.limpiar());

  it('con datos sin enviar abre el modal y «Seguir aquí» se queda', async () => {
    const router = await montar(true);
    // La navegación bloqueada no resuelve su promesa: no se espera.
    void router.navigate({ to: '/viajes' });
    await screen.findByText('¿Salir sin enviar?');
    await userEvent.click(screen.getByRole('button', { name: 'Seguir aquí' }));
    await waitFor(() => expect(screen.queryByText('¿Salir sin enviar?')).toBeNull());
    expect(router.state.location.pathname).toBe('/');
  });

  it('con datos sin enviar, «Salir y descartar» continúa a la pantalla', async () => {
    const router = await montar(true);
    void router.navigate({ to: '/viajes' });
    await userEvent.click(await screen.findByRole('button', { name: 'Salir y descartar' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/viajes'));
    expect(hayCapturaPendiente()).toBe(false);
  });

  it('sin cambios no abre el modal', async () => {
    const router = await montar(false);
    await act(() => router.navigate({ to: '/viajes' }));
    expect(screen.queryByText('¿Salir sin enviar?')).toBeNull();
    expect(router.state.location.pathname).toBe('/viajes');
  });

  it('sin sesión (corte) no bloquea la salida al login', async () => {
    tokenStore.limpiar();
    const router = await montar(true);
    await act(() => router.navigate({ to: '/viajes' }));
    expect(screen.queryByText('¿Salir sin enviar?')).toBeNull();
    expect(router.state.location.pathname).toBe('/viajes');
  });
});
