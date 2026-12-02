# Auditoría del panel interno contra contrato, contexto y backend (2026-11-30)

**Repo:** `pf-web-frontend-internal`, rama `feature/mejora-ui-roles` (base `5c58823`). Cambios sin commit al cerrar este documento.
**Motivo:** al probar contra el backend local, el panel ofrecía acciones que el backend rechazaba (por ejemplo, "Activar emergencia" en un viaje recién creado) y algunos roles veían viajes en estados que no esperaban. Se pidió alinear todo el panel con el contrato y el contexto en sus últimas versiones.
**Resultado:** el panel deja de ofrecer acciones que el backend rechaza, traduce los rechazos reales y completa lo que el contrato da y no se mostraba. Donde el contrato y el backend difieren, manda el backend en ejecución y el código lleva el comentario `BRECHA-CONTRATO`.

---

## 1. Fuentes de verdad

Se leyó cada fuente en una versión fija, sin modificar los repos compartidos (sin `pull`, sin `checkout`).

| Fuente                                  | Versión leída                                                                        | Cómo se leyó                                                                                                                                                                          | Para qué                                                            |
| --------------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Contexto (`ai27-platform-context`)      | `origin/main` `49b634f` (2026-11-30)                                                 | Copia extraída con `git archive`. El checkout local estaba 93 commits atrás y con cambios locales en `scripts/demo/demo.sh` y `scripts/gate-g2/entorno.sh`, así que no se hizo `pull` | Decisiones (DEC), briefs y HU                                       |
| Contrato (`pf-pkg-contracts`)           | `v0.1.0-tracer.48` (`d9926bc`), el último tag publicado y el que fija `package.json` | Copia extraída del tag. El checkout local estaba en una rama feature en `tracer.37`                                                                                                   | Operaciones, esquemas, códigos de error, máquinas de estado y roles |
| Paquete generado `@ai27-tech/contracts` | `0.1.0-tracer.48` instalado en `node_modules`                                        | Lectura directa                                                                                                                                                                       | Tipos TS, `EstadoViaje`, `TRANSICIONES_VIAJE`, `Rol`                |
| `pf-svc-bff`                            | `origin/pf-bff-m` `f7c4872` (v0.1.26)                                                | `git show` / `git grep` sobre la rama remota                                                                                                                                          | Guardas reales de rol y estado                                      |
| `pf-svc-operacion`                      | `origin/pf-op-m` `70fe1bc` (v0.1.23)                                                 | Igual                                                                                                                                                                                 | Asignación, transiciones, histórico, solicitudes, adjuntos          |
| `pf-svc-mensajeria`                     | `origin/pf-msg-m` `e82ac09` (v0.1.12)                                                | Igual                                                                                                                                                                                 | Emergencias, conversaciones, reclamos                               |
| `pf-svc-identidad`                      | `origin/pf-id-m` `3f5ee3a` (v0.1.10)                                                 | Igual                                                                                                                                                                                 | Alcance, sujetos, sesión                                            |
| `pf-svc-reportes`                       | `origin/pf-rep-m` `a9082e8` (v0.1.7)                                                 | Igual                                                                                                                                                                                 | Dashboard                                                           |

Se tomó la rama `-m` de cada servicio porque es la promovida. El brief de frontends del contexto (commit `97bbebc`) dice que el backend de DEC-152 está en `-m`.

### Decisiones y documentos de contexto usados

