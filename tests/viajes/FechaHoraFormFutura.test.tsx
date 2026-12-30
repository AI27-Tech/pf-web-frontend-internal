/*
 * El formulario de fecha y hora del servicio rechaza una fecha pasada o igual al momento de
 * guardar, igual que el contrato (bff tracer.48, DEC-152 #14).
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FechaHoraForm } from '@/features/viajes/detalle/fechaHoraForm';
import { escribirFechaHora } from '../helpers/fechaHora';

const ANIO = new Date().getFullYear();

describe('FechaHoraForm · fecha posterior al momento de guardar', () => {
  it('una fecha pasada muestra el error y no llama al servidor', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<FechaHoraForm onConfirm={onConfirm} onCancel={() => {}} />);

    await escribirFechaHora(
      user,
      await screen.findByLabelText(/Fecha y hora del servicio/),
      `${ANIO - 1}-10-21T10:00`,
    );
    await user.click(screen.getByRole('button', { name: 'Guardar fecha y hora' }));

    expect(
      await screen.findByText('La fecha y hora del servicio deben ser posteriores a este momento.'),
    ).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('una fecha futura se envía', async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<FechaHoraForm onConfirm={onConfirm} onCancel={() => {}} />);

    await escribirFechaHora(
      user,
      await screen.findByLabelText(/Fecha y hora del servicio/),
      `${ANIO + 1}-10-21T10:00`,
    );
    await user.click(screen.getByRole('button', { name: 'Guardar fecha y hora' }));

    await waitFor(() => expect(onConfirm).toHaveBeenCalledWith(`${ANIO + 1}-10-21T10:00`));
  });
});
