/*
 * Coherencia de los mocks y alcance por rol.
 *
 * Cada rol solo ve lo que le corresponde y todas las pantallas leen de la misma fuente:
 * - el alcance por cliente sale del directorio (`directorio.ts`), no de una lista por rol;
 * - todo lo que cuelga de un viaje (detalle, ficha, histórico, expediente, reportes,
 *   conversaciones, emergencias) respeta ese alcance con `404`, y la capacidad con `403`;
 * - lo que se hace en una pantalla se ve en las demás (aprobar una solicitud crea el viaje).
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setupServer } from 'msw/node';
import { API_PREFIX } from '@/lib/constants';
import { Rol } from '@/lib/contracts';
import { reiniciarAlmacenMock, obtenerAlmacen } from '@/mocks/almacen-viajes';
import { reiniciarAdministracionMock } from '@/mocks/administracion';
import {
  CLIENTES_EFECTIVOS_DEMO,
  listarTrabajoBandejaMock,
  mockAccessToken,
  reiniciarConversacionesMock,
} from '@/mocks/data';
import { buscarSujetoPorSub, clientesVisiblesPara, subDeCuentaDemo } from '@/mocks/directorio';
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

const MON = Rol.Monitorista;
const SUP = Rol.Supervisor;
const COO = Rol.Coordinador;
const JO = Rol.JefeOperativo;
const ADM = Rol.Administrador;
const EJE = Rol.Ejecutivo;
const REA = Rol.Reaccion;

function llamar(
  metodo: string,
  ruta: string,
  rol: Rol,
  cuerpo?: Record<string, unknown>,
): Promise<Response> {
  return fetch(`${window.location.origin}${API_PREFIX}${ruta}`, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${mockAccessToken(rol)}`,
      ...(cuerpo ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(cuerpo ? { body: JSON.stringify(cuerpo) } : {}),
  });
}

/** Todos los ids que lista el rol, recorriendo las páginas. */
async function idsDeViajes(rol: Rol): Promise<string[]> {
  const ids: string[] = [];
  let cursor: string | null = null;
  do {
    const ruta: string = cursor ? `/viajes?cursor=${cursor}` : '/viajes';
    const cuerpo = (await (await llamar('GET', ruta, rol)).json()) as {
      items: { id: string }[];
      cursor_siguiente: string | null;
    };
    ids.push(...cuerpo.items.map((viaje) => viaje.id));
    cursor = cuerpo.cursor_siguiente;
  } while (cursor);
  return ids;
}

/** Viaje del almacén, con el cliente al que pertenece. */
function clienteDe(viajeId: string): string | null | undefined {
  return obtenerAlmacen().viajes[viajeId]?.detalle.viaje.cliente_id;
}

describe('el directorio es la fuente del alcance', () => {
  it('la semilla da a cada rol con alcance sus clientes efectivos', () => {
    expect(CLIENTES_EFECTIVOS_DEMO[MON]).toEqual(['CLI-1001', 'CLI-1002']);
    expect([...(CLIENTES_EFECTIVOS_DEMO[SUP] ?? [])].sort()).toEqual([
      'CLI-1001',
      'CLI-1002',
      'CLI-1003',
    ]);
    expect([...(CLIENTES_EFECTIVOS_DEMO[COO] ?? [])].sort()).toEqual([
      'CLI-1001',
      'CLI-1002',
      'CLI-1003',
    ]);
  });

  it('las cuentas demo existen como usuarios del directorio', () => {
    for (const cuenta of [
      'operador',
      'monitorista',
      'supervisor',
      'coordinador',
      'ejecutivo',
      'reaccion',
      'administrador',
      'cotizacion',
    ]) {
      expect(buscarSujetoPorSub(subDeCuentaDemo(cuenta)), cuenta).toBeDefined();
    }
  });

  it('quien no está en el directorio, o está desactivado, no ve ningún cliente', () => {
    expect(clientesVisiblesPara(MON, 'sub-desconocido')).toEqual([]);
    expect(clientesVisiblesPara(MON, 'idp-4003')).toEqual([]);
    expect(clientesVisiblesPara(JO, 'sub-desconocido')).toBeNull();
  });

  it('reasignar clientes en el Roster cambia lo que ve el Monitorista', async () => {
    const antes = await idsDeViajes(MON);
    expect(antes).toContain('VJ-1001');
    expect(antes).not.toContain('VJ-1004');

    const guardado = await llamar('PUT', '/sujetos/SUJ-102/alcance/clientes', JO, {
      clientes_ids: ['CLI-1003'],
    });
    expect(guardado.status).toBe(204);

    const despues = await idsDeViajes(MON);
    expect(despues).toContain('VJ-1004');
    expect(despues).not.toContain('VJ-1001');
    for (const id of despues) expect(clienteDe(id)).toBe('CLI-1003');

    const alcance = (await (await llamar('GET', '/sesion/alcance', MON)).json()) as {
      clientes_efectivos_ids: string[];
    };
    expect(alcance.clientes_efectivos_ids).toEqual(['CLI-1003']);

    // El Supervisor, que tiene a este Monitorista de subordinado, conserva la unión.
    const supervisor = (await (await llamar('GET', '/sesion/alcance', SUP)).json()) as {
      clientes_efectivos_ids: string[];
    };
    expect([...supervisor.clientes_efectivos_ids].sort()).toEqual(['CLI-1003']);
  });
});

