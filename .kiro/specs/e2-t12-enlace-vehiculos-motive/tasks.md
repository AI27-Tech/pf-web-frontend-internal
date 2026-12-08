# Implementation Plan: Enlace de vehículos de Motive (E2-T12, panel interno)

## Overview

Las tareas implementan en `/catalogos` la sección «Vehículo en Motive» de cada vehículo y la lista «Vehículos de Motive sin enlazar» (DEC-163, E5-HU-039). El contrato ya publica las seis operaciones en `tracer.53` y `tracer.55`; el panel fija `tracer.48`, así que la **primera tarea sube el pin** (B-4, pendiente de decisión). Lo que el contrato o la librería no ofrecen (códigos de `409`, `ConfirmDialog`, paginación por cursor) está en `BRECHAS.md` y se resuelve sin relleno local: mensaje genérico para el `409` (D-6) y `Modal` compuesto (D-7).

El plan se divide en cinco bloques: **A** base (pin, tipos, capacidad), **B** capa de datos (wrapper, mocks, hooks, mensajes), **C** sección «Vehículo en Motive», **D** lista «sin enlazar» y **E** cierre.

Las decisiones marcadas **[PROPUESTA]** en `design.md` (D-2, D-3) se confirman antes de la tarea 3.5 y 4.2; si cambian, solo se mueven esas dos tareas.

## Estado de avance

Spec generado el 2026-12-08. Ninguna tarea iniciada. Rama de trabajo: `feat/e2-t12-enlace-vehiculos-motive` (desde `pf-wfi-d` en `81826fd`). Pendientes de decisión antes de la tarea 1.1: pin `tracer.53` o `tracer.55` (B-4).

## Task Dependency Graph

