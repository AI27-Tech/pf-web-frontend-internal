/*
 * Directorio único de personas y alcance del modo mock.
 *
 * Es la única fuente de "quién es quién y qué clientes le tocan". Lo leen y lo escriben
 * `administracion.ts` (usuarios, jerarquía, alcance), `roster.ts` ("mis clientes" del
 * Monitorista) y `alcance.ts` (lo que cada rol puede ver en viajes, reportes,
 * conversaciones y emergencias). Así, si el Jefe Operativo reasigna un cliente a un
 * Monitorista en el Roster, ese Monitorista ve el cambio en Viajes y en el Dashboard.
 *
 * Alcance (DEC-149 #18, #24, spec `afinacion-roles-modulo-a-modulo`):
 * - Monitorista: los clientes que se le asignaron ("mis clientes").
 * - Supervisor y Coordinador: la unión de los clientes de sus subordinados, por jerarquía.
 * - Jefe Operativo y Administrador: sin restricción por cliente.
 * - Los demás roles no tienen alcance por cliente.
 *
 * Las cuentas demo del inicio de sesión (`<cuenta>@demo.ai27`) existen aquí como usuarios,
 * con el `sub` que lleva su token, para que la Administración las liste y el alcance de
 * cada una se pueda editar como el de cualquier otra persona.
 *
 * El estado vive en memoria; `reiniciarDirectorioMock()` lo devuelve a la semilla.
 */

import { Rol } from '@/lib/contracts';
import type { AlcanceSujeto } from '@/lib/contracts/administracion';

/** Claim `sub` de una cuenta demo, por ejemplo `usr-demo-operador`. */
export function subDeCuentaDemo(cuenta: string): string {
  return `usr-demo-${cuenta}`;
}

export interface SujetoDirectorio {
  id: string;
  nombre?: string;
  identificador_usuario?: string;
  rol?: Rol;
  activo: boolean;
  organizacion_id?: string;
  /** Sub del token: lo compara el servidor para `es_propio` (B-14) y para el alcance. */
  idp_subject: string;
  /** Clientes asignados directamente, "mis clientes" (Monitorista, DEC-149 #18). */
  clientes: string[];
  /** Subordinados directos (Supervisor o Coordinador). */
  subordinados: string[];
}

/** Roles con alcance por cliente. Los demás no lo tienen (o lo tienen sin restricción). */
export const ROLES_CON_ALCANCE: readonly Rol[] = [Rol.Monitorista, Rol.Supervisor, Rol.Coordinador];

/**
 * Semilla del directorio. Los ids `SUJ-00x` y `SUJ-400x` ya existían en los mocks de
 * administración y de roster; los `SUJ-10x` son las cuentas demo del inicio de sesión.
 *
 * Jerarquía demo: Coordinador → Supervisor → Monitorista demo (CLI-1001, CLI-1002) y
 * Sergio (CLI-1003). Por eso el Supervisor y el Coordinador demo ven los tres clientes y
 * el Monitorista demo solo dos. `CLI-1003` queda fuera del Monitorista demo y `CLI-9999`
 * (el viaje VJ-1009, cuyo cliente no existe en `catalogos`) fuera de todos.
 */
