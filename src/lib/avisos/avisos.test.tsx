/**
 * Pruebas del mecanismo de avisos: lista, ids, cierre y limpieza de temporizadores.
 */
import { act, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContenedorAvisos } from './ContenedorAvisos';
import type { VarianteAviso } from './useAvisos';
import { DURACION_AVISO_ERROR_MS, DURACION_AVISO_MS, useAvisos } from './useAvisos';

function Pantalla({
  onListo,
  variante = 'success',
}: {
  readonly onListo?: (avisar: () => void) => void;
  readonly variante?: VarianteAviso;
}) {
  const { avisos, avisar, cerrar } = useAvisos();
  onListo?.(() => avisar(variante === 'success' ? 'Guardado.' : 'Falló.', variante));
  return <ContenedorAvisos avisos={avisos} onCerrar={cerrar} />;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useAvisos', () => {
  it('agrega avisos con variante por defecto «error» y duración de 8 s', () => {
    const { result } = renderHook(() => useAvisos());

    act(() => result.current.avisar('Falló.'));

    expect(result.current.avisos).toHaveLength(1);
    expect(result.current.avisos[0]).toMatchObject({
      mensaje: 'Falló.',
      variante: 'error',
      duracionMs: DURACION_AVISO_ERROR_MS,
    });
    expect(DURACION_AVISO_ERROR_MS).toBe(8000);
  });

  it('un aviso de éxito dura 4 s por defecto', () => {
    const { result } = renderHook(() => useAvisos());

    act(() => result.current.avisar('Listo.', 'success'));

    expect(result.current.avisos[0]).toMatchObject({
      variante: 'success',
      duracionMs: DURACION_AVISO_MS,
    });
    expect(DURACION_AVISO_MS).toBe(4000);
  });

  it('la duración por aviso manda sobre la de la variante', () => {
    const { result } = renderHook(() => useAvisos());

    act(() => {
      result.current.avisar('Listo.', 'success', { duracionMs: 9000 });
      result.current.avisar('Falló.', 'error', { duracionMs: 2000 });
    });

    expect(result.current.avisos[0]).toMatchObject({ variante: 'success', duracionMs: 9000 });
    expect(result.current.avisos[1]).toMatchObject({ variante: 'error', duracionMs: 2000 });
  });

  it('da un id distinto a cada aviso y conserva el orden de llegada', () => {
    const { result } = renderHook(() => useAvisos());

    act(() => {
      result.current.avisar('Uno.');
      result.current.avisar('Dos.');
    });

    const ids = result.current.avisos.map((a) => a.id);
    expect(new Set(ids).size).toBe(2);
    expect(result.current.avisos.map((a) => a.mensaje)).toEqual(['Uno.', 'Dos.']);
  });

  it('cerrar quita solo el aviso indicado y un id inexistente no hace nada', () => {
    const { result } = renderHook(() => useAvisos());
    act(() => {
      result.current.avisar('Uno.');
      result.current.avisar('Dos.');
    });
    const idUno = result.current.avisos[0]!.id;

    act(() => result.current.cerrar(idUno));
    act(() => result.current.cerrar('no-existe'));

    expect(result.current.avisos.map((a) => a.mensaje)).toEqual(['Dos.']);
  });

  it('mantiene estables `avisar` y `cerrar` entre renders', () => {
    const { result, rerender } = renderHook(() => useAvisos());
    const { avisar, cerrar } = result.current;

    rerender();

    expect(result.current.avisar).toBe(avisar);
    expect(result.current.cerrar).toBe(cerrar);
  });
});

describe('ContenedorAvisos con useAvisos', () => {
  it('pinta el aviso y lo quita a los 4 s', () => {
    let disparar = () => {};
    render(<Pantalla onListo={(avisar) => (disparar = avisar)} />);

    act(() => disparar());
    expect(screen.getByText('Guardado.')).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(3999);
    });
    expect(screen.queryByText('Guardado.')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByText('Guardado.')).toBeNull();
  });

  it('un aviso de error sigue visible a los 4 s y se quita a los 8 s', () => {
    let disparar = () => {};
    render(<Pantalla variante="error" onListo={(avisar) => (disparar = avisar)} />);

    act(() => disparar());
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(screen.queryByText('Falló.')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(3999);
    });
    expect(screen.queryByText('Falló.')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByText('Falló.')).toBeNull();
  });

  it('cierra el aviso con el botón y no deja temporizadores pendientes', () => {
    let disparar = () => {};
    render(<Pantalla onListo={(avisar) => (disparar = avisar)} />);
    act(() => disparar());

    act(() => screen.getByRole('button', { name: 'Descartar' }).click());

    expect(screen.queryByText('Guardado.')).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('cada aviso tiene su propio temporizador', () => {
    let disparar = () => {};
    render(<Pantalla onListo={(avisar) => (disparar = avisar)} />);
    act(() => disparar());
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    act(() => disparar());

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    // El primero ya cumplió 4 s; el segundo lleva 2 s.
    expect(screen.getAllByText('Guardado.')).toHaveLength(1);

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.queryByText('Guardado.')).toBeNull();
  });

  it('al desmontar la pantalla cancela los temporizadores y no actualiza estado', () => {
    const errores = vi.spyOn(console, 'error').mockImplementation(() => {});
    let disparar = () => {};
    const { unmount } = render(<Pantalla onListo={(avisar) => (disparar = avisar)} />);
    act(() => disparar());
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(errores).not.toHaveBeenCalled();
    errores.mockRestore();
  });
});
