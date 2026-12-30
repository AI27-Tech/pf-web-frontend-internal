/*
 * Los formularios de los modales del viaje envían una sola vez por acción: el botón de envío no
 * llama además a `onConfirm` por su cuenta y un segundo envío mientras el primero sigue en curso
 * se ignora. El error de la causa queda enlazado al campo.
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CausaForm } from '@/features/viajes/detalle/causaForm';
import { EtaForm } from '@/features/viajes/detalle/etaForm';
import { FechaHoraForm } from '@/features/viajes/detalle/fechaHoraForm';

const sinResolver = () => vi.fn(() => new Promise<void>(() => {}));

const enviarDosVeces = async (boton: HTMLElement) => {
  await userEvent.click(boton);
  const formulario = boton.closest('form');
  if (!formulario) throw new Error('El botón no está dentro de un formulario.');
  fireEvent.submit(formulario);
};

describe('Envío único de los formularios del viaje', () => {
  it('ETA: un clic y un segundo envío en curso llaman a onConfirm una vez', async () => {
    const onConfirm = sinResolver();
    render(<EtaForm etaActual="2099-01-01T18:00:00Z" onConfirm={onConfirm} onCancel={() => {}} />);

    await enviarDosVeces(screen.getByRole('button', { name: 'Guardar ETA' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('Causa: un clic y un segundo envío en curso llaman a onConfirm una vez', async () => {
    const onConfirm = sinResolver();
    render(<CausaForm destino="cancelado" onConfirm={onConfirm} onCancel={() => {}} />);

    await userEvent.type(screen.getByRole('textbox'), 'Cliente canceló');
    await enviarDosVeces(screen.getByRole('button', { name: 'Registrar transición' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('Fecha y hora: un clic y un segundo envío en curso llaman a onConfirm una vez', async () => {
    const onConfirm = sinResolver();
    render(
      <FechaHoraForm
        fechaHoraActual="2099-01-01T18:00:00Z"
        onConfirm={onConfirm}
        onCancel={() => {}}
      />,
    );

    await enviarDosVeces(screen.getByRole('button', { name: 'Guardar fecha y hora' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe('CausaForm · error del envío', () => {
  it('el error queda enlazado al campo por aria-describedby', async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error('El viaje cambió de estado.'));
    render(<CausaForm destino="cancelado" onConfirm={onConfirm} onCancel={() => {}} />);

    const campo = screen.getByRole('textbox');
    await userEvent.type(campo, 'Cliente canceló');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar transición' }));

    const error = await screen.findByText('El viaje cambió de estado.');
    const errorId = error.closest('[id]')?.id;
    expect(errorId).toBeTruthy();
    expect(campo.getAttribute('aria-describedby')?.split(' ')).toContain(errorId);
  });
});
