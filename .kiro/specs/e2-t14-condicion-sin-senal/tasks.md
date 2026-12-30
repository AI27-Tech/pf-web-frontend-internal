# Implementation Plan: Condición «Sin señal» en el detalle del viaje (E2-T14, panel interno)

## Overview

Las tareas presentan la condición `SIN_SENAL` que ya entrega `obtenerViajeInterno` en `tracer.55`: un aviso en el cuerpo del detalle, el badge del encabezado sin el falso «Sin incidencias» y un refresco de 15 s mientras el viaje está en curso para ver la apertura y el cierre automáticos. No se sube el pin de contratos: `tracer.56` corresponde a E2-T15 y no cambia `condiciones_activas`.

El plan se divide en cuatro bloques: **A** cadencia pura, **B** consulta, **C** presentación y **D** verificación. Las decisiones marcadas **[PROPUESTA]** en `design.md` (texto y variante del aviso, orden de avisos y cadencia) se confirman antes de las tareas 2.1 y 3.1; si cambian, solo se ajustan esas tareas y sus pruebas.

## Estado de avance

Spec generado el 2026-12-11. Implementación completa el 2026-12-11: tareas 1.1 a 5.1 terminadas. Rama: `feat/e2-t14-condicion-sin-senal` (desde `pf-wfi-d` en `8448682`). Contexto consultado en `caf550d`; contrato en `v0.1.0-tracer.55` (pin y `node_modules`). Sin brechas bloqueantes: no se crea `BRECHAS.md`.

Verificación: `pnpm typecheck`, `pnpm lint`, `pnpm test` (150 archivos, 2130 pruebas) y `pnpm build:mock` sin errores.

Revisión del PR #56 (2026-12-14): bloque E. El Lead confirmó el texto y la variante `warning` del aviso «Sin señal» (D-2) y la cadencia de 15 s del panel (R2.1); no hay cambios de código por esas decisiones. Siguen como [PROPUESTA] el orden de avisos (D-3) y el texto del cuerpo del aviso «No se pudo actualizar» (D-9).

Queda una pregunta de alcance para Producto/Lead: si la edición del tiempo de alerta en Catálogos forma parte de esta tarea de Trello. El título y el resultado de panel de E2-T14 solo piden mostrar la condición, así que este plan no la incluye.

## Task Dependency Graph

