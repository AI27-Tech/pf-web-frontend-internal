/*
 * Regresión: la selección de unidades no debe conservar ids que ya no son
 * asignables tras refrescar el roster (p. ej. después de un 409/400).
 */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { Unidad } from '@/lib/contracts/unidades';
import { AsignacionForm } from './asignacionForm';

function unidad(id: string, activa = true): Unidad {
  return {
    id,
    vehiculo_id: `veh-${id}`,
    custodios_ids: [],
    tipo: 'patrulla',
    activa,
    vehiculo: { economico: `ECO-${id}`, placas: `PL-${id}` },
  };
}

function marcar(economico: string): HTMLElement {
  const fila = screen.getByText(new RegExp(economico)).closest('tr');
  if (!fila) throw new Error(`Sin fila para ${economico}`);
  return within(fila).getByRole('checkbox');
}

function formulario(unidades: Unidad[], onConfirm = vi.fn().mockResolvedValue(undefined)) {
  const props = {
    cargando: false,
    error: null,
    enviando: false,
    onConfirm,
    onCancel: vi.fn(),
    onReintentar: vi.fn(),
  };
  return { props, ui: <AsignacionForm {...props} unidades={unidades} /> };
}

describe('AsignacionForm: selección frente a un roster refrescado', () => {
  it('no reenvía una unidad que dejó de ser asignable', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const { props, ui } = formulario([unidad('A'), unidad('B')], onConfirm);
    const { rerender } = render(ui);

    await user.click(marcar('ECO-A'));
    await user.click(marcar('ECO-B'));

    // El roster se refresca: A quedó inactiva.
    rerender(<AsignacionForm {...props} unidades={[unidad('A', false), unidad('B')]} />);
    await user.click(screen.getByRole('button', { name: 'Confirmar asignación' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith(['B']);
  });

  it('deshabilita confirmar si la única unidad seleccionada dejó de ser asignable', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const { props, ui } = formulario([unidad('A'), unidad('B')], onConfirm);
    const { rerender } = render(ui);

    await user.click(marcar('ECO-A'));
    rerender(<AsignacionForm {...props} unidades={[unidad('A', false), unidad('B')]} />);

    expect(screen.getByRole('button', { name: 'Confirmar asignación' })).toBeDisabled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