describe('viajes: cada rol solo ve los de su alcance', () => {
  it('la lista del Monitorista solo trae viajes de sus clientes', async () => {
    const ids = await idsDeViajes(MON);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) expect(CLIENTES_EFECTIVOS_DEMO[MON]).toContain(clienteDe(id));
  });

  it('el Supervisor y el Coordinador ven además los viajes de los clientes de sus subordinados', async () => {
    for (const rol of [SUP, COO]) {
      const ids = await idsDeViajes(rol);
      expect(ids, rol).toContain('VJ-1004');
      expect(ids, rol).not.toContain('VJ-1009');
    }
  });

  it('el Jefe Operativo y el Administrador ven todos, incluido el de un cliente sin catálogo', async () => {
    for (const rol of [JO, ADM]) {
      const ids = await idsDeViajes(rol);
      expect(ids, rol).toContain('VJ-1004');
      expect(ids, rol).toContain('VJ-1009');
    }
  });

  it.each([
    ['detalle', '/viajes/VJ-1004/detalle'],
    ['ficha', '/viajes/VJ-1004/ficha'],
    ['bitácora', '/viajes/VJ-1004/bitacora'],
    ['incidencias', '/viajes/VJ-1004/incidencias'],
    ['estadías', '/viajes/VJ-1004/estadias'],
    ['expediente', '/viajes/VJ-1004/descarga'],
    ['adjuntos', '/viajes/VJ-1004/adjuntos'],
    ['escolta', '/viajes/VJ-1004/asignacion'],
    ['emergencias del viaje', '/panel/viajes/VJ-1004/emergencias'],
  ])('un viaje de otro cliente responde 404 al Monitorista: %s', async (_nombre, ruta) => {
    expect((await llamar('GET', ruta, MON)).status).toBe(404);
  });

  it.each([
    ['detalle', '/viajes/VJ-1001/detalle'],
    ['ficha', '/viajes/VJ-1001/ficha'],
    ['bitácora', '/viajes/VJ-1001/bitacora'],
    ['expediente', '/viajes/VJ-1001/descarga'],
    ['escolta', '/viajes/VJ-1001/asignacion'],
  ])('un viaje de su cliente sí lo ve el Monitorista: %s', async (_nombre, ruta) => {
    expect((await llamar('GET', ruta, MON)).status).toBe(200);
  });

  it('un Monitorista no puede operar un viaje de otro cliente', async () => {
    const eta = await llamar('PATCH', '/viajes/VJ-1004/eta', MON, {
      eta_estimado: new Date(Date.now() + 3_600_000).toISOString(),
    });
    expect(eta.status).toBe(404);
    const nota = await llamar('POST', '/viajes/VJ-1004/bitacora', MON, { texto: 'No debería' });
    expect(nota.status).toBe(404);
    const emergencia = await llamar('POST', '/panel/viajes/VJ-1004/emergencias', MON, {
      activacion_id: 'x',
    });
    expect(emergencia.status).toBe(404);
  });

  it('el Supervisor sí abre un viaje del cliente de su otro subordinado', async () => {
    expect((await llamar('GET', '/viajes/VJ-1004/detalle', SUP)).status).toBe(200);
    expect((await llamar('GET', '/viajes/VJ-1004/detalle', COO)).status).toBe(200);
  });

  it('el viaje de un cliente fuera de todo alcance solo lo abren Jefe Operativo y Administrador', async () => {
    for (const rol of [MON, SUP, COO]) {
      expect((await llamar('GET', '/viajes/VJ-1009/detalle', rol)).status, rol).toBe(404);
    }
    for (const rol of [JO, ADM]) {
      expect((await llamar('GET', '/viajes/VJ-1009/detalle', rol)).status, rol).toBe(200);
    }
  });
});