`A: 1.1 → 1.2, 1.3 · B: 2.5, 2.1, 2.3 → 2.2, 2.4 · C: 3.1, 3.3 y (con 2.4) 3.2 → 3.4 → 3.5 · D: 4.1 → 4.2 (después de 3.5) · E: 5.1 a 5.3 → 5.4 → 5.5 → 5.6 (bloqueada)`

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3", "2.5"] },
    { "id": 2, "tasks": ["2.1", "2.3"] },
    { "id": 3, "tasks": ["2.2", "2.4", "3.1", "3.3"] },
    { "id": 4, "tasks": ["3.2", "4.1"] },
    { "id": 5, "tasks": ["3.4"] },
    { "id": 6, "tasks": ["3.5"] },
    { "id": 7, "tasks": ["4.2"] },
    { "id": 8, "tasks": ["5.1", "5.2", "5.3"] },
    { "id": 9, "tasks": ["5.4"] },
    { "id": 10, "tasks": ["5.5"] },
    { "id": 11, "tasks": ["5.6"] }
  ]
}
```

Las tareas que tocan el mismo archivo están en ondas distintas (`SeccionVehiculos.tsx`: 3.5 en la onda 6 y 4.2 en la 7). Las ondas 3 y 4 dependen del hook de la tarea 2.4. La tarea 5.6 está **bloqueada** hasta que `core` suba los pines del enlace.

## Tasks

### Bloque A: base

- [ ] 1.1 Subir `@ai27-tech/contracts` en `package.json` al pin decidido (propuesto `0.1.0-tracer.55`; mínimo `tracer.53`), correr `pnpm install` y dejar en verde `pnpm typecheck`, `pnpm lint`, `pnpm test` y `pnpm build:mock`. Corregir en la misma rama lo que rompan los cambios de `tracer.49` a `tracer.52`. No tocar nada más del contrato.
  - _Requirements: R1, R8; B-4_
- [ ] 1.2 Crear `src/lib/contracts/enlacesMotive.ts` que re-exporte desde `components['schemas']` de `@ai27-tech/contracts/openapi/bff`: `EnlaceMotive`, `EnlaceMotiveEntrada`, `EnlaceMotiveVehiculo`, `SugerenciaEnlaceMotive`, `VehiculoMotiveSinEnlazar`, `PaginaVehiculosMotiveSinEnlazar` y `PaginaEnlacesMotive`. No declarar tipos de wire a mano.
  - _Requirements: R3, R4, R7_
- [ ] 1.3 Agregar `'catalogos.enlazarMotive': [JO, COO]` en `src/lib/permisos/capacidades.ts` (el administrador se suma por defecto) y `puedeEnlazarMotive(rol)` en `src/features/catalogos/afordancias.ts`. Ampliar `src/lib/permisos/permisos.test.ts` con la fila `'catalogos.enlazarMotive': 'JO COO ADM'`.
  - _Requirements: R1.1 a R1.4_

### Bloque B: capa de datos

- [ ] 2.1 Crear `src/lib/api/enlacesMotive.ts` con `obtenerEnlaceVehiculo`, `crearEnlace` (`POST`), `cambiarEnlace` (`PUT`), `quitarEnlace` (`DELETE`), `listarSinEnlazar` y `listarEnlacesVigentes` (`solo_vigentes=true`). Las dos listas recorren el cursor con el mismo atajo que `listarVehiculos` (un cursor repetido se trata como fin). Cuerpo de crear y cambiar: solo `{ vehicle_id }`.
  - _Requirements: R3, R4, R5, R6, R7.2_
- [ ] 2.2 Pruebas del wrapper con MSW: verbos y rutas, cuerpo con exactamente `vehicle_id`, `204` sin cuerpo en `quitarEnlace`, recorrido del cursor completo y cursor repetido, `codigo` de `ApiError` conservado en un `409`.
  - _Requirements: R4.3, R5.3, R6.3, R7.2, R8_
- [ ] 2.3 Crear `src/mocks/enlacesMotive.ts` con las seis rutas y las reglas de precedencia del contrato, tres vehículos (enlazado con historia, sin enlace, `inactiva` con historia `baja_vehiculo`) y la lista «sin enlazar» con cuatro filas (una sugerencia B2474, sin sugerencia B2710, dos sugerencias, sin `number`). Registrar los handlers en `src/mocks/handlers.ts`. Guarda de rol con los tres roles habilitados y `401` sin token. El `409` responde con un `codigo` desconocido para ejercitar R8.4.
  - _Requirements: R1, R7, R8; escenarios 1 a 15_
- [ ] 2.4 Crear `src/features/catalogos/enlaceMotive/useEnlaceMotive.ts` con `useEnlaceVehiculo`, `useSinEnlazar`, `useEnlacesVigentes` y las mutaciones `useEnlazar`, `useCambiar`, `useQuitar`. Cada mutación exitosa invalida las tres claves de D-8. `retry: false` y habilitado solo con `puedeEnlazarMotive` y `accessToken`.
  - _Requirements: R1.2, R9.1_
- [ ] 2.5 Crear `src/features/catalogos/enlaceMotive/mensajes.ts` con la traducción de `causa_cierre`, la clasificación de `ApiError` por `status` y `codigo` (tabla de `409` vacía hasta cerrar B-1; mensaje genérico para el resto) y los textos de las confirmaciones. Pruebas unitarias de cada rama, incluida la causa de cierre desconocida.
  - _Requirements: R3.4, R8; B-1_

### Bloque C: sección «Vehículo en Motive»

- [ ] 3.1 Crear `EnlaceVigente.tsx` (vehicle_id y `vigente_desde` con `lib/fechas`, o «Sin enlazar» neutro con `Badge`, sin tono de alerta) y `HistoriaEnlaces.tsx` (solo lectura, orden del `bff`, causa de cierre legible, `EmptyState` si no hay).
  - _Requirements: R3_
- [ ] 3.2 Crear `SelectorVehiculoMotive.tsx`: `Select variant="searchable"` dentro de `FormField`, opciones desde `useSinEnlazar` con `number` (o «Sin número»), `vehicle_id` y `vin`. Estado vacío sin captura manual.
  - _Requirements: R4.1, R4.2, R4.6_
- [ ] 3.3 Crear `ConfirmarEnlaceDialog.tsx` con `Modal` y `Button`: texto de cambiar (posiciones ya guardadas conservan el vehículo anterior) y de quitar (vuelve a «pendiente de enlazar», posiciones nuevas sin atribuir). Marcar en un comentario la sustitución futura por `ConfirmDialog` (B-2).
  - _Requirements: R5.2, R6.2; B-2_
- [ ] 3.4 Crear `EnlaceMotiveDialog.tsx`: carga con `Skeleton`, error con reintento, `404`, enlace vigente, historia y acciones según estado (`Enlazar` solo sin enlace y `activa`; `Cambiar` solo con enlace y `activa`; `Quitar` solo con enlace). Un solo envío por acción; `Alert` de error dentro del diálogo conservando la selección; nota de que el mapa puede tardar hasta unos 30 s.
  - _Requirements: R2.2 a R2.5, R4, R5, R6, R8, R9_
- [ ] 3.5 En `SeccionVehiculos.tsx` agregar la columna «Motive» visible con `puedeEnlazarMotive`, independiente de `escribe`, con `EnlaceAccion` y `aria-label` que incluya el vehículo, y montar `EnlaceMotiveDialog`. No alterar la columna «Acciones» ni el alta y edición existentes.
  - _Requirements: R1.1, R1.4, R2.1, R10.3; D-2_

### Bloque D: lista «sin enlazar»

- [ ] 4.1 Crear `SelectorVehiculoCatalogo.tsx` (vehículos `activa` sin enlace vigente: `useVehiculos` menos los `vehiculo_id` de `useEnlacesVigentes`) y `FilaSugerencias.tsx` (0: «Elegir vehículo»; 1: «Confirmar enlace»; N: `Radio` sin preselección con económico y placas).
  - _Requirements: R7.3 a R7.6; D-5_
- [ ] 4.2 Crear `SeccionSinEnlazar.tsx` con `Section` y `Table` (`number` o «Sin número», `vehicle_id`, `vin` o «—», primera y última muestra con `lib/fechas`, sugerencias), `SkeletonTable`, `EmptyState` y error con reintento; confirmar quita la fila tras refrescar. Montarla encima de la tabla en `SeccionVehiculos.tsx` **después** de la tarea 3.5 para no editar el archivo dos veces a la vez.
  - _Requirements: R7; D-3, D-4_

### Bloque E: cierre

- [ ] 5.1 Pruebas de componentes (Testing Library + MSW) de los escenarios 1 a 15: enlazar con sugerencia, sin sugerencia, varias sugerencias, cambiar con confirmación, quitar, vehículo `inactiva`, `403`, `404`, `409` con `codigo` desconocido, lista vacía, error y carga. Un caso de `jefe_operativo` que enlaza sin ver «Editar».
  - _Requirements: R1 a R9_
- [ ] 5.2 Pruebas de propiedades de `design.md` (una por archivo bajo `tests/catalogos/enlaceMotive/`): ningún enlace sin acción, cuerpo mínimo, verbo según estado, ocultar por rol, orden del servidor, `sugerencias` vacío sin alerta, vehículo `inactiva` sin enlazar.
  - _Requirements: R1.2, R4, R5.3, R7_
- [ ] 5.3 Pruebas de teclado de los diálogos de este spec: foco al abrir, Escape, retorno del foco, etiquetas y errores anunciados. Se alinean con la tarjeta «Accesibilidad: diálogos con foco y teclado».
  - _Requirements: R10.2_
- [ ] 5.4 e2e contra mocks en `e2e/` para `jefe_operativo`, `coordinador` y `administrador` (enlazar, cambiar, quitar) y para un rol sin permiso (no llega a la sección). Debe pasar `pnpm typecheck` ampliado cuando la tarjeta de tooling esté integrada.
  - _Requirements: R1, R4 a R7_
- [ ] 5.5 Entrada de `CHANGELOG.md` y PR hacia `pf-wfi-d` con el texto de la plantilla del repo. Verificación final: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build:mock` y `pnpm test:e2e` en verde.
  - _Requirements: todos_
- [ ] 5.6 **Bloqueada.** e2e del flujo completo con `scripts/demo/demo.sh up --gps` cuando `core` suba los pines de `catalogos` y `operacion`. Hasta entonces la demo siembra el enlace de B2474 y B2023 por SQL.
  - _Requirements: R4 a R7_

## Fuera de este plan

Los puntos de `requirements.md` → «Fuera de alcance»: CRUD de todos los catálogos, lectura del enlace por otros roles, alertas por vehículos sin enlazar, B2709, comparación por VIN.
