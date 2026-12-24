# Design Document

## Overview

Refactor sin cambio de comportamiento del módulo de viajes. Tres piezas:

1. **Mecanismo de avisos** (`useAvisos` + `ContenedorAvisos`), que reemplaza dos copias idénticas del manejo de toasts.
2. **División de `HistoricoViaje.tsx`** (767 líneas) en componentes y hooks por sección. Fase 1.
3. **División de `DetalleViaje.tsx`** (958 líneas con el PR #56) en secciones con un hook cada una. Fase 2.

El punto de partida es `pf-wfi-d` en `1da9a3b` (incluye el PR #56, mergeado el 2026-12-14). Rama: `chore/viajes-secciones-y-avisos` (`git-workflow.md` asigna los refactores a `chore/`).

## Estado actual verificado

Los dos archivos copian el mismo patrón de avisos:

- `DetalleViaje.tsx`: `ToastItem`, `useState<ToastItem[]>`, `toastIdRef`, `addToast` con `setTimeout(..., 4000)` y `removeToast`.
- `HistoricoViaje.tsx` (líneas 71, 155, 161-169, 439-448): el mismo patrón.
- El `setTimeout` no se cancela. Si el componente se desmonta antes de los 4 s, el callback llama a `setToasts` sobre un componente desmontado.
- `@ai27-tech/ui` exporta `Toast` y `ToastContainer` y un `duration` en `Toast` para auto-cierre. **No** exporta un hook ni un proveedor de avisos (`BRECHAS.md`, B-1). `ToastContainer` pide que la lista viva en el estado del consumidor.

## Decisiones de diseño

### D-1. Hook local `useAvisos`, sin proveedor global

El mecanismo vive en `src/lib/avisos/` como hook más un componente de presentación. Cada pantalla lo usa con su propio estado.

- **Por qué no un proveedor global:** los avisos de hoy pertenecen a una pantalla y desaparecen con ella. Un proveedor cambiaría comportamiento (avisos que sobreviven a la navegación) y rompe R6.
- **Por qué no es una BRECHA-UI:** es un hook de estado, no un componente visual. La parte visual sigue siendo `Toast` y `ToastContainer` de la librería.
- La tarjeta «Formularios y avisos de los modales de viajes» dice «un solo mecanismo de avisos que limpia sus temporizadores (coordinar con la tarjeta de separar secciones y avisos)». Este es ese mecanismo. Ahí se decidirá duración de errores y textos.

### D-2. API

```ts
type VarianteAviso = 'success' | 'error';

interface Aviso {
  readonly id: string;
  readonly mensaje: string;
  readonly variante: VarianteAviso;
  readonly duracionMs: number;
}

interface OpcionesAviso {
  /** Milisegundos hasta el cierre automático. Por defecto, 4000. */
  readonly duracionMs?: number;
}

function useAvisos(): {
  readonly avisos: readonly Aviso[];
  readonly avisar: (mensaje: string, variante?: VarianteAviso, opciones?: OpcionesAviso) => void;
  readonly cerrar: (id: string) => void;
};
```

- `avisar` conserva la firma actual de `addToast(message, type = 'error')`, así que el reemplazo en los llamadores es de nombre.
- **El hook no maneja temporizadores.** Cada `Toast` recibe `duration={duracionMs ?? 4000}` y la librería cancela su `setTimeout` al desmontarse (verificado en la tarea 1.2). Al desmontar la pantalla se desmontan sus `Toast` y se limpian solos.
- Los identificadores salen de un contador en `useRef`, igual que hoy. `Aviso` incluye `duracionMs`.
- `avisar` y `cerrar` son estables (`useCallback`), para poder usarlos en dependencias de efectos.

`ContenedorAvisos` recibe `{ avisos, onCerrar }` y pinta `<ToastContainer position="top-right">` con un `<Toast variant title onClose>` por aviso. Es el mismo marcado de hoy.

**Verificado (tarea 1.2, `@ai27-tech/ui@0.3.0-beta.3`):** `Toast` programa `window.setTimeout` en un efecto que depende de `duration`, lo cancela al desmontarse y llama al `onClose` más reciente por referencia. Por eso se delega el temporizador a `Toast` y el hook solo guarda la lista. Se descartó el `Map` de temporizadores propio: duplicaría lo que la librería ya hace bien.

### D-3. Estructura de archivos del histórico (Fase 1)

```
src/lib/avisos/
  useAvisos.ts
  ContenedorAvisos.tsx
  index.ts
src/features/viajes/historico/
  HistoricoViaje.tsx            # composición de pantalla (objetivo: < 200 líneas)
  estadosPantalla.tsx           # DelegacionSesion, SinPermiso, ViajeNoEncontrado
  presentacion.ts               # formatearDuracion, sufijoCantidad, VARIANTE_EJE
  useAhora.ts
  bitacora/BitacoraLista.tsx    # + useNotaBitacora.ts (modal y envío de nota)
  estadias/EstadiasTabla.tsx    # + useEstadias.ts (abrir y cerrar estadía)
  incidencias/IncidenciasLista.tsx
  incidencias/ResolucionForm.tsx
  incidencias/useIncidencias.ts # marcar y resolver
```

Reglas:

- Los hooks de sección absorben el estado de modal (`notaAbierta`, `estadiaAbierta`, `estadiaACerrar`, `incidenciaAbierta`, `incidenciaAResolver`) y las llamadas a las mutaciones con sus avisos.
- `useHistoricoViaje.ts`, `NotaForm.tsx`, `EstadiaForm.tsx`, `IncidenciaForm.tsx`, `etiquetas.ts`, `duracionEstadia.ts` y `visibilidadCorreccion.ts` **no se mueven ni cambian**.
- Un hook de sección recibe `avisar` por parámetro. No crea su propio `useAvisos`, para que la pantalla tenga una sola lista de avisos y un solo contenedor.
- Los nombres de archivos de dominio se conservan en español (`bitacora`, `estadias`, `incidencias`); los técnicos van en inglés (DEC-024). `useAvisos` y `ContenedorAvisos` mantienen la mezcla que ya usa el repo (`useDetalleViaje`, `DelegacionSesion`).

### D-4. Estructura del detalle (Fase 2, [HECHO])

#56 (sin señal), #42 (posiciones) y E2-T15 (canal caído) ya estaban en `pf-wfi-d`; sus secciones se conservaron. `DetalleViaje.tsx` pasó de 975 a 286 líneas.

```
src/features/viajes/detalle/
  DetalleViaje.tsx              # composición (286 líneas)
  AvisosViaje.tsx               # refresco fallido, INCIDENCIA, SIN_SENAL, canal caído, emergencias, activación
  RutaViaje.tsx                 # origen, paradas y fase del bucle
  AccionesViaje.tsx             # transiciones + modal de causa; useTransicionViaje.ts
  EtaViaje.tsx                  # + useEtaViaje.ts
  FechaHoraViaje.tsx            # + useFechaHoraViaje.ts
  CierreViajeModal.tsx          # + useCierreViaje.ts (CierreViaje.tsx chocaría por mayúsculas con cierreViaje.ts)
  AsignacionViaje.tsx           # + useAsignacionViaje.ts; el estado del modal queda en DetalleViaje
  estadosDetalle.tsx            # carga, error, 401, 403, 404 y vacío
  useAvisarFalloAccion.ts       # 403 y 404 comunes a toda acción
  tiposSeccion.ts
```

`AccesosViaje` no se crea: el detalle no tiene accesos a ficha, histórico y expediente; viven en `ViajeShell`. El estado del modal de asignación no sale de `DetalleViaje` porque `useDetalleViaje` lo necesita para habilitar el roster.
Las secciones que ya viven en otros archivos (`AvisoActivacionEmergencia`, el carril de emergencias, la evidencia, `posiciones/`) no se tocan. `useDetalleViaje.ts` no se divide: devuelve datos y mutaciones y su contrato lo consumen los tests.

### D-5. Qué no se hace

- No se cambia ningún texto, ni se corrigen acentos de los avisos (R3.3).
- No se unifican los estados de carga, vacío y error (tarjeta «Estados de carga, vacío, error y sin permiso compartidos»).
- No se tocan los formularios de modal (tarjeta «Formularios y avisos de los modales de viajes»).
- No se migra `CrearViaje.tsx`.

## Manejo de errores y casos borde

- **Desmontaje con avisos pendientes:** cada `Toast` cancela su propio temporizador al desmontarse; el hook no guarda temporizadores. Probado con temporizadores falsos (R2.1).
- **`StrictMode`:** el efecto de montaje y desmontaje se ejecuta dos veces en desarrollo. El hook solo guarda la lista de avisos y el temporizador es de `Toast`, que lo reprograma en cada montaje, así que no depende de que haya un montaje previo.
- **Cierre manual y automático juntos:** cerrar desmonta el `Toast` y este cancela su temporizador; si el temporizador ya venció, `cerrar` sobre un id inexistente no hace nada.
- **Avisos simultáneos:** conviven en la lista, en orden de llegada, cada uno con su propio `Toast` y temporizador (R2.3).

## Estrategia de pruebas

- **Nuevas (Fase 1):** `useAvisos.test.ts` con temporizadores falsos: auto-cierre a 4 s, duración personalizada, cierre manual cancela el temporizador, desmontaje cancela los pendientes y no hay `act` ni advertencia de estado, varios avisos independientes. `ContenedorAvisos.test.tsx`: pinta variante y título, llama a `onCerrar`.
- **Existentes:** `HistoricoViaje.test.tsx`, `HistoricoRoles.test.tsx` y `historicoViaje.unit.test.ts` pasan sin cambio de lógica. Es la red de seguridad del refactor.
- **Antes de empezar cada fase:** correr la suite de viajes y anotar el resultado base. Si algo falla antes del refactor, se reporta y no se arregla aquí.
- **Caracterización antes de extraer el detalle (decisión del Lead, 2026-12-15):** una prueba que fija el orden de render `INCIDENCIA` → `SIN_SENAL` → emergencias en `DetalleViaje`, escrita y en verde **antes** de la primera extracción de la Fase 2. Las pruebas de temporizadores no detectan cambios en el orden de render ni de efectos.
- **Medición:** un chequeo (script o paso del PR) que lista los archivos de `detalle/`, `historico/` y `src/lib/avisos/` con más de 400 líneas.

## Riesgos

| Riesgo                                                                                                                                      | Mitigación                                                                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| #42 (borrador) y E2-T15 PR 4 (aviso de canal caído) cambian `DetalleViaje.tsx` mientras se hace la Fase 2                                   | Se rebasa sobre ellos si entran antes. Se avisa a Fabricio del orden de merge                                                                |
| Los tests del histórico dependen de la estructura del DOM                                                                                   | La Fase 1 conserva el marcado. Se compara el DOM renderizado antes y después en los casos principales                                        |
| Dividir en hooks cambia el orden de efectos y de renders                                                                                    | Se mueve estado sin reordenarlo y se corre la suite tras cada extracción (una sección por commit)                                            |
| La tarjeta de formularios y avisos cambia la API de `useAvisos`                                                                             | `duracionMs` ya está previsto; el resto de la API es estable                                                                                 |
| El detalle se reemplaza con la respuesta de `transicionarViaje`, `fijarEta` o `completarFechaHora`, que omiten canal (contrato `tracer.56`) | Al extraer los hooks de ETA, fecha y hora y transición, conservar el canal previo cuando E2-T15 lo incorpore. Verificar al empezar la Fase 2 |
