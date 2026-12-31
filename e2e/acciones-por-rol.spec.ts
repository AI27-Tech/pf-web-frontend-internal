/*
 * Matriz rol por acción sobre las pantallas del viaje, contra el bundle mock.
 *
 * Cada fila fija qué botones de acción ve un rol en una pantalla y un viaje de la semilla. Es la
 * afordancia de interfaz (capacidades, M4 a M7); la autoridad real es el `403` y el `404` del BFF,
 * que se prueban en los flujos de cada rol. La tabla es el resultado que fija la sección de
 * permisos y no se deriva del código de la aplicación: si la matriz cambia, esta prueba falla.
 *
 * Matriz completa y su origen: `docs/pruebas/matriz-flujos-por-rol.md`.
 */
import { expect, test } from '@playwright/test';
import { entrarA, type Cuenta } from './support/sesion';

interface Caso {
  readonly cuenta: Cuenta;
  readonly pantalla: string;
  readonly ruta: string;
  readonly visibles: readonly string[];
  readonly ausentes: readonly string[];
  /**
   * Texto que prueba que la pantalla ya cargó sus datos. Solo hace falta cuando el rol no tiene
   * ninguna acción visible que sirva de señal; sin él, la ausencia de un botón no distingue entre
   * «no lo tiene» y «aún no cargó».
   */
  readonly cargado?: string;
}

/** Las acciones de un viaje en curso las tienen el monitoreo y, al mismo nivel, el administrador. */
const MONITOREO: readonly Cuenta[] = ['monitorista', 'supervisor', 'coordinador'];

