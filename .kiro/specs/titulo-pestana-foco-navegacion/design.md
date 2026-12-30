# Documento de diseño

## Panorama general

Se agrega una pieza transversal, sin cambios de contrato ni de UI visual: un resolvedor puro de metadatos de pantalla y un componente `ScreenAccessibility` montado en la ruta raíz. El primero decide **qué título corresponde** y **si cambió la pantalla**; el segundo aplica `document.title` y mueve el foco cuando esa identidad cambia.

La solución no modifica `PageHeader`. La versión instalada de `@ai27-tech/ui` permite pasar props al `<header>`, pero su `h1` interno no expone `id`, `tabIndex` ni ref. Como el foco después de navegar es responsabilidad del portal, se localiza el `h1` ya renderizado dentro de `main`, se le asigna `tabIndex = -1` y se enfoca. No se copia el componente ni se agrega CSS para simularlo; por eso no se declara una brecha visual de librería.

### Fuentes y versiones verificadas

- **Contexto:** `ai27-platform-context` en `caf550d`, sincronizado con `origin/main`. No se encontró una DEC específica para títulos o foco de navegación.
- **Tarea:** `.scratch/sprint-7-plan-angel.md` y entrada del `CHANGELOG.md` del shell del 2026-12-08.
- **Router:** `@tanstack/react-router@1.170.33`; se usa `useRouterState` para observar ubicación y `useRouter().subscribe('onRendered')` para mover el foco cuando la ruta diferida ya está pintada, sin depender de APIs de SSR.
- **UI:** `@ai27-tech/ui@0.3.0-beta.3`; implementación de `PageHeader` verificada en `node_modules`.
- **Contrato:** no aplica; no hay lectura ni escritura HTTP nueva.
- **Base:** rama `feat/titulo-pestana-foco-navegacion` desde `pf-wfi-d` en `8448682` (PR #54 integrado). Independiente del PR #42 del mapa.

## Arquitectura

### Archivos

```
src/app/shell/ScreenAccessibility.tsx       Componente sin salida visual; título + foco
src/lib/navigation/screenMetadata.ts        Funciones puras: título, título completo e identidad
src/routes/__root.tsx                       Monta ScreenAccessibility antes de Outlet
src/features/emergencias/BandejaEmergencias.tsx
                                           Compone el contador con el título; retira restauración previa
tests/layout/screen-metadata.test.ts        Matriz de títulos e identidades
tests/layout/screen-accessibility.test.tsx  Integración de document.title y activeElement
e2e/screen-navigation.spec.ts               Navegación privada con teclado
```

`ScreenAccessibility` devuelve `null`; no agrega regiones vivas, banners ni elementos visuales. Se monta **antes** de `Outlet` para que, en una entrada a emergencias, el título base se establezca antes de que el efecto de la bandeja agregue su contador.

### Flujo

1. `useRouterState` entrega `pathname` y `search`.
2. `resolveScreenTitle(pathname, search)` devuelve el título propio; `buildScreenTitle(title)` agrega el sufijo.
3. Un efecto con dependencia del título completo actualiza `document.title`.
4. `resolveScreenIdentity(pathname, search)` produce una clave estable. Una suscripción a `onRendered` del router avisa cuándo la nueva ruta ya quedó renderizada, incluidas las rutas con carga diferida.
5. Si la clave actual difiere de la última enfocada, se agenda un `requestAnimationFrame`. En ese cuadro se busca `main`, luego su primer `h1`; se enfoca el `h1` o, si no existe, el `main`.
6. Si llega otra navegación antes del cuadro, se cancela el trabajo pendiente. Así una cadena de redirecciones no enfoca pantallas intermedias.

La separación de efectos es intencional: un cambio de query params puede actualizar el título sin ejecutar el efecto de foco.

## Decisiones de diseño

**D-1. Resolvedor central en lugar de tocar todas las rutas.** Se usa una tabla de rutas en `screenMetadata.ts`, no `staticData` en cada archivo. La tarea incluye pantallas que viven en query params (`/solicitudes?id=`) y necesita distinguir cambios de pantalla de filtros; un resolvedor puro cubre ambos casos en un solo lugar y permite probar toda la matriz sin montar el router. La tabla queda como punto único de actualización cuando se agregue una ruta.

**D-2. [PROPUESTA] Formato del título.** `buildScreenTitle(title)` produce:

```ts
const TITLE_SUFFIX = 'AI27 · Panel interno';
const fullTitle = title ? `${title} · ${TITLE_SUFFIX}` : TITLE_SUFFIX;
```

El título propio va primero para que la parte útil no se trunce al inicio. El `index.html` conserva `AI27 · Panel interno` como título previo a JavaScript. Los textos se toman de los `h1` vigentes; si la tarjeta de Trello trae otra redacción, solo cambia esta tabla.

**D-3. Foco después del render confirmado y solo tras navegación de la persona.** El componente se suscribe a `onRendered` del router en lugar de reaccionar solo a `pathname`: con rutas de carga diferida, el `h1` nuevo puede no existir todavía cuando cambia la URL. Una referencia guarda la última identidad enfocada y otra marca si hubo interacción (`pointerdown`, `keydown`, `click` o `popstate`). Así, una redirección automática de la carga inicial (`/` hacia la ruta del rol) o un corte de sesión no roban foco. El `requestAnimationFrame` posterior al evento espera al pintado. No se usa `preventScroll`: enfocar el encabezado también lo acerca cuando el `main` conservaba desplazamiento. No se agrega restauración de scroll propia.

**D-4. Identidad de pantalla.** `resolveScreenIdentity` normaliza la diagonal final y devuelve el `pathname`. La única excepción actual es `/solicitudes`: con `id` no vacío devuelve `/solicitudes?id=<id>`; sin `id`, devuelve `/solicitudes`. Los cambios de `vista`, `conversacion`, `seccion`, filtros o paginación no cambian la identidad. Abrir una conversación dentro de `/conversaciones` es una selección local, no un cambio de pantalla; abrir una solicitud sí reemplaza la bandeja por su detalle.

**D-5. Destino del foco.** Se prefiere `#contenido-principal` y se usa `document.querySelector('main')` como respaldo para autenticación. Dentro se busca `main.querySelector('h1')`. El destino recibe `tabIndex = -1` mediante la propiedad del elemento y luego `.focus()`. No se agregan IDs, `aria-label` ni regiones vivas, y no se altera el enlace de salto.

**D-6. Contador de emergencias.** `BandejaEmergencias` deja de capturar y restaurar `document.title`. En su efecto compone `buildScreenTitle('Emergencias')` y antepone `(n) ` o `(n+) ` cuando corresponde. Si no hay casos abiertos, escribe el título base. Al desmontarse no hace nada: la nueva pantalla ya es dueña del título y una limpieza restaurando el valor anterior podría pisarlo.

**D-7. Sin foco ni reescritura de título en controles locales.** El foco depende únicamente de la identidad, no del objeto `search` completo: cambiar una pestaña, un filtro o una conversación no lo mueve. El efecto del título depende del título ya resuelto, no de `search`, así un query param que no cambia el título tampoco borra el contador de emergencias. El manejo de foco de `Modal`, formularios y menús sigue siendo de esos componentes.

**D-8. Accesibilidad verificable, sin declarar conformidad.** Las pruebas unitarias y de integración comprueban título y `activeElement`; el e2e recorre el router real con teclado. La revisión manual cubre lector de pantalla y comportamiento visual. Las pruebas automatizadas no sustituyen esa revisión ni certifican WCAG.

## Matriz de títulos

Los identificadores se obtienen del segmento de ruta y se decodifican de forma segura; si el valor no es válido, se usa el segmento original. La tabla se evalúa en este orden para que las rutas hijas ganen a sus prefijos.

| Ruta o condición             | Título propio                                  |
| ---------------------------- | ---------------------------------------------- |
| `/login`                     | Iniciar sesión                                 |
| `/two-factor`                | Verificación en dos pasos                      |
| `/monitoreo/dashboard`       | Dashboard de Monitoreo                         |
| `/jefe-operativo/panel`      | Pendientes                                     |
| `/solicitudes` sin `id`      | Solicitudes                                    |
| `/solicitudes?id=<id>`       | Solicitud `<id>`                               |
| `/viajes`                    | Viajes                                         |
| `/viajes/crear`              | Crear viaje por Operación                      |
| `/viajes/<id>`               | Detalle del viaje: `<id>`                      |
| `/viajes/<id>/ficha`         | Ficha técnica del viaje: `<id>`                |
| `/viajes/<id>/historico`     | Histórico del viaje: `<id>`                    |
| `/viajes/<id>/expediente`    | Expediente del viaje: `<id>`                   |
| `/roster`                    | Roster de unidades                             |
| `/conversaciones`            | Conversaciones                                 |
| `/emergencias`               | Emergencias                                    |
| `/emergencias/<id>`          | Detalle de la emergencia: `<id>`               |
| `/emergencias/<id>/bitacora` | Bitácora de la emergencia: `<id>`              |
| `/catalogos`                 | Catálogos                                      |
| `/reportes`                  | Reportes                                       |
| `/administracion`            | Administración                                 |
| Cualquier otra               | Sin título propio; solo `AI27 · Panel interno` |

Las diagonales finales se normalizan: `/viajes` y `/viajes/` producen el mismo resultado. Un `id` vacío en `/solicitudes` se trata como bandeja.

## Estrategia de pruebas

### Unitarias

- Cada fila de la matriz, rutas con y sin diagonal final e identificadores dinámicos.
- `buildScreenTitle` con título y sin título.
- Identidad: dos rutas distintas cambian; filtros y `vista` no; `id` de solicitud sí.
- Segmento codificado y codificación inválida.

### Integración

`screen-accessibility.test.tsx` monta un arnés con un `main` y un `h1` cambiantes. Se controla `useRouterState` para cambiar ubicación y se usa `requestAnimationFrame` determinista:

- carga inicial: título correcto y foco intacto;
- redirección automática de `/`: título final correcto y foco intacto; la siguiente navegación de la persona sí enfoca;
- navegación: `document.activeElement` es el nuevo `h1`, con `tabIndex = -1`;
- navegación consecutiva: solo se enfoca el destino final;
- regreso del navegador: mismo comportamiento;
- query params de filtros o conversación: título base y foco intactos;
- `/solicitudes?id=A`: título y foco de detalle;
- ruta desconocida: título institucional, sin conservar el anterior;
- pantalla sin `h1`: foco en `main`;
- emergencia: el contador antepone `(n) ` o `(n+) ` sin perder el sufijo, se actualiza sin mover el foco y sobrevive a cambios de query param que no cambian el título.

### E2E y manual

`e2e/screen-navigation.spec.ts` inicia sesión con una cuenta de prueba, navega con Tab y Enter desde una pantalla privada a otra, verifica `document.title` y comprueba que el foco está en el `h1`. Después usa atrás del navegador y repite la comprobación.

La revisión manual cubre Tab/Shift+Tab, enlace de salto, diálogos después de navegar, rutas de viaje y emergencia, carga directa, atrás/adelante y lector de pantalla. No se declara conformidad WCAG solo con las pruebas.

## Riesgos y mitigaciones

| Riesgo                                                               | Mitigación                                                                                                                    |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| La tabla de títulos queda desactualizada al agregar rutas            | Prueba de matriz y revisión de rutas en el PR; una ruta desconocida usa el título institucional y nunca conserva el anterior. |
| El foco salta al escribir filtros o cambiar de pestaña               | La identidad excluye query params salvo `id` de solicitud; hay prueba explícita de no robo de foco.                           |
| `PageHeader` cambia su estructura interna                            | La búsqueda se limita a `main h1`, sin clases ni selectores internos de la librería.                                          |
| El contador de emergencias pisa o queda pisado por el título central | Efecto sin limpieza y orden de montaje antes de `Outlet`; prueba de composición y salida de la bandeja.                       |
| Una pantalla no tiene `h1`                                           | Respaldo a `main`; la revisión manual identifica si además debe corregirse su jerarquía en otra tarjeta.                      |