function semilla(): SujetoDirectorio[] {
  return [
    // --- Administración (E8-T19) ---
    {
      id: 'SUJ-001',
      nombre: 'Administrador demo',
      identificador_usuario: 'administrador@demo.ai27',
      rol: Rol.Administrador,
      activo: true,
      idp_subject: subDeCuentaDemo('administrador'),
      clientes: [],
      subordinados: [],
    },
    {
      id: 'SUJ-002',
      nombre: 'Lupita Monitorista',
      identificador_usuario: 'lupita.monitorista',
      rol: Rol.Monitorista,
      activo: true,
      idp_subject: 'idp-002',
      clientes: ['CLI-1001'],
      subordinados: [],
    },
    {
      id: 'SUJ-003',
      nombre: 'Carlos Supervisor',
      identificador_usuario: 'carlos.supervisor',
      rol: Rol.Supervisor,
      activo: true,
      idp_subject: 'idp-003',
      clientes: [],
      subordinados: ['SUJ-002'],
    },
    {
      id: 'SUJ-004',
      nombre: 'Ana Cliente',
      identificador_usuario: 'ana.cliente',
      rol: Rol.Cliente,
      activo: true,
      organizacion_id: 'ORG-001',
      idp_subject: 'idp-004',
      clientes: [],
      subordinados: [],
    },
    {
      // Usuario anterior a tracer.40: sin nombre ni identificador en `identidad`.
      id: 'SUJ-005',
      rol: Rol.Monitorista,
      activo: false,
      idp_subject: 'idp-005',
      clientes: [],
      subordinados: [],
    },
    // --- Roster: "mis clientes" de los Monitoristas (tracer.46) ---
    {
      id: 'SUJ-4001',
      nombre: 'Laura Méndez',
      identificador_usuario: 'laura.mendez@ai27.mx',
      rol: Rol.Monitorista,
      activo: true,
      idp_subject: 'idp-4001',
      clientes: ['CLI-1001'],
      subordinados: [],
    },
    {
      // Monitorista sin nombre (alta previa a tracer.40) y sin clientes asignados.
      id: 'SUJ-4002',
      identificador_usuario: 'monitorista.dos@ai27.mx',
      rol: Rol.Monitorista,
      activo: true,
      idp_subject: 'idp-4002',
      clientes: [],
      subordinados: [],
    },
    {
      id: 'SUJ-4003',
      nombre: 'Óscar Ruiz',
      rol: Rol.Monitorista,
      activo: false,
      idp_subject: 'idp-4003',
      clientes: ['CLI-1001'],
      subordinados: [],
    },
    {
      id: 'SUJ-4004',
      nombre: 'Carmen Vega',
      rol: Rol.Supervisor,
      activo: true,
      idp_subject: 'idp-4004',
      clientes: [],
      subordinados: [],
    },
    // --- Cuentas demo del inicio de sesión (`<cuenta>@demo.ai27`) ---
    {
      id: 'SUJ-101',
      nombre: 'Operador demo',
      identificador_usuario: 'operador@demo.ai27',
      rol: Rol.JefeOperativo,
      activo: true,
      idp_subject: subDeCuentaDemo('operador'),
      clientes: [],
      subordinados: [],
    },
    {
      id: 'SUJ-102',
      nombre: 'Monitorista demo',
      identificador_usuario: 'monitorista@demo.ai27',
      rol: Rol.Monitorista,
      activo: true,
      idp_subject: subDeCuentaDemo('monitorista'),
      clientes: ['CLI-1001', 'CLI-1002'],
      subordinados: [],
    },
    {
      id: 'SUJ-103',
      nombre: 'Supervisor demo',
      identificador_usuario: 'supervisor@demo.ai27',
      rol: Rol.Supervisor,
      activo: true,
      idp_subject: subDeCuentaDemo('supervisor'),
      clientes: [],
      subordinados: ['SUJ-102', 'SUJ-106'],
    },
    {
      id: 'SUJ-104',
      nombre: 'Coordinador demo',
      identificador_usuario: 'coordinador@demo.ai27',
      rol: Rol.Coordinador,
      activo: true,
      idp_subject: subDeCuentaDemo('coordinador'),
      clientes: [],
      subordinados: ['SUJ-103'],
    },
    {
      id: 'SUJ-105',
      nombre: 'Ejecutivo demo',
      identificador_usuario: 'ejecutivo@demo.ai27',
      rol: Rol.Ejecutivo,
      activo: true,
      idp_subject: subDeCuentaDemo('ejecutivo'),
      clientes: [],
      subordinados: [],
    },
    {
      id: 'SUJ-106',
      nombre: 'Sergio Monitorista',
      identificador_usuario: 'sergio.monitorista@ai27.mx',
      rol: Rol.Monitorista,
      activo: true,
      idp_subject: 'idp-106',
      clientes: ['CLI-1003'],
      subordinados: [],
    },
    {
      id: 'SUJ-107',
      nombre: 'Reacción demo',
      identificador_usuario: 'reaccion@demo.ai27',
      rol: Rol.Reaccion,
      activo: true,
      idp_subject: subDeCuentaDemo('reaccion'),
      clientes: [],
      subordinados: [],
    },
    {
      id: 'SUJ-108',
      nombre: 'Cotización demo',
      identificador_usuario: 'cotizacion@demo.ai27',
      rol: Rol.Cotizacion,
      activo: true,
      idp_subject: subDeCuentaDemo('cotizacion'),
      clientes: [],
      subordinados: [],
    },
  ];
}

