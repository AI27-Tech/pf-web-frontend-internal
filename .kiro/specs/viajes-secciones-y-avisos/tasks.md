# Implementation Plan: Separar secciones y unificar avisos (viajes, panel interno)

## Overview

Refactor sin cambio de comportamiento, en dos fases. La **Fase 1** (mecanismo de avisos e histórico) no tiene dependencias abiertas. La **Fase 2** (detalle) ya no espera a #56 (mergeado el 2026-12-14); sigue atenta a #42 y a E2-T15. Una extracción por commit, con la suite de viajes en verde entre commits.

## Estado de avance

Spec generado el 2026-12-14. Tareas 1 a 5.4 hechas (2026-12-15): mecanismo de avisos, migración y división del histórico, verificación completa y CHANGELOG. PR de la Fase 1 abierto: #58 (5.5). Tarjeta de seguimiento para `CrearViaje.tsx` y `FichaTecnicaViaje.tsx` creada (https://trello.com/c/2vDrtDLu), parte de la tarea 6.1. Faltan en 6.1 el criterio de la tarjeta y la reestimación. Rama: `chore/viajes-secciones-y-avisos` (desde `pf-wfi-d` en `8448682`, con `pf-wfi-d` (`1da9a3b`, PR #56) incorporado por merge en `4b3c5ca`).

Decisiones del Lead del 2026-12-15 incorporadas: límite de 400 líneas acotado a `detalle/`, `historico/` y `src/lib/avisos/`; merge (no rebase) de `pf-wfi-d`; rama `chore/`; prueba de caracterización del orden de avisos antes de extraer el detalle. Sin pendientes que bloqueen la Fase 1.

## Tasks

### Fase 1: avisos e histórico

- [x] 1. Línea base y verificación previa
  - [x] 1.1 Línea base sobre `eaabb67`: `typecheck` y `lint` sin errores; `vitest run tests/viajes src/features/viajes` con 60 archivos y 514 tests en verde.
    - _Requirements: R6.3_
  - [x] 1.2 `Toast` de la librería cancela su temporizador al desmontarse y usa el `onClose` más reciente. Se delega el temporizador a `Toast` (`duration`) y `useAvisos` solo guarda la lista (`design.md` D-2).
    - _Requirements: R2_

- [x] 2. Mecanismo de avisos
  - [x] 2.1 Crear `src/lib/avisos/useAvisos.ts` con la API de `design.md` D-2.
    - _Requirements: R1.1, R2, R3.1, R3.4_
  - [x] 2.2 Crear `src/lib/avisos/ContenedorAvisos.tsx` e `index.ts`. Mismo marcado que hoy: `ToastContainer position="top-right"` y `Toast variant title onClose`.
    - _Requirements: R1.1, R3.2_
  - [x] 2.3 Pruebas `useAvisos.test.ts` (lista, ids, cierre, duración por aviso) y `ContenedorAvisos.test.tsx` con temporizadores falsos: auto-cierre a 4 s, duración personalizada, cierre manual y desmontaje sin actualizar estado.
    - _Requirements: R2.1 a R2.3_

- [x] 3. Histórico: migrar los avisos
  - [x] 3.1 En `HistoricoViaje.tsx`, reemplazar `ToastItem`, `toasts`, `toastIdRef`, `addToast` y `removeToast` por `useAvisos`, y el bloque de `ToastContainer` por `ContenedorAvisos`. Sin mover otro código.
    - _Requirements: R1.2_
  - [x] 3.2 Correr la suite del histórico. Debe pasar sin cambios.

- [x] 4. Histórico: dividir por sección (un commit por punto)
  - [x] 4.1 Extraer `estadosPantalla.tsx`, `presentacion.ts` y `useAhora.ts`.
    - _Requirements: R4.2_
  - [x] 4.2 Extraer `bitacora/BitacoraLista.tsx` y `useNotaBitacora.ts`.
    - _Requirements: R4.2, R4.3_
  - [x] 4.3 Extraer `estadias/EstadiasTabla.tsx` y `useEstadias.ts`.
    - _Requirements: R4.2, R4.3_
  - [x] 4.4 Extraer `incidencias/IncidenciasLista.tsx`, `ResolucionForm.tsx` y `useIncidencias.ts`.
    - _Requirements: R4.2, R4.3_
  - [x] 4.5 Dejar `HistoricoViaje.tsx` como composición. Revisar que no queden imports sin uso.
    - _Requirements: R4.1_

