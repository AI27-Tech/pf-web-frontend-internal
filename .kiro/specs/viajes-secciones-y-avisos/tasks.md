# Implementation Plan: Separar secciones y unificar avisos (viajes, panel interno)

## Overview

Refactor sin cambio de comportamiento, en dos fases. La **Fase 1** (mecanismo de avisos e histórico) no tiene dependencias abiertas. La **Fase 2** (detalle) ya no espera a #56 (mergeado el 2026-12-14); sigue atenta a #42 y a E2-T15. Una extracción por commit, con la suite de viajes en verde entre commits.

## Estado de avance

Spec generado el 2026-12-14. Tareas 1 a 3 hechas (2026-12-15): mecanismo de avisos y migración del histórico. Siguen las divisiones del histórico (tarea 4). Rama: `refactor/viajes-secciones-y-avisos` (desde `pf-wfi-d` en `8448682`, con `pf-wfi-d` (`1da9a3b`, PR #56) incorporado por merge en `4b3c5ca`). Convención de ramas acordada por el equipo: prefijo `refactor/` para refactors.

Pendiente de decisión antes de la tarea 6.1: alcance del límite de 400 líneas (`BRECHAS.md`, B-2).

## Tasks

### Fase 1: avisos e histórico

- [x] 1. Línea base y verificación previa
  - [x] 1.1 Línea base sobre `eaabb67`: `typecheck` y `lint` sin errores; `vitest run tests/viajes src/features/viajes` con 60 archivos y 514 tests en verde. _(R6.3)_
  - [x] 1.2 `Toast` de la librería cancela su temporizador al desmontarse y usa el `onClose` más reciente. Se delega el temporizador a `Toast` (`duration`) y `useAvisos` solo guarda la lista (`design.md` D-2). _(R2)_

- [x] 2. Mecanismo de avisos
  - [x] 2\.1 Crear `src/lib/avisos/useAvisos.ts` con la API de `design.md` D-2. _(R1.1, R2, R3.1, R3.4)_
  - [x] 2\.2 Crear `src/lib/avisos/ContenedorAvisos.tsx` e `index.ts`. Mismo marcado que hoy: `ToastContainer position="top-right"` y `Toast variant title onClose`. _(R1.1, R3.2)_
  - [x] 2\.3 Pruebas `useAvisos.test.ts` (lista, ids, cierre, duración por aviso) y `ContenedorAvisos.test.tsx` con temporizadores falsos: auto-cierre a 4 s, duración personalizada, cierre manual y desmontaje sin actualizar estado. _(R2.1 a R2.3)_

- [x] 3. Histórico: migrar los avisos
  - [x] 3\.1 En `HistoricoViaje.tsx`, reemplazar `ToastItem`, `toasts`, `toastIdRef`, `addToast` y `removeToast` por `useAvisos`, y el bloque de `ToastContainer` por `ContenedorAvisos`. Sin mover otro código. _(R1.2)_
  - [x] 3\.2 Correr la suite del histórico. Debe pasar sin cambios.

- [ ] 4. Histórico: dividir por sección (un commit por punto)
  - [ ] 4.1 Extraer `estadosPantalla.tsx`, `presentacion.ts` y `useAhora.ts`. _(R4.2)_
  - [ ] 4.2 Extraer `bitacora/BitacoraLista.tsx` y `useNotaBitacora.ts`. _(R4.2, R4.3)_
  - [ ] 4.3 Extraer `estadias/EstadiasTabla.tsx` y `useEstadias.ts`. _(R4.2, R4.3)_
  - [ ] 4.4 Extraer `incidencias/IncidenciasLista.tsx`, `ResolucionForm.tsx` y `useIncidencias.ts`. _(R4.2, R4.3)_
  - [ ] 4.5 Dejar `HistoricoViaje.tsx` como composición. Revisar que no queden imports sin uso. _(R4.1)_

- [ ] 5. Cierre de la Fase 1
  - [ ] 5.1 `typecheck`, `lint` y suite completa en verde. _(R6.3)_
  - [ ] 5.2 Medir líneas de `historico/` y de `src/lib/avisos/`: ningún archivo sobre 400. _(R4.4)_
  - [ ] 5.3 Entrada en `CHANGELOG.md` y marca de las tareas.
  - [ ] 5.4 Avisar a Fabricio de B-2 y B-4. La brecha B-1 (librería) solo queda documentada en `BRECHAS.md`.
  - [ ] 5.5 Abrir el PR de la Fase 1 a `pf-wfi-d`, con la lista de archivos movidos y sin cambios de comportamiento. Título propuesto: `[Refactor] [Interno] Histórico del viaje por secciones y avisos unificados`.

### Fase 2: detalle (#56 ya incorporado; atenta a #42 y E2-T15)

- [ ] 6. Preparación
  - [ ] 6.1 Confirmar el alcance del límite de 400 líneas (B-2). _(R7.1)_
  - [ ] 6.2 Traer `pf-wfi-d` de nuevo (merge, la rama ya está publicada). Incorporar #42 y el PR 4 de E2-T15 si ya entraron. Releer `DetalleViaje.tsx` y actualizar `design.md` D-4 con lo que haya cambiado. _(R5.4)_
  - [ ] 6.3 Correr la línea base de nuevo y anotarla.

- [ ] 7. Detalle: migrar los avisos
  - [ ] 7.1 Reemplazar el manejo de toasts de `DetalleViaje.tsx` por `useAvisos` y `ContenedorAvisos`. _(R1.2)_
  - [ ] 7.2 Suite de viajes en verde.

- [ ] 8. Detalle: dividir por sección (un commit por punto)
  - [ ] 8.1 Extraer `AccionesViaje.tsx` y `useTransicionViaje.ts` (incluye `causaPendiente`). _(R5.1, R5.2)_
  - [ ] 8.2 Extraer `EtaViaje.tsx` y `useEtaViaje.ts`. _(R5.1, R5.2)_
  - [ ] 8.3 Extraer `FechaHoraViaje.tsx` y `useFechaHoraViaje.ts`. _(R5.1, R5.2)_
  - [ ] 8.4 Extraer `CierreViaje.tsx` y `useCierreViaje.ts`. _(R5.1, R5.2)_
  - [ ] 8.5 Extraer `AsignacionViaje.tsx` y `useAsignacionViaje.ts`. _(R5.1, R5.2)_
  - [ ] 8.6 Extraer `AccesosViaje.tsx`. _(R5.1)_
  - [ ] 8.7 Dejar `DetalleViaje.tsx` como composición. _(R5.3)_

- [ ] 9. Cierre de la Fase 2
  - [ ] 9.1 `typecheck`, `lint` y suite completa en verde, tests sin cambios de lógica. _(R6)_
  - [ ] 9.2 Medir líneas de `detalle/`, y del módulo completo si B-2 lo exige. _(R5.3, R7)_
  - [ ] 9.3 Actualizar `CHANGELOG.md` y marcar las tareas.
  - [ ] 9.4 Abrir el PR de la Fase 2. Título propuesto: `[Refactor] [Interno] Detalle del viaje por secciones`.
  - [ ] 9.5 Mover la tarjeta de Trello a Done y avisar a quien tiene «Rediseño de Viajes», que va después.

## Grafo de dependencias

`1.1, 1.2 → 2.1 → 2.2 → 2.3 → 3.1 → 3.2 → 4.1 → 4.2 → 4.3 → 4.4 → 4.5 → 5.1 → 5.2 → 5.3 → 5.4 → 5.5`
`5.5 → 6.1, 6.2 → 6.3 → 7.1 → 7.2 → 8.1 → … → 8.7 → 9.1 → 9.2 → 9.3 → 9.4 → 9.5`

## Notas

- Una tarea de extracción no cambia lógica. Si aparece un defecto durante el refactor, se anota en `BRECHAS.md` y se arregla en otra rama.
- Los textos de los avisos, incluidos los que no llevan acento («La transicion no es permitida»), se conservan; los corrige la tarjeta de formularios y avisos.
