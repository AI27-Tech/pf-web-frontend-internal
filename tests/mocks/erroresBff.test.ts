/*
 * Errores del bff simulado: una sola forma y las reglas del contrato.
 *
 * El mock debe rechazar lo mismo que rechazaría el bff real, con la forma de
 * `_comunes.yaml` (`Error`): `{ codigo, mensaje }`, sin `error` anidado. Los códigos y los
 * roles salen de `bff.yaml` (tracer.53); el rol sale del token, no de cabeceras `x-mock-*`.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setupServer } from 'msw/node';
import { API_PREFIX } from '@/lib/constants';
import { Rol } from '@/lib/contracts';
import { reiniciarAlmacenMock } from '@/mocks/almacen-viajes';
import { reiniciarAdministracionMock } from '@/mocks/administracion';
import { mockAccessToken, reiniciarConversacionesMock } from '@/mocks/data';
import { handlers } from '@/mocks/handlers';
import { reiniciarRosterMock } from '@/mocks/roster';
import { reiniciarSolicitudesMock } from '@/mocks/solicitudes';

const server = setupServer(...handlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  reiniciarAlmacenMock();
  reiniciarAdministracionMock();
  reiniciarRosterMock();
  reiniciarSolicitudesMock();
  reiniciarConversacionesMock();
});
afterAll(() => server.close());

const JO = Rol.JefeOperativo;
const MON = Rol.Monitorista;
const EJE = Rol.Ejecutivo;

interface Peticion {
  readonly cuerpo?: Record<string, unknown>;
  /** Sin rol no se manda `Authorization`. */
  readonly rol?: Rol;
  readonly cabeceras?: Record<string, string>;
}

function llamar(metodo: string, ruta: string, { cuerpo, rol, cabeceras }: Peticion = {}) {
  return fetch(`${window.location.origin}${API_PREFIX}${ruta}`, {
    method: metodo,
    headers: {
      ...(rol ? { Authorization: `Bearer ${mockAccessToken(rol)}` } : {}),
      ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
      ...cabeceras,
    },
    ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}),
  });
}

/** El cuerpo es exactamente `{ codigo, mensaje }`: ni `error` anidado ni claves de más. */
async function esperarError(respuesta: Response, status: number, codigo: string) {
  expect(respuesta.status).toBe(status);
  expect(await respuesta.json()).toEqual({ codigo, mensaje: expect.any(String) });
}

describe('mock del bff: los errores usan { codigo, mensaje }', () => {
  it('aprobar una solicitud sin fecha y hora del servicio responde 409 fecha_hora_servicio_requerida', async () => {
    // SOL-1004 está PAGADO y no tiene fecha_hora_servicio.
    await esperarError(
      await llamar('POST', '/solicitudes/SOL-1004/aprobacion', { rol: JO }),
      409,
      'fecha_hora_servicio_requerida',
    );
  });

  it('rechazar una solicitud sin motivo responde 400 validacion', async () => {
    await esperarError(
      await llamar('POST', '/solicitudes/SOL-1003/rechazo', { rol: JO, cuerpo: {} }),
      400,
      'validacion',
    );
  });

  it('asignar un viaje que no está APROBADO responde 409 conflicto', async () => {
    // Sin código definido en el contrato ni en operacion: el mock responde conflicto, como el
    // backend, hasta que se defina. VJ-1001 está EN_TRANSITO.
    await esperarError(
      await llamar('POST', '/viajes/VJ-1001/asignacion', {
        rol: JO,
        cuerpo: { unidades_ids: ['UN-1003'] },
      }),
      409,
      'conflicto',
    );
  });

  it('asignar una unidad desactivada responde 409 recurso_no_disponible', async () => {
    // VJ-1002 está APROBADO y UN-1002 está desactivada en el roster demo.
    await esperarError(
      await llamar('POST', '/viajes/VJ-1002/asignacion', {
        rol: JO,
        cuerpo: { unidades_ids: ['UN-1002'] },
      }),
      409,
      'recurso_no_disponible',
    );
  });

  it('asignar una unidad ya reservada responde 409 recurso_no_disponible', async () => {
    await esperarError(
      await llamar('POST', '/viajes/VJ-1002/asignacion', {
        rol: JO,
        cuerpo: { unidades_ids: ['UN-1003'] },
        cabeceras: { 'x-mock-asignacion-conflicto': 'true' },
      }),
      409,
      'recurso_no_disponible',
    );
  });

  it('una transición que el estado no permite responde 409 transicion_no_permitida', async () => {
    await esperarError(
      await llamar('POST', '/viajes/VJ-1001/transiciones', {
        rol: JO,
        cuerpo: { a_estado: 'APROBADO' },
      }),
      409,
      'transicion_no_permitida',
    );
  });

  it('un viaje que no existe responde 404 no_encontrado', async () => {
    await esperarError(
      await llamar('GET', '/viajes/VJ-9999/detalle', { rol: JO }),
      404,
      'no_encontrado',
    );
  });
});