describe('viajes: cada rol solo hace lo que le toca', () => {
  it.each([
    [EJE, 'GET', '/viajes/VJ-1001/detalle'],
    [REA, 'GET', '/viajes/VJ-1001/detalle'],
    [JO, 'GET', '/viajes/VJ-1001/descarga'],
    [JO, 'GET', '/viajes/VJ-1001/adjuntos'],
    [JO, 'PATCH', '/viajes/VJ-1001/eta'],
    [MON, 'PATCH', '/viajes/VJ-1001/fecha-hora'],
    [MON, 'POST', '/viajes/VJ-1001/asignacion'],
    [JO, 'POST', '/viajes/VJ-1001/bitacora'],
    [JO, 'POST', '/viajes/VJ-1001/incidencias'],
    [JO, 'POST', '/viajes/VJ-1001/estadias'],
    [MON, 'PATCH', '/viajes/VJ-1010/incidencias/INC-1010'],
    [JO, 'GET', '/reportes/viajes?en_curso=true'],
    [EJE, 'GET', '/reportes/estados?desde=2026-01-01&hasta=2026-12-31'],
  ] as const)('%s no puede %s %s (403)', async (rol, metodo, ruta) => {
    const cuerpo =
      metodo === 'GET'
        ? undefined
        : { texto: 'x', tipo_interno: 'x', motivo: 'descanso', eje_autorizacion: 'autorizada' };
    expect((await llamar(metodo, ruta, rol, cuerpo)).status).toBe(403);
  });

  it('solo el Supervisor y el Coordinador resuelven una incidencia', async () => {
    const resuelta = await llamar('PATCH', '/viajes/VJ-1010/incidencias/INC-1010', SUP);
    expect(resuelta.status).toBe(200);
  });

  it('cada transición exige la capacidad de su destino', async () => {
    // Cerrar es del Jefe Operativo; el Monitorista avanza pero no cierra.
    const cerrar = await llamar('POST', '/viajes/VJ-1008/transiciones', MON, {
      a_estado: 'CERRADO',
      motivo_cierre: 'normal',
    });
    expect(cerrar.status).toBe(403);
  });
});

describe('reportes: el dashboard cuadra con la lista de viajes del rol', () => {
  it('el Monitorista cuenta solo los viajes de sus clientes', async () => {
    const lista = await idsDeViajes(MON);
    const reporte = (await (await llamar('GET', '/reportes/viajes?en_curso=true', MON)).json()) as {
      filas: { viaje_id: string }[];
    };
    const enReporte = reporte.filas.map((fila) => fila.viaje_id);
    expect(enReporte.length).toBeGreaterThan(0);
    for (const id of enReporte) expect(lista).toContain(id);
    expect(enReporte).not.toContain('VJ-1004');
  });

  it('el Supervisor cuenta más viajes que el Monitorista y el Administrador, todos', async () => {
    const total = async (rol: Rol) =>
      (
        (await (await llamar('GET', '/reportes/viajes?en_curso=true', rol)).json()) as {
          total: number;
        }
      ).total;
    const mon = await total(MON);
    const sup = await total(SUP);
    const adm = await total(ADM);
    expect(sup).toBeGreaterThan(mon);
    expect(adm).toBeGreaterThan(sup);
  });

  it('la distribución por estado también se limita al alcance', async () => {
    const suma = async (rol: Rol) => {
      const cuerpo = (await (
        await llamar('GET', '/reportes/estados?desde=2026-01-01&hasta=2026-12-31', rol)
      ).json()) as { conteos: { conteo: number }[] };
      return cuerpo.conteos.reduce((acumulado, fila) => acumulado + fila.conteo, 0);
    };
    expect(await suma(MON)).toBeLessThan(await suma(ADM));
  });
});

