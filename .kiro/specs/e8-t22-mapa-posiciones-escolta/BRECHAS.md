# Brechas y pendientes de definición: E8-T22

Este documento separa las brechas reales del avance ya implementado. Ninguna obliga a inventar endpoints, campos, enums o componentes compartidos.

## 1. Contradicción documental sobre `Stale`

**Qué pide la redacción anterior.** La fila E8-T22 de `docs/historias-tecnicas/v2/E2-seguimiento-gps-motive.md` menciona estados de carga, error y `Stale`; el criterio general del corte C también dice que una posición fuera de umbral se marca `Stale`.

**Qué decidió después el Lead.** DEC-159 #16.9 (2026-12-03) establece para el panel interno: hora (`located_at`) y antigüedad, **sin etiqueta `Stale`**; el umbral configurable llega con el corte D. El brief de `ai27-platform-context/.scratch/brief-mapa-panel-gps/BRIEF-ANGEL.md` repite esa regla y excluye `Stale` del corte.

**Impacto.** El comportamiento está decidido para C; no hay una regla nueva que inventar. La contradicción puede generar retrabajo si alguien implementa contra la fila antigua.

**Resolución propuesta.** Mantener el comportamiento de DEC-159 #16.9 y pedir a Producto/Fabricio que actualice la historia técnica. No se edita el repo compartido de contexto sin una solicitud explícita.

## 2. `503` requerido por el brief, no declarado por el BFF

**Qué pide la tarea.** El brief exige que un `503 degradado` muestre un aviso sin romper la pantalla. La implementación y las pruebas ya lo contemplan.

**Qué existe en el contrato verificado.** `contracts/openapi/bff.yaml` de `v0.1.0-tracer.55`, versión integrada en la rama, declara para `listarPosicionesViaje` respuestas `200`, `401`, `403` y `404`; tampoco la revisión anterior de `v0.1.0-tracer.51` declaraba `503`, ni el último publicado, `v0.1.0-tracer.56` (verificado el 2026-12-14). El Lead lo pidió registrar en la revisión del PR #42. No falta un schema para pintar el aviso.

**Comportamiento decidido para la UI (DEC-175 #3, aprobada por el Lead el 2026-12-15, pendiente de registro).** Con `503` o el error degradado reconocido por el cliente, si ya había posiciones, se conservan las marcas y la lista con la etiqueta «Última posición conocida». El aviso indica que no se pudo consultar o actualizar la posición, no que la escolta carezca de GPS. Los demás errores conservan el error genérico con reintento.

**Impacto.** La UI puede clasificar el estado HTTP degradado, pero el contrato no documenta ese comportamiento ni una forma de error específica. No se debe inventar un payload.

**Estado.** Decidido para la UI. Solo falta la documentación contractual: que se declare la respuesta o se confirme que es un error de infraestructura fuera del contrato funcional. **Owner:** Lead / dueño de `pf-pkg-contracts`, no Product Management. No bloquea el PR #42.

## 3. `@ai27-tech/ui` no ofrece un mapa interactivo

**Qué necesita la tarea.** Un mapa con teselas configurables, una marca por unidad, etiquetas, encuadre y ciclo de vida de Leaflet.

**Qué existe en la librería.** El catálogo de `@ai27-tech/ui@0.3.0-beta.3`, versión integrada en la rama, no incluye un componente de mapa. Leaflet fue decidido por el Lead para esta capacidad (DEC-159 #16.10 y #16.10.1).

**Impacto.** El mapa local es necesario. Debe quedar marcado como brecha de UI para que no se copie como patrón silencioso ni se reemplace por otra librería de componentes.

**Resolución propuesta.** Mantener `MapaPosiciones` como integración especializada de Leaflet, añadir `// BRECHA-UI: mapa interactivo de posiciones no disponible en @ai27-tech/ui` en la primera línea y reportar la necesidad al equipo de librería. Las primitivas de alrededor sí deben seguir saliendo de `@ai27-tech/ui`.

**Estado de la tarea 12.** `MapaPosiciones.tsx` ya inicia con la marca `BRECHA-UI`; el acomodo usa `Grid`/`Stack`, y los marcadores consumen tokens de color, radio y sombra. El detalle está en `CAMBIOS-UI.md`. La brecha de librería sigue abierta hasta que exista un componente de mapa publicable.

## 4. Versiones que no deben confundirse

| Elemento               | PR #42 antes de fusionar | `pf-wfi-d`        | Rama integrada    | Último publicado                  |
| ---------------------- | ------------------------ | ----------------- | ----------------- | --------------------------------- |
| `@ai27-tech/contracts` | `0.1.0-tracer.51`        | `0.1.0-tracer.55` | `0.1.0-tracer.55` | `0.1.0-tracer.56`                 |
| `@ai27-tech/ui`        | `0.3.0-beta.2`           | `0.3.0-beta.3`    | `0.3.0-beta.3`    | verificar changelog al actualizar |

El checkout local de contratos sigue en una rama feature, commit `d2a3de2`, distinta de los tags; no se usa como fuente de wire.

`tracer.56` agrega `canal` para E2-T15/DEC-170. No es un prerrequisito de E8-T22 y no se adopta dentro de esta tarea. Después de la fusión, el contrato se lee desde el tag que realmente quedó en `package.json`, no desde el checkout local.

## 5. Pendientes fuera del contrato y de la librería

- **Ubicación visual (resuelta):** la sección va debajo de las columnas del detalle, sin pestaña propia (DEC-175 #1, aprobada por el Lead el 2026-12-15, pendiente de registro).
- **Mapa base de producción:** se aplica DEC-174: INEGI es el mapa base de producción del panel interno y `VITE_MAPA_BASE_*` conserva el respaldo (DEC-175 #4). Siguen abiertos la confirmación escrita del INEGI, la disponibilidad, la caché, el plazo, el monto y el proveedor de respaldo. El preajuste de OpenStreetMap se retiró (opción A del brief): `xyz` es un tipo genérico que exige URL y atribución.
- **`maplibre-gl` sin uso:** sigue en `dependencies` (6.7.0) y el README lo presenta como la librería del mapa (fila de stack y decisión abierta #10). DEC-174 #2 mantiene Leaflet. Se retira en un PR `chore/` aparte, que actualiza la dependencia y el README. La forma de dibujar la incertidumbre (decisión #10) sigue abierta aunque cambie la librería.
- **Validación integrada (resuelta):** el PR #56 («Sin señal») ya está fusionado en la rama; ver tarea 17.