describe('mock del bff: POST /viajes/:id/transiciones sin token', () => {
  it.each([
    ['cuerpo vacío', undefined],
    ['JSON inválido', '{no es json'],
  ])('con %s responde 401 no_autorizado y no lanza', async (_caso, cuerpo) => {
    const respuesta = await fetch(
      `${window.location.origin}${API_PREFIX}/viajes/VJ-1003/transiciones`,
      {
        method: 'POST',
        ...(cuerpo === undefined
          ? {}
          : { headers: { 'Content-Type': 'application/json' }, body: cuerpo }),
      },
    );
    await esperarError(respuesta, 401, 'no_autorizado');
  });
});

describe('mock del bff: catálogo de GPS', () => {
  it('GET /gps con un rol sin acceso (ejecutivo) responde 403 prohibido', async () => {
    await esperarError(await llamar('GET', '/gps', { rol: EJE }), 403, 'prohibido');
  });
  it('GET /gps con un rol de monitoreo responde 200', async () => {
    expect((await llamar('GET', '/gps', { rol: MON })).status).toBe(200);
  });
});

describe('mock del bff: reportes', () => {
  const RUTAS = [
    '/reportes/viajes?en_curso=true',
    '/reportes/estados?desde=2026-01-01&hasta=2026-12-31',
  ];

  it.each(RUTAS)('GET %s sin token responde 401 no_autorizado', async (ruta) => {
    await esperarError(await llamar('GET', ruta), 401, 'no_autorizado');
  });

  it.each(RUTAS)(
    'GET %s con un rol que no es de monitoreo responde 403 prohibido',
    async (ruta) => {
      await esperarError(await llamar('GET', ruta, { rol: EJE }), 403, 'prohibido');
    },
  );

  it.each(RUTAS)('GET %s con un rol de monitoreo responde 200', async (ruta) => {
    expect((await llamar('GET', ruta, { rol: MON })).status).toBe(200);
  });
});

describe('mock del bff: el permiso sale del token, no de cabeceras x-mock-*', () => {
  it.each([
    ['x-mock-reportes', '/reportes/viajes?en_curso=true'],
    ['x-mock-adjuntos', '/viajes/VJ-1001/adjuntos'],
    ['x-mock-expediente', '/viajes/VJ-1001/descarga'],
  ])('%s: prohibido ya no fuerza un 403 a un rol con permiso (%s)', async (cabecera, ruta) => {
    const respuesta = await llamar('GET', ruta, {
      rol: Rol.Administrador,
      cabeceras: { [cabecera]: 'prohibido' },
    });
    expect(respuesta.status).toBe(200);
  });

  it('x-mock-rol-sin-facultad ya no fuerza un 403 al avanzar un viaje', async () => {
    const respuesta = await llamar('POST', '/viajes/VJ-1003/transiciones', {
      rol: JO,
      cuerpo: { a_estado: 'APTO_PARA_SALIDA' },
      cabeceras: { 'x-mock-rol-sin-facultad': '1' },
    });
    expect(respuesta.status).not.toBe(403);
  });
});

