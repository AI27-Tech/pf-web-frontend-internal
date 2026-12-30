import { describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { invalidarViaje } from '@/features/viajes/claves';

describe('invalidarViaje', () => {
  it('por defecto invalida el detalle y todo lo que cuelga de él', () => {
    const cliente = new QueryClient();
    const espia = vi.spyOn(cliente, 'invalidateQueries');
    invalidarViaje(cliente, 'v-1');
    expect(espia).toHaveBeenCalledWith({ queryKey: ['viaje', 'v-1'], exact: false });
  });

  it('con `soloDetalle` no toca bitácora, posiciones, escolta ni evidencias', () => {
    const cliente = new QueryClient();
    const espia = vi.spyOn(cliente, 'invalidateQueries');
    invalidarViaje(cliente, 'v-1', { soloDetalle: true });
    expect(espia).toHaveBeenCalledWith({ queryKey: ['viaje', 'v-1'], exact: true });
    expect(espia).toHaveBeenCalledWith({ queryKey: ['viajes'] });
  });
});
