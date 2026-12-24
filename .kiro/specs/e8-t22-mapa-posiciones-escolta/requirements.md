# Requirements Document

## Introduction

**Mapa de posiciones de la escolta (E8-T22)** agrega al detalle interno del `viaje` una lectura de la última posición conocida de cada `unidad` de la escolta. La sección se muestra mientras el viaje está en curso, presenta una marca por unidad y conserva visibles la hora y la antigüedad de la muestra. Implementa el corte C de DEC-159 y el brief de `ai27-platform-context/.scratch/brief-mapa-panel-gps/BRIEF-ANGEL.md`.

El frontend consume únicamente la operación publicada por el BFF y clasifica sus respuestas. La autorización, el alcance por cliente y la atribución de una posición al viaje pertenecen al backend. La interfaz no deduce estados del dominio a partir de coordenadas ni decide localmente si una posición está vigente.

**Estado de partida.** El PR en borrador #42 ya contiene una implementación funcional: integración en el detalle, lectura contractual, permisos por rol, polling, mapa Leaflet, lista de posiciones, estados de interfaz, mocks y pruebas. Este spec distingue ese avance de las correcciones y validaciones pendientes; no plantea construir otra implementación.

**Fuentes verificadas.** Contexto `caf550d` (limpio y al día). Contrato integrado: `@ai27-tech/contracts@0.1.0-tracer.55`, leído desde el tag `v0.1.0-tracer.55`; `@ai27-tech/ui@0.3.0-beta.3`. El PR partió de `tracer.51` y `ui@0.3.0-beta.2`; ambas versiones se actualizaron al fusionar `pf-wfi-d`. El último tracer publicado es `.56`, pero agrega `canal` para E2-T15/DEC-170 y no es necesario para cerrar E8-T22. No se adopta en esta tarea.

**Decisión que prevalece para el corte C.** DEC-159 #16.9 y el brief indican que el panel interno muestra `located_at` y antigüedad, **sin etiqueta `Stale`**. La redacción anterior de E8-T22 y del criterio general del corte C todavía menciona `Stale`; la discrepancia queda registrada en `BRECHAS.md` y no se resuelve cambiando el comportamiento decidido.

## Glossary

