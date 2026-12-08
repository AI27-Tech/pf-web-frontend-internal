/*
 * Nivel del título de `ConversacionesLayout`: es el `h1` de la pantalla cuando la bandeja es la
 * página, y un `h2` cuando va debajo del encabezado de otra (solicitudes). Así cada pantalla
 * tiene un solo `h1` y el foco al encabezado principal tiene dónde caer.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ConversacionesLayout } from '@/features/conversaciones/ConversacionesLayout';

afterEach(cleanup);

function montar(bajoEncabezado: boolean) {
  render(
    <ConversacionesLayout
      titulo="Bandeja de conversaciones"
      total={3}
      hayMas={false}
      abierta={false}
      bajoEncabezado={bajoEncabezado}
      onVolver={() => undefined}
      lista={<p>lista</p>}
      detalle={<p>detalle</p>}
    />,
  );
}

describe('ConversacionesLayout', () => {
  it('titula la lista con un h1 cuando la bandeja es la página', () => {
    montar(false);
    expect(
      screen.getByRole('heading', { name: 'Bandeja de conversaciones', level: 1 }),
    ).toBeInTheDocument();
  });

  it('la titula con un h2 cuando otra pantalla ya pone el encabezado encima', () => {
    montar(true);
    expect(
      screen.getByRole('heading', { name: 'Bandeja de conversaciones', level: 2 }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });
});
