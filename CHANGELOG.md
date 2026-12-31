# CHANGELOG

## 2026:12:30 17:56

**Resumen:** El histórico del viaje muestra notas, estadías e incidencias en una sola línea de tiempo (`Timeline`), la más reciente primero, con filtro por tipo, un bloque «Incidencias abiertas» y una sola barra de acciones arriba. El orden, la barra, el bloque, el filtro y el vacío son decisiones provisionales de Producto, pendientes del Lead. Sin cambio de contrato, roles, rutas, modales ni Dashboard.
**Cambios:**

- **`historico/entradasHistorico.tsx` (nuevo):** `armarEntradasHistorico` convierte las tres listas en `TimelineItemData` con un `tipo` propio (`nota`, `estadia`, `incidencia`) y los ordena de forma ascendente y estable por marca de tiempo (desempate por tipo e id). Nota: «Nota», autor, texto con saltos de línea. Estadía: «Estadía», motivo, eje, cierre y duración o «En curso: …», sin «prolongada» (DEC-038), y «Cerrar» si está abierta y el rol tiene `viaje.estadia.operar`. Incidencia: «Incidencia», `tipo_interno` tal cual, «En atención» (`warning`) o «Resuelta» (`completed`) con la fecha de resolución. Notas y estadías usan `completed`; ningún punto usa `current`. `filtrarPorTipo` deja solo el tipo elegido.
- **`historico/LineaDeTiempoHistorico.tsx` (nuevo):** `FilterBar` con el filtro «Tipo» (Notas, Estadías, Incidencias) y estado local; el `EstadoError` (`coleccion`) de cada fuente que falla, con su propio «Reintentar», sin ocultar las otras dos; el bloque «Incidencias abiertas» con «Resolver incidencia» solo con `viaje.incidencia.resolver` (en la línea de tiempo esas incidencias no llevan botón); y `Timeline` con `reverse`, `loading` mientras alguna fuente carga y `aria-label="Histórico del viaje"`. Vacío: «Aún no hay registros en el histórico.» con las acciones del rol; con filtro, «Sin resultados» y «Limpiar filtro». Si no hay entradas y una fuente falló, solo se muestra el error.
- **`HistoricoViaje`:** quita las tarjetas de Bitácora, Incidencias y Estadías y usa `LineaDeTiempoHistorico`. Una barra arriba con «Nueva nota», «Marcar incidencia» y «Abrir estadía» según su capacidad; «Marcar incidencia» sigue deshabilitado con su nota cuando hay una en atención. Sin cambios en los hooks, la delegación de sesión, el 403, el 404, los modales ni los avisos.
- **Se eliminan** `BitacoraLista`, `IncidenciasLista`, `EstadiasTabla` y `CargaBloques`, que ya no se usan (el Dashboard tiene sus copias locales). `presentacion.ts` no se toca aunque `sufijoCantidad` queda sin uso.
- **Pruebas:** `entradasHistorico.test.ts` (nuevo) cubre el orden, la mezcla de fuentes, el orden estable, la estadía abierta y cerrada, «Cerrar» por capacidad, el estado de las incidencias y el filtro. `HistoricoViaje.test.tsx` se adapta y agrega el orden en pantalla, el filtro, «Sin resultados», un solo «Resolver incidencia» por incidencia en atención y el doble clic que no abre dos modales. `HistoricoRoles.test.tsx` se adapta (acciones del vacío duplicadas con la barra, «Resolver incidencia» solo SUP, COO y ADM, «Cerrar» solo con `viaje.estadia.operar`). `EstadosPantallaViajes.test.tsx` prueba que el error de una fuente muestra «Reintentar» y deja ver las otras dos, y que el 404 de un listado conserva «Reintentar». En `e2e/acciones-por-rol.spec.ts` el marcador de carga pasa a «Incidencias abiertas» y `e2e/viajes-monitorista.spec.ts` busca la incidencia en el bloque y en la línea de tiempo.

**Archivos modificados:**

- `src/features/viajes/historico/entradasHistorico.tsx` (nuevo)
- `src/features/viajes/historico/LineaDeTiempoHistorico.tsx` (nuevo)
- `src/features/viajes/historico/HistoricoViaje.tsx`
- `src/features/viajes/historico/bitacora/BitacoraLista.tsx` (eliminado)
- `src/features/viajes/historico/incidencias/IncidenciasLista.tsx` (eliminado)
- `src/features/viajes/historico/estadias/EstadiasTabla.tsx` (eliminado)
- `src/features/viajes/historico/CargaBloques.tsx` (eliminado)
- `tests/viajes/entradasHistorico.test.ts` (nuevo)
- `tests/viajes/HistoricoViaje.test.tsx`
- `tests/viajes/HistoricoRoles.test.tsx`
- `tests/viajes/EstadosPantallaViajes.test.tsx`
- `e2e/viajes-monitorista.spec.ts`
- `e2e/acciones-por-rol.spec.ts`
- `CHANGELOG.md`

## 2026:12:30 15:57

**Resumen:** «Crear viaje» captura un número de envío opcional por destino y dice junto a los botones por qué «Confirmar creación» está deshabilitado. Se ajustan y agregan las pruebas de la redirección, la escolta en modal y el reenvío bloqueado. Los textos son decisiones provisionales de Producto, pendientes del Lead. Sin cambio de contrato, roles ni rutas.
**Cambios:**

- **Número de envío por destino:** `useRutaViaje` guarda `numeroEnvio` en cada destino intermedio y en el destino final, y `destinos` pasa a `{ nombre, numeroEnvio }[]`. `SeccionRuta` agrega el campo opcional junto al nombre de cada destino. El interruptor «Seguimiento con múltiples destinos» queda debajo de la fila del destino final, en lugar de encima de su etiqueta.
- **`adaptadorCrearViaje`:** `construirCrearViajeEntrada` envía `numero_envio` solo si el texto recortado no está vacío. `validarDatosCrearViaje` sigue validando solo el nombre. El mock ya conservaba `destinos` tal cual, así que el detalle muestra «Envío: …».
- **Captura pendiente:** el número de envío del destino final cuenta como dato capturado.
- **Motivo del botón deshabilitado** (patrón de `UnidadForm`, solo si no se está enviando): «Elige un cliente.», «Indica el origen.», «Completa el destino final y los destinos intermedios.», «Elige el tipo de escolta.», «Elige el tipo de sobreescolta.» y «Indica una fecha y hora válidas.».
- **Pruebas:** `CrearViajeRoles` espera la navegación a `/viajes/$id` y el aviso pendiente. `crearViaje.test.ts` cubre `numero_envio` con y sin texto. `CrearViaje.test.tsx` abre el modal del roster, cubre el resumen con nombres, el motivo, el reenvío bloqueado tras `asignacion_fallida` y la redirección con el router real y `GuardaCaptura` sin «¿Salir sin enviar?». `CrearViaje.test.tsx` y `CrearViajeRoles.test.tsx` comprueban con `tomarAvisoPendiente` que el aviso «Viaje creado.» queda pendiente tras crear; el módulo `avisoPendiente` no tiene una prueba propia. El primer test de `e2e/viajes-jefe-operativo` espera la URL del detalle, el aviso, el número de envío y el viaje en la bandeja.
  **Archivos modificados:** `src/features/viajes/crear/useRutaViaje.ts`, `src/features/viajes/crear/SeccionRuta.tsx`, `src/features/viajes/crear/adaptadorCrearViaje.ts`, `src/features/viajes/crear/CrearViaje.tsx`, `tests/viajes/CrearViaje.test.tsx`, `tests/viajes/CrearViajeRoles.test.tsx`, `tests/viajes/crearViaje.test.ts`, `e2e/viajes-jefe-operativo.spec.ts`, `CHANGELOG.md`

## 2026:12:30 15:39

**Resumen:** «Crear viaje» navega al detalle del viaje creado con el aviso «Viaje creado.», elige la escolta del roster en un modal y ya no deja reenviar cuando el viaje existe pero algo no se pudo confirmar. Los textos son decisiones provisionales de Producto, pendientes del Lead. Sin cambio de contrato, roles ni rutas.
**Cambios:**

- **Redirección con aviso:** con `aprobado` o `asignado`, `CrearViaje` deja un aviso pendiente y navega a `/viajes/$id`. Navega en un `useEffect` declarado después de `useCapturaPendiente`, así la captura ya está liberada y `GuardaCaptura` no pide «¿Salir sin enviar?».
- **`lib/avisos/avisoPendiente`:** `dejarAvisoPendiente` y `tomarAvisoPendiente`, en memoria y de un solo uso. `DetalleViaje` lo toma al montar y lo pasa a su `avisar`. No se exporta desde `lib/avisos/index.ts`.
- **`ResultadoCreacion`:** quita los casos `aprobado` y `asignado`. `asignacion_fallida` y `respuesta_insuficiente` con viaje muestran «Ir al viaje» (antes «Continuar con el viaje», solo en `asignacion_fallida`).
- **Reenvío bloqueado:** si el resultado trae `viaje`, «Confirmar creación» y los campos quedan deshabilitados. Cancelar sigue activo. **Límite conocido:** el bloqueo solo cubre los resultados con `viaje`. Si el POST falla por red o por tiempo de espera no hay `viaje`, el botón sigue activo y, si el servicio sí creó el viaje, un reintento crea otro. Ya ocurría antes de este cambio: `crearViaje` no tiene clave de idempotencia en el contrato. Queda pendiente.
- **Título:** «Crear viaje» en el `PageHeader` y en el título del documento (`screenMetadata`).
- **`SeccionEscolta`:** la sección «Escolta (opcional)» reemplaza a «Unidades del roster (opcional)». Resume la selección con vehículo y custodios legibles (o «Sin unidades seleccionadas») y abre un `Modal size="lg"` con `RosterUnidades` sin cambios y «Listo» en el pie. La selección sigue en `CrearViaje`.
  **Archivos modificados:** `src/lib/avisos/avisoPendiente.ts`, `src/features/viajes/detalle/DetalleViaje.tsx`, `src/features/viajes/crear/CrearViaje.tsx`, `src/features/viajes/crear/ResultadoCreacion.tsx`, `src/features/viajes/crear/SeccionEscolta.tsx`, `src/lib/navigation/screenMetadata.ts`, `tests/layout/screen-metadata.test.ts`, `CHANGELOG.md`

## 2026:12:30 14:45

**Resumen:** La bandeja de viajes muestra Cliente, Ruta, Fecha de servicio, Estado y Escolta, y la fila completa abre el detalle. Las columnas son una propuesta que Producto y Diseño (Max) aún validan; el orden sigue siendo el del servidor (más reciente primero). Sin cambio de roles ni rutas.
**Cambios:**

- **Contratos:** `@ai27-tech/contracts` sube a `0.1.0-tracer.61` (`ViajeResumen` trae `destinos` y `fecha_hora_servicio`). `pnpm-workspace.yaml` agrega `tracer.61` a `minimumReleaseAgeExclude`. El generador no renombró nada que use el panel.
- **`viajeVista`:** `ViajeVista` agrega `destinos` (nombres, en orden de paradas) y `fechaServicio`.
- **Columnas:** se quita la columna «Viaje» con el UUID (el id sigue en `/viajes/$id`) y quedan Cliente, Ruta, Fecha de servicio, Estado y Escolta. El tracto no entra. «Condiciones» sigue oculta.
- **Ruta:** `Origen → Destino final +n` con la lista completa en `title`; sin destinos, el destino es «—».
- **Fecha de servicio:** `formatearFechaHora` en `America/Mexico_City` (DEC-156); sin fecha, «Sin fecha».
- **Fila clicable:** `onRowClick` para el ratón y un `<Link>` en la celda Cliente para el teclado, con `stopPropagation`. Su nombre accesible es «Cliente, Ruta completa». Se quita la columna Acciones y el `style` en línea; el estilo usa tokens `--ui-*` en `filaViaje.module.css`. Se corrige el comentario de `filaViaje.tsx`.
- **Mocks:** el resumen simulado de viajes trae `destinos` y `fecha_hora_servicio`.
- **Sin cambio:** la paginación «Anterior / Página N / Siguiente», el vacío por filtro con «Limpiar filtro», el error bajo el filtro y las etiquetas del filtro ya cumplían. `Pagination variant="cursor"` no existe en `@ai27-tech/ui@0.3.0-beta.3`.
- **Pruebas:** `BandejaViajesColumnas.test.tsx` (encabezados, ruta con `+n` y sin destinos, fecha y «Sin fecha», nombre accesible del enlace, clic de fila y de enlace). Las pruebas de la bandeja buscan las filas por su ruta y no por el UUID. `e2e/viajes-jefe-operativo.spec.ts` y `e2e/solicitudes-y-catalogos.spec.ts` buscan las filas por su ruta.
  **Archivos modificados:**
- `package.json`
- `pnpm-lock.yaml`
- `pnpm-workspace.yaml`
- `src/features/viajes/viajeVista.ts`
- `src/features/viajes/filaViaje.tsx`
- `src/features/viajes/filaViaje.module.css`
- `src/features/viajes/BandejaViajes.tsx`
- `src/mocks/data.ts`
- `tests/viajes/BandejaViajesColumnas.test.tsx`
- `tests/viajes/BandejaViajes.test.tsx`
- `tests/viajes/BandejaViajesEstados.test.tsx`
- `tests/viajes/BandejaViajesRoles.test.tsx`
- `tests/viajes/bandejaSinDescarga.test.tsx`
- `tests/viajes/filaViaje.property.test.tsx`
- `e2e/viajes-jefe-operativo.spec.ts`
- `e2e/solicitudes-y-catalogos.spec.ts`
- `CHANGELOG.md`

## 2026:12:30 12:47

**Resumen:** Los formularios de los modales de viajes envían una sola vez, nombran la acción en el botón y dicen por qué un botón está deshabilitado. Los avisos de error duran 8 s y los de éxito 4 s, y el éxito de una transición nombra el estado nuevo. Los textos y duraciones son decisiones provisionales de Producto, pendientes del Lead. Sin cambio de contrato, roles ni rutas.
**Cambios:**

- **`FormActions`:** los botones de ETA, causa, fecha y hora, cierre, asignación y estadía pasan de una fila `Inline` a `FormActions align="end"`, dentro del `Form`. Cancelar sigue llamando a `cancelar` de `useDescartable` donde ya lo hacía.
- **Un solo envío:** ETA, causa y fecha y hora quitan el `onClick={handleConfirm}` del botón `submit`, que enviaba dos veces por clic (el clic y el `onSubmit`), y bloquean un segundo envío en curso con `useRef`, como `cierreForm`.
- **`causaForm`:** el error va en el `error` del `FormField` y queda enlazado al campo por `aria-describedby`; se quita el `<p>` manual.
- **Botones con la acción nombrada:** «Guardar ETA» («Guardando ETA...»), «Guardar fecha y hora» y «Registrar transición». «Confirmar cierre» (con «Cerrando...» al cargar), «Confirmar asignación» y «Abrir estadía» no cambian.
- **Motivo del botón deshabilitado** (patrón de `UnidadForm`, solo si no se está enviando): causa «Escribe la causa para continuar.», fecha y hora «Ingresa la fecha y la hora para continuar.», cierre «Selecciona un motivo de cierre.», asignación «Selecciona al menos una unidad.» (no aparece si no hay unidades disponibles) y `VehiculoForm` «No hay cambios por guardar.».
- **`AsignacionViaje`:** el modal usa `size="lg"`.
- **`useAvisos`:** la duración por defecto depende de la variante: `DURACION_AVISO_MS` (4000) para éxito y la nueva `DURACION_AVISO_ERROR_MS` (8000) para error. `opciones.duracionMs` sigue mandando.
- **Éxito de una transición:** «Estado del viaje actualizado: {estado}.» con `nombreEstado`, en `useTransicionViaje` y en `MenuAccionesViaje` del dashboard (que conserva `useAvisosDashboard`).
- **Pruebas:** `EnvioUnicoFormularios.test.tsx` (doble envío de ETA, causa y fecha y hora llama a `onConfirm` una vez; error de la causa en `aria-describedby`), `MotivoBotonDeshabilitado.test.tsx` (el motivo aparece con el botón deshabilitado y se va cuando deja de aplicar), y en `avisos.test.tsx` el error sigue visible a los 4 s y se cierra a los 8 s. Se actualizan los nombres de botón y el texto de éxito en `tecladoDialogosCriticos`, `FechaHoraFormFutura`, `FechaHoraYEta` y en `e2e/viajes-monitorista` y `e2e/viajes-jefe-operativo`.
  **Archivos modificados:** `src/features/viajes/detalle/etaForm.tsx`, `src/features/viajes/detalle/causaForm.tsx`, `src/features/viajes/detalle/fechaHoraForm.tsx`, `src/features/viajes/detalle/cierreForm.tsx`, `src/features/viajes/detalle/asignacionForm.tsx`, `src/features/viajes/detalle/AsignacionViaje.tsx`, `src/features/viajes/detalle/useTransicionViaje.ts`, `src/features/viajes/historico/EstadiaForm.tsx`, `src/features/catalogos/VehiculoForm.tsx`, `src/features/monitoreo/dashboard/MenuAccionesViaje.tsx`, `src/lib/avisos/useAvisos.ts`, `src/lib/avisos/index.ts`, `src/lib/avisos/avisos.test.tsx`, `tests/viajes/EnvioUnicoFormularios.test.tsx`, `tests/viajes/MotivoBotonDeshabilitado.test.tsx`, `tests/viajes/FechaHoraFormFutura.test.tsx`, `tests/viajes/FechaHoraYEta.test.tsx`, `tests/accesibilidad/tecladoDialogosCriticos.test.tsx`, `e2e/viajes-monitorista.spec.ts`, `e2e/viajes-jefe-operativo.spec.ts`, `CHANGELOG.md`

## 2026:12:30 12:51

**Resumen:** La confirmación de «Devolver conversación al pool» pone sus botones en el `footer` del `Modal`, como `DialogoTransferir` y los demás diálogos. Sin cambio de textos, contrato, roles ni rutas.
**Cambios:**

- **`PanelConversacion`:** «Cancelar» y «Devolver al pool» pasan del cuerpo del modal (un `Inline`) al `footer`. Se quita el import de `Inline`.
- **Sin cambio (pendiente de Producto):** el término «pool» (etiqueta, botón, título del modal y su botón se cambian juntos cuando Max lo defina) y los textos de `BannerEstado`.
- **Fuera de esta tarjeta:** filtros pool/mías/todas y hora relativa (el contrato no trae filtros ni la hora del último mensaje), nombre de quien atiende (DT-04) y el chat con `MessagePanel` (a la espera de comparar los componentes de `@ai27-tech/ui`). La altura a pantalla completa de `/conversaciones` ya estaba resuelta (`.paneles.sangrado`).
- **Pruebas:** `BandejaConversaciones.test.tsx`, «pide confirmación antes de devolver si hay un borrador sin enviar», cubre el modal; sin pruebas nuevas.
  **Archivos modificados:** `src/features/conversaciones/PanelConversacion.tsx`, `CHANGELOG.md`

## 2026:12:29 19:00

**Resumen:** Ninguna pantalla con datos sin enviar se pierde en silencio. Al salir de ella (cambio de ruta o cierre de la pestaña) se pide confirmar, y si la sesión se corta, el login dice que la información capturada no se envió. Mismo patrón que el portal del cliente (`pf-web-frontend-client`, PR #45). Sin borrador local: guardar datos de viajes en el navegador sigue pendiente de Producto y Seguridad. Sin cambio de contrato, roles ni rutas.
**Cambios:**

- **`lib/capturaPendiente`:** registro en memoria de las pantallas con captura (`useCapturaPendiente`, `hayCapturaPendiente`). No escribe nada en el navegador.
- **`GuardaCaptura`** (en la raíz): `useBlocker` con modal «¿Salir sin enviar?» y `beforeunload`. No bloquea si solo cambian los parámetros de búsqueda de la misma ruta ni si ya no hay sesión.
- **Pantallas registradas:** `CrearViaje`, ficha técnica (`useBorradorFicha` expone `hayCambios` y `descartar`; se descarta al guardar) y los formularios de causa, cierre, ETA y fecha/hora del detalle del viaje.
- **Aviso de sesión finalizada en un solo lugar:** `SessionContext` agrega `capturaPerdida` al navegar a `/login` y la ruta de login muestra «La información capturada no se envió»; se retira de la URL al mostrarse, así recargar no lo repite. `CrearViaje` deja su aviso propio, que el desmontaje impedía ver.
- **Cerrar un modal con datos escritos:** los formularios de causa, cierre, ETA y fecha/hora se desmontan al cerrar el modal, así que avisar solo al cambiar de ruta llegaba tarde. Nuevo `components/formularios/ModalDescartable` (con `descartable.ts` y el hook `useDescartable`): con datos sin enviar, la X, Esc, el clic afuera y «Cancelar» piden confirmar («Seguir editando» / «Descartar y cerrar»). La confirmación va dentro del mismo modal, sin apilar otro. Además de lo que declara el formulario, el modal compara los `input` y `textarea` del DOM contra su valor al abrir: `DateTimeInput` solo emite cuando fecha y hora están completas, así que escribir solo la fecha del ETA o de la fecha/hora no cambiaba el estado del formulario y no avisaba. Confirmar con éxito cierra sin preguntar. La ficha no lo usa: su borrador vive fuera del modal y no se pierde al cerrarlo.
- **Pruebas:** `tests/viajes/ModalDescartable.test.tsx` (sin datos, «Seguir editando», Esc y «Descartar y cerrar»). `tests/layout/GuardaCaptura.test.tsx` (modal, «Seguir aquí», «Salir y descartar», sin cambios, sin sesión). `e2e/session-cut.spec.ts` espera el aviso y la URL sin `motivo`.
- **Pendiente de definición:** si se conserva un borrador local (Producto y Seguridad); qué pantallas cuentan como «con captura» (se tomó la propuesta de la tarjeta). Los formularios de histórico (nota, incidencia, estadía) no se registran.
  **Archivos modificados:** `src/lib/capturaPendiente.ts`, `src/app/shell/GuardaCaptura.tsx`, `src/routes/__root.tsx`, `src/routes/(auth)/login.tsx`, `src/context/SessionContext.tsx`, `src/features/viajes/crear/CrearViaje.tsx`, `src/features/viajes/ficha/useBorradorFicha.ts`, `src/features/viajes/ficha/FichaSeccion.tsx`, `src/features/viajes/detalle/causaForm.tsx`, `src/features/viajes/detalle/cierreForm.tsx`, `src/features/viajes/detalle/etaForm.tsx`, `src/features/viajes/detalle/fechaHoraForm.tsx`, `src/features/viajes/detalle/AccionesViaje.tsx`, `src/features/viajes/detalle/CierreViajeModal.tsx`, `src/features/viajes/detalle/EtaViaje.tsx`, `src/features/viajes/detalle/FechaHoraViaje.tsx`, `src/components/formularios/ModalDescartable.tsx`, `src/components/formularios/descartable.ts`, `tests/viajes/ModalDescartable.test.tsx`, `tests/layout/GuardaCaptura.test.tsx`, `e2e/session-cut.spec.ts`, `CHANGELOG.md`

## 2026:12:29 15:38

**Resumen:** Panel de emergencias más ordenado: «Cerrar emergencia» del encabezado pasa a `danger`, los avisos de éxito usan `useAvisos` y se cierran solos, el resumen muestra la etiqueta del tipo de servicio y el error de resolución queda asociado a su campo. Sin cambio de roles, rutas ni contrato.
**Cambios:**

- **`EmergenciaShell`:** el botón «Cerrar emergencia» del encabezado pasa de `secondary` a `danger`. Los modales de confirmación no cambian.
- **`EmergenciaShell`:** el `Toast` suelto y el estado `aviso` se reemplazan por `useAvisos` y `ContenedorAvisos` (como `FichaSeccion` y `DetalleViaje`). Se conservan los títulos («Caso reclamado. Ya eres su responsable.», «Caso devuelto al pool.», «Emergencia resuelta.»), se quita el cuerpo «Los cambios ya están aplicados.» y el cierre automático es el de 4 s por defecto. Los errores siguen en `acciones.error`.
- **`ResumenEmergencia`:** «Tipo de servicio» usa `etiquetaTipoServicio` (`foraneo` se ve como «Foráneo») en lugar del código crudo.
- **`DialogoResolucion`:** el error de servidor va en el `error` del `FormField` «Nota de resolución», que queda referenciado por `aria-describedby` del textarea. Se quita el `Alert` separado. Sin validaciones ni mensajes nuevos.
- **Pruebas (`BandejaEmergencias.test.tsx`):** el aviso de éxito se cierra a los 4 s (timers falsos) y ya no muestra el cuerpo anterior; `foraneo` se ve como «Foráneo»; el error de resolución queda en el `aria-describedby` del textarea y la nota escrita se conserva; la lista conserva el orden del servidor (más antiguo primero).
- **Decisiones provisionales (pendientes del Lead):** maestro-detalle y notas en el panel quedan diferidos; la historia pierde «y graves» (solo antigüedad); «Cerrar» como `danger` en este panel lo cubre esta tarjeta y `SeccionEmergenciasViaje` queda fuera; los textos de los avisos los define Producto.
- **Brechas del contrato:** no hay prioridad o gravedad del caso, y los responsables solo traen el id (DEC-134).
  **Archivos modificados:** `src/features/emergencias/EmergenciaShell.tsx`, `src/features/emergencias/ResumenEmergencia.tsx`, `src/features/emergencias/DialogoResolucion.tsx`, `tests/emergencias/BandejaEmergencias.test.tsx`, `CHANGELOG.md`

## 2026:12:28 10:30

**Resumen:** El vacío de bitácora, incidencias y estadías del histórico repite la acción del encabezado para el rol que ya la tiene, igual que el vacío del Roster. Así el criterio «el vacío real ofrece la acción que corresponda al rol» queda igual en todas las pantallas. Sin cambio de roles, permisos, rutas ni contrato.
**Cambios:**

- **`BitacoraLista`, `IncidenciasLista`, `EstadiasTabla`:** reciben `accionVacio` (opcional) y la pasan a `EstadoVacio`.
- **`HistoricoViaje`:** pasa «Nueva nota», «Marcar incidencia» y «Abrir estadía» solo si el rol tiene la capacidad que habilita el botón del encabezado (`viaje.bitacora.registrar`, `viaje.incidencia.abrir`, `viaje.estadia.operar`). El Jefe Operativo, que solo lee, no ve ninguna. Abren el mismo modal que el encabezado.
- **Pruebas:** `HistoricoRoles.test.tsx` cubre las dos copias de cada acción para MON, SUP, COO y ADM, su ausencia para JO y que la del vacío abre el formulario. En `HistoricoViaje.test.tsx` y `e2e/viajes-monitorista.spec.ts`, seis selectores que buscaban un solo botón con el histórico vacío toman ahora el del encabezado (`getAllByRole(...)[0]`, `.first()`), porque hay dos.
- **Pendiente, en tarjetas aparte:** los textos del 403 y del 404 no cambian. `ExpedienteViaje` queda fuera de esta migración.
  **Archivos modificados:** `src/features/viajes/historico/HistoricoViaje.tsx`, `src/features/viajes/historico/bitacora/BitacoraLista.tsx`, `src/features/viajes/historico/incidencias/IncidenciasLista.tsx`, `src/features/viajes/historico/estadias/EstadiasTabla.tsx`, `tests/viajes/HistoricoRoles.test.tsx`, `tests/viajes/HistoricoViaje.test.tsx`, `e2e/viajes-monitorista.spec.ts`, `CHANGELOG.md`

## 2026:12:24 14:00

**Resumen:** Parte 2 de 2 de los estados de pantalla compartidos: detalle, ficha técnica, histórico y roster dejan sus copias locales y usan `src/components/estados/`. Sin cambio de roles, rutas ni contrato.
**Cambios:**

- **`DetalleViaje`, `FichaTecnicaViaje`, `HistoricoViaje`:** error, sin permiso, no encontrado y vacío salen de los componentes compartidos. `detalle/estadosDetalle.tsx` y `ficha/estadosPantalla.tsx` conservan solo su esqueleto de carga (ahora dentro de `EstadoCarga`) y la delegación de sesión; `historico/estadosPantalla.tsx` conserva solo la delegación.
- **Cambio visual del 404 de un viaje:** el detalle pasa de tarjeta sin variante a `outlined`; la ficha y el histórico pasan de `EmptyState size="sm"` al tamaño por defecto.
- **404 de un viaje:** nuevo `features/viajes/ViajeNoEncontrado` (un solo texto para las tres pantallas; cada una pasa un botón «Volver a viajes» de la librería, `Button` secundario, que el detalle y el histórico no tenían como botón). El 404 ya no ofrece Reintentar.
- **Falla del servidor o de red:** el error conserva Reintentar y su texto propio por pantalla; un 4xx distinto de 404 no lo ofrece.
- **Sin permiso:** el 403 usa `SinPermiso` compartido (`role="alert"`, con título «Sin permiso»), con «Volver al detalle» en la ficha. Cambia la presentación: antes era un `Alert` sin título.
- **Secciones del histórico (bitácora, incidencias, estadías) y `Roster`:** carga con `EstadoCarga` (`role="status"`), error con `EstadoError` (conserva Reintentar también ante un 404 de listado) y vacío con `EstadoVacio`.
- **`Roster`:** el aviso de quien no tiene acceso (rol sin `roster.ver`) usa `SinPermiso` en lugar de un `Alert`. El vacío «El roster no tiene unidades.» ofrece «Nueva unidad» si el rol tiene `roster.unidad.editar` (Jefe Operativo y Administrador, DEC-142); el roster no tiene filtro, así que no aplica «Limpiar filtro».
- **Componentes:** `EstadoVacio` acepta `compacto`; `TarjetaEstado` enmarca los estados de pantalla completa.
- **Pruebas:** `EstadosPantallaViajes.test.tsx` cubre carga, error, 404 y 403 de la ficha; y el 404 de un listado del histórico (bitácora, estadías, incidencias), que conserva Reintentar; `Roster.test.tsx` cubre el aviso de sin acceso y la acción del vacío. `SinSenalDetalle.test.tsx` cambia un selector: `SinPermiso` agrega un título, así que ya no hay un solo `heading`.
- **Alcance respecto de la Parte 1:** la entrada de la Parte 1 decía que esta parte migraba `ExpedienteViaje`. No se migra: su estado de pantalla (sin permiso) ya usa `SinPermiso`, y los mensajes de sus líneas ~97-106 son errores de la acción de descargar, no del estado de la pantalla.
- **Sin cambio:** la delegación de sesión de cada pantalla (detalle a `/viajes`, ficha a la ficha, histórico solo un aviso); se unifica en una tarjeta aparte. Los errores de modales y formularios y `ClientesMonitoristas` también van aparte.
  **Archivos modificados:**
- `src/components/estados/EstadoVacio.tsx`
- `src/components/estados/index.ts`
- `src/components/estados/TarjetaEstado.tsx`
- `src/features/roster/Roster.tsx`
- `src/features/viajes/detalle/DetalleViaje.tsx`
- `src/features/viajes/detalle/estadosDetalle.tsx`
- `src/features/viajes/ficha/estadosPantalla.tsx`
- `src/features/viajes/ficha/FichaTecnicaViaje.tsx`
- `src/features/viajes/historico/bitacora/BitacoraLista.tsx`
- `src/features/viajes/historico/CargaBloques.tsx`
- `src/features/viajes/historico/estadias/EstadiasTabla.tsx`
- `src/features/viajes/historico/estadosPantalla.tsx`
- `src/features/viajes/historico/HistoricoViaje.tsx`
- `src/features/viajes/historico/incidencias/IncidenciasLista.tsx`
- `src/features/viajes/ViajeNoEncontrado.tsx`
- `tests/roster/Roster.test.tsx`
- `tests/viajes/EstadosPantallaViajes.test.tsx`
- `tests/viajes/SinSenalDetalle.test.tsx`
- `tests/viajes/DetalleViajeRoles.test.tsx`
- `CHANGELOG.md`

## 2026:12:24 12:00

**Resumen:** Estados de pantalla compartidos (carga, vacío, error, sin permiso y no encontrado) y su primer uso en la bandeja de viajes. Parte 1 de 2 de la tarjeta; la Parte 2 migra detalle, ficha, histórico, expediente y roster.
**Cambios:**

- **`src/components/estados/`:** `EstadoCarga` (`role="status"`), `EstadoVacio`, `EstadoError` (`role="alert"`), `NoEncontrado` (`role="status"`) y `SinPermiso`, que reexporta el de `components/permisos`.
- **`EstadoError`:** distingue 404 (muestra `NoEncontrado`, sin Reintentar; en un listado, con `coleccion`, el 404 es falla del listado y conserva Reintentar), red (agrega «Revisa tu conexión.») y falla del servidor. «Reintentar» solo aparece en red y servidor; un 400, 409 u otro 4xx no lo ofrece. `BloqueError.onReintentar` pasa a ser opcional.
- **`BandejaViajes`:** el error y el 403 ya no reemplazan la página; el encabezado y el filtro siguen visibles. El vacío con filtro activo muestra «Sin resultados» con «Limpiar filtro», y sin filtro conserva «Sin viajes» (con «Crear viaje» si el rol puede). Con filtro activo ya no se consulta el alcance propio.
- **Pruebas:** `EstadosCompartidos.test.tsx` y `BandejaViajesEstados.test.tsx`.
- **Sin cambio:** textos de error y de permiso de la bandeja, rutas, roles y contrato.
  **Archivos modificados:**
- `src/components/estados/EstadoCarga.tsx`
- `src/components/estados/EstadoVacio.tsx`
- `src/components/estados/EstadoError.tsx`
- `src/components/estados/NoEncontrado.tsx`
- `src/components/estados/index.ts`
- `src/components/feedback/BloqueError.tsx`
- `src/features/viajes/BandejaViajes.tsx`
- `tests/feedback/EstadosCompartidos.test.tsx`
- `tests/viajes/BandejaViajesEstados.test.tsx`
- `CHANGELOG.md`

## 2026:12:22 12:45

**Resumen:** El detalle del viaje muestra el nombre del cliente, no su identificador, con el mismo criterio que la bandeja (DEC-184).
**Cambios:**

- **Contratos:** `@ai27-tech/contracts` sube a `0.1.0-tracer.57` (`ViajeInterno.cliente` opcional). `pnpm-workspace.yaml` agrega `tracer.57` a `minimumReleaseAgeExclude`, como los pins anteriores.
- **`DetalleViaje`:** «Cliente» muestra `cliente.nombre`; si falta, `cliente.id`; sin `cliente`, `cliente_id` y, sin ninguno, «—». Ya no depende del catálogo en caché, que solo usa la asignación. El detalle no pide `/clientes`.
- **Respuestas de escritura:** `transicionarViaje`, `fijarEta` y `completarFechaHora` omiten `cliente`. El panel no las usa para reemplazar el detalle (solo invalida la lectura), así que el nombre no se pierde.
- **Mocks:** `GET /viajes/{id}/detalle` devuelve `cliente` (con nombre, sin nombre en `CLI-9999`, y ausente si el viaje no tiene `cliente_id`); las respuestas de escritura lo omiten, como el BFF.
- **Pruebas:** `DetalleViajeCliente.test.tsx` cubre cliente con nombre, sin nombre y sin cliente.
- **Dependencia de orden:** el BFF aún no llena `cliente` (`pf-svc-bff` #145 espera este pin). Mientras tanto el detalle muestra `cliente_id`, como antes.
  **Archivos modificados:** `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `src/features/viajes/detalle/DetalleViaje.tsx`, `src/mocks/data.ts`, `src/mocks/handlers.ts`, `tests/viajes/DetalleViajeCliente.test.tsx`, `CHANGELOG.md`

## 2026:12:21 19:30

**Resumen:** `DetalleViaje.tsx` (975 líneas) se divide en secciones con una sola responsabilidad y sus avisos usan `src/lib/avisos/`. Sin cambio de comportamiento, roles, permisos, rutas, textos ni contrato.
**Cambios:**

- **`detalle/`:** `DetalleViaje.tsx` queda en 286 líneas como composición. Se extraen `AccionesViaje` + `useTransicionViaje` (incluye `causaPendiente`), `EtaViaje` + `useEtaViaje`, `FechaHoraViaje` + `useFechaHoraViaje`, `CierreViajeModal` + `useCierreViaje`, `AsignacionViaje` + `useAsignacionViaje`, `AvisosViaje`, `RutaViaje`, `estadosDetalle` y `useAvisarFalloAccion` (el 403 y el 404 comunes a toda acción).
- **Avisos:** los toasts del detalle usan `useAvisos` y `ContenedorAvisos`. Mismo texto y 4 s de cierre; el cierre lo programa `Toast` (`duration`) y se cancela al desmontar, en lugar de un `setTimeout` suelto.
- **Pruebas:** `DetalleViajeAvisos.test.tsx` fija el orden de los avisos (INCIDENCIA, SIN_SENAL, canal caído, emergencias, activación) y pasa antes y después de la división. Los tests existentes no cambiaron.
- El estado del modal de asignación se queda en `DetalleViaje` porque `useDetalleViaje` lo usa para habilitar la lectura del roster. `AccesosViaje` no se crea: el detalle no tiene accesos a ficha, histórico y expediente; viven en `ViajeShell`.
- El modal de cierre se llama `CierreViajeModal` porque `CierreViaje.tsx` chocaría por mayúsculas con `cierreViaje.ts`.
- Ningún archivo de `detalle/`, `historico/` ni `src/lib/avisos/` supera 400 líneas (el mayor es `useDetalleViaje.ts`, 328, sin cambios).
  **Archivos modificados:** `src/features/viajes/detalle/*`, `tests/viajes/DetalleViajeAvisos.test.tsx`, `.kiro/specs/viajes-secciones-y-avisos/*`, `CHANGELOG.md`

## 2026:12:21 18:00

**Resumen:** El expediente del viaje, para un rol sin `monitoreo.consultar` (p. ej. Jefe Operativo), muestra un aviso de acceso no disponible con el botón «Volver al viaje». Sin cambio para los roles con capacidad.
**Cambios:**

- **`SinPermiso`:** acepta una `accion` opcional. **`RequiereCapacidad`:** acepta `sinPermiso` opcional; sin él conserva el aviso genérico.
- **`ExpedienteViaje`:** muestra «Expediente no disponible. Tu rol no tiene acceso al expediente de este viaje.» con «Volver al viaje». La ruta `expediente.tsx` deja de repetir la guarda.
- **Pruebas:** `ExpedienteRoles.test.tsx`, `ExpedienteViaje.test.tsx` y `acciones-por-rol.spec.ts` esperan el aviso y el botón.
  **Archivos modificados:** `src/components/permisos/*`, `src/features/viajes/expediente/*`, `src/routes/_private/viajes/$id/expediente.tsx`, `tests/viajes/Expediente*.test.tsx`, `e2e/acciones-por-rol.spec.ts`, `CHANGELOG.md`

## 2026:12:18 17:30

**Resumen:** `CrearViaje.tsx` (677 líneas) y `FichaTecnicaViaje.tsx` (617) se dividen en secciones con una sola responsabilidad, y sus avisos usan `src/lib/avisos/`. Sin cambio de comportamiento, roles, permisos, rutas, textos ni contrato.
**Cambios:**

- **`crear/`:** `CrearViaje.tsx` queda en 284 líneas como composición. Se extraen `SeccionRuta` + `useRutaViaje`, `SeccionServicioEscolta` + `useServicioEscolta`, `SeccionProgramacion` + `useProgramacion`, `RosterUnidades`, `ResultadoCreacion` y `AccesoNoAutorizado`.
- **`ficha/`:** `FichaTecnicaViaje.tsx` queda en 98 líneas como composición. Se extraen `estadosPantalla`, `DatosViaje`, `EscoltaFicha`, `FichaConfirmada`, `FichaSeccion`, `useBorradorFicha` y `textoSecundario`.
- **Avisos:** los avisos de guardado de la ficha usan `useAvisos` y `ContenedorAvisos`. El aviso de `403` de `CrearViaje` conserva su estado booleano (un solo aviso que se enciende o se apaga) y se pinta con `ContenedorAvisos`. Mismo texto y 4 s de cierre. Diferencia menor en la ficha: el cierre lo programa `Toast` (`duration`) y se cancela al desmontar, en lugar de un `setTimeout` suelto. Ambas pantallas pintan ahora un `ToastContainer` siempre presente, aunque vacío, como el histórico.
- Ningún archivo de `crear/` ni `ficha/` supera 400 líneas (el mayor es `FichaEditor.tsx`, 366, sin cambios). Los tests existentes no cambiaron.
  **Archivos modificados:** `src/features/viajes/crear/*`, `src/features/viajes/ficha/*`, `CHANGELOG.md`

## 2026:12:18 12:20

**Resumen:** El typecheck revisa `e2e/` con su propio `tsconfig.e2e.json`, de modo que un tipo roto en una prueba e2e falla `pnpm typecheck` y el CI.
**Cambios:**

- **`tsconfig.e2e.json`:** nuevo, con `include: ["e2e"]`, tipos de Node y de Playwright y `noUncheckedIndexedAccess`. Referenciado desde `tsconfig.json`.
- **`tsconfig.node.json`:** deja de incluir `e2e`.
- Los e2e existentes pasan el typecheck sin cambios; no se modificó lo que prueban.
  **Archivos modificados:** `tsconfig.e2e.json`, `tsconfig.json`, `tsconfig.node.json`, `CHANGELOG.md`

## 2026:12:17 22:00

**Resumen:** Aviso «Sin conexión con el proveedor» dentro del detalle del viaje (E2-T15, DEC-170). Cuando el backend reporta `canal.estado = caido`, el detalle muestra el aviso con la hora de `desde` en `America/Mexico_City`, aparte de la condición «Sin señal».
**Cambios:**

- **Contratos:** `@ai27-tech/contracts` sube a `0.1.0-tracer.56` (campo `canal` en `ViajeDetalle`).
- **`canalSenal.ts`:** `avisoCanalCaido` solo devuelve aviso con `caido`; `normal`, ausente o un estado desconocido no muestran nada. Sin `desde` el aviso sale sin hora.
- **`useDetalleViaje`, `DetalleViaje`:** expone `canal` desde la lectura del detalle y pinta un `Alert` de advertencia con icono. Las respuestas de transición, `fijarEta` y `completarFechaHora` solo invalidan la consulta, así que no borran el aviso. No hay botón de cierre; se retira cuando el detalle ya no trae `caido`.
- **Mocks:** `src/mocks/canalSenal.ts` con las cinco variantes; `VJ-1006` queda con el canal caído.
- **Pruebas:** `tests/viajes/CanalSenalDetalle.test.tsx`.
  **Archivos modificados:** `package.json`, `pnpm-lock.yaml`, `src/lib/contracts/viajeDetalle.ts`, `src/features/viajes/detalle/canalSenal.ts`, `src/features/viajes/detalle/useDetalleViaje.ts`, `src/features/viajes/detalle/DetalleViaje.tsx`, `src/mocks/canalSenal.ts`, `src/mocks/almacen-viajes.ts`, `tests/viajes/CanalSenalDetalle.test.tsx`, `CHANGELOG.md`

## 2026:12:17 21:00

**Resumen:** Tercera revisión del PR #63. cargarMas de la bandeja de conversaciones ya no pisa el delta de un sondeo que terminó mientras la página estaba en vuelo, y abrir o resolver una incidencia o estadía deja de releer todo el viaje.
**Cambios:**

- **`useTrabajoBandeja`:** `cargarMas` escribe con `setQueryData` funcional (mezcla contra la caché vigente) y la `revision` no retrocede.
- **`invalidarViaje`:** nueva opción `soloDetalle` (invalidación exacta de `['viaje', id]`); `useHistoricoViaje` la usa tras abrir o resolver incidencias y abrir o cerrar estadías, que ya invalidan sus propias listas. Bitácora, posiciones, escolta y evidencias no se releen.
- **Pruebas:** caso nuevo en `tests/conversaciones/carreraSondeo.test.tsx` y `tests/viajes/invalidarViaje.test.ts`.
  **Archivos modificados:** `src/features/conversaciones/useTrabajoBandeja.ts`, `src/features/viajes/claves.ts`, `src/features/viajes/historico/useHistoricoViaje.ts`, `tests/conversaciones/carreraSondeo.test.tsx`, `tests/viajes/invalidarViaje.test.ts`, `CHANGELOG.md`

## 2026:12:17 20:00

**Resumen:** Segunda revisión del PR #63. El sondeo incremental de conversaciones ya no pisa una página cargada mientras el ciclo estaba en vuelo.
**Cambios:**

- **`useTrabajoBandeja`, `useConversacion`:** el `queryFn` del sondeo relee la caché después de los `await` y mezcla el delta contra ella, no contra la foto tomada al inicio. Se conservan la página de `cargarMas` y la de `cargarAnteriores` (con su `hayMensajesAnteriores`), como hacía la mezcla funcional de la base.
- **Pruebas:** `tests/conversaciones/carreraSondeo.test.tsx` deja el sondeo en vuelo, carga una página y comprueba que ambas sobreviven.
  **Archivos modificados:** `src/features/conversaciones/useTrabajoBandeja.ts`, `src/features/conversaciones/useConversacion.ts`, `tests/conversaciones/carreraSondeo.test.tsx`, `CHANGELOG.md`

## 2026:12:17 19:00

**Resumen:** Revisión del PR #63. Se corrige un ciclo de recargas al activar una emergencia y el error de paginación que sobrevivía a una lectura exitosa.
**Cambios:**

- **`useEmergenciasViaje`:** `recargar` depende de `query.refetch` (estable) y no del objeto `query`; deja de cambiar en cada render y de encadenar peticiones en `SeccionEmergenciasViaje`.
- **`useTrabajoBandeja`, `useBandejaEmergencias`, `useCasoEmergencia`, `useConversacion`:** el error de «cargar más» o de historial guarda la lectura (`dataUpdatedAt`) en que ocurrió y se descarta cuando llega una lectura nueva.
- **Pruebas:** `tests/emergencias/recargarEstable.test.tsx` y `tests/conversaciones/errorPaginacion.test.tsx`.
  **Archivos modificados:** `src/features/emergencias/activacion/useEmergenciasViaje.ts`, `src/features/conversaciones/useTrabajoBandeja.ts`, `src/features/conversaciones/useConversacion.ts`, `src/features/emergencias/useBandejaEmergencias.ts`, `src/features/emergencias/useCasoEmergencia.ts`, `tests/emergencias/recargarEstable.test.tsx`, `tests/conversaciones/errorPaginacion.test.tsx`, `CHANGELOG.md`

## 2026:12:17 10:00

**Resumen:** Estado de servidor unificado con React Query (tarjeta «Estado de servidor: unificar conversaciones, emergencias y viajes con React Query»). Conversaciones y emergencias dejan `fetch` + `useState` + `useEffect`; viajes ya usaba React Query y ahora invalida de forma cruzada.
**Cambios:**

- **`src/app/providers.tsx`, `src/lib/constants.ts`:** `staleTime` global de 5 s (`CONSULTA_STALE_TIME_MS`); el sondeo y las invalidaciones lo ignoran.
- **Conversaciones:** `useTrabajoBandeja` y `useConversacion` usan `useQuery` con `refetchInterval`. El sondeo incremental (`revision`, `despuesDe`) mezcla el delta con la caché. Las acciones refrescan la conversación e invalidan las bandejas. Se elimina `actualizacion.ts` y dos `eslint-disable`. `BandejaConversaciones` navega con `navigate({ to, search })` tipado, sin `as unknown as`.
- **Emergencias:** `useBandejaEmergencias`, `useCasoEmergencia` y `useEmergenciasViaje` usan `useQuery` (`refetchInterval` en bandeja y caso). Activar, reclamar, devolver, resolver, cerrar y anotar invalidan `['emergencias']`. Se elimina `actualizacion.ts` y tres `eslint-disable` (incluido el de `SeccionEmergenciasViaje`, que ajusta el estado durante el render).
- **Viajes:** `claves.ts` con `invalidarViaje`. Transición y cierre refrescan detalle, listado y emergencias; asignar también el roster; incidencias y estadías, detalle y listado; crear viaje relee el listado.
- **Pruebas:** se elimina el test del polling propio; `BandejaConversaciones.test.tsx` dispara el sondeo con `refetchQueries`; nuevo `tests/helpers/renderConQuery.tsx` para las pruebas de emergencias.
  **Archivos modificados:** `src/app/providers.tsx`, `src/lib/constants.ts`, `src/features/conversaciones/*`, `src/features/emergencias/*`, `src/features/viajes/claves.ts`, `src/features/viajes/detalle/useDetalleViaje.ts`, `src/features/viajes/historico/useHistoricoViaje.ts`, `src/features/viajes/crear/useCrearViaje.ts`, `tests/conversaciones/*`, `tests/emergencias/*`, `tests/helpers/renderConQuery.tsx`, `CHANGELOG.md`

## 2026:12:17 08:00

**Resumen:** Rediseño visual del panel de mensajería interno (`/conversaciones` y la vista de conversaciones de solicitudes). Solo presentación: no cambia el comportamiento, los textos ni los roles.
**Cambios:**

- **`conversaciones.module.css`:** lista y conversación pegadas, sin espacio entre ellas, con esquinas poco redondeadas y una línea fina entre las dos, sobre fondo gris; filas de la lista planas, sin tarjeta ni borde, con la elegida en azul tenue (el primario al 18 %, el mismo de las pestañas del dashboard) y el hover en el mismo azul al 10 %; cabecera blanca con sombra suave; mensajes sobre fondo gris con burbuja gris del cliente (izquierda, el color de siempre) y del equipo en color primario (derecha); compositor como tarjeta. Proporción de columnas 1:2. Todo con tokens `--ui-*`, así que sigue el tema claro y oscuro.
- **`ListaTrabajo.tsx`:** cada fila lleva un ícono de usuario (decorativo) y agrupa el nombre con su tag, que ahora es más chico (tokens del `Badge`).
- **Título de la lista:** el de `/conversaciones` pasa de «Bandeja de conversaciones» a «Conversaciones» y el contador queda junto al título. El título de la vista de solicitudes no cambia. `e2e/inicio-y-menu-por-rol.spec.ts` espera el título nuevo.
- **Cabecera de la conversación:** las acciones (Reclamar, Devolver al pool, Transferir, Marcar atendida) pasan a la esquina superior derecha, y el banner de estado y los errores quedan dentro de la cabecera, no en una franja aparte. `CabeceraConversacion` recibe los avisos como `children`.
- **Sin texto repetido:** el banner ya no repite «La conversación está en el pool.» ni «…reclamada por otra persona.», porque la etiqueta de la cabecera («En el pool», «Otra persona») lo dice. Se conserva el de solo lectura y la marca de vista desactualizada. Las pruebas y `e2e/conversaciones.spec.ts` leen la etiqueta.
- **«Actualizado» junto al viaje:** la hora de actualización pasa a la línea del viaje en la cabecera (`CabeceraConversacion` recibe `actualizadoEn`), y el contenedor de avisos no se pinta si no hay nada que avisar.
- **Todo el espacio disponible:** `/conversaciones` ya no tiene margen, esquinas ni sombra alrededor. Ocupa el alto completo (la altura ya no descuenta una barra superior que no existe) y `AppShell.tsx` no limita su ancho a 90 rem en esa ruta.
  **Archivos modificados:** `src/features/conversaciones/` (`conversaciones.module.css`, `ListaTrabajo.tsx`, `BandejaConversaciones.tsx`), `src/components/layout/AppShell.tsx`, `e2e/inicio-y-menu-por-rol.spec.ts`, `CHANGELOG.md`

## 2026:12:16 17:40

**Resumen:** Revisión del PR #61. Se registra la deuda del peer de eslint y la prueba de fecha y hora usa el título real del diálogo.
**Cambios:**

- **`docs/DEUDA-TECNICA.md`:** nueva entrada: `eslint-plugin-jsx-a11y@6.10.2` declara peer `eslint` hasta 9 y el repo usa 10.10.0; se actualiza cuando el plugin lo soporte.
- **`tests/accesibilidad/tecladoDialogosCriticos.test.tsx`:** el diálogo de fecha y hora se monta con el título de producción («Completar fecha y hora del servicio»).
  **Archivos modificados:** `docs/DEUDA-TECNICA.md`, `tests/accesibilidad/tecladoDialogosCriticos.test.tsx`, `CHANGELOG.md`

## 2026:12:16 17:15

**Resumen:** Accesibilidad de los diálogos del panel y lint `jsx-a11y` (tarjeta «Accesibilidad: diálogos con foco y teclado, y lint jsx-a11y»). Los diálogos ya usan `Modal` de `@ai27-tech/ui`, que da foco al abrir, trampa de foco, cierre con Escape y retorno del foco; se agregan pruebas de teclado para los críticos y se corrigen los errores que no se anunciaban.
**Cambios:**

- **Lint:** `eslint-plugin-jsx-a11y@6.10.2` con `flatConfigs.recommended` sobre `src/**/*.tsx`. Declara `eslint` hasta la 9 como peer; con la 10 funciona y el lint pasa.
- **ETA y fecha y hora del servicio:** el error se pasa por `FormField` (`error`) en lugar de un `<p>` suelto, así queda enlazado al campo con `aria-describedby` y se anuncia con `role="alert"`.
- **Bitácora:** la región con scroll conserva `tabIndex={0}` para desplazarla con teclado (WCAG 2.1.1); la regla `no-noninteractive-tabindex` se desactiva solo en esa línea.
- **Login (decisión de Producto):** se quita el enlace «¿Olvidaste tu contraseña?» (`href="#"`) hasta que exista el flujo de recuperación.
- **Pruebas:** `tests/accesibilidad/tecladoDialogosCriticos.test.tsx` cubre resolución de emergencia, revocación de sesiones, cierre de viaje, ETA, fecha y hora y asignación: foco al abrir, Tab y Mayús+Tab dentro del diálogo, Escape, retorno del foco, etiqueta del campo y error anunciado.
  **Archivos modificados:** `eslint.config.js`, `package.json`, `pnpm-lock.yaml`, `src/features/viajes/detalle/etaForm.tsx`, `src/features/viajes/detalle/fechaHoraForm.tsx`, `src/features/viajes/historico/bitacora/BitacoraLista.tsx`, `src/features/sesion/LoginForm.tsx`, `tests/accesibilidad/tecladoDialogosCriticos.test.tsx`, `CHANGELOG.md`

## 2026:12:16 15:00

**Resumen:** Dos hallazgos menores de la segunda revisión del PR #60. Una falla al leer el alcance ya no se muestra como «sin viajes», y los avisos de posición del mapa se calculan sobre todos los viajes.
**Cambios:**

- **`MensajeVacio`:** si falla la lectura del alcance, muestra «No se pudo revisar tus clientes asignados.» con «Reintentar» (`BloqueError`), en lugar de «Sin viajes para mostrar.».
- **`avisosPosiciones.ts` (nuevo):** calcula los avisos de posición sobre todos los viajes, sin los 403. Un viaje degradado y otro con fallo duro dan un aviso cada uno; antes solo contaba el primer error. `DashboardMonitoreo` pinta un `Alert` por aviso. Los textos no cambian.
- **Pruebas:** `avisosPosiciones.test.ts` (sin errores, solo 403, degradado con y sin lectura previa, y errores mixtos en los dos órdenes) y, en `DashboardMonitoreo.test.tsx`, la falla del alcance con reintento.
  **Verificación:** `tsc --build --force`, `eslint --max-warnings=0` y `prettier --check` sin errores. `vitest`: 161 archivos, 2240 pruebas y 1 `todo`. `playwright e2e/dashboard-y-expediente.spec.ts`: 3 de 3.
  **Archivos modificados:**
- `src/features/monitoreo/dashboard/` (`MensajeVacio.tsx`, `DashboardMonitoreo.tsx`, `avisosPosiciones.ts`)
- `tests/viajes/` (`avisosPosiciones.test.ts`, `DashboardMonitoreo.test.tsx`), `CHANGELOG.md`

## 2026:12:16 13:30

**Resumen:** Revisión del PR #59. `POST /viajes/:id/transiciones` del mock responde 401 sin token aunque el cuerpo esté vacío o sea JSON inválido.
**Cambios:**

- **`src/mocks/handlers.ts`:** el handler lee el cuerpo con `leerCuerpo` (tolerante) antes de la guarda, porque la capacidad depende de `a_estado`. Antes `request.json()` lanzaba `SyntaxError` y no se llegaba al 401.
- **`tests/mocks/erroresBff.test.ts`:** pruebas de 401 sin token con cuerpo vacío y con JSON inválido.
  **Archivos modificados:** `src/mocks/handlers.ts`, `tests/mocks/erroresBff.test.ts`, `CHANGELOG.md`

## 2026:12:16 13:00

**Resumen:** Ajustes de la revisión del PR #60. El mapa base vuelve al INEGI por defecto, la ficha compacta del mapa muestra la dirección, y las lecturas por viaje y los estilos propios quedan enlazados a sus tarjetas. Reemplaza la entrada de OpenStreetMap por defecto (12:30), que el Lead no aprobó.
**Cambios:**

- **Mapa base (decisión del Lead):** INEGI por defecto; OpenStreetMap solo para pruebas o con un proveedor autorizado, por `VITE_MAPA_BASE_*`. `configMapaBase.ts`, `MapaPosiciones.tsx`, `configMapaBase.test.ts` y `.env.example` vuelven a como estaban antes de la entrada de las 12:30. `MapaPosiciones.test.tsx` espera el WMS del INEGI y sigue borrando `VITE_MAPA_BASE_*` durante la prueba, así que ya no depende del `.env.local` de cada quien.
- **Dirección en la ficha compacta (decisión del Lead):** `marcasMapa.ts` pasa la `direccion` como `nota` de la ficha en línea; `MapaPosiciones` la pinta debajo de la línea, escapada, con ancho máximo de 18 rem. Sin dirección no se agrega nada.
- **Lecturas por viaje (decisión del Lead):** se acepta el costo 2N temporal. `usePosicionesViajes` lleva un `TODO(flota)` enlazado a la tarjeta [Contrato] de la lectura de flota (https://trello.com/c/RGBzHpdh).
- **Posición vieja o ausente (decisión del Lead):** se confirma el comportamiento actual, sin cambios.
- **Estilos propios:** `globals.css` marca como `BRECHA-UI` el bloque del dashboard (vidrio con colores fijos y selectores `_footer_` y `_badge_`) y lo enlaza a la tarjeta [Librería] (https://trello.com/c/Y8K0l7pi).
- **Pruebas:** dirección en la ficha compacta solo si viene, y nota escapada en el HTML del marcador.
  **Archivos modificados:**
- `src/features/viajes/posiciones/` (`configMapaBase.ts`, `MapaPosiciones.tsx`, `usePosicionesViajes.ts`), `src/features/monitoreo/dashboard/marcasMapa.ts`, `src/styles/globals.css`
- `tests/viajes/` (`configMapaBase.test.ts`, `MapaPosiciones.test.tsx`, `marcasMapa.test.ts`), `CHANGELOG.md`

## 2026:12:16 12:30

**Resumen:** Revisión del PR #59. `GET /gps` del modo mock exige token y rol, y se cubren con 401 las rutas de conversaciones y emergencias que faltaban.
**Cambios:**

- **`src/lib/permisos/capacidades.ts`:** capacidad `gps.listar` (JO, MON, SUP, COO, REA y ADM; ejecutivo y cotizacion reciben 403 según `bff.yaml` `listarGps`, DEC-158 #1).
- **`src/mocks/handlers.ts`:** `GET /gps` responde 401 sin token válido y 403 sin la capacidad.
- **`src/mocks/alcance.ts`:** el encabezado ya no dice que un token no decodificable pasa sin restricción.
- **`tests/mocks/erroresBff.test.ts`:** 401 de `GET /gps`, `GET /bandeja/trabajo`, `DELETE /conversaciones/:id/reclamos/:rid`, `DELETE /panel/emergencias/:eid/reclamos/:rid`, `POST /panel/viajes/:id/emergencias` y `POST /panel/viajes/:id/emergencias/:eid/notas`; 403 y 200 de `GET /gps`.
- **`src/lib/permisos/permisos.test.ts`:** fila de `gps.listar`.
  **Verificación:** `tsc --noEmit` y `vitest run` sin errores (158 archivos, 2273 pruebas).
  **Archivos modificados:** `src/lib/permisos/capacidades.ts`, `permisos.test.ts`, `src/mocks/handlers.ts`, `alcance.ts`, `tests/mocks/erroresBff.test.ts`, `CHANGELOG.md`

## 2026:12:16 11:30

**Resumen:** Rediseño del dashboard de monitoreo. El mapa ocupa toda el área de contenido y el resto flota sobre él: lista de viajes, detalle, histórico, ruta y menú de acciones. Cada viaje en curso tiene su punto en el mapa, ligado a su número. Solo datos que la plataforma ya entrega. Sustituye la entrada «parte 1» de este rediseño.
**Cambios:**

- **Mapa (`MapaPosiciones`):** `DashboardMonitoreo` pinta la escolta de cada viaje en curso del reporte. El punto lleva el número del viaje si la unidad está en su escolta, y el de la unidad si no. Un clic en el punto abre ese viaje. Solo el viaje abierto muestra la ficha completa, con botón para plegarla; los demás muestran una línea. `construirMarcas` (`marcasMapa.ts`) arma las marcas. La ficha se pliega o se muestra con un botón de icono y el encuadre deja libre la zona que tapan los paneles.
- **Lecturas:** `usePosicionesViajes` hace una lectura de posiciones y una de escolta por viaje en curso, con las mismas claves de caché que `usePosicionesViaje`. Un 403 o 404 invalida solo ese viaje; un 503 o error degradado conserva la última lectura como «última posición conocida». Mientras el contrato no tenga lectura de flota (`.scratch/feat-dashboard-redesign/brief-endpoint-flota.md`), son N lecturas desde el navegador.
- **Lista flotante (`TarjetaViajes`):** viajes del reporte con búsqueda por número de viaje y los filtros Estado y Creado (`FiltrosDashboard`), paginación y un botón para ocultarla. El filtro por cliente y el enlace «Ver todos los viajes» ya no existen en el diseño. Con el reporte vacío, `MensajeVacio` distingue «sin clientes asignados» de «sin viajes» (DEC-149 #24).
- **Cabecera:** título con el indicador de frescura del reporte (`IndicadorFrescura`) y, a la derecha, los KPIs (`FilaKpis`) o, con un viaje abierto, el menú de acciones (`MenuAccionesViaje`).
- **Viaje abierto:** panel inferior con el detalle (`PanelDetalleViaje`, con los avisos «Sin señal» y «No se pudo actualizar»), y panel derecho con el histórico (`PanelHistoricoViaje`, pestañas con color) y la ruta (`PanelRutaViaje`). La bitácora usa `RegistroLista`.
- **Menú lateral:** `SesionSidebar` sustituye a `SessionTopbar`: la sesión va en el menú lateral y se retira la barra superior.
- **Estilos:** efecto de vidrio para la lista, las fichas y los paneles (`.lista-vidrio`, `.ficha-vidrio`; variables `--fondo-vidrio`, `--borde-vidrio`, `--sombra-vidrio`, `--filtro-vidrio`), sin tocar el control de zoom.
- **Mocks:** `src/mocks/posiciones.ts` sirve posiciones de VJ-1006 (`UN-1005`) y VJ-1010 (`UN-1007`) además de VJ-1001. La unidad demo de VJ-1001 pasa de `UN-1005` a `UN-1099` para no chocar con VJ-1006.
- **Integración con `pf-wfi-d`:** se resuelven los conflictos de `MapaPosiciones.tsx` y `CHANGELOG.md` conservando ambos cambios. El encuadre de una sola unidad usa `setView` solo cuando ningún panel cubre el mapa. `HistoricoViaje.tsx` toma la versión de #58; `PanelHistoricoViaje` importa de `historico/incidencias/ResolucionForm` y `historico/presentacion`. `usePosicionesViajes` conserva a propósito la huella como única dependencia de su `useMemo`.
- **Pruebas:** se reactivan `DashboardMonitoreo.test.tsx` y `DashboardRoles.test.tsx` (el mapa se sustituye en el primero; la prueba del filtro por cliente queda como `it.todo`), se reescribe `e2e/dashboard-y-expediente.spec.ts` y se agregan `marcasMapa.test.ts` y `DashboardMapaViajes.test.tsx`. `tsconfig.node.json` incluye `e2e` en el chequeo de tipos; por eso `e2e/screen-navigation.spec.ts` usa `element.ownerDocument.activeElement === element` y evita el error TS2584.
  **Decisiones:** una lectura por viaje (N lecturas) hasta que exista la lectura de flota. La fila de la lista es por viaje, no por unidad. Los KPIs se conservan en la cabecera. Sin búsqueda por económico o placas por ahora.
  **Pendientes:** el panel inferior se recorta con el aviso «Sin señal» (tope de 16 rem) y la etiqueta «Fecha y hora del servidor» se trunca; sin revisión responsive ni de roles distintos de administrador y monitorista; colores de vidrio fijos en CSS (BRECHA-UI) y selectores frágiles `_footer_` y `_badge_` en pruebas.
  **Verificación:** `tsc --build`, `eslint --max-warnings=0` y `prettier --check` sin errores. `vitest`: 160 archivos, 2231 pruebas pasan, 1 `todo` y 1 falla solo con el `.env.local` local (`MapaPosiciones.test.tsx` espera INEGI y el entorno local usa OpenStreetMap; no falla sin ese archivo). `playwright e2e/dashboard-y-expediente.spec.ts`: 3 de 3.
  **Archivos modificados:**
- `src/features/monitoreo/dashboard/` (`DashboardMonitoreo.tsx`, `marcasMapa.ts`, `MensajeVacio.tsx`, `TarjetaViajes.tsx`, `FiltrosDashboard.tsx`, `FilaKpis.tsx`, `TarjetaKpi.tsx`, `MenuAccionesViaje.tsx`, `PanelDetalleViaje.tsx`, `PanelHistoricoViaje.tsx`, `PanelRutaViaje.tsx`, `RegistroLista.tsx`, `registroLista.module.css`, `ToastsDashboard.tsx`, `useAvisosDashboard.ts`, `filtrosViajes.ts`)
- `src/features/viajes/posiciones/` (`MapaPosiciones.tsx`, `usePosicionesViajes.ts`, `textoHoraPosicion.ts`, `estadosEnCurso.ts`), `src/mocks/posiciones.ts`, `src/styles/globals.css`
- `src/components/layout/` (`SesionSidebar.tsx`, `AppShell.tsx`, `NavigationSidebar.tsx`, `index.ts`; se elimina `SessionTopbar.tsx`), `tsconfig.node.json`
- `tests/viajes/` (`DashboardMonitoreo`, `DashboardRoles`, `DashboardMapaViajes`, `marcasMapa`, `MapaPosiciones`), `tests/layout/`, `e2e/dashboard-y-expediente.spec.ts`, `e2e/screen-navigation.spec.ts`, `CHANGELOG.md`

## 2026:12:16 09:50

**Resumen:** Modo mock: ninguna operación acepta una petición sin token válido. Se elimina `permitirSinToken` de `autorizarMock`; viajes, conversaciones, emergencias y clientes responden 401 `no_autorizado` con la forma `{ codigo, mensaje }`.
**Cambios:**

- **`src/mocks/autorizacion.ts`:** `autorizarMock` ya no recibe opciones.
- **`alcance.ts`, `handlers.ts`, `emergencias.ts`:** se quitan las 17 llamadas con `{ permitirSinToken: true }`. El 403 por rol sigue saliendo del token.
- **`BandejaConversaciones.test.tsx`:** firma la sesión con `mockAccessToken(rol)` en lugar de `'token-de-prueba'`.
- **`tests/mocks/erroresBff.test.ts`:** 32 pruebas de 401 sin token (viajes, conversaciones, emergencias y clientes).
  **Verificación:** `bff.yaml` tracer.53 declara 401 en las operaciones de conversaciones, mensajes, emergencias y `listarClientes`. `typecheck`, `lint` y `vitest run` sin errores (158 archivos, 2257 pruebas).
  **Archivos modificados:** `src/mocks/autorizacion.ts`, `alcance.ts`, `handlers.ts`, `emergencias.ts`, `tests/conversaciones/BandejaConversaciones.test.tsx`, `tests/mocks/erroresBff.test.ts`, `CHANGELOG.md`

## 2026:12:15 16:41

**Resumen:** Refactor sin cambio de comportamiento, Fase 1 de «Detalle y histórico del viaje: separar secciones y unificar avisos». Un solo mecanismo de avisos con limpieza de temporizadores y `HistoricoViaje` dividido por sección. El detalle del viaje queda para la Fase 2.
**Cambios:**

- **`src/lib/avisos` (nuevo):** `useAvisos` (lista de avisos, `avisar` con variante por defecto `error` y `duracionMs` opcional, 4 s por defecto; `cerrar`) y `ContenedorAvisos`. Reemplaza el manejo de toasts propio del histórico. El cierre automático lo programa cada `Toast` de `@ai27-tech/ui` con `duration`, que cancela su temporizador al desmontarse; ya no se actualiza estado de un componente desmontado.
- **`HistoricoViaje`:** pasa de 767 a 240 líneas y queda como composición. Se separan estados de pantalla (`estadosPantalla.tsx`), presentación (`presentacion.ts`), `useAhora`, `CargaBloques`, `useAvisarFallo`, la bitácora (`BitacoraLista`, `useNotaBitacora`), las estadías (`EstadiasTabla`, `useEstadias`) y las incidencias (`IncidenciasLista`, `ResolucionForm`, `useIncidencias`). Mismo marcado, textos y permisos. Ningún archivo de `historico/` ni de `src/lib/avisos/` supera 400 líneas.
- **Spec:** `.kiro/specs/viajes-secciones-y-avisos/` con requisitos, diseño, tareas y brechas. Decisiones del Lead del 2026-12-15 incorporadas (límite de 400 líneas acotado a `detalle/`, `historico/` y `src/lib/avisos/`; merge y no rebase de `pf-wfi-d`; rama `chore/`; prueba de caracterización del orden de avisos antes de extraer el detalle).
  **Verificación:** `typecheck`, `lint` y `vitest run` completos sin errores (158 archivos, 2225 pruebas, tras traer `pf-wfi-d` con #42 y #57). Las 48 pruebas del histórico pasan sin cambios en su lógica; se agregan 9 pruebas del mecanismo de avisos con temporizadores falsos.
  **Pendientes registrados en el spec:** Fase 2 (detalle) y, antes de cerrar la tarjeta, actualizar el criterio de aceptación, crear la tarjeta de seguimiento para `CrearViaje.tsx` y `FichaTecnicaViaje.tsx`, y reestimar por fase.
  **Archivos modificados:**
- Código nuevo: `src/lib/avisos/useAvisos.ts`, `src/lib/avisos/ContenedorAvisos.tsx`, `src/lib/avisos/index.ts`, `src/features/viajes/historico/estadosPantalla.tsx`, `presentacion.ts`, `useAhora.ts`, `CargaBloques.tsx`, `tiposSeccion.ts`, `useAvisarFallo.ts`, `bitacora/BitacoraLista.tsx`, `bitacora/useNotaBitacora.ts`, `estadias/EstadiasTabla.tsx`, `estadias/useEstadias.ts`, `incidencias/IncidenciasLista.tsx`, `incidencias/ResolucionForm.tsx`, `incidencias/useIncidencias.ts`
- Código editado: `src/features/viajes/historico/HistoricoViaje.tsx`
- Pruebas nuevas: `src/lib/avisos/avisos.test.tsx`
- Spec: `.kiro/specs/viajes-secciones-y-avisos/` (`.config.kiro`, `requirements.md`, `design.md`, `tasks.md`, `BRECHAS.md`)
- `CHANGELOG.md`

## 2026:12:14 14:00

**Resumen:** E8-T22: ajustes de la revisión del Lead al mapa de posiciones de la escolta (PR #42).
**Cambios:**

- **Ubicación:** la sección queda debajo de las columnas del detalle; se retira el TODO de `DetalleViaje.tsx`.
- **Velocidad:** se muestra sin unidad (`textoVelocidad` ya no pinta `km/h` ni recibe la fuente).
- **`503` o error degradado:** si había posiciones, se conservan marcas y lista con la etiqueta «Última posición conocida» (`Badge` en la lista, segunda línea en la etiqueta de la marca, `title`/`aria-label` del marcador). El aviso ya no dice que el seguimiento GPS no está disponible: dice que no se pudo consultar o actualizar la posición. Los demás errores conservan el error genérico con reintento. `usePosicionesViaje` expone `ultimaConocida`.
- **Mapa base:** INEGI es el mapa base de producción (DEC-174) y `VITE_MAPA_BASE_*` conserva el respaldo. Se retira el preajuste de OpenStreetMap: `xyz` queda como tipo genérico que exige URL y atribución, y sin ellas cae en INEGI (respuesta del Lead al brief, opción A). Se actualizan `.env.example` y el spec. El comentario de `MapaPosiciones.tsx` cita DEC-174 en lugar del TODO de proveedor abierto.
- **Escolta:** se corrige el comentario de `usePosicionesViaje`: comparte la clave `['viaje', id, 'escolta']` con `useFichaTecnica` y se revalida en cada montaje.
- **Pruebas:** `503` sin lectura previa, `503` después de una lectura exitosa (etiqueta y retiro al recuperarse), etiqueta de la marca sin reencuadre, `xyz` incompleto que cae en INEGI y `xyz` completo con el origen configurado.

- **Movimiento y dirección (DEC-165, actualización de la tarjeta):** cada unidad muestra su estado junto a la hora: «En marcha», «Detenido», «Estacionado desde HH:MM» o «Sin señal desde HH:MM». `estacionado` va neutro; `sin_senal` lleva advertencia con icono y texto, sin notificaciones. La dirección va debajo de la hora solo si viene. Los textos son los de DEC-171 #2 y quedan por confirmar para el panel. Mocks `posicionesMovimientoDemo` con los cuatro estados, una unidad sin `movimiento` y direcciones ficticias; `VJ-1001` los sirve en `dev:mock`.
- **Decisiones:** DEC-175 registrada en el repo de contexto.

**Archivos modificados:**

- Código: `src/features/viajes/detalle/DetalleViaje.tsx`, `src/features/viajes/posiciones/{SeccionPosicionesViaje.tsx,MapaPosiciones.tsx,usePosicionesViaje.ts,formatoPosicion.ts,configMapaBase.ts}`, `src/lib/contracts/posiciones.ts`, `src/mocks/posiciones.ts`, `.env.example`
- Pruebas: `tests/viajes/PosicionesViaje.test.tsx`, `tests/viajes/MapaPosiciones.test.tsx`, `tests/viajes/configMapaBase.test.ts`
- Spec: `.kiro/specs/e8-t22-mapa-posiciones-escolta/` (`requirements.md`, `design.md`, `tasks.md`, `BRECHAS.md`)
- `CHANGELOG.md`

## 2026:12:11 10:00

**Resumen:** E2-T14: condición «Sin señal» en el detalle del viaje. El panel muestra el aviso con su hora de apertura, retira el falso «Sin incidencias» y refresca el detalle mientras el viaje está en curso para reflejar la apertura y el cierre automáticos.
**Cambios:**

- **`DetalleViaje`:** aviso `Alert` con título «Sin señal» y `abierta_en` formateada con `formatearFechaHora`. Convive con el aviso de `INCIDENCIA` y no se cierra a mano: desaparece cuando el `bff` deja de devolver la condición.
- **`ViajeShell`:** «Sin incidencias» solo aparece cuando `condiciones_activas` está vacío. Con `SIN_SENAL` u otra condición se muestran los badges y desaparece el neutro.
- **`useDetalleViaje` / `detailRefresh`:** refresco de 15 s solo en `EN_EMBARQUE`, `EN_TRANSITO`, `EN_DESTINO` y `EN_DESCARGA`; se pausa con la pestaña oculta. Un fallo genérico de refresco conserva el último detalle válido. Con `401`, `403` o `404` el refresco se detiene y el hook deja de entregar el viaje y las condiciones previos; `ViajeShell` ya no necesita su propio filtro.
- **Dato desactualizado (decisión del Lead, PR #56):** tras dos fallos seguidos del refresco, `DetalleViaje` muestra el aviso «No se pudo actualizar» sobre el último detalle recibido; se retira con el primer refresco exitoso. `refreshFailures.ts` lleva la cuenta por `QueryClient` y viaje, compartida por `ViajeShell` y `DetalleViaje`; `401`, `403` y `404` no cuentan.
- **Pruebas:** helper de cadencia (12 casos), contador de fallos (4 casos) y `SinSenalDetalle.test.tsx` (16 casos), con el aviso de dato desactualizado tras dos fallos y su retiro al recuperarse: aviso, fecha, encabezado, incidencia sola, ambas condiciones y sus badges, apertura/cierre por refresco, terminal sin intervalo, `500` en refresco con datos conservados y petición contada, reintento en el ciclo siguiente, `403` inicial sin repetición en 30 s, `403` y `404` en refresco que retiran los datos previos y detienen el polling, pausa con la pestaña oculta y condición desconocida.

**Verificación:** `pnpm typecheck`, `pnpm lint`, `pnpm test` (151 archivos, 2137 pruebas) y `pnpm build:mock` sin errores. En la corrida completa, `CrearViajeRoles.test.tsx` falló una vez por tiempo; pasa sola (10 de 10, dos corridas) y no toca archivos de este cambio.

**Pendientes registrados en el spec:** GPS caído con «Sin incidencias» (DEC-170, se atiende en E2-T15) y plazo de 60 s → 90 s en E1-HU-040/E2-T14. El Lead confirmó el texto y la variante `warning` del aviso «Sin señal» y la cadencia de 15 s (PR #56, 2026-12-14).

**Archivos modificados:**

- Código: `src/features/viajes/detalle/DetalleViaje.tsx`, `src/features/viajes/detalle/useDetalleViaje.ts`, `src/features/viajes/detalle/detailRefresh.ts`, `src/features/viajes/detalle/refreshFailures.ts`, `src/features/viajes/ViajeShell.tsx`
- Pruebas: `src/features/viajes/detalle/detailRefresh.test.ts`, `src/features/viajes/detalle/refreshFailures.test.ts`, `tests/viajes/SinSenalDetalle.test.tsx`
- Spec: `.kiro/specs/e2-t14-condicion-sin-senal/` (`.config.kiro`, `requirements.md`, `design.md`, `tasks.md`)
- `CHANGELOG.md`

## 2026:12:11 04:30

**Resumen:** Título de la pestaña y foco al cambiar de pantalla. Cada ruta conocida actualiza `document.title` con su nombre y el sufijo institucional; al terminar una navegación, el foco llega al `h1` de la nueva pantalla. Los cambios de filtros, pestañas y conversación seleccionada no roban el foco.
**Cambios:**

- **`src/lib/navigation/screenMetadata.ts` (nuevo):** resolvedor puro de títulos por ruta, rutas dinámicas con identificador, detalle de solicitud por `?id=` e identidad de pantalla. Rutas desconocidas conservan `AI27 · Panel interno`.
- **`src/app/shell/ScreenAccessibility.tsx` (nuevo):** mantiene el título y se suscribe a `onRendered` del router para enfocar después de rutas con carga diferida. Enfoca `main h1` o `main` como respaldo; no agrega UI ni regiones vivas.
- **`src/routes/__root.tsx`:** monta `ScreenAccessibility` antes de `Outlet`.
- **`BandejaEmergencias.tsx`:** el contador de casos abiertos se compone con el título institucional completo. Al salir ya no restaura un título capturado que podría pisar el de la pantalla destino.
- **Pruebas:** `screen-metadata.test.ts`, `screen-accessibility.test.tsx` y `e2e/screen-navigation.spec.ts`; se amplía `BandejaEmergencias.test.tsx` con el contador y la salida de la bandeja.
  **Decisiones:** sin cambios de contrato ni de `@ai27-tech/ui`; no se declara `BRECHA-UI` porque el foco es responsabilidad del portal. `/solicitudes?id=` sí cambia la identidad de pantalla; `vista`, `conversacion`, `seccion`, filtros y paginación no.
  **Verificación:** `pnpm run typecheck`, `pnpm run lint`, `pnpm run build:mock`, `vitest` (150 archivos, 2147 pruebas) y `playwright e2e/screen-navigation.spec.ts` (1/1) sin errores. Pendiente revisión manual con lector de pantalla; no se declara conformidad WCAG.
  **Archivos modificados:**
- `src/app/shell/ScreenAccessibility.tsx`, `src/lib/navigation/screenMetadata.ts`, `src/routes/__root.tsx`, `src/features/emergencias/BandejaEmergencias.tsx`
- `tests/layout/screen-metadata.test.ts`, `tests/layout/screen-accessibility.test.tsx`, `tests/emergencias/BandejaEmergencias.test.tsx`, `tests/emergencias/polling.test.tsx`, `e2e/screen-navigation.spec.ts`
- `.kiro/specs/titulo-pestana-foco-navegacion/`, `CHANGELOG.md`

## 2026:12:10 17:51

**Resumen:** E2-T12, cierre de la revisión del PR #54. El filtro «Enlace» solo se ofrece cuando el estado de los enlaces se conoce; si la consulta falla o queda parcial, se retira y limpia su selección. Se corrigieron las citas a DEC-173 y se verificó por qué beta.3 y los ajustes de pruebas viajan juntos.
**Cambios:**

- **`SeccionVehiculos` / `SeccionCatalogo`:** el filtro «Enlace» desaparece durante carga, error o recorrido parcial de los enlaces vigentes. Si estaba aplicado, se elimina solo esa selección y se conservan las demás; la tabla muestra «Sin dato» y no ofrece el icono.
- **DEC-173 #6:** con beta.2 el e2e pasa 4/4, pero 3 pruebas unitarias del filtro fallan porque buscan `role="option"`; con beta.3 esas pruebas pasan 30/30. Beta.3 y los ajustes `button` → `option` se quedan juntos por esa evidencia, no por preferencia.
- **Trazabilidad:** `BRECHAS.md`, `requirements.md` (R11.8/R11.9), `design.md` (D-10/D-11) y comentarios de `enlacesMotive.ts`, `ContadorSinEnlazar.tsx` y `mensajes.ts` alineados con DEC-173.
- **Pruebas:** nuevos casos para filtro ausente con error o recorrido parcial y para limpiar una selección previa cuando la consulta pasa a error. Se verifica que el filtro de tipo se conserva cuando se retira el de enlace.
  **Nota:** las entradas anteriores de E2-T12 son bitácora de estados intermedios de la rama; el estado final es el de esta entrada y el de DEC-163, DEC-169 y DEC-173.
  **Verificación:** `pnpm run typecheck`, `pnpm run lint`, `pnpm run build:mock`, `vitest` (148 archivos, 2105 pruebas) y `playwright` (70 pruebas) sin errores. `prettier --check` de los archivos tocados sin errores.
  **Archivos modificados:**
- `src/features/catalogos/SeccionCatalogo.tsx`, `src/features/catalogos/SeccionVehiculos.tsx`, `src/features/catalogos/enlaceMotive/` (`ContadorSinEnlazar.tsx`, `mensajes.ts`), `src/lib/api/enlacesMotive.ts`
- `tests/catalogos/enlaceMotive/EnlaceMotive.test.tsx`
- `.kiro/specs/e2-t12-enlace-vehiculos-motive/` (`BRECHAS.md`, `requirements.md`, `design.md`), `CHANGELOG.md`

## 2026:12:10 13:00

**Resumen:** E2-T12, cierre del pendiente de DEC-173 sobre el contador. El contador «N sin enlazar» y el aviso de cifra parcial se ven solo en la pestaña «Vehículos».
**Cambios:**

- **`Catalogos.tsx`:** el contador de la cabecera y el aviso de página se muestran solo con la pestaña «Vehículos» activa y el permiso de enlace. En «Custodios» no aparecen.
- **Pruebas:** dos nuevas: el contador desaparece al pasar a «Custodios» y vuelve en «Vehículos», y el aviso de cifra parcial tampoco aparece en «Custodios».
- **Spec:** `requirements.md` (R11.8), `design.md` (D-10) y `BRECHAS.md` registran la decisión; ya no queda pendiente la visibilidad por pestaña.
  **Verificación:** `pnpm typecheck` y `pnpm lint` sin errores. `vitest` de `tests/catalogos`: 17 archivos, 132 pruebas. `playwright`: specs de catálogos y enlace de Motive en verde.
  **Archivos modificados:**
- `src/features/catalogos/Catalogos.tsx`, `tests/catalogos/enlaceMotive/EnlaceMotive.test.tsx`, `CHANGELOG.md`
- `.kiro/specs/e2-t12-enlace-vehiculos-motive/` (`requirements.md`, `design.md`, `BRECHAS.md`)

## 2026:12:10 12:00

**Resumen:** E2-T12, respuesta del Lead en DEC-173 (2026-12-10). La tabla de vehículos gana el filtro «Enlace» y el recorrido de «sin enlazar» avisa cuando llega al tope de páginas. Se retira el borrador de la enmienda porque DEC-173 ya está registrada.
**Cambios:**

- **Filtro «Enlace» (DEC-173 #1):** la tabla de vehículos ofrece «Enlazado» y «Sin enlazar», para los tres roles. «Sin enlazar» deja solo vehículos activos sin enlace vigente; los inactivos y los de estado desconocido no aparecen. Un vehículo de Motive sin par en el catálogo (B2710 y B2711) no está en el filtro: se ve en el selector del modal y en el contador (DEC-173 #2).
- **Aviso del tope (DEC-173 #5):** `listarSinEnlazar` y `listarEnlacesVigentes` devuelven `{ items, parcial }`. Si el recorrido llega a las 50 páginas con cursor pendiente, el contador muestra «N+ sin enlazar» y un aviso en la página y en el modal dice que hay más pendientes de los cargados y que la cifra es parcial. Con la lista de enlaces vigentes cortada, la tabla muestra «Sin dato».
- **Spec:** `requirements.md` (R7.1, R7.9, R11.7 a R11.9), `design.md` (D-3, D-10), `tasks.md` (3.11 y 3.12) y `BRECHAS.md` se alinean con DEC-173: el rediseño solo se aparta de DEC-169 #7 y, de forma temporal, de #4 en el contador. Se elimina `DEC-propuesta-rediseno.md`, sustituido por DEC-173.
- **Pruebas:** filtro «Enlazado» y «Sin enlazar», B2710 fuera del filtro pero en el contador y el selector, contador «50+» con el aviso de cifra parcial, aviso ausente con la lista completa, y el recorrido devuelve `parcial` en el tope y no con un cursor repetido.
  **Decisiones:** `@ai27-tech/ui` `0.3.0-beta.3` y los ajustes de pruebas de `roster`, `solicitudes` y `viajes` se quedan juntos porque las pruebas del filtro buscan `role="option"`: con beta.2 fallan 3; con beta.3 pasan 30/30 (DEC-173 #6). El e2e pasa con beta.2 (4/4), así que la diferencia es el marcado del selector que consumen las pruebas. El contador y su aviso se ven solo en «Vehículos» (DEC-173 #4).
  **Verificación:** `pnpm typecheck`, `pnpm lint` y `pnpm build:mock` sin errores. `vitest`: 148 archivos, 2101 pruebas; una prueba de `BandejaConversaciones` falló de forma intermitente y pasa sola (54 de 54, dos corridas). `playwright`: 70 de 70.
  **Archivos modificados:**
- `src/lib/api/enlacesMotive.ts`, `src/features/catalogos/SeccionVehiculos.tsx`, `src/features/catalogos/Catalogos.tsx`, `src/features/catalogos/enlaceMotive/` (`AvisoSinEnlazarParcial.tsx`, `ContadorSinEnlazar.tsx`, `EnlaceMotiveDialog.tsx`, `useEnlaceMotive.ts`)
- `tests/catalogos/enlaceMotive/EnlaceMotive.test.tsx`, `tests/catalogos/enlaceMotive/enlacesMotiveApi.test.ts`, `CHANGELOG.md`
- `.kiro/specs/e2-t12-enlace-vehiculos-motive/` (`requirements.md`, `design.md`, `tasks.md`, `BRECHAS.md`; se elimina `DEC-propuesta-rediseno.md`)

## 2026:12:09 00:30

**Resumen:** E2-T12, alineación con DEC-169. Se agrega el tope de páginas (#8) y vuelve el contador «N sin enlazar» de la cabecera (#4). La única diferencia que queda con la decisión es la tarjeta «sin enlazar» sobre la tabla (#7).
**Cambios:**

- **Tope de páginas:** `MAX_PAGINAS` = 50 en el recorrido de `listarVehiculosMotiveSinEnlazar` y `listarEnlacesMotive`. Se suma al corte por cursor `null` o repetido. No se pide un tamaño de página: el contrato no tiene parámetro de límite y el servidor decide (hasta 100).
- **Contador:** `ContadorSinEnlazar` vuelve a la cabecera de Catálogos para `administrador`, `coordinador` y `jefe_operativo`: `Badge` neutro «N sin enlazar», sin número mientras carga o si falla, «0 sin enlazar» con la lista vacía. Usa la misma consulta del selector del modal. En ese momento «en reserva» seguía sin criterio; DEC-173 #3 lo fijó después y #4 mantiene temporalmente el conteo de todos los pendientes.
- **Spec:** `requirements.md` (R11.7 y R11.8), `design.md` (D-4, D-10, capas), `tasks.md` (3.10 y 4.3), `BRECHAS.md` y `DEC-propuesta-rediseno.md` ahora solo enmiendan DEC-169 #7.
- **Pruebas:** prueba del tope de páginas, cuatro del contador (cabecera, baja al enlazar, «0 sin enlazar», falla sin número), no se muestra al monitorista, y vuelve la propiedad «contador coherente». El e2e comprueba «4 sin enlazar».
  **Verificación:** `pnpm typecheck`, `pnpm lint` y `pnpm build:mock` sin errores. `vitest`: 148 archivos, 2096 pruebas. `playwright`: 70 de 70.
  **Archivos modificados:**
- `src/lib/api/enlacesMotive.ts`, `src/features/catalogos/Catalogos.tsx`, `src/features/catalogos/enlaceMotive/ContadorSinEnlazar.tsx`
- `tests/catalogos/enlaceMotive/*`, `e2e/enlace-motive.spec.ts`, `CHANGELOG.md`
- `.kiro/specs/e2-t12-enlace-vehiculos-motive/` (`requirements.md`, `design.md`, `tasks.md`, `BRECHAS.md`, `DEC-propuesta-rediseno.md`)

## 2026:12:08 23:30

**Resumen:** E2-T12, cierre previo al PR. Si fallan los enlaces vigentes, la tabla ya no dice «Sin enlazar» para todos los vehículos. El spec se actualiza al diseño final y a que DEC-169 ya está registrada.
**Cambios:**

- **`CeldaMotive`:** nuevo estado «Sin dato» cuando `listarEnlacesMotive` falla. `SeccionVehiculos` oculta entonces el icono de «Acciones». Antes, un error se veía como «Sin enlazar» en todas las filas.
- **`requirements.md`:** se reescriben R2, R7 y R11 y los escenarios afectados para el diseño final (tabla con estado, icono en «Acciones», modal con sugerencias y confirmación en línea, esqueleto con la forma del modal). Se retiran la lista «sin enlazar» y el contador.
- **`design.md`:** capas, decisiones D-2, D-3, D-4, D-5, D-7 y D-10, flujo del modal, componentes, mocks, propiedades (la 8 pasa a «estado coherente en la tabla») y estrategia de pruebas.
- **`tasks.md`:** las tareas 3.3, 4.1, 4.2 y 4.3 quedan marcadas como reemplazadas y se agregan las 3.6 a 3.9.
- **DEC-169:** ahora está registrada en `ai27-platform-context` (`892108a`). Se corrigen las citas en `requirements.md`, `design.md`, `BRECHAS.md`, `tasks.md` y en `ordenSinEnlazar.ts`.
- **`DEC-propuesta-rediseno.md` (nuevo):** borrador de DEC-173 que enmienda DEC-169 #4 y #7. No se escribió nada en el repo de contexto.
- **Pruebas:** nueva prueba de la tabla con los enlaces vigentes en error.
  **Decisiones:** el rediseño (sin tarjeta «sin enlazar» ni contador) se aparta de DEC-169 #4 y #7, que están registradas. Queda pendiente de confirmar con el Lead antes de abrir el PR.
  **Verificación:** `pnpm typecheck`, `pnpm lint` y `pnpm build:mock` sin errores. `vitest` completo: 2088 de 2089 (falló una prueba de `BandejaConversaciones`, ajena a este cambio, que pasa sola: 54 de 54). `playwright`: 70 de 70. Después de los últimos cambios, `vitest` de `tests/catalogos` y `src/lib` (604 pruebas) y los 7 e2e de catálogos y enlace pasan.
  **Archivos modificados:**
- `src/features/catalogos/SeccionVehiculos.tsx`, `src/features/catalogos/enlaceMotive/CeldaMotive.tsx`, `src/features/catalogos/enlaceMotive/ordenSinEnlazar.ts`
- `tests/catalogos/enlaceMotive/EnlaceMotive.test.tsx`, `CHANGELOG.md`
- `.kiro/specs/e2-t12-enlace-vehiculos-motive/` (`requirements.md`, `design.md`, `tasks.md`, `BRECHAS.md`, `DEC-propuesta-rediseno.md`)

## 2026:12:08 23:00

**Resumen:** E2-T12, esqueleto de carga del modal «Vehículo en Motive». Ahora repite la estructura del contenido real, así que al llegar los datos nada se mueve.
**Cambios:**

- **`EsqueletoEnlace.tsx` (nuevo):** `EsqueletoModalEnlace` dibuja el resumen en dos columnas (4 campos con etiqueta y valor), las dos pestañas, el selector con su etiqueta y la fila de botones. `EsqueletoSelector` es el selector solo. Usan `Skeleton`, `Grid`, `Inline` y `Stack` de la librería.
- **`EnlaceMotiveDialog`:** reemplaza los dos `SkeletonText` genéricos: el esqueleto completo mientras llega el enlace y `EsqueletoSelector` mientras llega la lista de vehículos de Motive. El esqueleto tiene `role="status"`, `aria-busy` y el nombre «Cargando enlace».
- **Pruebas:** nueva prueba que retiene la respuesta del enlace, comprueba la forma del esqueleto (8 + 2 + 2 + 2 bloques, sin pestañas) y que luego aparece el contenido.
  **Verificación:** `pnpm typecheck` y `pnpm lint` sin errores. `vitest` de `tests/catalogos`: 16 archivos, 118 pruebas.
  **Archivos modificados:**
- `src/features/catalogos/enlaceMotive/EsqueletoEnlace.tsx`, `src/features/catalogos/enlaceMotive/EnlaceMotiveDialog.tsx`
- `tests/catalogos/enlaceMotive/EnlaceMotive.test.tsx`, `CHANGELOG.md`

## 2026:12:08 22:30

**Resumen:** E2-T12, tercer ajuste de la tabla de vehículos. El estado de enlace y el vehículo de Motive al que está enlazado pasan a dos columnas separadas.
**Cambios:**

- **`SeccionVehiculos`:** la columna «Motive» muestra solo el estado («Enlazado», «Sin enlazar» o «No aplica») y la columna nueva «ID en Motive» muestra el `vehicle_id` al que está enlazado, o «—» si no tiene enlace o está inactivo.
- **`CeldaMotive.tsx`:** exporta `CeldaMotive` (estado) y `CeldaIdMotive` (`vehicle_id`); ambas son solo informativas y usan el mismo `Skeleton` mientras llegan los enlaces.
- **Pruebas:** la prueba del estado en la tabla verifica la columna nueva y que el estado y el `vehicle_id` están en celdas distintas.
  **Verificación:** `pnpm typecheck` y `pnpm lint` sin errores. `vitest` de `tests/catalogos`: 16 archivos, 117 pruebas. `playwright`: 7 de 7 en los specs de enlace de Motive y catálogos.
  **Archivos modificados:**
- `src/features/catalogos/SeccionVehiculos.tsx`, `src/features/catalogos/enlaceMotive/CeldaMotive.tsx`
- `tests/catalogos/enlaceMotive/EnlaceMotive.test.tsx`, `CHANGELOG.md`

## 2026:12:08 22:00

**Resumen:** E2-T12, segundo ajuste de la tabla de vehículos. La columna «Motive» vuelve a ser solo informativa y el icono de enlace va antes que «Editar» en «Acciones».
**Cambios:**

- **`CeldaMotive`:** se quita el botón. Con enlace muestra «Enlazado» y el `vehicle_id` como texto; sin enlace, «Sin enlazar»; inactivo, «No aplica».
- **`SeccionVehiculos`:** en «Acciones», el icono de Motive (`AccionMotive`) va primero y «Editar» después, para que la columna se vea igual en todas las filas. El icono es ahora la única entrada al modal de enlace.
- **Pruebas:** el nombre accesible del icono para un vehículo enlazado es «Cambiar o quitar el enlace de …». Se reemplazan las pruebas del estado pulsable por una que verifica el orden del icono antes de «Editar» y que la celda «Motive» no contiene botones.
  **Verificación:** `pnpm typecheck` y `pnpm lint` sin errores. `vitest` de `tests/catalogos`: 16 archivos, 117 pruebas. `playwright`: specs de catálogos y de enlace de Motive, todos en verde.
  **Archivos modificados:**
- `src/features/catalogos/SeccionVehiculos.tsx`, `src/features/catalogos/enlaceMotive/CeldaMotive.tsx`
- `tests/catalogos/enlaceMotive/EnlaceMotive.test.tsx`, `tests/catalogos/enlaceMotive/tecladoDialogos.test.tsx`, `e2e/enlace-motive.spec.ts`, `CHANGELOG.md`

## 2026:12:08 21:30

**Resumen:** E2-T12, ajuste de la tabla de vehículos. Enlazar se opera desde un icono en la columna «Acciones», y el estado de la columna «Motive» se puede pulsar cuando el vehículo está enlazado.
**Cambios:**

- **`AccionMotive` (nuevo):** botón de solo icono (`Link2` de `lucide-react`) en «Acciones», con nombre accesible: «Enlazar P-102 · … con Motive» sin enlace y «Cambiar o quitar el enlace de P-101 · …» con enlace. Un vehículo inactivo no lo muestra. Ya no hay botón «Enlazar» o «Gestionar» dentro de la columna «Motive».
- **`CeldaMotive`:** sin enlace muestra «Sin enlazar» como antes; con enlace, «Enlazado» y el `vehicle_id` forman un botón que abre el mismo modal.
- **`SeccionVehiculos`:** la columna «Acciones» ahora aparece con `catalogos.escribir` o con `catalogos.enlazarMotive`. «Editar» sigue visible solo con `escribir`, así que el jefe operativo ve el icono sin «Editar».
- **Pruebas:** se reemplaza la prueba de «Enlazar»/«Gestionar» por dos: el icono de «Acciones» y el estado pulsable abren el mismo modal, y sin enlace el estado no se pulsa.
  **Verificación:** `pnpm typecheck` y `pnpm lint` sin errores. `vitest` de `tests/catalogos`: 16 archivos, 117 pruebas. `playwright`: 37 de 37 en los specs de catálogos, enlace de Motive y acciones por rol.
  **Archivos modificados:**
- `src/features/catalogos/SeccionVehiculos.tsx`, `src/features/catalogos/enlaceMotive/AccionMotive.tsx`, `src/features/catalogos/enlaceMotive/CeldaMotive.tsx`
- `tests/catalogos/enlaceMotive/EnlaceMotive.test.tsx`, `CHANGELOG.md`

## 2026:12:08 21:00

**Resumen:** E2-T12, rediseño del flujo de enlazar. La tabla de vehículos solo muestra el estado de enlace de cada vehículo y toda la operación (enlazar, cambiar, quitar, historia) pasa a un solo modal. Todo con componentes de `@ai27-tech/ui`.
**Cambios:**

- **Tabla:** la columna «Motive» muestra «Enlazado» con el `vehicle_id` (verde) o «Sin enlazar» (neutro, sin tono de alerta), o «No aplica» si el vehículo está inactivo, y un botón «Enlazar» o «Gestionar» que abre el modal. El estado sale de un solo `listarEnlacesMotive` con `solo_vigentes=true`.
- **Modal «Vehículo en Motive»:** resumen del vehículo y su estado, y dos pestañas: «Enlace» (selector y acciones) e «Historia». La confirmación de cambiar y quitar es una alerta dentro del mismo modal, ya no un segundo modal.
- **Sugerencias:** el modal marca como «Sugerido» y lista primero los vehículos de Motive cuyo número coincide con el económico del vehículo, con un aviso. Nunca se preseleccionan.
- **Se eliminan:** la lista «Vehículos de Motive sin enlazar» encima de la tabla, el contador «N sin enlazar» de la cabecera y `ConfirmarEnlaceDialog`, con sus componentes de apoyo (`SeccionSinEnlazar`, `FilaSugerencias`, `SelectorVehiculoCatalogo`, `vehiculosSinEnlace`, `ContadorSinEnlazar`).
- **Nuevos:** `CeldaMotive` y `EstadoEnlace`. `EnlaceVigente` pasa a ser el resumen del modal.
- **Pruebas:** se reescriben las de componentes, el teclado de diálogos y el e2e. De las propiedades se adaptan la 1, 6, 8 (ahora «estado coherente en la tabla») y 9, y se retira `contadorCoherente`.
  **Decisiones:** cambio pedido por quien revisa el flujo. Queda fuera de pantalla lo que `requirements.md` pide en R7 (lista con columnas de muestras y VIN) y R11 (contador); los vehículos de Motive sin coincidencia en el catálogo ya solo se ven en el selector del modal. El spec (`requirements.md`, `design.md`) sigue sin actualizarse con este cambio.
  **Verificación:** `pnpm typecheck`, `pnpm lint` y `pnpm build:mock` sin errores. `vitest`: 147 archivos, 2087 pruebas. `playwright test`: 70 de 70.
  **Archivos modificados:**
- `src/features/catalogos/Catalogos.tsx`, `src/features/catalogos/SeccionVehiculos.tsx`, `src/features/catalogos/enlaceMotive/*`
- `tests/catalogos/enlaceMotive/*`, `e2e/enlace-motive.spec.ts`, `.kiro/specs/e2-t12-enlace-vehiculos-motive/tasks.md`, `CHANGELOG.md`

## 2026:12:08 20:00

**Resumen:** E2-T12: enlace de vehículos de Motive en `/catalogos` (DEC-163, E5-HU-039). Cada vehículo tiene una sección «Vehículo en Motive» para enlazar, cambiar y quitar, y la pestaña «Vehículos» muestra la lista «Vehículos de Motive sin enlazar» con sugerencias por económico. Lo operan `jefe_operativo`, `coordinador` y `administrador`.
**Cambios:**

- **`package.json`:** `@ai27-tech/contracts` sube de `0.1.0-tracer.48` a `0.1.0-tracer.55` (B-4, aprobado por el Lead). Sin cambios de código por la subida.
- **Permisos:** capacidad `catalogos.enlazarMotive` (`JO`, `COO`, más `ADM`) y `puedeEnlazarMotive`, independiente de `catalogos.escribir`.
- **`src/lib/contracts/enlacesMotive.ts` y `src/lib/api/enlacesMotive.ts`:** tipos re-exportados del contrato y wrapper de las seis operaciones (el cuerpo de crear y cambiar lleva solo `vehicle_id`).
- **`src/features/catalogos/enlaceMotive/`:** hooks, mensajes, orden por `number` con vacíos al final (D-9), diálogo «Vehículo en Motive», confirmaciones de cambiar y quitar, lista «sin enlazar» con sugerencias 0, 1 y N, y contador neutro «N sin enlazar» en la cabecera.
- **`SeccionVehiculos.tsx` y `Catalogos.tsx`:** columna «Motive» visible con la nueva capacidad (el jefe operativo la ve sin «Editar»), lista montada encima de la tabla y contador en la cabecera.
- **`src/mocks/enlacesMotive.ts`:** las seis rutas con la precedencia de errores del contrato; los `409` sin `codigo`. `src/mocks/roster.ts` suma tres vehículos al catálogo mock (B2474 y B2475, este repetido) para ejercitar las sugerencias, así que el catálogo pasa de 12 a 15 vehículos.
- **Pruebas:** `tests/catalogos/enlaceMotive/` (unitarias, componentes, nueve propiedades y teclado de diálogos) y `e2e/enlace-motive.spec.ts`. Se actualizan los conteos de vehículos en `tests/catalogos/Catalogos.test.tsx` y `e2e/solicitudes-y-catalogos.spec.ts`.
  **Decisiones:** el `409` usa un mensaje genérico con prevención en la interfaz (B-1). `ConfirmDialog` se compone con `Modal` y `Button` hasta que la librería lo publique (B-2). B2710 y B2711 no se separan (B-6). Las decisiones del Lead del 2026-12-08 se citan como DEC-169, aún no registrada en el repo de contexto. Pendiente: la tarea 5.6 (e2e con `demo.sh up --gps`) sigue bloqueada hasta que `core` suba los pines.
  **Verificación:** `pnpm typecheck`, `pnpm lint` y `pnpm build:mock` sin errores. `vitest`: 147 archivos, 2089 pruebas. `playwright test`: 70 de 70.
  **Archivos modificados:**
- `package.json`, `pnpm-lock.yaml`, `CHANGELOG.md`
- `src/lib/permisos/capacidades.ts`, `src/lib/permisos/permisos.test.ts`, `src/lib/contracts/enlacesMotive.ts`, `src/lib/api/enlacesMotive.ts`
- `src/features/catalogos/Catalogos.tsx`, `src/features/catalogos/SeccionVehiculos.tsx`, `src/features/catalogos/afordancias.ts`, `src/features/catalogos/enlaceMotive/*`
- `src/mocks/enlacesMotive.ts`, `src/mocks/handlers.ts`, `src/mocks/roster.ts`
- `tests/catalogos/Catalogos.test.tsx`, `tests/catalogos/enlaceMotive/*`, `e2e/enlace-motive.spec.ts`, `e2e/solicitudes-y-catalogos.spec.ts`

## 2026:12:08 19:00

**Resumen:** Ajustes a la revisión del PR #52 (seis comentarios en línea). La matriz y los e2e vuelven a coincidir: la fila de «Pasar a» estaba mal para el administrador y la de histórico prometía más de lo que se probaba. El e2e pasa de 64 a 66 pruebas.

**Cambios:**

- **`e2e/acciones-por-rol.spec.ts`:** en VJ-1004 se agregan el operador (sin «Pasar a» ni «Avanzar a») y el administrador (con «Pasar a: En recorrido», «Pasar a: En descarga» y «Cerrar servicio»). En el histórico de VJ-1010, supervisor, coordinador y administrador verifican también «Marcar incidencia» y «Abrir estadía».
- **`docs/pruebas/matriz-flujos-por-rol.md`:** el administrador sí ve «Pasar a: En recorrido»; la celda del monitorista es `n/d` porque VJ-1004 está fuera de su alcance.
- **`e2e/conversaciones.spec.ts`:** el campo de mensaje se busca por su nombre accesible («Mensaje») y no con `getByRole('textbox').last()`.
- **`e2e/support/formularios.ts`:** el `TODO` de `teclearFecha` enlaza la tarjeta de la librería (https://trello.com/c/z7EPPkwd).
- **`playwright.config.ts`:** se anota que en CI una prueba colgada tarda hasta unos 270 s en fallar (90 s por 3 intentos) y se corrige el comentario: lo que corre en paralelo son pruebas, no navegadores.
- **`e2e/solicitudes-y-catalogos.spec.ts`:** línea en blanco entre dos `test`.

**Decisiones:** quedan fuera de este PR, por pedido de la revisión, un `tsconfig.e2e.json` para que `typecheck` cubra `e2e/` y registrar tarjeta y dueño de las dos decisiones abiertas en la descripción del PR.

**Verificación:** `eslint` y `prettier --check` sin errores en `e2e/`, `docs/pruebas/` y `playwright.config.ts`. `playwright test`: 66 de 66, y 132 de 132 con `--repeat-each=2`. No se corrió `vitest`: no hay cambios en `src/` ni en `tests/`.

**Archivos modificados:**

- `e2e/acciones-por-rol.spec.ts`, `e2e/conversaciones.spec.ts`, `e2e/solicitudes-y-catalogos.spec.ts`, `e2e/support/formularios.ts`
- `playwright.config.ts`, `docs/pruebas/matriz-flujos-por-rol.md`, `CHANGELOG.md`

## 2026:12:08 18:30

**Resumen:** Dos hallazgos de la validación e2e por rol, resueltos (tarjetas de Trello «Panel del Jefe Operativo: quitar el texto interno» y «Bandeja de conversaciones: el título debe ser un encabezado de nivel 1»). Se descarta un tercero, el expediente en blanco del Jefe Operativo, que era un falso positivo de la captura.

**Cambios:**

- **`routes/_private/jefe-operativo/panel.tsx`:** se quitan el texto «E8-T20 — Contenido pendiente» y la tarjeta «Aquí irán: roster de unidades, asignación de viajes, cierre de viajes». El panel muestra solo «Solicitudes por aprobar».
- **`ConversacionesLayout.tsx`:** el título de la lista es `h1` cuando la bandeja es la página y `h2` cuando va debajo del encabezado de otra pantalla (solicitudes). Antes era siempre `h2`.
- **`tests/conversaciones/ConversacionesLayout.test.tsx` (nuevo):** el nivel del título en los dos casos.
- **`e2e/inicio-y-menu-por-rol.spec.ts`:** vuelve a exigir `level: 1` y comprueba que ninguna pantalla de inicio diga «Contenido pendiente».
- **`e2e/acciones-por-rol.spec.ts`:** el Jefe Operativo en el expediente espera el mensaje «Tu rol no tiene acceso a esta pantalla.».
- **`docs/pruebas/matriz-flujos-por-rol.md`:** sección de hallazgos actualizada (dos resueltos, un falso positivo, dos abiertos).

**Decisiones:** no se hizo la tarjeta del expediente en blanco: `RequiereCapacidad` ya muestra «Sin permiso» al Jefe Operativo; la captura inicial se tomó antes de que cargara la pantalla. Quedan abiertos el cliente como identificador en el detalle (no es brecha del contrato: el detalle no pide `/clientes` a propósito, y mostrar el nombre es decisión de diseño) y el `DateInput` de la librería.

**Verificación:** `tsc --build`, `eslint` y `prettier` sin errores. `vitest run`: 2016 de 2018 en una corrida con la máquina cargada; las dos que fallaron (`BandejaConversaciones` y `CrearViajeRoles`) pasan solas, 64 de 64. `playwright test`: 64 de 64.

**Archivos modificados:**

- `src/routes/_private/jefe-operativo/panel.tsx`, `src/features/conversaciones/ConversacionesLayout.tsx`
- `tests/conversaciones/ConversacionesLayout.test.tsx`, `e2e/inicio-y-menu-por-rol.spec.ts`, `e2e/acciones-por-rol.spec.ts`
- `docs/pruebas/matriz-flujos-por-rol.md`, `CHANGELOG.md`

## 2026:12:08 17:00

**Resumen:** Validar los flujos del panel interno por rol (tarjeta de Trello del mismo nombre). El e2e pasa de 8 a 64 pruebas contra el bundle mock: pantalla de inicio y menú de las ocho cuentas demo, una matriz rol por acción sobre las pantallas del viaje y los flujos principales de cada rol. Sin cambios en `src/`.

**Cambios:**

- **`e2e/inicio-y-menu-por-rol.spec.ts` (nuevo):** una prueba por cuenta: a qué pantalla aterriza y qué secciones del menú ve y cuáles no.
- **`e2e/acciones-por-rol.spec.ts` (nuevo):** 28 casos de rol por acción en detalle, ficha, histórico y expediente del viaje, más el `404` por alcance del monitorista.
- **`e2e/viajes-jefe-operativo.spec.ts`, `viajes-monitorista.spec.ts` (nuevos):** crear viaje, asignar escolta y marcar apto, cierre normal y por incidencia; avance de estado, ETA, ficha técnica, nota e incidencia.
- **`e2e/emergencias.spec.ts`, `conversaciones.spec.ts` (nuevos):** activar, reclamar, resolver y cerrar una emergencia, el Supervisor sin poder reclamar; el Ejecutivo reclama y responde, el Supervisor lee en solo lectura.
- **`e2e/solicitudes-y-catalogos.spec.ts`, `dashboard-y-expediente.spec.ts` (nuevos):** aprobar una solicitud pagada, alta de vehículo del Coordinador y catálogos de solo lectura para el Jefe Operativo; indicadores del dashboard, subida de evidencia y descarga del expediente.
- **`e2e/support/sesion.ts`, `formularios.ts` (nuevos):** inicio de sesión por cuenta demo, entrada del menú lateral, y helpers para `DateInput`, `TimePicker` y el checkbox de la librería.
- **`playwright.config.ts`:** `timeout` por prueba de 90 s y `expect.timeout` de 15 a 30 s. Con la latencia de 2.5 s por petición del mock, los flujos largos quedaban a segundos del corte y las pantallas que cargan en cadena fallaban a veces con varios navegadores.
- **`docs/pruebas/matriz-flujos-por-rol.md` (nuevo):** matriz rol por acción con su fuente, cobertura de cada flujo, lo que aún no cubre ningún e2e y cinco hallazgos para tarjetas nuevas.
- **`README.md`:** lista los archivos e2e nuevos y enlaza la matriz.

**Decisiones:** los resultados esperados están escritos a mano en las pruebas y no se importan de `src/lib/permisos`, para que un cambio en la matriz haga fallar la prueba. No se tocaron las pruebas e2e existentes ni se unificó su `entrar` con el helper nuevo.

**Verificación:** `playwright test` completo: 64 de 64, y 128 de 128 con `--repeat-each=2`. `eslint` y `prettier --check` sin errores en `e2e/` y `playwright.config.ts`; `tsc --strict` sobre los archivos nuevos sin errores (el `tsconfig` del portal no incluye `e2e/`). No se corrió `vitest`: no hay cambios en `src/` ni en `tests/`.

**Archivos modificados:**

- `e2e/*.spec.ts` (7 nuevos), `e2e/support/sesion.ts`, `e2e/support/formularios.ts`
- `playwright.config.ts`, `README.md`, `docs/pruebas/matriz-flujos-por-rol.md`, `CHANGELOG.md`

## 2026:12:08 16:00

**Resumen:** Estructura del shell (tarjeta #18 de Trello), lo que seguía vigente: `<main>` con ancho máximo, enlace «Saltar al contenido», menú que recuerda su colapso, «Sin sesión activa» con salida al login, fin del doble scroll en `_private/index.tsx` y ruta activa sin falsos positivos por prefijo.
**Cambios:**

- **`AppShell.tsx`:** el contenido va en `<main id="contenido-principal">` con ancho máximo de 90 rem centrado. Enlace «Saltar al contenido» visible solo con foco de teclado. «Sin sesión activa» gana el botón «Ir a iniciar sesión».
- **`src/lib/menuColapsado.ts` (nuevo):** guarda en `localStorage` si el menú estaba colapsado; `AppShell` lo lee al montar.
- **`NavigationSidebar.tsx`:** la entrada activa coincide con la ruta o una subruta (`/viajes/12`), no con cualquier prefijo.
- **`routes/_private/index.tsx`:** deja de usar `min-h-screen` dentro del shell.
- **`tests/layout/shell-estructura.test.tsx` (nuevo).**
  **Decisiones:** no se hizo en esta tarjeta: cajón móvil (la librería no tiene el componente; falta tarjeta [Librería]), foco al `h1` al cambiar de ruta (lo cubre «Título de la pestaña y foco al cambiar de pantalla») ni el grupo «Recursos» (el menú ya está agrupado en Inicio, Operación, Gestión y Cuenta; pendiente de decisión de Producto).
  **Verificación:** `tsc`, `eslint` y `vitest` completo (131 archivos, 2014 pruebas) sin errores.
  **Archivos modificados:**
- `src/components/layout/AppShell.tsx`, `NavigationSidebar.tsx`, `src/lib/menuColapsado.ts`, `src/routes/_private/index.tsx`
- `tests/layout/shell-estructura.test.tsx`, `CHANGELOG.md`

## 2026:12:08 14:00

**Resumen:** Etiquetas legibles (tarjeta #16 de Trello): los huecos que quedaban con tokens del sistema como texto. Estado del viaje, condición y tipo de unidad se muestran con nombre en español y color en la creación de viajes, el encabezado del viaje, el dashboard, la ficha, el roster y la emergencia.
**Cambios:**

- **`src/features/viajes/etiquetas.ts` (nuevo):** `ETIQUETA_CONDICION`, `VARIANTE_CONDICION` (movida desde `filaViaje.tsx`; ahora `Incidencia` es `alert` y `Sin señal` `warning` también en el encabezado) y `ETIQUETA_TIPO_UNIDAD`, con helpers que dejan un token desconocido tal cual.
- **`src/features/viajes/EstadoViajeBadge.tsx` (nuevo):** estado del viaje como `Badge` con nombre de negocio y el color de `ESTADO_BADGE`. Lo usan la bandeja, el dashboard, el encabezado del viaje y la creación.
- **`CrearViaje.tsx`:** el resultado ya no pinta `APROBADO` ni el estado de la asignación como token con color fijo.
- **`ViajeShell.tsx`:** estado y condiciones con etiqueta y variante propias (antes `warning` para todas).
- **`DashboardMonitoreo.tsx`:** el filtro de estado muestra el nombre de negocio. `TarjetaViajes.tsx`, `filaViaje.tsx`: usan el componente.
- **`Roster.tsx`, `ResumenEmergencia.tsx`, `FichaTecnicaViaje.tsx`:** tipo de unidad como «Patrulla» o «Moto».
- **`seguimiento.ts`:** `PATRULLA_EN_CAMINO` tiene nombre («Patrulla en camino»), antes caía al token.
- **`tests/viajes/etiquetas.test.ts` (nuevo):** cada valor de `EstadoViaje`, `CondicionViaje` y tipo de unidad tiene etiqueta y variante. Ajustadas las pruebas que esperaban el token crudo.
  **Decisiones:** textos y colores son propuesta de trabajo, pendiente de Producto. «Patrulla en camino» es traducción directa del token. No se creó un módulo único de etiquetas: los mapas por feature (solicitudes, emergencias, estadías) ya cumplían y moverlos no aportaba.
  **Verificación:** `tsc`, `eslint` y `vitest` completo (130 archivos, 2011 pruebas) sin errores. En una corrida completa fallaron por timeout 3 pruebas de `CrearViaje` que pasan solas y en la corrida siguiente.
  **Archivos modificados:**
- `src/features/viajes/etiquetas.ts`, `EstadoViajeBadge.tsx`, `filaViaje.tsx`, `ViajeShell.tsx`, `crear/CrearViaje.tsx`, `detalle/seguimiento.ts`, `ficha/FichaTecnicaViaje.tsx`
- `src/features/monitoreo/dashboard/DashboardMonitoreo.tsx`, `TarjetaViajes.tsx`
- `src/features/roster/Roster.tsx`, `src/features/emergencias/ResumenEmergencia.tsx`
- `tests/viajes/etiquetas.test.ts`, `Asignacion.test.tsx`, `CrearViajeRoles.test.tsx`, `DashboardMonitoreo.test.tsx`, `FichaTecnicaViaje.test.tsx`, `filaViaje.property.test.tsx`
- `CHANGELOG.md`

## 2026:12:08 12:00

**Resumen:** Barra superior (tarjeta #17 de Trello): muestra el rol en un `Badge` y el alcance efectivo en lugar del UUID, hay un solo mapa de nombres de rol, y el login avisa si bff no confirmó el cierre de sesión.
**Cambios:**

- **`src/components/layout/SessionTopbar.tsx`:** deja de pintar `usuario.id` (el `sub` del token, un UUID). Muestra el rol en un `Badge` y, para los roles con `alcance.leerPropio` (monitorista, supervisor, coordinador), cuántos clientes tiene (`useMiAlcance`, sin la lista). Otro rol no pide el alcance.
- **`src/lib/etiquetasRol.ts` (nuevo):** único mapa `ETIQUETAS_ROL`. Sustituye a `rolLabels` (`navigationConfig.ts`) y al `ETIQUETAS_ROL` de `features/administracion/mensajes.ts`. Unifica el texto de `jefe_operativo` en «Jefe Operativo».
- **`ConfiguracionModal`, `BandejaEmergencias` y los cuatro componentes de administración:** usan el mapa único.
- **`src/context/SessionContext.tsx`:** `logout` devuelve `false` si bff no confirmó el cierre. La sesión local se limpia igual.
- **`src/components/layout/AppShell.tsx`, `src/lib/api/sessionCut.ts`, `src/routes/(auth)/login.tsx`:** si el cierre no se confirmó, el login se abre con el motivo `cierre_no_confirmado` y un aviso.
- **`tests/layout/session-topbar.test.tsx` y `tests/layout/cierre-sesion.test.tsx` (nuevos).**
  **Decisiones:** BRECHA-CONTRATO: el usuario de la sesión no trae nombre ni correo; la barra muestra el rol. «Jefe Operativo» con mayúsculas (como el resto de la app) queda pendiente de confirmar con Producto. Un menú de usuario en la barra con «Cerrar sesión» queda pendiente de decisión de diseño; el cierre sigue en el modal de Configuración.
  **Verificación:** `tsc`, `eslint` y `vitest` completo (129 archivos, 1994 pruebas) sin errores.
  **Archivos modificados:**
- `src/components/layout/SessionTopbar.tsx`, `AppShell.tsx`, `ConfiguracionModal.tsx`, `navigationConfig.ts`
- `src/lib/etiquetasRol.ts`, `src/lib/api/sessionCut.ts`, `src/context/SessionContext.tsx`, `src/routes/(auth)/login.tsx`
- `src/features/administracion/*` (mensajes y cuatro componentes), `src/features/emergencias/BandejaEmergencias.tsx`
- `tests/layout/session-topbar.test.tsx`, `tests/layout/cierre-sesion.test.tsx`, `tests/administracion/alta-usuario.test.tsx`
- `CHANGELOG.md`

## 2026:12:07 13:42

**Resumen:** Inicio por rol (tarjeta #40 de Trello): `/monitoreo` y `/jefe-operativo` redirigen a su pantalla real, «Reportes» se muestra como no disponible mientras E6 sea un stub, y las pruebas de inicio por rol cubren los nueve roles.

**Cambios:**

- **`src/routes/_private/monitoreo/index.tsx` y `src/routes/_private/jefe-operativo/index.tsx` (nuevos):** `/monitoreo` redirige a `/monitoreo/dashboard` y `/jefe-operativo` a `/jefe-operativo/panel` con `beforeLoad`, para que ya no queden en blanco. Se probó en navegador contra el bundle mock que no aparece el 404 visual que motivó el `useEffect` de `_private/index.tsx`.
- **`src/components/layout/navigationConfig.ts`:** `NavItem` gana `noDisponible` (texto para el usuario). La entrada «Reportes» lo usa con «Reportes en proceso de construcción» (`TEXTO_REPORTES_NO_DISPONIBLE`). Los roles que la veían la siguen viendo.
- **`src/components/layout/NavigationSidebar.tsx`:** la entrada con `noDisponible` se pinta atenuada, sin enlace y con `aria-disabled`. El texto no se pinta como una línea aparte: es el título de la entrada (al pasar el cursor) y su descripción accesible, expandida o contraída.
- **`src/routes/_private/reportes.tsx`:** la pantalla ya no muestra el código de historia «E6». Muestra el mismo texto. Solo se alcanza escribiendo la URL.
- **`tests/layout/initial-route.test.ts`:** cubre `cliente` y `cotizacion` y comprueba, para cada rol, que la ruta devuelta existe en el árbol de rutas.
- **`tests/layout/reportes-visibilidad.test.ts`:** además de la visibilidad por rol, comprueba que Reportes lleva `noDisponible`, que el texto no lleva códigos de historia y que ninguna otra entrada está marcada.
- **`tests/layout/raices-redirigen.test.ts` (nuevo):** carga el árbol de rutas real y comprueba las redirecciones de las dos raíces.
- **`tests/layout/reportes-en-construccion.test.tsx` (nuevo):** la barra lateral muestra Reportes sin enlace, deshabilitado y con el texto como título y descripción accesible, expandida y contraída, sin línea de texto aparte.
- **`e2e/inicio-por-rol.spec.ts` (nuevo):** en navegador contra el bundle mock, las dos redirecciones y que Reportes no navega.

**Decisiones:** la entrada «Reportes» se muestra como no disponible, con el texto «Reportes en proceso de construcción» (decidido por el lead del equipo; corregida la errata «constucción»). Dónde se pinta el texto (título y descripción accesible, no una línea visible) fue criterio de implementación.

**Verificación:** `pnpm run typecheck` y `pnpm run lint` sin errores. `vitest` completo: 127 archivos y 1988 pruebas, todas pasan. `playwright`: las 3 pruebas nuevas pasan; la suite completa (8 pruebas) pasó antes del último ajuste del menú y no se repitió completa.

**Archivos modificados:**

- `src/routes/_private/monitoreo/index.tsx`, `src/routes/_private/jefe-operativo/index.tsx`, `src/routes/_private/reportes.tsx`
- `src/components/layout/navigationConfig.ts`, `src/components/layout/NavigationSidebar.tsx`
- `tests/layout/initial-route.test.ts`, `tests/layout/reportes-visibilidad.test.ts`, `tests/layout/raices-redirigen.test.ts`, `tests/layout/reportes-en-construccion.test.tsx`
- `e2e/inicio-por-rol.spec.ts`
- `CHANGELOG.md`

## 2026:12:07 13:12

**Resumen:** Limpieza del panel interno (tarjeta #47 de Trello): el README solo cita archivos y comportamientos que existen, la tarea 14 de E8-T18 queda marcada como descartada y `MOTIVOS_CIERRE` lleva la marca de brecha contractual.

**Cambios:**

- **`README.md`:** se quitan las referencias a archivos inexistentes (`tests/tracking/parseTrackingPayload.test.ts`, `tests/contracts/sequences.test.ts`, `tests/degradation/mode.test.ts`, `tests/bandejas/claim.test.ts`, `tests/ui/FreshnessMark.test.tsx`, `e2e/journey.spec.ts`, `src/app/queryClient.ts`, `src/lib/api/generated/`). La sección de pruebas y el árbol de `src/` describen lo que hay. «Dónde vive el fetch» dice que los hooks usan `useQuery` y que la conversación y las emergencias usan `crearPolling` con `useState` y `useEffect`. Las piezas de tracking, SSE y degradación quedan como «Pendiente: aún no existe», con una nota de estado en esa sección y en «Reglas del cliente». Se corrige la fila de componentes UI (`@ai27-tech/ui`), se quita el script `gen:contracts` (no existe en `package.json`) y se avisa en «Decisiones abiertas» que la tabla no está reconciliada.
- **`.kiro/specs/e8-t18-emergencia-reaccion/tasks.md`:** la tarea 14 pasa de `[ ]` a `[-]` (descartada de V1, DEC-134, DT-15), con la convención de los otros specs.
- **`src/lib/contracts/cierreViaje.ts`:** comentario `BRECHA-CONTRATO` en `MOTIVOS_CIERRE`. `@ai27-tech/contracts` solo exporta el tipo `MotivoCierre`, no la lista como valor, ni en `tracer.48` (instalado) ni en `tracer.53` (último). El valor no cambia.

**Verificación:** `pnpm run typecheck` y `pnpm run lint` sin errores. `vitest` sobre `tests/viajes/cierreViaje.unit.test.ts` y `cierreViaje.property.test.ts`: 14 pruebas, todas pasan. No se corrió la suite completa ni `test:e2e`. `pnpm run format:check` falla en 512 archivos por fin de línea de esta máquina, no por estos cambios.

**Archivos modificados:**

- `README.md`, `CHANGELOG.md`
- `.kiro/specs/e8-t18-emergencia-reaccion/tasks.md`
- `src/lib/contracts/cierreViaje.ts`

## 2026:12:07 12:07

**Resumen:** Se ajusta el mock del 409 de asignar y se actualizan las marcas `BRECHA-CONTRATO` de esa brecha, tras la respuesta del equipo de `operacion`: es un defecto del backend ya decidido (`operacion` emitirá `recurso_no_disponible` y `transicion_no_permitida`), el contrato no cambia y no hace falta subir el pin. La decisión está pendiente de registro como DEC en el repo de contexto. No cambia contrato, operaciones ni facultades por rol.
**Cambios:**

- **`src/mocks/handlers.ts`:** el 409 de asignar un viaje que no está `APROBADO` vuelve a `conflicto`, como el backend, porque esa rama no tiene código definido ni en el contrato ni en `operacion`. Unidad reservada, unidad desactivada y transición no permitida siguen con los códigos del contrato. Comentarios actualizados a `tracer.53`.
- **Marcas `BRECHA-CONTRATO`:** `lib/api/viajeDetalle.ts` pasa de `tracer.48` a `tracer.53`, y `viajeDetalle.ts`, `useDetalleViaje.ts` y el mock aclaran que es un defecto del backend ya decidido. Cuando `operacion` lo corrija: ramificar por `codigo` y retirar las marcas (también en `DetalleViaje.tsx` y `adaptadorCrearViaje.ts`).
- **`tests/mocks/erroresBff.test.ts`:** el caso de viaje fuera de `APROBADO` espera `conflicto`; casos nuevos para unidad desactivada y unidad reservada (`recurso_no_disponible`).
  **Verificación:** `tsc --build --force` y `eslint` sobre los archivos tocados sin errores; `prettier --check` sobre los mismos archivos pasa. `vitest` completo: 125 archivos y 1961 pruebas, todas pasan. **No se probó** contra el BFF real.
  **Archivos modificados:**
- `src/mocks/handlers.ts`, `src/lib/api/viajeDetalle.ts`, `src/features/viajes/detalle/useDetalleViaje.ts`
- `tests/mocks/erroresBff.test.ts`
- `CHANGELOG.md`

## 2026:12:07 11:32

**Resumen:** El mock del BFF rechaza lo que rechazaría el BFF real, con la misma forma de error y los mismos códigos del contrato. Es la tarjeta de Trello «Modo mock: aplicar las reglas del BFF (estados, guardas y rol)». No cambia contrato, operaciones ni facultades por rol del portal: solo el modo mock. Las reglas se leyeron de `bff.yaml` en `pf-pkg-contracts` `v0.1.0-tracer.53`; el portal sigue instalando `tracer.48`.
**Cambios:**

- **Forma de error única:** las 13 respuestas de `src/mocks/handlers.ts` que usaban `{ mensaje }` o `{ error: { codigo } }` ahora salen del helper `respuestaError` con `{ codigo, mensaje }` (`_comunes.yaml`, `Error`). El cliente HTTP ya leía ambas formas. Códigos: `no_encontrado` (404), `prohibido` (403), `validacion` (400) y `no_autorizado` (401). Se corrige de paso el texto «Sesión finalizada», que tenía caracteres dañados.
- **Códigos del 409:** asignar responde `recurso_no_disponible` (único 409 que declara `asignarRecursos`) en sus tres rechazos: viaje fuera de `APROBADO`, unidad desactivada y unidad ya reservada. Una transición inválida responde `transicion_no_permitida`. La interfaz ya trataba ambos códigos como conflicto.
- **Reportes:** `GET /reportes/viajes` y `/reportes/estados` dejan de aceptar peticiones sin token. Sin token responden 401 y con un rol que no es de monitoreo, 403 (`reportes.ver`; DEC-152 #5).
- **Permisos por token:** se quitan `x-mock-rol-sin-facultad`, `x-mock-rol-sin-correccion`, `x-mock-reportes`, `x-mock-adjuntos` y la rama `prohibido` de `x-mock-expediente`. Esos handlers ya validaban el rol con `denegarAccesoViaje` y `autorizarMock`, y sus capacidades coinciden con el contrato. Se conservan las cabeceras que no son de permisos (`x-mock-frescura`, `x-mock-session-cut`, `x-mock-409-generico`, `x-mock-asignacion-conflicto`, `x-mock-expediente: inexistente` y las de cierre y adjunto).
- **Brecha contractual, sin cambio en el portal:** `operacion` responde el 409 genérico `conflicto` (`NewConflicto` en `internal/asignacion/servicio.go` y `internal/viajes/transicion.go`, ramas `pf-op-m` y `pf-op-d`), no `recurso_no_disponible` ni `transicion_no_permitida`. El mock sigue el contrato y la diferencia queda marcada `BRECHA-CONTRATO` en `handlers.ts`. Pendiente de reportar al equipo de `operacion`.
- **Fuera de alcance:** quedan 17 llamadas con `permitirSinToken` en conversaciones (8), emergencias (7), clientes (1) y `denegarAccesoViaje` en `alcance.ts` (1). Esta última es la guarda de 23 handlers de `/viajes/{id}/...`, así que esos handlers siguen aceptando peticiones sin token (el 403 por rol sí sale del token). Quitarlas todas rompe 52 pruebas de `BandejaConversaciones.test.tsx`, que usa un token de prueba que no se puede decodificar. Va en otra tarjeta.
  **Verificación:** `tsc --build --force`, `eslint` y `prettier --check` sin errores. `vitest` completo: 125 archivos y 1959 pruebas, todas pasan. La prueba nueva `tests/mocks/erroresBff.test.ts` tiene 15 casos y 8 fallan contra el `handlers.ts` anterior. En corridas intermedias fallaron por tiempo de espera `CrearViaje`, `CrearViajeRoles` y `Roster`; pasan solas y en la corrida final. **No se probó** contra el BFF real.
  **Archivos modificados:**
- `src/mocks/handlers.ts`
- `tests/mocks/erroresBff.test.ts`
- `CHANGELOG.md`

## 2026:12:07 10:15

**Resumen:** El login queda correcto para teclado y lector de pantalla, último criterio de la tarjeta de Trello «[Interno] Login: textos correctos, errores claros y sin controles vacíos». No cambia contrato, operaciones ni facultades por rol.
**Cambios:**

- **Foco:** el botón de envío se deshabilita mientras el login está en vuelo (`Button loading`) y el navegador suelta el foco. Si faltan datos, el foco va al primer campo con error, en el orden visual. Si el servidor rechaza el login, vuelve al campo contraseña. El aviso `role="alert"` lo anuncia el lector.
- **Campos obligatorios:** los tres campos llevan `aria-required="true"`. El asterisco de `FormField` es `aria-hidden`, así que el lector no los anunciaba como obligatorios.
- **Texto de ayuda:** el código de segundo factor lleva `helpText` («Código de 6 dígitos de tu app de autenticación»). El placeholder no basta como descripción. Se muestra cuando no hay error y el campo queda enlazado por `aria-describedby`.
- **Mostrar/ocultar contraseña:** pasa del `<button>` hecho a mano al `passwordToggle` de `Input` de la librería (con `aria-pressed` y foco visible propios). Se borra el estado `showPassword` y los iconos.
- **Sin cambio:** «¿Olvidaste tu contraseña?» sigue como `href="#"`; la tarjeta lo conserva hasta su historia.
  **Verificación:** `tsc --build --force` y `eslint` sin errores; `vitest` sobre `LoginForm.test.tsx`: 12 de 12, con pruebas nuevas de `aria-required`, texto de ayuda, foco al campo inválido, foco tras rechazo y mostrar/ocultar. **No se probó** con un lector de pantalla real.
  **Archivos modificados:**
- `src/features/sesion/LoginForm.tsx`, `tests/sesion/LoginForm.test.tsx`
- `CHANGELOG.md`

## 2026:12:07 09:46

**Resumen:** El login muestra el error del servidor en un aviso con `role="alert"` y con los textos que fijó Producto. Es la tarjeta de Trello «[Interno] Login: textos correctos, errores claros y sin controles vacíos». No cambia contrato, operaciones ni facultades por rol. `/two-factor` queda fuera, como dice la tarjeta: el segundo factor sigue en la misma pantalla y con un solo envío (decisión de Angel Arredondo, 2026-12-04, pendiente de registro como DEC).
**Cambios:**

- **`LoginForm.tsx`:** el error del servidor ya no se pinta como error del campo contraseña. Sale en un `Alert` de la librería (`variant="danger"`, `role="alert"`) sobre los campos. Las validaciones de campo vacío no cambian.
- **`useLogin.ts`:** credenciales o código inválidos: «Usuario, contraseña o código incorrectos». IdP no disponible (`red` o `degradado`): «No pudimos verificar tu identidad. Intenta en unos minutos». Los demás mensajes no cambian.
- **`lib/api/sesion.ts`:** el mensaje interno del `ApiError('invalidCredentials')` queda con el mismo texto.
- **Brecha contractual, sin cambio de código:** «El código expiró; usa el nuevo de tu app» no se puede mostrar. `bff.yaml` (`tracer.52`, `iniciarSesion`) responde el mismo 401 para una credencial inválida y para un segundo factor ausente, incorrecto o vencido. Pendiente de reportar al equipo del contrato.
  **Verificación:** `pnpm exec tsc --build --force` y `eslint .` sin errores. `vitest` sobre `tests/sesion`: pasa, con pruebas nuevas del aviso en `LoginForm.test.tsx` y los textos nuevos en `useLogin.test.tsx`.
  **Archivos modificados:**
- `src/features/sesion/LoginForm.tsx`, `src/features/sesion/useLogin.ts`, `src/lib/api/sesion.ts`
- `tests/sesion/LoginForm.test.tsx`, `tests/sesion/useLogin.test.tsx`
- `CHANGELOG.md`

## 2026:12:07 09:45

**Resumen:** La sesión reintenta la renovación del token cuando falla por red o por un 5xx, y los nombres de cliente se descargan una vez por sujeto. Es la tarjeta de Trello «Sesión: reintentar la renovación cuando falla la red». No cambia contrato, operaciones ni facultades por rol.
**Cambios:**

- **`SessionContext.tsx`:** si la renovación falla por red o 5xx, se reintenta con espera creciente (2, 4, 8 y 15 s de tope, sin pasar de la expiración del `accessToken`). Mientras tanto expone `renovacionFallida`. Un 401 sigue cerrando la sesión. Si el token expira sin renovarse, se ejecuta `cortarSesion()` (vuelve al login con el aviso de sesión finalizada y conserva el `redirect`). Antes el `catch` no hacía nada y la sesión caducaba sin aviso hasta el siguiente 401.
- **`AppShell.tsx`:** con `renovacionFallida` muestra un `Alert` de advertencia («No pudimos renovar tu sesión…») para que se guarde lo capturado antes del corte.
- **`lib/backoff.ts` y `lib/constants.ts`:** `backoffDelay` y las constantes `SESSION_RETRY_BASE_MS` (2 s) y `SESSION_RETRY_MAX_MS` (15 s).
- **`useNombresCliente.ts`:** depende del sujeto de la sesión y no del objeto `sesion`, así que renovar el token ya no vuelve a descargar la lista de clientes. Cancela la petición al desmontar o al cambiar de sujeto, y un fallo que no sea de sesión se registra con `console.error` en vez de descartarse (los consumidores siguen cayendo al id). `listarClientes` y `listarTodosClientes` aceptan un `signal` opcional.
  **Verificación:** `pnpm exec tsc --build --force` y `eslint .` sin errores. Pruebas nuevas en `SessionContext.test.tsx` (reintentos con espera creciente, renovación lograda, corte por expiración, 401 durante los reintentos, cancelación al cerrar sesión), `tests/lib/backoff.test.ts` y `tests/conversaciones/useNombresCliente.test.tsx`. La prueba «conserva la sesión ante un fallo de refresco» cambia: antes fijaba que no se reintentaba. Los mocks de sesión de `DashboardMonitoreo.test.tsx` y `DashboardRoles.test.tsx` ganan `usuario`, que la sesión real siempre trae. **Sin prueba automática:** el `Alert` de `AppShell` (la lógica que lo activa sí está probada).
  **Archivos modificados:**
- `src/context/SessionContext.tsx`, `src/components/layout/AppShell.tsx`, `src/features/conversaciones/useNombresCliente.ts`, `src/lib/api/clientes.ts`, `src/lib/constants.ts`, `src/lib/backoff.ts`
- `tests/sesion/SessionContext.test.tsx`, `tests/lib/backoff.test.ts`, `tests/conversaciones/useNombresCliente.test.tsx`, `tests/viajes/DashboardMonitoreo.test.tsx`, `tests/viajes/DashboardRoles.test.tsx`
- `CHANGELOG.md`

## 2026:12:04 14:25

**Resumen:** `pnpm audit --prod` deja de reportar avisos: `seroval` sube de 1.6.7 a 1.8.5 y `seroval-plugins` de 1.6.7 a 1.8.1 en el lockfile. Es el segundo bloque de la tarjeta de Trello «Build de producción: CSP, sin worker de mocks y dependencias parchadas». Los avisos eran altos (GHSA-97r2-qh9m-474h, GHSA-wp97-x4hv-qvhp y otros), con parche en `seroval >= 1.6.8`. No cambia código, contrato, operaciones ni facultades por rol.
**Cambios:**

- **`pnpm-lock.yaml`:** `pnpm update seroval seroval-plugins`. `seroval` llega por `@tanstack/react-router` > `@tanstack/router-core`, que lo declara como `^1.6.7`; la versión nueva queda dentro de ese rango, así que no hace falta un `overrides` ni subir el router. `package.json` no cambia. `seroval 1.8.5` tiene un día de publicada y pasa la política de `minimumReleaseAge` sin excepción.
- **Efecto en el panel:** `seroval` es código de SSR del router; en una SPA el impacto probable era bajo, y sigue sin usarse en el panel de forma directa.
  **Verificación:** `pnpm audit --prod`: sin vulnerabilidades. `pnpm typecheck` y `pnpm lint` sin errores. `pnpm test`: 1923 de 1923. `pnpm test:e2e`: 5 de 5. `vite build` sin modo: sin `mockServiceWorker.js`. **Fuera de alcance:** `pnpm audit` completo (con dependencias de desarrollo) reporta 25 avisos (1 crítico, 10 altos, 13 moderados, 1 bajo), en `undici`, `vite`, `brace-expansion`, `cross-spawn`, `minimatch`, `@vitest/mocker`, `source-map-js` y `zod`. No llegan al build de producción y la tarjeta pide `--prod`; no se tocaron.
  **Archivos modificados:**
- `pnpm-lock.yaml`
- `CHANGELOG.md`

## 2026:12:04 14:12

**Resumen:** El build de producción deja de publicar `mockServiceWorker.js`. El worker de MSW pasa de `public/` a `public-mock/`, y Vite usa esa carpeta como `publicDir` solo con `--mode mock`. Es el primer bloque de la tarjeta de Trello «Build de producción: CSP, sin worker de mocks y dependencias parchadas»; quedan fuera la CSP, el parche de `seroval`, el alcance del PAT y el job de build de producción. No cambia contrato, operaciones ni facultades por rol, ni el comportamiento del modo mock.
**Cambios:**

- **`vite.config.ts`:** `defineConfig` pasa a la forma con función y fija `publicDir: mode === 'mock' ? 'public-mock' : 'public'`. `public/` ya no existe (solo tenía el worker); queda libre para estáticos reales.
- **`public-mock/mockServiceWorker.js`:** movido con `git mv`, sin cambios de contenido. `package.json` (`msw.workerDirectory`) apunta a `public-mock`, así que el `postinstall` de msw lo actualiza ahí y no lo vuelve a poner en `public/`.
- **Rutas del worker:** `eslint.config.js`, `.prettierignore`, comentario de `pnpm-workspace.yaml` y la sección «El backend simulado» del README.
- **Sin cambios en** `dev:mock`, `build:mock`, `playwright.config.ts` ni `ci.yml`: todos usan `--mode mock`.
  **Verificación:** `vite build` sin modo: el artefacto no contiene `mockServiceWorker.js` ni `demo1234` en `assets/`. `vite build --mode mock`: el artefacto sí contiene el worker. `pnpm typecheck` y `pnpm lint` sin errores. `pnpm test:e2e`: 5 de 5. No se corrió `vitest run` (no se tocó código de `src/`). No hay en el repo una verificación automática que falle si el worker reaparece en producción; eso depende del job de build de producción de la tarjeta.
  **Archivos modificados:**
- `vite.config.ts`, `package.json`, `eslint.config.js`, `.prettierignore`, `pnpm-workspace.yaml`, `README.md`
- `public/mockServiceWorker.js` → `public-mock/mockServiceWorker.js`
- `CHANGELOG.md`

## 2026:12:04 12:49

**Resumen:** La sesión del panel deja de guardarse en el navegador: el `accessToken`, el `usuario` y el `refreshToken` viven solo en memoria, y recargar la página pide iniciar sesión de nuevo. Es la opción C del brief de la tarjeta «Sesión: no confiar en el rol ni en el token guardados en el navegador» (propuesta de Kiro, aceptada por Angel Arredondo el 2026-12-04 y registrada como DEC-162 en el repo de contexto). Reemplaza la rehidratación validada del commit `1549666` (entrada anterior de este archivo), que ya no tiene nada que rehidratar. Extiende a todo el contenido de la sesión lo que DEC-102 fijó para el `refreshToken`. No cambia contrato, operaciones ni facultades por rol.
**Cambios:**

- **`tokenStore`:** `cargar`, `guardar` y `limpiar` operan solo sobre variables del módulo. Se elimina la lectura y escritura de `localStorage`. El `usuario` no se guarda aparte: sale de los claims del `accessToken` al iniciar o refrescar (`parseSesion`).
- **Sesiones guardadas por versiones anteriores:** al cargar el módulo y en `limpiar` se borra la clave `ai27.panel.sesion`, para no dejar un token vivo en navegadores que ya la tenían. Nunca se lee.
- **Efecto para el usuario:** recargar la página, o abrir el panel en otra pestaña, lleva al login. Antes la sesión guardada solo servía hasta el siguiente 401, porque el `refreshToken` ya vivía en memoria.
- **Pruebas:** `tokenStore.test.ts` se reescribe (sesión en memoria, nada en `localStorage` ni `sessionStorage`, una recarga la pierde, borra la clave anterior y no rehidrata un rol editado). `tests/sesion/audienciaCliente.test.ts` pasa de «descarta una sesión persistida» a «no rehidrata una sesión guardada de audiencia Cliente».
- **Pendiente (otro repo):** el portal cliente guarda su sesión en `localStorage` con la clave `ai27.sesion` y DEC-102 #5 pide la misma política en los dos portales. Necesita su propia tarjeta. La duración del `accessToken` es de 5 minutos según el realm de Keycloak de `pf-svc-identidad` (`deploy/keycloak/realm-ai27.json`, `accessTokenLifespan: 300`, igual en `pf-id-d` y `pf-id-m`); no aparece en el contexto ni en el contrato, y no se verificó el valor del servidor desplegado. Con 5 minutos, guardar el token en el navegador casi no aportaba. La cookie `HttpOnly` sigue como evolución futura y exige cambiar el contrato.
  **Verificación:** `tsc --build --force`, `eslint --max-warnings=0` y `prettier --check` sin errores en los archivos tocados; `vitest run` 122 archivos y 1923 pruebas en verde. En una corrida previa, `CrearViajeRoles.test.tsx` falló una vez con la suite completa bajo carga (16 s) y pasó sola y en la corrida siguiente. No se probó contra un backend en ejecución ni se corrió `playwright`; los e2e solo usan `page.goto` en `/login`, así que no dependen de que la sesión sobreviva a una recarga.
  **Archivos modificados:**
- `src/lib/api/tokenStore.ts`, `src/lib/api/tokenStore.test.ts`, `src/lib/hooks/useInitialRoute.ts` (solo un comentario)
- `tests/sesion/audienciaCliente.test.ts`
- `CHANGELOG.md`

## 2026:12:04 12:32

**Resumen:** Al rehidratar la sesión guardada en el navegador, el panel ya no confía en el `usuario` ni en el rol persistidos: los toma de los claims del `accessToken`. Antes, editar `usuario.rol` en `localStorage` mostraba las pantallas de otro rol. Es coherencia de interfaz: la autoridad sigue siendo el BFF en cada petición (DEC-053). No cambia contrato, operaciones ni facultades por rol. Tarjeta de Trello «Sesión: no confiar en el rol ni en el token guardados en el navegador».
**Cambios:**

- **`tokenStore.cargarPersistida`:** deja de hacer `JSON.parse(raw) as Sesion`. Valida que `sesionId` y `accessToken` sean texto y `expiraEn` un número finito, decodifica el token con `decodificarClaims` y `rolValido`, y arma el `usuario` con el `sub`, el rol y la audiencia del token. El `usuario` guardado se ignora.
- **Sesión descartada:** si el JSON está roto, faltan campos o tienen otro tipo, el token no es un JWT, el rol no es uno de los ocho de DEC-045/DEC-053 o la audiencia no es Interno (DEC-054), se borra `ai27.panel.sesion` y el usuario inicia sesión de nuevo.
- **Pruebas:** `src/lib/api/tokenStore.test.ts` (14 casos), entre ellos el rol editado a `administrador` con un token de `jefe_operativo`, que queda como `jefe_operativo`.
- **Pendiente (no es de este PR):** si el `accessToken` y el `usuario` siguen persistidos en `localStorage` lo deciden Arquitectura y Seguridad, y debe registrarse como DEC. DEC-102 solo cubre el `refreshToken`, que ya vive en memoria. El panel no verifica la firma del token; el servidor la verifica en cada petición, así que un token falso con otro rol solo afectaría a la interfaz hasta la primera respuesta del BFF.
  **Verificación:** `tsc --build --force`, `eslint --max-warnings=0` y `prettier --check` sin errores en los archivos tocados; `vitest run` 122 archivos y 1931 pruebas en verde. No se probó contra un backend en ejecución ni se corrió `playwright`.
  **Archivos modificados:**
- `src/lib/api/tokenStore.ts`, `src/lib/api/tokenStore.test.ts`
- `CHANGELOG.md`

## 2026:12:04 11:09

**Resumen:** Valida en el cliente las tres entradas que llegan del exterior: el `redirect` del login, la URL de descarga de evidencia y el archivo a subir. Es defensa en profundidad; la validación definitiva sigue siendo del BFF y del almacén. Los límites de archivo y el esquema de la URL los fijó DEC-161 (Fabricio y Producto). No cambia contrato, operaciones ni facultades por rol. Tarjeta de Trello «Login y evidencia: validar redirección, URL de descarga y archivos a subir».
**Cambios:**

- **Login, `redirect`:** `lib/redireccion.ts` (`destinoRedirectSeguro`) acepta solo una ruta interna: empieza con `/` y no con `//` ni `/\`. También rechaza la barra invertida y los caracteres de control en cualquier posición, porque el navegador los normaliza (`/<tab>/sitio` termina siendo `//sitio`). La ruta `(auth)/login` descarta el valor inválido en `validateSearch`, y el login navega a `/`.
- **Descarga de evidencia:** `useEvidenciaViaje` abre la URL del BFF solo si usa `https:` (`urlDescarga.ts`). `http:` se permite únicamente en desarrollo (`import.meta.env.DEV`), nunca en un build de producción (DEC-161 #5). El marcador `https://almacen.local` y el S3 real usan `https` y pasan. Si el esquema no es válido, lanza `ErrorUrlDescargaInsegura` y `EvidenciaViaje` muestra un aviso sin abrir nada.
- **Subida de evidencia:** `validarArchivo.ts` rechaza, antes de pedir la intención de subida, un archivo vacío (el contrato exige `tamano_bytes >= 1`), uno de más de 10 MB o uno que no sea JPG, PNG, WebP, HEIC o PDF (DEC-161 #2 y #3), con un mensaje en `SubirEvidencia`.
- **Pendiente por DEC-161 #4:** el límite también se aplicará en el servidor (ola de contratos en `pf-pkg-contracts` y rechazo en `pf-svc-operacion`), pero se difiere hasta que exista el almacén real (S3, DT-14). Mientras tanto la pantalla es más estricta que el backend, y está aceptado.
- **Pruebas:** `tests/lib/redireccion.test.ts`, `tests/sesion/loginRedirect.test.ts`, `tests/viajes/validacionEvidencia.test.ts` y tres casos nuevos en `tests/viajes/EvidenciaViaje.test.tsx` (descarga no `https`, archivo demasiado grande y tipo no permitido, sin llamar al BFF). El caso del rechazo 400 del servidor usaba un `.bin`, que ahora se rechaza en el cliente; pasa a un `.png` para seguir probando el mensaje del servidor.
  **Verificación:** `tsc --build --force`, `eslint --max-warnings=0` y `prettier --check` sin errores en los archivos tocados; `vitest run` en verde. No se probó contra un backend en ejecución ni se corrió `playwright`.
  **Archivos modificados:**
- `src/lib/redireccion.ts`, `src/routes/(auth)/login.tsx`
- `src/features/viajes/evidencia/` (`urlDescarga.ts`, `validarArchivo.ts`, `useEvidenciaViaje.ts`, `EvidenciaViaje.tsx`, `SubirEvidencia.tsx`)
- `tests/lib/redireccion.test.ts`, `tests/sesion/loginRedirect.test.ts`, `tests/viajes/validacionEvidencia.test.ts`, `tests/viajes/EvidenciaViaje.test.tsx`
- `CHANGELOG.md`

## 2026:12:04 11:00

**Resumen:** El mapa de posiciones de la escolta deja su formateador propio de hora y antigüedad y usa `src/lib/fechas.ts` (DEC-156 #6-#7), el único módulo de fechas del panel. Se funde `pf-wfi-d` con el PR 43, que ya corrigió la fecha de la tarjeta de servicio.

**Cambios:**

- **Posiciones:** la hora usa `formatearFechaHora` y la antigüedad `formatearRelativo`. Se borran `formatearHoraPosicion` y `antiguedadPosicion` de `formatoPosicion.ts`; quedan `textoRumbo` y `textoVelocidad`, que no son fechas.
- **Formato visible:** la hora no cambia (`30 nov 2026, 14:05`). La antigüedad pasa de "hace 45 s" a "hace un momento" (menos de 1 min), y a partir de 24 h ya no se repite entre paréntesis.
- **Pruebas:** `PosicionesViaje.test.tsx` ajustada. La prueba de formato del detalle en `FechaHoraYEta.test.tsx` se conserva: `pf-wfi-d` no prueba el detalle renderizado.
  **Archivos modificados:**
- `src/features/viajes/posiciones/{SeccionPosicionesViaje.tsx,formatoPosicion.ts}`, `tests/viajes/PosicionesViaje.test.tsx`, `CHANGELOG.md`

## 2026:12:03 19:00

**Resumen:** El Lead decidió quitar «Últimos 7 días» del dashboard (DEC-160, enmienda DEC-136 #3, según la revisión del PR 43). Se vuelve al dashboard de una sola vista. Los cambios del commit `bc7463f` en el dashboard quedan sin efecto; la selección de la escolta y las sugerencias pequeñas se conservan.
**Cambios:**

- **Dashboard de monitoreo:** vuelve el estado de `3149b24`: una sola vista, los viajes en curso, con filtros de estado, cliente y fecha de creación, y la columna «Cliente». Se retiran de nuevo `TarjetaCambiosEstado.tsx` y `rangoUltimosSiete.ts`. El informe de auditoría y el CHANGELOG citan DEC-160 en lugar de «pendiente de registro».
- **Filtro «Creado»:** al haber una sola vista, `filtrarViajes` evalúa solo `creado_en` y se elimina la bandera `incluirCierre` que se agregó en `e53f839`. `FilaFiltrable` ya no tiene `cerrado_en`. El rótulo coincide con lo que se evalúa.
- **Pendiente para otro PR:** retirar el código muerto que deja la decisión: `VistaDashboard` y `reporteEstados` en `lib/api/reportes.ts`, sus mocks (`reporteEstadosMock` y el handler) y la rama `rango` de `tests/viajes/parametrosDashboard.property.test.ts`. No se hace aquí para no agrandar el PR.
  **Verificación:** `tsc --build --force` y `eslint . --max-warnings=0` sin errores; `vitest run` en verde. No se probó contra un backend en ejecución ni se corrió `playwright`.
  **Archivos modificados:**
- `src/features/monitoreo/dashboard/` (`DashboardMonitoreo.tsx`, `FilaKpis.tsx`, `TarjetaViajes.tsx`, `filtrosViajes.ts`, `kpis.ts`, `useDashboardMonitoreo.ts` y sus pruebas; se eliminan `TarjetaCambiosEstado.tsx` y `rangoUltimosSiete.ts`)
- `src/mocks/data.ts`, `tests/viajes/DashboardMonitoreo.test.tsx`, `tests/viajes/parametrosDashboard.property.test.ts`
- `docs/auditoria/2026-11-30-alineacion-contrato-tracer48.md`
- `CHANGELOG.md`

## 2026:12:03 18:10

**Resumen:** Atiende las sugerencias pequeñas de la revisión del PR 43. No cambia contrato, operaciones ni facultades por rol.
**Cambios:**

- **Emergencias (Reacción):** `EmergenciaShell` se remonta al cambiar el id de la ruta (`key={id}`), así que ya no se ve el caso anterior bajo la URL nueva.
- **Solicitudes, confirmar pago:** la fecha del pago no puede ser futura. El tope del campo es el menor entre el último día de la vigencia y hoy en la zona del panel; antes era solo el último día de la vigencia. El servidor sigue decidiendo la vigencia. Prueba nueva en `Solicitudes.test.tsx`.
- **Dashboard de monitoreo:** el filtro de fecha «Creado» de «En curso» ya no evalúa `cerrado_en`. `filtrarViajes` recibe `incluirCierre` (por omisión `true`) y el dashboard lo activa solo en «Últimos 7 días», cuyo rótulo es «Creado o cerrado». Prueba nueva en `filtrosViajes.test.ts`.
- **Formato:** `prettier` aplicado a `BandejaSolicitudes.tsx`, `HistoricoViaje.tsx`, `DashboardMonitoreo.tsx` y `Solicitudes.test.tsx`. Solo espacios y saltos de línea.
  **Verificación:** `tsc --build --force` y `eslint . --max-warnings=0` sin errores; `prettier` sin diferencias en los archivos del PR (`--end-of-line auto`); `vitest run` 118 archivos y 1860 pruebas en verde. La prueba de la fecha futura falla sin el arreglo. No se probó contra un backend en ejecución ni se corrió `playwright`.
  **Archivos modificados:**
- `src/routes/_private/emergencias/$id/route.tsx`
- `src/features/solicitudes/DialogosSolicitud.tsx`, `src/features/solicitudes/BandejaSolicitudes.tsx`, `tests/solicitudes/Solicitudes.test.tsx`
- `src/features/monitoreo/dashboard/{DashboardMonitoreo.tsx,filtrosViajes.ts,filtrosViajes.test.ts}`
- `src/features/viajes/historico/HistoricoViaje.tsx`
- `CHANGELOG.md`

## 2026:12:03 17:30

**Resumen:** Atiende la revisión del PR 43. Restaura la vista «Últimos 7 días» del dashboard, que contradecía DEC-136 #3 (DECIDIDA) sin una DEC que la enmendara, y corrige la selección obsoleta al asignar la escolta.
**Cambios:**

- **Dashboard de monitoreo:** se revierten `562f4fc` y `e0605d8`. Vuelven las dos vistas de DEC-136 («En curso» y «Últimos 7 días», con `reporteEstados` rotulado como cambios de estado) y se retiran el filtro de cliente y la columna «Cliente» que ese commit agregó. Se conserva el enlace «Ver todos los viajes» de `9bfed94`. El filtro de cliente queda para otro PR, con su decisión de producto.
- **Asignación de escolta (`AsignacionForm`):** la selección se concilia con las unidades asignables vigentes en cada render. Antes, una unidad que dejaba de ser asignable tras refrescar el roster (409/400) seguía en el `Set` y se reenviaba, y el botón seguía habilitado. Ahora no se envía y el botón se deshabilita si no queda ninguna. Prueba nueva: `asignacionForm.test.tsx`.
  **Verificación:** `tsc --build --force` y `eslint . --max-warnings=0` sin errores; `vitest run` 118 archivos y 1858 pruebas en verde. La prueba nueva falla sin el arreglo. En una corrida, `BandejaConversaciones.test.tsx` falló una vez con la suite completa bajo carga y pasó sola y en la corrida siguiente. No se probó contra un backend en ejecución ni se corrió `playwright`.
  **Archivos modificados:**
- `src/features/viajes/detalle/asignacionForm.tsx`, `src/features/viajes/detalle/asignacionForm.test.tsx` (nuevo)
- `src/features/monitoreo/dashboard/` (`DashboardMonitoreo.tsx`, `FilaKpis.tsx`, `TarjetaViajes.tsx`, `filtrosViajes.ts`, `kpis.ts`, `useDashboardMonitoreo.ts` y sus pruebas; vuelven `TarjetaCambiosEstado.tsx` y `rangoUltimosSiete.ts`)
- `src/mocks/data.ts`, `tests/viajes/DashboardMonitoreo.test.tsx`, `tests/viajes/parametrosDashboard.property.test.ts`
- `docs/auditoria/2026-11-30-alineacion-contrato-tracer48.md`
- `CHANGELOG.md`

## 2026:12:03 16:07

**Resumen:** Registra los dos commits de la rama `feature/auditoria-interno` posteriores a la entrada anterior, que no tenían entrada: el enlace del dashboard y la reestructuración de la vista de Reacción en rutas con pestañas. Es presentación y navegación: no cambia contrato, operaciones ni facultades por rol.
**Cambios:**

- **Dashboard de monitoreo:** «Ver todos los viajes» se ve como enlace (`text-primary` y `underline`); ya llevaba a `/viajes`, pero el reinicio de estilos de Tailwind lo dejaba como texto normal.
- **Emergencias (Reacción):** el caso deja de abrirse en un panel lateral de la bandeja y pasa a su propia ruta `/emergencias/$id`, con un cascarón (`EmergenciaShell`) análogo a `ViajeShell`: encabezado con estado y acciones del caso, y pestañas «Detalle» (`/emergencias/$id`) y «Bitácora» (`/emergencias/$id/bitacora`). El caso se carga una vez y las pestañas lo leen de `CasoEmergenciaContexto`. `/emergencias` queda como bandeja (`emergencias/index.tsx`) con métricas de los casos cargados, aviso de los casos propios en atención y el número de casos abiertos en el título de la pestaña del navegador. El detalle agrupa datos del servicio y ruta en tarjetas, el teléfono del custodio es un enlace `tel:` con botón para copiar y el estado del caso tiene su propio badge. Se retira `PanelCaso.tsx`. Las rutas siguen protegidas por `emergencia.bandeja`.
- **Componente local:** `EstadisticasBandeja.module.css`, marcado `BRECHA-UI` (a `Stat` de `@ai27-tech/ui` 0.3.0-beta.2 le falta una variante de énfasis), solo con tokens `--ui-*`.
  **Verificación:** `tsc --build --force`, `eslint . --max-warnings=0` y `vite build` sin errores; `vitest run` 117 archivos y 1858 pruebas en verde. No se probó contra un backend en ejecución ni se corrió `playwright`.
  **Archivos modificados:**
- `src/features/monitoreo/dashboard/DashboardMonitoreo.tsx`, `tests/viajes/DashboardMonitoreo.test.tsx`
- `src/features/emergencias/{BandejaEmergencias,DialogoResolucion,ListaCasos}.tsx`, `src/features/emergencias/etiquetas.ts`
- `src/features/emergencias/{BitacoraEmergencia,EmergenciaShell,EsqueletoEmergencia,EstadisticasBandeja,EstadoEmergenciaBadge,NavegacionEmergencia,ResumenEmergencia,TelefonoCustodio}.tsx`, `src/features/emergencias/CasoEmergenciaContexto.ts`, `src/features/emergencias/EstadisticasBandeja.module.css` (nuevos)
- `src/features/emergencias/PanelCaso.tsx`, `src/routes/_private/emergencias.tsx` (eliminados)
- `src/routes/_private/emergencias/index.tsx`, `src/routes/_private/emergencias/$id/{route,index,bitacora}.tsx` (nuevos)
- `tests/emergencias/BandejaEmergencias.test.tsx`, `tests/emergencias/polling.test.tsx`
- `CHANGELOG.md`

## 2026:12:02 13:50

**Resumen:** Revisión de la auditoría contra `tracer.48` antes de confirmarla en commits por área. Corrige un defecto de la regla de aprobación, una prueba que dependía de la zona del navegador y deja documentado el trabajo de DEC-156 que la entrada anterior no cubría.
**Cambios:**

- **Solicitudes:** «Aprobar» se bloquea de nuevo con la fecha del servicio vencida. `bloqueoAprobacion` comparaba un instante con `Z` usando una función que solo lee hora de pared del panel y nunca bloqueaba.
- **Pruebas:** `CrearViaje.test.tsx` espera el instante en `America/Mexico_City` (DEC-156 #6) y no el de la zona del navegador.
- **DEC-156 (ya en el árbol, sin entrada previa):** `src/lib/fechas.ts` con la zona y el formato del panel (#6 y #7), inicio del administrador en `/monitoreo/dashboard` (#4) y subtítulo del login (#8). Pendiente de #8: segunda pantalla para el código y mensajes de código vencido e IdP no disponible.
- **Dashboard:** una sola vista, los viajes en curso, sin pestañas ni selector de vista. Se retira «Últimos 7 días» (`reporteEstados`, cambios de estado) porque sus cifras no correspondían a la tabla; lo decidió el Lead y enmienda DEC-136 #3 (DEC-160). Filtros: estado, cliente (solo con viajes de dos o más clientes) y fecha de creación. La columna «Cerrado» (siempre vacía en «en curso») se cambia por «Cliente». `lib/api/reportes.ts` y los mocks de `reporteEstados` quedan sin uso; su retiro queda para otro PR.
- **Viajes:** comentario de `causaTransicion.ts` actualizado: la cancelación en nombre del cliente (DEC-156 #1 y #2, `tracer.49`) volverá a exigir motivo cuando el panel la ofrezca.
- **Informe de auditoría:** nueva sección 11 con lo anterior, la corrección del inicio del administrador y lo que `tracer.49` deja desactualizado de la sección 7.2.
  **Verificación:** `tsc --build --force` y `eslint . --max-warnings=0` sin errores; `vitest run --maxWorkers=3` 117 archivos y 1853 pruebas en verde. Cada commit de la rama compila por separado. No se probó contra un backend en ejecución ni se corrió `playwright`.
  **Archivos modificados:**
- `src/features/monitoreo/dashboard/` (`DashboardMonitoreo.tsx`, `FilaKpis.tsx`, `TarjetaViajes.tsx`, `filtrosViajes.ts`, `kpis.ts`, `useDashboardMonitoreo.ts` y sus pruebas; se eliminan `TarjetaCambiosEstado.tsx` y `rangoUltimosSiete.ts`)
- `src/mocks/data.ts`
- `tests/viajes/DashboardMonitoreo.test.tsx`
- `tests/viajes/parametrosDashboard.property.test.ts`
- `src/features/solicitudes/afordancias.ts`
- `src/features/viajes/detalle/causaTransicion.ts`
- `tests/viajes/CrearViaje.test.tsx`
- `tests/viajes/causaTransicion.test.ts`
- `docs/auditoria/2026-11-30-alineacion-contrato-tracer48.md`
- `CHANGELOG.md`

## 2026:11:30 18:00

**Resumen:** Auditoría del panel contra el contrato `tracer.48` y el backend promovido (`-m`: bff v0.1.26, operacion v0.1.23, mensajeria v0.1.12, identidad v0.1.10). La interfaz deja de ofrecer acciones que el backend rechaza y traduce los rechazos reales. Donde el backend y el contrato difieren, manda el backend y el código lleva `BRECHA-CONTRATO`.
**Cambios:**

- **Errores (`lib/api`):** un 400/422 es `kind: 'invalido'`, ya no `'red'` ("falla de conexión"). Un 2xx sin cuerpo (p. ej. el `201` de la nota de emergencia) es éxito.
- **Emergencias:** activar solo en `EN_TRANSITO`, `EN_DESTINO` y `EN_DESCARGA` (bff `admiteEmergencia`); en otro estado no terminal el botón sale deshabilitado con la explicación. Se traducen `viaje_no_admite_emergencia`, `transicion_invalida` y el 404 de activación. La nota ya no se reporta como fallo ni se duplica.
- **Conversaciones:** la escritura respeta `escritura_hasta`; en `tipo=solicitud` el administrador no reclama y sí interviene (envía y transfiere) por herencia (DEC-148 #20, #47); 403 sin reintento; `client_message_id` nuevo tras un 4xx.
- **Viajes:** alta y asignación con todas las unidades activas (roster completo), columna «Cliente de la unidad» con marca de préstamo, tipo de servicio y cliente en el detalle, mensajes reales para los 400/409 de asignación, fecha y ETA; refresco tras un 409 de transición; bandeja con estado legible y paginación por cursor; sin `PATRULLA_EN_CAMINO` en filtros.
- **Dashboard:** vista «Últimos 7 días» con `reporteEstados` (DEC-136 #3), indicador de frescura y "Sin clientes asignados" (DEC-149 #24).
- **Histórico, ficha y evidencia:** cerrar una estadía ya cerrada o resolver una incidencia ya resuelta (404 del backend) avisa y recarga sin sacar del viaje; cualquier 409 al abrir incidencia es "ya hay una abierta" y el botón se deshabilita con una en atención; GPS con todas las páginas; sondeo del escaneo acotado (el backend no escanea, todo queda `pendiente`).
- **Solicitudes:** no se aprueba con la fecha del servicio vencida, no se confirma un segundo pago tardío, la fecha del pago se acota a la vigencia, textos según el rol y `VENCIDA` con su propio badge.
- **Sesión y administración:** la caché se vacía al salir, al cortar la sesión y al entrar otro usuario; segundo factor obligatorio (DEC-094; código demo `123456`); una cuenta de cliente no entra al panel; refresco programado coordinado; una organización desactivada no se edita; se retiran códigos que no existen en contrato ni backend.
- **Permisos:** `solicitud.conversacion.reclamar` (COT) y `solicitud.conversacion.intervenir` (ADM).
- **Mocks:** códigos, orden de validación y forma de error `{ codigo, mensaje }` como el backend `-m`.
  **Verificación:** `vitest run` 116 archivos y 1821 pruebas en verde; `tsc --build --force`, `eslint . --max-warnings=0` y `vite build` sin errores. No se probó contra un backend en ejecución ni se corrió `playwright`.
  **Pendiente (backend, contrato o Producto):** documentar en el contrato `viaje_no_admite_emergencia`, `transicion_invalida`, los 409 `conflicto`/400 de asignación y transición, el 404 de estadía e incidencia, `sujeto_desactivado`/`autoescalamiento` de `fijarClientesSujeto`; guarda de rol de `asignarRecursos` y de `descargarViaje` (JO) en operacion; escáner de adjuntos; lectura de destinos de transferencia para `cotizacion` (Q-D); condiciones en `ViajeResumen`.

## 2026:11:30 14:20

**Resumen:** Rediseño visual de la rama `feature/mejora-ui-roles` con `@ai27-tech/ui`: barra lateral por grupos con modal de configuración (tema claro u oscuro), Solicitudes, Roster, Conversaciones, Catálogos y Administración. Es presentación: no cambia contrato, rutas ni facultades por rol. El pin a `tracer.48` y el alcance por rol de los mocks ya están en las dos entradas siguientes (12:37 y 12:20).
**Cambios:**

- **Barra lateral y cuenta:** las entradas se agrupan en Inicio, Operación y Gestión (`gruposVisiblesPara`; los grupos sin entradas para el rol no se muestran). La cuenta pasa a un `ConfiguracionModal` con datos del usuario, tema y cierre de sesión. `rolLabels` se mueve a `navigationConfig.ts`. El tema (`lib/tema.ts`) se guarda en `localStorage`, por omisión oscuro, y se aplica en `main.tsx` antes del primer render.
- **Router:** se quita el skeleton genérico de ruta pendiente (`defaultPendingComponent`); cada pantalla pinta su propio skeleton.
- **Solicitudes:** la bandeja y las conversaciones comparten `PageHeader` con `Tabs`. `DetalleSolicitud` se reordena en columna principal y columna lateral de acciones e histórico, con skeleton de la misma forma.
- **Roster:** `Roster`, `UnidadForm` y `ClientesMonitoristas` con componentes de la librería. En `UnidadForm` los custodios se buscan en un selector y se quitan con un clic, y los errores salen en su campo tras intentar guardar. Mismos permisos y mismas llamadas.
- **Conversaciones:** layout de dos paneles a pantalla completa (`ConversacionesLayout`), `ListaTrabajo`, `CabeceraConversacion`, `ListaMensajes` (burbujas por lado, separador de día, carga de mensajes anteriores sin mover la lectura), `Compositor` (Enter envía, Shift+Enter salto de línea) y skeletons con la forma de la pantalla. Excepción a `ai27-tech-library-first`: no usa la mensajería de la librería por indicación del equipo; pendiente de registrarse como DEC.
- **Catálogos:** pestañas con contador, `FilterTable` y `Pagination`, formularios con `FormField`, y validaciones de captura como funciones puras (`validaciones.ts`). Sin CSS propio.
- **Administración:** `SeccionUsuarios` y `SeccionOrganizaciones` con `FilterBar`, `Table` y `Pagination`. El alta de usuario pasa a `GrupoRadios` para el rol. La paginación por cursor admite saltar a una página ya visitada.
- **Componentes locales:** `EnlaceAccion` (botón con aspecto de enlace) y `GrupoRadios`, marcados como brecha de UI. El inventario completo, con propuestas para la librería y cuatro defectos observados, está en `.kiro/specs/estilos-propios-conversaciones-catalogos/BRECHAS-UI.md`.
- **Mocks de emergencias:** al reclamar, `responsable_id` es el `sub` del token de quien reclama, para que la interfaz le ofrezca resolver.
- **Pruebas:** nuevas o ampliadas en `tests/layout` (grupos, tema, configuración de cuenta), `tests/administracion` (alta de usuario, paginación por cursor), `tests/catalogos`, `tests/roster`, `tests/solicitudes` y `tests/conversaciones`. `e2e/roster.spec.ts` se actualiza al formulario nuevo de unidad: vehículo y custodio son selectores con búsqueda (antes botones y casillas) y el paso de página usa el botón "Next page" de `Pagination`, que ya no muestra el número de página.
  **Verificación:** `vitest run` 114 archivos y 1694 pruebas en verde; `tsc --build --force` y `eslint .` sin errores. `prettier --check` pasa sobre los archivos de la rama; con el checkout de Windows en CRLF, `pnpm run format:check` avisa de todo el repo por los saltos de línea. `playwright test` (`CI=1`, 2 workers): 5 pruebas en verde tras actualizar `e2e/roster.spec.ts`, que antes fallaba en CI. La prueba manual en `dev:mock` no se ejecutó.
  **Pendiente:**
- Registrar como DEC la excepción de Conversaciones sin la mensajería de la librería (BRECHAS-UI).
- Migrar a la librería los componentes locales cuando publique el equivalente (`MasterDetail`, lista seleccionable, `PanelHeader`, `Button variant="link"`, `RadioGroup`).
  **Archivos modificados:**
- `src/components/layout/{AppShell,NavigationSidebar,SessionTopbar}.tsx`, `src/components/layout/navigationConfig.ts`, `src/components/layout/ConfiguracionModal.tsx` (nuevo)
- `src/components/acciones/EnlaceAccion.{tsx,module.css}` (nuevo), `src/components/formularios/GrupoRadios.tsx` (nuevo)
- `src/lib/tema.ts` (nuevo), `src/main.tsx`, `src/app/router.tsx`, `src/routes/_private/jefe-operativo/panel.tsx`
- `src/features/solicitudes/{Solicitudes,BandejaSolicitudes,DetalleSolicitud}.tsx`, `src/features/solicitudes/useSolicitudes.ts`
- `src/features/roster/{Roster,UnidadForm,ClientesMonitoristas,ClientesMonitoristaForm}.tsx`, `src/features/roster/useRoster.ts`
- `src/features/conversaciones/{ConversacionesLayout,CabeceraConversacion,Compositor,EtiquetasConversacion,ListaMensajes,SkeletonsConversaciones}.tsx` (nuevos), `src/features/conversaciones/{useCargaAlFinal.ts,conversaciones.module.css}` (nuevos), `src/features/conversaciones/{BandejaConversaciones,ListaTrabajo,PanelConversacion}.tsx`
- `src/features/catalogos/{Catalogos,CustodioForm,VehiculoForm}.tsx`, `src/features/catalogos/{EstadoCatalogo,SeccionCatalogo,SeccionCustodios,SeccionVehiculos}.tsx` (nuevos), `src/features/catalogos/validaciones.ts` (nuevo)
- `src/features/administracion/{Administracion,AdministracionAutorizada,AltaUsuarioDialog,OrganizacionFormDialog,PanelUsuario,SeccionOrganizaciones,SeccionUsuarios}.tsx`, `src/features/administracion/{mensajes,paginacionCursor}.ts`
- `src/mocks/emergencias.ts`, `src/mocks/browser.ts`
- `.kiro/specs/estilos-propios-conversaciones-catalogos/BRECHAS-UI.md` (nuevo)
- `tests/layout/{configuracion-cuenta.test.tsx,grupos-navegacion.test.ts,tema.test.ts}` (nuevos), `tests/layout/{navigation-visibility.test.ts,requiere-capacidad.test.tsx}`
- `tests/administracion/{alta-usuario.test.tsx,paginacion-cursor.test.ts}` (nuevos), `tests/administracion/{dod-acceso-administracion,encabezado-administracion,panel-y-secciones}.test.tsx`
- `tests/catalogos/validaciones.test.ts` (nuevo), `tests/catalogos/Catalogos.test.tsx`
- `e2e/roster.spec.ts`
- `tests/roster/Roster.test.tsx`, `tests/solicitudes/{Solicitudes,TransferirSolicitud}.test.tsx`, `tests/conversaciones/BandejaConversaciones.test.tsx`
- `CHANGELOG.md`

## 2026:11:30 12:37

**Resumen:** El panel y sus mocks pasan a `@ai27-tech/contracts@0.1.0-tracer.48` (roles por operación, DEC-152). El contrato es la fuente de verdad: donde el mock o la matriz de capacidades decían otra cosa, se corrigen. `tracer.48` solo cambia descripciones; no cambia ninguna forma.
**Cambios:**

- **Pin del contrato:** `package.json`, `pnpm-workspace.yaml` y `pnpm-lock.yaml` de `tracer.47` a `tracer.48`.
- **Matriz de capacidades (`lib/permisos`):** `clientes.listar` pasa a cualquier rol interno (listado compartido para el selector y los nombres de la bandeja, DEC-152 #15). Nueva `conversacion.atender` (marcar atendida y registrar recibos): `ejecutivo` y `cotizacion`; el administrador queda como excepción declarada, porque en chats de viaje solo lee, reclama, envía y libera su propio reclamo (DEC-152 #11).
- **Interfaz de conversaciones:** el administrador ya no ve "Marcar atendida" ni envía recibos de lectura en chats de viaje (en solicitudes sigue registrando recibos). Todos los roles internos resuelven el nombre del cliente en la bandeja, incluidos `ejecutivo`, `supervisor`, `coordinador` y `cotizacion`.
- **Fecha y hora del servicio:** el formulario rechaza una fecha pasada o igual al momento de guardar, como el contrato (`400`, DEC-152 #14).
- **Mocks:** `GET /clientes` para todo rol interno; vehículos y custodios los leen Jefe Operativo, Coordinador y Administrador y los escriben Coordinador y Administrador; `obtenerAsignacion` da `403` a `ejecutivo`, `reaccion` y `cotizacion`; `completarFechaHora` da `400` con fecha pasada; el administrador no marca atendida ni registra recibos en chats de viaje.
- **Mocks, corrección de un exceso mío:** se quita el filtro por cliente de la bandeja de conversaciones del Supervisor y el Coordinador. La bandeja es única y no se acota por cliente ni por tenant (DEC-129, DEC-131).
- **Pruebas:** se ajustan Catálogos (el Coordinador ya lee y escribe), Solicitudes (Cotización pide `/clientes`) y Fecha y hora (fecha futura). Nuevas: `tests/viajes/FechaHoraFormFutura.test.tsx`, el Administrador en `BandejaConversaciones.test.tsx` y los casos de `tracer.48` en `tests/mocks/alcancePorRol.test.ts`.
  **Pendiente:**
- `CONTEXT.md` dice que el monitoreo se acota por `unidad`; el contrato y el código lo acotan por cliente (DEC-149 #18). El glosario está desactualizado (repo de contexto; no se tocó).
- El contrato no lista roles para `descargarViaje` ni para los reportes; que el Jefe Operativo no los vea sigue saliendo de la matriz de la interfaz.
  **Archivos modificados:**
- `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `README.md`, `CHANGELOG.md`
- `src/lib/permisos/{capacidades,excepciones,permisos.test}.ts`
- `src/features/conversaciones/{BandejaConversaciones,PanelConversacion}.tsx`, `src/features/conversaciones/useConversacion.ts`, `src/features/viajes/detalle/fechaHoraForm.tsx`
- `src/mocks/{data,handlers,roster}.ts`
- `tests/mocks/alcancePorRol.test.ts`, `tests/catalogos/Catalogos.test.tsx`, `tests/solicitudes/Solicitudes.test.tsx`, `tests/viajes/FechaHoraYEta.test.tsx`, `tests/viajes/FechaHoraFormFutura.test.tsx` (nuevo), `tests/conversaciones/BandejaConversaciones.test.tsx`

## 2026:11:30 12:20

**Resumen:** Los mocks pasan a una sola fuente de verdad y cada rol ve solo lo que le corresponde. Antes solo `GET /viajes` filtraba por cliente; el detalle, la ficha, el histórico, el expediente, los reportes, las conversaciones y las emergencias devolvían datos de cualquier cliente a cualquier rol, y el alcance del Monitorista era una lista fija por rol que el Roster no podía cambiar.
**Cambios:**

- **Directorio único (`src/mocks/directorio.ts`):** personas, jerarquía y "mis clientes" viven en un solo lugar. Administración, Roster y los filtros de alcance leen y escriben el mismo estado. Las ocho cuentas demo existen como usuarios, con el `sub` de su token. Si el Jefe Operativo reasigna un cliente a un Monitorista, ese Monitorista lo ve (o deja de verlo) en Viajes, Dashboard y Reportes. Se elimina la copia de sujetos del roster y los tres handlers duplicados de `/sujetos` (`handlersSujetosConsulta` los comparte).
- **Alcance y capacidad en los handlers (`src/mocks/alcance.ts`):** todo lo que cuelga de un viaje responde `403` sin la capacidad del rol y `404` si el viaje es de un cliente fuera del alcance. Cubre detalle, transiciones (la capacidad depende del destino), ETA, fecha y hora, asignación, ficha, bitácora, incidencias, estadías, expediente, adjuntos, escolta y emergencias del viaje. Reportes y dashboard cuentan solo los viajes del alcance, así que cuadran con la lista. Conversaciones: `403` por capacidad; el Supervisor y el Coordinador solo ven las de sus clientes. Emergencias: la bandeja es de Reacción, Supervisor y Coordinador; reclamar y resolver, solo de Reacción.
- **Datos coherentes entre pantallas:** las conversaciones demo apuntan al viaje y al cliente que tienen en el almacén (antes el `viaje_id` se calculaba del id y no coincidía). La bitácora, las estadías y los adjuntos pasan al registro del viaje (almacén v4): el reinicio y la persistencia los alcanzan y el expediente sale de la misma fuente. La bitácora la firma quien la registra. El expediente muestra el estado real del viaje. La aptitud de la escolta sale del roster simulado, no de dos unidades fijas. Aprobar una solicitud crea el viaje con el mismo id y cliente.
- **Semilla:** nuevo Monitorista (Sergio, `CLI-1003`) y jerarquía Coordinador, Supervisor, Monitorista para las cuentas demo. Ids de alta de usuario sin choque con los sembrados.
- **Pruebas:** `tests/mocks/alcancePorRol.test.ts` (54 casos) cubre alcance por cliente, capacidad por rol, reasignación en el Roster, reportes, conversaciones, emergencias y los flujos entre pantallas. Se ajusta `panel-y-secciones.test.tsx`, que daba por hecho que había un solo Monitorista activo.
- **README:** sección "Coherencia entre pantallas y alcance por rol".
  **Verificación:** `vitest run` 113 archivos y 1676 pruebas en verde (antes 112 y 1622); `tsc --build --force` y `eslint` sin errores.
  **Pendiente:**
- La bandeja de emergencias del Supervisor y del Coordinador muestra todos los casos, como dice el spec ("ver todos los casos"). Si deben limitarse a sus clientes, es un cambio de una línea en `emergencias.ts`; hay que confirmarlo con Producto.
- El Ejecutivo ve la bandeja de conversaciones completa: ninguna fuente define alcance por cliente para ese rol.
- Las organizaciones de Administración ("Transportes Norte") y los clientes del catálogo ("Cliente Norte") no están relacionados en los mocks.
  **Archivos modificados:**
- `src/mocks/directorio.ts` (nuevo), `src/mocks/alcance.ts` (nuevo)
- `src/mocks/administracion.ts`, `src/mocks/roster.ts`, `src/mocks/data.ts`, `src/mocks/handlers.ts`, `src/mocks/almacen-viajes.ts`, `src/mocks/emergencias.ts`, `src/mocks/solicitudes.ts`
- `tests/mocks/alcancePorRol.test.ts` (nuevo), `tests/administracion/panel-y-secciones.test.tsx`
- `README.md`, `CHANGELOG.md`

## 2026:11:25 15:52

**Resumen:** Se corrigen las dos pruebas e2e que fallaron en GitHub (`login.spec.ts` y `session-cut.spec.ts`). Ninguna era un defecto de la aplicación: una usaba una cuenta sin permiso para la pantalla que probaba, y la otra no tenía margen para la latencia del bundle mock.
**Cambios:**

- **`e2e/login.spec.ts`:** la prueba "credenciales válidas conceden sesión y navegan al destino" entraba con `operador@demo.ai27`, que es Jefe Operativo. El dashboard de monitoreo no es de ese rol (DEC-149 #8), así que la app mostraba "sin permiso" y el encabezado "Dashboard de Monitoreo" nunca aparecía. Ahora entra con `monitorista@demo.ai27`.
- **`playwright.config.ts`:** se sube el tiempo de espera de las aserciones (`expect.timeout`) de 5 s a 15 s. El bundle mock espera 2,5 s en cada petición de la API (`LATENCY_MS` en `src/mocks/browser.ts`), y el flujo de `session-cut.spec.ts` encadena login, lista y refresh, que tardan unos 8 s. El corte de sesión sí funcionaba.
  **Verificación:** las cinco pruebas e2e pasan en local con `CI=1` y dos workers (`login` 3, `session-cut` 1 y `roster` 1). Antes fallaban dos, de forma reproducible. `eslint e2e playwright.config.ts` y `tsc --build --force` sin errores.
  **Pendiente:**
- La latencia de 2,5 s del mock viene del cambio de la barra de progreso (`PageProgress`); si se prefiere no alargar las esperas, se puede bajar la latencia solo para los e2e.
  **Archivos modificados:**
- `e2e/login.spec.ts`
- `playwright.config.ts`
- `CHANGELOG.md`

## 2026:11:25 15:41

**Resumen:** Afinación de acciones y vistas por rol, módulo a módulo (spec `afinacion-roles-modulo-a-modulo`; DEC-149 y DEC-152). El panel decide qué ve y qué hace cada uno de los nueve roles con una sola política de capacidades (`lib/permisos`), sube `@ai27-tech/contracts` de `tracer.40` a `tracer.47`, cambia "mis unidades" por "mis clientes", separa `403` de `404`, agrega el módulo de solicitudes (cotización, pago, aprobación y su conversación) y se adapta a la ruptura de `tracer.45`. La rama lleva además tres cambios que no son de roles: el formulario de crear viaje, la barra de progreso de la página y un parche de la línea del tiempo del detalle.
**Cambios:**

- **Política de capacidades:** nuevo `src/lib/permisos` (`capacidades.ts`, `excepciones.ts`, `puede.ts`, `roles.ts`, `transiciones.ts`). Es de lista blanca: un rol que la matriz no nombra niega la capacidad, incluido `cotizacion` (noveno rol). El administrador hereda toda capacidad salvo las excepciones declaradas con su fuente (bandeja de emergencias, reclamar, devolver, transferir y resolver emergencias, y `obtenerMiAlcance`). `puedeArmarRoster`, `puedeUsarMonitoreo`, `puedeCerrar`, `puedeAdministrar`, `puedeCorregirIncidencia` y las afordancias de emergencias pasan a ser adaptadores sobre `puede`.
- **Navegación y rutas:** `NAV_ITEMS` usa un solo modelo con capacidad y se retira `ocultarPara`. `RequiereCapacidad` y `SinPermiso` muestran "sin permiso" sin cerrar la sesión y sin pedir los datos del recurso. Entradas nuevas: Panel y Solicitudes. `cotizacion` aterriza en la bandeja de solicitudes. Catálogos para Jefe Operativo (lectura), Coordinador y Administrador; Reportes sin cambio de roles.
- **Viajes:** la bandeja muestra Cliente y Escolta y, con la lista vacía, distingue "sin clientes asignados" de "sin viajes" con `obtenerMiAlcance` (solo monitorista, supervisor y coordinador). Crear viaje se habilita al administrador. El detalle filtra las acciones por estado y rol, y se retiran aprobar, rechazar y la fecha previa a aprobar, que pasan a solicitudes. La ficha queda en solo lectura para el Jefe Operativo y no se pide a ejecutivo, reacción ni cotización. El histórico y el expediente aplican sus capacidades.
- **Errores:** `403` se muestra como "sin permiso" sin reintentar y `404` como "no encontrado" o "ya no disponible", sin hablar de permisos. Se corrige el texto que decía "rol o alcance".
- **Emergencias y conversaciones:** la entrada de menú de emergencias es para reacción, supervisor y coordinador. El administrador activa emergencias y opera el chat del viaje; el servidor puede responderle `403` o `404` hasta que `mensajeria` cambie. Supervisor y coordinador leen las conversaciones sin acciones. No se ofrece transferir en viaje ni en emergencias (DT-28).
- **Roster y administración:** "mis clientes" con `fijarClientesSujeto` reemplaza "mis unidades"; solo se ofrecen clientes activos, y uno asignado que se desactivó se muestra como desactivado y se quita del payload. La unidad lleva el campo opcional "cliente al que sirve". El selector de rol ofrece los nueve valores.
- **Solicitudes (nuevo):** `src/features/solicitudes` con bandeja y detalle por capacidad. El Jefe Operativo solo ve las solicitudes `PAGADO` y sin datos comerciales (`cotizacion` y `pago` en `null` significan "oculto"). Acciones por rol: aprobar y rechazar (Jefe Operativo y administrador), cotizar, reprogramar y confirmar pago, también el tardío desde `VENCIDA` (cotización y administrador), y revertir pago (solo administrador). Moneda fija `MXN`, monto desde cero y fecha del servicio futura. Conversación de la solicitud y transferirla a otro usuario `cotizacion`, con el destino de `listarSujetos?rol=cotizacion&activo=true`.
- **Mocks:** `autorizarMock` aplica la política a los handlers; filtro por "mis clientes", `403` por rol, `404` fuera de alcance, `obtenerMiAlcance`, `fijarClientesSujeto` y solicitudes con las guardas del contrato.
- **Dependencias:** `@ai27-tech/contracts` de `0.1.0-tracer.40` a `0.1.0-tracer.47` y `@ai27-tech/ui` de `0.3.0-beta.1` a `0.3.0-beta.2`; se amplían las versiones permitidas en `pnpm-workspace.yaml`. Se retiran los estados que `tracer.45` quitó del viaje.
- **Sin relación con roles (entraron en la misma rama):** `CrearViaje.tsx` se reestructura con una vista previa de la solicitud (`SolicitudVistaPrevia.tsx`) y la captura de fecha y hora (`fechaHora.ts`), alineada con el portal del cliente; `PageProgress.tsx` reemplaza a `RouteProgressBar.tsx` con el `ProgressBar` de la librería; `progresoViaje.module.css` es un parche temporal marcado `BRECHA-UI` para la línea del tiempo horizontal.
- **Pruebas:** nuevas por rol en viajes, ficha, histórico, expediente, dashboard, emergencias, conversaciones, roster, administración, catálogos, solicitudes y la tabla de la política.
- **Documentación:** spec `afinacion-roles-modulo-a-modulo` (requisitos, diseño, tareas, brechas y diagramas de roles y Happy Paths); el spec `alineacion-ui-roles-capacidades` queda marcado como reemplazado.
  **Verificación:** `tsc --build --force` sin errores; `eslint .` sin errores; `vitest run`: 106 archivos y 1531 pruebas en verde; `npm run build:mock` compila. `prettier --check .` informa 311 archivos, entre ellos archivos que la rama no toca; los archivos nuevos revisados pasan. No se ejecutó `test:e2e`, no se revisó en navegador y nada se probó contra un backend real.
  **Pendiente:**
- Backend y contrato (tareas del Lead): el servidor aún no devuelve `403` al Jefe Operativo en avanzar el viaje, ETA, estadías y bitácora; activar emergencia, el chat del viaje y la escritura de Catálogos del Coordinador siguen respondiendo `403` o `404`; `listarSujetos` no está abierto a `cotizacion` (el selector de transferir da `403` hasta entonces); los roles por operación se documentan en la ola `tracer.48`, en espera.
- Sin definir: nombre del responsable y transferir en viaje y emergencias (DT-28); botones de override conversacional (PM-008).
- Cerrar DT-24 en el repo de contexto lo registra el Lead.
  **Archivos modificados:**
- `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`
- `src/lib/permisos/*` (nuevos), `src/components/permisos/*` (nuevos), `src/components/layout/*`
- `src/routes/_private/*`, `src/routes/__root.tsx`, `src/app/router.tsx`, `src/app/shell/PageProgress.tsx` (nuevo), `src/components/layout/RouteProgressBar.tsx` (eliminado)
- `src/features/viajes/*` (incluye `useMiAlcance.ts`, `crear/SolicitudVistaPrevia.tsx`, `crear/fechaHora.ts` y `detalle/progresoViaje.module.css`, nuevos, y `detalle/decisionSolicitud.ts`, eliminado)
- `src/features/solicitudes/*` (nuevo), `src/features/conversaciones/*`, `src/features/emergencias/*`, `src/features/monitoreo/*`
- `src/features/roster/*` y `src/features/administracion/*` (se eliminan `UnidadesMonitoristas*`, `useUnidadesMonitoristas.ts` y `opcionesUnidades.ts`)
- `src/features/catalogos/*`
- `src/lib/api/*` (incluye `solicitudes.ts` y `usuarios.ts`, nuevos), `src/lib/contracts/*`, `src/lib/hooks/*`
- `src/mocks/*` (incluye `autorizacion.ts` y `solicitudes.ts`, nuevos)
- `src/styles/globals.css`
- `tests/*` (viajes, administracion, solicitudes, emergencias, layout, catalogos, roster, sesion, conversaciones)
- `.kiro/specs/afinacion-roles-modulo-a-modulo/*` y `.kiro/specs/alineacion-ui-roles-capacidades/*`

## 2026:11:18 17:14

**Resumen:** Rediseño de las pestañas del viaje (Detalle, Ficha técnica, Histórico y Expediente) con `@ai27-tech/ui`. La ficha se edita en un modal, el histórico lee todas las páginas de bitácora, estadías e incidencias, y las emergencias activas se muestran como alerta en el detalle.
**Cambios:**

- **Ficha técnica:** dos columnas: contexto de solo lectura a la izquierda, ficha confirmada y edición a la derecha. La ficha muestra tracto, contenedores en tabla y GPS como badges con su identificador. La edición pasa a un modal y el borrador vive en el padre, así que cerrar sin guardar no pierde lo capturado. Guardar cierra el modal y muestra un toast. Se quita el `Card` envolvente del editor, porque su `overflow: hidden` impedía que la barra «Guardar ficha» quedara fija. El esqueleto de carga tiene la forma de la vista.
- **Detalle del viaje:** datos del viaje y escolta con `Section`; ruta con `Timeline`; escolta con un bloque por unidad. La alerta de emergencias activas va junto a la de incidencia: roja si hay casos sin atender y ámbar si todos están en atención. Se quita el aviso verde de éxito de la activación.
- **Histórico del viaje:** la bitácora pasa a bloques con autor, hora y texto, en un contenedor con scroll de 24rem que baja a la última nota. Las estadías van en tabla a ancho completo, con badges de autorización y estado, duración «En curso» para las abiertas y confirmación al cerrar, porque el cierre no se puede deshacer. Las incidencias van en bloques. Los formularios de nota, estadía e incidencia van en modales. Motivo y autorización se muestran con etiquetas en español (`etiquetas.ts`). Cada sección va en una tarjeta con `Section` y separador.
- **Lectura completa de listas paginadas:** bitácora, estadías e incidencias solo leían la primera página, así que las entradas nuevas no aparecían. `leerTodasLasPaginas` sigue `cursor_siguiente` hasta el final.
- **Expediente y evidencia:** la descarga va en una `Section` con el botón en el encabezado, que muestra estado de carga con `loading`; el contenido se lista con badges y los errores van en `Alert`. La evidencia avisa que el almacén de V1 aún no está listo, muestra el motivo cuando un adjunto no es descargable, abre el selector de archivo con un botón que muestra el nombre elegido y limpia la selección tras una subida exitosa.
- **Emergencias:** la lista de casos se carga una sola vez en el detalle, y la comparten la alerta y el carril. `useEmergenciasViaje` acepta `habilitado` para no pedir la lista a roles sin carril. Los errores de activación siguen como alerta roja.
- **Pruebas:** nuevas `FichaConfirmadaLectura` y `FichaModalEdicion`. Se ajustan `FichaEditor`, `FichaTecnicaViaje`, `HistoricoViaje`, `ExpedienteViaje`, `EvidenciaViaje` y `activacion` a la nueva disposición. Se agregan pruebas de paginación de bitácora y estadías, de la confirmación al cerrar una estadía y de la alerta de emergencias.
  **Verificación:** `tsc --noEmit` sin errores. `eslint` sin errores en `src/features/viajes`, `src/features/emergencias` y `tests/emergencias`. Pruebas de `tests/viajes` y `tests/emergencias`: 307 de 307 en verde. No se revisó en navegador.
  **Pendiente:**
- Revisión visual de las pestañas en navegador: ancho de columnas, scroll de bitácora y altura igual de las tarjetas de la fila superior.
- Texto de resolución de incidencias: `ResolucionIncidenciaEntrada.resolucion` es obligatorio en el contrato. Mostrarlo o dejar de pedirlo requiere cambios en `pf-pkg-contracts` y `operacion`.
- Textos de trabajo pendientes de aprobación de Producto: aviso del almacén de evidencia y alerta de emergencias activas.
- Un caso de emergencia resuelto y no cerrado no genera alerta.
- La paginación completa de estadías e incidencias se verificó con MSW, no contra el backend real.
  **Archivos modificados:**
- `src/features/viajes/ficha/FichaTecnicaViaje.tsx`
- `src/features/viajes/ficha/FichaEditor.tsx`
- `src/features/viajes/historico/HistoricoViaje.tsx`
- `src/features/viajes/historico/useHistoricoViaje.ts`
- `src/features/viajes/historico/EstadiaForm.tsx`
- `src/features/viajes/historico/etiquetas.ts` (nuevo)
- `src/features/viajes/detalle/DetalleViaje.tsx`
- `src/features/viajes/ViajeShell.tsx`
- `src/features/viajes/AvisoActivacionEmergencia.tsx` (nuevo)
- `src/features/viajes/activacionEmergenciaContexto.ts`
- `src/features/viajes/expediente/ExpedienteViaje.tsx`
- `src/features/viajes/expediente/BotonDescargarExpediente.tsx`
- `src/features/viajes/evidencia/EvidenciaViaje.tsx`
- `src/features/viajes/evidencia/ListaAdjuntos.tsx`
- `src/features/viajes/evidencia/SubirEvidencia.tsx`
- `src/features/emergencias/activacion/AccionEmergencia.tsx`
- `src/features/emergencias/activacion/AlertaEmergenciasActivas.tsx` (nuevo)
- `src/features/emergencias/activacion/SeccionEmergenciasViaje.tsx`
- `src/features/emergencias/activacion/useEmergenciasViaje.ts`
- `tests/viajes/FichaConfirmadaLectura.test.tsx` (nuevo)
- `tests/viajes/FichaModalEdicion.test.tsx` (nuevo)
- `tests/viajes/FichaEditor.test.tsx`
- `tests/viajes/FichaTecnicaViaje.test.tsx`
- `tests/viajes/HistoricoViaje.test.tsx`
- `tests/viajes/ExpedienteViaje.test.tsx`
- `tests/viajes/EvidenciaViaje.test.tsx`
- `tests/emergencias/activacion.test.tsx`
- `CHANGELOG.md`

## 2026:11:17 15:35

**Resumen:** Dashboard de monitoreo (E8-T17, Bloque B) rediseñado con `@ai27-tech/ui`: KPI de viajes en tránsito y aprobados, tabla de viajes con filtros de estado y fecha, y el spec `dashboard-monitoreo-ui` con sus brechas. La entrada cubre toda la rama: los tres commits de spec y los cambios sin commitear del dashboard.
**Cambios:**

- Spec `dashboard-monitoreo-ui`: requisitos, diseño, tareas con su estado actual, `BRECHAS-UI.md` (brechas 1 a 9) y `.config.kiro`. Se quitan del alcance el CSS propio, las animaciones y el indicador de frescura.
- Funciones puras: mapa estado→Badge (EN_TRANSITO en `secure`, con punto y pulso; sin `solid` ni `pill`), conteos por estado, paginación, y filtro por estado y fecha con periodos predefinidos (hoy, esta semana, este mes).
- Componentes: `TarjetaKpi` (Card, Stat y Badge), `FilaKpis` (en curso: viajes en tránsito y aprobados; últimos 7 días: viajes del periodo y cerrados) y `TarjetaViajes` (tabla con paginación y enlace a la bandeja).
- `DashboardMonitoreo`: barra de filtros (Estado y Fecha), `PageHeader`, y estados de error, vacío y sin acceso. Se quitan el selector de vista, la distribución por estado, el botón «Actualizar» y el indicador de proyección.
- Hook `useDashboardMonitoreo`: se conserva `reintentar`. Se quitan `recargando`, `actualizar` y `actualizadoEn`. Las claves de consulta y el sondeo no cambian.
- Pruebas: `funcionesPuras.test.ts` y `filtrosViajes.test.ts` (unitarias), y `tests/viajes/DashboardMonitoreo.test.tsx` reescrito para el comportamiento actual (KPI, filtro de estado, vacío, error con reintento y 403).
  **Verificación:** `tsc --build` sin errores. `eslint .` sin avisos. `vitest run`: 659 de 659 en verde (89 archivos). `format:check` falla en 400 archivos, incluidos archivos sin cambios en esta rama; es un problema previo del repo. No se ejecutó `test:e2e` ni la verificación manual en `dev:mock`.
  **Pendiente:** revisar la fuente de datos de «Todos los viajes» (el contrato exige `desde` y `hasta` sin `en_curso`); enviar las brechas a la librería; revisión visual en claro y oscuro (tarea 8.2); pruebas de componente adicionales (tarea 7.1).
  **Archivos modificados:**
- `.kiro/specs/dashboard-monitoreo-ui/.config.kiro`
- `.kiro/specs/dashboard-monitoreo-ui/BRECHAS-UI.md`
- `.kiro/specs/dashboard-monitoreo-ui/design.md`
- `.kiro/specs/dashboard-monitoreo-ui/requirements.md`
- `.kiro/specs/dashboard-monitoreo-ui/tasks.md`
- `src/features/monitoreo/dashboard/DashboardMonitoreo.tsx`
- `src/features/monitoreo/dashboard/useDashboardMonitoreo.ts`
- `src/features/monitoreo/dashboard/FilaKpis.tsx` (nuevo)
- `src/features/monitoreo/dashboard/TarjetaKpi.tsx` (nuevo)
- `src/features/monitoreo/dashboard/TarjetaViajes.tsx` (nuevo)
- `src/features/monitoreo/dashboard/distribucion.ts` (nuevo)
- `src/features/monitoreo/dashboard/estadoBadge.ts` (nuevo)
- `src/features/monitoreo/dashboard/filtrosViajes.ts` (nuevo)
- `src/features/monitoreo/dashboard/filtrosViajes.test.ts` (nuevo)
- `src/features/monitoreo/dashboard/funcionesPuras.test.ts` (nuevo)
- `src/features/monitoreo/dashboard/kpis.ts` (nuevo)
- `src/features/monitoreo/dashboard/paginar.ts` (nuevo)
- `tests/viajes/DashboardMonitoreo.test.tsx`
- `CHANGELOG.md`

## 2026:11:17 09:27

**Resumen:** Bloque 9 del spec `adopcion-ui-0-3-0` (R8, R9, R10): las cargas de bloque usan `Skeleton*` dentro de un `role="status"` con nombre accesible; los «No hay …» de bloque usan `EmptyState`; el selector de clientes es searchable; los conteos del dashboard pasan a `Stat` en `Grid`.
**Cambios:**

- **Cargas:** `ClienteSelector`, roster de `CrearViaje`, `ListaTrabajo`, `SeccionEmergenciasViaje`, `BandejaConversaciones`, `FichaTecnicaViaje`, `DashboardMonitoreo` y las listas de `HistoricoViaje`.
- **Vacíos:** `EmptyState` en `ClienteSelector`, `CrearViaje`, `ListaCasos`, `SelectorCaso`, `PanelConversacion`, `UnidadForm`, `UnidadesMonitoristaForm`, `FichaEditor`, `FichaTecnicaViaje`, `DetalleViaje`, `DashboardMonitoreo`, los `emptyState` de `Timeline` (histórico y `PanelCaso`).
- **Selector de clientes:** `Select variant="searchable"` con `noResultsText`.
- **Dashboard:** las tablas de conteo pasan a `Stat` en `Grid`. `IndicadorFrescura` y el texto DEC-136 se conservan.
- **Pruebas:** ajustes de selectores en `DashboardMonitoreo`, `ClienteSelector`, `CrearViaje` y `BandejaConversaciones`. La prueba de texto libre del selector se reescribió para la búsqueda.
- **Especificación:** `tasks.md` con bloque 9 marcado y `BRECHAS.md` con la sección 9.
  **Verificación:** `tsc --build` sin errores. `vitest run`: 631 de 631 en verde. `eslint .` sin avisos. `vite build --mode mock` sin errores. `test:e2e`: 5 de 5 en verde.
  **Pendiente:** `Stat` sin `loading` (decisión en BRECHAS.md, sección 9). Revisión visual en claro y oscuro (tarea 12.2).

## 2026:11:13 16:50

**Resumen:** Bloque 8 del spec `adopcion-ui-0-3-0` (R6): la bitácora, las estadías y las incidencias del histórico de viaje, y las notas de `PanelCaso`, pasan a `Timeline` de `@ai27-tech/ui`. Las acciones por registro se conservan en `content`.
**Cambios:**

- **Histórico del viaje** (`HistoricoViaje.tsx`): tres listas sobre `Timeline`. Estadía y acción «Cerrar estadía»; incidencia en atención (`warning`) o resuelta (`completed`), con «Resolver incidencia» solo si `puedeCorregir`. Las cargas usan un contenedor `role="status"` con `aria-label`.
- **Notas de emergencia** (`PanelCaso.tsx`): las notas pasan a `Timeline`. «Nota de resolución» va en `content`. «Cargar más notas» queda fuera.
- **Especificación:** `tasks.md` con bloque 8 marcado y `BRECHAS.md` con la sección 8.
  **Verificación:** `tsc --build` sin errores. `vitest run`: 631 de 631 en verde, sin cambios en las pruebas. `eslint .` sin avisos. `vite build --mode mock` sin errores.
  **Pendiente:** revisión visual de la línea de tiempo en claro y oscuro (tarea 12.2). Los puntos de bitácora y notas usan `status: completed` por decisión propia, no por D-D.

## 2026:11:13 18:15

**Resumen:** Bloque 7 del spec `adopcion-ui-0-3-0` (R7): los `input type="datetime-local"` de crear viaje, ETA y fecha-hora pasan a `DateTimeInput` de `@ai27-tech/ui`. Se añadió un helper de pruebas para escribir en ese control, porque tiene dos partes (fecha y hora) que no responden a `fireEvent`.

**Cambios:**

- **Crear viaje y detalle:** `CrearViaje.tsx`, `etaForm.tsx` y `fechaHoraForm.tsx` usan `DateTimeInput`. Se quitó el comentario que decía que la librería no tenía selector de fecha. El placeholder «DD/MM/YYYY HH:MM» se quitó (ahora se ve «DD/MM/AAAA»).
- **Pruebas:** nuevo `tests/helpers/fechaHora.ts` con `escribirFechaHora`, y su prueba de humo. `CrearViaje.test.tsx` y `DecisionSolicitud.test.tsx` usan el helper. Una prueba nueva verifica el error de fecha vacía.
- **Comentario:** `adaptadorCrearViaje.ts` ya no dice «datetime-local». `fechaHoraAISO` no cambió.
- **Especificación:** `tasks.md` con bloque 7 marcado y `BRECHAS.md` con la sección 7.

**Verificación:** `tsc --build` sin errores. `vitest run`: 631 de 631 en verde. `eslint src tests e2e` sin avisos. `playwright test`: 5 de 5 en verde.

**Pendiente:** confirmar el texto del placeholder nuevo, revisar en navegador si Enter en el campo de fecha envía el formulario, y decidir cómo mostrar la precarga de ETA y fecha-hora que llega con zona horaria (BRECHAS.md, sección 7.6).

## 2026:11:13 17:30

**Resumen:** Bloque 6 del spec `adopcion-ui-0-3-0` (R5): los pares etiqueta-valor de la ficha técnica y del panel de usuario pasan a `DescriptionList`. Se eliminó la función local `Dato`. `DetalleViaje` queda sin cambios por una decisión pendiente, y `ExpedienteViaje` no tenía pares manuales.

**Cambios:**

- **Ficha técnica** (`FichaTecnicaViaje.tsx`): `DatosViaje` y `FichaConfirmada` usan `DescriptionList` de 2 columnas. Destinos ocupa el ancho completo. Se quitó `Dato`.
- **Panel de usuario** (`PanelUsuario.tsx`): la tabla de dato y valor pasa a `DescriptionList`. Se quitaron `datoCampo` y `datoValor` de `mensajes.ts`.
- **Especificación:** `tasks.md` con bloque 6 marcado y `BRECHAS.md` con la sección 6.

**Verificación:** `tsc --build` sin errores. `vitest run`: 629 de 629 en verde. `eslint` sin avisos en `src/features/viajes/ficha`, `src/features/administracion` y `tests`.

**Pendiente:** decidir la cabecera de `DetalleViaje` (BRECHAS.md, 6.3) y si los encabezados de las tarjetas de ficha pasan a `Section` (6.4). Revisión visual en claro y oscuro (tarea 12.2).

## 2026:11:13 17:00

**Resumen:** Bloque 5 del spec `adopcion-ui-0-3-0` (R4): los `div` con `display: flex` o `grid` en línea pasan a `Stack`, `Inline` y `Grid` de `@ai27-tech/ui`, en `src/features` y en los componentes compartidos de `components/layout` y de la ruta de panel. Quedan 11 apariciones de 97: 3 en `AppShell` (fuera de alcance por D3) y 8 en `Form` o `CardFooter`, que son componentes de la librería sin props de disposición.

**Cambios:**

- **Viajes:** historico (`HistoricoViaje` y formularios), detalle (`DetalleViaje` y formularios), evidencia, expediente, crear, ficha y bandeja.
- **Emergencias:** `PanelCaso`, bandeja, lista, diálogo, banner y activación.
- **Roster y catálogos:** unidades, formularios, vehículos y custodios.
- **Conversaciones y monitoreo:** lista, banner, bandeja, dashboard, indicador de frescura.
- **Layout y ruta:** `SessionTopbar`, `StubPage` y `routes/_private/jefe-operativo/panel.tsx`.
- **Especificación:** `tasks.md` con bloque 5 marcado y `BRECHAS.md` con la sección 5.

**Verificación:** `tsc --build` sin errores. `vitest run`: 629 de 629 en verde. `eslint` sin avisos en `src`, `tests` y `e2e`. `playwright test`: 5 de 5 en verde.

**Pendiente:** unificar el enfoque de los formularios (`Stack as={Form}` frente a `Stack` dentro de `Form`), y la revisión visual en claro y oscuro (tarea 12.2).

## 2026:11:13 16:00

**Resumen:** Bloque 4 del spec `adopcion-ui-0-3-0`: los encabezados de página pasan a `PageHeader`, las rutas de detalle usan `Breadcrumb` con navegación TanStack, y los bloques con `h2` pasan a `Section`. Se corrigió el selector del vehículo en la prueba e2e de roster. `Section` no pinta encabezado fuera del modo plegable, así que sus títulos llevan `role="heading" aria-level={2}`; esto se propone a la librería en `BRECHAS.md`, sección 4.

**Cambios:**

- **Encabezados (4.1 y 4.2):** `PageHeader` en Catálogos, Roster, BandejaViajes, BandejaEmergencias, BandejaConversaciones, DashboardMonitoreo, StubPage y Administración. En Administración, el foco y `aria-labelledby` se conservan con un `span` dentro del título.
- **Breadcrumb (4.3):** DetalleViaje, FichaTecnicaViaje, HistoricoViaje y ExpedienteViaje. Nuevo `src/components/layout/EnlaceRuta.tsx`, que pasa `href` como `to` a `Link`.
- **Section (4.4):** Catálogos, Roster, UnidadesMonitoristas, PanelCaso, SeccionEmergenciasViaje, SeccionUsuarios y PanelUsuario. Se quitaron los `aria-label` que la librería ignoraba.
- **Pruebas:** 9 archivos en `tests/viajes/` con stub de `Link`; prueba nueva de encabezados de Administración (3 casos) y de enlaces del breadcrumb (1 caso). `e2e/roster.spec.ts`: selector del vehículo corregido.
- **Especificación:** `tasks.md` con bloque 4 marcado y `BRECHAS.md` con la sección 4.

**Verificación:** `tsc --build`, `eslint src tests e2e` y `vite build --mode mock` sin errores. `vitest run`: 629 de 629 en verde. `playwright test`: 5 de 5 en verde.

**Pendiente:** revisión visual en claro y oscuro (tarea 12.2). Decidir si los nombres de las secciones pasan a «Datos del viaje» y «Emergencias del viaje» (BRECHAS.md, sección 4.3).

## 2026:11:13 13:40

**Resumen:** Bloque 3 del spec `adopcion-ui-0-3-0`: los mensajes `role="alert|status"` escritos a mano pasan al componente `Alert` de `@ai27-tech/ui`, por área. Se migraron 80 de 99 usos. Los 19 que quedan son textos de carga (bloque 9), una región `aria-live`, un error de campo y cuatro bloques de resultado en `CrearViaje`; todos están documentados en `BRECHAS.md`, sección 3.

**Cambios:**

- **Roster** (`roster/`): `Alert` en `Roster`, `UnidadForm`, `UnidadesMonitoristas` y `UnidadesMonitoristaForm`. Errores con reintento usan `BloqueError`.
- **Catálogos** (`catalogos/`): `Alert` en `Catalogos`, `CustodioForm` y `VehiculoForm`.
- **Administración** (`administracion/`): 12 archivos. Diálogos, `PanelUsuario`, `AlcanceEditor` y secciones.
- **Emergencias** (`emergencias/`): `Alert` en bandeja, panel, lista, diálogo y activación. Región `aria-live` sin cambios.
- **Conversaciones** (`conversaciones/`): `Alert` y `BloqueError` en bandeja, lista y panel. El panel vuelve a tocarse en el bloque 10.
- **Viajes y monitoreo** (`viajes/`, `monitoreo/dashboard/`): `Alert` y `BloqueError` en crear, detalle, evidencia, expediente, ficha, histórico, bandeja y dashboard.
- **Especificación:** `tasks.md` con bloque 3 marcado y `BRECHAS.md` con la sección 3.

**Verificación:** `tsc --build`, `eslint .` y `vite build --mode mock` sin errores. `vitest run`: 625 de 625 en verde. No se cambiaron pruebas en este bloque.

**Archivos modificados:** 40 archivos bajo `src/features/` (listados en el commit de cada área), `.kiro/specs/adopcion-ui-0-3-0/tasks.md`, `.kiro/specs/adopcion-ui-0-3-0/BRECHAS.md` y `CHANGELOG.md`.

## 2026:11:13 12:45

**Resumen:** Se corrigieron las 21 pruebas en rojo. La causa era la librería `0.3.0-beta.1`: el `Select` dentro de `FormField` toma como nombre accesible la etiqueta del campo y ya no el placeholder. Las pruebas ahora buscan el selector por su etiqueta. También se eliminaron los wrappers locales `components/ui/Button.tsx` y `Input.tsx`, porque el portal debe usar solo `@ai27-tech/ui`.

**Cambios:**

- **Pruebas corregidas** (solo cambian los selectores; las aserciones de valor se conservan con `toHaveTextContent`):
  - `tests/viajes/ClienteSelector.test.tsx` y `tests/viajes/CrearViaje.test.tsx`: `Cliente` en lugar de `Selecciona un cliente`.
  - `tests/roster/Roster.test.tsx`: `Vehículo` en lugar de `Elige un vehículo`.
  - `tests/viajes/CierreViaje.test.tsx`: `Motivo de cierre`.
  - `tests/viajes/HistoricoViaje.test.tsx`: `Motivo de la estadía` y `Eje de autorización`.
- **Eliminado:** `src/components/ui/Button.tsx`, `src/components/ui/Input.tsx` y `tests/Button.test.tsx` (3 pruebas).
- **Documentado:** `.kiro/specs/adopcion-ui-0-3-0/BRECHAS.md` (causa, corrección y decisión de 1.2) y `tasks.md`.

**Verificación:** `tsc --build`, `eslint .` y `vite build --mode mock` sin errores. `vitest run`: 625 de 625 en verde.

**Archivos modificados:**

- `tests/viajes/ClienteSelector.test.tsx`
- `tests/viajes/CrearViaje.test.tsx`
- `tests/viajes/CierreViaje.test.tsx`
- `tests/viajes/HistoricoViaje.test.tsx`
- `tests/roster/Roster.test.tsx`
- `src/components/ui/Button.tsx` (eliminado)
- `src/components/ui/Input.tsx` (eliminado)
- `tests/Button.test.tsx` (eliminado)
- `.kiro/specs/adopcion-ui-0-3-0/BRECHAS.md`
- `CHANGELOG.md`

## 2026:11:13 12:30

**Resumen:** Se eliminó el wrapper local `components/ui/Button.tsx` y su prueba, porque el portal debe usar solo `@ai27-tech/ui`. Se documentó la causa de las 21 pruebas en rojo: el `Select` de la librería `0.3.0-beta.1` cambió el nombre accesible de su botón al asociar la etiqueta de `FormField`.

**Cambios:**

- **Eliminado:** `src/components/ui/Button.tsx` y `tests/Button.test.tsx` (3 pruebas).
- **Actualizado:** `.kiro/specs/adopcion-ui-0-3-0/BRECHAS.md` y `tasks.md`.

**Verificación:** `tsc --build` y `eslint .` sin errores. `vitest run`: 604 en verde y 21 en rojo.

## 2026:11:13 12:05

**Resumen:** Bloques 1 y 2 del spec `adopcion-ui-0-3-0`: base, línea base medida y componente `BloqueError`. Se eliminó el wrapper local `components/ui/Input.tsx` (sin importadores). Se conservó `components/ui/Button.tsx` porque lo importa `tests/Button.test.tsx`; la decisión queda pendiente en `BRECHAS.md`.

**Cambios:**

- **Steering de la librería:** `.kiro/steering/ai27-ui-library.md`, copia de `ai27-tech-library-first.md` con `inclusion: always`.
- **Eliminado:** `src/components/ui/Input.tsx` (sin importadores, R13).
- **Nuevo:** `src/components/feedback/BloqueError.tsx`, composición de `Alert variant="danger"` con botón "Reintentar" dentro del cuerpo (D1, D-B).
- **Pruebas:** `tests/feedback/BloqueError.test.tsx` (3 pruebas: rol `alert`, botón dentro del aviso, callback de reintento).
- **Especificación:** `.kiro/specs/adopcion-ui-0-3-0/BRECHAS.md` (línea base y revisión del CHANGELOG de la librería) y `tasks.md` con bloques 1 y 2 marcados.

**Verificación:** `tsc --build` y `eslint .` sin errores. `vitest run`: 607 pruebas en verde y 21 en rojo, las mismas 21 que había antes de los cambios (ver `BRECHAS.md`, sección 1). **Brecha:** esta línea base no coincide con "625 pruebas en verde" de la entrada del 2026:11:11.

**Archivos modificados:**

- `.kiro/steering/ai27-ui-library.md` (nuevo)
- `.kiro/specs/adopcion-ui-0-3-0/BRECHAS.md` (nuevo)
- `.kiro/specs/adopcion-ui-0-3-0/tasks.md`
- `src/components/ui/Input.tsx` (eliminado)
- `src/components/feedback/BloqueError.tsx` (nuevo)
- `tests/feedback/BloqueError.test.tsx` (nuevo)
- `CHANGELOG.md`

## 2026:11:13 12:00

**Resumen:** Spec `adopcion-ui-0-3-0` para llevar el portal interno al catálogo de `@ai27-tech/ui@0.3.0-beta.1`. Solo documentación: no se modificó código. Recoge la línea base (115 `display:flex|grid` en línea, unos 70 avisos `role="alert|status"` manuales, 12 `<h1>` manuales, 3 `datetime-local`, historiales a mano) y propone 12 bloques de tareas. Las 6 decisiones (D1 a D6) quedaron resueltas el mismo día: sí a `Alert` con "Reintentar" y a `Breadcrumb`; `AppShell` y `Tabs` fuera de este spec; mensajería al final y condicionada al contrato; cargas con contenedor `role="status"`.

**Cambios:**

- Nuevo spec con requisitos, diseño y tareas.

**Archivos modificados:**

- `.kiro/specs/adopcion-ui-0-3-0/requirements.md` (nuevo)
- `.kiro/specs/adopcion-ui-0-3-0/design.md` (nuevo)
- `.kiro/specs/adopcion-ui-0-3-0/tasks.md` (nuevo)
- `CHANGELOG.md`

## 2026:11:11 11:24

**Resumen:** Modo mock con datos coherentes (spec `modo-mock-coherencia-datos`, tareas 1 a 10). Un solo almacén de viajes alimenta listado, detalle, ficha, expediente, incidencias, escolta, emergencias y reportes. Así una transición, una reserva o una emergencia se ve igual en todas las pantallas del mock. Los datos se guardan en `localStorage` solo en modo mock.

**Cambios:**

- **Almacén único** (`src/mocks/almacen-viajes.ts`, nuevo): estado de viajes, semilla con un viaje por cada valor de `EstadoViaje`, lista de estados terminales, persistencia en `localStorage` con clave versionada (`ai27.mock.almacen-viajes.v2`) y `reiniciarAlmacenMock()`. Solo guarda cuando `VITE_ENABLE_MOCKS === 'true'`.
- **Fachadas** (`src/mocks/data.ts`): se quitan `VIAJES_DEMO`, `DETALLES_VIAJES`, `FICHAS_DEMO`, `INCIDENCIAS_DEMO` y `FILAS_REPORTE_DEMO`. Las funciones exportadas conservan su firma. Cada mutación escribe una vez en el almacén y lo guarda.
- **Incidencias:** abrir una incidencia agrega la condición `INCIDENCIA`; resolver la última la quita. Un rechazo no cambia el almacén.
- **Escolta** (`src/mocks/roster.ts`): la reserva vive en el viaje. Una unidad reservada en otro viaje no terminal responde `409 recurso_no_disponible`. Al entrar en estado terminal se libera. Con datos de roster nuevos (`UN-1003` a `UN-1010`) cada viaje en `ASIGNADO` o posterior tiene escolta. Una transición a un estado que la exige sin escolta se rechaza.
- **Emergencias** (`src/mocks/emergencias.ts`): casos y emergencias por viaje salen del almacén. Se quitan `VIAJE_DEMO` y los ids `viaje-001` y `viaje-terminal`. El detalle de Reacción toma los datos del viaje (`ViajeEmergencia`), incluido el nombre del cliente. Activar en viaje terminal responde `409 viaje_en_estado_terminal` según el estado real.
- **Ficha** (`src/mocks/handlers.ts`): un viaje sin ficha responde `200` con la forma vacía del contrato. El `404` queda para viaje inexistente. Se quitó el handler duplicado.
- **Reportes:** `reporteViajesMock` deriva filas del almacén. `reporteEstadosMock` cuenta cambios de estado, según la respuesta de Producto a la Pregunta 9 de E8-T17. Se quita el estado `COMPLETADO` y los ids `VJ-R1` a `VJ-R4`.
- **Pruebas** (`tests/roster/Roster.test.tsx`): la prueba de alta busca la unidad nueva en la página donde aparece, porque el roster ahora tiene más unidades.
- **Especificación:** `.kiro/specs/modo-mock-coherencia-datos/` con `tasks.md` (tareas 1 a 10 cerradas) y `BRECHAS.md` (cada brecha con su fuente).

**Decisiones de mock que no fijaba la especificación:** el listado muestra el origen largo del viaje; `em-001` y `em-002` quedan ligadas a `VJ-1010` y `VJ-1006`; el id de una emergencia activada es `em-<activacion_id>`; cada viaje de la semilla cuenta un cambio de estado en su alta.

**Verificación:** `pnpm typecheck` y `eslint` sin errores. `pnpm vitest run`: 85 archivos y 625 pruebas en verde. `pnpm build:mock` y `pnpm build` correctos. El build normal no contiene la clave del almacén. **Pendiente:** la validación manual de los escenarios 1 a 7 y de la recarga en `pnpm dev:mock` (tarea 11 del spec).

**Archivos modificados:**

- `src/mocks/almacen-viajes.ts` (nuevo)
- `src/mocks/data.ts`
- `src/mocks/roster.ts`
- `src/mocks/emergencias.ts`
- `src/mocks/handlers.ts`
- `tests/roster/Roster.test.tsx`
- `.kiro/specs/modo-mock-coherencia-datos/tasks.md` (tareas 1 a 10 marcadas)
- `.kiro/specs/modo-mock-coherencia-datos/BRECHAS.md` (nuevo)

## 2026:11:10 17:00

**Resumen:** E8-T19 cierra todo lo que se puede verificar sin servidor: el aviso de un rechazo `403` o `409` ya sobrevive a una recarga fallida del detalle, la lista de organizaciones se vuelve a leer tras crear o editar, y el alcance de un Monitorista muestra vehículo y custodios legibles. Se fusionó `pf-wfi-d` y se documenta el Bloque B de usuarios, organizaciones, alcance y revocación (sin entrada previa en este archivo).

**Cambios:**

- **Bloque B de `/administracion`** (`src/features/administracion/`): `SeccionUsuarios`, `PanelUsuario`, `AltaUsuarioDialog`, `AlcanceEditor`, `SeccionOrganizaciones`, `DesactivarOrganizacionDialog` y los diálogos de rol, desactivar, organización y revocación, con el adaptador real inyectado en la ruta y los handlers MSW de `src/mocks/administracion.ts`.
- **Rechazos del servidor** (`PanelUsuario`, `CambioRolDialog`, `DesactivarUsuarioDialog`): un `403` o `409` muestra su aviso en el panel y vuelve a leer el detalle; si esa lectura falla, el aviso se conserva (R7.3, R7.4).
- **Organizaciones** (`SeccionOrganizaciones`): crear o editar ya recarga la lista.
- **Alcance** (`AlcanceEditor`, `opcionesUnidades.ts`): las unidades se muestran con económico, placas y custodios (B-16, `tracer.38`); la tabla titula sus columnas según lo que se elige.
- **Fusión con `pf-wfi-d`**: se retiró la credencial propia `DEMO_ADMINISTRADOR`; el administrador demo sale de las cuentas por rol.
- Pruebas: `tests/administracion/panel-y-secciones.test.tsx` (8, incluye la tarea 17.6) y `propiedades.test.ts` (17, fast-check).

**Verificación:** `tsc --build`, `eslint .`, `vite build --mode mock` y `vitest run` (625) en verde. Sin prueba contra el servidor real: `identidad`, `bff` y core responden 404 (DEC-144). Quedan sin escribir las pruebas opcionales 4.7, 5.2, 6.3, 13.2, 17.1 a 17.5 y 17.7.

## 2026:11:10 16:48

**Resumen:** La administración de E8-T19 usa `@ai27-tech/ui` como fuente de verdad. Se eliminan los componentes propios que reimplementaban la librería: los diálogos usan `Modal` directo y las listas usan `Table` con sus estados de carga y vacío. Se corrige una doble codificación de acentos en las pruebas del Bloque B.
**Cambios:**

- **Componentes eliminados** (`src/features/administracion/`): `EstadoBadge` (pasa a `Badge`), `RegionConsulta` (pasa a `Card`, y `Table` lleva `loading` y `emptyState`), `DialogoAdministracion` (pasa a `Modal`), `SelectorRol` y `SelectorOrganizacion` (pasan a `FormSection` y `Radio` dentro de cada diálogo) y `AvisoBloqueo` (pasa a `Card`).
- **Diálogos** (`AltaUsuarioDialog`, `CambioRolDialog`, `DesactivarUsuarioDialog`, `DesactivarOrganizacionDialog`, `OrganizacionFormDialog`, `RevocarSesionesDialog`): usan `Modal` con `closeOnEsc`, `closeOnOverlayClick` y `showCloseButton` según haya una solicitud pendiente. Se quita la prop `idEncabezadoSeccion`, que `Modal` ya no necesita.
- **Pruebas** (`tests/administracion/dialogos-bloque-b.test.tsx` y `flujos-bloque-b.test.tsx`): se corrigen acentos dañados por una doble codificación (UTF-8 leído como Windows-1252 y guardado otra vez en UTF-8). No cambia ninguna prueba.
  **Pendiente:** al cerrar un diálogo no hay respaldo de foco al encabezado de la sección; `Modal` solo devuelve el foco al elemento que abrió el diálogo. La paginación por cursor usa botones Anterior y Siguiente, porque `Pagination` de la librería es numérica. La librería no trae componentes de texto, encabezado ni layout, así que se usan `p`, `h2`, `h3` y clases utilitarias.
  **Verificación:** `tsc --build` y `eslint .` sin errores. `vitest run`: 85 archivos y 625 pruebas en verde. Sin prueba contra el servidor real (DEC-144).

## 2026:11:10 15:30

**Resumen:** "Mis unidades" de cada Monitorista en `/roster` (E8-T21, DEC-140 #1, DEC-142 #2, DEC-145). La tarjeta "Unidades de cada Monitorista" deja de ser un aviso de pendiente: lista los Monitoristas activos con sus unidades legibles y permite reemplazar el conjunto con "Editar unidades". Sube el pin de `@ai27-tech/contracts` a `0.1.0-tracer.40`. Para funcionar de punta a punta necesita core con la ola tracer.40 (pf-svc-core #78).

**Cambios:**

- `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`: `@ai27-tech/contracts` pasa de `0.1.0-tracer.39` a `0.1.0-tracer.40`; la versión nueva entra en `minimumReleaseAgeExclude`. No rompió typecheck.
- `src/lib/api/alcance.ts` y `src/lib/contracts/alcance.ts` (nuevos): `listarMonitoristasActivos` (`GET /sujetos?rol=monitorista&activo=true`), `obtenerAlcanceSujeto` y `fijarUnidadesSujeto` (`PUT`, 204), con los tipos generados del `bff`. Quedan aparte del módulo de administración de E8-T19.
- `src/lib/api/client.ts`: el cliente acepta `PUT`.
- `src/features/roster/useUnidadesMonitoristas.ts` (nuevo): lee todas las páginas de Monitoristas activos con su alcance y el roster completo. Fijar invalida `['alcance']` y espera la recarga.
- `src/features/roster/UnidadesMonitoristas.tsx` y `UnidadesMonitoristaForm.tsx` (nuevos): tabla con el nombre del Monitorista (o su identificador, o "Monitorista sin nombre") y cada unidad como en el roster (`P-101 · ABC-1234`); una unidad inactiva asignada sale marcada "Inactiva". El diálogo ofrece las unidades activas y las ya asignadas aunque estén inactivas, para poder quitarlas. Envío único (también con doble clic) y sin cambios no se guarda. Estados de carga, vacío ("No hay Monitoristas activos."), error con reintento y 403 sin cerrar la sesión.
- `src/features/roster/mensajes.ts`: `mensajeErrorAlcance` para `409 rol_sin_alcance`, `409 sujeto_desactivado`, `403 autoescalamiento`, `400` (unidad inexistente) y `403`.
- `src/features/roster/Roster.tsx`: usa la tarjeta nueva en lugar del aviso.
- `src/mocks/roster.ts`: handlers MSW de las tres operaciones con las reglas del `bff` (el `jefe_operativo` solo con `rol=monitorista`; 400, 409 y 404).
- `tests/roster/Roster.test.tsx`: 10 pruebas nuevas (lista legible, filtro y paginación, vacío, 403 al listar y al guardar, conjunto completo con un solo PUT, unidad inactiva marcada y quitada, 409 `rol_sin_alcance` y `sujeto_desactivado`, administrador). La prueba de paginación del roster descuenta la lectura completa que hace la tarjeta nueva.

**Verificación:** `pnpm lint` y `pnpm typecheck` sin errores. `pnpm test`: 77 archivos y 533 pruebas en verde. `pnpm build` correcto. `pnpm test:e2e`: 5 de 5. En navegador contra el demo (core tracer.40): `demo-jefe_operativo` y `demo-administrador` asignan y quitan la unidad sembrada a `demo-monitorista`; `identidad.alcance_unidad` lo refleja. `./demo.sh recorrido`: 46 pasos, 0 fallas.

**Archivos modificados:**

- `package.json`
- `pnpm-lock.yaml`
- `pnpm-workspace.yaml`
- `src/lib/api/alcance.ts`
- `src/lib/api/client.ts`
- `src/lib/contracts/alcance.ts`
- `src/features/roster/Roster.tsx`
- `src/features/roster/UnidadesMonitoristas.tsx`
- `src/features/roster/UnidadesMonitoristaForm.tsx`
- `src/features/roster/mensajes.ts`
- `src/features/roster/useUnidadesMonitoristas.ts`
- `src/mocks/roster.ts`
- `tests/roster/Roster.test.tsx`
- `CHANGELOG.md`

## 2026:11:10 13:54

**Resumen:** E8-T19 sube el pin a `@ai27-tech/contracts@0.1.0-tracer.40` y escribe el adaptador HTTP real de `AdministracionPort` sobre los tipos generados (tareas 19.1 y 19.2). El servidor (`identidad`, `bff`, core) aún no sirve las rutas: responden 404 y no pasan a `-m` antes del demo del 11 (DEC-144). Por eso el adaptador no se inyecta por omisión; se cablea en la tarea 16.1.

**Cambios:**

- **Pin:** `package.json`, `pnpm-lock.yaml` y `minimumReleaseAgeExclude` de `pnpm-workspace.yaml` pasan de `tracer.39` a `tracer.40`.
- **Adaptador real** (`src/lib/api/administracion.ts`): `crearAdministracionHttp()` con las 15 operaciones del tag `administracion` del `bff`. Traduce wire a modelo de vista sin inventar `nombre` ni `identificador_usuario`. `fijarAlcance` hace el `PUT` (204) y vuelve a leer el alcance. `revocarSesiones` limita la espera con `AbortSignal.timeout`.
- **Cliente HTTP** (`src/lib/api/client.ts`): admite `PUT` y `AbortSignal` (B-18).
- **Modelos** (`src/lib/contracts/administracion.ts`): `esPropio` reemplaza a `idpSubject` (B-14); `nombre` e `identificadorUsuario` son opcionales (B-15); `Organizacion` pierde `tenant` (el id es el tenant, DEC-112) y gana `usuariosActivos`; el alcance y el cambio de alcance siguen la forma del wire; `ResultadoRevocacion` trae `sesionesRevocadas`.
- **`relacionConSesion`** toma `es_propio` del servidor; ya no compara identificadores.
- **`clasificarError`**: `sujeto_desactivado`, `rol_cruza_audiencia`, `autoescalamiento` (403), los tres códigos de alcance y `organizacion_desactivada`.
- **Diálogos:** texto de respaldo para usuarios sin nombre (`etiquetas.ts`); el alta de organización genera un `id` con `crypto.randomUUID()` al abrir y lo reutiliza al reintentar (DEC-144 #2).
- Pruebas: `tests/administracion/adaptadorHttp.test.ts` (17) y ajustes en `dialogos-bloque-b` y `dod-autoescalada`.
- Spec de E8-T19 (`BRECHAS.md`, `requirements.md`, `design.md`, `tasks.md`) actualizado con `tracer.40` y las decisiones DEC-139 a DEC-145.

**Verificación:** con los tipos de `tracer.40`: `tsc --build`, `eslint .`, `vite build --mode mock` y `vitest run` (559) en verde. No hay prueba de punta a punta: el servidor no sirve las rutas todavía.

## 2026:11:10 12:15

**Resumen:** Modo mock con inicio de sesión para los siete roles internos (spec `modo-mock-roles-internos`). Cada rol entra con su cuenta `<cuenta>@demo.ai27` y la contraseña `demo1234`. Cada cuenta tiene su propio `sub` y su `sesion_id`. La renovación conserva rol, `sub` y `sesion_id`, y las conversaciones mock siguen a la cuenta que inició sesión.

**Cambios:**

- `src/mocks/data.ts`: catálogo `CUENTAS_DEMO` con las siete cuentas. Sustituye `DEMO_CREDENTIALS` y `DEMO_CLAIMS`. Nuevas funciones `sujetoDeCuenta`, `sesionDeCuenta`, `cuentaPorCredenciales`, `cuentaPorRol` y `cuentaPorRefreshToken`. `createSessionWire(cuenta)` emite el `refresh_token` como `mock.refresh.<cuenta>.<uuid>`. `SUJETO_CONVERSACIONES_DEMO` pasa de `usr-demo-1` a `usr-demo-operador`.
- `src/mocks/handlers.ts`: `POST /sesion` valida contra el catálogo y responde 401 sin `access_token` si las credenciales son inválidas, vacías, ausentes o si el cuerpo no es JSON. Al iniciar sesión reinicia el estado de conversaciones con el sujeto de la cuenta. `POST /sesion/refresh` toma la cuenta del `refresh_token` y responde 401 si el token no corresponde a ninguna cuenta. Se reparó el texto con codificación doble en las líneas de sesión.
- Pruebas nuevas: `tests/sesion/cuentasDemo.test.ts` (login, refresh, unicidad de `sub` y `sesion_id`, y 401) y `tests/conversaciones/sujetoSesion.test.ts`. Se ajustaron `tests/contracts/sesion.test.ts` y `tests/sesion/SessionContext.test.tsx` a la nueva firma de `createSessionWire`.
- `README.md` y `.env.example`: documentan las siete cuentas y la contraseña común.
- Spec `.kiro/specs/modo-mock-roles-internos/`: requisitos, diseño, tareas, línea base de verificación y metadatos.

**Verificación:** `pnpm typecheck` y `pnpm lint` sin errores. `pnpm test`: 77 archivos y 523 pruebas en verde. `pnpm test:e2e` (login, roster y session-cut): 5 de 5. `pnpm build` produce un `dist/` sin `demo1234` ni `@demo.ai27`.

**Archivos modificados:**

- `.env.example`
- `README.md`
- `src/mocks/data.ts`
- `src/mocks/handlers.ts`
- `tests/contracts/sesion.test.ts`
- `tests/sesion/SessionContext.test.tsx`
- `tests/sesion/cuentasDemo.test.ts`
- `tests/conversaciones/sujetoSesion.test.ts`
- `.kiro/specs/modo-mock-roles-internos/.config.kiro`
- `.kiro/specs/modo-mock-roles-internos/design.md`
- `.kiro/specs/modo-mock-roles-internos/linea-base.md`
- `.kiro/specs/modo-mock-roles-internos/requirements.md`
- `.kiro/specs/modo-mock-roles-internos/tasks.md`
- `.kiro/specs/modo-mock-roles-internos/tasks.meta.json`

## 2026:11:09 13:11

**Resumen:** Sección `/roster` del Jefe Operativo (E8-T21, DEC-142), vehículos y custodios en `/catalogos` (adelanto de E8-T16, DEC-142 #6) y escolta de la ficha técnica desde la asignación del viaje (E8-T12). Se desarrolló con los tipos de `tracer.39` puestos en `node_modules`; el pin sigue en `tracer.38` hasta subirlo.

**Cambios:**

- **`/roster`** (`src/features/roster/`, `src/routes/_private/roster.tsx`): solo `jefe_operativo` y `administrador`, con entrada de navegación propia y aviso de acceso para los demás roles. Lista paginada por cursor (vehículo legible, custodios por nombre, tipo, estado). Alta (`crearUnidad`): un vehículo activo y uno o dos custodios activos; una moto admite uno. El `tipo` no se captura. Edición (`modificarUnidad`): vehículo, custodios y activar/desactivar; solo envía lo que cambió. Mensajes propios para `409 vehiculo_en_otra_unidad`, `409 custodio_en_otra_unidad`, `409 unidad_con_reserva_vigente` (pide reasignar primero la escolta del viaje), `400` y `403` (sin cerrar la sesión). La asignación de "mis unidades" a cada Monitorista queda marcada como pendiente: llega con la ola de E8-T19.
- **`/catalogos`** (`src/features/catalogos/`, `src/routes/_private/catalogos.tsx`): reemplaza el stub. Vehículos (tipo coche/moto, económico, placas, activa/inactiva, sin cliente por DEC-143) y custodios (nombre, teléfono, activo/inactivo). Leen `jefe_operativo` y `administrador`; dan de alta y editan solo `administrador`. Los demás catálogos de E8-T16 siguen pendientes.
- **Ficha técnica** (`useFichaTecnica.ts`, `FichaTecnicaViaje.tsx`): la escolta sale de `obtenerAsignacion` (`GET /viajes/{id}/asignacion`) y ya no de `listarUnidades`, que responde `403` al monitorista. Sin asignación vigente dice "Este viaje no tiene escolta asignada.".
- `src/lib/api/unidades.ts`, `src/lib/api/catalogos.ts` (nuevo), `src/lib/api/viajeDetalle.ts` (`obtenerAsignacion`); `src/lib/contracts/unidades.ts` y `src/lib/contracts/catalogos.ts` (nuevo) con los tipos generados de `tracer.39`.
- `src/mocks/roster.ts` (nuevo): handlers MSW del roster, vehículos, custodios y escolta, con las reglas del servidor (rol leído del JWT del mock, exclusividad, reserva vigente, validación y forma `{codigo, mensaje}` de los errores). `handlers.ts` deja su `GET /unidades` fijo y la asignación registra la reserva. `mockAccessToken(rol)` se exporta para las pruebas.
- Pruebas: `tests/roster/Roster.test.tsx` (14), `tests/catalogos/Catalogos.test.tsx` (10), `FichaTecnicaViaje.test.tsx` (con y sin escolta, sin pedir el roster), `navigation-visibility.test.ts` y `e2e/roster.spec.ts` (login del demo, navegación y alta de unidad en el bundle mock).

**Verificación:** con los tipos de `tracer.39`: `vite build --mode mock`, `lint`, `typecheck`, `test` (497) y `test:e2e` (5) en verde.

## 2026:11:09 12:56

**Resumen:** Un `403` ya no cierra la sesión. `kindFromStatus` mapeaba `401` y `403` a `noAutorizado`, y las pantallas trataban ese kind como sesión vencida. En el recorrido real, el monitorista abría la ficha técnica, `GET /api/v1/unidades` respondía `403` y el panel hacía `DELETE /sesion` y lo mandaba a `/login`. Ahora el `403` tiene su propio kind, `prohibido`, y cada pantalla dice que falta permiso sin cerrar la sesión. Solo el `401` (o el corte de sesión) delega al flujo de sesión, como fija DT-03.

**Cambios:**

- `src/lib/api/errors.ts`: kind nuevo `prohibido` (`403`); `noAutorizado` queda solo para `401`. Predicados `esSesionInvalida` (`401` o `sesionFinalizada`) y `esProhibido`.
- `src/lib/api/{historicoViaje,emergencias,conversaciones,reportes,adjuntos,expediente}.ts`: los errores de dominio del `403` nacen con kind `prohibido`.
- Ficha técnica (`useFichaTecnica.ts`, `FichaTecnicaViaje.tsx`, `FichaEditor.tsx`, `adaptadorFichaTecnica.ts`): un `403` del detalle o de la ficha muestra "No tienes permiso para ver la ficha técnica de este viaje."; uno de la escolta o del catálogo GPS lo dice en su sección y la ficha sigue a la vista; uno del guardado da "No tienes permiso para guardar la ficha técnica.".
- Detalle del viaje (`useDetalleViaje.ts`, `DetalleViaje.tsx`, `asignacionForm.tsx`): un `403` del detalle muestra un aviso de permiso; uno del roster o de la asignación lo dice en el formulario de escolta.
- Bandeja de viajes (`useBandejaViajes.ts`, `BandejaViajes.tsx`): un `403` del listado muestra un aviso de permiso.
- Histórico (`useHistoricoViaje.ts`, `HistoricoViaje.tsx`): un `403` de una lectura muestra un aviso de permiso en lugar de "Tu sesión no está autorizada"; uno de una acción da un toast de permiso y la vista sigue.
- `src/features/viajes/crear/adaptadorCrearViaje.ts`: mensaje propio para el `403`.
- `src/features/viajes/evidencia/useEvidenciaViaje.ts`: se quita `esNoAutorizado`, que agrupaba el `403` con la sesión cortada y ninguna pantalla consumía.
- Pruebas: `FichaTecnicaViaje.test.tsx`, `Asignacion.test.tsx`, `BandejaViajes.test.tsx` y `HistoricoViaje.test.tsx` prueban que un `403` muestra su mensaje sin `logout` ni `/login`, y que un `401` sigue cerrando la sesión. Sin el cambio fallan once pruebas nuevas: las nueve de `403` y las de `401` de ficha y detalle, que antes no delegaban la sesión cortada. `historicoViaje.unit.test.ts` y `expedienteApi.test.ts` esperan el kind `prohibido`.

**Verificación:** `vite build --mode mock`, `lint`, `typecheck`, `test` (472) y `test:e2e` (4) en verde.

## 2026:11:06 14:30

**Resumen:** Las unidades del roster se muestran por económico, placas y nombre de custodios en lugar de UUID (DT-19). Sube `@ai27-tech/contracts` de `tracer.37` a `tracer.38`, donde `Unidad` del `bff` trae `vehiculo` y `custodios` legibles. Aplica en "Asignar escolta", en el alta de viaje y en la ficha técnica. Si un vehículo o custodio ya no está en el catálogo, se muestra su id.

**Cambios:**

- `src/features/viajes/unidadLegible.ts` (nuevo): `vehiculoLegible` y `custodiosLegibles`, con el id como respaldo.
- `src/features/viajes/detalle/asignacionForm.tsx`, `src/features/viajes/crear/CrearViaje.tsx`, `src/features/viajes/ficha/FichaTecnicaViaje.tsx`: usan esos helpers.
- `src/mocks/data.ts`: el roster demo trae vehículo y custodios legibles.
- `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`: pin `tracer.38` y su excepción de antigüedad.
- Pruebas: `AsignacionForm.test.tsx` (nombres y respaldo al id) y `FichaTecnicaViaje.test.tsx` (texto nuevo de la escolta).

**Verificación:** `vite build --mode mock`, `lint`, `typecheck` y `test` (460) en verde. Recorrido en navegador contra core con el `bff` de esta ola y Keycloak real: 29/29.

## 2026:11:06 10:12

**Resumen:** Defectos del recorrido final del demo en el detalle del viaje.

- **Fecha/hora del servicio y ETA se guardan.** El campo de fecha del navegador da hora local sin zona (`2026-11-06T18:09`) y el bff exige RFC3339, así que los dos formularios respondían 400 y ninguna solicitud del cliente se podía aprobar desde la UI. `useDetalleViaje.ts` convierte los dos valores con `fechaHoraAISO`, el mismo helper del alta de viajes.
- **El jefe operativo ya no pide las emergencias del viaje.** `SeccionEmergenciasViaje` ocultaba el carril, pero cargaba la lista antes de revisar el rol, y el bff respondía 403. El hook ahora vive en `CarrilEmergencias`, que solo se monta para monitorista, supervisor, coordinador y administrador (DEC-135).
- **Pruebas:** el mock de `fecha-hora` de `DecisionSolicitud.test.tsx` exige RFC3339 como el bff, hay una prueba nueva de ETA y otra de que el jefe operativo no hace la petición. Las tres fallan sin el cambio.

**Verificación:** `vite build --mode mock`, `lint`, `typecheck` y `test` (459) en verde. Recorrido en navegador contra core `v0.1.5` y el portal del cliente de `-m`, con Keycloak real: 29/29 pasos OK, incluidos fijar fecha/hora, aprobar y registrar ETA desde la UI.

## 2026:11:05 14:00

**Resumen:** Implementación de E8-T18 (emergencia y bandeja de Reacción), salvo la transferencia dirigida, que queda fuera de V1 (DEC-134). Incluye la bandeja de Reacción en `/emergencias` (lista, detalle, reclamar, devolver, resolver con nota y cerrar) y el carril de emergencias del monitoreo en el detalle del viaje (activar, anotar, seleccionar caso y cerrar). Sube `@ai27-tech/contracts` de `tracer.36` a `tracer.37`, que publica el carril del monitoreo (DEC-135). El wrapper clasifica los `409` por su código de contrato (`emergencia_cerrada`, `conflicto_version_reclamo`, `viaje_en_estado_terminal`). `typecheck`, `lint`, `build:mock` y la suite completa (73 archivos, 457 pruebas) pasan. **La tarea no está cerrada:** faltan decisiones de Producto (textos aprobados, dónde ve el `administrador` el selector de casos, visibilidad de Emergencias para `jefe_operativo`) y la revisión manual final.
**Cambios:**

- `src/features/emergencias/`: afordancias, actualización por polling, bandeja, detalle del caso, acciones, resolución y carril del viaje (`activacion/`).
- `src/lib/api/emergencias.ts`, `src/lib/contracts/emergencias.ts`: wrapper y tipos re-exportados del contrato.
- `src/routes/_private/emergencias.tsx`: reemplaza el stub por la bandeja real.
- `src/features/viajes/detalle/DetalleViaje.tsx`: monta la sección de emergencias para los roles de monitoreo.
- `src/mocks/emergencias.ts`, `src/mocks/handlers.ts`: handlers MSW de emergencias.
- `src/lib/constants.ts`: `EMERGENCIAS_POLLING_MS` (`VITE_EMERGENCIAS_POLLING_MS`).
- `tests/emergencias/`, `src/features/emergencias/*.test.ts`: pruebas de wrapper, bandeja, carril, polling, sesión y propiedades.
- `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`: pin de `@ai27-tech/contracts@0.1.0-tracer.37`.
- `.kiro/specs/e8-t18-emergencia-reaccion/`: `tasks.md` y `BRECHAS.md` con el estado del cierre.

## 2026:11:04 17:41

**Resumen:** Corrección de CI en el dashboard de monitoreo. El e2e de login (`e2e/login.spec.ts`) espera el encabezado «Dashboard de Monitoreo» tras entrar con la cuenta demo, que tiene rol `jefe_operativo`. Ese rol no puede usar el dashboard, así que el título no se renderizaba y el test fallaba. Ahora el título se muestra a todos los roles y solo el contenido se bloquea. A un rol sin acceso no se le hace ninguna consulta al `bff`. `typecheck`, `lint`, `build:mock`, la suite completa (66 archivos, 397 pruebas) y `test:e2e` (4 pruebas) pasan.

**Cambios:**

- `src/features/monitoreo/dashboard/DashboardMonitoreo.tsx`: el encabezado «Dashboard de Monitoreo» se renderiza siempre. Solo el contenido queda bloqueado a roles sin acceso.
- `tests/viajes/DashboardMonitoreo.test.tsx`: caso de rol sin acceso (título visible, mensaje visible y sin consultas al reporte).

## 2026:11:04 17:27

**Resumen:** Dos ajustes al dashboard de monitoreo (E8-T17) tras revisar su uso. El selector de vista usa el `FilterBar` de `@ai27-tech/ui` con su `Select`, en lugar de botones propios. El dashboard tiene entrada propia en la navegación lateral, visible solo para los roles de monitoreo (monitorista, supervisor, coordinador y administrador); antes solo se llegaba a él desde la pantalla de inicio de sesión. La entrada nueva no cambia el destino de «Reportes», que sigue abierto (Pregunta 6). `typecheck`, `lint`, la suite completa (66 archivos, 396 pruebas) y `build:mock` pasan.

**Cambios:**

- `src/features/monitoreo/dashboard/DashboardMonitoreo.tsx`: selector de vista con `FilterBar` y `FilterDefinition` de `@ai27-tech/ui`.
- `src/components/layout/navigationConfig.ts`: entrada «Dashboard» al inicio de la lista, hacia `/monitoreo/dashboard`. Nuevo campo opcional `visiblePara`: la entrada se muestra solo a esos roles.
- `src/features/monitoreo/puedeUsarMonitoreo.ts`: exporta `ROLES_CON_MONITOREO`, fuente única de la lista de roles.
- `tests/viajes/DashboardMonitoreo.test.tsx`: la vista se elige con el `FilterBar`.
- `tests/layout/navegacion-dashboard.test.ts` (nuevo): visibilidad de la entrada por rol y su destino.
- `tests/layout/navigation-visibility.test.ts`: listas de navegación de monitorista y administrador con «Dashboard».

## 2026:11:04 17:13

**Resumen:** Se ejecutó el spec de **E8-T17** (dashboard de monitoreo, descarga del expediente y evidencia) en tres bloques. **Bloque A:** descarga del expediente de UN viaje desde su detalle (`GET /api/v1/viajes/{id}/descarga`); el archivo es el JSON que entrega el `bff` sin transformar, con nombre `expediente-<viaje_id>.json`. `403` y `404` se clasifican como `ErrorDescargaProhibida` y `ErrorViajeInexistente`; un doble clic genera una sola solicitud y no hay reintento automático, porque reintentar duplicaría la auditoría de `operacion`. **Bloque B:** dashboard en `/monitoreo/dashboard`, con vista «En curso» por defecto y «Últimos 7 días». Muestra la frescura de la proyección (`stale` y `proyeccion_al`) y no trata una frescura no informada como fresca. Los conteos siguen DEC-136: en curso se agrupan desde las filas de `reporteViajes`; en el rango se presentan como «cambios de estado en el periodo». **Bloque C:** evidencia del viaje (lista con sondeo del escaneo, subida en tres pasos con checksum SHA-256, descarga con URL de vida corta que no se persiste). Se construyó contra el contrato y **no es funcional de punta a punta**: el almacén del backend de V1 es un marcador. La navegación oculta «Reportes» a `reaccion`, `jefe_operativo` y `ejecutivo`. Se adoptó `@ai27-tech/contracts@0.1.0-tracer.36`, sin la excepción de `minimumReleaseAgeExclude` que agrega pnpm. `typecheck`, `lint`, la suite completa (65 archivos, 387 pruebas) y `build:mock` pasan.

**Pendiente, no cerrado en esta entrada:**

- Preguntas abiertas: 4 (límites de evidencia), 6 (destino de «Reportes» para monitorista, supervisor, coordinador y administrador), 7 (vínculo monitorista–unidades) y 10 (adjuntos `pendiente`; hoy la descarga de evidencia nunca se habilita).
- Despliegue de `core` (`v0.1.2` o `v0.1.3`) y verificación de extremo a extremo; no se pudo confirmar desde el repo.
- CORS y CSP del almacén, cabeceras del `PUT` firmado y almacén real con escáner (Plataforma y backend).
- Registro como DEC de las respuestas de Producto que aún no lo tienen, y aprobación de los textos de la interfaz (son provisionales).
- Decisión sobre la excepción de `minimumReleaseAgeExclude` para `tracer.36`.

**Cambios:**

- `src/features/viajes/expediente/*` y `src/lib/api/expediente.ts`, `src/lib/contracts/expediente.ts`: descarga del expediente (hook con `useMutation`, `retry: false`, bloqueo de doble envío y entrega del archivo).
- `src/features/viajes/detalle/DetalleViaje.tsx`: botón «Expediente y evidencia», visible solo para los roles con acceso.
- `src/features/monitoreo/*` y `src/features/monitoreo/dashboard/*`: `puedeUsarMonitoreo`, `estadoFrescura`, `IndicadorFrescura`, `rangoUltimosSiete`, `conteos`, `useDashboardMonitoreo` y `DashboardMonitoreo`.
- `src/lib/api/reportes.ts`, `src/lib/contracts/reportes.ts`: consulta de `reporteViajes` (vista en curso o por rango, sin combinar) y de `reporteEstados` (siempre con rango).
- `src/routes/_private/monitoreo/dashboard.tsx`: reemplaza el stub.
- `src/features/viajes/evidencia/*`, `src/lib/api/adjuntos.ts`, `src/lib/contracts/adjuntos.ts`: lista, subida en tres pasos, descarga, sondeo y funciones puras de evidencia.
- `src/routes/_private/viajes/$id/expediente.tsx`: ruta de la descarga.
- `src/components/layout/navigationConfig.ts`: «Reportes» oculto a `reaccion`, `jefe_operativo` y `ejecutivo`.
- `src/mocks/data.ts`, `src/mocks/handlers.ts`: mocks de expediente, reportes y adjuntos (datos ficticios, solo en modo mock).
- `tests/viajes/*`, `tests/layout/*`: pruebas de integración, propiedades (fast-check) y verificaciones estáticas de los tres bloques.
- `package.json`, `pnpm-lock.yaml`: pin de `@ai27-tech/contracts` a `tracer.36`.
- `.kiro/specs/e8-t17-dashboard-descarga-evidencia/*`: `tasks.md`, `requirements.md` y `BRECHAS.md` actualizados con el estado y las brechas.

## 2026:11:03 12:55

**Resumen:** Se cerró el lado frontend de **E8-T15** (bandeja de conversaciones), con las 14 tareas del spec hechas. `/conversaciones` deja de ser un stub y el Ejecutivo trabaja una bandeja compartida de cola única (`GET /api/v1/bandeja/trabajo`, sin `{id}`): ve las conversaciones del pool, reclama con la `version_reclamo` recibida, responde con `client_message_id` idempotente, marca la conversación como atendida con una acción explícita y la devuelve al pool (en V1 "transferir" es liberar, DEC-119). Perder el reclamo deshabilita el envío pero conserva el historial y el borrador. La bandeja se mantiene al día por **polling HTTP** (bootstrap y catch-up con `desde_revision`), con cadencia configurable en `VITE_CONVERSACIONES_POLLING_MS` y aviso de vista desactualizada; el SSE queda como deuda (DT-01). Quedan fuera de V1, por decisión, el override de supervisor (DEC-107), la alerta de mensaje pendiente (DEC-108), la vista previa y el conteo de no leídos (DEC-118), el selector de destino con nombres (DEC-119, DT-04) y el mando sobre conversaciones ajenas (DEC-118). Se adoptó `@ai27-tech/contracts@0.1.0-tracer.33` (la superficie interna de bandeja entró en `tracer.30`; `tracer.30` y `tracer.31` no existen para TS, DEC-120). `typecheck`, `lint`, la suite completa (48 archivos, 295 pruebas) y `build:mock` pasan.

**Cambios:**

- `src/lib/contracts/conversaciones.ts` y `src/lib/api/conversaciones.ts`: re-export de los tipos generados de `openapi/bff` y wrappers de las operaciones de bandeja, conversación, mensajes, reclamo, liberar, atendida y recibos, con clasificación de errores (401, 403, 404, 409 `conflicto_version_reclamo` / `conversacion_solo_lectura` / `stream_resync_required`, 5xx y red). No expone `transferirConversacion`.
- `src/lib/api/conversacionesTextos.ts`: textos de error centralizados, marcados como provisionales hasta que Producto los apruebe.
- `src/features/conversaciones/*`: `BandejaConversaciones`, `ListaTrabajo`, `PanelConversacion`, `BannerEstado`, hooks `useTrabajoBandeja`, `useConversacion` y `useNombresCliente`, funciones puras `afordancias` y `aplicarCambios`, e interfaz de actualización `actualizacion` (hoy polling, sustituible por SSE).
- `src/routes/_private/conversaciones.tsx`: monta la feature real en lugar del stub de E8-T4.
- `src/lib/constants.ts` y `.env.example`: cadencia del polling configurable (`VITE_CONVERSACIONES_POLLING_MS`, 15 000 ms por defecto).
- `src/mocks/data.ts` / `src/mocks/handlers.ts`: handlers MSW deterministas de la bandeja y fixtures con `version_reclamo` monótona, 403/409 según el PR #41 de `mensajeria`, y fallos forzables.
- `tests/conversaciones/*`: pruebas de integración (incluidas las dos de la definición de terminado: perder el reclamo conserva la lectura, y devolver al pool y reclamar por otro usuario sin perder historia), clasificación de errores, polling, cadencia y propiedades.
- `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`: pin de `@ai27-tech/contracts` de `tracer.24` a `tracer.33` y su exclusión de `minimumReleaseAge`.
- `.kiro/specs/e8-t15-bandeja-conversaciones/*`: spec alineado a DEC-103, 107, 108 y 116 a 122, brechas y brief cerrado.
  **Señalado:** la bandeja se verifica contra mocks, no de punta a punta. Quedan cuatro confirmaciones con backend: el `404` de bandeja que `bff.yaml` no declara; que "devolver al pool" sea solo `liberarReclamo` (el contrato aún exige destino en `transferirConversacion`); que el rol `ejecutivo` pueda llamar `listarClientes`; y un ejemplo real de `atendida_en` vacío tras un mensaje del cliente (DEC-122). El PR #41 de `mensajeria` ya está mergeado (`pf-msg-m`, tag `v0.1.4`). Los textos de error son provisionales y falta que Producto los apruebe. Defectos de `@ai27-tech/ui` sin tocar: `MessagePanel` anida un `<button>` en otro y las burbujas propias no muestran autor. La historia técnica de E8-T15 en `ai27-platform-context` sigue mencionando override, alerta y SSE; las DEC prevalecen.
  **Archivos modificados:**
- `.env.example`
- `package.json`
- `pnpm-lock.yaml`
- `pnpm-workspace.yaml`
- `src/lib/constants.ts`
- `src/lib/api/conversaciones.ts`
- `src/lib/api/conversacionesTextos.ts`
- `src/lib/contracts/conversaciones.ts`
- `src/features/conversaciones/BandejaConversaciones.tsx`
- `src/features/conversaciones/BannerEstado.tsx`
- `src/features/conversaciones/ListaTrabajo.tsx`
- `src/features/conversaciones/PanelConversacion.tsx`
- `src/features/conversaciones/actualizacion.ts`
- `src/features/conversaciones/afordancias.ts`
- `src/features/conversaciones/afordancias.test.ts`
- `src/features/conversaciones/aplicarCambios.ts`
- `src/features/conversaciones/aplicarCambios.test.ts`
- `src/features/conversaciones/useConversacion.ts`
- `src/features/conversaciones/useNombresCliente.ts`
- `src/features/conversaciones/useTrabajoBandeja.ts`
- `src/routes/_private/conversaciones.tsx`
- `src/mocks/data.ts`
- `src/mocks/handlers.ts`
- `tests/conversaciones/BandejaConversaciones.test.tsx`
- `tests/conversaciones/actualizacion.test.ts`
- `tests/conversaciones/afordancias.property.test.ts`
- `tests/conversaciones/aplicarCambios.property.test.ts`
- `tests/conversaciones/cadenciaPolling.test.ts`
- `tests/conversaciones/clasificacionErrores.test.ts`
- `.kiro/specs/e8-t15-bandeja-conversaciones/.config.kiro`
- `.kiro/specs/e8-t15-bandeja-conversaciones/BRECHAS.md`
- `.kiro/specs/e8-t15-bandeja-conversaciones/BRIEF-BRECHAS.md`
- `.kiro/specs/e8-t15-bandeja-conversaciones/design.md`
- `.kiro/specs/e8-t15-bandeja-conversaciones/requirements.md`
- `.kiro/specs/e8-t15-bandeja-conversaciones/tasks.md`
- `CHANGELOG.md`

## 2026:10:30 16:54

**Resumen:** Se cerró el lado frontend de **E8-T14** (cierre del servicio). El detalle del viaje ofrece la acción "Cerrar servicio" al `jefe_operativo` y al `administrador` (los demás roles no la ven) y reemplaza el botón genérico "Transicionar a: CERRADO", que enviaba el cierre sin motivo. El cierre exige un motivo del enum generado `MotivoCierre` (`normal` o `por_incidencia`; `bitacora` se retiró por DEC-113) y se envía en `motivo_cierre`. El cierre anticipado (desde `EN_TRANSITO`) solo permite `por_incidencia` y se bloquea con la razón visible si `condiciones_activas` no trae una `INCIDENCIA`. La pantalla comunica la ventana de escritura de la conversación (3 días más con `normal`, 6 meses con `por_incidencia`, luego sólo lectura) sin calcular fechas (deuda técnica DT-02). Se adoptó `@ai27-tech/contracts@0.1.0-tracer.24`, que tipa `motivo_cierre` y declara los códigos de `409` del cierre. Textos aprobados por Producto el 2026-10-30. `typecheck`, `lint`, la suite completa (40 archivos, 202 pruebas) y `build:mock` pasan.
**Cambios:**

- `src/lib/contracts/cierreViaje.ts`: reexporta el tipo generado `MotivoCierre` y arma la entrada de cierre (`a_estado: CERRADO` + `motivo_cierre`, sin `causa`).
- `src/features/viajes/detalle/cierreViaje.ts`: funciones puras `puedeCerrar`, `tipoDeCierre`, `bloqueoDeCierre`, `motivosPermitidos`, `ventanaDeEscritura` y `ventanaTrasCierre`.
- `src/features/viajes/detalle/cierreForm.tsx`: diálogo de cierre con selector de motivo, texto de la ventana y conservación del motivo ante error.
- `src/features/viajes/detalle/DetalleViaje.tsx` y `useDetalleViaje.ts`: acción dedicada de cierre, bloqueo con razón visible, avisos de éxito/conflicto/facultad y recarga del detalle tras `409`.
- `src/lib/api/viajeDetalle.ts`: `ConflictoCodigoTransicion` y mensajes ganan `cierre_anticipado_solo_por_incidencia` y `cierre_anticipado_requiere_incidencia`; el `conflicto` genérico cae al respaldo.
- `src/mocks/data.ts` / `src/mocks/handlers.ts`: viaje `VJ-1010` (`EN_TRANSITO` con incidencia) y validación del cierre (`400`, `409` con códigos, `403`, carrera).
- `tests/viajes/CierreViaje.test.tsx`, `cierreViaje.unit.test.ts`, `cierreViaje.property.test.ts`, `viajeDetalleApi.test.ts`: cobertura de los escenarios del cierre, incluidos "un 403 no corta la sesión" y "un 401 de sesión se delega al corte del cliente".
- `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`: pin de `@ai27-tech/contracts` de `tracer.22` a `tracer.24` y su exclusión de `minimumReleaseAge`.
- `.kiro/specs/e8-t14-cierre-servicio/*`: spec y cierre de las ocho brechas.
  **Señalado:** el BFF aún no monta la ruta interna `POST /api/v1/viajes/{id}/transiciones` (`bff.go`, fase (a) del scaffolding), así que el cierre se verifica contra mocks y no de punta a punta; la matriz de errores queda cubierta con mocks hasta que exista la ruta. El `403` y los códigos de `409` ya salen de `operacion` y del `bff` (Ola C, ramas `-d`). El riesgo residual del `401` de sesión lo aceptó el Lead sin tocar `client.ts` (alternativa en DT-03). El contrato publicado ya es `tracer.29`; T14 no necesita subirlo. DEC-115, DT-02 y DT-03 constan en el mensaje del Lead y aún no aparecen en `ai27-platform-context`.
  **Archivos modificados:**
- `package.json`
- `pnpm-lock.yaml`
- `pnpm-workspace.yaml`
- `src/features/viajes/detalle/DetalleViaje.tsx`
- `src/features/viajes/detalle/cierreForm.tsx`
- `src/features/viajes/detalle/cierreViaje.ts`
- `src/features/viajes/detalle/useDetalleViaje.ts`
- `src/lib/api/viajeDetalle.ts`
- `src/lib/contracts/cierreViaje.ts`
- `src/mocks/data.ts`
- `src/mocks/handlers.ts`
- `tests/viajes/CierreViaje.test.tsx`
- `tests/viajes/cierreViaje.property.test.ts`
- `tests/viajes/cierreViaje.unit.test.ts`
- `tests/viajes/viajeDetalleApi.test.ts`
- `.kiro/specs/e8-t14-cierre-servicio/.config.kiro`
- `.kiro/specs/e8-t14-cierre-servicio/BRECHAS.md`
- `.kiro/specs/e8-t14-cierre-servicio/design.md`
- `.kiro/specs/e8-t14-cierre-servicio/requirements.md`
- `.kiro/specs/e8-t14-cierre-servicio/tasks.md`
- `CHANGELOG.md`

## 2026:10:29 17:40

**Resumen:** Se cerró el lado frontend de **E8-T13** (histórico del `viaje`: notas, estadías e incidencias). El Portal_Interno expone una vista append-only bajo `/viajes/$id/historico` con tres secciones: bitácora (registrar y listar notas de solo texto, sin tipo de entrada en V1), estadías (abrir con `motivo` y `eje_autorizacion` de los enums del contrato, cerrar, y mostrar la duración **derivada** de `inicio`/`cierre` sin rótulo `prolongada` por DEC-038) e incidencias (marcar con `tipo_interno` como texto en V1, y resolver). La vista **no ofrece editar ni borrar**: la corrección de una incidencia agrega el cierre, nunca reescribe la apertura. El gesto de resolver incidencia solo se ofrece a `supervisor`/`coordinador`; la autoridad final es el `403` del BFF. Se adoptó `@ai27-tech/contracts@0.1.0-tracer.22`, que publica `listarIncidencias` (lectura que faltaba en `tracer.21`), completando las ocho operaciones del histórico; el histórico de incidencias previas ya es observable. `typecheck`, `lint`, la suite completa (37 archivos, 170 pruebas) y `build:mock` pasan.

**Cambios:**

- `src/features/viajes/historico/HistoricoViaje.tsx`: vista append-only con las tres secciones, estados de carga/vacío/error con reintento, avisos de éxito/rechazo (`condicion_ya_abierta`, `estadia_ya_cerrada`, `403`) con `Toast`, y modal de resolución visible solo según el rol.
- `src/features/viajes/historico/NotaForm.tsx`, `EstadiaForm.tsx`, `IncidenciaForm.tsx`: captura de nota (solo texto), estadía (selectores de los enums del contrato) e incidencia (`tipo_interno` como texto, descripción opcional), con bloqueo de doble envío.
- `src/features/viajes/historico/useHistoricoViaje.ts`: lecturas de bitácora, estadías e incidencias (`useQuery`, `retry: false`) y mutaciones que invalidan la lectura correspondiente; las incidencias se leen de `listarIncidencias` (tracer.22), no del estado de sesión.
- `src/features/viajes/historico/duracionEstadia.ts` y `visibilidadCorreccion.ts`: función pura de duración derivada (sin clasificar) y predicado de rol para el gesto de corrección.
- `src/lib/api/historicoViaje.ts` y `src/lib/contracts/historicoViaje.ts`: wrappers de las ocho operaciones con clasificación de `409`/`403` en clases de error, y alias de los tipos generados del contrato.
- `src/mocks/data.ts` / `src/mocks/handlers.ts`: BFF simulado para bitácora, estadías e incidencias (incluido `GET /incidencias`), con los conflictos `409` por índice único parcial y cierre duplicado.
- `src/routes/_private/viajes/$id/route.tsx`, `index.tsx`, `historico.tsx`: el detalle pasa a ruta índice y `$id` se vuelve layout con `<Outlet/>`; esto habilita el histórico y la ficha (E8-T12) como vistas hermanas bajo el mismo parámetro.
- `tests/viajes/HistoricoViaje.test.tsx`, `historicoViaje.unit.test.ts`: cobertura de nota append-only, apertura/cierre de estadía con duración derivada, segunda incidencia rechazada con `condicion_ya_abierta`, resolución por `supervisor` y ausencia del gesto para `monitorista`, lectura del histórico al montar, y ausencia de editar/borrar.
- `.kiro/specs/e8-t13-historico-notas-estadias-incidencias/*`: spec y cierre de brechas (las cinco brechas cerradas).

**Señalado:** `tracer.22` cerró la última brecha de contrato (lectura de incidencias). Esta entrada se integra sobre el merge de `pf-wfi-d` que trajo E8-T12 (ficha técnica): el layout de rutas con `<Outlet/>` que introduce E8-T13 también habilita la vista de ficha, que había quedado anidada sin punto de montaje.

## 2026:10:29 14:30

**Resumen:** Se cerró el lado frontend de **E8-T12** (ficha técnica del `viaje`): el `monitorista` consulta los datos conocidos del viaje y la `escolta` derivada del roster en solo lectura, y captura/edita la ficha de forma incremental. El tracto se captura como objeto `{placas, economico, marca, modelo, color}` de texto libre opcional; los contenedores son grupo repetible `0..N` con `{economico, placas, sello, color}`; la lista de GPS se elige del catálogo registrado (solo dispositivos activos). El guardado usa `PATCH` con colecciones por reemplazo y bloqueo de doble guardado, y la ficha se representa solo con la respuesta confirmada por el BFF. Se adoptó `@ai27-tech/contracts@0.1.0-tracer.21`, que publica `obtenerFicha`/`guardarFicha`, `Tracto`, `Contenedor`, el catálogo `GET /gps`, `tipo_servicio` en lectura y `arribo` en destino. `typecheck` y la suite completa (35 archivos, 155 pruebas) pasan.

**Cambios:**

- `src/features/viajes/ficha/FichaTecnicaViaje.tsx`: vista de la ficha con datos del viaje, destinos en solo lectura (con `arribo`) y la sección de `escolta` derivada del roster (`listarUnidades`), sin recaptura de custodios ni patrulla.
- `src/features/viajes/ficha/FichaEditor.tsx` y `adaptadorFichaTecnica.ts`: editor incremental compuesto con primitivas de `@ai27-tech/ui` y frontera de adaptador al contrato (`PATCH`, colecciones por reemplazo, deduplicación de GPS, descarte de contenedores vacíos).
- `src/features/viajes/ficha/useFichaTecnica.ts`: estado de lectura de detalle, ficha, catálogo GPS y escolta; mutación que representa la ficha solo con la respuesta del BFF.
- `src/lib/api/fichaTecnica.ts` y `src/lib/contracts/fichaTecnica.ts`: wrapper y alias de contrato para `obtenerFicha`, `guardarFicha` y el catálogo de GPS (solo activos).
- `src/mocks/data.ts` / `src/mocks/handlers.ts`: BFF simulado para ficha y catálogo GPS.
- `src/routes/_private/viajes/$id/ficha.tsx`: ruta privada de la ficha del viaje.
- `tests/viajes/FichaTecnicaViaje.test.tsx`, `FichaEditor.test.tsx`, `fichaTecnica.test.ts`: cobertura de lectura, escolta derivada, contenedores `0..N`, selección de GPS, adaptador, bloqueo de doble guardado y ausencia de campos excluidos.
- `.kiro/specs/e8-t12-ficha-tecnica-viaje/*`: spec y cierre de brechas.

**Señalado (fuera del alcance V1):** la **edición** de destinos desde la ficha queda fuera por **DEC-109** (destinos de solo lectura en V1; se capturan al crear el viaje). Su edición post-creación se difiere al camino B (una operación nueva del viaje) en una fase posterior. El `arribo` del destino existe en el contrato pero ninguna operación lo escribe aún (deuda registrada en DEC-109, no bloquea V1). `tracer.22` (lectura de incidencias) pertenece a E8-T13, no a esta tarea.

## 2026:10:26 18:00

**Resumen:** Se implementó E8-T6 en el Portal_Interno: corte reactivo de sesión ante un `401` no recuperable, refresco coordinado con reintento único, `refreshToken` solo en memoria, navegación al login con destino preservado y Mensaje_Sesion_Finalizada compuesto con `@ai27-tech/ui`.

**Cambios:**

- `src/lib/api/client.ts`, `refreshCoordinator.ts` y `sessionCut.ts`: máquina de recuperabilidad del `401`, coalescencia del refresco y corte idempotente.
- `src/lib/api/tokenStore.ts`: sesión únicamente en memoria; no se persisten credenciales en `localStorage`.
- `src/context/SessionContext.tsx` y la ruta de login: navegación a `/login?motivo=sesion_finalizada` y aviso neutral.
- Pruebas Vitest y `e2e/session-cut.spec.ts` para refresco exitoso, corte, degradación y evento observable.
- `docs/decisiones/e8-t6-brecha-contrato-401.md`: registro de la brecha contractual externa.

**Señalado fuera del alcance:** el contrato actual no distingue con un `codigo` entre token expirado y sesión revocada; el portal no inventa esa causa.

Todos los cambios relevantes del proyecto se documentan en este archivo.
Las entradas se escriben en español, con fecha en formato `yyyy:mm:dd` y hora en formato `hora:minuto`.
Las entradas más recientes se colocan al inicio.

## 2026:10:26 16:17

**Resumen:** Se completó el alcance implementable en frontend de **E8-T5**: el Portal_Interno captura un Segundo_Factor opcional y lo transporta en el mismo `POST /sesion` cuando el Usuario_Interno proporciona un código. La integración usa `@ai27-tech/contracts@0.1.0-tracer.20`, que publica `CredencialesEntrada.segundo_factor`. Se documentó como brecha externa la distinción de un TOTP inválido frente a credenciales inválidas: Identidad/Keycloak todavía colapsa ambos casos en el mismo `401`, por lo que el portal conserva el Mensaje_Generico_Credenciales. `typecheck`, `lint`, `build`, la suite completa (30 archivos, 136 pruebas) y los e2e (3 pruebas) pasan.

**Cambios:**

- `src/features/sesion/LoginForm.tsx`: campo opcional de Segundo_Factor con `Input` y `FormField` de `@ai27-tech/ui`; el campo se omite del body cuando está vacío.
- `tests/sesion/LoginForm.test.tsx` / `tests/contracts/sesion.test.ts`: cobertura de captura, omisión y compatibilidad con `CredencialesEntrada` de tracer.20.
- `e2e/login.spec.ts`: verificación del body real del login con Segundo_Factor, además del render y login válido.
- `.kiro/specs/e8-t5-login-segundo-factor/{requirements,design,tasks}.md`: actualización del estado contractual, B1/B2 completadas, B3 diferida y B4 parcial.
- `.kiro/specs/e8-t5-login-segundo-factor/solicitud-contrato-bff-segundo-factor.md`: registro de la brecha externa de Identidad y del pendiente A-14/A-3.

**Señalado (fuera del alcance frontend):** la propagación runtime del campo en el BFF y la emisión de un código estable para TOTP inválido dependen de servicios externos. No se inventó un código de error ni se simuló ese comportamiento en los mocks.

## 2026:10:26 13:14

**Resumen:** Se cerró el lado frontend de **E8-T11** (crear un `viaje` por Operación): el `jefe_operativo` selecciona un `cliente` dentro de su alcance, captura origen, destinos y fecha/hora, y opcionalmente selecciona una o más `unidades` como escolta. El flujo encadena `crearViaje` → `asignarRecursos`, muestra `APROBADO` o `ASIGNADO` únicamente con confirmación contractual y conserva el viaje creado cuando la asignación falla. Se cerraron las brechas de contrato adoptando `@ai27-tech/contracts@0.1.0-tracer.20`, que publica `listarClientes` y `Asignacion.estado`. `typecheck`, `lint`, `build:mock` y la suite completa (27 archivos, 124 pruebas) pasan.

**Cambios:**

- `src/lib/contracts/clientes.ts` (nuevo) / `src/lib/api/clientes.ts` (nuevo): alias generados para `Cliente`/`PaginaClientes`, wrapper de `listarClientes` (`GET /clientes`) y consumo de todas las páginas por cursor.
- `src/lib/contracts/viajes.ts` / `src/lib/api/viajes.ts`: alias generado de `CrearViajeEntrada` y wrapper contractual `crearViaje` (`POST /viajes`).
- `src/features/viajes/crear/CrearViaje.tsx` (nuevo): pantalla privada de creación para `jefe_operativo`, con cliente, origen, destinos ordenados, fecha/hora, roster opcional, estados accesibles, resultado y continuación al detalle cuando falla la asignación.
- `src/features/viajes/crear/ClienteSelector.tsx` (nuevo): selector compuesto con `@ai27-tech/ui`, estados de carga, vacío, error, reintento y selección válida sin texto libre.
- `src/features/viajes/crear/useCrearViaje.ts` / `adaptadorCrearViaje.ts` (nuevos): consultas de clientes y unidades, validación, transformación a tipos generados, secuencia contractual, clasificación de errores y protección contra doble confirmación.
- `src/routes/_private/viajes/crear.tsx` (nuevo) / `src/features/viajes/BandejaViajes.tsx`: ruta privada y entrada de navegación para crear viajes.
- `src/mocks/data.ts` / `src/mocks/handlers.ts`: clientes activos paginados, creación de viajes y asignación con `estado: ASIGNADO`, manteniendo la forma de tracer.20.
- `package.json` / `pnpm-workspace.yaml` / `pnpm-lock.yaml`: actualización de `@ai27-tech/contracts` de `0.1.0-tracer.18` a `0.1.0-tracer.20`.
- `tests/viajes/{CrearViaje,ClienteSelector,clientesApi,crearViaje}.test.*` (nuevos): cobertura de formulario, selector, paginación, destinos, secuencia, resultado `ASIGNADO`, rechazo atómico y doble confirmación.
- `.kiro/specs/e8-t11-crear-viaje-operacion/tasks.md`: tareas 1–14 marcadas como completadas.

**Archivos modificados:**

- `src/features/viajes/crear/` · `src/routes/_private/viajes/crear.tsx`
- `src/lib/api/clientes.ts` · `src/lib/api/viajes.ts`
- `src/lib/contracts/clientes.ts` · `src/lib/contracts/viajes.ts`
- `src/mocks/data.ts` · `src/mocks/handlers.ts`
- `package.json` · `pnpm-workspace.yaml` · `pnpm-lock.yaml`
- `tests/viajes/` y `tests/contracts/sesion.test.ts`
- `.kiro/specs/e8-t11-crear-viaje-operacion/tasks.md`

**Señalado (no se tocó):** `pf-pkg-contracts` se sincronizó a `pf-contracts-m` con `VERSION v0.1.0-tracer.20`; `ai27-platform-context` ya estaba al día en el commit `ba1abc3`. No se crearon commits en esta sesión.

## 2026:10:23 16:13

**Resumen:** Se cerró el lado frontend de **E8-T10** (asignar la escolta —una o más `unidades` del roster— a un `viaje` `APROBADO`), satisfaciendo `E1-HU-004`: el `Jefe Operativo` selecciona una o más unidades completas (paquete vehículo + custodios, ADR 31), la reserva es atómica y el viaje pasa a `ASIGNADO` (DEC-026); la aptitud es informativa y no gatea (DEC-055). La feature ya existía implementada contra mock (Opción A); esta entrada registra el **cierre de la brecha de contrato**: se adoptó `@ai27-tech/contracts@0.1.0-tracer.18`, que proyecta al `bff` las operaciones reales `asignarRecursos` (`POST /api/v1/viajes/{id}/asignacion`, respuesta `Asignacion`, 409 con código único `recurso_no_disponible`) y `listarUnidades` (`GET /api/v1/unidades`, `PaginaUnidades`). Los tipos locales esperados pasan a alias generados y los wrappers apuntan a la superficie real; los mocks se conservan como emulación fiel del `bff`. Además, el roster de asignación **solo ofrece unidades `activa`**: las inactivas no se muestran (el contrato describe `activa` como "disponible para asignarse", así que una inactiva no es asignable), y un roster solo-de-inactivas se lee como "sin unidades disponibles". `typecheck`, `lint` y `test` (23 archivos, 110 pruebas) en verde; `build` en verde.

**Cambios:**

- `src/lib/contracts/viajeDetalle.ts`: `AsignacionEntrada`, `Asignacion`, `UnidadAsignada`, `AptitudRecurso` dejan de ser interfaces locales y pasan a alias de `components['schemas']` del OpenAPI generado (tracer.18); cabecera actualizada para reflejar la brecha cerrada.
- `src/lib/contracts/unidades.ts`: `Unidad` y `PaginaUnidades` pasan a alias generados (antes interfaces locales); la lista del roster no expone aptitud, solo `activa`.
- `src/lib/api/unidades.ts` / `src/lib/api/viajeDetalle.ts`: `listarUnidades` y `asignarEscolta` quedan como superficie real del `bff` (comentarios de "ruta esperada" retirados); `ErrorAsignacion` clasifica el 409 `recurso_no_disponible` (código único, incluye la carrera).
- `src/features/viajes/detalle/asignacionForm.tsx`: el roster filtra a solo unidades `activa` antes de pintar la tabla; se retiraron la columna "Disponibilidad", el `Badge` de activa/inactiva y el import de `Badge`. Las inactivas ya no se muestran como asignables; si no queda ninguna activa, cae en el estado "Sin unidades disponibles".
- `package.json` / `pnpm-workspace.yaml` / `pnpm-lock.yaml`: `@ai27-tech/contracts` de `0.1.0-tracer.15` a `0.1.0-tracer.18` (cambio aditivo y compatible según el CHANGELOG de contratos).
- `tests/viajes/AsignacionForm.test.tsx` / `tests/viajes/Asignacion.test.tsx`: se ajustaron a la nueva regla (la unidad inactiva no se muestra; un roster solo-de-inactivas se ve vacío) y se agregó la cobertura correspondiente.
- `.kiro/specs/e8-t10-asignar-escolta/{requirements,design,tasks}.md`: notas de contrato marcadas como brecha CERRADA en tracer.18; checkpoint final de verificación completado.

**Archivos modificados:**

- `src/lib/contracts/viajeDetalle.ts` · `src/lib/contracts/unidades.ts`
- `src/lib/api/unidades.ts` · `src/lib/api/viajeDetalle.ts`
- `src/features/viajes/detalle/asignacionForm.tsx`
- `package.json` · `pnpm-workspace.yaml` · `pnpm-lock.yaml`
- `tests/viajes/AsignacionForm.test.tsx` · `tests/viajes/Asignacion.test.tsx`
- `.kiro/specs/e8-t10-asignar-escolta/{requirements,design,tasks}.md`

**Señalado (no se tocó):** los mocks MSW de `GET /unidades` y `POST /viajes/{id}/asignacion` se conservan como backend simulado de desarrollo/test (ahora emulan el contrato publicado). Quedan abiertas, fuera del alcance de E8-T10, dos consultas a Operación: (1) distinguir "carrera" de "sin recursos" en el 409 (el dominio los colapsa en `recurso_no_disponible`, decisión de contrato 2026-10-22); (2) confirmar el tratamiento de las unidades **inactivas** en el roster de asignación —hoy el frontend las oculta por prudencia, pero falta definir si deben filtrarse en el `bff`, ocultarse en el portal o rechazarse al asignar—. No se corrió `pnpm format:check`, `pnpm test:e2e` ni la verificación manual en `dev:mock` en esta sesión; la integración contra el `bff` real no se probó (lo verificado es contra el contrato generado y el mock).

## 2026:10:22 13:31

**Resumen:** Se implementó **E8-T9** (revisar, aprobar o rechazar la `solicitud`) sobre el detalle del `viaje` del panel interno, satisfaciendo `E1-HU-003`: Aprobar queda deshabilitado mientras falte la `fecha_hora_servicio` y el `Jefe Operativo` la completa antes (guarda de la aprobación, DEC-010 #2); Rechazar exige motivo (reutiliza el modal de causa de E8-T8); las acciones se derivan de la máquina de estados generada, no de una lista escrita a mano. Se agregó una **barra de progreso de navegación entre rutas** (chrome de layout) con precarga del chunk al pasar el cursor sobre los `Link` del sidebar, para dar señal inmediata al cambiar de vista y evitar el doble clic. Se **cerró la brecha de contrato** de completar `fecha_hora_servicio` adoptando `@ai27-tech/contracts@0.1.0-tracer.15`, que publica la operación real `completarFechaHora` (`PATCH /api/v1/viajes/{id}/fecha-hora`, esquema `FechaHoraEntrada`, respuesta `ViajeDetalle`): el tipo local esperado pasa a alias generado, el wrapper clasifica el 409 real del contrato (`viaje_en_estado_terminal`) y el mock simula el contrato publicado. `typecheck`, `lint` y `test` (19 archivos, 96 pruebas) en verde; `build` en verde.

**Cambios:**

- `src/features/viajes/detalle/decisionSolicitud.ts` (nuevo): guard puro `puedeAprobar(viaje)` = `SOLICITADO` con `fecha_hora_servicio` presente; helper `tieneFechaHora`. Único punto de la regla, sin dependencia de UI.
- `src/features/viajes/detalle/fechaHoraForm.tsx` (nuevo): captura de `fecha_hora_servicio` con `Input type="datetime-local"` dentro de `Form`/`FormField` (solo `@ai27-tech/ui`); confirmar deshabilitado con el campo vacío; propaga el error de la mutación. Simétrico a `etaForm.tsx`, ningún componente nuevo.
- `src/features/viajes/detalle/DetalleViaje.tsx`: la acción `APROBADO` aplica `puedeAprobar` (botón deshabilitado con "(falta fecha/hora)"); aviso "Falta la fecha y hora del servicio" con acción "Completar fecha y hora" que abre `FechaHoraForm` en `Modal`; al confirmar refleja el dato y habilita Aprobar sin recarga; `RECHAZADO_POR_AI27` reutiliza el modal de causa obligatoria; defensa en profundidad en `handleAccion`.
- `src/features/viajes/detalle/useDetalleViaje.ts`: `useMutation` de `completarFechaHora` que invalida `['viaje', id]` al confirmar; expone `completarFechaHora(fecha_hora_servicio)` en el contrato plano del hook.
- `src/components/layout/RouteProgressBar.tsx` (nuevo) y `src/styles/globals.css`: barra de progreso superior fija durante la navegación, con solo tokens de `@ai27-tech/ui` (`--ui-color-primary`) y respeto a `prefers-reduced-motion`.
- `src/main.tsx`: `createRouter` con `defaultPendingComponent` (la barra), `defaultPendingMs: 100`, `defaultPendingMinMs: 300` y `defaultPreload: 'intent'` (precarga del chunk al hacer hover/foco sobre los `Link`).
- `src/lib/contracts/viajeDetalle.ts`: `FechaHoraEntrada` deja de ser interfaz local y pasa a alias del tipo generado (`Schemas['FechaHoraEntrada']`); se actualizó la cabecera para reflejar la brecha cerrada en tracer.15.
- `src/lib/api/viajeDetalle.ts`: `completarFechaHora` clasifica el 409 real del contrato (`viaje_en_estado_terminal`, no `transicion_no_permitida`, que es solo de `transicionarViaje`).
- `src/mocks/handlers.ts` / `src/mocks/data.ts`: el handler y el helper de `fecha-hora` pasan a simular el contrato publicado (ya no una forma "esperada"); comentarios de versión actualizados a tracer.15.
- `src/features/viajes/viajeVista.ts`: comentario de versión actualizado a tracer.15.
- `package.json` / `pnpm-workspace.yaml` / `pnpm-lock.yaml`: `@ai27-tech/contracts` de `0.1.0-tracer.13` a `0.1.0-tracer.15`.
- `tests/viajes/DecisionSolicitud.test.tsx` (nuevo): Aprobar deshabilitado sin fecha/hora y habilitado tras completarla; Rechazar exige motivo; e2e de las dos ramas (aprobar → `APROBADO`, rechazar → `RECHAZADO_POR_AI27`).
- `tests/viajes/decisionSolicitud.property.test.ts` (nuevo): property tests del guard (verdadero sii `SOLICITADO` con fecha/hora; bloqueo en otros estados; determinismo).
- `tests/viajes/completarFechaHora.test.ts` (nuevo): petición correcta y retorno de `ViajeDetalle`; clasificación del 409 real; propagación de 404 como `ApiError`.
- `tests/viajes/DetalleViaje.test.tsx`: se retiró el placeholder de E8-T8, reemplazado por las pruebas reales de decisión.
- `.kiro/specs/e8-t9-aprobar-rechazar-solicitud/`: spec (requirements, design, tasks) y documento de brecha de contrato, marcado como cerrado.

**Archivos modificados:**

- `src/features/viajes/detalle/decisionSolicitud.ts` (nuevo) · `src/features/viajes/detalle/fechaHoraForm.tsx` (nuevo) · `src/features/viajes/detalle/DetalleViaje.tsx` · `src/features/viajes/detalle/useDetalleViaje.ts`
- `src/components/layout/RouteProgressBar.tsx` (nuevo) · `src/main.tsx` · `src/styles/globals.css`
- `src/lib/contracts/viajeDetalle.ts` · `src/lib/api/viajeDetalle.ts`
- `src/mocks/data.ts` · `src/mocks/handlers.ts` · `src/features/viajes/viajeVista.ts`
- `package.json` · `pnpm-workspace.yaml` · `pnpm-lock.yaml`
- `tests/viajes/DecisionSolicitud.test.tsx` (nuevo) · `tests/viajes/decisionSolicitud.property.test.ts` (nuevo) · `tests/viajes/completarFechaHora.test.ts` (nuevo) · `tests/viajes/DetalleViaje.test.tsx` (eliminado placeholder)
- `.kiro/specs/e8-t9-aprobar-rechazar-solicitud/{requirements,design,tasks}.md` · `.kiro/specs/e8-t9-aprobar-rechazar-solicitud/brecha-contrato-completar-fecha-hora.md`

**Señalado (no se tocó):** el mock MSW de `PATCH /viajes/{id}/fecha-hora` se conserva (es el backend simulado de desarrollo/test; ahora simula el contrato publicado, no una forma inventada). Queda abierta la brecha de librería: `@ai27-tech/ui` no publica un `Spinner`/`ProgressBar` reutilizable, por lo que `RouteProgressBar` es chrome de layout local hasta que la librería lo publique (TODO documentado en el archivo). No se corrió `pnpm format:check`, `pnpm test:e2e` ni la verificación manual en `dev:mock` en esta sesión; la integración contra el `bff` real no se probó (lo verificado es contra el contrato generado y el mock).

## 2026:10:21 13:05

**Resumen:** Se implementó **E8-T8** (detalle del viaje: avance y ETA manual) en el panel interno: nueva pantalla `/_private/viajes/$id` que lee el detalle con estado canónico, deriva las acciones de transición de la máquina de estados generada (`@ai27-tech/contracts/estados`), permite registrar transiciones (con captura de causa obligatoria en rechazos/cancelación, DEC-020 #2) y fijar el ETA a mano marcado "estimado, no en vivo" (ADR 20 / DEC-007). Se migró la capa de contrato a `@ai27-tech/contracts@0.1.0-tracer.13`, que ya publica los endpoints internos del viaje (`obtenerViajeInterno`, `transicionarViaje`, `fijarEta`): los tipos del detalle pasan a derivarse del OpenAPI generado (`@ai27-tech/contracts/openapi/bff`), retirando la réplica manual. El 409 se clasifica por el `codigo` real del cuerpo (`transicion_no_permitida` / `viaje_en_estado_terminal`), no por el endpoint. La fila de la bandeja (E8-T7) se hizo clickeable para navegar al detalle, y la ruta `viajes.tsx` pasó a `viajes/index.tsx` para alojar la ruta hija `$id`. `typecheck`, `lint` y `test` (17 archivos, 85 pruebas) en verde; `build` en verde.

**Cambios:**

- `src/lib/contracts/viajeDetalle.ts`: los tipos `ViajeDetalle`, `ViajeInterno`, `CondicionAbierta`, `TransicionEntrada`, `EtaEntrada` pasan a ser alias de `components['schemas']` del OpenAPI generado (tracer.13); se eliminó la réplica manual. Reexporta `EstadoViaje`/`TRANSICIONES_VIAJE`/`puedeTransicionar`/`esTerminal` del contrato de estados.
- `src/lib/api/viajeDetalle.ts` (nuevo): wrapper `obtenerDetalle`/`transicionar`/`fijarEta`; clasifica el 409 por el `codigo` real del cuerpo mediante `clasificarConflicto`, con valor de respaldo solo si el cuerpo no trae código interpretable. Expone `ErrorTransicion`.
- `src/lib/api/client.ts`: el cliente lee el cuerpo de las respuestas de error y extrae el `codigo` (`leerCodigoError`), tolerando las formas `{codigo}` y `{error:{codigo}}`.
- `src/lib/api/errors.ts`: `ApiError` transporta ahora un `codigo` opcional de negocio.
- `src/features/viajes/detalle/accionesTransicion.ts` (nuevo): `accionesDesde(estado)` filtra `TRANSICIONES_VIAJE` por origen, excluye `PATRULLA_EN_CAMINO` y devuelve vacío en terminales.
- `src/features/viajes/detalle/causaTransicion.ts` (nuevo): `requiereCausa(destino)` marca rechazos y cancelación como destinos que exigen causa (el contrato no publica ese metadato por arista).
- `src/features/viajes/detalle/useDetalleViaje.ts` (nuevo): `useQuery` de lectura + `useMutation` de transición/ETA con invalidación; expone contrato plano a la presentación y detecta 401.
- `src/features/viajes/detalle/DetalleViaje.tsx` (nuevo): presentación con cabecera (estado + condiciones separadas, P15), paradas con fase del bucle derivada del estado canónico (Req 5.1), ETA marcado "no en vivo" y ofrecido solo si el viaje no es terminal (Req 4.1), acciones, modales de ETA y de causa, toasts para carrera/éxito/error, delegación de 401 al AppShell y estados de carga/error con reintento.
- `src/features/viajes/detalle/etaForm.tsx` y `causaForm.tsx` (nuevos): formularios de captura de ETA (datetime) y de causa obligatoria, compuestos solo con `@ai27-tech/ui`.
- `src/routes/_private/viajes/$id.tsx` (nuevo): ruta de detalle `createFileRoute('/_private/viajes/$id')`.
- `src/routes/_private/viajes.tsx` → `src/routes/_private/viajes/index.tsx`: la bandeja pasa a ruta índice para alojar la ruta hija `$id`.
- `src/features/viajes/filaViaje.tsx`: `columnasViaje` pasa a `obtenerColumnasViaje(navigate)`; la celda del id es un botón que navega al detalle. `BandejaViajes.tsx` consume la factory con `useNavigate`.
- `src/mocks/{data,handlers}.ts`: catálogo de detalles por id + handlers de detalle, transición (409 `transicion_no_permitida`) y ETA (409 `viaje_en_estado_terminal`), cumpliendo la forma generada.
- `package.json` / `pnpm-workspace.yaml` / `pnpm-lock.yaml`: `@ai27-tech/contracts` de `0.1.0-tracer.11` a `0.1.0-tracer.13`.
- `tests/viajes/{viajeDetalleApi,causaTransicion,accionesTransicion.property,DetalleViaje}.test.{ts,tsx}`: wrapper de API ejercido contra un servidor MSW (clasificación de 409 por código real, incluido el caso cruzado), causa requerida, property tests de acciones y smoke de UI.

**Archivos modificados:**

- `src/lib/contracts/viajeDetalle.ts` · `src/lib/api/viajeDetalle.ts` (nuevo) · `src/lib/api/client.ts` · `src/lib/api/errors.ts`
- `src/features/viajes/detalle/{accionesTransicion,causaTransicion,useDetalleViaje}.ts` (nuevos) · `src/features/viajes/detalle/{DetalleViaje,etaForm,causaForm}.tsx` (nuevos)
- `src/routes/_private/viajes/$id.tsx` (nuevo) · `src/routes/_private/viajes/index.tsx` (renombrado desde `viajes.tsx`)
- `src/features/viajes/filaViaje.tsx` · `src/features/viajes/BandejaViajes.tsx` · `src/features/viajes/viajeVista.ts`
- `src/mocks/data.ts` · `src/mocks/handlers.ts`
- `package.json` · `pnpm-workspace.yaml` · `pnpm-lock.yaml`
- `tests/viajes/{viajeDetalleApi,causaTransicion,accionesTransicion.property,DetalleViaje}.test.{ts,tsx}`
- `.kiro/specs/e8-t8-detalle-viaje-avance-eta/{requirements,design,tasks}.md`

**Señalado (no se tocó):** el contrato no entrega estado por parada (`ViajeInterno.destinos` es `{nombre, numero_envio?}[]`), así que el bucle multi-parada (Req 5) muestra la fase global derivada del estado canónico, no un marcador arribado/descargado por destino; queda como brecha documentada hasta que el `bff` publique estado por parada. `numero_envio` es opcional en el contrato generado: la UI oculta la línea "Envío:" y usa un `key` de respaldo cuando falta. No se corrió `pnpm format:check`, `pnpm test:e2e` ni la verificación manual en `dev:mock` en esta sesión.

## 2026:10:20 17:20

**Resumen:** Se implementó **E8-T7** (bandeja operativa de viajes) en el panel interno: la ruta `/_private/viajes` deja de ser un stub y pasa a listar los viajes del alcance del usuario pidiéndolos al `bff` (operación `listarViajes`, `GET /api/v1/viajes`), mostrando exactamente lo que el `bff` autoriza y entrega (P10) y separando el estado de progreso de las condiciones ortogonales (P15). El listado se consume contra el contrato generado `@ai27-tech/contracts` (`ViajeResumen = { id, estado, origen }`; `PaginaViajesResumen = { items, cursor_siguiente }`) y toda la interfaz usa componentes de `@ai27-tech/ui`: `FilterBar` (filtro por estado con chips y limpiar), `Table` (filas con estado literal y columna de condiciones), `Pagination`, `Badge` y `Card`. Para disponer de `FilterBar` se subió la librería de `0.2.0-beta.1` a `0.2.0-beta.6` (cambio aditivo de exports; nada de lo que el repo ya usaba cambió). Se montó TanStack Query en `providers.tsx` (`retry: false`). `typecheck`, `lint` y `test` (12 archivos, 50 pruebas: 35 previas + 15 de E8-T7, incluidas 5 Correctness Properties con `fast-check` a 100+ iteraciones) en verde; `build` en verde.

**Cambios:**

- `src/lib/contracts/viajes.ts` (nuevo): reexporta del contrato los tipos de wire (`ViajeResumen`, `PaginaViajesResumen`) y los enums de dominio (`EstadoViaje`, `CondicionViaje`, `ESTADOS_VIAJE`). No se escribe ninguna forma de wire a mano.
- `src/lib/api/viajes.ts` (nuevo): wrapper de dominio `listarViajes(params, accessToken)` + `construirQueryString` pura; delega en `client.ts` (features/routes nunca llaman al cliente directo).
- `src/features/viajes/viajeVista.ts` (nuevo): modelo de vista y `adaptarItem`/`adaptarPagina`; preserva el estado literal del `bff` y aísla la brecha de condiciones (`condiciones_activas?`).
- `src/features/viajes/bandejaReducer.ts` (nuevo): reducer puro del estado de vista. Modela la paginación por cursor sobre un control numérico con `{ pagina, cursores }` (pila de cursores por página) y las acciones `cambiarFiltro` (reinicia a página 1) e `irAPagina` (avanza apilando el `cursor_siguiente`, retrocede recortando la pila).
- `src/features/viajes/filaViaje.tsx` (nuevo): `columnasViaje` con `Table`/`Column` de la librería; estado literal con `data-testid="estado"` y condiciones en columna separada con `Badge` por condición (`VARIANTE_CONDICION` cubre el enum). Columnas no sortables (el orden lo fija el `bff`).
- `src/features/viajes/useBandejaViajes.ts` (nuevo): conecta el reducer con `useQuery` (`queryKey: ['viajes', params]`, `retry: false`); expone `filas`, `cursorSiguiente`, `pagina`, estados de UI, `reintentar`, `cambiarFiltro` e `irAPagina`; detecta 401 vía `ApiError.kind === 'noAutorizado'`.
- `src/features/viajes/BandejaViajes.tsx` (nuevo): presentación. `FilterBar` + `Table` + `Pagination` de la librería, los cuatro estados de UI (carga, vacío con filtro visible, error con reintento, 401 delegado al flujo de sesión del AppShell) y el error compuesto con `Card`/`CardBody`/`CardFooter`.
- `src/routes/_private/viajes.tsx`: se reemplaza el stub por `createFileRoute('/_private/viajes')({ component: BandejaViajes })`.
- `src/app/providers.tsx`: se monta `QueryClientProvider` (sin reintentos, sin refetch en focus) envolviendo `SessionProvider`.
- `src/styles/globals.css`: `color-scheme: dark` se engancha a `[data-theme='dark']` (antes solo a `.dark`, que no se ponía), para que los popups nativos sigan el tema oscuro.
- `src/mocks/{data,handlers}.ts`: catálogo de viajes demo + handler `GET /viajes` del backend simulado (filtra por `estado`, pagina por `cursor`), para que la bandeja tenga datos en modo mock.
- `package.json`: `@ai27-tech/ui` sube a `0.2.0-beta.6`; se agrega `fast-check` como devDependency (PBT, exigido por el diseño del spec).
- `tests/viajes/*` (nuevos): property tests (Properties 1–5) y pruebas de ejemplo de UI con MSW (cuatro estados, filtro y paginación).

**Archivos modificados:**

- `src/lib/contracts/viajes.ts` · `src/lib/api/viajes.ts` (nuevos)
- `src/features/viajes/{viajeVista,bandejaReducer,useBandejaViajes}.ts` · `src/features/viajes/{filaViaje,BandejaViajes}.tsx` (nuevos)
- `src/routes/_private/viajes.tsx` · `src/app/providers.tsx` · `src/styles/globals.css`
- `src/mocks/data.ts` · `src/mocks/handlers.ts`
- `package.json` · `pnpm-lock.yaml`
- `tests/viajes/{viajeVista.property,bandejaReducer.property,filaViaje.property,useBandejaViajes.property}.test.{ts,tsx}` · `tests/viajes/{viajesApi,BandejaViajes}.test.{ts,tsx}` · `tests/viajes/mswServer.ts` (nuevos)
- `.kiro/specs/e8-t7-bandeja-viajes/{requirements,design,tasks}.md`

**Señalado (no se tocó):** dos brechas de contrato quedan abiertas y documentadas, no se inventan en el frontend. (1) `ViajeResumen` del `bff` no entrega condiciones activas por ítem, así que la columna "Condiciones" va vacía hasta que el contrato las publique (punto de integración aislado en `viajeVista.ts`). (2) El `bff` no expone su tamaño de página; el `Pagination` numérico de la librería usa un espejo `TAMANO_PAGINA` solo para posicionar el control, mientras que la verdad de "hay más" la da `cursor_siguiente`. El filtro por cliente queda fuera de V1 (el contrato solo admite `estado`). La librería no ofrece paginación por cursor pura: se mapea `Pagination` numérico con una pila de cursores. No se corrió `pnpm format:check`, `pnpm test:e2e` ni la verificación manual en `dev:mock` en esta sesión; nada está commiteado todavía.

## 2026:10:20 13:21

**Resumen:** Se implementó **E8-T4** (shell del panel) en el panel interno: se reemplazó el `_private.tsx` que era un `<Outlet />` desnudo por un `AppShell` con sidebar de navegación persistente y topbar con la identidad de sesión, compuesto desde el rol del token (DEC-053). La navegación lista las seis áreas de la tarea (Viajes · Conversaciones · Emergencias · Catálogos · Reportes · Administración) y, como afordancia de UI, oculta Reportes y Catálogos solo al rol `reaccion` (DEC-022 #9); la negación real de acceso sigue siendo del `bff`. El inicio por rol aterriza a cada usuario en su pantalla (jefe_operativo/administrador → panel; monitorista/supervisor/coordinador → dashboard de monitoreo; ejecutivo → conversaciones; reaccion → emergencias). El cierre de sesión se movió al pie del sidebar, arriba del botón de contraer de la librería. Todos los estilos usan `@ai27-tech/ui` (componentes `Sidebar`, `SidebarItem`, `Card`, `Button`) y sus variables CSS; el colapso del sidebar es el nativo de la librería. Se agregaron pantallas stub para las seis áreas, de modo que ninguna pestaña cae en Not Found. `typecheck` y `test` (6 archivos, 23 pruebas: 13 previas + 10 nuevas de E8-T4) en verde; `build:mock` en verde.

**Cambios:**

- `src/routes/_private.tsx`: el layout privado envuelve el `<Outlet />` con `AppShell`. Se extrajo la decisión de la guarda a `resolverGuardaPrivada(haySesion, destino)` (pura y probable); `beforeLoad` la consume y redirige a `/login` conservando el destino en `?redirect=`.
- `src/components/layout/AppShell.tsx` (nuevo): estructura sidebar + topbar + área de contenido; mantiene el estado de colapso y ejecuta el cierre de sesión (`logout()` del contexto + navegación a `/login`).
- `src/components/layout/NavigationSidebar.tsx` (nuevo): sidebar compuesto por rol con `Sidebar`/`SidebarGroup`/`SidebarItem` de la librería; marca en el header que se adapta al colapso; `SidebarItem` navega con `Link` de TanStack Router y marca la ruta activa; item de cierre de sesión empujado al pie.
- `src/components/layout/navigationConfig.ts` (nuevo): tipos, catálogo `NAV_ITEMS` (las seis áreas con el modelo `ocultarPara`) y `entradasVisiblesPara(rol)`. Separado del componente para no romper el fast refresh y para poder probarlo aislado.
- `src/components/layout/SessionTopbar.tsx` (nuevo): topbar adelgazada (alto `3.5rem`, alineada al header del sidebar) que muestra el `id` del sujeto y el rol legible.
- `src/components/layout/StubPage.tsx` (nuevo): página stub reutilizable para áreas aún no implementadas, con estilos de la librería.
- `src/components/layout/index.ts` (nuevo): barrel de la capa de layout.
- `src/lib/hooks/useInitialRoute.ts` (nuevo): `getInitialRouteForRole(rol)` con el mapeo rol → ruta inicial.
- `src/routes/_private/index.tsx`: la ruta índice redirige al inicio del rol según `getInitialRouteForRole`.
- `src/routes/_private/{viajes,conversaciones,emergencias,catalogos,reportes,administracion}.tsx` y `jefe-operativo/panel.tsx`, `monitoreo/dashboard.tsx` (nuevos): pantallas stub de las áreas, con sus layouts `jefe-operativo.tsx` y `monitoreo.tsx`.
- `tests/layout/navigation-visibility.test.ts`, `initial-route.test.ts`, `private-guard.test.ts` (nuevos): las tres pruebas de la definición de terminado (Reacción no ve Reportes/Catálogos; inicio por rol; la guarda redirige conservando `?redirect=`).

**Archivos modificados:**

- `src/routes/_private.tsx`
- `src/components/layout/{AppShell,NavigationSidebar,SessionTopbar,StubPage,index}.tsx` · `src/components/layout/navigationConfig.ts` (nuevos)
- `src/lib/hooks/useInitialRoute.ts` (nuevo)
- `src/routes/_private/index.tsx`
- `src/routes/_private/{viajes,conversaciones,emergencias,catalogos,reportes,administracion,jefe-operativo,monitoreo}.tsx` (nuevos)
- `src/routes/_private/jefe-operativo/panel.tsx` · `src/routes/_private/monitoreo/dashboard.tsx` (nuevos)
- `tests/layout/{navigation-visibility,initial-route,private-guard}.test.ts` (nuevos)

**Señalado (no se tocó):** la tarea pide mostrar el **alcance efectivo** ("cuántos clientes") en la identidad de sesión; no se muestra porque ese dato NO viaja en el token (DEC-053: el alcance lo resuelve el servidor) y no hay superficie del `bff` que lo exponga hoy: queda como brecha, no se inventa. El estado "sesión hidratando" no se maneja de forma explícita porque la hidratación desde el TokenStore es síncrona. No se corrió `pnpm lint`, `pnpm format:check`, `pnpm test:e2e` ni la verificación manual en `dev:mock` en esta sesión.

## 2026:10:20 12:30

**Resumen:** Se implementó **E8-T3** (consumo del contrato generado) en el panel interno: la sesión y los roles pasan a los tipos generados de `@ai27-tech/contracts` (`v0.1.0-tracer.11`), retirando los tipos de wire escritos a mano. El login envía `{usuario, contrasena}` y la respuesta se tipa desde `Sesion` del contrato; `rol` y `audiencia` dejan de leerse del cuerpo (que ya no los trae) y se derivan de los claims del `access_token`; se conserva `sesion_id` para el corte de revocación (E0-T4/ADR 26). El enum de roles pasa a los 8 identificadores de DEC-053 (se retira `RolInterno` hardcodeado). Se retira el mecanismo de generación local (`gen:contracts`, `openapi-typescript`, `CONTRACTS_DIR`), porque el paquete ya publica los tipos (ADR 25). `typecheck`, `lint` y `test` (3 archivos, 13 pruebas) en verde; `test:e2e` (1 spec) y `build:mock` en verde.

**Cambios:**

- `package.json`: se agrega `@ai27-tech/contracts@0.1.0-tracer.11` (versión exacta, ADR 25); se retiran el script `gen:contracts` y la devDependency `openapi-typescript`.
- `.env.example`: se retira la variable `CONTRACTS_DIR` (generación local, ya sin uso).
- `src/lib/contracts/jwt.ts` (nuevo): decodificación de los claims del JWT (`ClaimsAi27`, `decodificarClaims`, `rolValido`, `audienciaDeRol`), validando el rol con `esRol` del contrato. Brecha marcada con `TODO(contracts)`: los nombres de claim son los documentados en prosa, por confirmar contra un token real del IdP (ADR 32 §4).
- `src/lib/contracts/sesion.ts`: tipa `SesionWire`/`CredencialesEntrada`/`RefrescoEntrada` desde el contrato; `parseSesion` deriva `usuario`/`rol`/`audiencia` de los claims y conserva `sesionId`; lanza `SesionInvalidaError` si el token no trae un rol válido.
- `src/lib/contracts/index.ts`: el barrel reexporta `Rol`/`esRol`/`esInterno` del contrato y lo nuevo de sesión/jwt; salen los tipos a mano (`RolInterno`, `CredentialsWire`, `UsuarioWire`).
- `src/lib/api/sesion.ts`, `src/features/sesion/{LoginForm,useLogin}.tsx`, `src/context/SessionContext.tsx`: login con `{usuario, contrasena}`; refresh tipado con `RefrescoEntrada`; manejo de `refresh_token` opcional.
- `src/routes/_private/index.tsx`: el placeholder muestra el `id` del sujeto (el contrato no trae `name`/`email`).
- `src/mocks/{data,handlers}.ts`: `createSessionWire` devuelve la forma de `Sesion` del contrato con un `access_token` cuyos claims son decodificables; el handler de login valida `{usuario, contrasena}`.
- `tests/contracts/sesion.test.ts` (nuevo): contract test que ata el mock de sesión al tipo del tracer (rompe el typecheck si el contrato cambia; rompe el test si el mock se desvía).

**Archivos modificados:**

- `package.json` · `.env.example` · `pnpm-workspace.yaml` · `pnpm-lock.yaml`
- `src/lib/contracts/{index,sesion}.ts` · `src/lib/contracts/jwt.ts` (nuevo) · `src/lib/api/sesion.ts`
- `src/features/sesion/{LoginForm,useLogin}.tsx` · `src/context/SessionContext.tsx` · `src/routes/_private/index.tsx`
- `src/mocks/{data,handlers}.ts` · `tests/contracts/sesion.test.ts` (nuevo)
- `.kiro/specs/e8-t3-contrato-generado/tasks.md`

**Señalado (no se tocó):** los nombres de los claims del JWT son una suposición documentada en prosa, no un esquema del contrato; queda `TODO(contracts)` aislado en `jwt.ts`. El contrato no devuelve `name`/`email` del operador en ningún lado; una pantalla futura que los necesite requerirá una superficie que hoy no existe. No se corrió `pnpm format:check` ni la verificación manual en `dev:mock` en esta sesión.

## 2026:10:19 17:10

**Resumen:** Se implementó **E8-T1** (CI y línea base de calidad) en el panel interno: workflow de CI que corre lint, typecheck, pruebas unitarias y e2e en cada PR y en cada push a las tres ramas del flujo (`pf-wfi-m/d/q`), más los dos workflows de promoción `d → q` y `q → m` del patrón de la plataforma (merge manual). Era el repo con más deuda de los tres: no tenía ninguna prueba real (solo `tests/setup.ts`), el `test:e2e` estaba declarado pero fallaba por falta de configuración, y el `.husky/pre-commit` no estaba versionado. Se cubrió todo eso. `lint`, `typecheck`, `test` (6 pruebas en 2 archivos) y `test:e2e` (1 spec) en verde.

**Cambios:**

- `.github/workflows/ci.yml` (nuevo): disparo en `push` a `pf-wfi-m/d/q` y en `pull_request`. Job `calidad` (install → generar rutas con `vite build --mode mock` → lint → typecheck → test) y job `e2e` (install → `playwright install --with-deps chromium` → `test:e2e`). Autenticación a GitHub Packages (scope privado `@ai27-tech`) vía `NODE_AUTH_TOKEN` con el secreto `GH_PAT`.
- `.github/workflows/promotion-pr-dq.yml` y `.github/workflows/promotion-pr-qm.yml` (nuevos): mantienen al día un PR `*-d → *-q` y otro `*-q → *-m`; derivan la rama destino del sufijo; no fusionan.
- `tests/utils.test.ts` (nuevo): pruebas de `cn()` (unir clases, descartar falsy, cadena vacía).
- `tests/Button.test.tsx` (nuevo): render del `Button` interno, `type="button"` por defecto y `onClick`.
- `playwright.config.ts` (nuevo): webServer con `vite build --mode mock` + `preview`, puerto 4174, retries en CI.
- `e2e/login.spec.ts` (nuevo): verifica que la pantalla de login renderiza contra el bundle mock.
- `.husky/pre-commit` (versionado): `lint-staged` + `tsc --build --force`, alineado con el portal cliente.
- `.kiro/specs/e8-t1-ci-calidad/*`: spec del repo con requisitos, diseño y tareas.

**Archivos modificados:**

- `.github/workflows/ci.yml` · `.github/workflows/promotion-pr-dq.yml` · `.github/workflows/promotion-pr-qm.yml`
- `tests/utils.test.ts` · `tests/Button.test.tsx`
- `playwright.config.ts` · `e2e/login.spec.ts`
- `.husky/pre-commit`
- `.kiro/specs/e8-t1-ci-calidad/requirements.md` · `design.md` · `tasks.md`

**Señalado (no se tocó):** la prueba e2e es mínima (solo login), porque el panel más allá del login es placeholder en V1 (AppShell y navegación llegan en E8-T4 y siguientes); no se prueban pantallas que aún no existen. El CI necesita el secreto de repo `GH_PAT` (PAT con `read:packages`) para instalar `@ai27-tech/ui`; sin él, el `install` falla con 403. La activación de branch protection queda pendiente.

## 2026:09:11 13:50

**Resumen:** Se eliminó un overlay de color redundante en el panel de marca del login. Con la paleta unificada de la librería, el overlay pintaba un azul casi idéntico al fondo y tapaba el `bg-primary` base sin aportar profundidad.

**Cambios:**

- `login` (panel de marca): el `div` overlay usaba `bg-primary-container`, que con la integración mapea a `primary-hover` (`#1a63d6`), casi indistinguible del `bg-primary` (`#0f52ba`) del `aside`. Al ser opaco y a pantalla completa, tapaba el fondo base sin efecto visual. Se le quitó el color; el fondo lo aporta ahora solo `bg-primary` del `aside`. El `div` se conserva como hueco para la futura imagen de fondo.
- Se revisó el resto del panel: fondos (`bg-primary`, `bg-surface`), la cápsula del logo (`bg-on-primary/10`) y los textos (`text-on-primary`) siguen la paleta de la librería correctamente y no se tocaron.
- Se verificó con `pnpm typecheck`, `pnpm lint` y `pnpm build` (los tres en verde, sin warnings).

**Archivos modificados:**

- `src/routes/(auth)/login.tsx`
- `CHANGELOG.md`

## 2026:09:11 13:35

**Resumen:** Se corrigió el color del título del header del formulario de login, que estaba en `primary` (azul) y competía con el enlace y el botón, saturando el bloque de azul. Ahora usa el color de texto normal según la paleta de la librería.

**Cambios:**

- `LoginForm` (header): el título "Iniciar sesión" pasó de `text-primary` a `text-on-surface`. En la paleta de `@ai27-tech/ui`, `primary` (`#0f52ba`) es un color de acento para elementos interactivos (enlaces, botones), mientras que los títulos usan el color de texto normal (`--ui-color-text`, casi negro). El título ahora destaca por tamaño y peso (`text-headline-lg`), no por color, y el azul queda reservado para el enlace y el botón de envío.
- Se verificó con `pnpm typecheck` y `pnpm lint` (ambos en verde).

**Archivos modificados:**

- `src/features/sesion/LoginForm.tsx`
- `CHANGELOG.md`

## 2026:09:11 13:20

**Resumen:** Se corrigió el color de los textos del panel de marca del login, que quedaban fuera de paleta (azul sobre azul) tras unificar la paleta con la librería. Ahora usan el token de contraste correcto sobre el fondo primary.

**Cambios:**

- `login` (panel de marca): el logo, el nombre "AI27", el titular y el párrafo usaban `text-primary-fixed`. Como la librería no tiene el concepto `fixed`, ese token se había colapsado a `primary` (azul), quedando texto azul sobre fondo azul (`bg-primary`). Se cambiaron a `text-on-primary` (el color de contraste de la librería sobre primary, blanco); el párrafo secundario usa `text-on-primary/80` para conservar jerarquía.
- Se revisó el resto del login: los textos del formulario (`text-primary` para título y enlace, `text-on-surface-variant` para textos auxiliares, `text-success` para el icono de seguridad) ya seguían la paleta correctamente y no se tocaron.
- Se verificó con `pnpm typecheck`, `pnpm lint` y `pnpm build` (los tres en verde, sin warnings).

**Archivos modificados:**

- `src/routes/(auth)/login.tsx`
- `CHANGELOG.md`

## 2026:09:11 13:00

**Resumen:** Se integró la paleta de color con la librería `@ai27-tech/ui` haciendo que sus tokens sean la fuente de verdad: los tokens propios `--ai27-` ahora referencian los de la librería, de modo que app y componentes comparten exactamente los mismos colores y siguen el tema de la librería.

**Cambios:**

- `globals.css` (sección 1): se reemplazaron los valores hex de todos los tokens `--ai27-` del tema claro por referencias a los tokens de color de la librería (superficies → `surface`/`surface-muted`/`surface-raised`; texto → `text`/`text-muted`; bordes → `border`/`border-strong`; `primary`/`on-primary`/`container` → `primary`/`primary-hover`; `error` → `danger`; `secondary` → `secondary`). Los conceptos sin equivalente directo (tertiary, variantes fixed) se colapsaron al token más cercano (`info`, `primary`, `secondary`).
- `globals.css` (sección 2): se eliminaron los valores hex fijos del bloque `.dark`, que ahora solo declara `color-scheme: dark`. El tema oscuro lo gobierna la librería vía `data-theme`; como los `--ai27-` referencian los tokens de la librería, siguen el cambio automáticamente.
- `globals.css` (sección 3): se registraron en `@theme inline` los estados propios de la librería (`--color-success`, `--color-warning`, `--color-info`) como utilidades Tailwind.
- `LoginForm`: se sustituyeron las utilidades de valor arbitrario que apuntaban a los tokens de la librería por utilidades Tailwind del proyecto (`text-primary`, `text-on-surface-variant`, `border-outline-variant`, `text-success`, `text-headline-lg`), que ahora resuelven a los mismos colores.
- Se añadió `@source not "../../**/*.md"` en `globals.css` para excluir Markdown del escaneo de clases de Tailwind, evitando que ejemplos de clases documentados en el CHANGELOG generen CSS inválido (warnings de build).
- Se verificó con `pnpm typecheck`, `pnpm lint` y `pnpm build` (los tres en verde, build sin warnings).

**Archivos modificados:**

- `src/styles/globals.css`
- `src/features/sesion/LoginForm.tsx`
- `CHANGELOG.md`

## 2026:09:11 12:30

**Resumen:** Se corrigió que los componentes de `@ai27-tech/ui` se mostraran en tema oscuro cuando el sistema operativo está en modo oscuro, forzando el tema claro para alinearlos con la decisión del proyecto (panel siempre en claro).

**Cambios:**

- Se añadió el atributo `data-theme="light"` al elemento `<html>` en `index.html`. El CSS de la librería activa el tema oscuro con `@media (prefers-color-scheme: dark)` sobre `:root:not([data-theme])`; al declarar `data-theme` explícito, la media query deja de aplicar y la librería usa la paleta clara (`[data-theme="light"]`), independientemente de la preferencia del sistema operativo.
- La clase `light`/`dark` existente sigue rigiendo los tokens propios `--ai27-*` (Tailwind); `data-theme` rige los tokens `--ui-*` de la librería. Ambos quedan en claro por defecto.

**Archivos modificados:**

- `index.html`
- `CHANGELOG.md`

## 2026:09:11 12:00

**Resumen:** Se arregló la estructura del `LoginForm` para usar correctamente los componentes de la librería compartida `@ai27-tech/ui`, y se recableó a la lógica de sesión (`useLogin` + `onSuccess`), que se había perdido.

**Cambios:**

- Se corrigió el formulario para consumir los componentes de `@ai27-tech/ui` (`Card`, `CardBody`, `Form`, `FormField`, `Input`, `Checkbox`, `Button`) con sus props reales: el `FormField` aporta la etiqueta y el estado de error, el `Input` usa `startAdornment`/`endAdornment`, y el `Button` usa `loading`/`fullWidth`/`endIcon`.
- Se recableó el componente a la lógica de dominio: ahora recibe `onSuccess` (interfaz `LoginFormProps` que estaba declarada pero sin usar), llama a `useLogin` para el comando de login y muestra su estado (`submitting`) y su mensaje de error, en lugar del estado ficticio anterior.
- Se migraron los estilos inline (`style={{ ... }}`) del encabezado, el enlace, el botón de mostrar/ocultar contraseña y la nota de seguridad a clases utilitarias, referenciando los tokens con prefijo `--ui-` de la propia librería mediante utilidades de valor arbitrario de Tailwind.
- Se pasó `onSuccess={handleSuccess}` desde la ruta de login a `LoginForm` (antes el handler existía pero no se pasaba).
- Se verificó con `pnpm typecheck` y `pnpm lint` (ambos en verde).

**Archivos modificados:**

- `src/features/sesion/LoginForm.tsx`
- `src/routes/(auth)/login.tsx`
- `CHANGELOG.md`

## 2026:09:11 00:00

**Resumen:** Se corrigió un error de importación en la ruta de login que impedía la compilación.

**Cambios:**

- Se cambió la importación de `LoginForm` de importación con nombre (`import { LoginForm }`) a importación por defecto (`import LoginForm`), ya que el componente se exporta como `export default`.

**Archivos modificados:**

- `src/routes/(auth)/login.tsx`

## 2026:09:09 12:34

**Resumen:** Se integró el sistema de tokens de diseño (light/dark) con la pantalla de login, reemplazando los colores fijos (`neutral-*`, `white`, `red-*`) y las variantes manuales `dark:` por tokens semánticos que responden automáticamente al tema.

**Cambios:**

- `Input`: etiqueta e input migrados a `text-on-surface`, fondo `bg-surface-container-lowest`, placeholder `text-on-surface-variant`, borde `border-outline-variant`, foco `outline-primary` y estado de error con `border-error`/`text-error`/`outline-error`.
- `Button`: variante `primary` a `bg-primary`/`text-on-primary` con hover `bg-primary-container`; variante `secondary` a `border-outline-variant`/`text-on-surface` con hover `bg-surface-container`; foco en `outline-primary`.
- `LoginForm`: títulos, textos auxiliares, checkbox (con `accent-primary`), botón mostrar/ocultar contraseña, mensaje de error y nota de seguridad migrados a tokens `on-surface`, `on-surface-variant`, `outline-variant` y `error`.
- `login` (ruta): panel de marca a `bg-primary`/`text-on-primary` con overlay `bg-primary-container`; tarjeta del formulario a `bg-surface-container-low`, borde `outline-variant` y fondo de sección `bg-surface`.
- Se verificó con `pnpm typecheck` y `pnpm build` (ambos exitosos).

**Archivos modificados:**

- `src/components/ui/Input.tsx`
- `src/components/ui/Button.tsx`
- `src/features/sesion/LoginForm.tsx`
- `src/routes/(auth)/login.tsx`

## 2026:09:09 12:18

**Resumen:** Se fijó el tema claro (light) como predeterminado, eliminando la activación automática del tema oscuro por preferencia del sistema. Ahora el modo oscuro solo se activa de forma explícita con la clase `.dark`.

**Cambios:**

- Se eliminó el bloque `@media (prefers-color-scheme: dark)` de `globals.css`, de modo que el tema base siempre es el claro definido en `:root`, sin importar la configuración del sistema operativo.
- Los tokens de tema oscuro permanecen únicamente bajo el selector `.dark` (activación explícita, preparada para un futuro toggle).
- Se actualizaron los comentarios de la hoja de estilos para reflejar que el default es siempre light.
- Se verificó con `vite build` que compila sin errores y que las variables de tema ya no dependen de `prefers-color-scheme`.

**Archivos modificados:**

- `src/styles/globals.css`
- `CHANGELOG.md`

## 2026:09:09 12:10

**Resumen:** Se reescribió la vista `index.tsx` como demostración de uso de los tokens del sistema de diseño (superficies, acentos, controles, badges de estado, tipografía, radios y spacing), que responden automáticamente al tema claro/oscuro.

**Cambios:**

- Se reemplazó el markup genérico (clases `text-neutral-*`, `bg-white`) por utilidades basadas en tokens: `bg-background`/`text-on-background` en el canvas, `bg-surface-container-*` en tarjetas, `text-on-surface`/`text-on-surface-variant` en textos.
- Se agregaron secciones de ejemplo: escala de superficies, acentos (`primary`/`secondary`/`tertiary`/`error` con su color `on-*`), controles (botón primario, secundario con borde y ghost) y badges de estado operativo con cápsulas `rounded-full` y contenedores `*-container`.
- Se usó la escala tipográfica por tokens (`text-display-lg`, `text-title-md`, `text-body-md`, `text-label-md/sm`) y el spacing semántico (`p-space-*`, `gap-space-*`, `px-space-*`), con comentarios que documentan las convenciones de uso.
- Se verificó con `vite build` que compila y que las utilidades de tokens se materializan en el bundle.

**Archivos modificados:**

- `src/routes/index.tsx`
- `CHANGELOG.md`

## 2026:09:09 11:58

**Resumen:** Se normalizó la configuración de Tailwind 4 en `globals.css` y se dejó preparada la infraestructura de light/dark mode (solo colores) del sistema de diseño AI27 Tactical Operations System, sin toggle de UI.

**Cambios:**

- Se definieron los tokens de color semánticos (superficies, primary/secondary/tertiary, error, variantes fixed, outline, etc.) como variables CSS `--ai27-*` con sus valores para tema claro en `:root`.
- Se agregaron los mismos tokens con sus valores de tema oscuro, activables de dos formas: automática vía `prefers-color-scheme: dark` y manual vía la clase `.dark` en `<html>` (preparado para un futuro toggle, aún sin control de UI).
- Se registraron todos los tokens en Tailwind mediante `@theme inline`, generando utilidades de color (`bg-surface`, `text-on-surface`, `bg-primary`, ...) que referencian las variables `--ai27-*` y responden al cambio de tema sin duplicar clases.
- Se definió una única escala tipográfica compartida (basada en el tema claro: `display-lg`, `headline-xl/lg`, `title-md`, `body-md/sm`, `label-md/sm`, `data-mono`) con tamaño, altura de línea, peso y tracking; el tema solo cambia colores, no tipografía.
- Se estableció Inter como única fuente (`--font-sans` y `--default-font-family`).
- Se agregaron tokens compartidos de radios (`rounded-sm/md/lg/xl/full`) y de spacing semántico (`space-*`, `gutter-*`, `sidebar-width`, `topbar-height`).
- Se cablearon `background` y `color` base del `body` a los tokens de tema.
- Se verificó que el bundle de Tailwind compila (`vite build`) y que las utilidades de tokens se generan al usarse (`bg-surface`, `text-on-surface`, `text-body-md`, `p-space-md`, `border-outline-variant`).

**Archivos modificados:**

- `src/styles/globals.css`
- `CHANGELOG.md`

## 2026:09:09 13:10

**Resumen:** Se tradujeron a inglés los identificadores del código del login que no son sustantivos de dominio, conservando los comentarios en español y el lenguaje ubicuo del dominio (`sesion`, `usuario`, `Audiencia`, `rol`, y los comandos `iniciarSesion`/`refrescarSesion`/`cerrarSesion`), según la convención del README.

**Cambios:**

- Contratos: `CredencialesWire` → `CredentialsWire`; el campo `nombre` de `UsuarioWire`/`Usuario` → `name`.
- Errores: la clase `credencialesInvalidas` → `invalidCredentials` (declaración y usos).
- API: parámetros `credenciales` → `credentials`; variable local `crudo` → `raw` en `tokenStore`.
- Contexto: `autenticando` → `authenticating`, `aplicarSesion` → `applySession`, `actual` → `current`, `espera` → `delay`, `credenciales` → `credentials`.
- Hook y formulario: `enviando` → `submitting`, `mensajeDeError` → `errorMessage`, `recordarme` → `rememberMe`, `verPassword` → `showPassword`.
- UI: `Variante`/`variante`/`variantes` → `Variant`/`variant`/`variants`; valores `primario`/`secundario` → `primary`/`secondary` (y el uso en el home).
- Mocks: `CREDENCIALES_DEMO` → `DEMO_CREDENTIALS`, `USUARIO_DEMO` → `DEMO_USER`, `crearSesionWire` → `createSessionWire`, `iniciarMocks` → `enableMocks`; helper `ruta` → `path`.
- Rutas: variable local `destino` → `target` en `login.tsx`; corregido el acceso `usuario.nombre` → `usuario.name` en el home.
- Se conservaron como texto/dato (no identificadores) los literales de UI en español y la clave `mensaje` del payload simulado. Verificación en verde: `typecheck` y `lint`.

**Archivos modificados:**

- `src/lib/contracts/sesion.ts`
- `src/lib/contracts/index.ts`
- `src/lib/api/errors.ts`
- `src/lib/api/sesion.ts`
- `src/lib/api/tokenStore.ts`
- `src/context/SessionContext.tsx`
- `src/features/sesion/useLogin.ts`
- `src/features/sesion/LoginForm.tsx`
- `src/components/ui/Button.tsx`
- `src/routes/_private/index.tsx`
- `src/routes/(auth)/login.tsx`
- `src/mocks/data.ts`
- `src/mocks/handlers.ts`
- `src/mocks/browser.ts`
- `src/main.tsx`
- `CHANGELOG.md`

## 2026:09:09 12:40

**Resumen:** Se reestructuró la pantalla de login a un layout de dos paneles (marca + formulario) y se enriqueció la estructura del formulario, sin fijar una paleta de colores (se dejaron neutros tematizables).

**Cambios:**

- Se rediseñó `routes/(auth)/login.tsx` como una cuadrícula de dos columnas: panel de marca a la izquierda (logo arriba, titular abajo, oculto en pantallas chicas) y el formulario centrado en una tarjeta a la derecha. El fondo del panel de marca queda como color plano, listo para sustituir por una imagen.
- Se amplió `components/ui/Input.tsx` con slots opcionales `leadingSlot` y `trailingSlot` (iconos o botones), reservando su espacio con padding, sin romper el uso previo.
- Se reestructuró `features/sesion/LoginForm.tsx`: encabezado, campos de correo y contraseña con iconos, botón de mostrar/ocultar contraseña, fila con "Recordarme" y enlace de contraseña olvidada, botón a ancho completo y nota de seguridad al pie. Se usaron iconos de `lucide-react`.
- Verificación en verde: `typecheck` y `lint`.

**Archivos modificados:**

- `src/routes/(auth)/login.tsx`
- `src/components/ui/Input.tsx`
- `src/features/sesion/LoginForm.tsx`
- `CHANGELOG.md`

## 2026:09:09 12:05

**Resumen:** Se construyó el inicio de sesión de `panel-admin` en modo mock (única vía posible hoy: aún no hay backend). Se partió del scaffold original limpio y se implementó una única versión coherente. Segundo factor como placeholder.

**Cambios:**

- Se restauró el scaffold original (`git checkout` de `src/main.tsx`, `src/routes/index.tsx` y `CHANGELOG.md`) y se eliminaron los archivos previos de login que habían quedado inconsistentes.
- Se crearon los contratos provisionales de sesión en `snake_case` (`CredencialesWire`, `SesionWire`, `UsuarioWire`, `Audiencia`, `RolInterno`), los modelos `Sesion`/`Usuario` y el parser `parseSesion`.
- Se añadió la capa API: cliente HTTP contra `bff`, taxonomía de errores (`ApiError`/`ApiErrorKind`), custodia de token tras interfaz (`TokenStore` sobre `localStorage`, provisional) y el wrapper de dominio `sesion` (`iniciarSesion`/`refrescarSesion`/`cerrarSesion`).
- Se creó `SessionContext` (Provider + `useSession`) con hidratación desde el store y refresco con margen antes de expirar, más `app/providers.tsx`.
- Se añadieron primitivas de UI propias (`Button`, `Input` accesible) y el helper `cn`, sin librerías de componentes.
- Se creó la feature de sesión: `useLogin` (estado y traducción de errores a español) y `LoginForm` (subcomponente hoja con su estado).
- Se reestructuraron las rutas: `(auth)/login`, `(auth)/two-factor` (placeholder, ADR 13), guarda `_private` y home privado `_private/index`. Se movió el home tras la guarda y se eliminó `routes/index.tsx`.
- Se implementó el backend simulado de sesión con MSW (`data`, `handlers`, `browser`) devolviendo forma de contrato, con arranque condicional por import dinámico en `main.tsx`. Usuario demo: `operador@demo.ai27` / `demo1234`.
- Se regeneró `routeTree.gen.ts`. Verificación en verde: `typecheck`, `lint` y `build`.

**Archivos modificados:**

- `src/lib/contracts/sesion.ts`
- `src/lib/contracts/index.ts`
- `src/lib/constants.ts`
- `src/lib/utils.ts`
- `src/lib/api/errors.ts`
- `src/lib/api/client.ts`
- `src/lib/api/tokenStore.ts`
- `src/lib/api/sesion.ts`
- `src/context/SessionContext.tsx`
- `src/app/providers.tsx`
- `src/components/ui/Button.tsx`
- `src/components/ui/Input.tsx`
- `src/features/sesion/useLogin.ts`
- `src/features/sesion/LoginForm.tsx`
- `src/routes/_private.tsx`
- `src/routes/_private/index.tsx`
- `src/routes/(auth)/login.tsx`
- `src/routes/(auth)/two-factor.tsx`
- `src/routes/index.tsx` (eliminado)
- `src/main.tsx`
- `src/mocks/data.ts`
- `src/mocks/handlers.ts`
- `src/mocks/browser.ts`
- `src/routeTree.gen.ts`
- `CHANGELOG.md`

## 2026:09:09 10:43

**Resumen:** Se inicializó el scaffold de `panel-admin` como app React + TypeScript sobre Vite, con el mismo stack que `pf-web-frontend-client`, y se copiaron las skills y el steering necesarios.

**Cambios:**

- Se copió la skill `grill-me` (`.kiro/skills/grill-me/`) y la regla de steering `changelog.md` (`.kiro/steering/`) desde `pf-web-frontend-client`.
- Se crearon los archivos de configuración con paridad de versiones exacta respecto del portal de cliente: `package.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `.gitignore`, `pnpm-workspace.yaml`, `index.html`, `.env.example` y `.env.mock`. Se adaptaron nombre, descripción, título y usuario demo (`operador@demo.ai27`) a la audiencia interna.
- Se creó la entrada mínima de la app (`src/main.tsx`, `src/styles/globals.css`, rutas `__root.tsx` e `index.tsx` de TanStack Router) y el setup de pruebas (`tests/setup.ts`).
- Se instalaron las dependencias con `pnpm@12.3.4`. Se verificó que `pnpm build` (typecheck estricto + bundle) pasa en verde y que el dev server de Vite arranca y responde en `http://localhost:5173/`.

**Archivos modificados:**

- `.kiro/skills/grill-me/SKILL.md`
- `.kiro/skills/grill-me/agents/openai.yaml`
- `.kiro/steering/changelog.md`
- `package.json`
- `pnpm-workspace.yaml`
- `tsconfig.json`
- `tsconfig.app.json`
- `tsconfig.node.json`
- `vite.config.ts`
- `eslint.config.js`
- `.prettierrc`
- `.prettierignore`
- `.gitignore`
- `index.html`
- `.env.example`
- `.env.mock`
- `src/main.tsx`
- `src/styles/globals.css`
- `src/routes/__root.tsx`
- `src/routes/index.tsx`
- `tests/setup.ts`
- `CHANGELOG.md`
