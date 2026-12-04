import { beforeEach, describe, expect, it } from 'vitest';

import { tokenStore } from './tokenStore';

const STORAGE_KEY = 'ai27.panel.sesion';

function base64Url(valor: string): string {
  return btoa(valor).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** JWT con forma real y firma de mentira; solo importan los claims. */
function jwt(claims: Record<string, unknown>): string {
  const header = base64Url(JSON.stringify({ alg: 'none', typ: 'JWT' }));
  return `${header}.${base64Url(JSON.stringify(claims))}.firma-de-mentira`;
}

const claimsJefe = { sub: 'usr-1', rol: 'jefe_operativo', sesion_id: 'ses-1' };

/** Lo que guarda `guardarPersistida`, con la posibilidad de alterar cada campo. */
function persistir(sobrescribir: Record<string, unknown> = {}): void {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      sesionId: 'ses-1',
      accessToken: jwt(claimsJefe),
      expiraEn: Date.now() + 60_000,
      usuario: { id: 'usr-1', rol: 'jefe_operativo', audiencia: 'Interno' },
      ...sobrescribir,
    }),
  );
}

describe('rehidratación de la sesión persistida', () => {
  beforeEach(() => {
    tokenStore.limpiar();
  });

  it('toma el rol y el id del accessToken', () => {
    persistir();

    expect(tokenStore.cargar()?.usuario).toEqual({
      id: 'usr-1',
      rol: 'jefe_operativo',
      audiencia: 'Interno',
    });
  });

  it('ignora el rol editado en el usuario guardado', () => {
    persistir({ usuario: { id: 'usr-1', rol: 'administrador', audiencia: 'Interno' } });

    expect(tokenStore.cargar()?.usuario.rol).toBe('jefe_operativo');
  });

  it('descarta la sesión si el rol del token no es uno de los ocho', () => {
    persistir({ accessToken: jwt({ ...claimsJefe, rol: 'superusuario' }) });

    expect(tokenStore.cargar()).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('descarta la sesión si el token es de audiencia Cliente', () => {
    persistir({ accessToken: jwt({ ...claimsJefe, rol: 'cliente' }) });

    expect(tokenStore.cargar()).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('descarta la sesión si el accessToken no es un JWT', () => {
    persistir({ accessToken: 'access-1' });

    expect(tokenStore.cargar()).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it.each([
    ['sin sesionId', { sesionId: undefined }],
    ['sesionId que no es texto', { sesionId: 7 }],
    ['sin accessToken', { accessToken: undefined }],
    ['expiraEn que no es número', { expiraEn: '2026-12-04' }],
    ['expiraEn no finito', { expiraEn: null }],
  ])('descarta la sesión guardada %s', (_caso, cambio) => {
    persistir(cambio);

    expect(tokenStore.cargar()).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it.each([
    ['no es JSON', '{no-es-json'],
    ['no es un objeto', '"texto"'],
    ['es null', 'null'],
  ])('descarta lo guardado cuando %s', (_caso, raw) => {
    localStorage.setItem(STORAGE_KEY, raw);

    expect(tokenStore.cargar()).toBeNull();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('devuelve null si no hay nada guardado', () => {
    expect(tokenStore.cargar()).toBeNull();
  });
});