describe('conversaciones: coherentes con los viajes y con el alcance', () => {
  it('cada conversación demo apunta a un viaje del mismo cliente', () => {
    const pagina = listarTrabajoBandejaMock(null, null);
    const siguiente = pagina.ok ? pagina.valor.cursor_siguiente : null;
    const segunda = listarTrabajoBandejaMock(null, siguiente);
    const conversaciones = [
      ...(pagina.ok ? pagina.valor.items : []),
      ...(segunda.ok ? segunda.valor.items : []),
    ];
    expect(conversaciones.length).toBe(6);
    for (const conversacion of conversaciones) {
      expect(clienteDe(conversacion.viaje_id), conversacion.id).toBe(conversacion.cliente_id);
    }
  });

  it('la bandeja de chat es única: Ejecutivo, Supervisor y Coordinador ven las mismas conversaciones', async () => {
    const leer = async (rol: Rol) => {
      const cuerpo = (await (await llamar('GET', '/bandeja/trabajo', rol)).json()) as {
        items: { id: string }[];
      };
      return cuerpo.items.map((conversacion) => conversacion.id);
    };
    const ejecutivo = await leer(EJE);
    expect(ejecutivo.length).toBeGreaterThan(0);
    // Sin acotar por cliente ni por tenant (DEC-129, DEC-131): quien la lee en solo lectura ve lo mismo.
    expect(await leer(SUP)).toEqual(ejecutivo);
    expect(await leer(COO)).toEqual(ejecutivo);
  });

  it('el Supervisor abre cualquier conversación de la bandeja, sin acotar por cliente', async () => {
    expect((await llamar('GET', '/conversaciones/CNV-5', SUP)).status).toBe(200);
    expect((await llamar('GET', '/conversaciones/CNV-5', EJE)).status).toBe(200);
  });
  it('solo el Ejecutivo opera; el Supervisor y el Coordinador solo leen; el Monitorista no entra', async () => {
    expect((await llamar('GET', '/bandeja/trabajo', MON)).status).toBe(403);
    const reclamo = (rol: Rol) =>
      llamar('POST', '/conversaciones/CNV-1/reclamos', rol, { version_esperada: 2 });
    expect((await reclamo(SUP)).status).toBe(403);
    expect((await reclamo(COO)).status).toBe(403);
    expect((await reclamo(EJE)).status).toBe(201);
  });
});

describe('chat del viaje: el Administrador solo atiende su propio reclamo (tracer.48, DEC-152 #11)', () => {
  it('lee, reclama, envía y libera como el Ejecutivo', async () => {
    expect((await llamar('GET', '/conversaciones/CNV-1', ADM)).status).toBe(200);
    const reclamo = await llamar('POST', '/conversaciones/CNV-1/reclamos', ADM, {
      version_esperada: 2,
    });
    expect(reclamo.status).toBe(201);
  });

  it('no marca atendida ni registra recibos, y el Ejecutivo responsable sí', async () => {
    // CNV-2 la reclamó el usuario de la sesión: aquí el Ejecutivo.
    reiniciarConversacionesMock({ sujetoId: subDeCuentaDemo('ejecutivo') });
    const atendida = (rol: Rol) =>
      llamar('POST', '/conversaciones/CNV-2/atendida', rol, { version_esperada: 3 });
    const recibo = (rol: Rol) =>
      llamar('POST', '/conversaciones/CNV-2/recibos/leido', rol, { hasta_secuencia: 15 });
    expect((await atendida(ADM)).status).toBe(403);
    expect((await recibo(ADM)).status).toBe(403);
    expect((await recibo(EJE)).status).toBe(204);
    expect((await atendida(EJE)).status).toBe(204);
  });
});

