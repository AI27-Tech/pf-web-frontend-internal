# Design Document

## Overview

Diseño del **enlace de vehículos de Motive** (E2-T12, DEC-163, E5-HU-039) en el panel interno: la sección «Vehículo en Motive» de cada vehículo y la lista «Vehículos de Motive sin enlazar», ambas en la pestaña «Vehículos» de `/catalogos`. Se construye sobre las convenciones de `pf-web-frontend-internal` (TanStack Query, capas `lib/contracts` → `lib/api` → `features`, `@ai27-tech/ui`, MSW en `src/mocks/`), igual que `features/catalogos`.

El frontend no resuelve dominio. El `bff` aplica la guarda de rol, la vigencia, la unicidad y la precedencia de errores; la interfaz deriva afordancias (qué mostrar o habilitar) y clasifica respuestas. La decisión del servidor prevalece siempre.

**Marca de origen.** Los elementos con etiqueta **[PROPUESTA]** son decisiones de ubicación, disposición y texto pendientes de validar con Producto y Diseño. No vienen del contexto ni del contrato.

### Fuentes y versiones verificadas

- **Contexto:** `ai27-platform-context` en `3505686` (se trajo 1 commit con `git pull --ff-only`; árbol limpio). HU `docs/hu/v2/E5-HU-039-enlazar-vehiculos-de-motive.md`; DEC-163 (#1 a #17); tarea E2-T12 en `docs/historias-tecnicas/v2/E2-seguimiento-gps-motive.md`; brief `.scratch/brief-enlace-motive-panel/BRIEF-ANGEL.md` (2026-12-04).
- **Contrato:** `v0.1.0-tracer.55` (último publicado), leído con `git show` sobre `contracts/openapi/bff.yaml`. Las rutas del enlace son **idénticas** en `tracer.53` y `tracer.55`. El checkout local de `pf-pkg-contracts` está en la rama `feat/ficha-tecnica-e-historico-tracer21` (`d2a3de2`), distinta del tag: no se leyó de ahí.
- **Pin del panel:** `@ai27-tech/contracts@0.1.0-tracer.48`, anterior al último publicado y **sin** estas operaciones. Entre `tracer.48` y `tracer.55` el `bff.yaml` cambia con 1058 líneas agregadas y 32 retiradas, sin `operationId` retirado. Ver B-4.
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

| Bloque                              | Qué incluye                                                                                                                                   | Requisitos  |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| **A. Base**                         | Subir el pin del contrato; tipos del enlace; wrapper `lib/api/enlacesMotive.ts`; capacidad `catalogos.enlazarMotive`; mocks de las seis rutas | R1, R9      |
| **B. Sección «Vehículo en Motive»** | Acción por fila, diálogo, enlace vigente, historia, enlazar, cambiar, quitar                                                                  | R2 a R6, R8 |
| **C. Lista «sin enlazar»**          | Tarjeta sobre la tabla, sugerencias, confirmar, elegir a mano                                                                                 | R7, R8      |
| **D. Cierre**                       | Pruebas por rol, e2e con `demo.sh up --gps`, CHANGELOG                                                                                        | R10         |

### Vista de capas

```
routes/_private/catalogos.tsx                 (sin cambio: monta <Catalogos />)
        │
        ▼
features/catalogos/
  Catalogos.tsx               (sin cambio de estructura)
  SeccionVehiculos.tsx        + columna «Motive» (3 roles) + <SeccionSinEnlazar />   [cambio acotado]
  afordancias.ts              + puedeEnlazarMotive(rol)
  enlaceMotive/
    EnlaceMotiveDialog.tsx    diálogo «Vehículo en Motive»: carga, enlace vigente, historia, acciones
    EnlaceVigente.tsx         vehicle_id + vigente_desde, o «Sin enlazar» neutro
    HistoriaEnlaces.tsx       lista de solo lectura con causa de cierre
    SelectorVehiculoMotive.tsx   Select searchable sobre los «sin enlazar»
    ConfirmarEnlaceDialog.tsx    confirmación de cambiar y de quitar (texto sobre posiciones)
    SeccionSinEnlazar.tsx     tarjeta con la tabla «Vehículos de Motive sin enlazar»
    FilaSugerencias.tsx       0 / 1 / N sugerencias de una fila
    SelectorVehiculoCatalogo.tsx  elección manual: vehículos activa y sin enlace vigente
    useEnlaceMotive.ts        queries y mutaciones
    mensajes.ts               textos, causa de cierre y clasificación de errores
        │  usan
        ▼
lib/api/enlacesMotive.ts       wrapper de las seis operaciones sobre `request`
lib/contracts/enlacesMotive.ts re-exporta tipos de `components['schemas']`
lib/permisos/capacidades.ts    + 'catalogos.enlazarMotive': [JO, COO]  (ADM se suma por defecto)
mocks/enlacesMotive.ts         seis rutas MSW, tres casos de vehículo y una lista «sin enlazar»
```

### Decisiones de diseño

**D-1. Capacidad propia, no `catalogos.escribir`.** `catalogos.escribir` es `[COO]` (+ `ADM`); el `jefe_operativo` enlaza (DEC-163 #3) pero no edita catálogos. Se agrega `'catalogos.enlazarMotive': [JO, COO]` en `capacidades.ts`; `ADM` se suma por defecto (línea 126). Hoy coincide con los tres roles de `catalogos.ver`, así que el rol sin permiso ni siquiera entra a `/catalogos`. La capacidad existe para no acoplar el enlace a la edición. `afordancias.ts` la expone como `puedeEnlazarMotive(rol)`. La autoridad real es el `403` del `bff`.

**D-2. [PROPUESTA] Un diálogo por vehículo, abierto desde una columna «Motive».** Hoy la columna «Acciones» solo existe con `escribe`. Se agrega una columna «Motive» visible para los tres roles, con `EnlaceAccion` («Ver enlace» con `aria-label` que incluye el vehículo). El diálogo es un `Modal` de la librería, separado del de edición (`VehiculoForm`), porque el `jefe_operativo` no ve «Editar». Alternativa descartada: una pestaña o página propia, que obliga a una ruta nueva y a perder la tabla de contexto. La pregunta de ubicación del brief sigue abierta (ver `BRECHAS.md`, sección de preguntas).

**D-3. [PROPUESTA] La lista «sin enlazar» va como `Section` encima de la tabla de vehículos.** Es lo que sugiere el brief. Se monta dentro de `SeccionVehiculos` para que la pestaña «Vehículos» siga siendo una sola. El contador «N sin enlazar» en la cabecera queda como pregunta abierta; no se construye.

**D-4. Recorrer el cursor completo, como `listarVehiculos`.** Se reutiliza el patrón `todasLasPaginas` de `lib/api/catalogos.ts` (atajo documentado: un cursor repetido se trata como fin). La lista y el selector de la ficha comparten **una** consulta (`sin-enlazar`), así que no hay doble petición ni «Cargar más». Esto evita depender de una `Pagination` por cursor que la librería no tiene (B-3). Supuesto: decenas de vehículos, no miles (DEC-163 #7: «todas las unidades llevarán Motive»; el catálogo de referencia es de ~100). Si la flota crece, se pagina en la interfaz.

**D-5. Selector de elección manual.** `SelectorVehiculoCatalogo` ofrece vehículos del catálogo con `estado === 'activa'` y **sin enlace vigente**. El conjunto sale de `useVehiculos` (ya cacheado por la pestaña) menos los `vehiculo_id` de `listarEnlacesMotive` con `solo_vigentes=true`. Es la misma regla que aplica el `bff` para las sugerencias; si queda desactualizada, el `409` la corrige.

**D-6. Los `409` se explican con lo que la interfaz ya sabe y con el `codigo` si llega.** `bff.yaml` no enumera códigos para estos `409` (B-1). La interfaz:

1. evita provocar dos de las tres causas: no ofrece enlazar un vehículo `inactiva` ni crear sobre uno con enlace vigente (usa `PUT`);
2. ramifica por `error.codigo` cuando el valor es reconocido (tabla en `mensajes.ts`, vacía hasta que B-1 se cierre);
3. con `codigo` ausente o desconocido, muestra el mensaje genérico de R8.4.
   Nunca ramifica por `mensaje`.

**D-7. `ConfirmarEnlaceDialog` es de la funcionalidad, no un `ConfirmDialog` genérico.** Los textos (posiciones conservadas, vehículo vuelve a «pendiente») son específicos. Se compone con `Modal` y `Button`. Cuando la librería publique `ConfirmDialog` (tarjeta en curso, B-2), se sustituye el cuerpo sin cambiar el contrato del componente. No se declara un componente genérico local.

**D-8. Refresco por invalidación.** Cada mutación exitosa invalida tres claves y no actualiza el caché a mano: `['catalogos','enlace-motive',vehiculoId]`, `['catalogos','motive','sin-enlazar']` y `['catalogos','motive','enlaces']`. El estado mostrado siempre es el que devuelve el `bff`.

### Flujo de la sección «Vehículo en Motive»

```mermaid
flowchart TD
    F["Fila del vehículo → «Motive»"] --> C{"catalogos.enlazarMotive?"}
    C -- no --> N["Sin columna ni diálogo; sin peticiones"]
    C -- sí --> L["obtenerEnlaceMotiveVehiculo"]
    L --> E1{"estado"}
    E1 -- cargando --> S["Skeleton con la forma del contenido"]
    E1 -- 404 --> V["Vehículo ya no existe → recargar lista"]
    E1 -- error --> R["Estado de error + reintentar"]
    E1 -- datos --> D{"vigente?"}
    D -- "null y activa" --> A["«Sin enlazar» neutro + Enlazar"]
    D -- "null e inactiva" --> I["«Sin enlazar» + aviso de baja; sin acciones"]
    D -- "no null" --> K["vehicle_id + vigente_desde + Cambiar + Quitar"]
    A --> P["POST crearEnlaceMotive"]
    K --> Q["Confirmar → PUT cambiarEnlaceMotive / DELETE quitarEnlaceMotive"]
    P --> U["invalidar claves + aviso"]
    Q --> U
```

### Flujo de la lista «sin enlazar»

```mermaid
flowchart TD
    T["Pestaña Vehículos"] --> Q1["listarVehiculosMotiveSinEnlazar (todas las páginas)"]
    Q1 --> X{"sugerencias de la fila"}
    X -- "0" --> M["«Elegir vehículo»: SelectorVehiculoCatalogo"]
    X -- "1" --> O["«Confirmar enlace»"]
    X -- "N" --> W["Radio por sugerencia, sin preselección → «Confirmar enlace»"]
    M --> Z["POST crearEnlaceMotive(vehiculo_id, {vehicle_id})"]
    O --> Z
    W --> Z
    Z --> U["invalidar claves; la fila sale de la lista"]
```

## Components and Interfaces

### Componentes de `@ai27-tech/ui`

| Necesidad                                 | Componente                                                                  | Nota                                                      |
| ----------------------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------- |
| Diálogo de la sección y de confirmación   | `Modal`                                                                     | Foco, Escape y retorno del foco los da la librería        |
| Estructura del diálogo                    | `Stack`, `Inline`, `Section`, `DescriptionList`                             | Enlace vigente como pares etiqueta-valor                  |
| Estado «Sin enlazar», estado del vehículo | `Badge` (tono neutro)                                                       | No se usa el tono de alerta                               |
| Historia de enlaces                       | `Timeline` o `Table`                                                        | Elegir al implementar; solo lectura                       |
| Lista «sin enlazar»                       | `Table` con `loading` y estado vacío                                        | `SkeletonTable` mientras carga                            |
| Selectores                                | `Select` con `variant="searchable"` dentro de `FormField`                   | Elección de vehículo de Motive y de vehículo del catálogo |
| Varias sugerencias                        | `Radio`                                                                     | Sin preselección                                          |
| Avisos de éxito y error                   | `Toast` (éxito), `Alert` (error dentro del diálogo)                         | El `Toast` ya lo usa `Catalogos.tsx`                      |
| Estados vacíos                            | `EmptyState`                                                                | Lista sin pendientes; historia vacía                      |
| Acción por fila                           | `EnlaceAccion` (existente en `components/acciones`, ya marcado `BRECHA-UI`) | Con `aria-label`                                          |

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

| Hook                                          | Clave                                  | Habilitado cuando                                                                     |
| --------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------- |
| `useEnlaceVehiculo(vehiculoId)`               | `['catalogos','enlace-motive',id]`     | `puedeEnlazarMotive` y el diálogo está abierto                                        |
| `useSinEnlazar()`                             | `['catalogos','motive','sin-enlazar']` | `puedeEnlazarMotive`                                                                  |
| `useEnlacesVigentes()`                        | `['catalogos','motive','enlaces']`     | `puedeEnlazarMotive` y hay una fila sin sugerencia, o el selector manual está abierto |
| `useEnlazar()`, `useCambiar()`, `useQuitar()` | — (mutaciones)                         | Invalidan las tres claves al éxito                                                    |

Todos con `retry: false`, como los demás hooks de Catálogos, y deshabilitados sin `accessToken`.

### Mensajes y clasificación (`mensajes.ts`)

Entrada: `ApiError` (`kind`, `status`, `codigo`). Salida: texto y acción sugerida (`reintentar` | `recargar` | `ninguna`).

| Caso                                | Texto (propuesta)                                                                                          |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `prohibido`                         | «No tienes permiso para administrar el enlace con Motive.»                                                 |
| `invalido` / 400                    | «El identificador de Motive no es válido. Elige otro vehículo.»                                            |
| `noEncontrado` al crear o cambiar   | «El vehículo ya no existe. Recarga la lista.»                                                              |
| `noEncontrado` al cambiar o quitar  | «El vehículo ya no tiene enlace vigente. Se actualizó el estado.» (refresca)                               |
| `conflicto` con `codigo` reconocido | Texto por causa (tabla vacía hasta cerrar B-1)                                                             |
| `conflicto` sin `codigo` reconocido | «El enlace cambió en otra operación o el vehículo de Motive ya está enlazado. Recarga e intenta de nuevo.» |
| `degradado`                         | «El servicio no está disponible. Reintenta más tarde.»                                                     |
| `red`                               | «No se pudo conectar con el servicio. Revisa la conexión.»                                                 |

`causa_cierre`: `cambio` → «Cambio de vehículo de Motive»; `quitado` → «Enlace quitado»; `baja_vehiculo` → «Baja del vehículo»; otro valor → «Enlace cerrado».

### Mocks (`src/mocks/enlacesMotive.ts`)

Seis rutas, con las reglas de precedencia del contrato. Tres vehículos del catálogo para los casos del brief: uno **enlazado** (con historia), uno **sin enlace** y uno **`inactiva`** con historia `baja_vehiculo`. Lista «sin enlazar» con cuatro filas: una con **una** sugerencia (B2474), una **sin** sugerencia (B2710), una con **dos** sugerencias (económico repetido) y una **sin `number`**. Guarda `exigirRol` con los tres roles habilitados y `401` sin token (coherente con `modo-mock-coherencia-datos`). Los `409` del mock responden con el `codigo` que defina B-1; mientras no exista, responden `409` con un `codigo` de prueba que el panel trata como desconocido, para ejercitar R8.4.

## Correctness Properties

1. **Ningún enlace sin acción.** Para toda lista de `VehiculoMotiveSinEnlazar`, mientras la persona no active «Confirmar enlace» o «Enlazar», el número de llamadas a `crearEnlaceMotive` y `cambiarEnlaceMotive` es cero. (R4, R7.6)
2. **Cuerpo mínimo.** Para todo `vehicle_id` elegido, el cuerpo enviado tiene exactamente la propiedad `vehicle_id`, no vacía y sin espacios. (R4.3)
3. **Verbo según el estado.** Con `vigente === null` la acción usa `POST`; con `vigente !== null` usa `PUT`, nunca al revés. (R4.3, R5.3)
4. **Ocultar por rol.** Para todo rol fuera de `administrador`, `coordinador` y `jefe_operativo`, el número de peticiones a las seis operaciones es cero y no se renderiza la columna ni la lista. (R1.2)
5. **Orden del servidor.** La lista mostrada conserva el orden recibido, página a página. (R7.2)
6. **`sugerencias` vacío no es error.** Para todo elemento con `sugerencias: []`, la fila no usa tono de alerta y ofrece la elección manual. (R7.5)
7. **Estado derivado del contrato.** Un vehículo `inactiva` nunca muestra «Enlazar» ni «Cambiar». (R4.5)

## Error Handling

Los errores se clasifican por `status` y `codigo`, nunca por `mensaje`. Un `403` no cierra la sesión (el wrapper `request` lo trata como `prohibido`, no como `noAutorizado`). Un `401` lo maneja el corte de sesión existente. Lo seleccionado se conserva en todos los fallos; el diálogo permanece abierto con un `Alert` de error y el botón de confirmación vuelve a habilitarse.

## Testing Strategy

- **Funciones puras** (`mensajes.ts`, `afordancias.ts`): causa de cierre, clasificación de errores, `puedeEnlazarMotive` por rol. Se amplía `src/lib/permisos/permisos.test.ts` con la fila nueva.
- **Componentes** (Testing Library + MSW): enlazar, cambiar, quitar, sugerencias 0/1/N, vacío, error, carga, `403`, `404`, `409`.
- **Propiedades**: las siete de arriba, cada una en su archivo bajo `tests/catalogos/enlaceMotive/`.
- **Por rol**: `jefe_operativo` enlaza sin ver «Editar»; `monitorista` no llega a Catálogos.
- **e2e** (Playwright): flujo completo con `scripts/demo/demo.sh up --gps` cuando `core` suba los pines del enlace; mientras tanto, contra mocks. Se agrega a `e2e/solicitudes-y-catalogos.spec.ts` o a un archivo nuevo, y el `typecheck` de e2e depende de la tarjeta de tooling.
- **Verificación**: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` (con `--mode mock`) en verde.
