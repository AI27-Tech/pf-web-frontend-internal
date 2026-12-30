# Requirements Document

## Introduction

La **condición «Sin señal» en el detalle del viaje** (E2-T14, parte del panel; DEC-166, E1-HU-040) es el aviso con el que el monitorista, el supervisor y los demás roles con acceso al viaje se enteran de que una unidad de la escolta en marcha dejó de reportar su posición. La condición la abre y la cierra `operacion` a partir de los eventos que publica `procesamiento`; el `bff` la entrega en `condiciones_activas` del detalle interno. El panel **solo la presenta**: no detecta la pérdida, no decide cuándo se abre ni cuándo se cierra y no la muestra en el portal del cliente (DEC-166 #3, #8 y #10).

El panel ya tiene parte de la superficie:

- `ViajeShell` recorre `condiciones_activas` y pinta un `Badge` por condición; `etiquetas.ts` ya traduce `SIN_SENAL` como «Sin señal» con variante `warning`.
- `DetalleViaje` solo muestra un aviso para `INCIDENCIA`; no muestra nada para `SIN_SENAL`.
- El badge «Sin incidencias» se condiciona únicamente a que no exista `INCIDENCIA`, así que con `SIN_SENAL` abierta se muestran a la vez «Sin incidencias» y «Sin señal».
- El detalle se lee una sola vez: no hay refresco periódico que refleje la apertura o el cierre automático de la condición.

Este spec cierra esas tres diferencias: **aviso de «Sin señal» en el cuerpo del detalle**, **coherencia del encabezado** y **refresco automático mientras el viaje está en curso**. No agrega detección, eventos, historia de condiciones cerradas ni edición del tiempo de alerta.

**Fuentes y versiones verificadas.** Contexto `ai27-platform-context` en `caf550d` (`origin/main`, DEC-173), tarea E2-T14 en `docs/historias-tecnicas/v2/E2-seguimiento-gps-motive.md`, HU `docs/hu/v2/E1-HU-040-alerta-de-perdida-de-senal.md` y DEC-166 (incluye #12 a #16). Contrato leído con `git show` sobre `v0.1.0-tracer.55`, que es también la versión instalada y fijada por el panel: `obtenerViajeInterno` devuelve `ViajeDetalle` con `condiciones_activas: CondicionAbierta[]`, y `CondicionAbierta.tipo` admite `INCIDENCIA` y `SIN_SENAL` con `abierta_en`. El checkout local de contratos está en otra rama y no se usó como fuente. El último tracer publicado es `v0.1.0-tracer.56`, pero corresponde a E2-T15 (campo `canal`); no cambia esta superficie y **no se adopta en esta tarea**.

**Marca de origen.** Lo que sale del contexto o del contrato se cita. Los textos nuevos, la variante visual del aviso y la cadencia del refresco se marcan **[PROPUESTA]** cuando requieren validación de Producto, Diseño o del Lead. No se inventan reglas de dominio.

El frontend no resuelve dominio: la apertura, el cierre, la unicidad por viaje, el alcance y la visibilidad por rol los resuelven `procesamiento`, `operacion` y `bff`. La interfaz deriva lo que muestra de la última respuesta válida.

## Glossary

- **CondicionSinSenal_UI**: el sistema de interfaz de este spec: el aviso del detalle, los badges del encabezado y el refresco del detalle.
- **Condición `SIN_SENAL`**: condición ortogonal al estado del viaje que `operacion` abre cuando al menos una unidad de la escolta en marcha deja de reportar y cierra cuando todas vuelven a reportar (DEC-166 #3 y #13). No es un estado del viaje.
- **Condición activa**: elemento de `condiciones_activas` (`CondicionAbierta`): `tipo` (`INCIDENCIA` o `SIN_SENAL`) y `abierta_en`. Solo se reciben condiciones abiertas.
- **Viaje en curso**: viaje en `EN_EMBARQUE`, `EN_TRANSITO`, `EN_DESTINO` o `EN_DESCARGA`; son los únicos estados en los que `SIN_SENAL` puede abrirse (DEC-159, DEC-166).
- **Refresco**: nueva lectura de `obtenerViajeInterno` disparada por TanStack Query, sin recargar la página y sin reemplazar el detalle por el estado de carga.
- **PROPUESTA**: decisión visual o de cadencia pendiente de validar; no viene del contexto ni del contrato.

## Requirements

### Requirement 1: Mostrar la condición «Sin señal» en el detalle

**User Story:** Como monitorista o supervisor, quiero ver en el detalle del viaje que la escolta dejó de reportar, para reaccionar a una posible falla del GPS o a un sabotaje (E1-HU-040).

#### Acceptance Criteria

1. WHEN `condiciones_activas` contiene un elemento con `tipo = "SIN_SENAL"`, THE CondicionSinSenal_UI SHALL mostrar en el cuerpo del detalle un `Alert` con título «Sin señal» y la fecha `abierta_en`, y SHALL mostrar en el encabezado el `Badge` «Sin señal» que ya deriva de `etiquetas.ts`. [Confirmado por el Lead en el PR #56 (2026-12-14): variante `warning` del `Alert` y texto del cuerpo.]
2. THE CondicionSinSenal_UI SHALL formatear `abierta_en` con `formatearFechaHora` de `lib/fechas` (zona `America/Mexico_City`, DEC-156) y SHALL NOT usar `toLocaleString`.
3. WHILE `SIN_SENAL` sigue en `condiciones_activas`, THE CondicionSinSenal_UI SHALL mantener visible el aviso y SHALL NOT ofrecer un botón para cerrarlo u ocultarlo: el cierre lo decide `operacion` (DEC-166 #6).
4. WHEN `condiciones_activas` no contiene `SIN_SENAL`, THE CondicionSinSenal_UI SHALL NOT renderizar el aviso ni el badge «Sin señal».
5. WHEN `INCIDENCIA` y `SIN_SENAL` están abiertas a la vez, THE CondicionSinSenal_UI SHALL mostrar los dos avisos de forma independiente, sin que uno oculte o sustituya al otro. [PROPUESTA: orden `INCIDENCIA`, `SIN_SENAL`, emergencias.]
6. THE CondicionSinSenal_UI SHALL representar `SIN_SENAL` como máximo una vez, aunque el viaje tenga varias unidades: una sola condición por viaje es regla de `operacion` (DEC-166 #13). La interfaz no cuenta unidades ni duplica avisos.
7. THE CondicionSinSenal_UI SHALL derivar el aviso exclusivamente de `condiciones_activas` y SHALL NOT inferirlo de `movimiento`, de `stale`, de posiciones ni de un temporizador local. Los tipos se importan del contrato generado mediante `lib/contracts/viajeDetalle.ts`; no se declaran tipos de wire ni enums nuevos.
8. IF `condiciones_activas` trae un `tipo` que la interfaz no conoce, THEN THE CondicionSinSenal_UI SHALL conservar el comportamiento actual de `etiquetas.ts`: mostrar el token con variante `neutral`, sin romper el detalle.

### Requirement 2: Reflejar la apertura y el cierre sin recargar la página

**User Story:** Como monitorista, quiero que el aviso aparezca cuando la unidad pierde señal y desaparezca cuando vuelve a reportar, para no trabajar con un detalle desactualizado (E1-HU-040, escenarios 1 y 2).

#### Acceptance Criteria

1. WHILE el detalle está montado y el viaje está en curso, THE CondicionSinSenal_UI SHALL volver a leer `obtenerViajeInterno` cada 15 s aproximadamente. [Confirmado por el Lead en el PR #56 (2026-12-14): cadencia de 15 s propia del panel, derivada de DEC-166 #11 y E2-T14 («unos 15 s o menos»); no es la de DEC-170, que fija el polling de Motive en `procesamiento`. Latencia máxima visible de unos 120 s (Motive ~15 s + plazo de 90 s + panel ~15 s). No hay webhooks para el panel en esta entrega.]
2. WHEN una lectura de refresco devuelve una condición `SIN_SENAL` que antes no estaba, THE CondicionSinSenal_UI SHALL mostrar el aviso y el badge sin exigir interacción ni recarga.
3. WHEN una lectura de refresco ya no devuelve `SIN_SENAL`, THE CondicionSinSenal_UI SHALL retirar el aviso y el badge en esa misma actualización, sin animación ni confirmación.
4. WHILE el viaje no está en curso, incluido cualquier estado terminal, THE CondicionSinSenal_UI SHALL detener el refresco periódico. La lectura inicial y las invalidaciones por acciones del usuario no cambian.
5. WHILE la pestaña del navegador está oculta, THE CondicionSinSenal_UI SHALL pausar el refresco (`refetchIntervalInBackground: false`); al volver a primer plano SHALL reanudar el comportamiento de TanStack Query.
6. IF una lectura de refresco falla por red o por un error de servidor sin respuesta de autorización, THEN THE CondicionSinSenal_UI SHALL conservar la última respuesta válida en pantalla, SHALL NOT sustituir el detalle por `EstadoError` y SHALL reintentar en el siguiente ciclo.
7. IF la respuesta es `401`, `403` o `404`, THEN THE CondicionSinSenal_UI SHALL conservar el manejo actual: delegación de sesión, `SinPermiso` o `ViajeNoEncontrado`, respectivamente. El refresco no debilita esas guardas.
8. THE CondicionSinSenal_UI SHALL compartir la consulta `['viaje', id]` entre `ViajeShell` y `DetalleViaje`; TanStack Query deduplica la petición y no se agregan consultas paralelas de la misma ruta.
9. IF el refresco falla por red o por error de servidor **dos veces seguidas** con datos previos en pantalla, THEN THE CondicionSinSenal_UI SHALL mostrar sobre el detalle un `Alert` «No se pudo actualizar» que indique que se muestran los últimos datos recibidos, y SHALL retirarlo con el primer refresco exitoso. Un solo fallo no lo muestra. `401`, `403` y `404` no cuentan: tienen su propia pantalla (R2.7). [Decidido por el Lead en el PR #56, opción (a); N = 2 confirmado. PROPUESTA: texto del cuerpo.]

### Requirement 3: Mantener coherente el estado del encabezado

**User Story:** Como usuario interno, quiero que el encabezado no afirme «Sin incidencias» cuando hay una condición activa, para confiar en lo que veo.

#### Acceptance Criteria

1. WHEN `condiciones_activas` está vacío, THE CondicionSinSenal_UI SHALL mostrar el badge neutro «Sin incidencias», como hoy.
2. WHEN `condiciones_activas` contiene al menos una condición, de cualquier tipo, THE CondicionSinSenal_UI SHALL NOT mostrar «Sin incidencias» y SHALL mostrar un badge por condición con `etiquetaCondicion` y `varianteCondicion`.
3. THE CondicionSinSenal_UI SHALL conservar el badge del estado canónico del viaje: las condiciones nunca sustituyen el estado (DEC-003, DEC-166 #3).
4. WHEN hay `INCIDENCIA` y `SIN_SENAL`, THE CondicionSinSenal_UI SHALL mostrar ambos badges y SHALL NOT mostrar «Sin incidencias».

### Requirement 4: Respetar la visibilidad que decide el BFF

**User Story:** Como responsable de seguridad, quiero que la condición la vean solo los roles y alcances autorizados, para no filtrar información operativa (DEC-166 #2 y #8).

#### Acceptance Criteria

1. THE CondicionSinSenal_UI SHALL mostrar la condición únicamente si `obtenerViajeInterno` la incluye; SHALL NOT filtrar ni ocultar condiciones por rol en el cliente.
2. WHILE el rol es `monitorista`, `supervisor`, `coordinador`, `jefe_operativo` o `administrador` y el viaje está dentro de su alcance, THE CondicionSinSenal_UI SHALL presentar la respuesta del `bff` conforme a los Requirements 1 a 3.
3. WHEN el `bff` responde `403` para `ejecutivo`, `reaccion` o `cotizacion`, THE CondicionSinSenal_UI SHALL usar el estado `SinPermiso` existente y SHALL NOT hacer una consulta adicional para obtener condiciones.
4. WHEN el viaje no existe o está fuera del alcance, THE CondicionSinSenal_UI SHALL usar el estado `ViajeNoEncontrado` existente (`404`).
5. THE CondicionSinSenal_UI SHALL NOT modificar el portal del cliente: `SIN_SENAL` no se entrega en `seguirViaje` y el cliente no la ve (DEC-166 #8).

## Escenarios

1. **Se abre la condición.** Un viaje `EN_TRANSITO` no tiene condiciones. `operacion` abre `SIN_SENAL`; en el siguiente refresco el detalle la recibe: aparece el badge «Sin señal», aparece el aviso con su `abierta_en` y desaparece «Sin incidencias».
2. **Se cierra sola.** Con `SIN_SENAL` abierta, la unidad vuelve a reportar. La siguiente respuesta ya no la incluye: se retiran aviso y badge, y vuelve «Sin incidencias» si tampoco hay `INCIDENCIA`.
3. **Dos condiciones a la vez.** El viaje tiene `INCIDENCIA` y `SIN_SENAL`: se muestran ambos avisos y ambos badges; no se muestra «Sin incidencias».
4. **Dos unidades, una condición.** Una de dos unidades pierde señal: `operacion` entrega una sola `SIN_SENAL`; el panel muestra un solo aviso. Cuando ambas reportan, desaparece. El panel no consulta posiciones para deducirlo.
5. **Viaje fuera de curso o terminal.** Un viaje `APROBADO` o `CERRADO` no se refresca periódicamente. Si una respuesta puntual incluyera `SIN_SENAL`, se presenta igual, porque el dato manda; no se filtra por estado en el cliente.
6. **Pestaña oculta.** El usuario cambia de pestaña: se pausa el refresco. Al volver, TanStack Query reanuda la actualización según su comportamiento de foco.
7. **Fallo de red durante el refresco.** Ya hay datos en pantalla y la siguiente lectura falla con `500`: el detalle se conserva, no aparece `EstadoError` y el ciclo siguiente vuelve a intentar. Si falla también ese ciclo, aparece el aviso «No se pudo actualizar» (R2.9), que se retira con la primera lectura exitosa. Un `401`, `403` o `404` sí conserva el manejo actual y detiene el refresco.
8. **Rol sin acceso.** `ejecutivo`, `reaccion` o `cotizacion` abren la ruta: ven `SinPermiso` por el `403`; no se dispara ninguna lectura adicional. Un monitorista fuera de alcance ve `ViajeNoEncontrado` por el `404`.
9. **Condición desconocida.** El `bff` agrega en el futuro otro tipo: el badge lo muestra con su token y variante `neutral`; el aviso de `SIN_SENAL` no se altera.
10. **Cambiar el tiempo de alerta.** Ocurre fuera de esta pantalla: administrador o coordinador editan el parámetro en Catálogos y las siguientes detecciones usan el nuevo valor. Esta tarea no implementa esa edición (ver Fuera de alcance).

## Dependencias

- **E2-T13** y la parte backend de **E2-T14**: `procesamiento` publica `sin_senal.*`, `operacion` abre y cierra la condición y `bff` la reenvía en `obtenerViajeInterno`. Sin ese despliegue, el panel no tiene dato que mostrar.
- **Contrato** `@ai27-tech/contracts@0.1.0-tracer.55`, ya fijado por el panel. No se requiere subir el pin para esta tarea.
- **E2-T15** no es dependencia: su campo `canal` llega en `tracer.56` y se atiende en su propio spec.
- Componentes existentes: `useDetalleViaje`, `ViajeShell`, `DetalleViaje`, `etiquetas.ts`, `lib/fechas`, `@ai27-tech/ui` (`Alert`, `Badge`, `Inline`, `Stack`).

## Fuera de alcance

- Detección de pérdida de señal, eventos `sin_senal.*`, parámetro `alerta_sin_senal` y su edición en Catálogos. El resultado de panel de E2-T14 dice «muestra la condición». **La edición del parámetro queda pendiente de confirmar si pertenece a esta tarea o a otra** (E1-HU-040, escenario 7).
- Historial de condiciones cerradas y sus fechas de cierre: `operacion` las guarda, pero el `bff` no expone una ruta (DEC-166, pendiente «Historial»). No se construye una vista con datos locales.
- Notificaciones fuera del panel (correo o mensaje): DEC-166 lo deja sin decidir.
- Posiciones, mapa, `movimiento` y el aviso de canal caído de E2-T15.
- Portal del cliente y cambios en `seguirViaje`.
- SSE, webhooks o cualquier canal en tiempo real distinto del refresco con la lectura existente.

## Notas de brechas

**No hay brecha contractual ni de librería que bloquee esta tarea; no se crea `BRECHAS.md`.** `v0.1.0-tracer.55` ya publica `SIN_SENAL` en `CondicionAbierta` y `obtenerViajeInterno` para audiencia interna, y `@ai27-tech/ui@0.3.0-beta.3` ofrece `Alert` y `Badge`.

Pendientes que no se resuelven con relleno local:

1. **Historial de cerradas.** La HU menciona que la condición conserva apertura y cierre, pero DEC-166 deja explícitamente pendiente si el panel muestra ese historial y no existe ruta en el `bff`. Si Producto lo pide, requiere contrato nuevo y otra tarea; este spec no lo condiciona ni lo simula.
2. **Pin de contratos.** El panel está en `tracer.55` y el último publicado es `tracer.56` (E2-T15). La diferencia agrega `canal` opcional a `ViajeDetalle` y `PosicionesViaje`; no afecta `condiciones_activas`. Se avisa, pero no se sube el pin sin pedirlo. Cuando se adopte `tracer.56`, hay que revisar la nota del CHANGELOG: las respuestas de `transicionarViaje`, `fijarEta` y `completarFechaHora` omiten `canal`; este panel invalida la lectura en vez de sustituirla con esas respuestas, pero conviene verificarlo en esa tarea.
3. **Edición del tiempo de alerta.** Las operaciones `obtenerUmbralAlertaSinSenal` y `fijarUmbralAlertaSinSenal` existen desde `tracer.55`, así que no es brecha de contrato. Lo ambiguo es el alcance de esta tarea de Trello: el título solo pide la condición en el detalle y el resultado de panel de E2-T14 dice «muestra la condición». Queda como pregunta abierta antes de agregar una pantalla de Catálogos.
4. **GPS caído y «Sin incidencias» (DEC-170).** Con el canal de GPS caído, `operacion` no abre `SIN_SENAL` (DEC-170 #3 y #12), así que `condiciones_activas` puede venir vacío y el encabezado dice «Sin incidencias» aunque nadie sepa si la escolta reporta. El aviso de canal caído es de E2-T15 (campo `canal`, `tracer.56`). Mientras E2-T15 no llegue al panel, «Sin incidencias» no significa «todo bien» en ese caso. Pendiente registrado a pedido del Lead en el PR #56; se atiende en el spec de E2-T15.
5. **Plazo de pérdida de señal.** E1-HU-040 y E2-T14 dicen 60 s; DEC-170 #16 lo cambió a 90 s. El panel no usa el plazo (solo presenta la condición), pero la HU y la historia técnica quedan por actualizar en el repo de contexto.

## Trazabilidad

| Requisito                | Fuente                                                                 | Implementación prevista                                        |
| ------------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------- |
| R1. Mostrar «Sin señal»  | DEC-166 #3, #6, #7 y #13; E1-HU-040; E2-T14                            | `DetalleViaje.tsx`, `etiquetas.ts` (sin cambios), `lib/fechas` |
| R2. Refresco automático  | E2-T14 («polling de unos 15 s o webhooks»); E1-HU-040 escenarios 1 y 2 | `useDetalleViaje.ts`, helper puro de cadencia                  |
| R3. Encabezado coherente | DEC-003; DEC-166 #3                                                    | `ViajeShell.tsx`                                               |
| R4. Visibilidad por rol  | DEC-166 #2 y #8; DEC-149; contrato `obtenerViajeInterno`               | Sin filtro local; estados de error existentes                  |
| Escenarios 1 a 9         | E1-HU-040; DEC-166                                                     | `tests/viajes/SinSenalDetalle.test.tsx` y pruebas del helper   |
