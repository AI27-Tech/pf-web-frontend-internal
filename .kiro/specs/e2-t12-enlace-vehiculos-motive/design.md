# Design Document

## Overview

Diseño del **enlace de vehículos de Motive** (E2-T12, DEC-163, E5-HU-039) en el panel interno: las columnas «Motive» e «ID en Motive» de la tabla de vehículos, el icono de enlace en «Acciones» y el modal «Vehículo en Motive», todo en la pestaña «Vehículos» de `/catalogos`. El rediseño aprobado en DEC-173 retiró la tarjeta «sin enlazar» y el segundo modal de confirmación, agregó el filtro «Enlace» a la tabla y conservó el contador de la cabecera (DEC-169 #4). Se construye sobre las convenciones de `pf-web-frontend-internal` (TanStack Query, capas `lib/contracts` → `lib/api` → `features`, `@ai27-tech/ui`, MSW en `src/mocks/`), igual que `features/catalogos`.

El frontend no resuelve dominio. El `bff` aplica la guarda de rol, la vigencia, la unicidad y la precedencia de errores; la interfaz deriva afordancias (qué mostrar o habilitar) y clasifica respuestas. La decisión del servidor prevalece siempre.

**Marca de origen.** Los elementos con etiqueta **[PROPUESTA]** son decisiones de ubicación, disposición y texto pendientes de validar con Producto y Diseño. No vienen del contexto ni del contrato.

### Fuentes y versiones verificadas

- **Contexto:** `ai27-platform-context` en `90ba4f4` (último `origin/main`; árbol limpio). HU `docs/hu/v2/E5-HU-039-enlazar-vehiculos-de-motive.md`; DEC-163 (#1 a #17); tarea E2-T12 en `docs/historias-tecnicas/v2/E2-seguimiento-gps-motive.md`; brief `.scratch/brief-enlace-motive-panel/BRIEF-ANGEL.md` (2026-12-04). **DEC-169** (2026-12-08, Lead; DECIDIDA con pendientes), registrada en `argos-context/decision-log.md` (`ai27-platform-context` en `892108a`). El rediseño lo aprobó el Lead en **DEC-173** (2026-12-10, `ai27-platform-context` en `688256c`): sin tarjeta, con filtro «Sin enlazar» y contador conservado.
- **Contrato:** `v0.1.0-tracer.55` (último publicado), leído con `git show` sobre `contracts/openapi/bff.yaml`. Las rutas del enlace son **idénticas** en `tracer.53` y `tracer.55`. El checkout local de `pf-pkg-contracts` está en la rama `feat/ficha-tecnica-e-historico-tracer21` (`d2a3de2`), distinta del tag: no se leyó de ahí.
- **Pin del panel:** `@ai27-tech/contracts@0.1.0-tracer.48`, anterior al último publicado y **sin** estas operaciones. Entre `tracer.48` y `tracer.55` el `bff.yaml` cambia con 1058 líneas agregadas y 32 retiradas, sin `operationId` retirado. **El Lead aprobó subir a `tracer.55` el 2026-12-08** (B-4 cerrada).
- **UI:** `@ai27-tech/ui@0.3.0-beta.2`, verificada en `node_modules`. Existen `Modal`, `Badge`, `Table`, `Select` (variante `searchable`), `Alert`, `EmptyState`, `Skeleton`, `SkeletonTable`, `Section`, `DescriptionList`, `Toast`, `Stack`, `Inline`, `Grid`, `FormField`. **No existe** `ConfirmDialog`; `Pagination` es por página numérica, no por cursor.

### Superficie contractual consumida (verificada en `bff.yaml`, tracer.55)

| operationId                       | Método y ruta                                     | Éxito                                                                     | Errores declarados      |
| --------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------- |
| `obtenerEnlaceMotiveVehiculo`     | `GET /api/v1/vehiculos/{id}/enlace-motive`        | `200 EnlaceMotiveVehiculo` `{ vehiculo_id, vigente \| null, historia[] }` | 401, 403, 404           |
| `crearEnlaceMotive`               | `POST /api/v1/vehiculos/{id}/enlace-motive`       | `201 EnlaceMotive`                                                        | 400, 401, 403, 404, 409 |
| `cambiarEnlaceMotive`             | `PUT /api/v1/vehiculos/{id}/enlace-motive`        | `200 EnlaceMotive`                                                        | 400, 401, 403, 404, 409 |
| `quitarEnlaceMotive`              | `DELETE /api/v1/vehiculos/{id}/enlace-motive`     | `204`                                                                     | 401, 403, 404           |
| `listarEnlacesMotive`             | `GET /api/v1/enlaces-motive?cursor&solo_vigentes` | `200 PaginaEnlacesMotive`                                                 | 400, 401, 403           |
| `listarVehiculosMotiveSinEnlazar` | `GET /api/v1/vehiculos-motive/sin-enlazar?cursor` | `200 PaginaVehiculosMotiveSinEnlazar`                                     | 400, 401, 403           |

Cuerpo de crear y cambiar: `EnlaceMotiveEntrada` `{ vehicle_id }`, `additionalProperties: false`, `pattern ^\S+$`. Precedencia de errores de crear: `404` (vehículo no existe) → `409` (vehículo `inactiva`) → `409` (ya tiene enlace vigente, o el `vehicle_id` ya está enlazado a otro). Cambiar: `404` (vehículo) → `409` (`inactiva`) → `404` (sin enlace vigente) → `409` (`vehicle_id` nuevo ya enlazado a otro). Quitar: `404` si el vehículo no existe **o** no tiene enlace vigente. `sugerencias` siempre es un arreglo (`[]`, nunca `null`) y solo trae vehículos del catálogo `activa` y sin enlace vigente.

La **lectura y escritura** las hacen solo `administrador`, `coordinador` y `jefe_operativo` (DEC-163 #3); el resto recibe `403` antes de consultar el recurso.

## Architecture

### Qué se construye y dónde

| Bloque                                    | Qué incluye                                                                                                                                                      | Requisitos   |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| **A. Base**                               | Subir el pin del contrato; tipos del enlace; wrapper `lib/api/enlacesMotive.ts`; capacidad `catalogos.enlazarMotive`; mocks de las seis rutas                    | R1, R9       |
| **B. Tabla y modal «Vehículo en Motive»** | Columnas «Motive» e «ID en Motive», icono en «Acciones», modal con pestañas «Enlace» e «Historia», sugerencias, enlazar, cambiar, quitar (confirmación en línea) | R2 a R8, R11 |
| **C. Cierre**                             | Pruebas por rol, e2e con `demo.sh up --gps`, CHANGELOG                                                                                                           | R10          |

### Vista de capas

```
routes/_private/catalogos.tsx                 (sin cambio: monta <Catalogos />)
        │
        ▼
features/catalogos/
  Catalogos.tsx               + prop `enlaza` hacia la tabla y <ContadorSinEnlazar /> en la cabecera (cambio acotado)
  SeccionVehiculos.tsx        + columnas «Motive» e «ID en Motive», icono en «Acciones» antes de «Editar», <EnlaceMotiveDialog />
  afordancias.ts              + puedeEnlazarMotive(rol)
  enlaceMotive/
    EnlaceMotiveDialog.tsx    modal «Vehículo en Motive»: esqueleto, resumen, pestañas Enlace e Historia, acciones y confirmación en línea
    EsqueletoEnlace.tsx       esqueleto del modal y del selector, con la forma del contenido
    EnlaceVigente.tsx         resumen: vehículo, estado, vehicle_id y vigente_desde
    ContadorSinEnlazar.tsx    Badge neutro «N sin enlazar» para la cabecera de Catálogos (DEC-169 #4)
    EstadoEnlace.tsx          Badge «Enlazado» (secure) o «Sin enlazar» (neutro)
    CeldaMotive.tsx           CeldaMotive (estado) y CeldaIdMotive (vehicle_id); solo informativas
    AccionMotive.tsx          botón de solo icono de «Acciones»
    HistoriaEnlaces.tsx       Timeline de solo lectura con causa de cierre
    SelectorVehiculoMotive.tsx   Select searchable; marca y lista primero las opciones «Sugerido»
    useEnlaceMotive.ts        queries y mutaciones
    mensajes.ts               textos, causa de cierre y clasificación de errores
    ordenSinEnlazar.ts        función pura: orden por number, vacíos al final (D-9)
        │  usan
        ▼
lib/api/enlacesMotive.ts       wrapper de las seis operaciones sobre `request`
lib/contracts/enlacesMotive.ts re-exporta tipos de `components['schemas']`
lib/permisos/capacidades.ts    + 'catalogos.enlazarMotive': [JO, COO]  (ADM se suma por defecto)
mocks/enlacesMotive.ts         seis rutas MSW, tres casos de vehículo y cinco vehículos de Motive
```

### Decisiones de diseño

**D-1. Capacidad propia, no `catalogos.escribir`.** `catalogos.escribir` es `[COO]` (+ `ADM`); el `jefe_operativo` enlaza (DEC-163 #3) pero no edita catálogos. Se agrega `'catalogos.enlazarMotive': [JO, COO]` en `capacidades.ts`; `ADM` se suma por defecto (línea 126). Hoy coincide con los tres roles de `catalogos.ver`, así que el rol sin permiso ni siquiera entra a `/catalogos`. La capacidad existe para no acoplar el enlace a la edición. `afordancias.ts` la expone como `puedeEnlazarMotive(rol)`. La autoridad real es el `403` del `bff`.

**D-2. [PROPUESTA] Un modal por vehículo, abierto desde un icono en «Acciones».** Pedido del equipo el 2026-12-08. La columna «Acciones» ahora existe con `catalogos.escribir` o con `catalogos.enlazarMotive`; el icono de enlace (`Link2`, `Button` `ghost` de solo icono con `aria-label` y `title`) va **antes** de «Editar» para que la columna se vea igual en todas las filas, y no se ofrece a un vehículo `inactiva` ni mientras los enlaces cargan o fallan. Las columnas «Motive» (estado) e «ID en Motive» (`vehicle_id`) son solo informativas y no son botones. El modal es un `Modal` de la librería, separado del de edición (`VehiculoForm`), porque el `jefe_operativo` no ve «Editar».

**D-3. Sin tarjeta «sin enlazar»; filtro «Enlace» en la tabla (DEC-173 #1).** La tabla de vehículos lleva un filtro «Enlace» con «Enlazado» y «Sin enlazar». El estado se deriva en el cliente de `listarEnlacesMotive` y se agrega a cada fila como propiedad `enlace` solo para filtrar (`VehiculoConEnlace`); al abrir el modal o el formulario se usa el vehículo original del `bff`. «Sin enlazar» deja los vehículos `activa` sin enlace vigente; los `inactiva` y los de estado desconocido no aparecen. Un vehículo de Motive sin par en el catálogo no está en el filtro: se ve en el selector y en el contador (DEC-173 #2).
**D-4. Recorrer el cursor completo, como `listarVehiculos`.** Se reutiliza el patrón `todasLasPaginas` de `lib/api/catalogos.ts` (atajo documentado: un cursor repetido se trata como fin). El selector del modal y el contador comparten **una** consulta (`sin-enlazar`), así que no hay doble petición ni «Cargar más». El recorrido tiene un tope de 50 páginas (`MAX_PAGINAS`, DEC-169 #8 y DEC-173 #5); al llegar al tope el wrapper marca la lista como `parcial` y la interfaz avisa y el servidor decide el tamaño de página, hasta 100: el contrato no tiene parámetro de límite. Esto evita depender de una `Pagination` por cursor que la librería no tiene (B-3) y es lo que permite ordenar por `number` en el panel (D-9): el orden solo es correcto si ya se tienen todas las filas. Supuesto: decenas de vehículos, no miles (DEC-163 #7: «todas las unidades llevarán Motive»; el catálogo de referencia es de ~100). Si la flota crece, se pagina en la interfaz.

**D-5. Sugerencias dentro del modal.** El `bff` entrega `sugerencias` por vehículo de Motive. Para el vehículo abierto, el modal toma los elementos de la lista cuyas `sugerencias` incluyen su `id`, muestra un aviso, y `SelectorVehiculoMotive` los lista primero con la marca «Sugerido ·». Nunca se preselecciona ninguno. No se calcula nada en el cliente: el `bff` ya filtra por vehículos `activa` y sin enlace vigente.
**D-6. Los `409` llevan un mensaje genérico y se previenen en la interfaz (decisión del Lead, 2026-12-08).** `bff.yaml` no enumera códigos para estos `409`; el Lead decidió no depender de ellos (B-1 cerrada). La interfaz:

1. evita provocar las causas que conoce: no ofrece enlazar ni cambiar un vehículo `inactiva`, no hace `POST` sobre uno con enlace vigente (usa `PUT`) y en la elección manual solo ofrece vehículos `activa` sin enlace vigente;
2. ante un `409`, muestra el mensaje genérico de R8.3, conserva la selección y refresca el estado;
3. no ramifica por `error.codigo` ni por `mensaje`; solo por `status`.
   Si más adelante el contrato publica códigos, se agrega un mensaje por causa sin cambiar el diseño.

**D-7. La confirmación va en línea, dentro del modal.** Cambiar y quitar muestran un `Alert` `warning` con el texto específico (posiciones conservadas, vehículo vuelve a «pendiente») y los botones «Cancelar» y «Sí, cambiar enlace» o «Sí, quitar enlace». No hay un segundo modal. No se declara un `ConfirmDialog` local (B-2).
**D-8. Refresco por invalidación.** Cada mutación exitosa invalida tres claves y no actualiza el caché a mano: `['catalogos','enlace-motive',vehiculoId]`, `['catalogos','motive','sin-enlazar']` y `['catalogos','motive','enlaces']`. El estado mostrado siempre es el que devuelve el `bff`.

**D-9. Orden por `number` en el panel, vacíos al final (decisión del Lead, 2026-12-08).** `ordenSinEnlazar(items)` es una función pura: ordena de forma ascendente por `number` y deja al final los elementos con `number` `null` o vacío, en el orden en que llegaron del `bff`. La comparación es alfanumérica natural (`B2` antes que `B10`) [PROPUESTA: el Lead no precisó el criterio]. Se hace en el panel porque `bff.yaml` fija el orden por `vehicle_id` y no lo garantiza por `number`. Es válido ordenar aquí solo porque D-4 recorre todas las páginas.

**D-10. El estado se calcula con un solo `listarEnlacesMotive` `solo_vigentes=true`; el contador sigue en la cabecera (DEC-169 #4, DEC-173 #4).** `useEnlacesVigentes` alimenta las dos columnas, el icono y el filtro. Si la consulta falla o llega al tope, la tabla muestra «Sin dato» (no «Sin enlazar»), oculta el icono y retira el filtro «Enlace» (limpia su selección si estaba aplicado). `ContadorSinEnlazar` muestra un `Badge` neutro «N sin enlazar» en la cabecera, solo con `puedeEnlazarMotive`, reutilizando `useSinEnlazar` (sin segunda petición): sin número mientras carga o si falla, «0 sin enlazar» con la lista vacía [PROPUESTA] y «N+» si el recorrido llegó al tope, con un `Alert` de cifra parcial (`AvisoSinEnlazarParcial`) en la página y en el modal. Cuenta todos los pendientes: desviación temporal de DEC-169 #4 hasta que se decida dónde se calcula la reserva. El contador y el aviso de página se ven solo en la pestaña «Vehículos» (DEC-173 #4).
**D-11. B2710 y B2711 («en reserva») no se separan todavía.** DEC-173 #3 fija el criterio: una reserva es un vehículo activo del catálogo sin viaje en curso. Siguen pendientes dónde se calcula (`operacion` o `bff`) y cómo se marca en pantalla (B-6). Hasta entonces se muestran como cualquier otro elemento sin sugerencias. No se inventa una marca, un filtro ni una lista aparte.

### Flujo del modal «Vehículo en Motive»

```mermaid
flowchart TD
    F["Fila del vehículo → icono en «Acciones»"] --> C{"catalogos.enlazarMotive y activa?"}
    C -- no --> N["Sin icono; sin peticiones"]
    C -- sí --> L["obtenerEnlaceMotiveVehiculo + listarVehiculosMotiveSinEnlazar"]
    L --> E1{"estado"}
    E1 -- cargando --> S["Esqueleto con la forma del modal"]
    E1 -- 404 --> V["Vehículo ya no existe → recargar lista"]
    E1 -- error --> R["Estado de error + reintentar"]
    E1 -- datos --> D{"vigente?"}
    D -- "null" --> A["Resumen «Sin enlazar» + aviso si hay sugerido + selector → Enlazar"]
    D -- "no null" --> K["Resumen con vehicle_id + selector → Cambiar; Quitar enlace"]
    A --> P["POST crearEnlaceMotive"]
    K --> Q["Confirmación en línea → PUT cambiarEnlaceMotive / DELETE quitarEnlaceMotive"]
    P --> U["invalidar claves + aviso; la tabla se actualiza"]
    Q --> U
```

## Components and Interfaces

### Componentes de `@ai27-tech/ui`

| Necesidad                                 | Componente                                                | Nota                                                      |
| ----------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------- |
| Modal del enlace                          | `Modal`, `Tabs`                                           | Foco, Escape y retorno del foco los da la librería        |
| Estructura del diálogo                    | `Stack`, `Inline`, `Section`, `DescriptionList`           | Enlace vigente como pares etiqueta-valor                  |
| Estado «Sin enlazar», estado del vehículo | `Badge` (tono neutro)                                     | No se usa el tono de alerta                               |
| Historia de enlaces                       | `Timeline` o `Table`                                      | Elegir al implementar; solo lectura                       |
| Carga                                     | `Skeleton`, `Grid`, `Inline`, `Stack`                     | Esqueleto con la forma del modal                          |
| Selectores                                | `Select` con `variant="searchable"` dentro de `FormField` | Elección de vehículo de Motive y de vehículo del catálogo |
| Sugerencias                               | `Alert` `info` y opciones «Sugerido ·» del `Select`       | Sin preselección                                          |
| Avisos de éxito y error                   | `Toast` (éxito), `Alert` (error dentro del diálogo)       | El `Toast` ya lo usa `Catalogos.tsx`                      |
| Estados vacíos                            | `EmptyState`                                              | Lista sin pendientes; historia vacía                      |
| Acción por fila                           | `Button` `ghost` de solo icono (`lucide-react`)           | Con `aria-label` y `title`                                |

Iconos desde `lucide-react`. Sin colores propios: solo tokens `--ui-*`.

### Capa de datos

```ts
// lib/api/enlacesMotive.ts — wrapper sobre `request`; sin lógica de dominio
obtenerEnlaceVehiculo(vehiculoId, accessToken): Promise<EnlaceMotiveVehiculo>
crearEnlace(vehiculoId, vehicleId, accessToken): Promise<EnlaceMotive>      // POST, 201
cambiarEnlace(vehiculoId, vehicleId, accessToken): Promise<EnlaceMotive>    // PUT, 200
quitarEnlace(vehiculoId, accessToken): Promise<void>                        // DELETE, 204
listarSinEnlazar(accessToken): Promise<VehiculoMotiveSinEnlazar[]>          // todas las páginas
listarEnlacesVigentes(accessToken): Promise<EnlaceMotive[]>                 // solo_vigentes=true, todas las páginas
```

`request` ya conserva `codigo` en `ApiError` y tolera un 2xx sin cuerpo; se verifica el `204` con una prueba (tarea 2.3). Los tipos salen de `components['schemas']` de `@ai27-tech/contracts/openapi/bff` en `lib/contracts/enlacesMotive.ts`, como `lib/contracts/catalogos.ts`. No se escribe a mano ningún tipo de wire.

### Hooks (`useEnlaceMotive.ts`)

| Hook                                          | Clave                                  | Habilitado cuando                                                                                                    |
| --------------------------------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `useEnlaceVehiculo(vehiculoId)`               | `['catalogos','enlace-motive',id]`     | `puedeEnlazarMotive` y el modal está abierto                                                                         |
| `useSinEnlazar()`                             | `['catalogos','motive','sin-enlazar']` | `puedeEnlazarMotive`; alimenta el selector del modal y el contador; devuelve el resultado de `ordenSinEnlazar` (D-9) |
| `useEnlacesVigentes()`                        | `['catalogos','motive','enlaces']`     | `puedeEnlazarMotive`; alimenta las columnas «Motive» e «ID en Motive» y el icono de «Acciones»                       |
| `useEnlazar()`, `useCambiar()`, `useQuitar()` | — (mutaciones)                         | Invalidan las tres claves al éxito                                                                                   |

Todos con `retry: false`, como los demás hooks de Catálogos, y deshabilitados sin `accessToken`.

### Mensajes y clasificación (`mensajes.ts`)

Entrada: `ApiError` (`kind`, `status`, `codigo`). Salida: texto y acción sugerida (`reintentar` | `recargar` | `ninguna`).

| Caso                               | Texto (propuesta)                                                            |
| ---------------------------------- | ---------------------------------------------------------------------------- |
| `prohibido`                        | «No tienes permiso para administrar el enlace con Motive.»                   |
| `invalido` / 400                   | «El identificador de Motive no es válido. Elige otro vehículo.»              |
| `noEncontrado` al crear o cambiar  | «El vehículo ya no existe. Recarga la lista.»                                |
| `noEncontrado` al cambiar o quitar | «El vehículo ya no tiene enlace vigente. Se actualizó el estado.» (refresca) |

| `conflicto` | «El enlace cambió en otra operación o el vehículo de Motive ya está enlazado. Recarga e intenta de nuevo.» |
| `degradado` | «El servicio no está disponible. Reintenta más tarde.» |
| `red` | «No se pudo conectar con el servicio. Revisa la conexión.» |

`causa_cierre`: `cambio` → «Cambio de vehículo de Motive»; `quitado` → «Enlace quitado»; `baja_vehiculo` → «Baja del vehículo»; otro valor → «Enlace cerrado».

### Mocks (`src/mocks/enlacesMotive.ts`)

Seis rutas, con las reglas de precedencia del contrato. Tres vehículos del catálogo para los casos del brief: uno **enlazado** (con historia), uno **sin enlace** y uno **`inactiva`** con historia `baja_vehiculo`. Cinco vehículos de Motive (uno ya enlazado) y cuatro «sin enlazar» **devueltos fuera de orden de `number`**, para ejercitar D-9: uno con **una** sugerencia (B2474), uno **sin** sugerencia (B2710), uno con **dos** sugerencias (B2475, económico repetido) y uno **sin `number`**. El catálogo mock tiene 15 vehículos (B2474, B2475 y otro B2475 se agregan para las sugerencias). Guarda `exigirRol` con los tres roles habilitados y `401` sin token (coherente con `modo-mock-coherencia-datos`). Los `409` del mock responden `409` sin `codigo` reconocido, para ejercitar R8.3.

## Correctness Properties

1. **Ningún enlace sin acción.** Para toda lista de `VehiculoMotiveSinEnlazar`, mientras la persona no active «Enlazar» ni «Cambiar», el número de llamadas a `crearEnlaceMotive` y `cambiarEnlaceMotive` es cero, tenga o no sugerencias. (R4, R7.4)
2. **Cuerpo mínimo.** Para todo `vehicle_id` elegido, el cuerpo enviado tiene exactamente la propiedad `vehicle_id`, no vacía y sin espacios. (R4.3)
3. **Verbo según el estado.** Con `vigente === null` la acción usa `POST`; con `vigente !== null` usa `PUT`, nunca al revés. (R4.3, R5.3)
4. **Ocultar por rol.** Para todo rol fuera de `administrador`, `coordinador` y `jefe_operativo`, el número de peticiones a las seis operaciones es cero y no se renderizan las columnas ni el icono. (R1.2)
5. **Orden por `number`.** Para toda lista recibida, la lista mostrada es una permutación de la recibida, está en orden ascendente por `number`, y los elementos sin `number` quedan al final conservando su orden de llegada. (R7.2)
6. **`sugerencias` vacío no es error.** Para todo vehículo sin sugerencias de Motive, el modal no usa tono de alerta ni marca «Sugerido» y ofrece la elección manual. (R7.5)
7. **Estado derivado del contrato.** Un vehículo `inactiva` nunca muestra «Enlazar» ni «Cambiar». (R4.5)
8. **Estado coherente en la tabla.** Para todo conjunto de enlaces vigentes, la tabla muestra «Enlazado» con su `vehicle_id` en los vehículos enlazados y «Sin enlazar» en tono neutro en los demás, y «No aplica» en los inactivos. (R11)
9. **Reservas sin trato especial.** Mientras B-6 siga abierta, ningún elemento se separa, se oculta ni se marca por su `vehicle_id` o su `number`. (R7.9)

## Error Handling

Los errores se clasifican por `status` y `codigo`, nunca por `mensaje`. Un `403` no cierra la sesión (el wrapper `request` lo trata como `prohibido`, no como `noAutorizado`). Un `401` lo maneja el corte de sesión existente. Lo seleccionado se conserva en todos los fallos; el modal permanece abierto con un `Alert` de error y los botones vuelven a habilitarse.

## Testing Strategy

- **Funciones puras** (`mensajes.ts`, `afordancias.ts`, `ordenSinEnlazar.ts`): causa de cierre, clasificación de errores, `puedeEnlazarMotive` por rol. Se amplía `src/lib/permisos/permisos.test.ts` con la fila nueva.
- **Componentes** (Testing Library + MSW): enlazar, cambiar, quitar, sugerencias 0/1/N, vacío, error, carga, `403`, `404`, `409`.
- **Propiedades**: las nueve de arriba, cada una en su archivo bajo `tests/catalogos/enlaceMotive/`.
- **Por rol**: `jefe_operativo` enlaza sin ver «Editar»; `monitorista` no llega a Catálogos.
- **Esqueleto y carga**: el esqueleto del modal tiene la forma del contenido (prueba con la respuesta retenida); si los enlaces vigentes fallan, la tabla muestra «Sin dato».
- **e2e** (Playwright): flujo completo con `scripts/demo/demo.sh up --gps` cuando `core` suba los pines del enlace; mientras tanto, contra mocks. Se agrega a `e2e/solicitudes-y-catalogos.spec.ts` o a un archivo nuevo, y el `typecheck` de e2e depende de la tarjeta de tooling.
- **Verificación**: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` (con `--mode mock`) en verde.