- [x] 5. Cierre de la Fase 1
  - [x] 5.1 `typecheck`, `lint` y suite completa en verde.
    - _Requirements: R6.3_
  - [x] 5.2 Medir líneas de `historico/` y de `src/lib/avisos/`: ningún archivo sobre 400.
    - _Requirements: R4.4_
  - [x] 5.3 Entrada en `CHANGELOG.md` y marca de las tareas.
  - [x] 5.4 Sin avisos pendientes a terceros: B-1 solo se documenta; B-2 y B-4 ya están decididos (`BRECHAS.md`).
  - [x] 5.5 Abrir el PR de la Fase 1 a `pf-wfi-d`, independiente de la Fase 2, con la lista de archivos movidos y sin cambios de comportamiento. Título propuesto: `[Chore] [Interno] Histórico del viaje por secciones y avisos unificados` (confirmar el tipo contra la plantilla de PR).

### Fase 2: detalle (#56 ya incorporado; atenta a #42 y E2-T15)

- [ ] 6. Preparación
  - [ ] 6.1 Preparar el cierre de la tarjeta (decisión del Lead, 2026-12-15): actualizar el criterio de Trello para que nombre `detalle/`, `historico/` y `src/lib/avisos/`; crear y enlazar una tarjeta de seguimiento para `CrearViaje.tsx` y `FichaTecnicaViaje.tsx`; reestimar por fase. Bloquea el cierre de la Fase 2 y de la tarjeta, no su desarrollo.
    - _Requirements: R7.1_
  - [x] 6.2 Trabajar sobre la `pf-wfi-d` más reciente: traerla con merge, nunca rebase de la rama publicada. Si #42 entró, conservar su sección de posiciones. Releer `DetalleViaje.tsx` y actualizar `design.md` D-4.
    - _Requirements: R5.4_
  - [x] 6.3 Correr la línea base de nuevo y anotarla. Agregar la prueba de caracterización del orden `INCIDENCIA` → `SIN_SENAL` → emergencias en `DetalleViaje` y dejarla en verde **antes** de la tarea 7. Un commit propio.

- [x] 7. Detalle: migrar los avisos
  - [x] 7.1 Reemplazar el manejo de toasts de `DetalleViaje.tsx` por `useAvisos` y `ContenedorAvisos`.
    - _Requirements: R1.2_
  - [x] 7.2 Suite de viajes en verde.

- [x] 8. Detalle: dividir por sección (un commit por punto)
  - [x] 8.1 Extraer `AccionesViaje.tsx` y `useTransicionViaje.ts` (incluye `causaPendiente`).
    - _Requirements: R5.1, R5.2_
  - [x] 8.2 Extraer `EtaViaje.tsx` y `useEtaViaje.ts`.
    - _Requirements: R5.1, R5.2_
  - [x] 8.3 Extraer `FechaHoraViaje.tsx` y `useFechaHoraViaje.ts`.
    - _Requirements: R5.1, R5.2_
  - [x] 8.4 Extraer `CierreViaje.tsx` y `useCierreViaje.ts`.
    - _Requirements: R5.1, R5.2_
  - [x] 8.5 Extraer `AsignacionViaje.tsx` y `useAsignacionViaje.ts`.
    - _Requirements: R5.1, R5.2_
  - [x] 8.6 `AccesosViaje.tsx` no aplica: el detalle no tiene esos accesos; viven en `ViajeShell`.
    - _Requirements: R5.1_
  - [x] 8.7 Dejar `DetalleViaje.tsx` como composición.
    - _Requirements: R5.3_

- [ ] 9. Cierre de la Fase 2
  - [x] 9.1 `typecheck`, `lint` y suite completa en verde, tests sin cambios de lógica.
    - _Requirements: R6_
  - [x] 9.2 Medir líneas de `detalle/`, `historico/` y `src/lib/avisos/`: ningún archivo sobre 400.
    - _Requirements: R5.3, R7_
  - [x] 9.3 Actualizar `CHANGELOG.md` y marcar las tareas.
  - [ ] 9.4 Abrir el PR de la Fase 2. Título propuesto: `[Chore] [Interno] Detalle del viaje por secciones`. Si #42 entra antes, merge de `pf-wfi-d` y repetir la línea base; si entra la Fase 2 primero, #42 la incorpora.
  - [ ] 9.5 Con 6.1 hecha, mover la tarjeta de Trello a Done y avisar a quien tiene «Rediseño de Viajes», que se desbloquea cuando la Fase 2 esté mergeada.

## Grafo de dependencias

`1.1, 1.2 → 2.1 → 2.2 → 2.3 → 3.1 → 3.2 → 4.1 → 4.2 → 4.3 → 4.4 → 4.5 → 5.1 → 5.2 → 5.3 → 5.4 → 5.5`
`5.5 → 6.2 → 6.3 → 7.1 → 7.2 → 8.1 → … → 8.7 → 9.1 → 9.2 → 9.3 → 9.4 → 9.5` (6.1 debe estar hecha antes de 9.5)

## Notas

- Una tarea de extracción no cambia lógica. Si aparece un defecto durante el refactor, se anota en `BRECHAS.md` y se arregla en otra rama.
- Los textos de los avisos, incluidos los que no llevan acento («La transicion no es permitida»), se conservan; los corrige la tarjeta de formularios y avisos.
