/*
 * Handlers MSW del enlace de vehículos de Motive (E2-T12, DEC-163, bff tracer.55).
 *
 * Reproducen la forma del `bff` y las reglas que aplica el servidor:
 * - Leen y escriben `jefe_operativo`, `coordinador` y `administrador`; otro rol interno responde
 *   `403` y sin token `401`.
 * - Crear: `400` si `vehicle_id` va vacío o con espacios; `404` si el vehículo no existe; `409` si
 *   está `inactiva`; `409` si ya tiene enlace vigente o si ese vehículo de Motive ya está enlazado a
 *   otro. Cambiar: igual, pero `404` si no tiene enlace vigente, y el `vigente_hasta` del enlace
 *   cerrado es igual al `vigente_desde` del nuevo. Quitar: `404` sin vehículo o sin vigente, `204`.
 * - Los `409` responden SIN `codigo` reconocido (B-1): la UI usa un mensaje genérico (R8.3).
 * - La baja del vehículo (`estado: inactiva`) cierra su enlace con causa `baja_vehiculo`.
 * - «Sin enlazar»: vehículos de Motive sin enlace vigente, ordenados por `vehicle_id` (que NO es el
 *   orden de `number`: el panel ordena), con `sugerencias` por económico entre los vehículos
 *   `activa` y sin enlace vigente. `sugerencias` es siempre un arreglo.
 *
 * El estado vive en memoria y se reinicia al recargar (o con `reiniciarEnlacesMotiveMock`).
 */
import { http, HttpResponse } from 'msw';
import { API_PREFIX } from '@/lib/constants';
import { Rol } from '@/lib/contracts';
import type {
  EnlaceMotive,
  SugerenciaEnlaceMotive,
  VehiculoMotiveSinEnlazar,
} from '@/lib/contracts/enlacesMotive';
import { decodificarClaims, rolValido } from '@/lib/contracts/jwt';
import { vehiculosDelRosterMock } from './roster';

const path = (segmento: string) => `${API_PREFIX}${segmento}`;

/** Tamaño de página de las dos listas; el real lo decide el servicio. */
export const TAMANO_PAGINA_ENLACES = 3;

const ROLES_ENLACE: readonly Rol[] = [Rol.JefeOperativo, Rol.Coordinador, Rol.Administrador];

type CausaCierre = 'cambio' | 'quitado' | 'baja_vehiculo';

interface VehiculoMotiveMock {
  vehicle_id: string;
  number: string | null;
  vin: string | null;
  primera_muestra_en: string;
  ultima_muestra_en: string;
}

function semillaMotive(): VehiculoMotiveMock[] {
  return [
    // Enlazado a VEH-2001 en la semilla de enlaces.
    {
      vehicle_id: 'MTV-0001',
      number: 'P-101',
      vin: '3AKJHHDR0NSMT0001',
      primera_muestra_en: '2026-11-20T14:00:00Z',
      ultima_muestra_en: '2026-12-08T10:00:00Z',
    },
    // Una sugerencia (B2474 → VEH-2013).
    {
      vehicle_id: 'MTV-1001',
      number: 'B2474',
      vin: '3AKJHHDR0NSMT1001',
      primera_muestra_en: '2026-12-01T08:15:00Z',
      ultima_muestra_en: '2026-12-08T09:45:00Z',
    },
    // Sin sugerencia: reserva de AI27 sin marca definida (B-6, R7.11).
    {
      vehicle_id: 'MTV-1002',
      number: 'B2710',
      vin: null,
      primera_muestra_en: '2026-12-02T11:30:00Z',
      ultima_muestra_en: '2026-12-08T09:50:00Z',
    },
    // Dos sugerencias (económico repetido en el catálogo).
    {
      vehicle_id: 'MTV-1003',
      number: 'B2475',
      vin: '3AKJHHDR0NSMT1003',
      primera_muestra_en: '2026-12-03T07:00:00Z',
      ultima_muestra_en: '2026-12-08T09:55:00Z',
    },
    // Sin number.
    {
      vehicle_id: 'MTV-1004',
      number: null,
      vin: '3AKJHHDR0NSMT1004',
      primera_muestra_en: '2026-12-05T16:20:00Z',
      ultima_muestra_en: '2026-12-08T08:10:00Z',
    },
  ];
}

