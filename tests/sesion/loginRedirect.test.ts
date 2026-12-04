/**
 * La ruta de login descarta un `redirect` que no sea una ruta interna: el login entonces
 * navega a la raíz.
 */
import { describe, expect, it } from 'vitest';
import { Route } from '@/routes/(auth)/login';

const validar = (search: Record<string, unknown>) => {
  const validateSearch = Route.options.validateSearch as (
    s: Record<string, unknown>,
  ) => Record<string, unknown>;
  return validateSearch(search);
};

describe('login · validateSearch del redirect', () => {
  it('conserva una ruta interna', () => {
    expect(validar({ redirect: '/viajes/VJ-1/ficha' })).toEqual({ redirect: '/viajes/VJ-1/ficha' });
  });

  it.each(['//sitio-externo.com', '/\\sitio-externo.com', 'https://sitio-externo.com', 'viajes'])(
    'ignora %s',
    (redirect) => {
      expect(validar({ redirect })).toEqual({});
    },
  );

  it('ignora un redirect que no es texto', () => {
    expect(validar({ redirect: 42 })).toEqual({});
  });

  it('no afecta al motivo del corte', () => {
    expect(validar({ redirect: '//x', motivo: 'sesion_finalizada' })).toEqual({
      motivo: 'sesion_finalizada',
    });
  });
});
