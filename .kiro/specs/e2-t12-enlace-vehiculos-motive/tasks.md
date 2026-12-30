# Implementation Plan: Enlace de vehículos de Motive (E2-T12, panel interno)

## Overview

Las tareas implementan en `/catalogos` la sección «Vehículo en Motive» de cada vehículo y la lista «Vehículos de Motive sin enlazar» (DEC-163, E5-HU-039). El contrato ya publica las seis operaciones en `tracer.53` y `tracer.55`; el panel fija `tracer.48`, así que la **primera tarea sube el pin** (B-4, pendiente de decisión). Lo que el contrato o la librería no ofrecen (códigos de `409`, `ConfirmDialog`, paginación por cursor) está en `BRECHAS.md` y se resuelve sin relleno local: mensaje genérico para el `409` (D-6) y `Modal` compuesto (D-7).

El plan se divide en cinco bloques: **A** base (pin, tipos, capacidad), **B** capa de datos (wrapper, mocks, hooks, mensajes), **C** sección «Vehículo en Motive», **D** lista «sin enlazar» y **E** cierre.

Las decisiones marcadas **[PROPUESTA]** en `design.md` (D-2, D-3 y el criterio de orden de D-9) se confirman antes de las tareas 2.6, 3.5 y 4.2; si cambian, solo se mueven esas tareas. El Lead aprobó el 2026-12-08 (DEC-169, registrada): pin `tracer.55`, orden por `number` con vacíos al final, contador neutro para los tres roles y `409` genérico con prevención en la interfaz. B2710 y B2711 («en reserva») no se separan hasta que se defina cómo se marcan (B-6).

## Estado de avance

Spec generado el 2026-12-08 y ajustado ese mismo día con las decisiones del Lead. Ninguna tarea iniciada. Rama de trabajo: `feat/e2-t12-enlace-vehiculos-motive` (desde `pf-wfi-d` en `81826fd`). Sin pendientes de decisión para empezar la tarea 1.1.

