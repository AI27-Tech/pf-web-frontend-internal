# Brechas de UI: estilos y componentes propios en Conversaciones y Catálogos

Versiones verificadas: `@ai27-tech/ui@0.3.0-beta.2`, `@ai27-tech/contracts@0.1.0-tracer.47`.

Este documento lista **todo el CSS propio y los componentes locales** que se crearon en `pf-web-frontend-internal` al rediseñar `/conversaciones` y `/catalogos`, y que **deberían migrar a la librería**. Cada archivo con una brecha lleva en su primera línea `BRECHA-UI: ... (BRECHAS-UI #n)` con el número de este documento. Cuando la librería publique el equivalente, se sustituye y se borra el código local.

Reglas que se cumplieron en todo lo propio:

- Solo tokens `--ui-*` (sin hexadecimales, `rgb()` ni tamaños sueltos que ya sean token).
- Sin `<svg>`: los iconos son de `lucide-react`.
- Sin librería externa de UI.
- Sin CSS propio en `/catalogos`: se quitó lo que se había creado y se resolvió con componentes de la librería (ver "Catálogos" más abajo).

## Decisión de partida: Conversaciones sin la mensajería de la librería

La pantalla de conversaciones es una página dedicada y el equipo indicó **no usar la librería** para su chat y su diseño de dos paneles. Esto es una excepción a `ai27-tech-library-first` y está pendiente de registrarse como DEC.

**Importante:** la librería **sí** trae `MessagePanel`, `MessageList`, `MessageBubble`, `MessageComposer`, `MessageThread`, `ConversationStatus` y `groupMessages`. No se evaluó, componente por componente, qué les falta para esta pantalla. Los puntos 3 a 5 son, por tanto, **candidatos a volver a esos componentes** si cubren lo descrito en cada uno; si no lo cubren, esa es la brecha a pedir.

## 1. Layout maestro-detalle a pantalla completa (UI)

- **Dónde:** `conversaciones.module.css` (`.paneles`, `.sangrado`, `.bajoEncabezado`, `.lista`, `.detalle`, `.volverBarra` y la consulta `@media`), `ConversacionesLayout.tsx`.
- **Qué hace:** dos paneles a la altura de la ventana, lista en la parte media y detalle en una columna fija de 20 a 26rem, cada uno con su scroll. En pantallas angostas muestra un panel a la vez, con barra "Volver a la lista".
- **Qué falta en la librería:** un layout maestro-detalle. `Grid` reparte columnas de igual ancho (ver brecha 9 de `dashboard-monitoreo-ui`) y no hay panel con scroll propio ni modo "una columna a la vez" en móvil.
- **Parche asociado:** para llegar a los bordes se cancela con margen negativo el `padding` del área de contenido de `AppShell` (`--ui-space-6`). La altura se calcula con `100dvh` menos el topbar (`--spacing-topbar-height`); en `/solicitudes` se resta una estimación fija de 8rem por el encabezado y las pestañas.
- **Propuesta:** `MasterDetail` (o `SplitPane`) con `detailWidth`, `collapseBelow` y `backLabel`, y una opción `fullBleed` en la estructura de página para no depender del margen negativo ni de alturas estimadas.
- **Al migrar:** se borra `ConversacionesLayout.tsx` y las reglas `.paneles`, `.sangrado`, `.bajoEncabezado`, `.lista`, `.detalle`, `.volverBarra`.

## 2. Lista seleccionable con filas y cabecera (UI)

- **Dónde:** `conversaciones.module.css` (`.listaCabecera`, `.listaTitulo`, `.listaScroll`, `.listaAviso`, `.listaPie`, `.filas`, `.fila`, `.filaNombre`, `.filaFecha`, `.etiquetas`), `ListaTrabajo.tsx`, `EtiquetasConversacion.tsx`.
- **Qué hace:** filas de botón con una sola línea (nombre, etiquetas, hora), barra lateral de color para la fila elegida (`aria-current`) y para la que está "sin respuesta", cabecera con título y contador.
- **Qué falta en la librería:** una lista de elementos seleccionables con estado "elegido" y marca de atención. `Table` con `onRowClick` es de datos tabulares y no trae selección con `aria-current` ni la marca lateral.
- **Propuesta:** `ListItem` / `SelectableList` con `selected`, `tone` (marca lateral) y `meta` (parte derecha de la fila).
- **Al migrar:** se borran las reglas citadas y se reduce `ListaTrabajo.tsx` a la composición de la librería.

