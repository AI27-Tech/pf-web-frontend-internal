# Matriz de pruebas e2e: flujos por rol del panel interno

Tarjeta de Trello «Validar los flujos del panel interno por rol». Este documento fija qué debe ver
y hacer cada rol, y dice qué prueba e2e lo comprueba. Las pruebas corren contra el bundle mock
(`pnpm test:e2e`), así que validan la interfaz y las reglas del `bff` simulado, no el `bff` real.

## Fuente del resultado esperado

El resultado esperado sale de la sección de permisos, no del código de la aplicación:

- Capacidades por rol: `src/lib/permisos/capacidades.ts` (spec `afinacion-roles-modulo-a-modulo`) y
  sus excepciones del administrador en `src/lib/permisos/excepciones.ts`.
- Decisiones: DEC-060 (permisos), DEC-131 y DEC-135 (emergencias y conversaciones), DEC-149 (alcance
  del monitoreo), DEC-152 (conversaciones y clientes), DEC-156 #4 (inicio del administrador).

Las tablas de las pruebas (`ESPERADO` en `inicio-y-menu-por-rol.spec.ts` y `CASOS` en
`acciones-por-rol.spec.ts`) repiten estos resultados a mano. Si la matriz cambia, la prueba falla y
obliga a revisar el cambio. La interfaz solo muestra u oculta; la autoridad real es el `403` y el
`404` del `bff`.

## 1. Pantalla de inicio y menú por rol

Prueba: `e2e/inicio-y-menu-por-rol.spec.ts` (una por cuenta demo).

| Cuenta          | Inicio                  | Menú lateral                                                                                            |
| --------------- | ----------------------- | ------------------------------------------------------------------------------------------------------- |
| `operador` (JO) | `/jefe-operativo/panel` | Pendientes, Solicitudes, Viajes, Roster, Catálogos                                                      |
| `monitorista`   | `/monitoreo/dashboard`  | Dashboard, Viajes, Reportes                                                                             |
| `supervisor`    | `/monitoreo/dashboard`  | Dashboard, Viajes, Conversaciones, Emergencias, Reportes                                                |
| `coordinador`   | `/monitoreo/dashboard`  | Dashboard, Viajes, Conversaciones, Emergencias, Catálogos, Reportes                                     |
| `ejecutivo`     | `/conversaciones`       | Conversaciones                                                                                          |
| `reaccion`      | `/emergencias`          | Emergencias                                                                                             |
| `administrador` | `/monitoreo/dashboard`  | Dashboard, Pendientes, Solicitudes, Viajes, Roster, Conversaciones, Catálogos, Reportes, Administración |
| `cotizacion`    | `/solicitudes`          | Solicitudes                                                                                             |

El administrador no ve Emergencias: el `bff` le responde `403` en la bandeja (DEC-130 a DEC-132).

## 2. Acciones por rol en las pantallas del viaje

Prueba: `e2e/acciones-por-rol.spec.ts`. Cada fila es un caso; `—` significa que el rol no ve la
acción. «Monitoreo» agrupa a `monitorista`, `supervisor` y `coordinador`.

| Pantalla (viaje de la semilla)             | Acción                                 | JO  | Monitoreo | Supervisor y coordinador | Administrador |
| ------------------------------------------ | -------------------------------------- | --- | --------- | ------------------------ | ------------- |
| Detalle, aprobado (VJ-1002)                | Asignar escolta, Corregir fecha y hora | Sí  | —         | —                        | Sí            |
| Detalle, aprobado (VJ-1002)                | Editar ETA, Activar emergencia         | —   | Sí        | Sí                       | Sí            |
| Detalle, en recorrido (VJ-1006)            | Cerrar servicio                        | Sí  | —         | —                        | Sí            |
| Detalle, en recorrido (VJ-1006)            | Avanzar a: Arribo a destino            | —   | Sí        | Sí                       | Sí            |
| Detalle, arribo a destino (VJ-1004)        | Pasar a: En recorrido (retroceder)     | —   | n/d       | Sí                       | Sí            |
| Ficha técnica (VJ-1001)                    | Editar ficha                           | —   | Sí        | Sí                       | Sí            |
| Histórico con incidencia abierta (VJ-1010) | Nueva nota, Marcar incidencia, Estadía | —   | Sí        | Sí                       | Sí            |
| Histórico con incidencia abierta (VJ-1010) | Resolver incidencia                    | —   | —         | Sí                       | Sí            |
| Expediente y evidencia (VJ-1001)           | Descargar expediente, Subir evidencia  | —   | Sí        | Sí                       | Sí            |

n/d: no se prueba. VJ-1004 es de Cliente Sur y queda fuera del alcance del monitorista.