const CASOS: readonly Caso[] = [
  // Detalle de un viaje aprobado sin escolta (VJ-1002)
  {
    cuenta: 'operador',
    pantalla: 'detalle de un viaje aprobado',
    ruta: '/viajes/VJ-1002',
    visibles: ['Asignar escolta', 'Corregir fecha y hora'],
    ausentes: ['Editar ETA', 'Activar emergencia', 'Cerrar servicio'],
  },
  ...MONITOREO.map((cuenta): Caso => ({
    cuenta,
    pantalla: 'detalle de un viaje aprobado',
    ruta: '/viajes/VJ-1002',
    visibles: ['Editar ETA', 'Activar emergencia'],
    ausentes: ['Asignar escolta', 'Corregir fecha y hora', 'Cerrar servicio'],
  })),
  {
    cuenta: 'administrador',
    pantalla: 'detalle de un viaje aprobado',
    ruta: '/viajes/VJ-1002',
    visibles: ['Asignar escolta', 'Corregir fecha y hora', 'Editar ETA', 'Activar emergencia'],
    ausentes: ['Cerrar servicio'],
  },
  // Detalle de un viaje en recorrido (VJ-1006)
  {
    cuenta: 'operador',
    pantalla: 'detalle de un viaje en recorrido',
    ruta: '/viajes/VJ-1006',
    visibles: ['Cerrar servicio'],
    ausentes: ['Avanzar a: Arribo a destino', 'Editar ETA', 'Activar emergencia'],
  },
  ...MONITOREO.map((cuenta): Caso => ({
    cuenta,
    pantalla: 'detalle de un viaje en recorrido',
    ruta: '/viajes/VJ-1006',
    visibles: ['Avanzar a: Arribo a destino', 'Editar ETA', 'Activar emergencia'],
    ausentes: ['Cerrar servicio', 'Corregir fecha y hora'],
  })),
  {
    cuenta: 'administrador',
    pantalla: 'detalle de un viaje en recorrido',
    ruta: '/viajes/VJ-1006',
    visibles: ['Cerrar servicio', 'Avanzar a: Arribo a destino', 'Editar ETA'],
    ausentes: [],
  },
  // Retroceder un estado («Pasar a») es del supervisor, el coordinador y el administrador (VJ-1004).
  // El monitorista no se prueba aquí: VJ-1004 es de Cliente Sur y queda fuera de su alcance.
  {
    cuenta: 'operador',
    pantalla: 'detalle de un viaje en arribo a destino',
    ruta: '/viajes/VJ-1004',
    visibles: ['Cerrar servicio'],
    ausentes: ['Pasar a: En recorrido', 'Avanzar a: En descarga'],
  },
  ...(['supervisor', 'coordinador'] as const).map((cuenta): Caso => ({
    cuenta,
    pantalla: 'detalle de un viaje en arribo a destino',
    ruta: '/viajes/VJ-1004',
    visibles: ['Pasar a: En recorrido', 'Avanzar a: En descarga'],
    ausentes: ['Cerrar servicio'],
  })),
  {
    cuenta: 'administrador',
    pantalla: 'detalle de un viaje en arribo a destino',
    ruta: '/viajes/VJ-1004',
    visibles: ['Pasar a: En recorrido', 'Pasar a: En descarga', 'Cerrar servicio'],
    ausentes: [],
  }, // Ficha técnica (VJ-1001)
  {
    cuenta: 'operador',
    pantalla: 'ficha técnica',
    ruta: '/viajes/VJ-1001/ficha',
    visibles: [],
    ausentes: ['Editar ficha', 'Activar emergencia'],
    cargado: 'Datos conocidos del viaje',
  },
  ...[...MONITOREO, 'administrador' as const].map((cuenta): Caso => ({
    cuenta,
    pantalla: 'ficha técnica',
    ruta: '/viajes/VJ-1001/ficha',
    visibles: ['Editar ficha'],
    ausentes: [],
  })),
  // Histórico con una incidencia abierta (VJ-1010): resolverla es del supervisor y el coordinador
  {
    cuenta: 'operador',
    pantalla: 'histórico con una incidencia abierta',
    ruta: '/viajes/VJ-1010/historico',
    visibles: [],
    ausentes: ['Nueva nota', 'Marcar incidencia', 'Abrir estadía', 'Resolver incidencia'],
    cargado: 'Incidencias abiertas',
  },
  {
    cuenta: 'monitorista',
    pantalla: 'histórico con una incidencia abierta',
    ruta: '/viajes/VJ-1010/historico',
    visibles: ['Nueva nota', 'Marcar incidencia', 'Abrir estadía'],
    ausentes: ['Resolver incidencia'],
  },
  ...(['supervisor', 'coordinador', 'administrador'] as const).map((cuenta): Caso => ({
    cuenta,
    pantalla: 'histórico con una incidencia abierta',
    ruta: '/viajes/VJ-1010/historico',
    visibles: ['Nueva nota', 'Resolver incidencia'],
    ausentes: [],
  })),
  // Expediente y evidencia (VJ-1001): consulta de monitoreo; el Jefe Operativo no los usa
  {
    cuenta: 'operador',
    pantalla: 'expediente y evidencia',
    ruta: '/viajes/VJ-1001/expediente',
    visibles: [],
    ausentes: ['Descargar expediente', 'Subir evidencia'],
    cargado: 'Tu rol no tiene acceso al expediente de este viaje.',
  },
  ...[...MONITOREO, 'administrador' as const].map((cuenta): Caso => ({
    cuenta,
    pantalla: 'expediente y evidencia',
    ruta: '/viajes/VJ-1001/expediente',
    visibles: ['Descargar expediente', 'Subir evidencia'],
    ausentes: [],
  })),
];

for (const caso of CASOS) {
  test(`${caso.cuenta} en ${caso.pantalla} (${caso.ruta})`, async ({ page }) => {
    await entrarA(page, caso.cuenta, caso.ruta);
    const acciones = page.locator('main');
    if (caso.cargado) await expect(acciones.getByText(caso.cargado).first()).toBeVisible();

    for (const nombre of caso.visibles) {
      await expect(
        acciones.getByRole('button', { name: nombre, exact: true }),
        `${caso.cuenta} debe ver «${nombre}»`,
      ).toBeVisible();
    }
    // Las ausencias se comprueban después de las presencias: las acciones aparecen tras los datos.
    for (const nombre of caso.ausentes) {
      await expect(
        acciones.getByRole('button', { name: nombre, exact: true }),
        `${caso.cuenta} no debe ver «${nombre}»`,
      ).toHaveCount(0);
    }
  });
}

test('el Monitorista no ve un viaje fuera de su alcance de clientes', async ({ page }) => {
  // VJ-1004 es de Cliente Sur, que no está en el alcance de la cuenta de monitorista.
  await entrarA(page, 'monitorista', '/viajes/VJ-1004');
  await expect(page.getByText('Viaje no encontrado')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cerrar servicio' })).toHaveCount(0);
});
