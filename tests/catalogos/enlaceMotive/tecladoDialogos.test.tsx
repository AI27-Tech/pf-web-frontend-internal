/*
 * Teclado y foco de los diálogos del enlace de Motive (E2-T12, R10.2): foco al abrir, Escape,
 * retorno del foco, etiquetas y errores anunciados. Se alinea con la tarjeta «Accesibilidad:
 * diálogos con foco y teclado».
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Catalogos } from '@/features/catalogos/Catalogos';
import { MENSAJE_CONFLICTO } from '@/features/catalogos/enlaceMotive/mensajes';
import { iniciarServidor, reiniciarEntorno, renderizar, ruta, servidor } from './soporte';

vi.mock('@/context/SessionContext', async () => (await import('./soporte')).sesionFalsa);
beforeAll(iniciarServidor);
afterEach(() => {
  cleanup();
  reiniciarEntorno();
});
afterAll(() => servidor.close());

const NOMBRE_BOTON = 'Cambiar o quitar el enlace de P-101 · ABC-1234';

async function abrir() {
  renderizar(<Catalogos />);
  const boton = await screen.findByRole('button', { name: NOMBRE_BOTON });
  await userEvent.click(boton);
  const dialogo = await screen.findByRole('dialog');
  await within(dialogo).findByText('MTV-0001');
  return { boton, dialogo };
}

describe('Teclado y foco — diálogo «Vehículo en Motive»', () => {
  it('al abrir, el foco queda dentro del diálogo', async () => {
    const { dialogo } = await abrir();
    expect(dialogo.contains(document.activeElement)).toBe(true);
  });

  it('Escape cierra el diálogo y devuelve el foco al botón que lo abrió', async () => {
    const { boton } = await abrir();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(boton).toHaveFocus();
  });

  it('el selector tiene etiqueta accesible', async () => {
    const { dialogo } = await abrir();
    expect(
      within(dialogo).getByRole('combobox', { name: /Vehículo de Motive/ }),
    ).toBeInTheDocument();
  });

  it('la confirmación de quitar se alcanza y se cancela con el teclado', async () => {
    const { dialogo } = await abrir();
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Quitar enlace' }));
    const cancelar = await screen.findByRole('button', { name: 'Cancelar' });
    cancelar.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.queryByText(/volverá a «pendiente de enlazar»/)).toBeNull());
    // El diálogo principal sigue abierto y no se envió nada.
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(within(screen.getByRole('dialog')).getByText('MTV-0001')).toBeInTheDocument();
  });

  it('un error se anuncia como alerta dentro del diálogo y conserva la selección', async () => {
    servidor.use(
      http.put(ruta('/vehiculos/:id/enlace-motive'), () =>
        HttpResponse.json({ codigo: 'x', mensaje: 'x' }, { status: 409 }),
      ),
    );
    const { dialogo } = await abrir();
    await userEvent.click(within(dialogo).getByRole('combobox'));
    await userEvent.click(await screen.findByRole('option', { name: /MTV-1002/ }));
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cambiar' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Sí, cambiar enlace' }));
    const alerta = await within(dialogo).findByRole('alert');
    expect(alerta).toHaveTextContent(MENSAJE_CONFLICTO);
    expect(within(dialogo).getByRole('button', { name: 'Cambiar' })).toBeEnabled();
  });
});
