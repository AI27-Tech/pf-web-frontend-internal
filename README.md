# pf-web-frontend-internal

`panel-admin` — la consola **interna** de la plataforma Argos. SPA en React + TypeScript.

Es la superficie que usa la _operación de AI27_ para gobernar el servicio de escolta: crear y seguir `viajes`, asignar escolta, llevar la ficha técnica, la `bitacora`, las estadías y las incidencias, atender emergencias, atender la conversación de negocio desde una bandeja compartida, aprobar `solicitudes`, mantener el roster y los catálogos, y administrar usuarios. Corre enteramente bajo `Audiencia: Interno`.

> La autoridad arquitectónica vive en [`docs/arquitectura/`](../../docs/arquitectura/_index.md) del workspace padre. Este README no la reexplica y no reabre las decisiones cerradas. Empieza por [`services/bff.md`](../../docs/arquitectura/services/bff.md), [`services/operacion.md`](../../docs/arquitectura/services/operacion.md) y [`services/mensajeria.md`](../../docs/arquitectura/services/mensajeria.md).

**Estado.** La V1 del panel está construida contra el contrato publicado en `@ai27-tech/contracts` (hoy `0.1.0-tracer.56`). Las pantallas llaman a `bff` por HTTP; también corren completas contra un `bff` simulado (modo mock). **Reportes** sigue en construcción: la entrada del menú aparece deshabilitada con el texto «Reportes en proceso de construcción». El canal push (SSE a `realtime`) no está implementado: todo se actualiza por consulta y por polling.

---

## Relación con `pf-web-frontend-client`

Los dos portales comparten stack y disciplina, y se separan en la **audiencia**. La frontera de audiencia es del servidor, no del navegador: `bff` deriva la `Audiencia` del claim de rol del token, nunca de un parámetro de la petición.

|                  | `portal-cliente` (client)     | `panel-admin` (internal, este repo)                                                        |
| ---------------- | ----------------------------- | ------------------------------------------------------------------------------------------ |
| Audiencia        | `Cliente`                     | `Interno`                                                                                  |
| Alcance de datos | Los viajes de su organización | Por rol: todos los clientes, o solo los de «mis clientes» del monitorista y su jerarquía   |
| Sobre el viaje   | Solicita, sigue, conversa     | Crea, asigna escolta, transiciona con causa, lleva ficha, bitácora, estadías e incidencias |
| Conversación     | Una por viaje con AI27        | **Bandeja compartida**: cola, reclamo, transferencia, marca de atendida                    |
| Administración   | No                            | Usuarios, roles, alcance y organizaciones                                                  |

---

## Cómo empezar

Requiere Node >= 22 y pnpm (`packageManager: pnpm@12.3.4`; si no lo tienes: `corepack enable pnpm`). `@ai27-tech/ui` y `@ai27-tech/contracts` son paquetes privados de GitHub Packages: `pnpm install` necesita autenticarse contra el registry del scope `@ai27-tech` (token con `read:packages` en tu `~/.npmrc`; ver `.npmrc`).

```bash
pnpm install

# a) contra un bff real
cp .env.example .env.local   # ajusta VITE_API_BASE_URL
pnpm dev                     # http://localhost:5173

# b) contra el bff simulado (sin backend)
pnpm dev:mock                # http://localhost:5173
```

En modo mock, la contraseña es **`demo1234`** y el código de segundo factor es **`123456`** en las ocho cuentas. Cada rol entra con su propio usuario:

| Rol              | Usuario                   |
| ---------------- | ------------------------- |
| `jefe_operativo` | `operador@demo.ai27`      |
| `monitorista`    | `monitorista@demo.ai27`   |
| `supervisor`     | `supervisor@demo.ai27`    |
| `coordinador`    | `coordinador@demo.ai27`   |
| `ejecutivo`      | `ejecutivo@demo.ai27`     |
| `reaccion`       | `reaccion@demo.ai27`      |
| `administrador`  | `administrador@demo.ai27` |
| `cotizacion`     | `cotizacion@demo.ai27`    |