const sujetos: SujetoDirectorio[] = semilla();

/** Sujetos del directorio. El arreglo es el estado vivo: quien lo muta, lo muta para todos. */
export function sujetosDelDirectorio(): SujetoDirectorio[] {
  return sujetos;
}

/** Devuelve el directorio a la semilla, en el mismo arreglo. Lo usan las pruebas. */
export function reiniciarDirectorioMock(): void {
  sujetos.splice(0, sujetos.length, ...semilla());
}

export function buscarSujetoPorId(id: string): SujetoDirectorio | undefined {
  return sujetos.find((sujeto) => sujeto.id === id);
}

export function buscarSujetoPorSub(sub: string): SujetoDirectorio | undefined {
  return sujetos.find((sujeto) => sujeto.idp_subject === sub);
}

/** Id para un alta nueva: el siguiente número libre, sin chocar con ids sembrados. */
export function siguienteIdSujeto(): string {
  const mayor = sujetos.reduce((maximo, sujeto) => {
    const numero = Number(sujeto.id.replace(/^SUJ-/, ''));
    return Number.isFinite(numero) ? Math.max(maximo, numero) : maximo;
  }, 0);
  return `SUJ-${String(mayor + 1).padStart(3, '0')}`;
}

/** Clientes efectivos dentro de `lista`: propios más los de los subordinados (DEC-140 #2). */
function clientesEfectivosEn(
  lista: readonly SujetoDirectorio[],
  sujeto: SujetoDirectorio,
  visitados = new Set<string>(),
): string[] {
  visitados.add(sujeto.id);
  const resultado = new Set(sujeto.clientes);
  for (const subId of sujeto.subordinados) {
    const subordinado = lista.find((candidato) => candidato.id === subId);
    if (!subordinado || visitados.has(subordinado.id)) continue;
    for (const cliente of clientesEfectivosEn(lista, subordinado, visitados)) {
      resultado.add(cliente);
    }
  }
  return [...resultado];
}

/** Clientes efectivos de un sujeto del directorio vivo, por jerarquía. */
export function clientesEfectivos(sujeto: SujetoDirectorio): string[] {
  return clientesEfectivosEn(sujetos, sujeto);
}

/** Forma de wire del alcance de un sujeto. */
export function alcanceDeSujeto(sujeto: SujetoDirectorio): AlcanceSujeto {
  return {
    clientes_ids: [...sujeto.clientes],
    clientes_efectivos_ids: clientesEfectivos(sujeto),
    // Retirados por DEC-149 #18: el contrato aún los exige, siempre vacíos.
    unidades_ids: [],
    subordinados_ids: [...sujeto.subordinados],
    unidades_efectivas_ids: [],
  };
}

/**
 * Clientes que puede ver quien hace la petición. `null` significa sin restricción por
 * cliente (Jefe Operativo, Administrador y los roles que no tienen alcance). Un rol con
 * alcance cuyo usuario no está en el directorio, o está desactivado, no ve ningún cliente:
 * ante la duda el mock niega, como lo haría el servidor.
 */
export function clientesVisiblesPara(
  rol: Rol | null,
  sub: string | null,
): readonly string[] | null {
  if (rol === null || !ROLES_CON_ALCANCE.includes(rol)) return null;
  const sujeto = sub === null ? undefined : buscarSujetoPorSub(sub);
  if (!sujeto || !sujeto.activo || sujeto.rol !== rol) return [];
  return clientesEfectivos(sujeto);
}

/** Clientes efectivos de la cuenta demo de cada rol con alcance, tal como salen de la semilla. */
export function clientesEfectivosDemoPorRol(): Readonly<Record<string, readonly string[]>> {
  const base = semilla();
  const efectivos = (cuenta: string): readonly string[] => {
    const sujeto = base.find((candidato) => candidato.idp_subject === subDeCuentaDemo(cuenta));
    return sujeto ? clientesEfectivosEn(base, sujeto) : [];
  };
  return {
    [Rol.Monitorista]: efectivos('monitorista'),
    [Rol.Supervisor]: efectivos('supervisor'),
    [Rol.Coordinador]: efectivos('coordinador'),
  };
}
