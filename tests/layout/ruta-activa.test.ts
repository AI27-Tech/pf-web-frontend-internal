import { describe, expect, it } from 'vitest';
import { rutaActiva } from '@/components/layout/navigationConfig';

describe('rutaActiva', () => {
  it('activa la ruta exacta y sus subrutas', () => {
    expect(rutaActiva('/viajes', '/viajes')).toBe(true);
    expect(rutaActiva('/viajes/12', '/viajes')).toBe(true);
    expect(rutaActiva('/monitoreo/dashboard', '/monitoreo/dashboard')).toBe(true);
  });

  it('no activa otras entradas ni rutas que solo comparten prefijo', () => {
    expect(rutaActiva('/monitoreo/dashboard', '/viajes')).toBe(false);
    expect(rutaActiva('/viajes-archivo', '/viajes')).toBe(false);
    expect(rutaActiva('/viajes', '/viajes/12')).toBe(false);
  });
});
