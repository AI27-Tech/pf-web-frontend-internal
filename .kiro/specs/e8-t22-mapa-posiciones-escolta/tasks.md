# Implementation Plan: Mapa de posiciones de la escolta (E8-T22)

## Overview

El trabajo parte del PR en borrador #42 (`feat/mapa-posiciones-escolta-maqueta`), no de una implementación nueva. Las tareas 1 a 10 registran el avance ya existente. Las tareas 11 a 17 cubren integración, correcciones, pruebas y cierre. Una tarea marcada como completada solo acredita su alcance descrito; las validaciones posteriores a una fusión se registran por separado.

**Verificación de fuentes:** contexto `caf550d`; contrato integrado `v0.1.0-tracer.55`; librería integrada `0.3.0-beta.3`. El PR partió de `tracer.51`/`ui beta.2` y adoptó las versiones de `pf-wfi-d` en la fusión `ae76f3e`. El último contrato publicado es `tracer.56` y no se adopta porque agrega `canal` para E2-T15/DEC-170.

## Task Dependency Graph

`1–10 → 11 → 12–14 → 15–16`; `17` depende de la fusión del PR #56 en `pf-wfi-d`.

```json
{
  "waves": [
    { "id": 1, "tasks": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
    { "id": 2, "tasks": [11], "dependsOn": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
    { "id": 3, "tasks": [12, 13, 14], "dependsOn": [11] },
    { "id": 4, "tasks": [15, 16], "dependsOn": [12, 13, 14] },
    { "id": 5, "tasks": [17], "dependsOn": [16, "PR #56 en pf-wfi-d"] }
  ]
}
```

## Tasks

### Avance existente del PR #42