| Script                    | Qué hace                                                           |
| ------------------------- | ------------------------------------------------------------------ |
| `dev`                     | Dev server de Vite, sin mocks                                      |
| `dev:mock`                | Dev server con el `bff` simulado                                   |
| `build`                   | `tsc --build --force` y luego el bundle de producción              |
| `build:mock`              | Igual, pero con los mocks embarcados. Solo para pruebas            |
| `preview`                 | Sirve el bundle ya construido                                      |
| `typecheck`               | `tsc --build --force` (app, node y e2e), modo estricto, sin emitir |
| `lint` · `lint:fix`       | ESLint                                                             |
| `format` · `format:check` | Prettier                                                           |
| `test` · `test:watch`     | Vitest + Testing Library (jsdom, zona horaria fija `Asia/Tokyo`)   |
| `test:e2e`                | Playwright. Construye en modo mock y corre contra el bundle        |

`test:e2e` necesita el navegador una primera vez: `pnpm exec playwright install chromium`. El servidor de e2e usa el puerto 4174.

`src/routeTree.gen.ts` lo genera el plugin de TanStack Router dentro de `vite` (dev o build). En un checkout limpio, corre `pnpm exec vite build --mode mock` antes de `typecheck` o `test`, como hace el CI.

### Variables de entorno

Todo lo que lleva prefijo `VITE_` acaba en el bundle: no pongas secretos. El detalle y los valores por defecto están en `.env.example`.

| Variable                         | Para qué sirve                                                                                      |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`              | Origen de `bff`. Vacío = mismo origen (así corre el modo mock). Las rutas cuelgan de `/api/v1`      |
| `VITE_CONVERSACIONES_POLLING_MS` | Cadencia del polling de la bandeja y de la conversación abierta. Entero positivo; defecto 15000     |
| `VITE_EMERGENCIAS_POLLING_MS`    | Cadencia del polling de emergencias. Entero positivo; si falta o no es válido se usa el defecto     |
| `VITE_POSICIONES_POLLING_MS`     | Cadencia del polling de posiciones de la escolta en el detalle del viaje. Defecto 30000             |
| `VITE_MAPA_BASE_*`               | Mapa base: `TIPO` (`wms` o `xyz`), `URL`, `CAPA` y `ATRIBUCION`. Sin ellas se usa INEGI (DEC-174)   |
| `VITE_ENABLE_MOCKS`              | Activa el `bff` simulado. Vive en `.env.mock`; se usa con `--mode mock`, no se pone en `.env.local` |

`.env.example` todavía lista `VITE_STREAM_BASE_URL`, `VITE_COGNITO_USER_POOL_ID` y `VITE_COGNITO_CLIENT_ID`; el código no las lee.

### Pre-commit

Husky + lint-staged: ESLint (`--max-warnings=0`) y Prettier sobre lo _staged_, más `tsc --build --force` del proyecto completo. El typecheck va completo a propósito: un cambio de tipo en `lib/` rompe consumidores que no están en el commit, y lint-staged no los vería.

### CI

`.github/workflows/ci.yml` corre en cada PR y en cada push a `pf-wfi-m`, `pf-wfi-d` y `pf-wfi-q`: el job `calidad` (build mock para generar rutas, lint, typecheck y pruebas unitarias) y el job `e2e` (Playwright). Los workflows `promotion-pr-dq.yml` y `promotion-pr-qm.yml` abren los PR de promoción `-d → -q → -m`.

---

## Lo que no es

| No es esto                                    | Dónde vive                                                                              |
| --------------------------------------------- | --------------------------------------------------------------------------------------- |
| `portal-cliente` — la app de cara al cliente  | repo aparte, `Audiencia: Cliente`                                                       |
| Nada que hable con muchos servicios           | es exactamente lo que `bff` existe para evitar                                          |
| Un lugar donde se decida el ejecutivo de chat | el pool y el reclamo son estado de `mensajeria`; `operacion` **no** asigna al ejecutivo |
| Un punto de decisión de autorización          | los claims del token son toda la historia; el navegador nunca amplía alcance            |
| Un motor que calcule ETA o geometría          | eso es de `procesamiento`; el panel compone y presenta, no calcula                      |

---

## Stack

Las versiones están fijadas exactas en `package.json` (salvo `@fontsource-variable/inter` y `fast-check`, con rango `^`).

| Preocupación       | Elección                                                          | Nota                                                                                                                             |
| ------------------ | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Framework          | **React 19.2**                                                    | —                                                                                                                                |
| Lenguaje           | **TypeScript 6.0**, `strict`                                      | Más `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `erasableSyntaxOnly`                                               |
| Build / dev server | **Vite 8.2**                                                      | —                                                                                                                                |
| Router             | **TanStack Router 1.170**                                         | File-based; `src/routeTree.gen.ts` es generado y está en `.gitignore`                                                            |
| Estado de servidor | **TanStack Query 5.102**                                          | Sin reintentos (`retry: false`) y sin refetch al enfocar la ventana                                                              |
| Estado de cliente  | **React Context**                                                 | `SessionContext` y `AdministracionContext`. Sin Zustand/Redux/Jotai                                                              |
| Estilos            | **Tailwind 4.3**                                                  | Config en CSS (`@theme` en `src/styles/globals.css`). **Por eso no hay `tailwind.config.ts`**                                    |
| Componentes UI     | **`@ai27-tech/ui` 0.3.0-beta.3**                                  | Librería propia del equipo (`pf-library-frontend-components`). Los componentes propios del panel viven en `src/components/`      |
| Contratos          | **`@ai27-tech/contracts` 0.1.0-tracer.56**                        | Tipos del wire generados desde `pf-pkg-contracts`; `src/lib/contracts/` los adapta a tipos de dominio del panel                  |
| Mapa               | **Leaflet 1.9**                                                   | `MapaPosiciones.tsx`. Mapa base de INEGI por WMS (DEC-174). `maplibre-gl` sigue en `package.json` pero ningún archivo lo importa |
| Mocks              | **MSW 2.15**                                                      | Solo en modo mock                                                                                                                |
| Pruebas            | **Vitest 5** + Testing Library + fast-check + **Playwright 1.63** | —                                                                                                                                |
| Lint / formato     | **ESLint 10** + typescript-eslint 8.70 + jsx-a11y + Prettier 3.9  | `eslint-plugin-jsx-a11y` declara peer `eslint` hasta 9: ver `docs/DEUDA-TECNICA.md`                                              |

