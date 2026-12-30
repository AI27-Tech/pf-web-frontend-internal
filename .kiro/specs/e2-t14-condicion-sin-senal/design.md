# Design Document

## Overview

Diseño de la **condición «Sin señal» en el detalle del viaje** (E2-T14, DEC-166, E1-HU-040) en el panel interno. El cambio es deliberadamente pequeño: la condición ya viaja en `condiciones_activas` y la capa de presentación ya sabe traducir el token. Se agrega el aviso del cuerpo del detalle, se corrige el badge «Sin incidencias» y se refresca la lectura mientras el viaje está en curso para que la apertura y el cierre automáticos se vean sin recargar.

No se agrega estado local de condiciones, detección, temporizadores por unidad ni una segunda fuente de datos. `operacion` abre y cierra; `bff` decide quién ve; el panel pinta la última respuesta válida.

**Marca de origen.** Los elementos con etiqueta **[PROPUESTA]** son textos, variante visual o cadencia pendientes de validar con Producto, Diseño o el Lead. No vienen del contexto ni del contrato.

### Fuentes y versiones verificadas

- **Contexto:** `ai27-platform-context` en `caf550d` (`origin/main`, DEC-173; árbol limpio tras `git pull --ff-only`). DEC-166 en `argos-context/decision-log.md`; HU `docs/hu/v2/E1-HU-040-alerta-de-perdida-de-senal.md`; tarea E2-T14 en `docs/historias-tecnicas/v2/E2-seguimiento-gps-motive.md`.
- **Contrato:** `v0.1.0-tracer.55`, leído con `git show` sobre `contracts/openapi/bff.yaml` y `packages/api-client-ts/src/openapi/bff.gen.ts`. El checkout local de `pf-pkg-contracts` está en `feat/ficha-tecnica-e-historico-tracer21` (`d2a3de2`, 60 commits por delante de su upstream), así que no se usó como fuente. El último tracer publicado es `v0.1.0-tracer.56` (E2-T15, `canal`); el panel sigue en `tracer.55` a propósito.
- **Pin del panel:** `@ai27-tech/contracts@0.1.0-tracer.55`, igual en `package.json` y `node_modules`. No se cambia en esta tarea.
- **UI:** `@ai27-tech/ui@0.3.0-beta.3`, igual en `package.json` y `node_modules`. Existen `Alert` (con `title` y variantes, ya usado en `AlertaEmergenciasActivas`), `Badge`, `Inline` y `Stack`. No hay brecha de librería.
- **Rama:** `feat/e2-t14-condicion-sin-senal`, creada desde `pf-wfi-d` (la rama de desarrollo del repo; `origin/pf-wfi-d` en `8448682`).

### Superficie contractual consumida (verificada en `bff.yaml`, tracer.55)

| operationId           | Método y ruta                     | Éxito                                               | Errores declarados |
| --------------------- | --------------------------------- | --------------------------------------------------- | ------------------ |
| `obtenerViajeInterno` | `GET /api/v1/viajes/{id}/detalle` | `200 ViajeDetalle` `{ viaje, condiciones_activas }` | 401, 403, 404      |