- [x] 1. Verificar la tarea y sus fuentes: E8-T22 depende de E2-T9, no de E2-T14/«Sin señal». La operación `listarPosicionesViaje` (`GET /api/v1/viajes/{id}/posiciones`), sus schemas y roles están disponibles en `tracer.51` y se revalidaron en `tracer.55` tras la fusión. El corte C muestra hora/antigüedad sin `Stale` por DEC-159 #16.9; la contradicción con la redacción anterior queda en `BRECHAS.md`.
- [x] 2. Crear los alias de tipos generados y el wrapper HTTP de posiciones. La UI no declara tipos wire ni solicita `vehicle_id`, `gps_id` o payload crudo (`src/lib/contracts/posiciones.ts`, `src/lib/api/posiciones.ts`).
- [x] 3. Integrar la capacidad `viaje.posiciones.ver` para `jefe_operativo`, `administrador`, `monitorista`, `supervisor` y `coordinador`; ocultar la sección y evitar la llamada para `reaccion`, `cotizacion` y `ejecutivo`; obedecer el `403` del BFF.
- [x] 4. Implementar la lectura inicial y el polling con TanStack Query: 30 segundos por defecto, `VITE_POSICIONES_POLLING_MS` con validación, intervalo solo en los cuatro estados en curso y consulta de asignación para resolver nombres del roster.
- [x] 5. Implementar la configuración de mapa base: Leaflet, WMS de INEGI, XYZ genérico de respaldo (el preajuste OSM se retiró en la revisión del PR #42), variables de entorno, atribución y zoom máximo (`configMapaBase.ts`, pruebas unitarias).
- [x] 6. Implementar `MapaPosiciones` con carga diferida, una marca por posición, coordenadas `lat/lon`, etiqueta escapada, nombre accesible y destrucción de mapa/capas al desmontar.
- [x] 7. Implementar la lista textual por unidad con nombre del roster o `unidad_id` de respaldo, hora de `located_at`, antigüedad relativa, velocidad y rumbo. `0` se conserva como valor real, `-1` como «sin rumbo» y no se muestra `Stale`.
- [x] 8. Implementar los estados de carga, lista vacía sin error, aviso `503` degradado, error recuperable con reintento, `403` que oculta la sección y `404` con «Viaje no encontrado». El cliente global mantiene el manejo de `401`.
- [x] 9. Integrar la sección debajo del detalle del viaje y añadir mocks y manejadores para dos unidades, valores cero, valores ausentes, lista vacía y errores.
- [x] 10. Añadir y ejecutar las pruebas dirigidas existentes: `PosicionesViaje.test.tsx`, `configMapaBase.test.ts` y `permisos.test.ts`; cubren formatos, cadencia, varias unidades, hora/antigüedad, ausencia de `Stale`, vacío, `503`, error, `403`, roles sin acceso y configuración de teselas. El mapa Leaflet está mockeado.

### Integración y correcciones pendientes

- [x] 11. Fusionar `pf-wfi-d` dentro de `feat/mapa-posiciones-escolta-maqueta`, conservando el mapa y adoptando las versiones ya presentes en la rama destino (`contracts tracer.55`, `ui beta.3`, enlace de vehículos E2-T12). Resueltos `package.json`, lockfile y `CHANGELOG.md` sin reintroducir versiones anteriores ni eliminar Leaflet; el lockfile conserva las versiones de `pf-wfi-d` y solo añade Leaflet. Fusión completada en `ae76f3e`. Typecheck y 494 pruebas dirigidas en verde; la validación completa queda en la tarea 15. Referencias del spec actualizadas al contrato integrado.
- [x] 12. Corregir el cumplimiento de `@ai27-tech/ui`: el acomodo usa `Grid minItemWidth="18rem"` y `Stack`; se retiraron hexadecimales, `rgba()` y respaldos de color del marcador; `MapaPosiciones.tsx` inicia con `// BRECHA-UI`. No cambió funcionalidad. Detalle y verificación en `CAMBIOS-UI.md`.
- [x] 13. Corregir la coherencia de datos y del mapa: un `404` posterior a una lectura exitosa retira posiciones y marcas anteriores; `403` también invalida datos locales; las actualizaciones del polling conservan zoom/paneo y solo reencuadran cuando cambia el conjunto de unidades; `refetchIntervalInBackground: false` quedó explícito.
- [x] 14. Ampliar pruebas: ciclo de polling (inicio, parada por estado, pausa en background y desmontaje), delegación de `401`, `404` sin datos previos, conservación de encuadre, coordenadas/marcadores/capas y atribución con un doble de Leaflet que verifica las llamadas del mapa. Pruebas nuevas: `PosicionesPolling.test.tsx` y `MapaPosiciones.test.tsx`; las 20 pruebas dirigidas pasan.
- [x] 15. Ejecutar typecheck, lint, pruebas completas y build sobre la rama integrada; corregir regresiones causadas por la fusión sin ampliar el alcance funcional. **Resultado final:** `pnpm run lint` en verde; `pnpm test` con 152 archivos y 2134 pruebas en verde; `pnpm run build` (incluye typecheck) en verde.
- [x] 16. Revisar visualmente y con teclado el detalle integrado, incluida la convivencia con otros bloques del viaje. Registrar evidencia y cualquier limitación de accesibilidad; no declarar conformidad WCAG solo con pruebas automatizadas. **Resultado (2026-12-14):** Angel revisó manualmente el detalle integrado, con «Sin señal» ya fusionado, y se ve bien. No se registraron limitaciones. No se declara conformidad WCAG.

### Cierre condicionado o externo

- [x] 17. Cuando el PR #56 de «Sin señal» esté en `pf-wfi-d`, actualizar nuevamente la rama y ejecutar la regresión conjunta: alerta/badge de condición, polling de detalle y posiciones, estados de error y ausencia de inferencias entre ambas funcionalidades. **Resultado (2026-12-14):**
  - El PR #56 se fusionó en la rama con `pf-wfi-d` (`32105a6`).
  - `SinSenalDetalle.test.tsx` ahora sustituye la sección de posiciones, como las demás pruebas del detalle (`e631b19`).
  - Typecheck y lint pasan. El CI (`calidad` y `e2e`) pasó.
  - La revisión manual del detalle con ambas funcionalidades no encontró problemas (tarea 16).

### Actualización de la tarjeta (DEC-165)

- [x] 18. Mostrar `movimiento` y `direccion` de `PosicionUnidad` (contrato `tracer.54` o posterior; la rama usa `tracer.55`). Estado junto a la hora con `textoMovimiento`; `estacionado` neutro; `sin_senal` con advertencia de icono y texto; dirección debajo de la hora solo si viene. Mocks con los cuatro valores, una unidad sin `movimiento` y unidades con y sin dirección, todas ficticias (`posicionesMovimientoDemo`). Pruebas: texto por estado, solo `sin_senal` con advertencia y dirección presente o ausente. Requirement 3, criterios 8 a 10.
- [ ] 19. Confirmar con el Lead los textos «En marcha», «Detenido» y «Sin señal» para el panel interno; hoy se usan los de DEC-171 #2 (cliente).

## Notes

### Estado del avance

El PR #42 ya tiene integrada la base actual y resuelve la lectura, presentación, permisos, polling, mapa, estados y pruebas dirigidas. También están corregidas la coherencia ante `403/404`, la conservación del encuadre y el cumplimiento visual de `@ai27-tech/ui` (tarea 12, documentada en `CAMBIOS-UI.md`). La revisión visual y de teclado (16) y la regresión con «Sin señal» (17) están hechas. El proveedor productivo de teselas sigue sin decidirse; queda registrado en `BRECHAS.md` §5 y no es tarea de este spec.

### Decisiones cerradas que no se reabren

- Corte C sin etiqueta `Stale`: hora y antigüedad de `located_at` (DEC-159 #16.9).
- Una posición por unidad de la escolta; lista vacía cuando no hay posición o el viaje no está en curso.
- Roles de lectura: `jefe_operativo`, `administrador`, `monitorista`, `supervisor` y `coordinador`; `reaccion`, `cotizacion` y `ejecutivo` reciben `403`.
- Leaflet con mapa base configurable; INEGI para la prueba (DEC-159 #16.10 y #16.10.1).
- La UI no infiere «Sin señal» desde posiciones, movimiento o antigüedad.

### Pendientes que no bloquean el desarrollo aislado

- Corregir en la fuente la redacción anterior de E8-T22 que todavía menciona `Stale` para el corte C.
- Adoptar o no `tracer.56` corresponde a E2-T15/canal de GPS, no a esta tarea.