`typescript-eslint@8.70` declara `typescript >=4.8.4 <6.1.0`, por eso el repo usa TypeScript 6 y no 7.

`no-restricted-imports` en `eslint.config.js` bloquea librerías fuera de la disciplina del repo (zustand, jotai, redux, `@reduxjs/toolkit`, swr, framer-motion, next-auth, aws-amplify, entre otras).

---

## Datos: una sola ruta, pull

El panel pide todo a `bff` por HTTP con TanStack Query y, donde hace falta frescura, con polling:

- Bandeja de conversaciones y conversación abierta: `VITE_CONVERSACIONES_POLLING_MS`.
- Emergencias: `VITE_EMERGENCIAS_POLLING_MS`.
- Posiciones de la escolta en el detalle del viaje y en el dashboard: `VITE_POSICIONES_POLLING_MS`.

No hay cliente SSE ni conexión a `realtime`. Si se agrega, será una decisión nueva; este repo no lo da por hecho.

## El backend simulado

`src/mocks/` contiene un `bff` de mentira sobre MSW. Se activa solo con `VITE_ENABLE_MOCKS=true`, que vive en `.env.mock` y se carga con `--mode mock`; el import es dinámico, así que con la bandera apagada ni MSW ni los handlers entran en el bundle. El worker de MSW (`mockServiceWorker.js`) vive en `public-mock/`, no en `public/`: `vite.config.ts` usa esa carpeta como `publicDir` solo con `--mode mock`, y el build de producción no la copia. Si se sube la versión de `msw`, su `postinstall` (permitido en `pnpm-workspace.yaml`) actualiza el archivo.

**Los mocks devuelven la forma de contrato (`snake_case`), no modelos de la app.** Así la app corre sus adaptadores de verdad. Cada respuesta tarda 2.5 s (`LATENCY_MS` en `src/mocks/browser.ts`); por eso `playwright.config.ts` sube los tiempos de espera.

Los datos sintéticos (clientes, unidades, viajes, posiciones, emergencias, direcciones) son ficticios. El mismo viaje se ve igual en todas las pantallas porque todas leen de las mismas fuentes.

### Coherencia entre pantallas y alcance por rol

Todas las pantallas leen de las mismas fuentes, y cada rol ve solo lo que le corresponde.
Las fuentes son tres, y ningún handler guarda una copia propia:

