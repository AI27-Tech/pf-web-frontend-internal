/*
 * Paginación por cursor del listado de usuarios: la acción `ir` salta a una página ya visitada
 * (la usa la `Pagination` de la librería al pulsar un número) y no inventa cursores.
 */
import { describe, expect, it } from 'vitest';
import {
  cursorDePagina,
  PAGINACION_INICIAL,
  reducirPaginacion,
} from '@/features/administracion/paginacionCursor';

describe('paginación por cursor · acción ir', () => {
  const enTercera = reducirPaginacion(
    reducirPaginacion(PAGINACION_INICIAL, { tipo: 'siguiente', cursorSiguiente: 'c1' }),
    { tipo: 'siguiente', cursorSiguiente: 'c2' },
  );

  it('vuelve a una página visitada con el cursor con que se pidió', () => {
    const enSegunda = reducirPaginacion(enTercera, { tipo: 'ir', pagina: 1 });
    expect(enSegunda.pagina).toBe(1);
    expect(cursorDePagina(enSegunda)).toBe('c1');
  });

  it('puede volver a avanzar a una página que ya visitó', () => {
    const atras = reducirPaginacion(enTercera, { tipo: 'ir', pagina: 0 });
    expect(reducirPaginacion(atras, { tipo: 'ir', pagina: 2 }).pagina).toBe(2);
  });

  it('ignora una página que no se ha visitado o que no existe', () => {
    expect(reducirPaginacion(enTercera, { tipo: 'ir', pagina: 3 })).toBe(enTercera);
    expect(reducirPaginacion(enTercera, { tipo: 'ir', pagina: -1 })).toBe(enTercera);
  });
});