function semillaEnlaces(): EnlaceMotive[] {
  return [
    // Historia de VEH-2001: antes tuvo otro gateway.
    {
      id: 'ENL-0001',
      fuente: 'motive',
      vehicle_id: 'MTV-0000',
      vehiculo_id: 'VEH-2001',
      vigente_desde: '2026-11-10T09:00:00Z',
      vigente_hasta: '2026-11-20T13:00:00Z',
      causa_cierre: 'cambio',
    },
    {
      id: 'ENL-0002',
      fuente: 'motive',
      vehicle_id: 'MTV-0001',
      vehiculo_id: 'VEH-2001',
      vigente_desde: '2026-11-20T13:00:00Z',
      vigente_hasta: null,
      causa_cierre: null,
    },
    // VEH-2004 está `inactiva`: su enlace se cerró con la baja.
    {
      id: 'ENL-0003',
      fuente: 'motive',
      vehicle_id: 'MTV-0004',
      vehiculo_id: 'VEH-2004',
      vigente_desde: '2026-10-15T09:00:00Z',
      vigente_hasta: '2026-11-30T18:00:00Z',
      causa_cierre: 'baja_vehiculo',
    },
  ];
}

let motive = semillaMotive();
let enlaces = semillaEnlaces();
let secuencia = 4;
let reloj = Date.parse('2026-12-08T12:00:00Z');

/** Devuelve el estado a la semilla. Para pruebas que necesitan aislamiento. */
export function reiniciarEnlacesMotiveMock(): void {
  motive = semillaMotive();
  enlaces = semillaEnlaces();
  secuencia = 4;
  reloj = Date.parse('2026-12-08T12:00:00Z');
}

/** Marca de tiempo creciente, para que cada operación tenga su propio instante. */
function ahora(): string {
  reloj += 1000;
  return new Date(reloj).toISOString().replace('.000Z', 'Z');
}

function error(status: number, codigo: string, mensaje: string) {
  return HttpResponse.json({ codigo, mensaje }, { status });
}

/** `409` sin `codigo` reconocido, como lo publica el contrato (B-1). */
const conflicto = () => HttpResponse.json({ mensaje: 'conflicto' }, { status: 409 });

function rolDe(request: Request): Rol | null {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
  const claims = decodificarClaims(token);
  return claims ? rolValido(claims) : null;
}

function exigirRol(request: Request, operacion: string) {
  const rol = rolDe(request);
  if (rol === null) return error(401, 'no_autorizado', 'token ausente o inválido');
  if (!ROLES_ENLACE.includes(rol)) {
    return error(403, 'prohibido', `el rol ${rol} no puede invocar ${operacion}`);
  }
  return null;
}

/** La baja de un vehículo cierra su enlace vigente (causa `baja_vehiculo`). */
function sincronizarBajas(): void {
  const inactivos = new Set(
    vehiculosDelRosterMock()
      .filter((v) => v.estado === 'inactiva')
      .map((v) => v.id),
  );
  enlaces = enlaces.map((e) =>
    e.vigente_hasta === null && inactivos.has(e.vehiculo_id)
      ? { ...e, vigente_hasta: ahora(), causa_cierre: 'baja_vehiculo' satisfies CausaCierre }
      : e,
  );
}

const vigenteDe = (vehiculoId: string) =>
  enlaces.find((e) => e.vehiculo_id === vehiculoId && e.vigente_hasta === null);
const vigenteDeMotive = (vehicleId: string) =>
  enlaces.find((e) => e.vehicle_id === vehicleId && e.vigente_hasta === null);

function paginar<T>(items: readonly T[], request: Request) {
  const cursor = new URL(request.url).searchParams.get('cursor');
  const inicio = cursor ? Number(cursor) : 0;
  const fin = inicio + TAMANO_PAGINA_ENLACES;
  return {
    items: items.slice(inicio, fin),
    cursor_siguiente: fin < items.length ? String(fin) : null,
  };
}

async function leerVehicleId(request: Request): Promise<string | null> {
  try {
    const cuerpo: unknown = await request.json();
    if (!cuerpo || typeof cuerpo !== 'object' || Array.isArray(cuerpo)) return null;
    const claves = Object.keys(cuerpo);
    if (claves.length !== 1 || claves[0] !== 'vehicle_id') return null;
    const valor = (cuerpo as { vehicle_id: unknown }).vehicle_id;
    return typeof valor === 'string' && valor.length > 0 && !/\s/.test(valor) ? valor : null;
  } catch {
    return null;
  }
}

function sugerenciasDe(numero: string | null): SugerenciaEnlaceMotive[] {
  const buscado = numero?.trim().toLowerCase();
  if (!buscado) return [];
  return vehiculosDelRosterMock()
    .filter(
      (v) =>
        v.estado === 'activa' &&
        !vigenteDe(v.id) &&
        (v.economico ?? '').trim().toLowerCase() === buscado,
    )
    .map((v) => ({ vehiculo_id: v.id, economico: v.economico ?? '' }));
}

function sinEnlazar(): VehiculoMotiveSinEnlazar[] {
  return motive
    .filter((m) => !vigenteDeMotive(m.vehicle_id))
    .sort((a, b) => (a.vehicle_id < b.vehicle_id ? -1 : a.vehicle_id > b.vehicle_id ? 1 : 0))
    .map((m) => ({ fuente: 'motive', ...m, sugerencias: sugerenciasDe(m.number) }));
}