`A: 1.1 → B: 2.1 → C: 3.1, 3.2 → D: 4.1 → 5.1`

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["3.1", "3.2"] },
    { "id": 3, "tasks": ["4.1"] },
    { "id": 4, "tasks": ["5.1"] }
  ]
}
```

Las tareas 3.1 y 3.2 tocan archivos distintos y pueden ir en paralelo. La 4.1 depende de ambas porque valida la pantalla completa.

## Tasks

### Bloque A: cadencia

- [x] 1.1 Crear `src/features/viajes/detalle/detailRefresh.ts` con `DETAIL_REFRESH_INTERVAL_MS = 15_000` e `detailRefreshInterval(estado)`: devuelve el intervalo solo para `EN_EMBARQUE`, `EN_TRANSITO`, `EN_DESTINO` y `EN_DESCARGA` (enum generado `EstadoViaje`) y `false` para el resto o `undefined`. Crear `detailRefresh.test.ts` con los cuatro estados en curso y los demás, incluido un token desconocido. No usar `setInterval`.
  - _Requirements: R2.1, R2.4, R2.5; D-5_

### Bloque B: consulta

- [x] 2.1 Actualizar `useDetalleViaje` (consulta `['viaje', id]`): `refetchInterval` con `detailRefreshInterval(query.state.data?.viaje.estado)` y `refetchIntervalInBackground: false`. Exponer `error` solo cuando `query.isError && query.data === undefined`, para que un fallo genérico de refresco conserve el detalle; dejar `esNoAutorizado`, `esProhibido` y `esNoEncontrado` calculados desde `query.error`. No agregar otra consulta ni invalidar en cada ciclo.
  - _Requirements: R2.1 a R2.8; D-5, D-6_

### Bloque C: presentación

- [x] 3.1 En `DetalleViaje.tsx`, derivar `sinSenalAbierta` con `condicionesActivas.find((c) => c.tipo === 'SIN_SENAL')` y renderizar, después del aviso de `INCIDENCIA`, un `Alert variant="warning" title="Sin señal"` con `abierta_en` formateada por `formatearFechaHora` y el texto propuesto en el diseño. Sin botón de cierre, sin enlace a histórico y sin deducir la condición de posiciones o `movimiento`.
  - _Requirements: R1.1 a R1.8, R4.1; D-1, D-2, D-3_
- [x] 3.2 En `ViajeShell.tsx`, mostrar «Sin incidencias» solo cuando `viaje` existe y `condicionesActivas.length === 0`; retirar la variable `incidenciaAbierta`, que queda sin uso. Conservar el badge de estado y el mapeo de condiciones con `etiquetaCondicion`/`varianteCondicion`, sin filtro por rol. Al perder el acceso no se conservan en el encabezado el estado ni las condiciones de una respuesta anterior; desde la tarea 6.1 lo garantiza el hook (D-6b), sin filtro propio en el shell.
  - _Requirements: R3.1 a R3.4, R4.1; D-4_

### Bloque D: verificación

- [x] 4.1 Crear `tests/viajes/SinSenalDetalle.test.tsx` con `ViajeShell` + `DetalleViaje`, QueryClient y handlers locales de MSW (patrón de `CierreViaje.test.tsx`; no modificar semillas de `src/mocks/`). Cubrir: sin condiciones; `SIN_SENAL`; `INCIDENCIA`; ambas; apertura y cierre por refresco con temporizadores falsos; viaje terminal sin intervalo; `500` con datos que conserva el detalle; `403` con `SinPermiso`; condición desconocida con badge neutral. Verificar también que el badge y el aviso usan la misma respuesta.
  - _Requirements: R1, R2, R3, R4; escenarios 1 a 9; propiedades 1 a 6_

### Bloque E: revisión del PR #56

- [x] 6.1 Detener el refresco y dejar de entregar datos previos tras `401`/`403`/`404` en un refresco; retirar `viajeVisible` de `ViajeShell`.
  - _Requirements: R2.7, R4; D-6b_
- [x] 6.2 Reforzar pruebas: contar la petición del `500`, `403` inicial sin repetición en 30 s, `403` y `404` en refresco que detienen el polling, pausa con la pestaña oculta.
  - _Requirements: R2.5, R2.6, R2.7, R4.3, R4.4_
- [x] 6.3 Aviso «No se pudo actualizar» tras dos fallos seguidos (`refreshFailures.ts`, `desactualizado` en el hook, `Alert` en `DetalleViaje`), con pruebas unitarias y de integración.
  - _Requirements: R2.9; D-9_

- [x] 5.1 Agregar la entrada de CHANGELOG en español y correr `pnpm typecheck`, `pnpm lint`, `pnpm test` y `pnpm build:mock`, corrigiendo regresiones. Revisar que no haya `<svg>`, colores hexadecimales, `<input type="date">` ni componentes locales nuevos en los archivos tocados.
  - _Requirements: R1 a R4_

## Fuera de este plan

- Edición de `alerta_sin_senal` en Catálogos (pregunta de alcance abierta; las operaciones existen desde `tracer.55`).
- Historial de condiciones cerradas: no hay ruta en el `bff` y DEC-166 lo deja pendiente.
- Aviso de canal caído y campo `canal` de E2-T15 (`tracer.56`).
- Posiciones, mapa, `movimiento`, notificaciones fuera del panel y portal del cliente.
- Cambios en `procesamiento`, `operacion`, `catalogos`, `bff` o `pf-pkg-contracts`.
