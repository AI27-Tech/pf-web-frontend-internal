# Requirements Document

## Introduction

El **enlace de vehículos de Motive** (E2-T12, parte del panel) es la pantalla de **Catálogos → Vehículos** donde `administrador`, `coordinador` y `jefe_operativo` unen cada vehículo que reporta Motive con su vehículo del catálogo. Con el enlace, la posición GPS llega a la unidad y al viaje correctos y se ve en el seguimiento (DEC-159, DEC-163). Satisface `E5-HU-039` (V2) en el alcance de DEC-163 #3 a #10 y #13 a #16.

Todo ocurre dentro de `/catalogos` (pestaña «Vehículos») y consta de dos piezas:

1. **Tabla de vehículos con el estado de enlace.** La tabla muestra, por vehículo, la columna «Motive» (estado: «Enlazado», «Sin enlazar» o «No aplica») y la columna «ID en Motive» (el `vehicle_id` al que está enlazado). En la columna «Acciones», **antes** de «Editar», hay un icono de enlace que abre el modal. Las celdas de Motive son solo informativas.
2. **Modal «Vehículo en Motive»** de cada vehículo: muestra el enlace vigente (número de Motive y desde cuándo), permite **enlazar**, **cambiar** y **quitar**, marca como «Sugerido» el vehículo de Motive que coincide por número económico y muestra la historia de enlaces anteriores, de solo lectura, en una segunda pestaña.

**Rediseño aprobado por el Lead (DEC-173, 2026-12-10).** La primera versión de este spec seguía DEC-169 #7: una tarjeta «Vehículos de Motive sin enlazar» sobre la tabla. DEC-173 #1 aprueba el rediseño del equipo: la tabla muestra el estado y todo se opera en un modal por vehículo, sin tarjeta y con un filtro «Sin enlazar» en la tabla. El contador (DEC-169 #4) se conserva y, de forma temporal, cuenta todos los pendientes (DEC-173 #4). Un vehículo de Motive sin vehículo en el catálogo (B2710 y B2711) solo se ve en el selector del modal y en la cifra del contador, no en el filtro (DEC-173 #2). «En reserva» es un vehículo activo del catálogo sin viaje en curso (DEC-173 #3); dónde se calcula sigue pendiente, así que el panel no agrupa reservas.

**Estado de la superficie contractual (verificado contra `v0.1.0-tracer.55`).** El `bff` publica las seis operaciones: `obtenerEnlaceMotiveVehiculo`, `crearEnlaceMotive`, `cambiarEnlaceMotive`, `quitarEnlaceMotive`, `listarEnlacesMotive` y `listarVehiculosMotiveSinEnlazar`. Son idénticas en `tracer.53` y `tracer.55`. El panel hoy fija `tracer.48`, que **no** las trae: el pin se sube a `tracer.55` como parte de este spec, con aprobación del Lead (ver `BRECHAS.md`, B-4). Lo que el contrato o la librería **no** ofrecen (códigos de máquina para cada causa de `409`, un componente de confirmación, paginación por cursor y la marca de las reservas B2710 y B2711) está en `BRECHAS.md`. El comportamiento que sigue dependiendo de algo ausente queda marcado **[CONDICIONADO a B-n]** y no se rellena con una alternativa.

**Decisiones del Lead del 2026-12-08.** El Lead aprobó el pin `tracer.55`, el orden por `number` con vacíos al final, el mensaje genérico en el `409` con prevención en la interfaz y el enlace solo para `administrador`, `coordinador` y `jefe_operativo`. Quedaron registradas como **DEC-169** (2026-12-08, owner Fabricio Fuentes, estado DECIDIDA con pendientes).

**Marca de origen.** Lo que sale del contexto, del contrato o de un DEC se cita. Todo lo que describe **disposición visual, textos nuevos y dónde vive cada pieza** es una **propuesta de diseño pendiente de validar con Producto y Diseño** y lleva la etiqueta **[PROPUESTA]**. No viene del contexto ni del contrato.

