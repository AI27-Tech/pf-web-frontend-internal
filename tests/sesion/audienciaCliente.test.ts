/*
 * Una cuenta de audiencia Cliente no entra al panel interno (DEC-054, DEC-141 #2).
 *
 * El contrato no separa el login por audiencia: `bff` emite la sesión y el panel la rechaza.
 * Se comprueba contra MSW que al iniciar o refrescar con un rol `cliente` la sesión se cierra
 * en el servidor, no se guarda y se explica con «Esta cuenta es del portal de clientes.».
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { API_PREFIX } from '@/lib/constants';
import { ApiError } from '@/lib/api/errors';
import { esCuentaDeCliente, iniciarSesion, refrescarSesion } from '@/lib/api/sesion';
import { onCut, restablecerCorte, type SessionCutReason } from '@/lib/api/sessionCut';
import { tokenStore } from '@/lib/api/tokenStore';
import type { SesionWire } from '@/lib/contracts';

function base64Url(valor: string): string {
  return btoa(valor).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Sesión de wire con un access_token cuyo rol es `cliente`. */
function sesionCliente(): SesionWire {
  const cabecera = base64Url(JSON.stringify({ alg: 'none', typ: 'JWT' }));
  const claims = base64Url(
    JSON.stringify({ sub: 'usr-cliente-1', rol: 'cliente', sesion_id: 'ses-cliente-1' }),
  );
  return {
    sesion_id: 'ses-cliente-1',
    access_token: `${cabecera}.${claims}.firma`,
    refresh_token: 'rt-cliente-1',
    expira_en: new Date(Date.now() + 3600_000).toISOString(),
  };
}

const cierres: (string | null)[] = [];
const server = setupServer(
  http.post(`${API_PREFIX}/sesion`, () => HttpResponse.json(sesionCliente(), { status: 201 })),
  http.post(`${API_PREFIX}/sesion/refresh`, () => HttpResponse.json(sesionCliente())),
  http.delete(`${API_PREFIX}/sesion`, ({ request }) => {
    cierres.push(request.headers.get('Authorization'));
    return new HttpResponse(null, { status: 204 });
  }),
);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  cierres.length = 0;
  tokenStore.limpiar();
  restablecerCorte();
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('audiencia Cliente en el panel interno', () => {
  it('al iniciar sesión rechaza la cuenta y cierra la sesión en el servidor', async () => {
    const error = await iniciarSesion({
      usuario: 'cliente@demo.ai27',
      contrasena: 'demo1234',
      segundo_factor: '123456',
    }).catch((e: unknown) => e);

    expect(esCuentaDeCliente(error)).toBe(true);
    expect((error as ApiError).message).toBe('Esta cuenta es del portal de clientes.');
    expect(cierres).toEqual([`Bearer ${sesionCliente().access_token}`]);
    expect(tokenStore.cargar()).toBeNull();
  });

  it('al refrescar con un rol Cliente corta la sesión con su motivo', async () => {
    const motivos: SessionCutReason[] = [];
    const desuscribir = onCut((motivo) => motivos.push(motivo));

    const error = await refrescarSesion('rt-interno').catch((e: unknown) => e);
    desuscribir();

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).kind).toBe('sesionFinalizada');
    expect(esCuentaDeCliente(error)).toBe(true);
    expect(motivos).toEqual(['cuenta_de_cliente']);
    expect(cierres).toHaveLength(1);
  });

  it('el TokenStore descarta una sesión persistida de audiencia Cliente', () => {
    localStorage.setItem(
      'ai27.panel.sesion',
      JSON.stringify({
        sesionId: 'ses-cliente-1',
        accessToken: 'x',
        expiraEn: Date.now() + 1000,
        usuario: { id: 'usr-cliente-1', rol: 'cliente', audiencia: 'Cliente' },
      }),
    );

    expect(tokenStore.cargar()).toBeNull();
    expect(localStorage.getItem('ai27.panel.sesion')).toBeNull();
  });
});