- **PosicionesEscolta_UI**: sección del detalle interno del viaje que lee, presenta y actualiza las posiciones de la escolta.
- **Escolta**: conjunto de una o más `unidades` asignadas al viaje.
- **Posición de unidad**: última muestra conocida de una unidad, con `unidad_id`, `lat`, `lon`, `located_at`, `received_at`, `fuente`, `objeto` y los opcionales que publique el contrato.
- **En curso**: `EN_EMBARQUE`, `EN_TRANSITO`, `EN_DESTINO` o `EN_DESCARGA`.
- **Antigüedad**: tiempo transcurrido desde `located_at`, calculado por el portal. No equivale a una etiqueta de frescura del backend.
- **BFF**: única frontera HTTP del panel. Aplica audiencia, rol y alcance; sus respuestas son la autoridad.
- **Mapa base**: INEGI (WMS) es el mapa base de producción del panel interno (DEC-174). `VITE_MAPA_BASE_*` conserva el respaldo: un origen XYZ genérico con URL y atribución explícitas. No hay alternativa de OpenStreetMap público (DEC-159 #16.10).
- **Brecha**: capacidad o definición que falta en el contrato, la librería o la documentación. Se reporta y no se rellena con superficie inventada.

## Requirements

### Requirement 1: Acceso y autoridad del BFF

**User Story:** Como usuario interno autorizado, quiero ver las posiciones de la escolta de un viaje de mi alcance, para dar seguimiento a las unidades sin acceder a información de otros clientes.

#### Acceptance Criteria

1. WHEN un usuario con rol `jefe_operativo`, `administrador`, `monitorista`, `supervisor` o `coordinador` abre un viaje de su alcance, THE PosicionesEscolta_UI SHALL consultar y mostrar la sección de posiciones.
2. WHEN el rol es `reaccion`, `cotizacion` o `ejecutivo`, THE PosicionesEscolta_UI SHALL ocultar la sección y SHALL NOT emitir la consulta de posiciones desde el frontend.
3. IF el BFF responde `403`, THEN THE PosicionesEscolta_UI SHALL ocultar la sección y SHALL tratar esa respuesta como autoridad aunque el rol local pareciera permitido.
4. IF el BFF responde `401`, THEN THE PosicionesEscolta_UI SHALL delegar renovación de sesión o cierre al mecanismo vigente del panel.
5. IF el BFF responde `404`, THEN THE PosicionesEscolta_UI SHALL presentar el estado de viaje inexistente o fuera de alcance y SHALL NOT conservar marcas de una lectura anterior.
6. THE PosicionesEscolta_UI SHALL NOT inferir autorización ni alcance a partir de datos locales; la respuesta del BFF prevalece.

### Requirement 2: Lectura contractual de la escolta

**User Story:** Como monitorista, quiero recibir la última posición de cada unidad de la escolta, para ubicarlas sobre el mapa sin mezclar datos de otros objetos.

#### Acceptance Criteria

1. THE PosicionesEscolta_UI SHALL consumir `listarPosicionesViaje` mediante `GET /api/v1/viajes/{id}/posiciones`, usando los tipos generados del contrato fijado.
2. WHEN la respuesta contiene `posiciones`, THE PosicionesEscolta_UI SHALL interpretar cada elemento como una posición de una unidad de la escolta.
3. THE PosicionesEscolta_UI SHALL usar `lat` y `lon` como coordenadas WGS84, `located_at` como instante reportado por el proveedor y `received_at` como instante de recepción en Argos.
4. THE PosicionesEscolta_UI SHALL preservar la distinción entre un valor real `0` y un dato ausente para `rumbo` y `velocidad`.
5. THE PosicionesEscolta_UI SHALL representar `rumbo = -1` como «sin rumbo», conforme al brief de Motive.
6. THE PosicionesEscolta_UI SHALL NOT declarar tipos wire paralelos, solicitar `vehicle_id`, `gps_id` ni payload crudo, ni registrar coordenadas o direcciones en logs.
7. WHEN `posiciones` llega vacía porque el viaje no está en curso o no hay muestras, THE PosicionesEscolta_UI SHALL tratarlo como un resultado válido y no como error.

### Requirement 3: Presentación de posiciones y antigüedad

**User Story:** Como monitorista, quiero identificar cada unidad y saber cuándo reportó, para interpretar correctamente su última ubicación.

#### Acceptance Criteria

1. WHEN existen posiciones, THE PosicionesEscolta_UI SHALL mostrar una marca por elemento de `posiciones`, ubicada en sus coordenadas.
2. THE PosicionesEscolta_UI SHALL identificar cada unidad con el nombre legible del roster y SHALL usar `unidad_id` como respaldo cuando no exista correspondencia en la asignación.
3. THE PosicionesEscolta_UI SHALL mostrar para cada unidad la hora de `located_at` con el formato vigente del portal y su antigüedad relativa.
4. THE PosicionesEscolta_UI SHALL NOT mostrar la etiqueta `Stale` ni presentar una posición antigua como si fuera una lectura en vivo.
5. THE PosicionesEscolta_UI SHALL mostrar la velocidad sin unidad y el rumbo en grados (DEC-175 #2). `0` es un valor real; la velocidad ausente se muestra «sin dato» y el rumbo ausente o `-1`, «sin rumbo».
6. WHEN no existen posiciones, THE PosicionesEscolta_UI SHALL mostrar un estado vacío y SHALL NOT renderizar un mapa vacío ni un error.
7. THE PosicionesEscolta_UI SHALL mantener una sola representación por `unidad_id` después de cada actualización, sin marcadores duplicados.
8. WHEN viene `movimiento`, THE PosicionesEscolta_UI SHALL mostrar el estado junto a la hora: «En marcha», «Detenido», «Estacionado desde HH:MM» o «Sin señal desde HH:MM», con HH:MM de `located_at` en la zona del panel (DEC-165; textos de DEC-171 #2, por confirmar para el panel). WHEN no viene, SHALL NOT mostrar estado.
9. THE PosicionesEscolta_UI SHALL NOT tratar `estacionado` como falla: sin advertencia ni antigüedad resaltada. `sin_senal` SHALL llevar una advertencia visible con icono y texto, no solo color, y SHALL NOT generar notificaciones (la alerta es la condición `SIN_SENAL`, DEC-166).
10. WHEN viene `direccion`, THE PosicionesEscolta_UI SHALL mostrarla en la lista, debajo de la hora; con `null` o ausente no muestra nada. La dirección es sensible (DEC-165 #5): no va a logs, errores, analítica ni pruebas con datos reales, y no se usa en componentes compartidos con el portal del cliente.

### Requirement 4: Actualización periódica

**User Story:** Como monitorista, quiero que las posiciones se actualicen mientras observo un viaje en curso, sin peticiones innecesarias cuando el viaje ya no lo está.

#### Acceptance Criteria

1. WHEN un usuario autorizado abre la sección, THE PosicionesEscolta_UI SHALL realizar una lectura inicial aunque el viaje no esté en curso.
2. WHILE el viaje está en curso, THE PosicionesEscolta_UI SHALL repetir la lectura con la cadencia configurada.
3. THE PosicionesEscolta_UI SHALL usar 30 segundos como cadencia por defecto para la prueba local y SHALL permitir reemplazarla mediante `VITE_POSICIONES_POLLING_MS`.
4. IF el valor configurado no es un entero positivo válido, THEN THE PosicionesEscolta_UI SHALL usar el valor por defecto.
5. WHILE el viaje no está en curso, THE PosicionesEscolta_UI SHALL mantener la lectura inicial y SHALL NOT programar nuevas lecturas periódicas.
6. WHILE la pestaña está oculta, THE PosicionesEscolta_UI SHALL pausar el polling; al volver a primer plano SHALL reanudarlo si el viaje sigue en curso.
7. WHEN la sección se desmonta, THE PosicionesEscolta_UI SHALL cancelar la programación de nuevas lecturas.
8. WHEN una actualización entrega nuevas posiciones, THE PosicionesEscolta_UI SHALL reemplazar las marcas anteriores sin interpolar movimiento.

### Requirement 5: Carga, vacío y errores

**User Story:** Como monitorista, quiero distinguir una carga, una ausencia válida de posiciones y una falla del servicio, para no interpretar un error como falta de actividad de la escolta.

#### Acceptance Criteria

1. WHILE la primera lectura está pendiente, THE PosicionesEscolta_UI SHALL mostrar un estado de carga diferenciado del estado vacío.
2. WHEN la lectura devuelve una lista vacía, THE PosicionesEscolta_UI SHALL mostrar un `EmptyState` y ningún aviso de error.
3. IF la lectura falla con `503` o con el error degradado reconocido por el cliente, THEN THE PosicionesEscolta_UI SHALL mostrar un aviso de que no se pudo consultar o actualizar la posición, sin afirmar que la escolta no tiene GPS, y sin desmontar el resto del detalle. IF ya existían posiciones de una lectura anterior, THEN SHALL conservar sus marcas y su lista etiquetadas «Última posición conocida» (DEC-175 #3). Los demás errores conservan el error genérico con reintento.
4. IF la lectura falla con un error recuperable distinto de `401`, `403` o `404`, THEN THE PosicionesEscolta_UI SHALL mostrar un error con acción de reintento.
5. IF una actualización falla después de una lectura exitosa, THEN THE PosicionesEscolta_UI SHALL conservar el último dato válido únicamente cuando el error no invalide el recurso o el acceso.
6. IF el recurso o el acceso se invalida con `404` o `403`, THEN THE PosicionesEscolta_UI SHALL retirar los datos anteriores de la presentación.
7. THE PosicionesEscolta_UI SHALL NOT convertir una respuesta degradada en una lista vacía ni en una confirmación de que la unidad no reporta.

### Requirement 6: Mapa base y carga diferida

**User Story:** Como monitorista, quiero un mapa legible y correctamente atribuido, sin aumentar innecesariamente la carga inicial del detalle.

#### Acceptance Criteria

1. THE PosicionesEscolta_UI SHALL usar Leaflet como motor de mapa, conforme a DEC-159 #16.10.
2. THE PosicionesEscolta_UI SHALL cargar el componente del mapa de forma diferida y mostrar un placeholder mientras se descarga.
3. THE PosicionesEscolta_UI SHALL usar el servicio WMS del INEGI como mapa base de prueba y SHALL mostrar su atribución obligatoria.
4. THE PosicionesEscolta_UI SHALL usar INEGI por defecto y SHALL permitir configurar por `VITE_MAPA_BASE_*` la URL, la capa y la atribución del WMS, o un origen XYZ genérico. IF el tipo es `xyz` y falta la URL o la atribución, THEN SHALL usar INEGI. THE PosicionesEscolta_UI SHALL NOT ofrecer OpenStreetMap público como origen preconfigurado.
5. THE PosicionesEscolta_UI SHALL mantener el origen de teselas fuera del código de marcadores y SHALL NOT fijar un proveedor productivo no confirmado.
6. THE PosicionesEscolta_UI SHALL destruir la instancia del mapa y sus capas al desmontar la sección.

### Requirement 7: Accesibilidad y uso de la librería

**User Story:** Como usuario de tecnologías de asistencia, quiero identificar la región, las unidades y los estados de la sección, para consultar las posiciones sin depender únicamente del mapa visual.

#### Acceptance Criteria

1. THE PosicionesEscolta_UI SHALL exponer el mapa como una región con nombre accesible.
2. THE PosicionesEscolta_UI SHALL ofrecer una lista textual equivalente, con nombre accesible y una entrada por unidad.
3. THE PosicionesEscolta_UI SHALL proporcionar nombre accesible a cada marcador y no depender exclusivamente del color para identificarlo.
4. THE PosicionesEscolta_UI SHALL comunicar carga, vacío y avisos con los roles y atributos accesibles disponibles.
5. THE PosicionesEscolta_UI SHALL usar componentes de `@ai27-tech/ui` para avisos, tarjetas, estados vacíos, skeletons y disposición siempre que existan.
6. THE PosicionesEscolta_UI SHALL usar exclusivamente tokens `--ui-*` en estilos propios y SHALL NOT incorporar colores hexadecimales o `rgb()` nuevos.
7. IF la librería no ofrece un mapa interactivo, THEN THE PosicionesEscolta_UI SHALL mantener el componente local de mapa marcado como `BRECHA-UI` y documentado, sin sustituirlo por otra librería de componentes.
8. THE PosicionesEscolta_UI SHALL conservar foco visible y operación por teclado; la conformidad WCAG completa requiere además validación manual y revisión especializada.

### Requirement 8: Verificación

**User Story:** Como equipo del panel, quiero pruebas del comportamiento y una validación integrada, para evitar regresiones en el detalle del viaje.

#### Acceptance Criteria

1. THE PosicionesEscolta_UI SHALL contar con pruebas de formato de rumbo, velocidad y cadencia.
2. THE PosicionesEscolta_UI SHALL contar con pruebas de varias unidades, nombre de roster y respaldo por `unidad_id`.
3. THE PosicionesEscolta_UI SHALL contar con pruebas de hora, antigüedad y ausencia de la etiqueta `Stale`.
4. THE PosicionesEscolta_UI SHALL contar con pruebas de lista vacía, `503`, error recuperable, `403` y roles sin acceso.
5. THE PosicionesEscolta_UI SHALL contar con pruebas del ciclo del polling: inicio, cadencia, pausa en segundo plano, detención por estado y desmontaje.
6. THE PosicionesEscolta_UI SHALL verificar que un `401` se delega al cliente de sesión y que un `404` no deja marcas anteriores.
7. THE PosicionesEscolta_UI SHALL verificar coordenadas, marcadores, limpieza de capas y atribución con una prueba del mapa o una validación E2E que no dependa solo del mock de Leaflet.
8. THE PosicionesEscolta_UI SHALL pasar typecheck, lint, pruebas y build después de integrar `pf-wfi-d`.
9. WHEN el PR de «Sin señal» se integre en `pf-wfi-d`, THE PosicionesEscolta_UI SHALL repetir la regresión visual y funcional conjunta en el detalle.

## Escenarios

### Escenarios positivos

**Escenario 1. Escolta con dos unidades**
Dado un viaje en curso con dos posiciones, cuando un monitorista abre el detalle, entonces la sección muestra dos marcas, sus nombres legibles, hora, antigüedad, velocidad y rumbo, sin duplicar unidades.

**Escenario 2. Actualización de una unidad**
Dado que una unidad cambia de coordenadas, cuando llega la siguiente lectura, entonces su marca se reemplaza en la nueva posición y no permanece la anterior.

**Escenario 3. Viaje que deja de estar en curso**
Dado que el polling está activo, cuando el viaje cambia a un estado terminal, entonces se detiene la programación y se conserva únicamente el resultado válido de la lectura correspondiente.

**Escenario 4. Configuración del mapa base**
Dado `VITE_MAPA_BASE_TIPO=xyz` con URL y atribución, cuando se monta el mapa, entonces se usa ese origen con la atribución configurada. Dado `xyz` sin URL o sin atribución, entonces se usa INEGI.

### Escenarios negativos y de borde

**Escenario 5. Sin posiciones**
Dado un viaje sin muestras o fuera de los estados en curso, cuando el BFF devuelve `posiciones: []`, entonces se muestra el estado vacío, sin mapa y sin alerta de error.

**Escenario 6. Rol sin acceso**
Dado un usuario `ejecutivo`, cuando abre el detalle, entonces la sección no se renderiza y el frontend no llama a `listarPosicionesViaje`.

**Escenario 7. Respuesta 403**
Dado un rol que el frontend considera permitido, cuando el BFF responde `403`, entonces la sección desaparece y prevalece la decisión del BFF.

**Escenario 8. Servicio degradado**
Dado un `503`, cuando falla la lectura, entonces se muestra el aviso degradado y el resto del detalle sigue disponible.

**Escenario 9. Viaje que deja de existir durante el polling**
Dado que había posiciones visibles, cuando una actualización recibe `404`, entonces se muestra «Viaje no encontrado» y se retiran las marcas anteriores.

**Escenario 10. Valores límite de la señal**
Dado `velocidad = 0` y `rumbo = 0`, cuando se pintan los datos, entonces se muestran como valores reales; `rumbo = -1` se muestra como «sin rumbo».

## Dependencias

- E2-T9: endpoint interno de posiciones, autorización y alcance; backend disponible.
- DEC-159 #16.6, #16.9, #16.10 y #16.10.1: atribución, comportamiento del corte C, Leaflet y mapa base de prueba.
- DEC-156: formato de fecha, hora y antigüedad del portal.
- `@ai27-tech/contracts`: operación y schemas generados; versión revalidada después de cada fusión.
- `@ai27-tech/ui`: primitivas de presentación y disposición.
- E2-T12: enlace de vehículos Motive con el catálogo; su integración en `pf-wfi-d` puede modificar dependencias y mocks.
- PR #56 de «Sin señal»: solo para la regresión integrada final; no bloquea el desarrollo aislado del mapa.

## Fuera de alcance

- Mapa del cliente y corte D, umbral de frescura configurable en Catálogos y etiqueta `Stale`.
- Acceso de `reaccion` por caso de emergencia.
- Capa del tracto, RPA, geocercas y seguimiento por webhooks o `realtime`.
- Cambios en la atribución de posiciones, eventos o servicios backend.
- Mostrar `vehicle_id`, `gps_id` o payload del proveedor.
- Selección del proveedor productivo de teselas y su acuerdo de servicio.
- Incorporar `canal` de DEC-170/`tracer.56` dentro de esta tarea.
- Inferir o cerrar la condición «Sin señal» desde posiciones, antigüedad o movimiento.

## Notas de brechas

No falta una operación ni un campo contractual para la lectura básica del corte C. `BRECHAS.md` documenta tres asuntos: la contradicción documental sobre `Stale`, la respuesta `503` prevista por el brief pero no declarada en el contrato del BFF y la ausencia de un componente de mapa en `@ai27-tech/ui`. También registra las versiones de contrato y librería para no confundir el estado de la rama con el de `pf-wfi-d`.

## Trazabilidad

| Capacidad                     | Fuente                            | Implementación existente                           | Verificación                                                |
| ----------------------------- | --------------------------------- | -------------------------------------------------- | ----------------------------------------------------------- |
| Roles y alcance               | DEC-159 #15 y #16.9; contrato BFF | `capacidades.ts`, `SeccionPosicionesViaje.tsx`     | `PosicionesViaje.test.tsx`, `permisos.test.ts`              |
| Lectura de posiciones         | `listarPosicionesViaje`           | `api/posiciones.ts`, `contracts/posiciones.ts`     | pruebas con MSW                                             |
| Una marca por unidad          | Brief, regla 3                    | `SeccionPosicionesViaje.tsx`, `MapaPosiciones.tsx` | prueba de lista y marcas; E2E de mapa pendiente             |
| Hora y antigüedad sin `Stale` | DEC-159 #16.9                     | `formatoPosicion.ts`, `lib/fechas`                 | prueba dirigida existente                                   |
| Polling configurable          | DEC-159 #16.9; brief              | `usePosicionesViaje.ts`, `constants.ts`            | cadencia probada; ciclo completo pendiente                  |
| Estados de interfaz           | Brief, reglas 1 y 6               | `SeccionPosicionesViaje.tsx`                       | vacío, 503, error y 403; limpieza tras 404 pendiente        |
| Mapa base atribuido           | DEC-159 #16.10.1                  | `configMapaBase.ts`                                | `configMapaBase.test.ts`; DOM real pendiente                |
| Integración en detalle        | E8-T22                            | `DetalleViaje.tsx`                                 | pruebas de detalle existentes; regresión conjunta pendiente |