describe('mock del bff: sin token ninguna operación responde 200', () => {
  const OPERACIONES: ReadonlyArray<readonly [string, string, string]> = [
    // viajes (guarda denegarAccesoViaje)
    ['viajes', 'GET', '/viajes/VJ-1003/ficha'],
    ['viajes', 'PATCH', '/viajes/VJ-1003/ficha'],
    ['viajes', 'GET', '/viajes/VJ-1003/detalle'],
    ['viajes', 'POST', '/viajes/VJ-1003/transiciones'],
    ['viajes', 'PATCH', '/viajes/VJ-1003/eta'],
    ['viajes', 'PATCH', '/viajes/VJ-1003/fecha-hora'],
    ['viajes', 'POST', '/viajes/VJ-1003/asignacion'],
    ['viajes', 'GET', '/viajes/VJ-1003/descarga'],
    ['viajes', 'GET', '/viajes/VJ-1003/adjuntos'],
    ['viajes', 'POST', '/viajes/VJ-1003/adjuntos/intenciones-subida'],
    ['viajes', 'GET', '/viajes/VJ-1003/adjuntos/ADJ-1/descarga'],
    ['viajes', 'GET', '/viajes/VJ-1003/bitacora'],
    ['viajes', 'POST', '/viajes/VJ-1003/bitacora'],
    ['viajes', 'GET', '/viajes/VJ-1003/incidencias'],
    ['viajes', 'POST', '/viajes/VJ-1003/incidencias'],
    ['viajes', 'PATCH', '/viajes/VJ-1003/incidencias/INC-1'],
    ['viajes', 'GET', '/viajes/VJ-1003/estadias'],
    ['viajes', 'POST', '/viajes/VJ-1003/estadias'],
    ['viajes', 'PATCH', '/viajes/VJ-1003/estadias/EST-1'],
    // conversaciones
    ['conversaciones', 'GET', '/bandeja/trabajo'],
    ['conversaciones', 'GET', '/conversaciones/CNV-1'],
    ['conversaciones', 'GET', '/conversaciones/CNV-1/mensajes'],
    ['conversaciones', 'POST', '/conversaciones/CNV-1/mensajes'],
    ['conversaciones', 'POST', '/conversaciones/CNV-1/reclamos'],
    ['conversaciones', 'POST', '/conversaciones/CNV-1/atendida'],
    ['conversaciones', 'POST', '/conversaciones/CNV-1/recibos/leido'],
    ['conversaciones', 'DELETE', '/conversaciones/CNV-1/reclamos/RCL-1'],
    // emergencias
    ['emergencias', 'GET', '/panel/emergencias'],
    ['emergencias', 'GET', '/panel/emergencias/EMG-1'],
    ['emergencias', 'GET', '/panel/emergencias/EMG-1/notas'],
    ['emergencias', 'POST', '/panel/emergencias/EMG-1/reclamos'],
    ['emergencias', 'POST', '/panel/emergencias/EMG-1/resolucion'],
    ['emergencias', 'POST', '/panel/emergencias/EMG-1/cierre'],
    ['emergencias', 'DELETE', '/panel/emergencias/EMG-1/reclamos/RCL-1'],
    ['emergencias', 'POST', '/panel/viajes/VJ-1003/emergencias'],
    ['emergencias', 'POST', '/panel/viajes/VJ-1003/emergencias/EMG-1/notas'],
    // catálogo de GPS
    ['gps', 'GET', '/gps'],
    // clientes
    ['clientes', 'GET', '/clientes'],
  ];

  it.each(OPERACIONES)(
    '%s: %s %s sin token responde 401 no_autorizado',
    async (_grupo, metodo, ruta) => {
      await esperarError(
        await llamar(metodo, ruta, metodo === 'GET' ? {} : { cuerpo: {} }),
        401,
        'no_autorizado',
      );
    },
  );
});