- **DEC-149:** alcance del Monitorista por cliente y tabla rol × acción (#4, #8, #16, #18, #21, #23, #24).
- **DEC-152:** afinación de roles del panel interno (#1 a #15).
- **DEC-148:** cotización y pago previos a la aprobación; la solicitud sale del viaje y el viaje nace en `APROBADO`. Puntos usados: #20, #21, #31, #47, #63, #64, #66, #67, #68, #73 y #74.
- **DEC-135, DEC-133, DEC-134, DEC-126, DEC-128, DEC-130, DEC-131 y DEC-132:** emergencias, Reacción y respuesta 403/404.
- **DEC-136:** indicadores del dashboard.
- **DEC-025 #4 y DEC-041:** ventana de escritura de la conversación.
- **DEC-094, DEC-071, DEC-031 y DEC-076:** segundo factor (DEC-076 sigue pendiente).
- **DEC-139, DEC-140, DEC-141 y DEC-142:** administración, alcance y roster.
- **DEC-054:** audiencia.
- `.scratch/brief-roles-panel/*.md` (en especial `RESPUESTA-BRIEF-AFINACION-ROLES.md`) y `.scratch/brief-cotizacion-pago/BRIEF-FRONTENDS.md`.

---

## 2. Método

1. Se verificó que las fuentes estuvieran al día (sección 1) y se tomaron copias de solo lectura.
2. Se auditaron cinco áreas en paralelo, de solo lectura: viajes y dashboard; ficha, histórico, evidencia y expediente; emergencias y conversaciones; solicitudes; administración, sesión, roster, catálogos y navegación. Por cada operación del BFF se comparó ruta, método, parámetros, cuerpos, tipos, roles, precondiciones de estado, códigos de error y mocks contra el contrato, la DEC y el código `-m`.
3. Se hicieron primero los cambios compartidos (sección 3) y después las correcciones por área, cada una sobre su propio conjunto de archivos.
4. Se integraron los ajustes cruzados entre áreas y se validó todo el repo (sección 9).

Criterio ante una discrepancia:

- **Contrato y backend coinciden:** se alinea el panel.
- **El backend es más estricto o emite otro código:** se alinea el panel al backend, se marca `BRECHA-CONTRATO` y se reporta (sección 7).
- **El backend permite algo que la DEC niega:** el panel sigue la DEC y el hueco se reporta (sección 7.2).
- **Ninguna fuente lo define:** no se inventó la regla; queda como pregunta (sección 8).

---

## 3. Cambios compartidos

| Cambio                                                                                     | Archivo                                             | Motivo                                                                                                                                                 |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Nueva clase de error `'invalido'` para 400, 422 y otros 4xx                                | `src/lib/api/errors.ts`                             | Antes un 400 era `'red'` y se mostraba como "No se pudo conectar con el servicio"                                                                      |
| Un 2xx sin cuerpo es éxito                                                                 | `src/lib/api/client.ts`                             | `agregarNotaEmergenciaInterno` responde `201` vacío (bff.yaml; bff -m `emergencias.go:138`). Antes se leía como fallo y el reintento duplicaba la nota |
| Capacidad `solicitud.conversacion.reclamar` = `cotizacion` (el administrador no la hereda) | `src/lib/permisos/capacidades.ts`, `excepciones.ts` | bff.yaml `reclamarConversacion`: en `tipo=solicitud` solo reclama `cotizacion` (DEC-148 #31); mensajeria -m responde 403 al administrador              |
| Capacidad `solicitud.conversacion.intervenir` = `administrador`                            | `capacidades.ts`                                    | bff.yaml `enviarMensaje` y `transferirConversacion`: el administrador interviene por herencia en la solicitud (DEC-148 #20, #47)                       |
| Comentario: `emergencia.transferir` sin uso                                                | `capacidades.ts`                                    | Transferencia dirigida diferida a V2 (DEC-134)                                                                                                         |

---

## 4. Los dos problemas reportados

### 4.1 "Activar emergencia" aparecía donde el backend la rechaza

- **Antes:** el panel mostraba el botón en cualquier estado no terminal (`afordancias.ts`, `puedeActivar` = rol y no terminal).
- **Backend -m:** `pf-svc-bff/internal/agregacion/emergencias.go`, función `admiteEmergencia`. Solo admite `EN_TRANSITO`, `EN_DESTINO` y `EN_DESCARGA`. Terminal → 409 `viaje_en_estado_terminal`. Cualquier otro estado → 409 `viaje_no_admite_emergencia`. Lo introdujo el PR #88 del bff (`b0b443f`, 2026-11-18).
- **Contrato tracer.48:** solo documenta el 409 terminal (DEC-135 #5). No hay DEC, HU ni ADR que limite la activación al recorrido.
- **Ahora:**
  - Con el viaje en tránsito, en destino o en descarga, el botón funciona.
  - En los demás estados no terminales el botón aparece deshabilitado, con el texto visible "La emergencia se activa cuando el viaje está en tránsito, en destino o en descarga." enlazado por `aria-describedby`.
  - En terminales no se ofrece.
  - Se traduce `viaje_no_admite_emergencia` (recarga el viaje, sin invitar a reintentar).

### 4.2 Viajes visibles en estados inesperados

En `tracer.48` el viaje no tiene `SOLICITADO` ni `RECHAZADO_*`: nace en `APROBADO` (DEC-148). Esos estados pertenecen a la solicitud. El monitoreo ve todos los viajes de sus clientes desde `APROBADO` (DEC-149 #4 y #18). El panel no filtra por estado: el alcance lo aplica el backend.

No se encontró causa en el panel. La causa probable es un backend local desactualizado. Al momento de la auditoría, los checkouts del workspace estaban así:

| Repo               | Checkout local                                                                                         | Promovido                               |
| ------------------ | ------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| `pf-svc-operacion` | `pf-op-d`, contrato `tracer.37`, sin la migración de estados V2 (todavía conoce `SOLICITADO` en viaje) | v0.1.23                                 |
| `pf-svc-bff`       | `pf-bff-d`, contrato `tracer.36`, sin `admiteEmergencia`                                               | v0.1.26                                 |
| `pf-svc-core`      | v0.1.10, fija `tracer.40` y bff v0.1.21                                                                | v0.1.16, fija `tracer.48` y bff v0.1.26 |

Antes de volver a probar, hay que levantar el backend con las versiones promovidas.

---

## 5. Cambios por área

Cada punto lleva su ID de auditoría y la fuente que lo respalda.

### 5.1 Viajes, alta, detalle y dashboard

| ID        | Cambio                                                                                                                                                                                                              | Fuente                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| V-1       | El alta solo ofrece unidades activas                                                                                                                                                                                | operacion -m `internal/asignacion/servicio.go:375` (409 al asignar una inactiva)                                  |
| V-3       | Asignación: cualquier 409 muestra un texto neutro y relee el detalle y las unidades; el 400 tiene mensaje propio (falta la fecha del servicio o la unidad no existe); ya no se pinta `err.message` crudo            | Contrato `recurso_no_disponible`; backend -m 409 `conflicto` (:82, :119, :375) y 400 (:85, :372). BRECHA-CONTRATO |
| V-4 / A-6 | Alta y detalle cargan el roster completo (`listarTodasUnidades`)                                                                                                                                                    | operacion pagina de 50 (`internal/roster/servicio.go:62`)                                                         |
| V-5       | Alta: 400 con mensaje de datos inválidos; el 409 se distingue según la etapa (crear el viaje o asignar la escolta)                                                                                                  | —                                                                                                                 |
| V-6       | Fecha y hora del servicio y ETA con mensajes legibles para 400, 403, 404 y 409                                                                                                                                      | bff.yaml `completarFechaHora`; operacion -m `internal/viajes/servicio.go:183` (DEC-152 #14)                       |
| V-7       | Dashboard: una sola vista «En curso» con filtros de estado, cliente y fecha de creación, sin selector de vista; se retira «Últimos 7 días» (`reporteEstados`) y la columna «Cerrado». Indicador de frescura montado | DEC-136 #2 (la #3 se retira, ver sección 11); bff.yaml (DEC-033, tablero atrasado)                                |
| V-8       | Dashboard: «Sin clientes asignados» distinto de «sin viajes»                                                                                                                                                        | DEC-149 #24                                                                                                       |
| V-9       | Filtros: «En curso» sin terminales ni `PATRULLA_EN_CAMINO`; la bandeja sin `PATRULLA_EN_CAMINO` (inalcanzable en V1)                                                                                                | bff.yaml `reporteViajes` con `en_curso=true`; `viajeEstados.gen.ts`                                               |
| V-10      | El detalle muestra Cliente y Tipo de servicio; los selectores de escolta tienen la columna «Cliente de la unidad» y la marca «Préstamo»                                                                             | bff.yaml `ViajeInterno.tipo_servicio` (DEC-104 #4), `Unidad.cliente_id` (DEC-149 #2, #3)                          |
| V-11      | Un 409 en una transición relee el detalle                                                                                                                                                                           | operacion -m `transicion.go:93` (`conflicto`, no `transicion_no_permitida`). BRECHA-CONTRATO                      |
| V-12      | Bandeja con paginación por cursor, sin totales supuestos                                                                                                                                                            | operacion pagina de 50                                                                                            |
| V-13      | ETA y fecha se precargan en hora de pared local (`aHoraDePared`)                                                                                                                                                    | Regla de fechas de `@ai27-tech/ui`                                                                                |
| V-14      | Estado con nombre legible y badge; la columna «Condiciones» queda oculta porque `ViajeResumen` no las trae                                                                                                          | Contrato `ViajeResumen`. BRECHA-CONTRATO                                                                          |
| V-15      | Comentarios de `listarClientes`: cualquier rol interno, todos los activos, sin filtro de alcance                                                                                                                    | DEC-152 #15                                                                                                       |
| V-16      | Mocks de asignación, transición y fecha con los códigos y el orden del backend                                                                                                                                      | operacion -m                                                                                                      |
| V-17      | Se retira la causa obligatoria para `CANCELADO_POR_CLIENTE`, destino que el panel nunca ofrece                                                                                                                      | `transiciones.ts`                                                                                                 |

### 5.2 Ficha, histórico, evidencia y expediente

| ID   | Cambio                                                                                                                                                                                                        | Fuente                                                                                                                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| H-1  | Cerrar una estadía ya cerrada: avisa y recarga, sin sacar del viaje                                                                                                                                           | Contrato 409 `estadia_ya_cerrada`; operacion -m responde 404 (`estadia.go:102-111`). BRECHA-CONTRATO                                                                    |
| H-2  | Resolver una incidencia ya resuelta: avisa y recarga, sin sacar del viaje                                                                                                                                     | operacion -m 404 (`incidencia.go:165-174`)                                                                                                                              |
| H-3  | Cualquier 409 al abrir incidencia se trata como "ya hay una abierta"                                                                                                                                          | Contrato `condicion_ya_abierta`; backend -m `conflicto` (`incidencia.go:90`). BRECHA-CONTRATO                                                                           |
| H-4  | La consulta del escaneo de adjuntos se detiene a los 120 s sin cambios y no corre con la pestaña oculta; los `pendiente` muestran "En revisión de seguridad…". La regla de descarga (solo `limpio`) no cambió | Contrato: solo `limpio` se descarga; backend -m sin escáner, todo queda `pendiente` (`internal/adjuntos/servicio.go`). BRECHA-CONTRATO. El tope de 120 s es provisional |
| H-6  | `listarGps` lee todas las páginas                                                                                                                                                                             | bff.yaml (`cursor_siguiente`)                                                                                                                                           |
| H-7  | «Marcar incidencia» deshabilitado si ya hay una en atención, con explicación visible                                                                                                                          | Backend -m siempre responde 409                                                                                                                                         |
| H-8  | Ficha: se quita el texto de un 409 que no existe; el 400 tiene texto propio                                                                                                                                   | Contrato y backend `guardarFicha`                                                                                                                                       |
| H-9  | El 404 de la ficha se trata como viaje no encontrado                                                                                                                                                          | operacion -m `ficha.go:23-30`                                                                                                                                           |
| H-11 | Mocks con error plano `{ codigo, mensaje }` y los 404 del backend                                                                                                                                             | `_comunes.yaml` `Error`                                                                                                                                                 |

### 5.3 Emergencias

| ID  | Cambio                                                                                                | Fuente                                                        |
| --- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| E-1 | Ver 4.1                                                                                               | bff -m `admiteEmergencia`                                     |
| E-2 | `agregarNotaEmergenciaInterno` devuelve `void`; al guardar se limpia el texto y se recargan los casos | bff.yaml `201` sin cuerpo                                     |
| E-3 | Nueva `ErrorViajeNoAdmiteEmergencia`                                                                  | bff -m. BRECHA-CONTRATO                                       |
| E-4 | Un 404 al activar dice "El viaje no está disponible.", sin reintento                                  | mensajeria -m `emergencias_api.go:141-156` (fuera de alcance) |
| E-5 | 409 `transicion_invalida` al resolver o cerrar: "El caso cambió de estado; se actualizó."             | mensajeria -m `emergencias_api.go:654`. BRECHA-CONTRATO       |
| E-6 | Mock de cierre alineado (`transicion_invalida`, `CasoEmergencia` completo)                            | mensajeria -m                                                 |
| E-7 | `resolverEmergencia` tipado con `EmergenciaReaccion`                                                  | bff.yaml (200)                                                |

### 5.4 Conversaciones

| ID  | Cambio                                                                                                                                      | Fuente                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| C-1 | Se escribe solo si `estado === 'abierta'` y `escritura_hasta` no venció; tras `conversacion_solo_lectura` la vista queda en solo lectura    | bff.yaml `escritura_hasta`; mensajeria -m `conversacion.go:188-197`; DEC-025 #4, DEC-041                                          |
| C-2 | Un 403 al abrir una conversación muestra "No tienes acceso a esta conversación.", sin reintento                                             | mensajeria -m `autorizacion.go:237` (DEC-128)                                                                                     |
| C-3 | Tras un 4xx definitivo se descarta el `client_message_id`; cambiar el texto genera uno nuevo                                                | Idempotencia del contrato `enviarMensaje`                                                                                         |
| S-1 | En una solicitud, el administrador ya no ve «Reclamar»                                                                                      | bff.yaml `reclamarConversacion`; mensajeria -m `autorizacion.go:113-117`                                                          |
| S-2 | En una solicitud, el administrador escribe sin reclamo y transfiere cuando hay un reclamo vigente. En el viaje no cambia nada (DEC-152 #11) | bff.yaml `enviarMensaje` y `transferirConversacion`; DEC-148 #20, #47; mensajeria -m `conversacion.go:170-177`, `reclamos.go:405` |
| A-5 | Si `cotizacion` no puede listar destinos (403), el diálogo lo explica sin reintento                                                         | bff -m `administracion.go:35-38` (solo ADM, y JO con `rol=monitorista`). Brecha Q-D                                               |

### 5.5 Solicitudes

| ID         | Cambio                                                                                                               | Fuente                                                                               |
| ---------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| S-3        | No se ofrece aprobar con la fecha del servicio vencida                                                               | bff.yaml 409 `fecha_hora_servicio_pasada`; DEC-148 #68; operacion -m `aprobar.go:59` |
| S-4        | No se ofrece un segundo pago tardío                                                                                  | DEC-148 #64; operacion -m `pago.go:39-50`                                            |
| S-5        | El texto de reprogramar cambia según el rol (el administrador puede reprogramar)                                     | operacion -m `facultades.go:39`                                                      |
| S-6        | La fecha del pago se acota de la entrega a `vigente_hasta`                                                           | bff.yaml; operacion -m `pago.go:64-68`                                               |
| S-7        | El texto de revertir pago explica el paso a vencida                                                                  | DEC-148 #63. BRECHA-CONTRATO documental (bff.yaml aún dice "pendiente de decisión")  |
| S-8        | Los cuerpos `{ motivo }` se tipan con `MotivoEntrada`                                                                | Tipos generados                                                                      |
| S-9 a S-12 | Mocks: 400 con `codigo`, motivo de reversa oculto al JO, 404 a internos sin capacidad, `cotizacion`/`pago` en `null` | bff.yaml; operacion -m `historico.go:101`; bff -m `solicitudes.go:430`               |
| S-13       | `VENCIDA` con su propio badge: no es terminal y admite pago tardío                                                   | `solicitudEstados.gen.ts`                                                            |

### 5.6 Sesión, administración, roster y catálogos

| ID   | Cambio                                                                                                                                                                     | Fuente                                                                       |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| A-1  | La caché de TanStack Query se vacía al cerrar sesión, al cortarla, en un refresco rechazado y al entrar otro usuario                                                       | DEC-149 #18 y DEC-053: el alcance es por sujeto                              |
| A-2  | «Editar» solo en organizaciones activas                                                                                                                                    | bff.yaml `actualizarOrganizacion` 409 `organizacion_desactivada`; DEC-139 #4 |
| A-3  | Segundo factor obligatorio, con validación previa y el mensaje «Correo, contraseña o código incorrectos.»; mock con código demo `123456`                                   | bff.yaml `CredencialesEntrada`; DEC-094                                      |
| A-4  | Una cuenta de audiencia Cliente no entra al panel: se cierra la sesión y se avisa                                                                                          | DEC-054, DEC-141 #2                                                          |
| A-7  | Roster sin tamaño de página supuesto                                                                                                                                       | operacion pagina de 50                                                       |
| A-9  | Se traduce `sujeto_desactivado` al fijar clientes                                                                                                                          | identidad -m `alcance.go:284-296, 424-436`. BRECHA-CONTRATO                  |
| A-11 | El refresco programado usa el coordinador de refresco                                                                                                                      | Evita dos refrescos simultáneos                                              |
| A-12 | Se usan las capacidades `administracion.organizaciones`, `roster.unidad.editar`, `alcance.clientes.fijar` y `alcance.subordinados.fijar`, sin cambiar el resultado por rol | Matriz existente                                                             |
| A-13 | Comentarios actualizados (Catálogos: Coordinador escribe; alcance: JO edita)                                                                                               | DEC-152 #3, DEC-149 #18                                                      |
| A-14 | El mock de alcance valida en el orden de identidad -m                                                                                                                      | identidad -m                                                                 |
| A-15 | Se retiran `organizacion_invalida` y `nombre_organizacion_duplicado`                                                                                                       | No existen en el contrato ni en bff/identidad -m                             |

### 5.7 Ajustes de integración

- `src/mocks/data.ts`: la ventana de escritura de las conversaciones del mock se cuenta desde el reloj real; con una fecha fija, C-1 las dejaba todas en solo lectura. Además, `resolverIncidenciaMock` solo resuelve incidencias en atención, como operacion -m.
- `tests/mocks/alcancePorRol.test.ts`: la prueba de aptitud de escolta regresa el viaje a `APROBADO`, porque el mock ya rechaza asignar en otro estado.
- `e2e/login.spec.ts`, `e2e/roster.spec.ts` y `e2e/session-cut.spec.ts` capturan el código `123456`. `README.md` y `.github/pull_request_template.md` documentan el código demo.
- `CHANGELOG.md`: entrada del 2026-11-30 18:00.

---

## 6. Lo que se verificó y ya estaba alineado

- La matriz de capacidades (`capacidades.ts`) coincide con DEC-149 #8, DEC-152 y las guardas -m en todas las capacidades revisadas.
- El menú y la página de inicio por rol coinciden con las decisiones:

| Rol              | Menú                                                               | Inicio                  |
| ---------------- | ------------------------------------------------------------------ | ----------------------- |
| `jefe_operativo` | Pendientes, Solicitudes, Viajes, Roster, Catálogos (lectura)       | `/jefe-operativo/panel` |
| `monitorista`    | Dashboard, Viajes, Reportes                                        | `/monitoreo/dashboard`  |
| `supervisor`     | Dashboard, Viajes, Conversaciones (lectura), Emergencias, Reportes | `/monitoreo/dashboard`  |
| `coordinador`    | Lo del supervisor, más Catálogos (lectura y escritura)             | `/monitoreo/dashboard`  |
| `ejecutivo`      | Conversaciones                                                     | `/conversaciones`       |
| `reaccion`       | Emergencias                                                        | `/emergencias`          |
| `cotizacion`     | Solicitudes                                                        | `/solicitudes`          |
| `administrador`  | Todo salvo Emergencias (la bandeja le responde 403, DEC-130/131)   | `/jefe-operativo/panel` |

- Rutas, métodos, parámetros y tipos generados de `listarViajes`, `obtenerViajeInterno`, `crearViaje`, `transicionarViaje`, `fijarEta`, `completarFechaHora`, `obtenerAsignacion`, `obtenerMiAlcance`, `reporteViajes`, `reporteEstados`, `descargarViaje`, ficha, bitácora, incidencias, estadías, adjuntos, emergencias, conversaciones, solicitudes, sujetos, organizaciones, unidades, vehículos y custodios.
- `transferirEmergenciaPorId` no se expone (DEC-134) y `transferirConversacion` solo existe en solicitudes (DT-28).

---

## 7. Brechas reportadas (no se corrigen en el panel)

### 7.1 El contrato no documenta lo que el backend -m hace

| Operación                                               | Backend -m                                                                               | Contrato tracer.48                                              |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `activarEmergenciaInterno`                              | 409 `viaje_no_admite_emergencia` fuera de `EN_TRANSITO`/`EN_DESTINO`/`EN_DESCARGA`       | Solo el 409 terminal                                            |
| `resolverEmergenciaPorId`, `cerrarEmergenciaPorId`      | 409 `transicion_invalida`                                                                | Solo `conflicto_version_reclamo`                                |
| `asignarRecursos`                                       | 409 `conflicto` (estado, reserva, unidad inactiva) y 400 (sin fecha, unidad inexistente) | 409 `recurso_no_disponible`                                     |
| `transicionarViaje`                                     | 409 `conflicto`                                                                          | `transicion_no_permitida`                                       |
| `abrirIncidencia`                                       | 409 `conflicto`                                                                          | `condicion_ya_abierta`                                          |
| `cerrarEstadia`                                         | 404 si ya está cerrada                                                                   | 409 `estadia_ya_cerrada`                                        |
| `fijarClientesSujeto`                                   | 403 `autoescalamiento`, 409 `sujeto_desactivado`                                         | Solo `rol_sin_alcance`                                          |
| `crearViaje`                                            | 400 sin `cliente_id`                                                                     | `cliente_id` opcional                                           |
| Adjuntos                                                | Sin escáner; todo queda `pendiente`                                                      | Solo `limpio` se descarga                                       |
| `EnviarMensajeInternaEntrada`                           | Acepta al administrador sin reclamo en la solicitud                                      | `version_reclamo_esperada` "obligatoria (exige reclamo activo)" |
| `listarBitacora`, `listarIncidencias`, `listarEstadias` | 403 a ejecutivo, reacción y cotización                                                   | Sin 403 documentado                                             |
| `ViajeResumen`                                          | No trae condiciones activas                                                              | — (la columna del panel queda oculta)                           |

### 7.2 El backend permite lo que la DEC niega

- `asignarRecursos` no tiene guarda de rol en operacion (falta en `facultades.go`). Un monitorista con el viaje en su alcance podría asignar escolta; DEC-149 #8 lo reserva a Jefe Operativo y Administrador.
- `descargarViaje` responde 200 al Jefe Operativo; DEC-149 #8 dice que el expediente no es suyo.
- `cotizacion` no puede listar destinos para transferir (`listarSujetos` le da 403). Es la brecha Q-D.

---

## 8. Preguntas abiertas para Producto o el Lead

1. Registrar como DEC la regla "emergencia solo en el recorrido". Hoy solo vive en el bff.
2. Decidir si se descargan adjuntos `pendiente` mientras no haya escáner, y confirmar el tope de 120 s de la consulta del escaneo.
3. Clientes desactivados en "mis clientes" (DEC-149 #21): ¿basta la quita implícita con aviso o el usuario debe quitarlos a mano?
4. Decidir si el administrador puede marcar atendida una conversación de solicitud. DEC-152 #11 solo habla del chat del viaje.
5. Decidir si notas, estadías, incidencias, evidencia y ficha se bloquean según el estado del viaje (antes de la salida o en terminales). Ninguna fuente lo define y el backend -m las acepta en cualquier estado.
6. Decidir si `local` y `foraneo` son los códigos reales del catálogo `tipos_servicio`. El panel no puede leerlo: `listarTiposServicio` es solo para la audiencia Cliente.

---

## 9. Validación

| Comprobación                       | Resultado                                                                                                                         |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `vitest run`                       | 116 archivos, 1821 pruebas en verde (antes 114 archivos y 1694 pruebas)                                                           |
| `tsc --build --force`              | Sin errores                                                                                                                       |
| `eslint . --max-warnings=0`        | Sin errores                                                                                                                       |
| `vite build`                       | Compila                                                                                                                           |
| `prettier --check .`               | Avisa de todo el repo por los saltos de línea CRLF del checkout de Windows (ya pasaba antes); los archivos tocados se formatearon |
| Prueba contra backend en ejecución | **No se hizo**                                                                                                                    |
| `playwright test`                  | **No se corrió** (los e2e se actualizaron al segundo factor)                                                                      |

---

## 10. Nota: segundo factor en pantalla aparte

El login del contrato es una sola llamada: `iniciarSesion` con `usuario`, `contrasena` y `segundo_factor`. `identidad.yaml` dice "OTP/MFA NO tiene endpoints propios". Keycloak valida el código por grant directo (DEC-071) y es obligatorio (DEC-094).

- **Posible ya:** una pantalla de dos pasos solo en el panel (credenciales y luego el código), enviando la misma petición. Limitación: la contraseña no se valida en el primer paso, y el error único llega en el segundo.
- **No posible todavía:**
  - Validar la contraseña antes del código: requiere un endpoint nuevo (brecha contractual).
  - Enrolar el TOTP o recuperar el acceso: DEC-076 sigue PENDIENTE.
- La ruta `src/routes/(auth)/two-factor.tsx` sigue siendo un marcador. Su comentario cita ADR 13 como abierto, pero DEC-031 ya lo cerró.

---

## 11. Cambios posteriores al cierre de este informe (2026-12-02)

Revisión independiente antes de confirmar los cambios en commits por área. Corrige o actualiza lo anterior.

### 11.1 Defectos encontrados y corregidos

- **S-3 no funcionaba.** `bloqueoAprobacion` pasaba a `esFechaPasada` el instante RFC 3339 (con `Z`) que entrega el API, pero `esFechaPasada` solo lee hora de pared del panel (`desdeHoraDeParedPanel`). Con un instante devolvía `false` y «Aprobar» nunca se bloqueaba con la fecha vencida. Ahora compara el instante directamente (`src/features/solicitudes/afordancias.ts`). Lo cubren `tests/solicitudes/afordancias.test.ts` y `Solicitudes.test.tsx`, que estaban en rojo.
- **Prueba de `CrearViaje` con la zona equivocada.** Calculaba el UTC esperado con `new Date(2026, 10, 20, …)`, que usa la zona del navegador (`Asia/Tokyo` en la suite) y no `America/Mexico_City` (DEC-156 #6). Ahora el valor esperado es el literal `2026-11-20T15:30:00.000Z`.

- **Dashboard en una sola vista (decisión del 2026-12-02, pendiente de registro como DEC).** V-7 se hizo primero con `Tabs` y luego con un grupo de botones para alternar «En curso» y «Últimos 7 días». La vista de 7 días mostraba cambios de estado (`reporteEstados`): cifras que no corresponden a los viajes de la tabla (DEC-136 #3 ya pedía rotularlas como cambios y no como viajes por estado) y que no se entendían en pantalla. Se retiró. Queda una vista, los viajes en curso, con filtros de estado, cliente (solo si el reporte trae viajes de dos o más clientes) y fecha de creación. La tabla cambia la columna «Cerrado», siempre vacía en «en curso», por «Cliente». **Esto contradice DEC-136 #3** (DECIDIDA por Producto): falta registrar la decisión. `lib/api/reportes.ts` (`reporteEstados` y la vista `rango`) y sus mocks siguen en el código sin uso.

### 11.2 Trabajo de DEC-156 que este informe no describía

El árbol incluía cambios de DEC-156 (decidida el 2026-11-30) fuera de la matriz de las secciones 5 y 6:

- **#6 y #7:** módulo `src/lib/fechas.ts` (zona `America/Mexico_City`, formato `30 nov 2026, 14:05`), adoptado en 23 archivos de `src`. Vitest corre con `TZ=Asia/Tokyo`.
- **#4:** el administrador inicia en `/monitoreo/dashboard`. **Corrige la tabla de la sección 6**, que lo daba en `/jefe-operativo/panel`.
- **#8:** subtítulo del login «Ingresa al panel interno de AI27». **Sigue pendiente** la segunda pantalla para el código, los mensajes de código vencido y de IdP no disponible, y el texto «Usuario, contraseña o código incorrectos» (hoy dice «Correo, contraseña o código incorrectos.»).

### 11.3 `tracer.49` (2026-11-30 17:29, posterior a la lectura de este informe)

Solo cambia descripciones; ninguna forma de tipo cambia. Según su CHANGELOG, y sin verificarlo contra el código de `operacion` v0.1.24 ni `bff` v0.1.27:

- La sección 7.2 queda desactualizada: `asignarRecursos` ya documenta guarda de rol (solo `jefe_operativo` y `administrador`, DEC-157 #1) y `descargarViaje` responde 403 al Jefe Operativo (DEC-157 #2).
- DEC-156 #1 y #2: `jefe_operativo` y `administrador` cancelan en nombre del cliente, con motivo obligatorio. El panel todavía no ofrece esa acción. **V-17** (sin causa para `CANCELADO_POR_CLIENTE`) vale mientras no exista; al construirla, el motivo vuelve a ser obligatorio (queda anotado en `causaTransicion.ts`).
- `package.json` sigue fijado a `tracer.48`; subir a `tracer.49` es opcional.

### 11.4 Validación actualizada

`tsc --build --force` y `eslint . --max-warnings=0` sin errores. `vitest run`: 117 archivos y 1853 pruebas en verde con `--maxWorkers=3`. Con el paralelismo por defecto, en una máquina cargada falló una prueba distinta en cada una de dos corridas completas (p. ej. `BandejaConversaciones`, por tiempo); cada archivo pasa solo. Cada commit de la rama compila por separado (`tsc --build --force` sobre cada snapshot). Sigue sin hacerse la prueba contra un backend en ejecución ni `playwright`.