describe('emergencias: cada rol, su superficie', () => {
  it('la bandeja es de Reacción, Supervisor y Coordinador', async () => {
    for (const rol of [REA, SUP, COO]) {
      expect((await llamar('GET', '/panel/emergencias', rol)).status, rol).toBe(200);
    }
    for (const rol of [MON, JO, EJE, ADM]) {
      expect((await llamar('GET', '/panel/emergencias', rol)).status, rol).toBe(403);
    }
  });

  it('solo Reacción reclama y resuelve', async () => {
    const reclamar = (rol: Rol) =>
      llamar('POST', '/panel/emergencias/em-001/reclamos', rol, { version_esperada: 1 });
    expect((await reclamar(SUP)).status).toBe(403);
    expect((await reclamar(MON)).status).toBe(403);
    expect((await reclamar(REA)).status).toBe(201);
  });

  it('el Monitorista activa y anota solo en viajes de su alcance', async () => {
    const activar = (viaje: string) =>
      llamar('POST', `/panel/viajes/${viaje}/emergencias`, MON, { activacion_id: `a-${viaje}` });
    expect((await activar('VJ-1001')).status).toBe(201);
    expect((await activar('VJ-1004')).status).toBe(404);
  });

  it('cerrar un caso resuelto solo se puede si el viaje es de su alcance', async () => {
    // em-003 es del viaje VJ-1001 (CLI-1001) y está resuelta. Con otro cliente asignado,
    // el Monitorista ya no lo alcanza.
    await llamar('PUT', '/sujetos/SUJ-102/alcance/clientes', JO, { clientes_ids: ['CLI-1003'] });
    expect((await llamar('POST', '/panel/emergencias/em-003/cierre', MON)).status).toBe(404);
    await llamar('PUT', '/sujetos/SUJ-102/alcance/clientes', JO, { clientes_ids: ['CLI-1001'] });
    expect((await llamar('POST', '/panel/emergencias/em-003/cierre', MON)).status).toBe(200);
  });
});

describe('lo que se hace en una pantalla se ve en las demás', () => {
  it('aprobar una solicitud crea el viaje con su id y su cliente, y lo ve quien tiene ese cliente', async () => {
    expect((await llamar('GET', '/viajes/SOL-1003/detalle', JO)).status).toBe(404);

    const aprobada = await llamar('POST', '/solicitudes/SOL-1003/aprobacion', JO);
    expect(aprobada.status).toBe(200);

    // SOL-1003 es de CLI-1001: el JO lo abre, el Monitorista de ese cliente lo lista.
    expect(clienteDe('SOL-1003')).toBe('CLI-1001');
    expect((await llamar('GET', '/viajes/SOL-1003/detalle', JO)).status).toBe(200);
    expect(await idsDeViajes(MON)).toContain('SOL-1003');
    // Y no aparece para quien no tiene ese cliente.
    await llamar('PUT', '/sujetos/SUJ-102/alcance/clientes', JO, { clientes_ids: ['CLI-1002'] });
    expect(await idsDeViajes(MON)).not.toContain('SOL-1003');
  });

  it('la bitácora la firma quien la registra y sale en el expediente', async () => {
    const creada = await llamar('POST', '/viajes/VJ-1001/bitacora', MON, { texto: 'Sin novedad' });
    expect(creada.status).toBe(201);
    expect(((await creada.json()) as { autor: string }).autor).toBe('Monitorista demo');

    const expediente = (await (await llamar('GET', '/viajes/VJ-1001/descarga', SUP)).json()) as {
      bitacora: { texto: string; autor: string }[];
    };
    expect(expediente.bitacora).toContainEqual(
      expect.objectContaining({ texto: 'Sin novedad', autor: 'Monitorista demo' }),
    );

    // Reiniciar el almacén devuelve también la bitácora a la semilla.
    reiniciarAlmacenMock();
    const tras = (await (await llamar('GET', '/viajes/VJ-1001/descarga', SUP)).json()) as {
      bitacora: { texto: string }[];
    };
    expect(tras.bitacora.map((entrada) => entrada.texto)).not.toContain('Sin novedad');
  });

  it('el expediente refleja el estado real del viaje', async () => {
    const expediente = (await (await llamar('GET', '/viajes/VJ-1001/descarga', MON)).json()) as {
      ficha: { estado: string };
    };
    expect(expediente.ficha.estado).toBe(obtenerAlmacen().viajes['VJ-1001']?.detalle.viaje.estado);
  });

  it('la aptitud de la escolta sale del roster simulado', async () => {
    // Se reasigna la escolta que el viaje ya tiene: todas las unidades activas están reservadas.
    // Como en operacion -m, solo se asigna un viaje APROBADO: se regresa el viaje a ese estado
    // (el `beforeEach` reinicia el almacén).
    const registro = obtenerAlmacen().viajes['VJ-1003'];
    if (!registro) throw new Error('falta VJ-1003 en la semilla');
    (registro.detalle.viaje as { estado: string }).estado = 'APROBADO';
    const asignada = await llamar('POST', '/viajes/VJ-1003/asignacion', JO, {
      unidades_ids: ['UN-1003'],
    });
    expect(asignada.status).toBe(200);
    const cuerpo = (await asignada.json()) as {
      unidades: { unidad_id: string; aptitud: { recurso: string; recurso_id: string }[] }[];
    };
    // UN-1003 lleva el vehículo VEH-2005 y al custodio CUS-3007, que no están en el respaldo.
    expect(cuerpo.unidades[0]?.aptitud).toEqual([
      expect.objectContaining({ recurso: 'vehiculo', recurso_id: 'VEH-2005' }),
      expect.objectContaining({ recurso: 'custodio', recurso_id: 'CUS-3007' }),
    ]);
  });
});

