# Diseño: Mapa de posiciones de la escolta (E8-T22)

## Overview

La solución existente añade una sección autónoma al detalle del viaje. Un hook de TanStack Query obtiene posiciones y escolta; la sección resuelve nombres legibles, clasifica errores y entrega a un mapa Leaflet cargado de forma diferida una marca por unidad. Una lista textual ofrece la misma información sin depender del canvas del mapa.

El corte C no calcula frescura ni etiqueta `Stale`: muestra `located_at` y antigüedad. El BFF decide autorización y alcance; el frontend solo evita llamadas para roles que ya sabe sin acceso y obedece un `403` posterior.

**Punto de partida y actualización.** El diseño describe el PR #42. Partió de `tracer.51`/`ui beta.2` y, tras fusionar `pf-wfi-d`, quedó sobre `tracer.55`/`ui beta.3`; la operación `listarPosicionesViaje` conserva su forma básica y la actualización no justifica adoptar `tracer.56`.

## Architecture

```text
DetalleViaje
  └─ SeccionPosicionesViaje (rol + estado del viaje)
       ├─ guardia local de capacidad: viaje.posiciones.ver
       ├─ usePosicionesViaje
       │    ├─ useQuery ['viaje', id, 'posiciones']
       │    │    └─ GET /api/v1/viajes/{id}/posiciones
       │    └─ useQuery ['viaje', id, 'escolta']
       │         └─ obtenerAsignacion (nombre legible del roster)
       ├─ clasificación de carga / vacío / 401 / 403 / 404 / 503 / error
       ├─ MapaPosiciones (lazy, Leaflet)
       │    ├─ configMapaBase (WMS INEGI; XYZ genérico de respaldo)
       │    └─ una capa de marcadores por lectura
       └─ ListaPosiciones (equivalente textual)
```

La consulta de posiciones y la de asignación se ejecutan solo con sesión y capacidad local. La respuesta de posiciones no incluye estado del viaje; el detalle entrega `estado` a la sección para controlar el intervalo.

## Components and Interfaces

- **`SeccionPosicionesViaje`**: orquesta capacidad, estado, datos y errores. Resuelve nombres con `vehiculoLegible`, construye las marcas y oculta toda la sección ante `403`. Integra `Card`, `CardHeader`, `CardBody`, `Alert`, `EmptyState`, `Skeleton` y `Stack` de `@ai27-tech/ui`.
- **`usePosicionesViaje`**: encapsula la lectura de posiciones y asignación. Usa `retry: false`, habilita la consulta por sesión/capacidad y define el intervalo a partir de `enCurso`.
- **`MapaPosiciones`**: crea y destruye el mapa, configura teselas y reemplaza la capa de marcadores. Escapa la etiqueta antes de construir el HTML del `divIcon` y evita depender de los PNG predeterminados de Leaflet.
- **`configMapaBase`**: función pura. Por defecto, WMS del INEGI con URL, capa y atribución sustituibles por entorno. `xyz` solo se acepta con URL y atribución explícitas; si falta alguna, cae en INEGI.
- **`ListaPosiciones`**: muestra nombre, hora/antigüedad, velocidad y rumbo. Es la alternativa textual al mapa.
- **`formatoPosicion`**: centraliza `textoRumbo` y `textoVelocidad`, incluyendo `0` como valor real y `-1` como ausencia de rumbo.
- **`api/posiciones.ts` y `contracts/posiciones.ts`**: únicos puntos de acceso HTTP y alias de los schemas generados.

## Data Models

El modelo wire no se duplica. Los alias se obtienen de `components['schemas']`:

```text
PosicionesViaje {
  viaje_id: Id
  posiciones: PosicionUnidad[]
}

PosicionUnidad {
  unidad_id: Id
  fuente: 'motive'
  objeto: 'unidad'
  lat: number
  lon: number
  located_at: MarcaTiempo
  received_at: MarcaTiempo
  rumbo?: number | null
  velocidad?: number | null
  estado_vehiculo?: string
  // tracer.55 añade direccion? y movimiento? sin cambiar la operación.
}
```

`MarcaUnidad` es un modelo de presentación derivado: `{ unidadId, etiqueta, lat, lon }`. No representa un nuevo contrato. `estado_vehiculo` no se muestra porque el brief del corte C no lo exige; `received_at` se conserva como dato contractual aunque la UI use `located_at` para hora y antigüedad. `direccion` y `movimiento` pertenecen a E2-T13 y no se incorporan automáticamente por subir de tracer.

## Correctness Properties

### Property 1: Autoridad del BFF

Para cualquier rol, un `403` del BFF resulta en sección oculta. La guardia local evita llamadas de roles conocidos sin acceso, pero nunca amplía el acceso concedido por el backend.

**Validates: Requirements 1.2, 1.3, 1.6**

### Property 2: Correspondencia posición-marca-unidad

Para cualquier lista contractual sin `unidad_id` duplicados, la UI produce una marca y una entrada textual por elemento, en las mismas coordenadas y con el nombre del roster o el ID de respaldo.

**Validates: Requirements 2.2, 3.1, 3.2, 3.7**

### Property 3: Antigüedad sin etiqueta de frescura

Para cualquier `located_at` válido, la UI muestra hora y antigüedad; para ningún valor muestra `Stale` ni afirma que la muestra es una posición en vivo.

**Validates: Requirements 3.3, 3.4**

### Property 4: Polling acotado al estado

Para cualquier secuencia de estados, solo existe intervalo mientras el estado es uno de los cuatro en curso y la pestaña está visible. La lectura inicial no depende de ese intervalo.

**Validates: Requirements 4.1 a 4.7**

### Property 5: Errores sin datos engañosos