Alcance: el monitorista no ve VJ-1004 (Cliente Sur, fuera de su alcance) y recibe «Viaje no
encontrado» (DEC-149 #18).

Expediente: el Jefe Operativo que entra por URL ve «Expediente no disponible. Tu rol no tiene acceso al expediente de este viaje.» con el enlace «Volver al viaje», en lugar de las acciones.

## 3. Flujos de punta a punta

| Flujo de la tarjeta                      | Rol(es)                         | Prueba                                                                          |
| ---------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------- |
| Inicio de sesión y pantalla de inicio    | Todos                           | `inicio-y-menu-por-rol.spec.ts`, `login.spec.ts`, `inicio-por-rol.spec.ts`      |
| Corte de sesión por `401`                | Jefe Operativo                  | `session-cut.spec.ts`                                                           |
| Crear viaje                              | Jefe Operativo                  | `viajes-jefe-operativo.spec.ts`: crea un viaje y aparece aprobado               |
| Aprobar (solicitud pagada)               | Jefe Operativo                  | `solicitudes-y-catalogos.spec.ts`: aprueba SOL-1003 y el viaje aparece aprobado |
| Asignar escolta y marcar apto            | Jefe Operativo                  | `viajes-jefe-operativo.spec.ts`                                                 |
| Cerrar (normal y por incidencia)         | Jefe Operativo                  | `viajes-jefe-operativo.spec.ts`                                                 |
| Avance de estado y ETA                   | Monitorista                     | `viajes-monitorista.spec.ts`                                                    |
| Ficha técnica                            | Monitorista                     | `viajes-monitorista.spec.ts`: edita las placas del tracto                       |
| Histórico: nota e incidencia             | Monitorista                     | `viajes-monitorista.spec.ts`                                                    |
| Activar emergencia                       | Monitorista                     | `emergencias.spec.ts`                                                           |
| Atender emergencia (reclamar y resolver) | Reacción                        | `emergencias.spec.ts`                                                           |
| Cerrar emergencia resuelta               | Monitorista                     | `emergencias.spec.ts`                                                           |
| Conversaciones                           | Ejecutivo; Supervisor (lectura) | `conversaciones.spec.ts`                                                        |
| Dashboard                                | Monitorista                     | `dashboard-y-expediente.spec.ts`                                                |
| Expediente y evidencia                   | Monitorista                     | `dashboard-y-expediente.spec.ts`: sube evidencia y descarga el expediente       |
| Roster                                   | Jefe Operativo                  | `roster.spec.ts` (alta de unidad)                                               |
| Catálogos                                | Coordinador; JO (lectura)       | `solicitudes-y-catalogos.spec.ts`: alta de vehículo; el JO no escribe           |

## 4. Lo que todavía no recorre ningún e2e

- Crear un viaje eligiendo unidades del roster desde el formulario (queda «aprobado y asignado»).
- Abrir y cerrar una estadía, y resolver una incidencia.
- Transferir, devolver al pool y marcar atendida una conversación; la conversación de una solicitud
  (`cotizacion`).
- Devolver una emergencia al pool y anotar un caso ajeno (supervisor y coordinador).
- Administración de usuarios y organizaciones, y cotizar, reprogramar y confirmar pago.
- Los errores `403` y `404` del `bff` en pleno flujo. Hoy solo se comprueba la afordancia de la
  interfaz y el `404` por alcance.

## 5. Hallazgos al escribir las pruebas

Resueltos en la misma rama, en un commit aparte:

1. **Panel del Jefe Operativo con texto interno.** `/jefe-operativo/panel` mostraba «E8-T20 —
   Contenido pendiente. Aquí irán: roster de unidades, asignación de viajes, cierre de viajes.»,
   un código de historia visible. Se quitó; `inicio-y-menu-por-rol.spec.ts` comprueba que ninguna
   pantalla de inicio diga «Contenido pendiente».
2. **Bandeja de conversaciones sin `h1`.** Su título era un `h2`. Ahora es `h1` cuando la bandeja
   es la página y sigue siendo `h2` cuando va debajo del encabezado de solicitudes
   (`ConversacionesLayout`). El e2e vuelve a exigir `level: 1` en todas las cuentas.

Falso positivo: se había anotado que el Jefe Operativo veía en blanco `/viajes/:id/expediente`. Con
la pantalla ya cargada ve «Sin permiso. Tu rol no tiene acceso a esta pantalla.» La captura inicial
se tomó antes de que cargara. `acciones-por-rol.spec.ts` ahora espera ese mensaje.

Siguen abiertos:

3. **Cliente como identificador en el detalle.** El detalle del viaje muestra `CLI-1002` en
   «Cliente» cuando se abre por URL, mientras la bandeja del mismo viaje muestra «Cliente Centro». No es
   una brecha del contrato (`ViajeInterno` solo trae `cliente_id`): `useDetalleViaje` no pide
   `/clientes` a propósito y solo usa el nombre si ya está en caché. Para mostrarlo siempre hay que
   decidir si el detalle puede pedir ese listado (todos los roles internos tienen
   `clientes.listar`).
4. **Fecha tecleada sin confirmar.** En `DateInput`, una fecha escrita no se confirma hasta que el
   campo pierde el foco, y abrir el selector de hora no se lo quita. Mientras tanto «Confirmar
   creación» sigue deshabilitado y el campo se marca inválido aunque se vea la fecha. Es de la
   librería; las pruebas dan un `Tab` después de teclearla.

## 6. Cómo correr y qué esperar

```
pnpm test:e2e                                    # todo; construye el bundle mock y lo sirve en 4174
pnpm exec playwright test e2e/emergencias.spec.ts
```

- El mock responde con 2.5 s de latencia por petición. Por eso `playwright.config.ts` fija 90 s por
  prueba y 30 s por expectativa.
- Cada prueba abre un contexto nuevo. El almacén del mock vive en su `localStorage`, así que parte
  siempre de la misma semilla y las pruebas no dependen del orden.
- La sesión solo vive en memoria: se entra por `/login?redirect=<destino>` (`e2e/support/sesion.ts`).
- Los campos de fecha, hora y checkbox de la librería no admiten `fill` ni `check`; los helpers
  están en `e2e/support/formularios.ts`.