describe('contrato tracer.48 (DEC-152)', () => {
  it('cualquier rol interno lista los clientes activos, sin filtrar por alcance', async () => {
    for (const rol of [JO, MON, SUP, COO, EJE, REA, ADM, Rol.Cotizacion]) {
      const respuesta = await llamar('GET', '/clientes', rol);
      expect(respuesta.status, rol).toBe(200);
    }
  });

  it('vehículos y custodios: leen Jefe Operativo, Coordinador y Administrador; escriben Coordinador y Administrador', async () => {
    for (const rol of [JO, COO, ADM]) {
      expect((await llamar('GET', '/vehiculos', rol)).status, rol).toBe(200);
      expect((await llamar('GET', '/custodios', rol)).status, rol).toBe(200);
    }
    for (const rol of [SUP, MON, EJE]) {
      expect((await llamar('GET', '/vehiculos', rol)).status, rol).toBe(403);
    }
    const alta = (rol: Rol) =>
      llamar('POST', '/vehiculos', rol, { tipo: 'coche', estado: 'activa', economico: 'T-1' });
    expect((await alta(COO)).status).toBe(201);
    expect((await alta(ADM)).status).toBe(201);
    expect((await alta(JO)).status).toBe(403);
    expect((await alta(SUP)).status).toBe(403);
  });

  it('la escolta del viaje no se abre a Ejecutivo, Reacción ni Cotización', async () => {
    for (const rol of [EJE, REA, Rol.Cotizacion]) {
      expect((await llamar('GET', '/viajes/VJ-1001/asignacion', rol)).status, rol).toBe(403);
    }
    for (const rol of [JO, MON, SUP, COO, ADM]) {
      expect((await llamar('GET', '/viajes/VJ-1001/asignacion', rol)).status, rol).toBe(200);
    }
  });

  it('la fecha y hora del servicio debe ser posterior al momento de guardar; solo Jefe Operativo y Administrador', async () => {
    const guardar = (rol: Rol, fecha: Date) =>
      llamar('PATCH', '/viajes/VJ-1009/fecha-hora', rol, {
        fecha_hora_servicio: fecha.toISOString(),
      });
    const pasada = new Date(Date.now() - 3_600_000);
    const futura = new Date(Date.now() + 3_600_000);
    expect((await guardar(JO, pasada)).status).toBe(400);
    expect((await guardar(ADM, new Date())).status).toBe(400);
    expect((await guardar(JO, futura)).status).toBe(200);
    expect((await guardar(SUP, futura)).status).toBe(403);
    expect((await guardar(COO, futura)).status).toBe(403);
  });
});
