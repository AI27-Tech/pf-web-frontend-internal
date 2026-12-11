import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  MAX_PAGINAS,
  cambiarEnlace,
  crearEnlace,
  listarEnlacesVigentes,
  listarSinEnlazar,
  obtenerEnlaceVehiculo,
  quitarEnlace,
} from '@/lib/api/enlacesMotive';
import { ApiError } from '@/lib/api/errors';
import { API_PREFIX } from '@/lib/constants';
import { Rol } from '@/lib/contracts';
import { mockAccessToken } from '@/mocks/data';
import { reiniciarEnlacesMotiveMock } from '@/mocks/enlacesMotive';
import { handlers } from '@/mocks/handlers';
import { reiniciarRosterMock } from '@/mocks/roster';

const server = setupServer(...handlers);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  reiniciarRosterMock();
  reiniciarEnlacesMotiveMock();
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const token = mockAccessToken(Rol.JefeOperativo);
const ruta = (segmento: string) => `*${API_PREFIX}${segmento}`;

describe('wrapper de enlaces de Motive', () => {
  it('obtiene el enlace vigente con su historia', async () => {
    const enlace = await obtenerEnlaceVehiculo('VEH-2001', token);
    expect(enlace.vigente?.vehicle_id).toBe('MTV-0001');
    expect(enlace.historia.map((h) => h.causa_cierre)).toEqual(['cambio']);
  });

  it('crea con POST y un cuerpo con exactamente vehicle_id', async () => {
    let metodo = '';
    let cuerpo: unknown;
    server.use(
      http.post(ruta('/vehiculos/:id/enlace-motive'), async ({ request }) => {
        metodo = request.method;
        cuerpo = await request.json();
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    await crearEnlace('VEH-2003', { vehicle_id: 'MTV-1002', extra: 'x' } as never, token);
    expect(metodo).toBe('POST');
    expect(cuerpo).toEqual({ vehicle_id: 'MTV-1002' });
  });

  it('cambia con PUT y un cuerpo con exactamente vehicle_id', async () => {
    let metodo = '';
    let cuerpo: unknown;
    server.use(
      http.put(ruta('/vehiculos/:id/enlace-motive'), async ({ request }) => {
        metodo = request.method;
        cuerpo = await request.json();
        return HttpResponse.json({});
      }),
    );
    await cambiarEnlace('VEH-2001', { vehicle_id: 'MTV-1002' }, token);
    expect(metodo).toBe('PUT');
    expect(cuerpo).toEqual({ vehicle_id: 'MTV-1002' });
  });

  it('quita con DELETE y trata 204 sin cuerpo como éxito', async () => {
    await expect(quitarEnlace('VEH-2001', token)).resolves.toBeUndefined();
    const despues = await obtenerEnlaceVehiculo('VEH-2001', token);
    expect(despues.vigente).toBeNull();
    expect(despues.historia[0]?.causa_cierre).toBe('quitado');
  });

  it('recorre el cursor completo de la lista sin enlazar', async () => {
    const { items: lista, parcial } = await listarSinEnlazar(token);
    expect(parcial).toBe(false);
    expect(lista.map((f) => f.vehicle_id)).toEqual([
      'MTV-1001',
      'MTV-1002',
      'MTV-1003',
      'MTV-1004',
    ]);
    expect(lista.every((f) => Array.isArray(f.sugerencias))).toBe(true);
  });

  it('pide solo_vigentes=true al listar enlaces vigentes', async () => {
    let consulta = '';
    server.use(
      http.get(ruta('/enlaces-motive'), ({ request }) => {
        consulta = new URL(request.url).search;
        return HttpResponse.json({ items: [], cursor_siguiente: null });
      }),
    );
    await listarEnlacesVigentes(token);
    expect(consulta).toBe('?solo_vigentes=true');
  });

  it('conserva solo_vigentes en cada página al seguir el cursor', async () => {
    const consultas: string[] = [];
    server.use(
      http.get(ruta('/enlaces-motive'), ({ request }) => {
        const url = new URL(request.url);
        consultas.push(url.search);
        return HttpResponse.json(
          url.searchParams.get('cursor')
            ? { items: [], cursor_siguiente: null }
            : { items: [], cursor_siguiente: 'c2' },
        );
      }),
    );
    await listarEnlacesVigentes(token);
    expect(consultas).toEqual(['?solo_vigentes=true', '?solo_vigentes=true&cursor=c2']);
  });

  it('trata un cursor repetido como fin de la lista', async () => {
    let llamadas = 0;
    server.use(
      http.get(ruta('/vehiculos-motive/sin-enlazar'), () => {
        llamadas += 1;
        return HttpResponse.json({ items: [], cursor_siguiente: 'mismo' });
      }),
    );
    const { parcial } = await listarSinEnlazar(token);
    expect(llamadas).toBe(2);
    // Un cursor repetido es el fin de la lista, no un corte por el tope.
    expect(parcial).toBe(false);
  });

  it('se detiene en el tope de páginas aunque el cursor nunca termine', async () => {
    let llamadas = 0;
    server.use(
      http.get(ruta('/vehiculos-motive/sin-enlazar'), () => {
        llamadas += 1;
        return HttpResponse.json({ items: [], cursor_siguiente: `c${llamadas}` });
      }),
    );
    const { parcial } = await listarSinEnlazar(token);
    expect(parcial).toBe(true);
    expect(llamadas).toBe(MAX_PAGINAS);
  });

  it('conserva el codigo de ApiError en un 409', async () => {
    server.use(
      http.post(ruta('/vehiculos/:id/enlace-motive'), () =>
        HttpResponse.json({ codigo: 'codigo_nuevo', mensaje: 'x' }, { status: 409 }),
      ),
    );
    const falla = await crearEnlace('VEH-2003', { vehicle_id: 'MTV-1002' }, token).catch(
      (e: unknown) => e,
    );
    expect(falla).toBeInstanceOf(ApiError);
    expect((falla as ApiError).status).toBe(409);
    expect((falla as ApiError).codigo).toBe('codigo_nuevo');
  });
});