function historiaDe(vehiculoId: string): EnlaceMotive[] {
  return enlaces
    .filter((e) => e.vehiculo_id === vehiculoId && e.vigente_hasta !== null)
    .sort((a, b) => (a.vigente_hasta! < b.vigente_hasta! ? 1 : -1));
}

function abrir(vehiculoId: string, vehicleId: string, desde: string): EnlaceMotive {
  const enlace: EnlaceMotive = {
    id: `ENL-${String(secuencia++).padStart(4, '0')}`,
    fuente: 'motive',
    vehicle_id: vehicleId,
    vehiculo_id: vehiculoId,
    vigente_desde: desde,
    vigente_hasta: null,
    causa_cierre: null,
  };
  enlaces = [...enlaces, enlace];
  return enlace;
}

function cerrar(enlaceId: string, hasta: string, causa: CausaCierre): void {
  enlaces = enlaces.map((e) =>
    e.id === enlaceId ? { ...e, vigente_hasta: hasta, causa_cierre: causa } : e,
  );
}

export const handlersEnlacesMotive = [
  http.get(path('/vehiculos/:id/enlace-motive'), ({ params, request }) => {
    const rechazo = exigirRol(request, 'obtenerEnlaceMotiveVehiculo');
    if (rechazo) return rechazo;
    const id = params.id as string;
    if (!vehiculosDelRosterMock().some((v) => v.id === id)) {
      return error(404, 'no_encontrado', 'vehículo');
    }
    sincronizarBajas();
    return HttpResponse.json({
      vehiculo_id: id,
      vigente: vigenteDe(id) ?? null,
      historia: historiaDe(id),
    });
  }),

  http.post(path('/vehiculos/:id/enlace-motive'), async ({ params, request }) => {
    const rechazo = exigirRol(request, 'crearEnlaceMotive');
    if (rechazo) return rechazo;
    const vehicleId = await leerVehicleId(request);
    if (vehicleId === null) return error(400, 'validacion', 'vehicle_id inválido');
    const vehiculo = vehiculosDelRosterMock().find((v) => v.id === params.id);
    if (!vehiculo) return error(404, 'no_encontrado', 'vehículo');
    sincronizarBajas();
    if (vehiculo.estado === 'inactiva') return conflicto();
    if (vigenteDe(vehiculo.id)) return conflicto();
    if (vigenteDeMotive(vehicleId)) return conflicto();
    return HttpResponse.json(abrir(vehiculo.id, vehicleId, ahora()), { status: 201 });
  }),

  http.put(path('/vehiculos/:id/enlace-motive'), async ({ params, request }) => {
    const rechazo = exigirRol(request, 'cambiarEnlaceMotive');
    if (rechazo) return rechazo;
    const vehicleId = await leerVehicleId(request);
    if (vehicleId === null) return error(400, 'validacion', 'vehicle_id inválido');
    const vehiculo = vehiculosDelRosterMock().find((v) => v.id === params.id);
    if (!vehiculo) return error(404, 'no_encontrado', 'vehículo');
    sincronizarBajas();
    if (vehiculo.estado === 'inactiva') return conflicto();
    const actual = vigenteDe(vehiculo.id);
    if (!actual) return error(404, 'no_encontrado', 'enlace vigente');
    if (vigenteDeMotive(vehicleId)) return conflicto();
    const instante = ahora();
    cerrar(actual.id, instante, 'cambio');
    return HttpResponse.json(abrir(vehiculo.id, vehicleId, instante));
  }),

  http.delete(path('/vehiculos/:id/enlace-motive'), ({ params, request }) => {
    const rechazo = exigirRol(request, 'quitarEnlaceMotive');
    if (rechazo) return rechazo;
    const id = params.id as string;
    if (!vehiculosDelRosterMock().some((v) => v.id === id)) {
      return error(404, 'no_encontrado', 'vehículo');
    }
    sincronizarBajas();
    const actual = vigenteDe(id);
    if (!actual) return error(404, 'no_encontrado', 'enlace vigente');
    cerrar(actual.id, ahora(), 'quitado');
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(path('/enlaces-motive'), ({ request }) => {
    const rechazo = exigirRol(request, 'listarEnlacesMotive');
    if (rechazo) return rechazo;
    sincronizarBajas();
    const soloVigentes = new URL(request.url).searchParams.get('solo_vigentes') !== 'false';
    const lista = enlaces
      .filter((e) => !soloVigentes || e.vigente_hasta === null)
      .sort((a, b) => (a.id < b.id ? -1 : 1));
    return HttpResponse.json(paginar(lista, request));
  }),

  http.get(path('/vehiculos-motive/sin-enlazar'), ({ request }) => {
    const rechazo = exigirRol(request, 'listarVehiculosMotiveSinEnlazar');
    if (rechazo) return rechazo;
    sincronizarBajas();
    return HttpResponse.json(paginar(sinEnlazar(), request));
  }),
];
