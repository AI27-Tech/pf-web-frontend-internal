# Brechas — E2-T12 Enlace de vehículos de Motive (panel interno)

Documento de brechas del spec. Cada brecha indica qué pide la tarea, qué existe hoy y qué falta. **No** se rellena nada con una alternativa local. Los criterios de `requirements.md` marcados `[CONDICIONADO a B-n]` dependen de la brecha que aquí se describe.

## Fuentes y versiones verificadas

- **Contexto:** `repos/ai27-platform-context` en `3505686`.
- **Contrato:** `v0.1.0-tracer.55` (último publicado), leído con `git show` sobre `bff.yaml`. El checkout local está en la rama `feat/ficha-tecnica-e-historico-tracer21` (`d2a3de2`), distinta del tag.
- **Pin del panel:** `@ai27-tech/contracts@0.1.0-tracer.48`.
- **UI:** `@ai27-tech/ui@0.3.0-beta.2`.

## Resumen

| Id  | Tipo                     | Estado                     | Condiciona                          |
| --- | ------------------------ | -------------------------- | ----------------------------------- |
| B-1 | Contrato                 | Abierta                    | R8.3                                |
| B-2 | Librería                 | Abierta (tarjeta en curso) | R5.2, R6.2 (se compone con `Modal`) |
| B-3 | Librería                 | Abierta (tarjeta en curso) | Nada: D-4 la evita                  |
| B-4 | Versión del contrato     | Requiere decisión          | Todo el spec                        |
| B-5 | Contexto contra contrato | Abierta                    | R7.2                                |

## B-1. Los `409` del enlace no traen `codigo` enumerado

- **Qué pide la tarea.** El brief (E2-T12) dice: «Los `409` traen un `codigo` para distinguirlos» y pide «un mensaje claro por cada uno» (vehículo dado de baja, `vehicle_id` ya enlazado a otro vehículo, el vehículo ya tiene enlace al crear). La HU y DEC-163 #17 no listan los valores.
- **Qué existe hoy.** `bff.yaml` (tracer.55) declara el `409` de `crearEnlaceMotive` y `cambiarEnlaceMotive` con la respuesta genérica `_comunes.yaml#/components/responses/Conflicto`. El schema `Error` tiene `codigo` («Código de máquina, estable y en snake_case. Los consumidores ramifican sobre este valor»), pero ningún valor del enlace aparece en `bff.yaml`, en `catalogos.yaml` ni en el CHANGELOG. La descripción solo da la precedencia de las causas. `pf-svc-catalogos` no está clonado en el workspace, así que no se pudo leer el código real. `pf-svc-bff` (`pf-bff-d`) tampoco los trae.
- **Qué falta.** La lista de valores de `codigo` (o su publicación en `bff.yaml`) para: vehículo `inactiva`, vehículo con enlace vigente al crear, y `vehicle_id` ya enlazado a otro vehículo.
- **Impacto.** R8.3 queda condicionado. R8.4 cubre el caso sin `codigo` reconocido con un mensaje genérico, y D-6 evita provocar dos de las tres causas desde la interfaz. El mensaje por causa se agrega sin cambiar el diseño cuando los valores existan.
- **Propuesta de resolución.** Pedir a Fabricio (dueño de `catalogos`/contrato) que enumere los códigos en el `bff.yaml`, como ya hace con `recurso_no_disponible` y `transicion_no_permitida`. No se inventan valores en el panel.

## B-2. La librería no tiene `ConfirmDialog`

- **Qué pide la tarea.** Pedir confirmación antes de cambiar y de quitar el enlace, explicando qué pasa con las posiciones (brief, regla 2).
- **Qué existe hoy.** `@ai27-tech/ui@0.3.0-beta.2` exporta `Modal`, `Button`, `Alert`. No exporta `ConfirmDialog`. La tarjeta «[Librería] ConfirmDialog: confirmación de acciones» está en el sprint 7 a nombre de Gonzalo, fila de «lo siguiente» n.º 4.
- **Qué falta.** El componente.
- **Impacto.** Ninguno bloqueante: D-7 compone `ConfirmarEnlaceDialog` con `Modal` y `Button`.
- **Propuesta de resolución.** Cuando la librería lo publique, sustituir el cuerpo de `ConfirmarEnlaceDialog`. No se crea un `ConfirmDialog` genérico local.

