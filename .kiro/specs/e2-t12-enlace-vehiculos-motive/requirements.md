# Requirements Document

## Introduction

El **enlace de vehículos de Motive** (E2-T12, parte del panel) es la pantalla de **Catálogos → Vehículos** donde `administrador`, `coordinador` y `jefe_operativo` unen cada vehículo que reporta Motive con su vehículo del catálogo. Con el enlace, la posición GPS llega a la unidad y al viaje correctos y se ve en el seguimiento (DEC-159, DEC-163). Satisface `E5-HU-039` (V2) en el alcance de DEC-163 #3 a #10 y #13 a #16.

Son dos piezas, ambas dentro de `/catalogos` (pestaña «Vehículos»):

1. **Sección «Vehículo en Motive»** de cada vehículo: muestra el enlace vigente (número de Motive y desde cuándo), permite **enlazar**, **cambiar** y **quitar**, y muestra la historia de enlaces anteriores, de solo lectura.
2. **Lista «Vehículos de Motive sin enlazar»**: cada fila trae las sugerencias del backend por número económico. Confirmar una sugerencia enlaza. Sin sugerencia, la persona elige a mano el vehículo del catálogo.

**Estado de la superficie contractual (verificado contra `v0.1.0-tracer.55`).** El `bff` publica las seis operaciones: `obtenerEnlaceMotiveVehiculo`, `crearEnlaceMotive`, `cambiarEnlaceMotive`, `quitarEnlaceMotive`, `listarEnlacesMotive` y `listarVehiculosMotiveSinEnlazar`. Son idénticas en `tracer.53` y `tracer.55`. El panel hoy fija `tracer.48`, que **no** las trae: el pin se sube a `tracer.55` como parte de este spec, con aprobación del Lead (ver `BRECHAS.md`, B-4). Lo que el contrato o la librería **no** ofrecen (códigos de máquina para cada causa de `409`, un componente de confirmación, paginación por cursor y la marca de las reservas B2710 y B2711) está en `BRECHAS.md`. El comportamiento que sigue dependiendo de algo ausente queda marcado **[CONDICIONADO a B-n]** y no se rellena con una alternativa.

**Decisiones del Lead del 2026-12-08.** El Lead aprobó el pin `tracer.55`, el orden por `number` con vacíos al final, un contador neutro de «sin enlazar» para los tres roles, el mensaje genérico en el `409` con prevención en la interfaz y el enlace solo para `administrador`, `coordinador` y `jefe_operativo`. Las citó como **DEC-169**, que **aún no existe** en el repo de contexto (último publicado: DEC-168). Hasta que se registre, se tratan como «decidida, pendiente de registro como DEC».

**Marca de origen.** Lo que sale del contexto, del contrato o de un DEC se cita. Todo lo que describe **disposición visual, textos nuevos y dónde vive cada pieza** es una **propuesta de diseño pendiente de validar con Producto y Diseño** y lleva la etiqueta **[PROPUESTA]**. No viene del contexto ni del contrato.

