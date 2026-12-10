# Brechas — E2-T12 Enlace de vehículos de Motive (panel interno)

Documento de brechas del spec. Cada brecha indica qué pide la tarea, qué existe hoy y qué falta. **No** se rellena nada con una alternativa local. Los criterios de `requirements.md` marcados `[CONDICIONADO a B-n]` dependen de la brecha que aquí se describe.

## Fuentes y versiones verificadas

- **Contexto:** `repos/ai27-platform-context` en `90ba4f4` (último `origin/main`, 2026-12-08).
- **Contrato:** `v0.1.0-tracer.55` (último publicado), leído con `git show` sobre `bff.yaml`. `pf-contracts-d`, `-q` y `-m` no tienen commits después de ese tag. El checkout local está en la rama `feat/ficha-tecnica-e-historico-tracer21` (`d2a3de2`), distinta del tag.
- **Pin del panel:** `@ai27-tech/contracts@0.1.0-tracer.48` (se sube a `tracer.55`, B-4).
- **UI:** `@ai27-tech/ui@0.3.0-beta.2`, verificada en `node_modules` del panel; no se revisó el repo de la librería.

## Decisiones del Lead del 2026-12-08

El Lead respondió a los briefs en **DEC-169** (2026-12-08) y a la revisión del rediseño en **DEC-173** (2026-12-10); ambas están en `argos-context/decision-log.md` de `ai27-platform-context`. El rediseño solo se aparta de DEC-169 #7 (tarjeta), que DEC-173 #1 enmienda con un filtro «Sin enlazar»; del #4 se aparta únicamente en el contador, que cuenta todos los pendientes de forma temporal (DEC-173 #4).

| Decisión                                                                                                          | Dónde queda en el spec    |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Subir el pin a `tracer.55`                                                                                        | B-4; tarea 1.1            |
| Ordenar la lista por `number` en pantalla, vacíos al final                                                        | B-5; R7.2; D-9; tarea 2.6 |
| Contador neutro «sin enlazar», solo para los tres roles                                                           | R11; D-10; tarea 4.3      |
| `409` con mensaje genérico y prevención en la interfaz                                                            | B-1; R8.3 y R8.4; D-6     |
| Enlace solo para `administrador`, `coordinador` y `jefe_operativo`                                                | R1; D-1                   |
| B2710 y B2711 son reservas de AI27 y deben verse «en reserva»; cómo se marcan no está definido, no se separan aún | B-6; R7.11; D-11          |

## Resumen

| Id  | Tipo                     | Estado                                                             | Condiciona                          |
| --- | ------------------------ | ------------------------------------------------------------------ | ----------------------------------- |
| B-1 | Contrato                 | **Cerrada por decisión del Lead** (mensaje genérico)               | Nada                                |
| B-2 | Librería                 | Abierta (tarjeta en curso)                                         | R5.2, R6.2 (se compone con `Modal`) |
| B-3 | Librería                 | Abierta (tarjeta en curso)                                         | Nada: D-4 la evita                  |
| B-4 | Versión del contrato     | **Cerrada por decisión del Lead** (`tracer.55`)                    | Nada                                |
| B-5 | Contexto contra contrato | **Cerrada por decisión del Lead** (orden por `number` en el panel) | Nada                                |
| B-6 | Contexto                 | **Abierta** (cómo se marcan las reservas)                          | R7.11                               |

## B-1. Los `409` del enlace no traen `codigo` enumerado — cerrada por decisión

- **Qué pedía la tarea.** El brief dice que los `409` de enlazar y cambiar «traen un `codigo` para distinguirlos» y pide un mensaje por causa.
- **Qué existe hoy.** `bff.yaml` (tracer.55) usa la respuesta genérica `Conflicto` en esos `409`. Ningún valor de `codigo` del enlace aparece en el contrato ni en el contexto. `pf-svc-catalogos` no está clonado en el workspace.
- **Decisión.** Mensaje genérico en el `409`, con prevención en la interfaz (Lead, 2026-12-08).
- **Cómo queda en el spec.** R8.3 muestra el mensaje genérico. R8.4 y D-6 evitan provocar las causas conocidas: no se ofrece enlazar un vehículo `inactiva`, se usa `PUT` cuando hay enlace vigente y la elección manual solo ofrece vehículos `activa` sin enlace vigente. No se ramifica por `codigo` ni por `mensaje`.
- **Pendiente futuro.** Si el contrato publica los códigos, se agrega un mensaje por causa sin cambiar el diseño.

## B-2. La librería no tiene `ConfirmDialog`

