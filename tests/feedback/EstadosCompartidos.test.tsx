import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EstadoCarga, EstadoError, EstadoVacio, NoEncontrado } from '@/components/estados';
import { ApiError } from '@/lib/api/errors';

const reintentar = vi.fn();

function renderError(error: unknown) {
  return render(
    <EstadoError error={error} mensaje="No se pudo cargar." onReintentar={reintentar} />,
  );
}

describe('EstadoCarga', () => {
  it('se anuncia con role="status" y el nombre de lo que carga', () => {
    render(<EstadoCarga etiqueta="Cargando viajes" />);
    expect(screen.getByRole('status', { name: 'Cargando viajes' })).toBeInTheDocument();
  });
});

describe('EstadoVacio', () => {
  it('muestra título, descripción y la acción del caso', () => {
    render(
      <EstadoVacio
        titulo="Sin viajes"
        descripcion="No hay viajes."
        accion={<button>Crear</button>}
      />,
    );
    expect(screen.getByText('Sin viajes')).toBeInTheDocument();
    expect(screen.getByText('No hay viajes.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear' })).toBeInTheDocument();
  });
});

describe('NoEncontrado', () => {
  it('es un role="status" sin botón de reintento', () => {
    render(<NoEncontrado titulo="Viaje no encontrado" />);
    expect(screen.getByRole('status')).toHaveTextContent('Viaje no encontrado');
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
  });
});

describe('EstadoError', () => {
  it('falla del servidor: role="alert" con Reintentar que se invoca una vez', async () => {
    reintentar.mockReset();
    renderError(new ApiError('degradado', 'x', 500));
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar.');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(reintentar).toHaveBeenCalledTimes(1);
  });

  it('red: agrega la pista de conexión y ofrece Reintentar', () => {
    renderError(new ApiError('red', 'x'));
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar. Revisa tu conexión.');
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  it('404: muestra «no encontrado» y no ofrece Reintentar', () => {
    renderError(new ApiError('noEncontrado', 'x', 404));
    expect(screen.getByRole('status')).toHaveTextContent('No encontrado');
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
  });

  it.each(['invalido', 'conflicto'] as const)('%s: avisa sin Reintentar', (kind) => {
    renderError(new ApiError(kind, 'x', 400));
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo cargar.');
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
  });
});