`CondicionAbierta` exige `tipo` y `abierta_en`; `tipo` es `"INCIDENCIA" | "SIN_SENAL"`. `obtenerViajeInterno` es de audiencia interna: `ejecutivo` y `reaccion` reciben `403` (DEC-149 #16), `cotizacion` recibe `403` (DEC-152), y un viaje inexistente o fuera de alcance responde `404`. No se consume ninguna operación nueva en este spec.

## Architecture

### Qué se construye y dónde

| Bloque              | Qué incluye                                                                                                             | Requisitos |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------- |
| **A. Cadencia**     | Helper puro `detailRefreshInterval` y sus pruebas                                                                       | R2         |
| **B. Datos**        | `useDetalleViaje`: `refetchInterval`, pausa en segundo plano y conservación del detalle ante fallo genérico de refresco | R2         |
| **C. Presentación** | Aviso `SIN_SENAL` en `DetalleViaje`; corrección de «Sin incidencias» en `ViajeShell`                                    | R1, R3, R4 |
| **D. Verificación** | Pruebas de integración con handlers locales de MSW, CHANGELOG y validaciones del repo                                   | R1 a R4    |

### Vista de capas

```text
routes/_private/viajes/$id/...                  (sin cambios)
        │
        ▼
features/viajes/
  ViajeShell.tsx                 «Sin incidencias» solo si condiciones_activas está vacío;
                                 badges por condición (sin cambio de mapeo)
  etiquetas.ts                   sin cambios: SIN_SENAL -> «Sin señal» / warning
  detalle/
    DetalleViaje.tsx             + aviso SIN_SENAL junto al de INCIDENCIA
    useDetalleViaje.ts           + refetchInterval con detailRefresh.ts;
                                 error genérico solo si no hay datos previos
    detailRefresh.ts           DETAIL_REFRESH_INTERVAL_MS y detailRefreshInterval(estado)
        │  usan
        ▼
lib/api/viajeDetalle.ts          sin cambios: obtenerDetalle y wrapper existentes
lib/contracts/viajeDetalle.ts    sin cambios: ViajeDetalle y CondicionAbierta generados
lib/fechas.ts                    formatearFechaHora (DEC-156)
tests/viajes/                    handlers locales de MSW; no cambian las semillas de src/mocks/
```

### Decisiones de diseño

**D-1. La condición es dato derivado; no hay estado local.** `sinSenalAbierta` se obtiene de `condicionesActivas.find((c) => c.tipo === 'SIN_SENAL')`, igual que `incidenciaAbierta`. No se guarda en `useState`, no se cierra desde la UI y no se deduce de posiciones, `movimiento` o `stale`. El backend garantiza una condición por tipo; el aviso usa `find` y el encabezado conserva su mapeo por condición (DEC-166 #3 y #13).

**D-2. Aviso `warning` con título «Sin señal», sin enlace.** Confirmado por el Lead en el PR #56 (2026-12-14), texto y variante tal cual. Se usa `Alert variant="warning" title="Sin señal"` para acompañar el lenguaje del badge y del aviso de incidencia, y dejar `danger` para emergencias sin atender. Texto propuesto: «Sin señal de la escolta desde {fecha}. Una unidad dejó de reportar su posición; la condición se cierra sola cuando todas vuelven a reportar». No lleva «Ver histórico»: no existe ruta de condiciones cerradas (DEC-166, pendiente «Historial»).

**D-3. Orden de avisos.** Dentro del `Stack` del detalle: `INCIDENCIA`, `SIN_SENAL`, emergencias y avisos de activación. [PROPUESTA] No se reordena por gravedad ni por fecha; cada condición conserva su lugar estable para no mover la pantalla durante el refresco.

**D-4. «Sin incidencias» significa «sin condiciones».** `ViajeShell` cambia la condición de `!incidenciaAbierta` a `condicionesActivas.length === 0`. Con cualquier condición se muestran los badges y desaparece el neutro. Esto evita el estado contradictorio «Sin incidencias» + «Sin señal». Se elimina la variable `incidenciaAbierta`, que queda sin uso. Los badges se siguen pintando con `etiquetaCondicion` y `varianteCondicion`, sin filtro de rol. `viajeVisible` es `null` cuando `esNoAutorizado`, `esProhibido` o `esNoEncontrado` es verdadero, de modo que una pérdida de acceso en un refresco tampoco deja el estado o las condiciones anteriores en el encabezado.

**D-5. Refresco solo en curso y con la consulta compartida.** `useDetalleViaje` agrega a la consulta `['viaje', id]`:

```ts
refetchInterval: (query) => detailRefreshInterval(query.state.data?.viaje.estado),
refetchIntervalInBackground: false,
```

`detailRefreshInterval` devuelve `DETAIL_REFRESH_INTERVAL_MS` (15 000) solo para `EN_EMBARQUE`, `EN_TRANSITO`, `EN_DESTINO` y `EN_DESCARGA`; devuelve `false` para cualquier otro estado o cuando no hay datos. Es una función pura para probar los cuatro estados sin montar React Query. `ViajeShell` y `DetalleViaje` usan la misma clave; TanStack Query deduplica la petición. No se usa `setInterval` propio.

**D-6. Un fallo genérico de refresco no borra el detalle.** Hoy `error = query.isError ? ... : null` hace que un `500` de una lectura posterior reemplace el detalle por `EstadoError`. Para que el sondeo no vuelva frágil la pantalla, `error` se expone solo cuando `query.isError && query.data === undefined`. `esNoAutorizado`, `esProhibido` y `esNoEncontrado` se siguen calculando desde `query.error`, de modo que `401`, `403` y `404` conservan el manejo actual incluso si llega a haber datos previos. Un fallo de red o `500` con datos conserva el detalle y el siguiente ciclo reintenta.

**D-6b. Pérdida de acceso en un refresco.** Con `401`, `403` o `404` en un refresco, TanStack conserva los datos previos y el estado seguiría en curso. Por eso `refetchInterval` devuelve `false` ante esos errores, y el hook entrega `viaje: null` y `condicionesActivas: []`: ningún consumidor recibe el estado ni las condiciones viejos (R2.7, R4). Corregido tras la revisión del PR #56; sustituye al filtro `viajeVisible` que vivía en `ViajeShell`.

**D-9. Aviso de dato desactualizado tras dos fallos seguidos.** Decidido por el Lead en el PR #56, opción (a), con N = 2. TanStack no cuenta fallos seguidos con `retry: false` (reinicia `fetchFailureCount` en cada consulta), así que `refreshFailures.ts` lleva la cuenta por `QueryClient` y por viaje, compartida por `ViajeShell` y `DetalleViaje`. El `queryFn` suma un fallo genérico y reinicia la cuenta con cada lectura exitosa; `401`/`403`/`404` no cuentan. El hook expone `desactualizado` y `DetalleViaje` muestra `Alert variant="warning" title="No se pudo actualizar"` arriba de los demás avisos. [PROPUESTA: texto «Mostramos los últimos datos recibidos; seguimos intentando».]

**D-7. Sin filtro de rol en cliente.** La condición se muestra si viene en la respuesta. `ejecutivo`, `reaccion` y `cotizacion` no llegan a verla porque `obtenerViajeInterno` responde `403`; no se agregan capacidades ni consultas especiales. El portal del cliente no se toca (DEC-166 #8).

**D-8. Sin cambios en las semillas de mock.** `registroBase` ya acepta `condiciones`, así que no hace falta modificar el almacén. Las pruebas de integración montan handlers locales con `server.use(...)` que devuelven `condiciones_activas` con `SIN_SENAL`; no se altera ningún viaje semilla ni se agrega una ruta de mock. Para una demo manual se puede usar el mismo handler en una prueba o una variante temporal fuera del commit.

### Flujo de actualización

```mermaid
flowchart TD
    A["Montar ViajeShell + DetalleViaje"] --> B["GET /viajes/:id/detalle"]
    B --> C{"¿Respuesta con datos?"}
    C -- "401/403/404" --> G["Estado de sesión, permiso o no encontrado"]
    C -- "error sin datos" --> H["EstadoError + reintento"]
    C -- "200" --> D{"¿Viaje en curso?"}
    D -- "no" --> E["Pintar; sin intervalo"]
    D -- "sí" --> F["Pintar; intervalo 15 s"]
    F --> I["Refresco en segundo plano"]
    I --> J{"¿Resultado?"}
    J -- "200 cambia condiciones" --> K["Actualizar avisos y badges"]
    J -- "401/403/404" --> G2["Ocultar datos previos; detener intervalo"]
    G2 --> G
    J -- "fallo genérico con datos previos" --> L["Conservar detalle; reintentar en el siguiente ciclo"]
    L --> M{"¿Segundo fallo seguido?"}
    M -- "sí" --> N["Aviso «No se pudo actualizar»"]
    M -- "no" --> F
    N --> F
    K --> F
```

## Components and Interfaces

### Componentes de `@ai27-tech/ui`

| Necesidad               | Componente                                | Nota                                                                       |
| ----------------------- | ----------------------------------------- | -------------------------------------------------------------------------- |
| Aviso de «Sin señal»    | `Alert` con `title` y `variant="warning"` | Mismo componente que incidencias y emergencias; no se crea un banner local |
| Estado en el encabezado | `Badge` con `dot`                         | Ya se usa para condiciones; `SIN_SENAL` ya está en `VARIANTE_CONDICION`    |
| Disposición             | `Stack`, `Inline`                         | Ya presentes; sin CSS en línea nuevo                                       |

### Helper nuevo

`src/features/viajes/detalle/detailRefresh.ts`:

- `DETAIL_REFRESH_INTERVAL_MS = 15_000`.
- `detailRefreshInterval(estado: string | undefined): number | false`.
- Usa el enum generado `EstadoViaje` para los cuatro estados en curso; no declara strings de dominio nuevos fuera de ese enum.

No se crean componentes de UI locales ni archivos con `BRECHA-UI`: `Alert` y `Badge` cubren la necesidad.

## Correctness Properties

1. **Una sola fuente.** El aviso, los badges y «Sin incidencias» se derivan del mismo `condiciones_activas` de la consulta `['viaje', id]`; no hay otra petición ni estado duplicado.
2. **Sin cierres locales.** Ningún control modifica, oculta ni cierra `SIN_SENAL`; su desaparición solo proviene de una respuesta sin esa condición.
3. **Encabezado coherente.** Si `condiciones_activas.length > 0`, «Sin incidencias» no se renderiza; si está vacío y hay viaje, sí.
4. **Cadencia acotada.** `detailRefreshInterval` devuelve `15_000` solo en los cuatro estados en curso y `false` en el resto; con la pestaña oculta no hay peticiones de intervalo.
5. **Fallo sin pérdida visual.** Un error genérico de refresco con datos previos no cambia `error` a no nulo; un `401`, `403` o `404` sí conserva su clasificación actual.
6. **Sin inferencia.** La UI no consulta `listarPosicionesViaje` ni inspecciona `movimiento` para decidir si hay pérdida de señal.

## Error Handling

| Caso                                        | Comportamiento                                                      |
| ------------------------------------------- | ------------------------------------------------------------------- |
| `401` inicial o de refresco                 | `DelegacionSesion`, como hoy (`esNoAutorizado`)                     |
| `403` inicial o de refresco                 | `SinPermiso`, como hoy; no se reintenta para obtener condiciones    |
| `404` inicial o de refresco                 | `ViajeNoEncontrado`, como hoy                                       |
| Error de red o `5xx` sin datos              | `EstadoError` con reintento, como hoy                               |
| Error de red o `5xx` con datos              | Se conserva el detalle; `error` queda `null`; el intervalo continúa |
| Respuesta con tipo de condición desconocido | Badge con token y variante `neutral`; sin excepción                 |

## Testing Strategy

- **Unitarias** (`src/features/viajes/detalle/detailRefresh.test.ts`): los cuatro estados en curso devuelven `15_000`; `APROBADO`, `ASIGNADO`, `APTO_PARA_SALIDA`, `PATRULLA_EN_CAMINO`, `CERRADO`, `CANCELADO_POR_CLIENTE`, un token desconocido y `undefined` devuelven `false`.
- **Integración** (`tests/viajes/SinSenalDetalle.test.tsx`): se monta `ViajeShell` + `DetalleViaje` con MSW, siguiendo el helper de `CierreViaje.test.tsx`. Se usa una secuencia de respuestas para simular apertura y cierre y temporizadores falsos para avanzar el intervalo.
  - sin condiciones: «Sin incidencias», sin aviso de «Sin señal»;
  - `SIN_SENAL`: badge y aviso con `formatearFechaHora`, sin «Sin incidencias»;
  - `INCIDENCIA`: aviso existente y sin «Sin señal»;
  - ambas: dos avisos y dos badges;
  - apertura y cierre por refresco: aparece y desaparece sin interacción;
  - viaje terminal: una sola petición tras avanzar el tiempo;
  - `500` con datos: se conserva el detalle y no aparece `EstadoError`;
  - `403`: `SinPermiso` y una sola petición de detalle;
  - condición desconocida: badge con token y variante neutral, sin romper.
- **Regresión:** las pruebas existentes de `ViajeShell`, cierre, asignación, fecha/ETA y expediente deben seguir en verde. No se cambia la semilla de mocks.
- **Validación:** `pnpm typecheck`, `pnpm lint`, `pnpm test` y `pnpm build:mock`.