## 3. Cabecera de panel con indicador de estado (UI)

- **Dónde:** `conversaciones.module.css` (`.panel`, `.cabecera`, `.cabeceraFila`, `.cabeceraInfo`, `.cabeceraNombre`, `.cabeceraSubtitulo`, `.cabeceraEstado`, `.estadoPunto`, `.cabeceraAcciones`, `.avisos`, `.notaSoloLectura`, `.detalleVacio`), `CabeceraConversacion.tsx`, `PanelConversacion.tsx`.
- **Qué hace:** nombre grande, subtítulo en gris, punto de color con texto de estado ("Abierta" en verde), badges y acciones. Una franja delgada para avisos.
- **Qué falta en la librería:** `PageHeader` y `Section` sirven a páginas, no a la cabecera de un panel lateral. No hay indicador de estado con punto (`Badge` es una píldora).
- **Propuesta:** `PanelHeader` (título, subtítulo, estado, acciones) y `StatusDot` (o `Badge` con `dot`).
- **Al migrar:** se borran las reglas citadas.

## 4. Mensajes de chat: burbujas, separador de día y lectura (UI)

- **Dónde:** `conversaciones.module.css` (`.mensajes`, `.anteriores`, `.dia`, `.mensaje`, `.mensajeEquipo`, `.mensajeCliente`, `.mensajeMeta`, `.burbuja`, `.burbujaEquipo`, `.burbujaCliente`, `.burbujaTexto`), `ListaMensajes.tsx`.
- **Qué hace:** burbujas por lado (equipo AI27 a la derecha en `--ui-color-primary`, cliente a la izquierda en `--ui-color-surface-raised`), hora arriba de cada burbuja, alias del autor cuando es otra persona del equipo, separador de día ("Lunes, 9 de noviembre"), scroll al último mensaje sin mover la lectura al cargar anteriores.
- **Relación con la librería:** existen `MessageBubble`, `MessageList` y `MessageThread` (este último ordena por `secuencia`). **Candidato a volver a ellos.** Hay que verificar que admitan: dos lados por audiencia (no solo "propio/ajeno"), alias, separador de día y orden por `secuencia`.
- **Al migrar:** se borra `ListaMensajes.tsx` y las reglas citadas.

## 5. Compositor (UI)

- **Dónde:** `conversaciones.module.css` (`.compositor`, `.compositorTexto`, `.compositorEnviar`), `Compositor.tsx`.
- **Qué hace:** caja redondeada con el texto y el icono de enviar abajo a la derecha. Enter envía; Shift+Enter hace salto de línea; no interpreta Enter mientras se compone con IME.
- **Relación con la librería:** existe `MessageComposer`. **Candidato a volver a él** si admite deshabilitarse con motivo (reclamo, solo lectura) y el placeholder dinámico.
- **Al migrar:** se borra `Compositor.tsx` y las reglas citadas.

## 6. Skeletons con la forma de la pantalla (UI)

- **Dónde:** `conversaciones.module.css` (`.skeletonFila`, `.skeletonMensaje`, `.skeletonBurbuja`, `.skeletonCompositor`), `SkeletonsConversaciones.tsx`.
- **Qué hace:** usa `Skeleton` de la librería, pero la composición (filas de lista y burbujas alternadas) es local para que la pantalla no salte al cargar.
- **Qué falta en la librería:** nada propio de `Skeleton`; la brecha es que no hay skeletons de lista seleccionable ni de chat. Si 2 y 4 migran, esto debe migrar con ellos.
- **Propuesta:** `SkeletonList` con `rows`, y que los componentes de las brechas 2 y 4 traigan su propio estado `loading`.

