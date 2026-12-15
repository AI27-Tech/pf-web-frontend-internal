# Documento de requisitos

## Introducción

La tarjeta **«[Interno] Título de la pestaña y foco al cambiar de pantalla»** resuelve dos comportamientos transversales del panel interno:

1. la pestaña del navegador identifica la pantalla actual con un título útil, también en rutas con identificador;
2. al cambiar de pantalla, el foco se mueve al encabezado principal (`h1`) para que una persona que navega con teclado o lector de pantalla no quede en un elemento desmontado ni tenga que recorrer otra vez toda la navegación.

La tarjeta forma parte del orden de trabajo del Sprint 7, después de «Mapa de posiciones de la escolta». **No tiene una dependencia técnica con ese mapa**: este spec parte de `pf-wfi-d` y no incorpora su rama ni sus archivos. El mapa agrega una sección dentro del detalle del viaje; esta tarea trabaja sobre el cascarón y las rutas.

**Fuentes.** El plan `.scratch/sprint-7-plan-angel.md` aporta el título y la estimación. El `CHANGELOG.md` del portal precisa que la tarjeta cubre el «foco al `h1` al cambiar de ruta», pendiente de la tarjeta de estructura del shell. No se encontró en el workspace el cuerpo completo de la tarjeta de Trello: los textos concretos de la matriz del diseño son una **[PROPUESTA]** derivada de los `h1` vigentes y del título institucional actual, no reglas de negocio nuevas.

**Marca de origen.** Lo marcado como **[PROPUESTA]** es una decisión técnica o de texto que puede ajustarse sin cambiar la arquitectura. No se consultó ni se modifica el contrato: esta tarea no consume operaciones, eventos ni enums.

## Glosario

- **ScreenAccessibility_UI**: componente transversal que actualiza el título del documento y administra el foco después de un cambio de pantalla.
- **Título de pantalla**: texto propio de la ruta que antecede al sufijo institucional `AI27 · Panel interno`.
- **Identidad de pantalla**: valor que determina si hubo un cambio de pantalla. Normalmente es el `pathname` normalizado; en `/solicitudes`, incluye el parámetro `id` porque la bandeja y el detalle son pantallas distintas aunque compartan ruta.
- **Cambio de pantalla**: cambio de identidad de pantalla. No incluye cambios de filtros, paginación, pestañas internas ni selección de conversación.
- **Encabezado principal**: primer `h1` dentro del `main` visible. Si una pantalla no tiene `h1`, el foco de respaldo es el propio `main`.

## Requisitos

### Requisito 1: Título de la pestaña por pantalla

**Historia de usuario:** Como persona usuaria del panel, quiero que la pestaña del navegador indique en qué pantalla estoy, para distinguirla entre varias pestañas y recuperarla desde el historial.

#### Criterios de aceptación

1. WHEN se carga o resuelve una ruta conocida, THE ScreenAccessibility_UI SHALL asignar `document.title` con el formato `<título de pantalla> · AI27 · Panel interno`, usando la matriz del diseño.
2. WHEN la ruta contiene un identificador de viaje o emergencia, THE ScreenAccessibility_UI SHALL incluir ese identificador en el título de pantalla.
3. WHEN `/solicitudes` tiene un parámetro `id` válido, THE ScreenAccessibility_UI SHALL usar el título de detalle de solicitud; WHEN no lo tiene, SHALL usar el título de la bandeja.
4. THE ScreenAccessibility_UI SHALL establecer el título sin esperar a que terminen las consultas de datos de la pantalla.
5. IF la ruta no tiene un título registrado, THEN THE ScreenAccessibility_UI SHALL conservar el título institucional `AI27 · Panel interno` y SHALL NOT dejar el título de la pantalla anterior.
6. THE ScreenAccessibility_UI SHALL usar los títulos de la matriz como texto plano al asignarlos a `document.title`, sin interpretar HTML.

### Requisito 2: Foco al cambiar de pantalla

**Historia de usuario:** Como persona que navega con teclado o lector de pantalla, quiero que el foco llegue al encabezado de la nueva pantalla, para saber dónde estoy y continuar desde ahí.

#### Criterios de aceptación