- **Qué pide la tarea.** Pedir confirmación antes de cambiar y de quitar el enlace, explicando qué pasa con las posiciones (brief, regla 2).
- **Qué existe hoy.** `@ai27-tech/ui@0.3.0-beta.2` exporta `Modal`, `Button`, `Alert`. No exporta `ConfirmDialog`. La tarjeta «[Librería] ConfirmDialog: confirmación de acciones» está en el sprint 7 a nombre de Gonzalo, fila de «lo siguiente» n.º 4.
- **Qué falta.** El componente.
- **Impacto.** Ninguno bloqueante: D-7 compone `ConfirmarEnlaceDialog` con `Modal` y `Button`.
- **Propuesta de resolución.** Cuando la librería lo publique, sustituir el cuerpo de `ConfirmarEnlaceDialog`. No se crea un `ConfirmDialog` genérico local. El brief para Gonzalo está en `.scratch/brief-e2-t12-para-gonzalo.md`.

## B-3. La librería no tiene paginación por cursor

- **Qué pide la tarea.** Brief: «paginación por cursor» en la lista «sin enlazar».
- **Qué existe hoy.** `Pagination` recibe `page`, `pageSize` y `total` (por páginas numéricas). La tarjeta «[Librería] Pagination por cursor: Anterior y Siguiente» está en el sprint 7 a nombre de Gonzalo, fila de «lo siguiente» n.º 5.
- **Qué falta.** Una paginación por cursor.
- **Impacto.** Ninguno por ahora: D-4 recorre el cursor completo, como `listarVehiculos`. Además lo necesita el orden por `number` de D-9, que solo es correcto con todas las filas.
- **Propuesta de resolución.** Si la lista crece a cientos de filas, paginar en la interfaz y revisar cómo se ordena.

## B-4. El pin del contrato del panel era anterior al último publicado — cerrada por decisión

- **Qué pedía la tarea.** Brief y tarjeta: subir el pin de `tracer.48` a `tracer.53`.
- **Qué existe hoy.** `package.json` fija `tracer.48`. El último tag es `tracer.55`. Las seis operaciones son idénticas en `tracer.53` y `tracer.55`. Entre `.48` y `.55` el `bff.yaml` agrega 1058 líneas y retira 32; ningún `operationId` desaparece.
- **Decisión.** Subir a `tracer.55` (Lead, 2026-12-08).
- **Cómo queda en el spec.** La tarea 1.1 sube el pin y deja en verde `typecheck`, `lint`, `test` y `build:mock`.

## B-5. Orden de la lista «sin enlazar» — cerrada por decisión

- **Qué pedía la tarea.** El brief y la tarjeta dicen «orden por número de Motive (la da el backend)».
- **Qué existe hoy.** `bff.yaml` (tracer.55): «el orden es por `vehicle_id` ascendente y el cursor es por `vehicle_id`». El contrato no cambia.
- **Decisión.** El panel ordena por `number` en pantalla, con los vacíos al final (Lead, 2026-12-08).
- **Cómo queda en el spec.** R7.2 y D-9: `ordenSinEnlazar` es una función pura. Entre elementos sin `number` se conserva el orden de llegada. **Sin definir por el Lead:** el criterio de comparación; el spec propone alfanumérico natural (`B2` antes que `B10`).

## B-6. Dónde se calcula y cómo se muestra «en reserva» (abierta)

- **Qué pide la tarea.** El brief pedía marcar B2710 y B2711 como reservas de AI27. DEC-163 #9 los describía como vehículos de Motive que no están en Argos, sin alerta. DEC-169 #1 los reclasifica como reservas y los resuelve dándolos de alta en el catálogo y enlazándolos; mientras no estén dados de alta siguen sin enlace y sus posiciones se guardan sin atribuir.
- **Qué está decidido.** Una reserva es un vehículo **activo del catálogo sin viaje en curso**; se deduce, no es un valor del `estado` (DEC-173 #3). No se crea un concepto de reserva dentro del enlace.
- **Qué falta.** Dónde se calcula la reserva (`operacion` o `bff`) y cómo se marca en pantalla. También faltan el nombre del grupo y los datos de alta de B2710 y B2711 (tipo, económico y placas, los aporta Operación).
- **Impacto.** R7.11 queda condicionado: hoy se muestran como cualquier otro elemento sin sugerencias, y no se separan, ocultan ni marcan.
- **Propuesta de resolución.** Pedir al Lead la definición cuando decida dónde se calcula y cómo se marca. No se hardcodean `B2710` y `B2711` en el panel.

## Preguntas abiertas

1. **Enmienda a DEC-169.** Cerrada: DEC-173 (2026-12-10) aprueba el rediseño. El contador y el aviso de cifra parcial se ven solo en la pestaña «Vehículos» (DEC-173 #4).
2. **Criterio de orden.** ¿`B2` antes que `B10` (natural) o comparación de texto simple? El Lead no lo precisó.
3. **Contador en cero.** El spec muestra «0 sin enlazar». ¿Prefieres ocultarlo?
4. **Ubicación [PROPUESTA].** ¿Diálogo desde una columna «Motive» (D-2) o pestaña de Catálogos? El Lead no se pronunció.
5. **Recorrer todas las páginas (D-4).** El Lead no lo confirmó explícitamente, pero el orden por `number` en pantalla lo supone. ¿Se acepta con el supuesto de decenas de vehículos?