## 7. Acción con aspecto de hipervínculo (UI)

- **Dónde:** `src/components/acciones/EnlaceAccion.tsx` y `EnlaceAccion.module.css`. Se usa en "Cargar más" y "Cargar mensajes anteriores" (conversaciones) y en "Editar" (catálogos).
- **Qué hace:** un `<button>` con aspecto de enlace (color primario, subrayado, foco visible, estado deshabilitado). Es un botón porque ejecuta una acción en la página y no navega.
- **Qué falta en la librería:** `Button` no tiene variante `link`. Las variantes son `primary`, `secondary`, `outline`, `ghost`, `danger`, `success` e `info`; `ghost` no subraya.
- **Propuesta:** `Button variant="link"`.
- **Al migrar:** se borra `src/components/acciones/` y los usos pasan a `Button variant="link"`.

## 8. Grupo de radios con ayuda y error (UI)

- **Dónde:** `GrupoRadios` dentro de `VehiculoForm.tsx` (sin CSS propio) y `src/components/formularios/GrupoRadios.tsx` (en rejilla, para el rol en el alta de usuario de Administración).
- **Qué hace:** un `Inline` con `role="radiogroup"` que se mete en `FormField` y recibe lo que el campo inyecta: `id` y `aria-describedby` se usan, `invalid` se descarta porque un `div` no lo admite. Sin este componente, `FormField` pasa `invalid` al `Inline` y React avisa de un atributo no booleano.
- **Qué falta en la librería:** no hay `RadioGroup`. `FormField` solo está pensado para un control de entrada.
- **Propuesta:** `RadioGroup` que se integre con `FormField` (etiqueta, ayuda, error, `aria-describedby`).
- **Al migrar:** se borra `GrupoRadios` y los radios van dentro de `RadioGroup`.

## Defectos de la librería observados (no son estilos propios)

Se reportan porque obligaron a rodeos en el portal.

- **A. `FilterTable.toolbarActions` no se muestra.** Se probó con `filterLayout="toolbar"` y con el diseño `panel`: el nodo recibido no aparece en ninguno. Por eso el botón de alta de Catálogos va en el encabezado de la página (`PageHeader actions`), no en la barra de la tabla.
- **B. `Pagination` rotula en inglés.** El texto de información ("1–10 of 12") y el nombre accesible del botón siguiente ("Next page") salen en inglés, contra la regla de textos en español. `Pagination` no tiene prop `labels`. Se oculta la información (`showInfo={false}`) y la prueba acepta ambos idiomas.
- **C. `Button` con icono como hijo.** El icono y el texto se apilan en vertical. Se resolvió con `startIcon`; solo se anota por si otros portales lo hacen igual.

- **D. `Select` dentro de `Modal` se corta.** La lista de opciones se pinta dentro del cuerpo del modal (sin portal) y el cuerpo tiene `overflow-y: auto`: con una lista larga hay que desplazarse para ver todas las opciones. Se vio en el alta de usuario de Administración (9 roles). Por eso el rol va en `GrupoRadios`. La organización sigue en `Select variant="searchable"`: al escribir la lista se acorta, pero puede mostrar el mismo desplazamiento. Propuesta: que la lista de `Select` use portal o se reubique según el espacio disponible, como `Popover`.

## Catálogos: qué se resolvió sin CSS propio

Para dejar constancia de lo que **no** es brecha:

- Pestañas con contador: `Tabs`, `Tab badge`.
- Tabla con búsqueda y filtros: `FilterTable` con `Pagination`, `EmptyState` y `loading` de `Table`.
- Avisos de éxito: `Toast`. Nota de catálogos pendientes: `Alert`.
- Formularios: `Form`, `FormRow`, `FormField` (`required`, `showOptional`, `error`, `helpText`), `FormActions`.
- Se eliminaron las tarjetas de indicadores (`Stat`) por decisión de producto y el CSS que se había creado para la nota, los indicadores y el grupo de radios.