## B-3. La librería no tiene paginación por cursor

- **Qué pide la tarea.** Brief: «paginación por cursor» en la lista «sin enlazar».
- **Qué existe hoy.** `Pagination` recibe `page`, `pageSize` y `total` (por páginas numéricas). La tarjeta «[Librería] Pagination por cursor: Anterior y Siguiente» está en el sprint 7 a nombre de Gonzalo, fila de «lo siguiente» n.º 5.
- **Qué falta.** Una paginación por cursor.
- **Impacto.** Ninguno por ahora: D-4 recorre el cursor completo, como `listarVehiculos`.
- **Propuesta de resolución.** Si la lista crece a cientos de filas, adoptar la paginación por cursor cuando exista.

## B-4. El pin del contrato del panel es anterior al último publicado

- **Qué pide la tarea.** Brief y tarjeta: subir el pin de `tracer.48` a `tracer.53`.
- **Qué existe hoy.** `package.json` fija `tracer.48`. El último tag es `tracer.55`. Las seis operaciones son idénticas en `tracer.53` y `tracer.55`. Entre `tracer.48` y `tracer.55` el `bff.yaml` agrega 1058 líneas y retira 32; ningún `operationId` desaparece. La tarjeta «Sin señal» (DEC-166) pide `tracer.55`, y la del mapa (DEC-159 corte C), `tracer.54`.
- **Qué falta.** Una decisión: `tracer.53` (lo que dicen el brief y la tarjeta) o `tracer.55` (un solo salto para las tres tarjetas).
- **Impacto.** La primera tarea del plan sube el pin y corre `typecheck`, `lint`, `test` y `build`. No se sube sin aprobación del usuario (regla de contratos).
- **Propuesta de resolución.** Subir directo a `tracer.55`, que cubre las tres tarjetas. Si el `typecheck` falla por un cambio de `tracer.49` a `tracer.52`, corregirlo en la misma rama.

## B-5. Orden de la lista «sin enlazar»

- **Qué pide la tarea.** El brief y la tarjeta dicen: «Orden por número de Motive (la da el backend)».
- **Qué existe hoy.** `bff.yaml` (tracer.55), `listarVehiculosMotiveSinEnlazar`: «el orden es por `vehicle_id` ascendente y el cursor es por `vehicle_id`».
- **Qué falta.** Confirmar cuál orden entrega el backend. Si el servidor ordena por `vehicle_id`, la lista no quedará por número económico.
- **Impacto.** R7.2 conserva el orden del servidor y no reordena en el cliente. Reordenar en el cliente solo es válido porque D-4 recorre todas las páginas, pero se evita para no esconder la discrepancia.
- **Propuesta de resolución.** Preguntar a Fabricio. Si el orden debe ser por `number`, es un cambio de contrato y de `procesamiento`, no del panel.

## Preguntas abiertas para el usuario

1. **Pin:** ¿`tracer.53` o `tracer.55`? (B-4; recomendado `tracer.55`.)
2. **Ubicación [PROPUESTA]:** ¿diálogo desde una columna «Motive» (D-2) o pestaña de Catálogos? La propuesta no necesita ruta nueva.
3. **Contador «N sin enlazar» en la cabecera de Catálogos** (pregunta del brief): ¿se agrega? Hoy no está en el spec.
4. **Recorrer todas las páginas (D-4):** ¿se acepta el atajo, con el supuesto de decenas de vehículos?
5. **Códigos del `409` (B-1) y orden de la lista (B-5):** ¿se los pides a Fabricio antes de empezar o se avanza con el mensaje genérico?
6. **Lectura para otros roles internos:** queda fuera por pendiente de DEC-163 (el `bff` responde `403`). ¿Se confirma?
