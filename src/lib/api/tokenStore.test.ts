import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Sesion } from '@/lib/contracts';

import { tokenStore } from './tokenStore';

const CLAVE_ANTERIOR = 'ai27.panel.sesion';

const sesion: Sesion = {
  sesionId: 'ses-1',
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  expiraEn: Date.now() + 60_000,
  usuario: { id: 'usr-1', rol: 'jefe_operativo', audiencia: 'Interno' },
};

describe('custodia de la sesión solo en memoria', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    tokenStore.limpiar();
  });

  it('devuelve la sesión guardada durante la vida de la página', () => {
    tokenStore.guardar(sesion);

    expect(tokenStore.cargar()).toEqual(sesion);
  });

  it('no escribe nada en localStorage ni en sessionStorage', () => {
    tokenStore.guardar(sesion);

    expect(localStorage).toHaveLength(0);
    expect(sessionStorage).toHaveLength(0);
  });

  it('limpiar descarta la sesión', () => {
    tokenStore.guardar(sesion);
    tokenStore.limpiar();

    expect(tokenStore.cargar()).toBeNull();
  });

  it('no rehidrata una sesión guardada por versiones anteriores', () => {
    localStorage.setItem(
      CLAVE_ANTERIOR,
      JSON.stringify({
        sesionId: sesion.sesionId,
        accessToken: sesion.accessToken,
        expiraEn: sesion.expiraEn,
        usuario: { ...sesion.usuario, rol: 'administrador' },
      }),
    );

    expect(tokenStore.cargar()).toBeNull();
  });

  it('borra la sesión guardada por versiones anteriores al cargar el módulo', async () => {
    localStorage.setItem(CLAVE_ANTERIOR, JSON.stringify({ accessToken: 'viejo' }));

    vi.resetModules();
    const { tokenStore: recargado } = await import('./tokenStore');

    expect(localStorage.getItem(CLAVE_ANTERIOR)).toBeNull();
    expect(recargado.cargar()).toBeNull();
  });

  it('una recarga de la página pierde la sesión', async () => {
    tokenStore.guardar(sesion);

    vi.resetModules();
    const { tokenStore: recargado, obtenerRefreshTokenEnMemoria } = await import('./tokenStore');

    expect(recargado.cargar()).toBeNull();
    expect(obtenerRefreshTokenEnMemoria()).toBeUndefined();
  });
});
