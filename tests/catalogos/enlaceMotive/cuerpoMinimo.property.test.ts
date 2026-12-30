/*
 * Propiedad 2 (E2-T12, R4.3): para todo `vehicle_id` elegido, el cuerpo enviado tiene exactamente
 * la propiedad `vehicle_id`, no vacía y sin espacios, tanto al crear como al cambiar.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { cambiarEnlace, crearEnlace } from '@/lib/api/enlacesMotive';
import { Rol } from '@/lib/contracts';
import { mockAccessToken } from '@/mocks/data';
import { ruta } from './soporte';

const cuerpos: unknown[] = [];
const servidor = setupServer(
  http.post(ruta('/vehiculos/:id/enlace-motive'), async ({ request }) => {
    cuerpos.push(await request.json());
    return HttpResponse.json({}, { status: 201 });
  }),
  http.put(ruta('/vehiculos/:id/enlace-motive'), async ({ request }) => {
    cuerpos.push(await request.json());
    return HttpResponse.json({});
  }),
);
beforeAll(() => servidor.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cuerpos.length = 0;
});
afterAll(() => servidor.close());

const token = mockAccessToken(Rol.JefeOperativo);
const vehicleId = fc.stringMatching(/^\S{1,40}$/);

describe('Propiedad 2 — cuerpo mínimo', () => {
  it.each([
    ['crear', crearEnlace],
    ['cambiar', cambiarEnlace],
  ] as const)('%s envía solo vehicle_id, sin espacios', async (_nombre, operacion) => {
    await fc.assert(
      fc.asyncProperty(vehicleId, async (id) => {
        cuerpos.length = 0;
        await operacion('VEH-1', { vehicle_id: id, otro: 'x' } as never, token);
        expect(cuerpos).toHaveLength(1);
        const cuerpo = cuerpos[0] as Record<string, unknown>;
        expect(Object.keys(cuerpo)).toEqual(['vehicle_id']);
        expect(cuerpo.vehicle_id).toBe(id);
        expect(String(cuerpo.vehicle_id)).not.toMatch(/\s/);
        expect(String(cuerpo.vehicle_id).length).toBeGreaterThan(0);
      }),
      { numRuns: 40 },
    );
  });
});
