/*
 * ModalDescartable: cerrar un modal con datos escritos pide confirmar antes de perderlos;
 * sin datos cierra directo.
 */
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ModalDescartable } from '@/components/formularios/ModalDescartable';
import { CausaForm } from '@/features/viajes/detalle/causaForm';
import { EtaForm } from '@/features/viajes/detalle/etaForm';
import { hayCapturaPendiente } from '@/lib/capturaPendiente';

function Pantalla() {
  const [abierto, setAbierto] = useState(true);
  return (
    <ModalDescartable open={abierto} onClose={() => setAbierto(false)} title="Confirmar transición">
      <CausaForm
        destino="cancelado"
        onConfirm={() => Promise.resolve()}
        onCancel={() => setAbierto(false)}
      />
    </ModalDescartable>
  );
}

const cancelar = () => screen.getByRole('button', { name: 'Cancelar' });
const area = () => screen.getByRole('textbox');

describe('ModalDescartable', () => {
  it('sin datos, Cancelar cierra sin pedir confirmación', async () => {
    render(<Pantalla />);
    await userEvent.click(cancelar());
    expect(screen.queryByText('Confirmar transición')).toBeNull();
    expect(screen.queryByText(/se perderá/)).toBeNull();
  });

  it('con datos, Cancelar pide confirmar y «Seguir editando» conserva lo escrito', async () => {
    render(<Pantalla />);
    await userEvent.type(area(), 'Cliente canceló');
    expect(hayCapturaPendiente()).toBe(true);
    await userEvent.click(cancelar());
    expect(screen.getByText(/se perderá/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Seguir editando' }));
    expect(screen.queryByText(/se perderá/)).toBeNull();
    expect(area()).toHaveProperty('value', 'Cliente canceló');
  });

  it('ETA con solo la fecha escrita (el control no emite) también pide confirmar', async () => {
    function PantallaEta() {
      const [abierto, setAbierto] = useState(true);
      return (
        <ModalDescartable open={abierto} onClose={() => setAbierto(false)} title="Fijar ETA manual">
          <EtaForm onConfirm={() => Promise.resolve()} onCancel={() => setAbierto(false)} />
        </ModalDescartable>
      );
    }
    render(<PantallaEta />);
    await userEvent.type(screen.getByLabelText(/ETA estimado/), '25/12/2030');
    await userEvent.tab();
    await waitFor(() => expect(hayCapturaPendiente()).toBe(true));
    await userEvent.click(cancelar());
    expect(screen.getByText(/se perderá/)).toBeTruthy();
  });

  it('con datos, Esc también pide confirmar y «Descartar y cerrar» cierra', async () => {
    render(<Pantalla />);
    await userEvent.type(area(), 'Cliente canceló');
    await userEvent.keyboard('{Escape}');
    expect(screen.getByText(/se perderá/)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Descartar y cerrar' }));
    expect(screen.queryByText('Confirmar transición')).toBeNull();
    expect(hayCapturaPendiente()).toBe(false);
  });
});
