# Plan de implementación: Título de la pestaña y foco al cambiar de pantalla

## Panorama general

Implementa el título por ruta y el foco al `h1` con una pieza transversal en la raíz del router. No depende del PR #42 de Mapa de Posiciones ni modifica sus archivos. El plan tiene cuatro bloques: metadatos puros, componente de navegación accesible, integración con emergencias y cierre con pruebas.

**Estado de avance:** implementado el 2026-12-11. Rama `feat/titulo-pestana-foco-navegacion` desde `pf-wfi-d` en `8448682`. Tareas 1.1 a 4.1 completadas; 3.2 queda parcial por la revisión manual exhaustiva. Contexto verificado en `caf550d`; sin consumo de contrato.

## Grafo de dependencias de tareas

`0.1 → 1.1 → 1.2 → 2.1 → 2.2 → 3.1 → 3.2 → 4.1`

```json
{
  "waves": [
    { "id": 0, "tasks": ["0.1"] },
    { "id": 1, "tasks": ["1.1"] },
    { "id": 2, "tasks": ["1.2"] },
    { "id": 3, "tasks": ["2.1"] },
    { "id": 4, "tasks": ["2.2"] },
    { "id": 5, "tasks": ["3.1"] },
    { "id": 6, "tasks": ["3.2"] },
    { "id": 7, "tasks": ["4.1"] }
  ]
}
```

## Tareas

### Bloque 0: preparación

- [x] 0.1 Crear `feat/titulo-pestana-foco-navegacion` desde `pf-wfi-d` en `8448682`, sin incorporar la rama del mapa. Registrar el spec en `.kiro/specs/titulo-pestana-foco-navegacion/`.
  - _Requisitos: Introducción_

### Bloque 1: metadatos y comportamiento transversal

- [x] 1.1 Crear `src/lib/navigation/screenMetadata.ts` con `resolveScreenTitle`, `buildScreenTitle` y `resolveScreenIdentity`. Cubrir la matriz del diseño, diagonales finales, rutas dinámicas, identificadores codificados, `id` de `/solicitudes` y fallback institucional. Agregar `tests/layout/screen-metadata.test.ts`; no declarar tipos de wire ni tocar rutas de API.
  - _Requisitos: R1.1 a R1.6, R3.1 a R3.5_
- [x] 1.2 Crear `src/app/shell/ScreenAccessibility.tsx` sin salida visual. Separar el efecto de título del efecto de foco; omitir foco en carga inicial, cancelar cuadros pendientes, comparar identidad y enfocar `main h1` o `main` de respaldo. Agregar `tests/layout/screen-accessibility.test.tsx` para carga directa, navegación, regreso, redirecciones, query params, ausencia de `h1` y `tabIndex`.
  - _Requisitos: R2.1 a R2.7, R3.1 a R3.5, R5.2 a R5.4_

### Bloque 2: integración

- [x] 2.1 Montar `ScreenAccessibility` en `src/routes/__root.tsx` antes de `Outlet`. Conservar `PageProgress`, el `Outlet`, el enlace de salto y el `main` existentes. Verificar que una ruta desconocida no conserve el título anterior y que no se enfoque nada en la carga inicial.
  - _Requisitos: R1.1, R1.5, R2.3, R5.1 a R5.3_
- [x] 2.2 Actualizar `BandejaEmergencias.tsx` para componer `(n) ` o `(n+) ` con `buildScreenTitle('Emergencias')`, sin capturar ni restaurar el título previo. Agregar o ajustar pruebas del contador, del sufijo y de la salida de la bandeja. No mover el foco cuando cambia el número de casos.
  - _Requisitos: R4.1 a R4.4_

### Bloque 3: rutas reales

- [x] 3.1 Agregar `e2e/screen-navigation.spec.ts`: iniciar sesión, navegar con Tab y Enter entre dos pantallas privadas, comprobar título y foco en el `h1`, y repetir con atrás del navegador. Mantener la prueba independiente de datos del mapa de posiciones.
  - _Requisitos: R2.1, R2.4, R6.3_
- [~] 3.2 Revisar en modo mock las rutas de la matriz con rol autorizado y al menos una ruta sin `h1` (`SinPermiso`). Corregir únicamente problemas de esta funcionalidad; si una pantalla necesita rediseñar su jerarquía de encabezados, registrarlo como hallazgo y no ampliar el alcance en silencio.
  - _Requisitos: R2.6, R5.2, R6.5_
  - _Avance: recorrido temporal de las rutas principales con títulos correctos; e2e dirigido verifica foco en `h1` y el caso sin `h1` verifica respaldo a `main`. Pendiente revisión manual exhaustiva de rutas dinámicas de emergencia y lector de pantalla._

### Bloque 4: cierre

- [x] 4.1 Ejecutar `pnpm run typecheck`, `pnpm run lint`, `pnpm run test`, `pnpm run build:mock` y la prueba e2e dirigida. Actualizar `CHANGELOG.md` con el comportamiento, archivos y verificación. Dejar constancia aquí de resultados y de cualquier revisión manual pendiente; no declarar conformidad WCAG solo con pruebas automatizadas.
  - _Requisitos: R6.1 a R6.5_
  - _Resultado: `typecheck` ✓, `lint` ✓, `build:mock` ✓, `vitest` 150 archivos / 2147 pruebas ✓ y `playwright e2e/screen-navigation.spec.ts` 1/1 ✓. Una primera corrida completa en paralelo con el build falló por tiempo en tres archivos ajenos; aislados pasaron 71/71 y la suite completa repetida sola quedó 2129/2129; tras ampliar la cobertura de la matriz y de navegación, la corrida final quedó 2147/2147. Pendiente revisión manual con lector de pantalla; no se declara conformidad WCAG._

## Notas

### Decisiones que no se reabren

- El mapa de posiciones no es dependencia técnica de esta tarjeta; no se mezcla su rama.
- El foco se administra en el portal porque la navegación es del portal. No se copia ni modifica `PageHeader`.
- Los cambios de filtros, pestañas y conversación seleccionada no son cambios de pantalla.
- `/solicitudes?id=` sí cambia entre bandeja y detalle, aunque conserve el mismo `pathname`.

### Pendientes que no bloquean

- Si el cuerpo de Trello contiene títulos exactos distintos de la matriz, se actualiza `screenMetadata.ts` y sus pruebas. La arquitectura no cambia.
- Si una pantalla sin `h1` necesita una corrección de jerarquía más amplia, se reporta como hallazgo separado; el respaldo a `main` evita perder el foco mientras tanto.
