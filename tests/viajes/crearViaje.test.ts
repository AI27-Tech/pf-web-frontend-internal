import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';

import { EstadoViaje } from '@/lib/contracts/viajes';
import {
  construirCrearViajeEntrada,
  ejecutarCreacion,
  mensajeErrorCrearViaje,
  validarDatosCrearViaje,
  type DatosCrearViaje,
} from '@/features/viajes/crear/adaptadorCrearViaje';
import { API_PREFIX } from '@/lib/constants';
import { ApiError } from '@/lib/api/errors';
import { server } from './mswServer';

const path = (segment: string) => `${API_PREFIX}${segment}`;

const datosBase: DatosCrearViaje = {
  clienteId: 'cliente-1',
  origen: 'Origen 1',
  destinos: ['Destino 1', 'Destino 2'],
  fechaHora: '2026-10-23T10:00',
  unidadesIds: [],
};

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe('adaptador de crearViaje', () => {
  it('valida campos obligatorios y conserva el orden de destinos', () => {
    expect(
      validarDatosCrearViaje({
        ...datosBase,
        clienteId: '',
        origen: '',
        destinos: [],
        fechaHora: '',
      }),
    ).toEqual({
      cliente: 'Selecciona un cliente.',
      origen: 'Ingresa un origen.',
      destinos: 'Ingresa al menos un destino válido.',
      fechaHora: 'Ingresa una fecha y hora válida.',
    });

    expect(construirCrearViajeEntrada(datosBase).destinos).toEqual([
      { nombre: 'Destino 1' },
      { nombre: 'Destino 2' },
    ]);
  });

  it('envía tipo_servicio solo cuando se eligió uno', () => {
    expect(construirCrearViajeEntrada(datosBase)).not.toHaveProperty('tipo_servicio');
    expect(construirCrearViajeEntrada({ ...datosBase, tipoServicio: 'local' })).toMatchObject({
      tipo_servicio: 'local',
    });
  });

  it('crea sin unidades y representa APROBADO solo con la respuesta del BFF', async () => {
    let llamadasCreacion = 0;
    server.use(
      http.post(path('/viajes'), async ({ request }) => {
        llamadasCreacion += 1;
        const body = await request.json();
        expect(body).toMatchObject({
          cliente_id: 'cliente-1',
          origen: 'Origen 1',
          destinos: [{ nombre: 'Destino 1' }, { nombre: 'Destino 2' }],
        });
        return HttpResponse.json(
          { id: 'VJ-1', estado: EstadoViaje.Aprobado, origen: 'Origen 1' },
          { status: 201 },
        );
      }),
    );

    await expect(ejecutarCreacion(datosBase, 'token')).resolves.toMatchObject({
      tipo: 'aprobado',
      viaje: { id: 'VJ-1', estado: EstadoViaje.Aprobado },
    });
    expect(llamadasCreacion).toBe(1);
  });

  it('encadena una sola asignación y representa ASIGNADO con el estado contractual', async () => {
    const llamadas: string[] = [];
    server.use(
      http.post(path('/viajes'), () => {
        llamadas.push('crearViaje');
        return HttpResponse.json(
          { id: 'VJ-2', estado: EstadoViaje.Aprobado, origen: 'Origen 1' },
          { status: 201 },
        );
      }),
      http.post(path('/viajes/VJ-2/asignacion'), () => {
        llamadas.push('asignarRecursos');
        return HttpResponse.json(
          {
            viaje_id: 'VJ-2',
            estado: EstadoViaje.Asignado,
            unidades: [{ unidad_id: 'UN-1', aptitud: [] }],
          },
          { status: 200 },
        );
      }),
    );

    const resultado = await ejecutarCreacion(
      { ...datosBase, unidadesIds: ['UN-1', 'UN-2'] },
      'token',
    );

    expect(resultado).toMatchObject({
      tipo: 'asignado',
      viaje: { id: 'VJ-2', estado: EstadoViaje.Aprobado },
      asignacion: { viaje_id: 'VJ-2', estado: EstadoViaje.Asignado },
    });
    expect(llamadas).toEqual(['crearViaje', 'asignarRecursos']);
  });

  it('conserva el viaje APROBADO cuando asignarRecursos rechaza la reserva', async () => {
    server.use(
      http.post(path('/viajes'), () =>
        HttpResponse.json(
          { id: 'VJ-3', estado: EstadoViaje.Aprobado, origen: 'Origen 1' },
          { status: 201 },
        ),
      ),
      http.post(path('/viajes/VJ-3/asignacion'), () =>
        HttpResponse.json({ error: { codigo: 'recurso_no_disponible' } }, { status: 409 }),
      ),
    );

    const resultado = await ejecutarCreacion({ ...datosBase, unidadesIds: ['UN-1'] }, 'token');

    expect(resultado).toMatchObject({
      tipo: 'asignacion_fallida',
      viaje: { id: 'VJ-3', estado: EstadoViaje.Aprobado },
    });
  });
});

describe('mensajeErrorCrearViaje', () => {
  const error = (status: number, kind: ConstructorParameters<typeof ApiError>[0]) =>
    new ApiError(kind, `POST /viajes → ${status}`, status, 'x');

  it('un 400 al crear habla de datos rechazados, no de conexión', () => {
    const mensaje = mensajeErrorCrearViaje(error(400, 'invalido'));
    expect(mensaje).toBe('El servicio rechazó los datos del viaje. Revisa los campos y reintenta.');
    expect(mensaje).not.toMatch(/conectar/i);
  });

  it('el 409 depende de la etapa: solo al asignar habla de la escolta', () => {
    expect(mensajeErrorCrearViaje(error(409, 'conflicto'), 'crearViaje')).not.toMatch(/escolta/i);
    expect(mensajeErrorCrearViaje(error(409, 'conflicto'), 'asignarRecursos')).toBe(
      'La escolta ya no está disponible. Revisa las unidades seleccionadas.',
    );
  });

  it('un 400 al asignar señala la unidad inexistente', () => {
    expect(mensajeErrorCrearViaje(error(400, 'invalido'), 'asignarRecursos')).toMatch(
      /ya no existe en el roster/,
    );
  });

  it('nunca devuelve el mensaje técnico del ApiError', () => {
    for (const [status, kind] of [
      [400, 'invalido'],
      [409, 'conflicto'],
      [500, 'degradado'],
      [404, 'noEncontrado'],
    ] as const) {
      expect(mensajeErrorCrearViaje(error(status, kind))).not.toMatch(/→/);
    }
  });
});