| Fuente                                  | Qué guarda                                                                                                                                                     |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mocks/directorio.ts`                   | Personas, jerarquía y "mis clientes". Incluye las ocho cuentas demo (`<cuenta>@demo.ai27`), con el `sub` de su token. Lo usan Administración, Roster y filtros |
| `mocks/almacen-viajes.ts`               | Cada viaje con su cliente, ficha, bitácora, estadías, incidencias, adjuntos, escolta y emergencias. Persiste en `localStorage` (versionado)                    |
| `mocks/solicitudes.ts` y conversaciones | Solicitudes y chat, ligados a los mismos clientes y viajes                                                                                                     |

`mocks/alcance.ts` aplica la frontera del `bff`: sin la capacidad del rol, `403`; viaje o
conversación de un cliente fuera del alcance, `404`. El alcance sale del directorio, así que
si el Jefe Operativo reasigna un cliente a un Monitorista en el Roster, ese Monitorista lo
ve (o deja de verlo) en Viajes, Dashboard y Reportes.

| Rol                      | Ve                                                                                                                                      |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Jefe Operativo, Admin.   | Todos los viajes, de cualquier cliente. El Jefe Operativo no ve expediente, adjuntos ni reportes                                        |
| Monitorista              | Viajes, reportes y emergencias del viaje solo de **sus** clientes                                                                       |
| Supervisor y Coordinador | Lo mismo, con la unión de los clientes de sus subordinados; leen la bandeja de chat (única, sin acotar por cliente)                     |
| Ejecutivo                | La bandeja de conversaciones completa; ningún viaje. El Administrador la ve y atiende igual, pero no marca atendida ni registra recibos |
| Reacción                 | La bandeja de emergencias y el detalle de cada caso; ningún viaje                                                                       |
| Cotización               | Solicitudes con datos comerciales; ningún viaje                                                                                         |

Contrato: los mocks siguen `@ai27-tech/contracts@0.1.0-tracer.48 (alineación documentada en `docs/auditoria/2026-11-30-alineacion-contrato-tracer48.md`; el paquete instalado es tracer.56)` (roles por operación, DEC-152).
Cualquier rol interno lista los clientes activos; vehículos y custodios los leen Jefe Operativo,
Coordinador y Administrador y los escriben Coordinador y Administrador; una fecha y hora del
servicio pasada responde `400`.

Cuentas demo y clientes: el Monitorista demo tiene `CLI-1001` y `CLI-1002`; Sergio
Monitorista, `CLI-1003`; el Supervisor y el Coordinador demo los tres. `VJ-1009` es de
`CLI-9999` (sin catálogo) y solo lo abren Jefe Operativo y Administrador. Aprobar una
solicitud crea el viaje con el mismo id y el mismo cliente.

Lo que los mocks **no** hacen: máquina de estados de viaje real, autorización real,
multi-tenancy real, ni la lógica de reclamo/transferencia de `mensajeria`. Sirven para
trabajar en la UI y para que los e2e cubran el recorrido autenticado; no para validar
reglas de negocio.

---

## Dónde vive el fetch

No hay Server Components: es una SPA. Los datos se piden desde hooks de dominio en `src/features/`.

- La mayoría de los hooks usan `useQuery` de TanStack Query, por ejemplo `useBandejaViajes`, `useDetalleViaje`, `useSolicitudes`, `useRoster` y `useCatalogos`.
- Las rutas no declaran `loader` ni `pendingComponent`.
- El polling es `refetchInterval` de `useQuery` (conversaciones, emergencias y posiciones); `crearPolling` ya no existe.
- El `QueryClient` está en `src/app/providers.tsx`; `SessionProvider` va dentro de él y vacía la caché al cambiar de sesión.
- Todo el HTTP sale por `request` de `src/lib/api/client.ts`, que antepone `VITE_API_BASE_URL` y `/api/v1`.

---

## Estructura

```
src/
├── main.tsx
├── app/
│   ├── router.tsx              # instancia del router, tipos registrados
│   ├── providers.tsx           # QueryClient y SessionProvider
│   └── shell/                  # PageProgress
├── routes/                     # TanStack Router, file-based
│   ├── __root.tsx
│   ├── (auth)/                 # públicas: login, two-factor (placeholder)
│   ├── _private.tsx            # guarda: exige sesión interna
│   └── _private/               # viajes (lista, crear, detalle, ficha, histórico, expediente), solicitudes,
│                               # roster, conversaciones, emergencias, catalogos, administracion,
│                               # jefe-operativo (panel de pendientes), monitoreo (dashboard), reportes
├── features/                   # pantallas y hooks por dominio
│   └── administracion/ catalogos/ conversaciones/ emergencias/ monitoreo/ roster/ sesion/ solicitudes/ viajes/
├── components/                 # acciones/ feedback/ formularios/ layout/ permisos/
├── context/                    # SessionContext, AdministracionContext
├── lib/
│   ├── api/                    # client + wrappers por dominio + tokenStore, refreshCoordinator, sessionCut, errors
│   ├── contracts/              # tipos de dominio del panel sobre @ai27-tech/contracts — barrel en index.ts
│   ├── permisos/               # roles, capacidades por rol, transiciones; `puede()`
│   ├── avisos/                 # useAvisos y ContenedorAvisos (toasts)
│   ├── hooks/ navigation/
│   └── backoff.ts  constants.ts  fechas.ts  redireccion.ts  tema.ts  utils.ts
├── mocks/                      # bff simulado (MSW), solo en modo mock
└── styles/globals.css          # Tailwind + @theme
public-mock/                    # worker de MSW, solo con --mode mock
tests/  e2e/  docs/             # Vitest, Playwright y documentos del repo
```

### Convención de nombres

Identificadores en inglés, **salvo los sustantivos de dominio**, que conservan su forma canónica en español: `viaje`, `bitacora`, `asignacion`, `bandeja`, `conversacion`, `catalogos`, `reportes`, `Audiencia`, `Fresco`, `Sobre`. Son el lenguaje ubicuo de `docs/arquitectura/` y de `contracts/`. Comentarios, docstrings y prosa en español (México).

---

## Superficie que consume

Todo el HTTP va a `bff` (`/api/v1/...`). Es la superficie de **audiencia interna**: la solicitud de servicio del cliente no vive aquí. Los métodos y los cuerpos exactos están en los wrappers de `src/lib/api/` y en el contrato.

| Área                             | Rutas                                                                                                                                                 | Wrapper                                                            |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Sesión                           | `/sesion` (alta y baja) · `/sesion/refresh` · `/sesion/alcance`                                                                                       | `sesion.ts`, `alcance.ts`                                          |
| Viajes                           | `/viajes` · `/viajes/{id}/detalle` · `/transiciones` · `/asignacion` · `/eta` · `/fecha-hora` · `/ficha` · `/posiciones`                              | `viajes.ts`, `viajeDetalle.ts`, `fichaTecnica.ts`, `posiciones.ts` |
| Bitácora, estadías e incidencias | `/viajes/{id}/bitacora` · `/estadias` · `/incidencias` (y `/{id}` de cada una) · histórico                                                            | `historicoViaje.ts`, `viajes.ts`                                   |
| Evidencia                        | `/viajes/{id}/adjuntos` · `/adjuntos/intenciones-subida` · `/adjuntos/{id}/descarga`                                                                  | `adjuntos.ts`                                                      |
| Expediente                       | `/viajes/{id}/descarga`                                                                                                                               | `expediente.ts`                                                    |
| Solicitudes                      | `/solicitudes` · `/solicitudes/{id}` con `/aprobacion`, `/rechazo`, `/cotizacion`, `/pago`, `/reversa-pago`, `/reactivacion` · `/bandeja/solicitudes` | `solicitudes.ts`                                                   |
| Clientes y alcance               | `/clientes` · `/sujetos/{id}/alcance` · `/sujetos/{id}/alcance/clientes`                                                                              | `clientes.ts`, `alcance.ts`                                        |
| Roster y catálogos               | `/unidades` · `/vehiculos` · `/custodios` · `/gps`                                                                                                    | `unidades.ts`, `catalogos.ts`                                      |
| Enlace con Motive                | `/vehiculos/{id}/enlace-motive` · `/enlaces-motive` · `/vehiculos-motive/sin-enlazar`                                                                 | `enlacesMotive.ts`                                                 |
| Conversaciones                   | `/bandeja/trabajo` · `/conversaciones/{id}` y `/mensajes`, `/reclamos`, `/transferencias`, `/recibos/leido`, `/atendida`                              | `conversaciones.ts`                                                |
| Emergencias                      | `/panel/emergencias` y `/{id}` con `/reclamos`, `/notas`, `/resolucion`, `/cierre` · `/panel/viajes/{id}/emergencias`                                 | `emergencias.ts`                                                   |
| Administración                   | `/sujetos` · `/organizaciones` · `/revocaciones` · rol y reactivación de usuarios                                                                     | `administracion.ts`, `usuarios.ts`                                 |
| Reportes                         | `/reportes/viajes` · `/reportes/estados` (los consume el dashboard; la pantalla de Reportes está en construcción)                                     | `reportes.ts`                                                      |

Sobre la sesión: el login va contra **`bff`** (`POST /sesion`), no contra Cognito, y exige código de segundo factor en el mismo request (DEC-094). La sesión completa (access token, refresh token y usuario) vive **solo en memoria**: recargar la página pide iniciar sesión de nuevo (DEC-102, DEC-162). `SessionContext` refresca con margen de 60 s antes de expirar, con reintentos acotados; un `401` que no se recupera corta la sesión (`sessionCut.ts`) y lleva al login con mensaje. La ruta `two-factor` es un placeholder sin lógica.

Sobre permisos: `src/lib/permisos/capacidades.ts` es una lista blanca de capacidades por rol (`puede(rol, capacidad)`), usada para ocultar o mostrar. Es afordancia de interfaz: la autoridad es el `403` o el `404` de `bff`, y el navegador nunca calcula alcance.

Sobre la bandeja: `mensajeria` es dueño del pool, del reclamo y del orden. El panel **muestra** la cola y **emite comandos** de reclamo y transferencia con versión esperada. Un conflicto vuelve como `409` y se resuelve recargando, no reintentando a ciegas.

---

## Pruebas

Vitest y Testing Library en `tests/` (`pnpm test`), agrupadas por dominio igual que `src/features/`. Playwright en `e2e/` (`pnpm test:e2e`). Algunas pruebas viven junto al código en `src/lib/api/` (`refreshCoordinator`, `sessionCut`, `tokenStore`).

| Ubicación                                                               | Qué cubre                                                                                                |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `tests/viajes/`                                                         | Bandeja, detalle, creación, cierre, expediente, evidencia y ficha técnica, con acceso por rol            |
| `tests/conversaciones/`                                                 | Bandeja de conversaciones, polling, afordancias y aplicación de cambios                                  |
| `tests/emergencias/`                                                    | Bandeja de emergencias, activación, polling, sesión y roles                                              |
| `tests/solicitudes/`                                                    | Solicitudes y transferencia                                                                              |
| `tests/sesion/`                                                         | Login, contexto de sesión, cuentas demo y audiencia de cliente                                           |
| `tests/layout/`                                                         | Navegación por rol, inicio por rol, guarda de rutas privadas, Reportes y tema                            |
| `tests/administracion/`                                                 | Administración de usuarios, roles y organizaciones                                                       |
| `tests/catalogos/`                                                      | Catálogos                                                                                                |
| `tests/roster/`                                                         | Roster                                                                                                   |
| `tests/contracts/`                                                      | Contrato de sesión (`sesion.test.ts`)                                                                    |
| `tests/mocks/`                                                          | Alcance por rol y forma de error del `bff` simulado                                                      |
| `tests/accesibilidad/` y `tests/feedback/`                              | Teclado en diálogos críticos y bloque de error                                                           |
| `tests/lib/`                                                            | `backoff`, `fechas` y `redireccion`                                                                      |
| `e2e/login.spec.ts`                                                     | Que la pantalla de login renderiza y que el segundo factor viaja en el mismo request                     |
| `e2e/roster.spec.ts`                                                    | Que el Jefe Operativo entra a Roster y da de alta una unidad                                             |
| `e2e/session-cut.spec.ts`                                               | Que un `401` no recuperable corta la sesión y lleva al login con mensaje                                 |
| `e2e/inicio-y-menu-por-rol.spec.ts`                                     | Pantalla de inicio y menú lateral de cada una de las ocho cuentas demo                                   |
| `e2e/acciones-por-rol.spec.ts`                                          | Matriz rol por acción en detalle, ficha, histórico y expediente del viaje                                |
| `e2e/viajes-jefe-operativo.spec.ts`, `viajes-monitorista.spec.ts`       | Crear, asignar escolta, marcar apto y cerrar; avance, ETA, ficha, nota e incidencia                      |
| `e2e/emergencias.spec.ts`, `conversaciones.spec.ts`                     | Activar, reclamar, resolver y cerrar una emergencia; conversación del Ejecutivo y lectura del Supervisor |
| `e2e/enlace-motive.spec.ts`                                             | Enlace de vehículos de Motive en Catálogos (jefe operativo, coordinador y administrador)                 |
| `e2e/solicitudes-y-catalogos.spec.ts`, `dashboard-y-expediente.spec.ts` | Aprobar una solicitud, catálogos, dashboard, evidencia y descarga del expediente                         |

Los e2e corren contra el bundle de producción construido en modo mock. La matriz de lo que cubren, por rol y por acción, está en `docs/pruebas/matriz-flujos-por-rol.md`.

---