1. WHEN cambia la identidad de pantalla, THE ScreenAccessibility_UI SHALL mover el foco al encabezado principal después de que la nueva ruta haya quedado renderizada.
2. THE ScreenAccessibility_UI SHALL dejar el encabezado principal con `tabIndex = -1` antes de enfocarlo y SHALL NOT agregarlo al orden natural de tabulación.
3. WHEN la aplicación se carga por primera vez o se abre una liga directa, THE ScreenAccessibility_UI SHALL establecer el título pero SHALL NOT mover el foco automáticamente.
4. WHEN la persona navega con los controles atrás o adelante del navegador, THE ScreenAccessibility_UI SHALL aplicar el mismo comportamiento de foco que en una navegación por enlace.
5. IF una navegación pasa por redirecciones, THEN THE ScreenAccessibility_UI SHALL mover el foco como máximo una vez, hacia la pantalla final.
6. IF la pantalla final no tiene `h1`, THEN THE ScreenAccessibility_UI SHALL enfocar el `main` como respaldo y SHALL NOT dejar el foco en el `body` ni en un elemento desmontado.
7. THE ScreenAccessibility_UI SHALL permitir que el navegador acerque al encabezado enfocado cuando el contenedor tenga desplazamiento, sin agregar una estrategia propia de restauración de scroll.

### Requisito 3: Los cambios locales no roban el foco

**Historia de usuario:** Como persona usuaria, quiero cambiar filtros, pestañas o conversaciones sin que el foco salte inesperadamente al encabezado.

#### Criterios de aceptación

1. WHEN cambia únicamente un parámetro de búsqueda que no forma parte de la identidad de pantalla, THE ScreenAccessibility_UI SHALL NOT mover el foco.
2. WHEN cambia la conversación seleccionada en `/conversaciones`, THE ScreenAccessibility_UI SHALL conservar el foco donde lo dejó la interacción.
3. WHEN cambia la sección o el usuario seleccionado en `/administracion`, THE ScreenAccessibility_UI SHALL conservar el foco donde lo dejó la interacción.
4. WHEN cambia el parámetro `id` de `/solicitudes`, THE ScreenAccessibility_UI SHALL tratarlo como cambio entre bandeja y detalle, o entre dos detalles, y SHALL actualizar título y foco.
5. WHEN cambia el parámetro `vista` de `/solicitudes` sin cambiar `id`, THE ScreenAccessibility_UI SHALL NOT mover el foco.

### Requisito 4: Contador de emergencias en la pestaña

**Historia de usuario:** Como integrante de Reacción, quiero conservar en la pestaña el aviso de emergencias abiertas aunque esté en otra pantalla del navegador.

#### Criterios de aceptación

1. WHILE la bandeja de emergencias tiene casos abiertos, THE ScreenAccessibility_UI SHALL conservar el prefijo `(<n>) ` en el título; si hay más páginas, SHALL usar `(<n>+) `.
2. THE ScreenAccessibility_UI SHALL componer ese prefijo con el título completo de emergencias, incluido el sufijo institucional.
3. WHEN cambia el número de casos abiertos, THE ScreenAccessibility_UI SHALL actualizar el título sin mover el foco.
4. WHEN la persona sale de la bandeja, THE ScreenAccessibility_UI SHALL dejar que la pantalla destino establezca su propio título y SHALL NOT restaurar un título capturado antes de entrar a emergencias.

### Requisito 5: Convivencia con el shell y la librería

**Historia de usuario:** Como persona que navega con teclado, quiero que el nuevo manejo de foco no rompa el enlace para saltar la navegación ni los componentes existentes.

#### Criterios de aceptación

1. THE ScreenAccessibility_UI SHALL conservar el enlace «Saltar al contenido» y su destino `#contenido-principal`.
2. THE ScreenAccessibility_UI SHALL NOT duplicar `h1`, cambiar niveles de encabezado ni quitar atributos `aria-*`, roles o foco visible de `@ai27-tech/ui`.
3. THE ScreenAccessibility_UI SHALL implementar el foco mediante comportamiento del portal, sin copiar ni modificar `PageHeader` ni agregar una librería de UI.
4. THE ScreenAccessibility_UI SHALL NOT interferir con el foco de diálogos, formularios o menús cuando no hubo cambio de pantalla.

### Requisito 6: Verificación

**Historia de usuario:** Como equipo del panel, queremos pruebas que detecten regresiones de título y foco al agregar o cambiar rutas.

#### Criterios de aceptación

1. THE ScreenAccessibility_UI SHALL tener pruebas puras de la resolución de títulos y de la identidad de pantalla para rutas estáticas, dinámicas, desconocidas y con query params.
2. THE ScreenAccessibility_UI SHALL tener pruebas de integración del título y de `document.activeElement` en carga inicial, navegación, regreso, cambio de query params y pantallas sin `h1`.
3. THE ScreenAccessibility_UI SHALL tener una prueba e2e de navegación por teclado entre al menos dos pantallas privadas.
4. THE ScreenAccessibility_UI SHALL pasar `typecheck`, `lint`, la suite de `vitest` y `build:mock` antes de abrir el PR.
5. La verificación manual SHALL incluir teclado, atrás/adelante y liga directa; las pruebas automatizadas SHALL NOT presentarse como certificación de conformidad WCAG.