**Rediseño del 2026-12-08, aprobado en DEC-173 (2026-12-10):** la tabla solo muestra el estado de enlace y todo se hace en un modal, con un filtro «Enlace» en la tabla. Dejan de existir la lista «sin enlazar» (R7, tareas 4.1 y 4.2) y `ConfirmarEnlaceDialog` (tarea 3.3); el contador (tarea 4.3, DEC-169 #4) se conserva. Ver `requirements.md` y `design.md`, que ya reflejan el cambio.
equirements.md y design.md aún no reflejan este cambio.

## Task Dependency Graph

`A: 1.1 → 1.2, 1.3 · B: 2.5, 2.1, 2.3, 2.6 → 2.2, 2.4 · C: 3.1, 3.3 y (con 2.4) 3.2 → 3.4 → 3.5 · D: 4.1 → 4.2 (después de 3.5), 4.3 · E: 5.1 a 5.3 → 5.4 → 5.5 → 5.6 (bloqueada)`

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3", "2.5"] },
    { "id": 2, "tasks": ["2.1", "2.3", "2.6"] },
    { "id": 3, "tasks": ["2.2", "2.4", "3.1", "3.3"] },
    { "id": 4, "tasks": ["3.2", "4.1", "4.3"] },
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

- [x] 1.1 Subir `@ai27-tech/contracts` en `package.json` a `0.1.0-tracer.55` (aprobado por el Lead el 2026-12-08), correr `pnpm install` y dejar en verde `pnpm typecheck`, `pnpm lint`, `pnpm test` y `pnpm build:mock`. Corregir en la misma rama lo que rompan los cambios de `tracer.49` a `tracer.52`. No tocar nada más del contrato.
  - _Requirements: R1, R8; B-4_
- [x] 1.2 Crear `src/lib/contracts/enlacesMotive.ts` que re-exporte desde `components['schemas']` de `@ai27-tech/contracts/openapi/bff`: `EnlaceMotive`, `EnlaceMotiveEntrada`, `EnlaceMotiveVehiculo`, `SugerenciaEnlaceMotive`, `VehiculoMotiveSinEnlazar`, `PaginaVehiculosMotiveSinEnlazar` y `PaginaEnlacesMotive`. No declarar tipos de wire a mano.
  - _Requirements: R3, R4, R7_
- [x] 1.3 Agregar `'catalogos.enlazarMotive': [JO, COO]` en `src/lib/permisos/capacidades.ts` (el administrador se suma por defecto) y `puedeEnlazarMotive(rol)` en `src/features/catalogos/afordancias.ts`. Ampliar `src/lib/permisos/permisos.test.ts` con la fila `'catalogos.enlazarMotive': 'JO COO ADM'`.
  - _Requirements: R1.1 a R1.4_

### Bloque B: capa de datos

- [x] 2.1 Crear `src/lib/api/enlacesMotive.ts` con `obtenerEnlaceVehiculo`, `crearEnlace` (`POST`), `cambiarEnlace` (`PUT`), `quitarEnlace` (`DELETE`), `listarSinEnlazar` y `listarEnlacesVigentes` (`solo_vigentes=true`). Las dos listas recorren el cursor con el mismo atajo que `listarVehiculos` (un cursor repetido se trata como fin). Cuerpo de crear y cambiar: solo `{ vehicle_id }`.
  - _Requirements: R3, R4, R5, R6, R7.2_
- [x] 2.2 Pruebas del wrapper con MSW: verbos y rutas, cuerpo con exactamente `vehicle_id`, `204` sin cuerpo en `quitarEnlace`, recorrido del cursor completo y cursor repetido, `codigo` de `ApiError` conservado en un `409`.
  - _Requirements: R4.3, R5.3, R6.3, R7.2, R8_
- [x] 2.3 Crear `src/mocks/enlacesMotive.ts` con las seis rutas y las reglas de precedencia del contrato, tres vehículos (enlazado con historia, sin enlace, `inactiva` con historia `baja_vehiculo`) y la lista «sin enlazar» con cuatro filas **fuera de orden de `number`** (una sugerencia B2474, sin sugerencia B2710, dos sugerencias, sin `number`). Registrar los handlers en `src/mocks/handlers.ts`. Guarda de rol con los tres roles habilitados y `401` sin token. El `409` responde sin `codigo` reconocido, para ejercitar R8.3.
  - _Requirements: R1, R7, R8; escenarios 1 a 15_
- [x] 2.4 Crear `src/features/catalogos/enlaceMotive/useEnlaceMotive.ts` con `useEnlaceVehiculo`, `useSinEnlazar`, `useEnlacesVigentes` y las mutaciones `useEnlazar`, `useCambiar`, `useQuitar`. Cada mutación exitosa invalida las tres claves de D-8. `retry: false` y habilitado solo con `puedeEnlazarMotive` y `accessToken`. `useSinEnlazar` devuelve el resultado de `ordenSinEnlazar` (2.6) y lo comparten la lista, el selector y el contador.
  - _Requirements: R1.2, R9.1_
- [x] 2.5 Crear `src/features/catalogos/enlaceMotive/mensajes.ts` con la traducción de `causa_cierre`, la clasificación de `ApiError` por `status` (el `409` siempre usa el mensaje genérico de R8.3) y los textos de las confirmaciones. Pruebas unitarias de cada rama, incluida la causa de cierre desconocida.
  - _Requirements: R3.4, R8_

- [x] 2.6 Crear `src/features/catalogos/enlaceMotive/ordenSinEnlazar.ts`: función pura que ordena ascendente por `number` (comparación alfanumérica natural) y deja al final los elementos con `number` `null` o vacío, conservando entre ellos el orden de llegada. `useSinEnlazar` (2.4) devuelve su resultado. Pruebas unitarias con `B2`, `B10`, vacíos, `null` y empates.
  - _Requirements: R7.2, R7.11; D-9_

### Bloque C: sección «Vehículo en Motive»

- [x] 3.1 Crear `EnlaceVigente.tsx` (vehicle_id y `vigente_desde` con `lib/fechas`, o «Sin enlazar» neutro con `Badge`, sin tono de alerta) y `HistoriaEnlaces.tsx` (solo lectura, orden del `bff`, causa de cierre legible, `EmptyState` si no hay).
  - _Requirements: R3_
- [x] 3.2 Crear `SelectorVehiculoMotive.tsx`: `Select variant="searchable"` dentro de `FormField`, opciones desde `useSinEnlazar` con `number` (o «Sin número»), `vehicle_id` y `vin`. Estado vacío sin captura manual.
  - _Requirements: R4.1, R4.2, R4.6_
- [x] 3.3 **[Reemplazada por el rediseño del 2026-12-08]** Crear `ConfirmarEnlaceDialog.tsx` con `Modal` y `Button`: texto de cambiar (posiciones ya guardadas conservan el vehículo anterior) y de quitar (vuelve a «pendiente de enlazar», posiciones nuevas sin atribuir). Marcar en un comentario la sustitución futura por `ConfirmDialog` (B-2).
  - _Requirements: R5.2, R6.2; B-2_
- [x] 3.4 Crear `EnlaceMotiveDialog.tsx`: carga con `Skeleton`, error con reintento, `404`, enlace vigente, historia y acciones según estado (`Enlazar` solo sin enlace y `activa`; `Cambiar` solo con enlace y `activa`; `Quitar` solo con enlace). Un solo envío por acción; `Alert` de error dentro del diálogo conservando la selección; nota de que el mapa puede tardar hasta unos 30 s.
  - _Requirements: R2.2 a R2.5, R4, R5, R6, R8, R9_
- [x] 3.5 En `SeccionVehiculos.tsx` agregar la columna «Motive» visible con `puedeEnlazarMotive`, independiente de `escribe`, con `EnlaceAccion` y `aria-label` que incluya el vehículo, y montar `EnlaceMotiveDialog`. No alterar la columna «Acciones» ni el alta y edición existentes.
  - _Requirements: R1.1, R1.4, R2.1, R10.3; D-2_

### Bloque C2: rediseño del 2026-12-08 (después de la tarea 5.4)

- [x] 3.6 Tabla: columnas «Motive» (estado) e «ID en Motive» (`vehicle_id`) solo informativas, con `CeldaMotive` y `CeldaIdMotive`; «Sin dato» si fallan los enlaces vigentes.
  - _Requirements: R11_
- [x] 3.7 Columna «Acciones» con `catalogos.escribir` o `catalogos.enlazarMotive`, con el icono de `AccionMotive` antes de «Editar» (no se ofrece a vehículos inactivos).
  - _Requirements: R2.1_
- [x] 3.8 Modal con pestañas «Enlace» e «Historia», confirmación en línea de cambiar y quitar, y opciones «Sugerido» en el selector (R7.3 a R7.5).
  - _Requirements: R4 a R7_
- [x] 3.9 Esqueleto del modal y del selector con la estructura del contenido (`EsqueletoEnlace`).
  - _Requirements: R2.3, R7.6_

- [x] 3.10 Tope de páginas (MAX_PAGINAS = 50) en el recorrido de las dos listas (DEC-169 #8), con su prueba.
  - _Requirements: R7.1, R11.1_

- [x] 3.11 Filtro «Enlace» (Enlazado y Sin enlazar) en la tabla de vehículos, con estado derivado de los enlaces vigentes (DEC-173 #1).
  - _Requirements: R11.9_
- [x] 3.12 Aviso de cifra parcial y «N+» en el contador cuando el recorrido llega al tope de 50 páginas (DEC-173 #5).
  - _Requirements: R7.1, R11.8_

### Bloque D: lista «sin enlazar»

- [x] 4.1 **[Reemplazada por el rediseño del 2026-12-08]** Crear `SelectorVehiculoCatalogo.tsx` (vehículos `activa` sin enlace vigente: `useVehiculos` menos los `vehiculo_id` de `useEnlacesVigentes`) y `FilaSugerencias.tsx` (0: «Elegir vehículo»; 1: «Confirmar enlace»; N: `Radio` sin preselección con económico y placas).
  - _Requirements: R7.3 a R7.6; D-5_
- [x] 4.2 **[Reemplazada por el rediseño del 2026-12-08]** Crear `SeccionSinEnlazar.tsx` con `Section` y `Table` (`number` o «Sin número», `vehicle_id`, `vin` o «—», primera y última muestra con `lib/fechas`, sugerencias), `SkeletonTable`, `EmptyState` y error con reintento; confirmar quita la fila tras refrescar. B2710 y B2711 no se separan (R7.11). Montarla encima de la tabla en `SeccionVehiculos.tsx` **después** de la tarea 3.5 para no editar el archivo dos veces a la vez.
  - _Requirements: R7; D-3, D-4_

- [x] 4.3 Crear `ContadorSinEnlazar.tsx` (`Badge` neutro «N sin enlazar», sin icono ni color de alerta; sin número mientras carga o ante error; «0 sin enlazar» con lista vacía) y montarlo en la cabecera de `Catalogos.tsx` solo con `puedeEnlazarMotive`, reutilizando `useSinEnlazar`. No alterar la carga de vehículos y custodios.
  - _Requirements: R11; D-10_

### Bloque E: cierre

- [x] 5.1 Pruebas de componentes (Testing Library + MSW) de los escenarios 1 a 17: enlazar con sugerencia, sin sugerencia, varias sugerencias, cambiar con confirmación, quitar, vehículo `inactiva`, `403`, `404`, `409` genérico, lista vacía, error y carga, orden por `number` con vacíos al final y contador. Un caso de `jefe_operativo` que enlaza sin ver «Editar» y uno de `monitorista` sin contador.
  - _Requirements: R1 a R11_
- [x] 5.2 Pruebas de propiedades de `design.md` (una por archivo bajo `tests/catalogos/enlaceMotive/`): ningún enlace sin acción, cuerpo mínimo, verbo según estado, ocultar por rol, orden por `number`, `sugerencias` vacío sin alerta, vehículo `inactiva` sin enlazar, contador coherente y reservas sin trato especial.
  - _Requirements: R1.2, R4, R5.3, R7, R11_
- [x] 5.3 Pruebas de teclado de los diálogos de este spec: foco al abrir, Escape, retorno del foco, etiquetas y errores anunciados. Se alinean con la tarjeta «Accesibilidad: diálogos con foco y teclado».
  - _Requirements: R10.2_
- [x] 5.4 e2e contra mocks en `e2e/` para `jefe_operativo`, `coordinador` y `administrador` (enlazar, cambiar, quitar) y para un rol sin permiso (no llega a la sección). Debe pasar `pnpm typecheck` ampliado cuando la tarjeta de tooling esté integrada.
  - _Requirements: R1, R4 a R7_
- [x] 5.5 Entrada de `CHANGELOG.md` y PR hacia `pf-wfi-d` con el texto de la plantilla del repo. Verificación final: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build:mock` y `pnpm test:e2e` en verde.
  - _Requirements: todos_
- [ ] 5.6 **Bloqueada.** e2e del flujo completo con `scripts/demo/demo.sh up --gps` cuando `core` suba los pines de `catalogos` y `operacion`. Hasta entonces la demo siembra el enlace de B2474 y B2023 por SQL.
  - _Requirements: R4 a R7_

## Fuera de este plan

Los puntos de `requirements.md` → «Fuera de alcance»: CRUD de todos los catálogos, lectura del enlace por otros roles, alertas por vehículos sin enlazar, B2709, comparación por VIN.