El frontend no resuelve dominio. Autorización, vigencia, versionado del enlace, unicidad, baja del vehículo y atribución de posiciones los resuelven `bff`, `catalogos` y `procesamiento`; la interfaz consume resultados y clasifica respuestas. La **unidad** no forma parte del enlace: sale del roster (DEC-163 #2) y esta pantalla no la muestra ni la calcula.

## Glossary

- **EnlaceMotive_UI**: el sistema de interfaz de este spec (sección «Vehículo en Motive» y lista «sin enlazar»). Es el «sistema» al que refieren los criterios.
- **Vehículo de Motive**: vehículo que Motive reporta, identificado por su `vehicle_id` (identificador en Motive), con `number` (número económico en Motive, puede ser `null`) y `vin` (puede ser `null`).
- **Vehículo del catálogo**: vehículo de `catalogos.vehiculo`, con `economico`, `placas` y `estado` (`activa` | `inactiva`).
- **Enlace**: vigencia que une un `vehicle_id` de Motive con un vehículo del catálogo (`EnlaceMotive`). Se versiona por vigencia: cada cambio conserva su historia con `vigente_desde` y `vigente_hasta` (DEC-163 #14).
- **Enlace vigente**: vigencia abierta (`vigente_hasta` es `null`). Un vehículo del catálogo tiene como máximo uno; un `vehicle_id` de Motive se enlaza a un solo vehículo del catálogo.
- **Historia**: vigencias cerradas de un vehículo, de la más reciente a la más antigua (`EnlaceMotiveVehiculo.historia`). Cada una trae `causa_cierre`: `cambio`, `quitado` o `baja_vehiculo`.
- **Pendiente de enlazar** (o «Sin enlazar»): estado normal de un vehículo sin enlace vigente. No es un error ni una falla (DEC-163 #7).
- **Sugerencia**: vehículo del catálogo, activo y sin enlace vigente, cuyo `economico` coincide con el `number` de Motive. La calcula el `bff`. **Es una propuesta: no enlaza nada** hasta que una persona la confirma (DEC-163 #5).
- **Rol habilitado**: uno de `administrador`, `coordinador`, `jefe_operativo` (DEC-163 #3).
- **BFF**: backend-for-frontend de AI27. Única puerta HTTP del frontend (DEC-137).
- **CONDICIONADO**: etiqueta `[CONDICIONADO a B-n]`. Indica que el comportamiento depende de algo que el contrato o la librería no ofrecen; `n` remite a `BRECHAS.md`.
- **PROPUESTA**: etiqueta `[PROPUESTA]`. Decisión de diseño visual o de ubicación pendiente de validar.

## Requirements

### Requirement 1: Acceso por rol

**User Story:** Como persona que administra el catálogo, quiero que solo los tres roles autorizados vean y operen el enlace con Motive, para que nadie más cambie a dónde llegan las posiciones.

#### Acceptance Criteria

1. WHILE el rol efectivo de la sesión es `administrador`, `coordinador` o `jefe_operativo`, THE EnlaceMotive_UI SHALL mostrar la acción para abrir «Vehículo en Motive» en cada vehículo y la lista «Vehículos de Motive sin enlazar» dentro de la pestaña «Vehículos» de `/catalogos`.
2. WHILE el rol efectivo de la sesión es cualquier otro, THE EnlaceMotive_UI SHALL NOT renderizar la sección, la acción ni la lista, y SHALL NOT solicitar al `bff` ninguna de las seis operaciones del enlace. (Esos roles ya no entran a `/catalogos`: hoy lo leen solo los tres roles habilitados.)
3. THE EnlaceMotive_UI SHALL ocultar por rol, mediante una capacidad propia de la política de permisos del panel, y SHALL NOT esperar el `403` para ocultar.
4. THE EnlaceMotive_UI SHALL tratar la edición del vehículo (`catalogos.escribir`: `coordinador`, `administrador`) y el enlace con Motive como permisos distintos: el `jefe_operativo` enlaza aunque no pueda editar el vehículo.
5. IF el `bff` responde `403` a cualquier operación del enlace, THEN THE EnlaceMotive_UI SHALL mostrar un aviso de permiso insuficiente, SHALL NOT cerrar la sesión, SHALL NOT presentar la acción como realizada y SHALL conservar lo que la persona tenía seleccionado.
6. THE EnlaceMotive_UI SHALL enviar cada operación al `bff` y SHALL NOT decidir localmente su resultado a partir del rol: la respuesta del `bff` prevalece.

### Requirement 2: Entrada a «Vehículo en Motive» desde cada vehículo

**User Story:** Como rol habilitado, quiero abrir el enlace de un vehículo desde la tabla de vehículos, para ver y administrar su vínculo con Motive sin salir de Catálogos.

#### Acceptance Criteria

1. THE EnlaceMotive_UI SHALL ofrecer, en cada fila de la tabla de vehículos, una acción «Motive» visible para los tres roles habilitados, **independiente** de que el rol pueda editar el vehículo. [PROPUESTA: hoy la columna «Acciones» solo existe con `catalogos.escribir`; el `jefe_operativo` no tiene ninguna acción por fila.]
2. WHEN la persona activa la acción «Motive» de un vehículo, THE EnlaceMotive_UI SHALL abrir un diálogo «Vehículo en Motive» con el nombre legible del vehículo (económico y placas, o su identificador si no los tiene) y solicitar `obtenerEnlaceMotiveVehiculo` para ese vehículo. [PROPUESTA: diálogo en lugar de página o pestaña propia.]
3. WHILE la solicitud de `obtenerEnlaceMotiveVehiculo` está en curso, THE EnlaceMotive_UI SHALL mostrar un estado de carga con la forma del contenido y SHALL NOT mostrar el estado «Sin enlazar» ni el de error.
4. IF `obtenerEnlaceMotiveVehiculo` responde `404`, THEN THE EnlaceMotive_UI SHALL indicar que el vehículo ya no existe, SHALL ofrecer recargar la lista de vehículos y SHALL NOT mostrar datos de enlace de otro vehículo.
5. IF la solicitud falla por red o por una respuesta distinta de `403` y `404`, THEN THE EnlaceMotive_UI SHALL mostrar un estado de error visualmente distinto del de «Sin enlazar», con acción de reintento, y SHALL NOT presentar un estado anterior como vigente.

### Requirement 3: Consultar el enlace vigente y su historia

**User Story:** Como rol habilitado, quiero ver con qué vehículo de Motive está enlazado un vehículo, desde cuándo, y qué enlaces tuvo antes, para saber a dónde llegan sus posiciones.

#### Acceptance Criteria

1. WHEN `EnlaceMotiveVehiculo.vigente` no es `null`, THE EnlaceMotive_UI SHALL mostrar el `vehicle_id` de Motive del enlace y la fecha `vigente_desde` formateada con `lib/fechas` (DEC-156, zona `America/Mexico_City`), y SHALL NOT usar `toLocaleString`.
2. WHEN `EnlaceMotiveVehiculo.vigente` es `null`, THE EnlaceMotive_UI SHALL mostrar «Sin enlazar» con un tono neutro, SHALL NOT usar un color ni un icono de alerta o de error, y SHALL ofrecer la acción de enlazar (Requirement 4).
3. THE EnlaceMotive_UI SHALL mostrar la historia de enlaces anteriores de solo lectura, de la más reciente a la más antigua tal como la devuelve el `bff`, con `vehicle_id`, `vigente_desde`, `vigente_hasta` y la causa de cierre, y SHALL NOT reordenarla.
4. THE EnlaceMotive_UI SHALL traducir `causa_cierre` a un texto legible para los valores `cambio`, `quitado` y `baja_vehiculo`, y SHALL mostrar un texto genérico (sin error) para cualquier otro valor.
5. WHEN la historia viene vacía, THE EnlaceMotive_UI SHALL mostrar un estado vacío que indique que el vehículo no tiene enlaces anteriores.
6. THE EnlaceMotive_UI SHALL NOT mostrar la unidad del enlace ni calcularla: no forma parte de `EnlaceMotive` (DEC-163 #2).

### Requirement 4: Enlazar un vehículo de Motive con el vehículo del catálogo

**User Story:** Como rol habilitado, quiero enlazar un vehículo del catálogo con uno de los que Motive reporta, para que sus posiciones lleguen a la unidad y al viaje correctos.

#### Acceptance Criteria

1. WHILE el vehículo no tiene enlace vigente y su `estado` es `activa`, THE EnlaceMotive_UI SHALL ofrecer «Enlazar con Motive» y un selector con los vehículos de Motive sin enlazar (`listarVehiculosMotiveSinEnlazar`), mostrando por opción el `number` (o «Sin número»), el `vehicle_id` y, si lo trae, el `vin`.
2. THE EnlaceMotive_UI SHALL NOT habilitar la confirmación mientras no haya un vehículo de Motive seleccionado, y SHALL enviar como `vehicle_id` únicamente el valor de una opción del selector, sin espacios y no vacío.
3. WHEN la persona confirma, THE EnlaceMotive_UI SHALL enviar `crearEnlaceMotive` con el cuerpo `{ vehicle_id }` y SHALL NOT incluir ninguna otra propiedad (el `bff` responde `400` si la hay).
4. WHEN el `bff` responde `201`, THE EnlaceMotive_UI SHALL mostrar un aviso de éxito, SHALL mostrar el enlace vigente que devuelve el `bff` y SHALL refrescar la lista «sin enlazar» (Requirement 9).
5. WHILE el vehículo del catálogo tiene `estado` `inactiva`, THE EnlaceMotive_UI SHALL NOT ofrecer enlazar ni cambiar, y SHALL indicar que un vehículo dado de baja no se enlaza y que reactivarlo no restituye un enlace cerrado por baja: hay que crearlo de nuevo (DEC-163 #10; `bff.yaml`).
6. IF el selector no tiene opciones, THEN THE EnlaceMotive_UI SHALL indicar que Motive no ha reportado vehículos sin enlazar, SHALL NOT habilitar la confirmación y SHALL NOT permitir capturar un `vehicle_id` a mano. [PROPUESTA: la HU define el campo como «selección de los vehículos que Motive reporta».]
7. WHILE la solicitud está en curso, THE EnlaceMotive_UI SHALL deshabilitar la confirmación, de modo que una misma confirmación envíe una sola solicitud.

### Requirement 5: Cambiar el vehículo de Motive enlazado

**User Story:** Como rol habilitado, quiero cambiar el enlace cuando el gateway de Motive se instaló en otro vehículo, para que las posiciones nuevas sigan al vehículo correcto.

#### Acceptance Criteria

1. WHILE el vehículo tiene enlace vigente y su `estado` es `activa`, THE EnlaceMotive_UI SHALL ofrecer «Cambiar» con el mismo selector del Requirement 4.1, que SHALL NOT incluir el `vehicle_id` ya enlazado a este vehículo.
2. WHEN la persona elige un vehículo de Motive, THE EnlaceMotive_UI SHALL pedir confirmación antes de enviar y SHALL explicar que las posiciones ya guardadas conservan el vehículo anterior y las nuevas siguen el enlace nuevo (DEC-163 #8).
3. WHEN la persona confirma, THE EnlaceMotive_UI SHALL enviar `cambiarEnlaceMotive` (`PUT`) con el cuerpo `{ vehicle_id }` y SHALL NOT usar `crearEnlaceMotive` cuando ya hay enlace vigente.
4. WHEN el `bff` responde `200`, THE EnlaceMotive_UI SHALL mostrar el enlace vigente nuevo y la historia con el enlace cerrado, sin hueco ni traslape entre ambos tal como los devuelve el `bff`, y SHALL refrescar la lista «sin enlazar».
5. IF el `bff` responde `404` porque el vehículo ya no tiene enlace vigente, THEN THE EnlaceMotive_UI SHALL refrescar el enlace del vehículo y mostrar su estado real, y SHALL NOT presentar el cambio como realizado.

### Requirement 6: Quitar el enlace

**User Story:** Como rol habilitado, quiero quitar un enlace, para que el vehículo vuelva a «pendiente de enlazar» cuando el gateway ya no corresponde.

#### Acceptance Criteria

1. WHILE el vehículo tiene enlace vigente, THE EnlaceMotive_UI SHALL ofrecer «Quitar enlace». (La baja del vehículo cierra su enlace, así que un vehículo `inactiva` no tiene enlace vigente.)
2. WHEN la persona activa «Quitar enlace», THE EnlaceMotive_UI SHALL pedir confirmación y SHALL explicar que el vehículo vuelve a «pendiente de enlazar», que sus posiciones nuevas quedan sin atribuir y que las ya guardadas conservan su vehículo (DEC-163 #8 y #9).
3. WHEN la persona confirma, THE EnlaceMotive_UI SHALL enviar `quitarEnlaceMotive` (`DELETE`) y SHALL tratar `204` como éxito.
4. WHEN el `bff` responde `204`, THE EnlaceMotive_UI SHALL mostrar el vehículo como «Sin enlazar» en tono neutro, con el enlace cerrado en la historia con causa `quitado`, SHALL mostrar un aviso de éxito y SHALL refrescar la lista «sin enlazar».
5. IF el `bff` responde `404` porque ya no hay enlace vigente, THEN THE EnlaceMotive_UI SHALL refrescar el enlace del vehículo y mostrar su estado real, sin presentarlo como un fallo de la persona.

### Requirement 7: Lista «Vehículos de Motive sin enlazar»

**User Story:** Como rol habilitado, quiero ver qué vehículos de Motive no tienen enlace y confirmar la sugerencia o elegir el vehículo a mano, para dejar a todas las unidades con su posición atribuida.

#### Acceptance Criteria

1. WHEN la persona abre la pestaña «Vehículos», THE EnlaceMotive_UI SHALL solicitar `listarVehiculosMotiveSinEnlazar` y mostrar, por cada elemento, el `number` (o «Sin número» si es `null`), el `vehicle_id`, el `vin` (o «—» si es `null`), `primera_muestra_en`, `ultima_muestra_en` (con `lib/fechas`) y las sugerencias. [PROPUESTA: la lista va como tarjeta encima de la tabla de vehículos.]
2. THE EnlaceMotive_UI SHALL recorrer el cursor (`cursor_siguiente`) hasta que sea `null` y SHALL NOT filtrar en el cliente el conjunto que devuelve el `bff`. THE EnlaceMotive_UI SHALL ordenar la lista en pantalla de forma ascendente por `number` y SHALL colocar al final los elementos sin `number` (`null` o vacío), conservando entre ellos el orden en que llegaron del `bff` (`vehicle_id` ascendente según `bff.yaml`). El orden por `number` lo decidió el Lead el 2026-12-08 (citado como DEC-169, pendiente de registro); el contrato no lo garantiza, por eso se ordena en el panel. [PROPUESTA: la comparación de `number` es alfanumérica natural, de modo que `B2` va antes que `B10`; el Lead no precisó el criterio.]
3. WHERE un elemento trae **una** sugerencia, THE EnlaceMotive_UI SHALL mostrar el par `number` ↔ `economico` y una acción «Confirmar enlace» que, al activarse, envía `crearEnlaceMotive` sobre el `vehiculo_id` sugerido con el `vehicle_id` de la fila.
4. WHERE un elemento trae **varias** sugerencias (económicos repetidos), THE EnlaceMotive_UI SHALL mostrarlas todas con su `economico` y los datos del vehículo del catálogo que permitan distinguirlas (placas), SHALL exigir que la persona elija una y SHALL NOT preseleccionar ninguna.
5. WHERE un elemento trae `sugerencias` vacío, THE EnlaceMotive_UI SHALL ofrecer «Elegir vehículo» con un selector de vehículos del catálogo `activa` y sin enlace vigente, y SHALL NOT mostrarlo como error ni con alerta roja (DEC-163 #9).
6. THE EnlaceMotive_UI SHALL NOT enlazar nada sin una acción explícita de la persona: ninguna sugerencia se aplica sola (DEC-163 #5).
7. WHEN el `bff` responde `201` a un enlace desde la lista, THE EnlaceMotive_UI SHALL quitar la fila de la lista tras refrescarla, SHALL mostrar un aviso de éxito y SHALL actualizar la sección «Vehículo en Motive» del vehículo si está abierta.
8. WHEN la lista viene vacía, THE EnlaceMotive_UI SHALL mostrar un estado vacío que indique que no hay vehículos de Motive pendientes de enlazar, visualmente distinto del estado de carga y del de error.
9. WHILE la solicitud está en curso, THE EnlaceMotive_UI SHALL mostrar un estado de carga con la forma de la tabla y SHALL NOT mostrar el estado vacío ni el de error. IF la solicitud falla distinto de `403`, THEN THE EnlaceMotive_UI SHALL mostrar un estado de error con reintento y SHALL NOT mostrar como vigente una lista cargada antes.
10. WHERE un vehículo de Motive no existe en el catálogo de Argos, THE EnlaceMotive_UI SHALL mostrarlo en la lista sin sugerencias y sin alerta, y SHALL NOT ofrecer crearlo (el catálogo no se da de alta desde esta pantalla).
11. THE EnlaceMotive_UI SHALL NOT separar ni marcar de forma distinta los vehículos B2710 y B2711 en la lista: según el Lead son reservas de AI27 y deben verse «en reserva», pero cómo se marcan no está definido. Hasta que se defina, aparecen como cualquier otro elemento sin sugerencias. [CONDICIONADO a B-6]

### Requirement 8: Errores de las operaciones de enlace

**User Story:** Como rol habilitado, quiero entender por qué falló un enlace, para saber si debo elegir otro vehículo, recargar o pedir ayuda.

#### Acceptance Criteria

1. IF `crearEnlaceMotive` o `cambiarEnlaceMotive` responde `400`, THEN THE EnlaceMotive_UI SHALL mostrar un aviso general del diálogo («El identificador de Motive no es válido»), SHALL conservar la selección y SHALL NOT reintentar con el mismo valor.
2. IF responde `404` porque el vehículo no existe, THEN THE EnlaceMotive_UI SHALL indicar que el vehículo ya no existe y ofrecer recargar la lista de vehículos.
3. IF responde `409`, THEN THE EnlaceMotive_UI SHALL mostrar un mensaje genérico, sin distinguir la causa: «El enlace cambió en otra operación o el vehículo de Motive ya está enlazado. Recarga e intenta de nuevo.», SHALL conservar lo seleccionado y SHALL ofrecer recargar el estado. La decisión del Lead (2026-12-08, citada como DEC-169, pendiente de registro) es mensaje genérico con prevención en la interfaz.
4. THE EnlaceMotive_UI SHALL prevenir los `409` conocidos antes de enviar: SHALL NOT ofrecer enlazar ni cambiar un vehículo `inactiva`, SHALL usar `PUT` y no `POST` cuando ya hay enlace vigente, y SHALL ofrecer en la elección manual solo vehículos `activa` sin enlace vigente. THE EnlaceMotive_UI SHALL ramificar solo por `status`, nunca por el `mensaje` ni por un `codigo` del `bff`.
5. IF la solicitud falla por red o por un `5xx`, THEN THE EnlaceMotive_UI SHALL mostrar un aviso de fallo, SHALL NOT presentar la acción como realizada, SHALL conservar lo seleccionado y SHALL permitir reintentar.
6. THE EnlaceMotive_UI SHALL NOT mostrar datos de posición, direcciones ni coordenadas en ningún aviso ni en los registros del navegador: la pantalla maneja solo configuración del enlace.

### Requirement 9: Refresco y coherencia tras cambiar un enlace

**User Story:** Como rol habilitado, quiero que la ficha y la lista reflejen mi cambio de inmediato, sin prometer que el mapa del viaje lo refleje al instante.

#### Acceptance Criteria

1. WHEN un enlace se crea, cambia o quita con éxito, THE EnlaceMotive_UI SHALL invalidar y volver a pedir el enlace del vehículo, la lista «sin enlazar» y, si se usa para el selector manual, la lista de enlaces vigentes.
2. THE EnlaceMotive_UI SHALL mostrar junto al aviso de éxito una nota de que el mapa del viaje puede tardar hasta unos 30 segundos en reflejar el enlace, y SHALL NOT afirmar que el cambio es instantáneo. (El dato viene del brief E2-T12, no del contrato.)
3. WHEN la persona cierra el diálogo, THE EnlaceMotive_UI SHALL descartar la selección en curso y SHALL NOT enviar nada.

### Requirement 10: Accesibilidad y consistencia con el panel

**User Story:** Como persona que opera con teclado o lector de pantalla, quiero usar la sección y los diálogos sin depender del mouse.

#### Acceptance Criteria

1. THE EnlaceMotive_UI SHALL construir diálogos, selectores, tablas, avisos, estados de carga y estados vacíos con componentes de `@ai27-tech/ui`, y SHALL NOT agregar una librería de UI externa.
2. THE EnlaceMotive_UI SHALL cumplir en cada diálogo: foco al abrir, Escape para cerrar y retorno del foco al control que lo abrió; los campos tendrán etiqueta asociada y los errores se anunciarán.
3. THE EnlaceMotive_UI SHALL dar a cada acción por fila un `aria-label` que incluya el nombre del vehículo (por ejemplo «Vehículo en Motive de P-101 · ABC-1234»).
4. THE EnlaceMotive_UI SHALL NOT comunicar el estado «Sin enlazar» solo con color.
5. THE EnlaceMotive_UI SHALL usar `lib/fechas` para toda fecha y hora y SHALL NOT definir colores, tamaños ni iconos propios fuera de los tokens `--ui-*` y de `lucide-react`.

### Requirement 11: Contador neutro de «sin enlazar»

**User Story:** Como rol habilitado, quiero ver cuántos vehículos de Motive están pendientes de enlazar, para saber de un vistazo si hay trabajo en Catálogos.

#### Acceptance Criteria

1. WHILE el rol efectivo es `administrador`, `coordinador` o `jefe_operativo`, THE EnlaceMotive_UI SHALL mostrar en la cabecera de Catálogos un contador «N sin enlazar», donde N es el número de elementos de `listarVehiculosMotiveSinEnlazar`.
2. THE EnlaceMotive_UI SHALL mostrar el contador en tono neutro, SHALL NOT usar color ni icono de alerta, error o advertencia, y SHALL NOT comunicar el contador solo con color. Un vehículo sin enlace no es una falla (DEC-163 #7).
3. WHILE la lista de «sin enlazar» está cargando o falló, THE EnlaceMotive_UI SHALL NOT mostrar un número y SHALL NOT mostrar un error en la cabecera: el error solo se muestra en la propia lista (R7.9).
4. WHEN la lista viene vacía, THE EnlaceMotive_UI SHALL mostrar «0 sin enlazar» en tono neutro. [PROPUESTA: el Lead no precisó el caso de cero.]
5. WHEN un enlace se crea con éxito, THE EnlaceMotive_UI SHALL actualizar el contador tras refrescar la lista (R9.1).
6. THE EnlaceMotive_UI SHALL NOT renderizar el contador para ningún otro rol ni solicitar la lista para ellos (R1.2).
7. THE EnlaceMotive_UI SHALL usar la misma consulta de la lista para el contador y SHALL NOT hacer una segunda petición.

## Escenarios

**Positivos**

1. **Enlazar con la sugerencia (HU esc. 1).** Motive reporta B2474 y el catálogo tiene un vehículo activo con económico B2474 y sin enlace. En la lista aparece B2474 ↔ B2474; al confirmar, el enlace queda vigente y la fila sale de la lista.
2. **Enlazar sin sugerencia (HU esc. 2).** Un vehículo de Motive no coincide con ningún económico. La persona elige a mano un vehículo `activa` sin enlace y confirma.
3. **Cambiar el gateway (HU esc. 4).** El gateway pasó a otro vehículo. La persona abre «Vehículo en Motive» del vehículo enlazado, elige el vehículo de Motive nuevo, confirma el aviso y el enlace anterior queda en la historia con causa `cambio`.
4. **Quitar (HU esc. 5).** La persona quita el enlace; el vehículo queda «Sin enlazar» en tono neutro.
5. **Varias sugerencias.** Dos vehículos del catálogo comparten económico: ambas se muestran con sus placas y la persona elige una.
6. **Jefe operativo.** El `jefe_operativo` no puede editar vehículos pero abre «Motive», enlaza, cambia y quita.

**Negativos**

7. **Rol sin permiso (HU esc. 7).** `monitorista`, `ejecutivo`, `cotizacion` y `reaccion` no ven la sección ni la lista, y no hay ninguna petición de enlace.
8. **Vehículo dado de baja (HU esc. 6).** Un vehículo `inactiva` no ofrece enlazar ni cambiar; su enlace ya se cerró con causa `baja_vehiculo` y aparece en la historia.
9. **Conflicto.** El vehículo de Motive ya fue enlazado por otra persona entre la carga y la confirmación: `409`, mensaje, y la lista se refresca.
10. **Permisos revocados a media sesión.** `403` en cualquier operación: aviso sin cerrar sesión.

**Borde**

11. **Vehículo de Motive que no existe en Argos (HU esc. 3).** Aparece sin sugerencias y sin alerta. Los vehículos B2710 y B2711 son reservas de AI27 (Lead, 2026-12-08): hoy se muestran como cualquier otro, sin marca «en reserva», hasta que se defina cómo se marcan (B-6).
12. **Motive sin `number`.** El elemento trae `number` en `null`: se muestra «Sin número», `sugerencias` es `[]` y la fila va al final de la lista.
13. **Carrera.** Dos personas enlazan el mismo vehículo de Motive; la segunda recibe `409` y se le pide recargar.
14. **Enlace cerrado por baja.** Un vehículo reactivado no recupera su enlace; aparece «Sin enlazar» y la historia muestra `baja_vehiculo`.
15. **Lista larga.** El cursor se recorre completo; un cursor repetido se trata como fin.
16. **Orden por `number`.** El `bff` entrega `B2710`, `B2023`, un elemento sin `number` y `B2474` por `vehicle_id`; el panel muestra `B2023`, `B2474`, `B2710` y al final el elemento sin `number`.
17. **Contador.** Con tres vehículos sin enlazar, un `jefe_operativo` ve «3 sin enlazar» en tono neutro; al enlazar uno, ve «2 sin enlazar». Un `monitorista` no ve contador.

## Dependencias

- Contrato `@ai27-tech/contracts@0.1.0-tracer.55` (seis operaciones del enlace). El panel fija hoy `tracer.48`; el Lead aprobó subir el pin a `tracer.55` el 2026-12-08. Ver `BRECHAS.md`, B-4.
- Catálogo de vehículos (E5-HU-021) y su pestaña en `/catalogos` (E8-T16, adelanto de DEC-142 #6).
- Backend en `-m`: `pf-svc-bff` v0.1.31, `pf-svc-catalogos` v0.1.10, `pf-svc-operacion` v0.1.25 (brief y tarjeta). Hasta que `core` suba los pines, la demo local siembra el enlace por SQL y el flujo completo se prueba con mocks.
- Roster (E1-HU-031) y seguimiento (E2-HU-012): consumen el enlace; no se tocan aquí.

## Fuera de alcance

- Sección de CRUD de **todos** los catálogos (idea del Lead; DEC-163 #4).
- Lectura del enlace por los demás roles internos que leen Catálogos: pendiente de DEC-163; el `bff` hoy responde `403` a esos roles.
- Alertas por vehículos de Motive sin enlazar (DEC-163 #9).
- Vehículo que Motive no lista (B2709): mejora de DEC-159 #16.7 (DEC-163 #11).
- Comparación por VIN (DEC-163 #6): el panel muestra el `vin` pero no lo usa para sugerir.
- Alta de un vehículo del catálogo desde la lista «sin enlazar».
- Mostrar la unidad del enlace o las posiciones del vehículo.

## Notas de brechas

Prerrequisitos de verificación, no reglas de producto. Detalle y propuesta de resolución en `BRECHAS.md`.

- **B-1 (contrato):** los `409` de crear y cambiar no tienen `codigo` enumerado en `bff.yaml`. **Cerrada por decisión del Lead (2026-12-08):** mensaje genérico con prevención en la interfaz (R8.3, R8.4).
- **B-2 (librería):** no hay `ConfirmDialog` (tarjeta de la librería en curso). Se compone con `Modal` y `Button`.
- **B-3 (librería):** no hay `Pagination` por cursor. No bloquea: la lista recorre el cursor completo (R7.2).
- **B-4 (versión):** el pin del panel (`tracer.48`) no trae las operaciones del enlace. **Cerrada por decisión del Lead (2026-12-08):** subir a `tracer.55`.
- **B-5 (contexto vs contrato):** orden de la lista «sin enlazar». **Cerrada por decisión del Lead (2026-12-08):** el panel ordena por `number`, vacíos al final (R7.2). El contrato sigue diciendo `vehicle_id`.
- **B-6 (contexto):** B2710 y B2711 son reservas de AI27 y deben verse «en reserva», pero no está definido cómo se marcan. **Abierta.** Condiciona R7.11.

**Decisiones del Lead del 2026-12-08.** El Lead las cita como **DEC-169**. A la fecha de este spec **no existe** en el repo de contexto (`ai27-platform-context` en `90ba4f4`; el último publicado es DEC-168) ni en ninguna rama remota ni PR. Se tratan como «decidida, pendiente de registro como DEC» y se cita el número solo como lo dio el Lead.

## Trazabilidad

| Requirement | Fuente                                                                                                           |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| R1          | E5-HU-039 (criterio 1 y esc. 7); DEC-163 #3; DEC-152 (roles de Catálogos); `bff.yaml` (`403` previo a consultar) |
| R2          | Brief E2-T12 (ficha del vehículo); **[PROPUESTA]** de ubicación                                                  |
| R3          | `EnlaceMotiveVehiculo`, `EnlaceMotive` (`bff.yaml`, tracer.55); DEC-163 #7, #14; DEC-156 (fechas)                |
| R4          | E5-HU-039 (esc. 1 y 2); `crearEnlaceMotive`; DEC-163 #5, #10                                                     |
| R5          | E5-HU-039 (esc. 4); `cambiarEnlaceMotive`; DEC-163 #8                                                            |
| R6          | E5-HU-039 (esc. 5); `quitarEnlaceMotive`; DEC-163 #7, #8, #9                                                     |
| R7          | E5-HU-039 (esc. 1 a 3); `listarVehiculosMotiveSinEnlazar`, `listarEnlacesMotive`; DEC-163 #5, #9, #15            |
| R8          | `bff.yaml` (precedencia de errores de crear, cambiar y quitar); `ApiError` del panel                             |
| R9          | Brief E2-T12 (regla 8: refrescar y no prometer «al instante»)                                                    |
| R10         | `ai27-tech-library-first.md`; tarjeta «Accesibilidad: diálogos con foco y teclado»                               |
| R11         | Lead (2026-12-08, citado como DEC-169, pendiente de registro); DEC-163 #7; brief E2-T12 (contador)               |

R7.2 (orden por `number`), R7.11 (reservas) y R8.3 y R8.4 (`409` genérico) también salen de esa decisión del Lead.