El frontend no resuelve dominio. Autorización, vigencia, versionado del enlace, unicidad, baja del vehículo y atribución de posiciones los resuelven `bff`, `catalogos` y `procesamiento`; la interfaz consume resultados y clasifica respuestas. La **unidad** no forma parte del enlace: sale del roster (DEC-163 #2) y esta pantalla no la muestra ni la calcula.

## Glossary

- **EnlaceMotive_UI**: el sistema de interfaz de este spec (columnas de Motive de la tabla y modal «Vehículo en Motive»). Es el «sistema» al que refieren los criterios.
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

1. THE EnlaceMotive_UI SHALL ofrecer, en la columna «Acciones» de cada vehículo `activa`, un botón de solo icono (con nombre accesible que incluye el vehículo) visible para los tres roles habilitados e **independiente** de que el rol pueda editar, y SHALL colocarlo **antes** de «Editar». La columna «Acciones» SHALL existir con `catalogos.escribir` o con `catalogos.enlazarMotive`. [PROPUESTA: pedido del equipo el 2026-12-08.]
2. WHEN la persona activa el icono, THE EnlaceMotive_UI SHALL abrir el modal «Vehículo en Motive» con el nombre legible del vehículo (económico y placas, o su identificador si no los tiene) y solicitar `obtenerEnlaceMotiveVehiculo` para ese vehículo.
3. WHILE la solicitud de `obtenerEnlaceMotiveVehiculo` está en curso, THE EnlaceMotive_UI SHALL mostrar un esqueleto con la estructura del modal (resumen en dos columnas, pestañas, selector y botones) y SHALL NOT mostrar el estado «Sin enlazar» ni el de error.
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
4. WHEN el `bff` responde `201`, THE EnlaceMotive_UI SHALL mostrar un aviso de éxito, SHALL mostrar el enlace vigente que devuelve el `bff` y SHALL refrescar la tabla y la lista de vehículos de Motive (Requirement 9).
5. WHILE el vehículo del catálogo tiene `estado` `inactiva`, THE EnlaceMotive_UI SHALL NOT ofrecer enlazar ni cambiar, y SHALL indicar que un vehículo dado de baja no se enlaza y que reactivarlo no restituye un enlace cerrado por baja: hay que crearlo de nuevo (DEC-163 #10; `bff.yaml`).
6. IF el selector no tiene opciones, THEN THE EnlaceMotive_UI SHALL indicar que Motive no ha reportado vehículos sin enlazar, SHALL NOT habilitar la confirmación y SHALL NOT permitir capturar un `vehicle_id` a mano. [PROPUESTA: la HU define el campo como «selección de los vehículos que Motive reporta».]
7. WHILE la solicitud está en curso, THE EnlaceMotive_UI SHALL deshabilitar la confirmación, de modo que una misma confirmación envíe una sola solicitud.

### Requirement 5: Cambiar el vehículo de Motive enlazado

**User Story:** Como rol habilitado, quiero cambiar el enlace cuando el gateway de Motive se instaló en otro vehículo, para que las posiciones nuevas sigan al vehículo correcto.

#### Acceptance Criteria

1. WHILE el vehículo tiene enlace vigente y su `estado` es `activa`, THE EnlaceMotive_UI SHALL ofrecer «Cambiar» con el mismo selector del Requirement 4.1, que SHALL NOT incluir el `vehicle_id` ya enlazado a este vehículo.
2. WHEN la persona elige un vehículo de Motive, THE EnlaceMotive_UI SHALL pedir confirmación antes de enviar y SHALL explicar que las posiciones ya guardadas conservan el vehículo anterior y las nuevas siguen el enlace nuevo (DEC-163 #8).
3. WHEN la persona confirma, THE EnlaceMotive_UI SHALL enviar `cambiarEnlaceMotive` (`PUT`) con el cuerpo `{ vehicle_id }` y SHALL NOT usar `crearEnlaceMotive` cuando ya hay enlace vigente.
4. WHEN el `bff` responde `200`, THE EnlaceMotive_UI SHALL mostrar el enlace vigente nuevo y la historia con el enlace cerrado, sin hueco ni traslape entre ambos tal como los devuelve el `bff`, y SHALL refrescar la tabla y la lista de vehículos de Motive.
5. IF el `bff` responde `404` porque el vehículo ya no tiene enlace vigente, THEN THE EnlaceMotive_UI SHALL refrescar el enlace del vehículo y mostrar su estado real, y SHALL NOT presentar el cambio como realizado.

### Requirement 6: Quitar el enlace

**User Story:** Como rol habilitado, quiero quitar un enlace, para que el vehículo vuelva a «pendiente de enlazar» cuando el gateway ya no corresponde.

#### Acceptance Criteria

1. WHILE el vehículo tiene enlace vigente, THE EnlaceMotive_UI SHALL ofrecer «Quitar enlace». (La baja del vehículo cierra su enlace, así que un vehículo `inactiva` no tiene enlace vigente.)
2. WHEN la persona activa «Quitar enlace», THE EnlaceMotive_UI SHALL pedir confirmación y SHALL explicar que el vehículo vuelve a «pendiente de enlazar», que sus posiciones nuevas quedan sin atribuir y que las ya guardadas conservan su vehículo (DEC-163 #8 y #9).
3. WHEN la persona confirma, THE EnlaceMotive_UI SHALL enviar `quitarEnlaceMotive` (`DELETE`) y SHALL tratar `204` como éxito.
4. WHEN el `bff` responde `204`, THE EnlaceMotive_UI SHALL mostrar el vehículo como «Sin enlazar» en tono neutro, con el enlace cerrado en la historia con causa `quitado`, SHALL mostrar un aviso de éxito y SHALL refrescar la tabla y la lista de vehículos de Motive.
5. IF el `bff` responde `404` porque ya no hay enlace vigente, THEN THE EnlaceMotive_UI SHALL refrescar el enlace del vehículo y mostrar su estado real, sin presentarlo como un fallo de la persona.

### Requirement 7: Vehículos de Motive disponibles y sugerencias en el modal

**User Story:** Como rol habilitado, quiero que el modal me ofrezca los vehículos de Motive pendientes de enlazar y me señale el que coincide por número económico, para enlazar sin buscar a mano.

#### Acceptance Criteria

1. THE EnlaceMotive_UI SHALL solicitar `listarVehiculosMotiveSinEnlazar` y recorrer el cursor (`cursor_siguiente`) hasta que sea `null`, se repita o se llegue a **50 páginas** (DEC-169 #8, DEC-173 #5), y SHALL NOT filtrar en el cliente el conjunto que devuelve el `bff`. La consulta es una sola y se comparte entre el selector, el contador y el aviso. WHEN el recorrido se corta en el tope con páginas pendientes, THE EnlaceMotive_UI SHALL mostrar un aviso de que hay más pendientes de los cargados y que la cifra del contador es parcial.
2. THE EnlaceMotive_UI SHALL ordenar las opciones del selector de forma ascendente por `number` y SHALL colocar al final los elementos sin `number` (`null` o vacío), conservando entre ellos el orden en que llegaron del `bff`. El orden por `number` está decidido en DEC-169 #2; el contrato no lo garantiza, por eso se ordena en el panel. [PROPUESTA: la comparación de `number` es alfanumérica natural, de modo que `B2` va antes que `B10`.]
3. WHERE alguna sugerencia de la lista trae el `vehiculo_id` del vehículo abierto, THE EnlaceMotive_UI SHALL mostrar un aviso informativo con el número económico, SHALL listar esas opciones primero y SHALL marcarlas «Sugerido». Varias sugerencias (económicos repetidos) se muestran todas.
4. THE EnlaceMotive_UI SHALL NOT preseleccionar ninguna opción ni enlazar nada sin una acción explícita de la persona, aun con una sola sugerencia (DEC-163 #5).
5. WHERE ninguna sugerencia apunta al vehículo abierto, THE EnlaceMotive_UI SHALL ofrecer el mismo selector, sin aviso, sin marca «Sugerido» y sin tono de alerta (DEC-163 #9).
6. WHILE la lista está en curso, THE EnlaceMotive_UI SHALL mostrar el esqueleto del selector y SHALL NOT mostrar el estado vacío ni el de error. IF la solicitud falla distinto de `403`, THEN SHALL mostrar un aviso con reintento y SHALL NOT mostrar como vigente una lista cargada antes.
7. WHEN el `bff` responde `201` a un enlace, THE EnlaceMotive_UI SHALL mostrar un aviso de éxito, SHALL mostrar el estado «Enlazado» en el modal y SHALL refrescar la tabla y la lista de vehículos de Motive (Requirement 9).
8. WHERE un vehículo de Motive no existe en el catálogo de Argos, THE EnlaceMotive_UI SHALL mostrarlo solo como opción del selector, sin marca, y SHALL NOT ofrecer crearlo (el catálogo no se da de alta desde esta pantalla; DEC-169 #1 resuelve B2710 y B2711 dándolos de alta en el catálogo).
9. THE EnlaceMotive_UI SHALL NOT separar ni marcar de forma distinta los vehículos «en reserva». DEC-173 #3 define la reserva como un vehículo activo del catálogo sin viaje en curso, pero deja pendiente dónde se calcula (`operacion` o `bff`); hasta entonces aparecen como cualquier otra opción. [CONDICIONADO a B-6]

### Requirement 8: Errores de las operaciones de enlace

**User Story:** Como rol habilitado, quiero entender por qué falló un enlace, para saber si debo elegir otro vehículo, recargar o pedir ayuda.

#### Acceptance Criteria

1. IF `crearEnlaceMotive` o `cambiarEnlaceMotive` responde `400`, THEN THE EnlaceMotive_UI SHALL mostrar un aviso general del diálogo («El identificador de Motive no es válido»), SHALL conservar la selección y SHALL NOT reintentar con el mismo valor.
2. IF responde `404` porque el vehículo no existe, THEN THE EnlaceMotive_UI SHALL indicar que el vehículo ya no existe y ofrecer recargar la lista de vehículos.
3. IF responde `409`, THEN THE EnlaceMotive_UI SHALL mostrar un mensaje genérico, sin distinguir la causa: «El enlace cambió en otra operación o el vehículo de Motive ya está enlazado. Recarga e intenta de nuevo.», SHALL conservar lo seleccionado y SHALL ofrecer recargar el estado. DEC-169 #5 es mensaje genérico con prevención en la interfaz.
4. THE EnlaceMotive_UI SHALL prevenir los `409` conocidos antes de enviar: SHALL NOT ofrecer enlazar ni cambiar un vehículo `inactiva`, SHALL usar `PUT` y no `POST` cuando ya hay enlace vigente, y SHALL ofrecer en la elección manual solo vehículos `activa` sin enlace vigente. THE EnlaceMotive_UI SHALL ramificar solo por `status`, nunca por el `mensaje` ni por un `codigo` del `bff`.
5. IF la solicitud falla por red o por un `5xx`, THEN THE EnlaceMotive_UI SHALL mostrar un aviso de fallo, SHALL NOT presentar la acción como realizada, SHALL conservar lo seleccionado y SHALL permitir reintentar.
6. THE EnlaceMotive_UI SHALL NOT mostrar datos de posición, direcciones ni coordenadas en ningún aviso ni en los registros del navegador: la pantalla maneja solo configuración del enlace.

### Requirement 9: Refresco y coherencia tras cambiar un enlace

**User Story:** Como rol habilitado, quiero que la ficha y la lista reflejen mi cambio de inmediato, sin prometer que el mapa del viaje lo refleje al instante.

#### Acceptance Criteria

1. WHEN un enlace se crea, cambia o quita con éxito, THE EnlaceMotive_UI SHALL invalidar y volver a pedir el enlace del vehículo, la tabla y la lista de vehículos de Motive y los enlaces vigentes que alimentan las columnas de Motive.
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

### Requirement 11: Estado de enlace en la tabla de vehículos

**User Story:** Como rol habilitado, quiero ver en la tabla qué vehículos tienen enlace y con cuál vehículo de Motive, para saber de un vistazo cuáles faltan.

#### Acceptance Criteria

1. WHILE el rol efectivo es `administrador`, `coordinador` o `jefe_operativo`, THE EnlaceMotive_UI SHALL mostrar en la tabla de vehículos la columna «Motive» con el estado y la columna «ID en Motive» con el `vehicle_id`, calculados con **una** consulta a `listarEnlacesMotive` con `solo_vigentes=true` que recorre el cursor completo.
2. THE EnlaceMotive_UI SHALL mostrar «Enlazado» (con el `vehicle_id` en su columna) o «Sin enlazar» en tono neutro, SHALL NOT usar color ni icono de alerta, error o advertencia para «Sin enlazar» y SHALL NOT comunicar el estado solo con color. Un vehículo sin enlace no es una falla (DEC-163 #7).
3. WHILE el vehículo del catálogo es `inactiva`, THE EnlaceMotive_UI SHALL mostrar «No aplica» y «—», y SHALL NOT ofrecer el icono de enlace.
4. WHILE los enlaces vigentes están cargando, THE EnlaceMotive_UI SHALL mostrar un esqueleto en las dos celdas y SHALL NOT ofrecer el icono. IF la consulta falla, THEN SHALL mostrar «Sin dato» en lugar de «Sin enlazar», SHALL NOT ofrecer el icono y SHALL NOT presentar el estado como si se conociera.
5. WHEN un enlace se crea, cambia o quita con éxito, THE EnlaceMotive_UI SHALL actualizar las dos celdas tras refrescar la consulta (R9.1).
6. THE EnlaceMotive_UI SHALL NOT renderizar las columnas de Motive para ningún otro rol ni solicitar los enlaces para ellos (R1.2).
7. THE EnlaceMotive_UI SHALL NOT mostrar una lista aparte de «sin enlazar»: el estado de enlace vive en la tabla y las opciones pendientes en el selector del modal (DEC-173 #1, que enmienda DEC-169 #7).
8. WHILE el rol efectivo es `administrador`, `coordinador` o `jefe_operativo`, THE EnlaceMotive_UI SHALL mostrar en la cabecera de Catálogos un contador «N sin enlazar», donde N es el número de elementos de `listarVehiculosMotiveSinEnlazar`, en tono neutro y sin color ni icono de alerta (DEC-169 #4). WHILE la lista carga o falla, SHALL NOT mostrar número ni error en la cabecera; con la lista vacía SHALL mostrar «0 sin enlazar» [PROPUESTA]; si el recorrido llegó al tope de páginas SHALL mostrar «N+ sin enlazar». SHALL usar la misma consulta del selector del modal, SHALL actualizarse tras enlazar o quitar un enlace y SHALL NOT mostrarse a ningún otro rol. Cuenta **todos** los pendientes: es una desviación temporal de DEC-169 #4 (que pide no contar las reservas) hasta que se decida dónde se calcula la reserva (DEC-173 #4). SHALL mostrarse solo en la pestaña «Vehículos», igual que el aviso de cifra parcial (DEC-173 #4).
9. THE EnlaceMotive_UI SHALL ofrecer en la tabla de vehículos, para los tres roles habilitados, un filtro «Enlace» con las opciones «Enlazado» y «Sin enlazar» (DEC-173 #1). «Sin enlazar» SHALL mostrar solo vehículos `activa` sin enlace vigente; «Enlazado», solo los que tienen enlace vigente. Los vehículos `inactiva` (No aplica) y los de estado desconocido (enlaces cargando o con error) SHALL NOT aparecer en ninguna de las dos. Mientras el estado sea desconocido (carga, error o recorrido parcial), el filtro «Enlace» SHALL NOT ofrecerse; si estaba aplicado, su selección se limpia para no dejar una tabla vacía sin explicación. El filtro actúa sobre vehículos del catálogo: un vehículo de Motive sin par en el catálogo no aparece en él (DEC-173 #2).

## Escenarios

**Positivos**

1. **Enlazar con la sugerencia (HU esc. 1).** Motive reporta B2474 y el catálogo tiene un vehículo activo con económico B2474 y sin enlace. La persona abre el modal del vehículo B2474 con el icono de «Acciones»; el selector lista primero «Sugerido · B2474 · …» sin elegirlo. Al elegirlo y pulsar «Enlazar», el enlace queda vigente y la tabla muestra «Enlazado» con su `vehicle_id`.
2. **Enlazar sin sugerencia (HU esc. 2).** Ningún vehículo de Motive coincide con el económico. El modal ofrece el selector sin aviso ni marca; la persona elige a mano y pulsa «Enlazar».
3. **Cambiar el gateway (HU esc. 4).** El gateway pasó a otro vehículo. La persona abre «Vehículo en Motive» del vehículo enlazado, elige el vehículo de Motive nuevo, confirma el aviso y el enlace anterior queda en la historia con causa `cambio`.
4. **Quitar (HU esc. 5).** La persona quita el enlace; el vehículo queda «Sin enlazar» en tono neutro.
5. **Varias sugerencias.** Dos vehículos del catálogo comparten económico y Motive reporta B2475: en el modal de cada uno el vehículo de Motive aparece «Sugerido» y la persona decide cuál enlaza.
6. **Jefe operativo.** El `jefe_operativo` no puede editar vehículos pero abre el modal con el icono de «Acciones», enlaza, cambia y quita.

**Negativos**

7. **Rol sin permiso (HU esc. 7).** `monitorista`, `ejecutivo`, `cotizacion` y `reaccion` no ven las columnas de Motive ni el icono, y no hay ninguna petición de enlace.
8. **Vehículo dado de baja (HU esc. 6).** Un vehículo `inactiva` no ofrece enlazar ni cambiar; su enlace ya se cerró con causa `baja_vehiculo` y aparece en la historia.
9. **Conflicto.** El vehículo de Motive ya fue enlazado por otra persona entre la carga y la confirmación: `409`, mensaje, y la lista se refresca.
10. **Permisos revocados a media sesión.** `403` en cualquier operación: aviso sin cerrar sesión.

**Borde**

11. **Vehículo de Motive que no existe en Argos (HU esc. 3).** Aparece solo como opción del selector, sin sugerencia ni alerta. Los vehículos B2710 y B2711 son reservas de AI27 (Lead, 2026-12-08): hoy se muestran como cualquier otro, sin marca «en reserva», hasta que se defina cómo se marcan (B-6).
12. **Motive sin `number`.** El elemento trae `number` en `null`: la opción se muestra como «Sin número», `sugerencias` es `[]` y va al final del selector.
13. **Carrera.** Dos personas enlazan el mismo vehículo de Motive; la segunda recibe `409` y se le pide recargar.
14. **Enlace cerrado por baja.** Un vehículo reactivado no recupera su enlace; aparece «Sin enlazar» y la historia muestra `baja_vehiculo`.
15. **Lista larga.** El cursor se recorre completo, en los enlaces vigentes y en los vehículos de Motive; un cursor repetido se trata como fin.
16. **Orden por `number`.** El `bff` entrega `B2710`, `B2023`, un elemento sin `number` y `B2474` por `vehicle_id`; el selector muestra `B2023`, `B2474`, `B2710` y al final el elemento sin `number`.
17. **Estado en la tabla.** Con tres vehículos enlazados, la tabla muestra «Enlazado» y su `vehicle_id` en esas filas y «Sin enlazar» en neutro en las demás; un vehículo inactivo muestra «No aplica». Si la consulta de enlaces falla, la tabla muestra «Sin dato» y no ofrece el icono. El contador de la cabecera dice «N sin enlazar» en tono neutro y baja al enlazar uno. Un `monitorista` no ve las columnas ni el contador.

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
- Alta de un vehículo del catálogo desde el selector de Motive.
- Lista aparte de vehículos de Motive sin enlazar, con muestras y VIN (retirada en el rediseño del 2026-12-08).
- Mostrar la unidad del enlace o las posiciones del vehículo.

## Notas de brechas

Prerrequisitos de verificación, no reglas de producto. Detalle y propuesta de resolución en `BRECHAS.md`.

- **B-1 (contrato):** los `409` de crear y cambiar no tienen `codigo` enumerado en `bff.yaml`. **Cerrada por decisión del Lead (2026-12-08):** mensaje genérico con prevención en la interfaz (R8.3, R8.4).
- **B-2 (librería):** no hay `ConfirmDialog` (tarjeta de la librería en curso). Se compone con `Modal` y `Button`.
- **B-3 (librería):** no hay `Pagination` por cursor. No bloquea: las listas recorren el cursor completo (R7.1, R11.1).
- **B-4 (versión):** el pin del panel (`tracer.48`) no trae las operaciones del enlace. **Cerrada por decisión del Lead (2026-12-08):** subir a `tracer.55`.
- **B-5 (contexto vs contrato):** orden de las opciones de Motive. **Cerrada por decisión del Lead (2026-12-08):** el panel ordena por `number`, vacíos al final (R7.2). El contrato sigue diciendo `vehicle_id`.
- **B-6 (contexto):** B2710 y B2711 son reservas de AI27 y deben verse «en reserva», pero no está definido cómo se marcan. **Abierta.** Condiciona R7.11.

**DEC-169 (2026-12-08) y DEC-173 (2026-12-10), DECIDIDAS con pendientes.** Están registradas en `ai27-platform-context` (`argos-context/decision-log.md`). DEC-173 aprueba el rediseño (sin tarjeta, con filtro), conserva el contador con una desviación temporal de DEC-169 #4, fija el tope de 50 páginas con aviso y define «en reserva» sin decidir dónde se calcula. Siguen pendientes: dónde se calcula la reserva y cómo se marca, el nombre del grupo, el alta de B2710 y B2711 (Operación) y los códigos propios del `409` (tarjeta de backend).

## Trazabilidad

| Requirement | Fuente                                                                                                           |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| R1          | E5-HU-039 (criterio 1 y esc. 7); DEC-163 #3; DEC-152 (roles de Catálogos); `bff.yaml` (`403` previo a consultar) |
| R2          | Brief E2-T12; **[PROPUESTA]** de ubicación (icono en «Acciones», pedido del equipo, 2026-12-08)                  |
| R3          | `EnlaceMotiveVehiculo`, `EnlaceMotive` (`bff.yaml`, tracer.55); DEC-163 #7, #14; DEC-156 (fechas)                |
| R4          | E5-HU-039 (esc. 1 y 2); `crearEnlaceMotive`; DEC-163 #5, #10                                                     |
| R5          | E5-HU-039 (esc. 4); `cambiarEnlaceMotive`; DEC-163 #8                                                            |
| R6          | E5-HU-039 (esc. 5); `quitarEnlaceMotive`; DEC-163 #7, #8, #9                                                     |
| R7          | E5-HU-039 (esc. 1 a 3); `listarVehiculosMotiveSinEnlazar`; DEC-163 #5, #9, #15; DEC-169 #2                       |
| R8          | `bff.yaml` (precedencia de errores de crear, cambiar y quitar); `ApiError` del panel                             |
| R9          | Brief E2-T12 (regla 8: refrescar y no prometer «al instante»)                                                    |
| R10         | `ai27-tech-library-first.md`; tarjeta «Accesibilidad: diálogos con foco y teclado»                               |
| R11         | `listarEnlacesMotive`; DEC-163 #7; rediseño pedido por el equipo (2026-12-08)                                    |

R7.2 (orden por `number`), R7.9 (reservas) y R8.3 y R8.4 (`409` genérico) también salen de esa decisión del Lead.