Un `403` oculta la sección; un `404` elimina datos anteriores; un error degradado o recuperable no se presenta como lista vacía. Solo los errores que no invalidan recurso ni acceso conservan el último dato válido.

**Validates: Requirements 5.3 a 5.7**

### Property 6: Frontera contractual

La UI no declara endpoints, enums ni campos wire propios y no recibe ni presenta identificadores internos del proveedor.

**Validates: Requirements 2.1, 2.6**

## Flujo de interacción

1. `DetalleViaje` monta la sección con `viajeId`, rol y estado.
2. La sección calcula `viaje.posiciones.ver`. Si no existe capacidad o no hay token, no consulta.
3. Con capacidad y sesión, se ejecutan la lectura inicial de posiciones y la de asignación.
4. Mientras llega la primera respuesta se muestra skeleton. Una lista vacía produce `EmptyState` y no monta mapa.
5. Con posiciones, se construye el mapa perezoso y la lista. Cada polling reemplaza la capa de marcadores.
6. Un `403` oculta la sección; un `404` presenta viaje no encontrado sin marcas; un `503` presenta aviso degradado; otros errores permiten reintentar.
7. El intervalo se activa solo en los cuatro estados en curso. La configuración inválida vuelve a 30 segundos.

## Manejo de errores

| Situación                  | Presentación                                                                                                                | Conserva datos previos                         |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Primera carga              | Skeleton con nombre accesible                                                                                               | No aplica                                      |
| Lista vacía                | `EmptyState`, sin alerta                                                                                                    | No aplica                                      |
| `401`                      | Cliente HTTP renueva o cierra sesión                                                                                        | Según resultado de sesión                      |
| `403`                      | Sección oculta                                                                                                              | No                                             |
| `404`                      | «Viaje no encontrado»                                                                                                       | **No; corrección pendiente**                   |
| `503` / degradado          | `Alert` de advertencia; con datos previos, `Badge` «Última posición conocida» en cada unidad y en la etiqueta de cada marca | Sí; se etiquetan como última posición conocida |
| Error recuperable          | `BloqueError` con reintento                                                                                                 | Sí, si el recurso sigue siendo válido          |
| Error de asignación/roster | Posiciones con `unidad_id` de respaldo                                                                                      | Sí                                             |

El `503` es un comportamiento requerido por el brief y ya contemplado por el cliente, aunque no aparezca como respuesta declarada en el BFF de `tracer.51`/`tracer.55`. No se crea un schema local para él.

## Mapa, encuadre y ciclo de vida

El mapa usa una instancia Leaflet por montaje y una capa reemplazable para las marcas. La configuración INEGI es deliberadamente de prueba: el origen se puede cambiar por entorno. La atribución forma parte de la configuración y no es opcional.

Hay dos correcciones de comportamiento pendientes:

- Un `404` posterior a una respuesta exitosa no debe dejar visibles las marcas anteriores. La presentación debe decidir por el error actual, no solo por el arreglo `posiciones` que TanStack Query conserva.
- El polling no debe restablecer zoom y paneo en cada lectura. Se debe distinguir la primera asignación de encuadre de las actualizaciones posteriores y evitar reencuadrar cuando el usuario ya movió el mapa.

## Accesibilidad

La región del mapa tiene nombre, la lista textual tiene etiqueta y cada marcador tiene texto alternativo. El marcador no depende solo del color: incluye el nombre de la unidad. Carga y vacío usan semántica de estado; el aviso degradado usa `Alert`.

Queda pendiente una revisión manual de teclado y lector de pantalla. Las pruebas con Leaflet mockeado no validan foco, orden de lectura, teselas ni atribución renderizada.

## Cumplimiento de `@ai27-tech/ui`

La sección usa `Card`, `Alert`, `EmptyState`, `Skeleton`, `Grid` y `Stack`. La tarea 12 quedó resuelta:

1. El acomodo del mapa y la lista usa `Grid minItemWidth="18rem"` y `Stack`; se retiró el `display: grid` inline.
2. El marcador usa tokens `--ui-color-*`, `--ui-radius-sm` y `--ui-shadow-sm`; ya no contiene hexadecimales, `rgba()` ni respaldos de color.
3. `MapaPosiciones.tsx` inicia con `// BRECHA-UI` y mantiene el reporte de la brecha. Leaflet es el motor decidido, no una librería de componentes alternativa. La brecha sigue abierta hasta que la librería publique un mapa.

## Testing Strategy

- **Unitarias existentes:** formato de rumbo/velocidad, cadencia, dos unidades, hora/antigüedad, ausencia de `Stale`, lista vacía, `503`, error recuperable, `403`, roles sin acceso y configuración del mapa base.
- **Interacción cubierta:** inicio/parada del polling, pausa en segundo plano, desmontaje, `401`, `404` sin datos previos y conservación de encuadre.
- **Mapa cubierto:** coordenadas, una marca por unidad, limpieza de capas, atribución y conservación de encuadre con un doble de Leaflet que verifica sus llamadas.
- **Integración:** typecheck, lint, 152 archivos/2134 pruebas y build en verde después de la limpieza.
- **Regresión posterior:** detalle con «Sin señal» cuando el PR #56 llegue a `pf-wfi-d`, sin inferir una condición desde posiciones.

## Decisiones y pendientes de producto

- La ubicación actual es debajo del detalle, como en la maqueta del PR #42. El brief todavía pregunta si debe ser una pestaña propia; cambiarla requiere confirmación y no bloquea las correcciones técnicas.
- La redacción de E8-T22 que menciona `Stale` quedó superada para el panel interno por DEC-159 #16.9. Se documenta la contradicción para que Producto la corrija en la fuente; el código no restaura la etiqueta.
- El proveedor productivo de teselas sigue abierto. INEGI sirve para la prueba, pero no se presenta como servicio productivo garantizado.
