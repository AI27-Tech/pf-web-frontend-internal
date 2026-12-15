# Requirements Document

## Introduction

Refactor del módulo de viajes del panel interno: dividir `HistoricoViaje.tsx` y `DetalleViaje.tsx` en piezas con una sola responsabilidad y reemplazar las dos copias del manejo de avisos (toasts) por **un solo mecanismo compartido** que limpia sus temporizadores. Corresponde a la tarjeta de Trello «Detalle y histórico del viaje: separar secciones y unificar avisos» (Sprint 7, tarea 5 de 7, M · 1.5 d, responsable Angel).

**Es un refactor sin cambio de comportamiento.** No cambia roles, permisos, rutas, contrato, textos de usuario ni la apariencia, con una excepción: el cierre de los temporizadores al desmontar (R2).

**Fuentes verificadas el 2026-12-14.**

- Tarjeta de Trello (descripción y criterios de aceptación).
- Código en `pf-wfi-d` (`1da9a3b`, ya con el PR #56): `DetalleViaje.tsx` 958 líneas, `HistoricoViaje.tsx` 767, `CrearViaje.tsx` 677, `FichaTecnicaViaje.tsx` 617, `FichaEditor.tsx` 366. Las cifras de la tarjeta (797, 577, 447, 410) quedaron desactualizadas.
- `@ai27-tech/ui` exporta `Toast` y `ToastContainer`, **sin** hook ni proveedor de avisos. Ver `BRECHAS.md`.

**Dependencia de permisos (cumplida).** La tarjeta pide hacerse después de «Detalle del viaje: ofrecer cada acción solo al rol que corresponde». Esa tarjeta está en Done (Sprint 6, PR #40 mergeado el 2026-11-25). Queda parcial por DEC-157, que cambia qué acciones se ofrecen y no la estructura de archivos.

**Dependencia de PR abiertos (parcialmente cumplida).** El PR #56 (Sin señal) se mergeó a `pf-wfi-d` el 2026-12-14 y ya está incluido en esta rama. Queda abierto #42 (mapa de posiciones, borrador), que también edita `DetalleViaje.tsx`. El trabajo sigue en dos fases para aislar el riesgo:

- **Fase 1, ahora:** mecanismo de avisos y `HistoricoViaje.tsx`. Ningún PR abierto toca esos archivos.
- **Fase 2:** `DetalleViaje.tsx`. Ya no espera a #56; si #42 entra antes, se rebasa sobre él.

## Glossary

- **Aviso**: mensaje efímero con variante `success` o `error` que hoy se pinta con `Toast` dentro de `ToastContainer`.
- **useAvisos**: hook compartido que se crea en este spec (ver `design.md`).
- **Sección**: pieza del detalle o del histórico con una sola responsabilidad y, cuando tiene estado propio, un hook propio.

## Requirements

### R1. Un solo mecanismo de avisos

**Historia de usuario:** Como equipo de desarrollo, quiero un único mecanismo de avisos, para no mantener dos copias con el mismo defecto.

1.1. El sistema SHALL ofrecer un hook `useAvisos` y un componente `ContenedorAvisos` que sustituyen a `addToast`, `removeToast`, `toastIdRef`, `ToastItem` y el `ToastContainer` armado a mano en `DetalleViaje.tsx` y `HistoricoViaje.tsx`.
1.2. Tras la migración, ni `DetalleViaje.tsx` ni `HistoricoViaje.tsx` SHALL importar `Toast` ni `ToastContainer`, ni llamar a `setTimeout` para avisos.
1.3. `CrearViaje.tsx` usa su propio aviso de `403` con un estado booleano. **Queda fuera de este spec**; se evalúa en la tarjeta «Formularios y avisos de los modales de viajes».

### R2. Limpieza de temporizadores

2.1. WHEN el componente que usa `useAvisos` se desmonta, el sistema SHALL cancelar todos los temporizadores pendientes y no SHALL actualizar estado después.
2.2. WHEN un aviso se cierra a mano, el sistema SHALL cancelar su temporizador.
2.3. Cada aviso SHALL tener su propio temporizador. Cerrar un aviso no afecta a los demás.

### R3. Comportamiento de avisos sin cambios

3.1. Un aviso de éxito o de error SHALL desaparecer a los 4 s, igual que hoy.
3.2. El contenedor SHALL conservar la posición `top-right`.
3.3. El título de cada aviso SHALL ser el mismo texto que hoy. No se corrigen acentos ni redacción en este spec.
3.4. La duración distinta para errores y los textos que nombran el resultado son alcance de la tarjeta «Formularios y avisos de los modales de viajes». `useAvisos` SHALL aceptar una duración por aviso para permitirlo, sin cambiar el valor por defecto.

### R4. Histórico dividido por sección

4.1. `HistoricoViaje.tsx` SHALL quedar como composición de estados de pantalla (sesión, sin permiso, no encontrado, carga, error) y las secciones.
4.2. El sistema SHALL separar, cada una en su archivo: bitácora (`BitacoraLista`), estadías (`EstadiasTabla`), incidencias (`IncidenciasLista` y `ResolucionForm`), los estados de pantalla (`DelegacionSesion`, `SinPermiso`, `ViajeNoEncontrado`) y los helpers de presentación (`formatearDuracion`, `sufijoCantidad`, `useAhora`, `VARIANTE_EJE`).
4.3. Cada sección con estado de modales SHALL llevar su propio hook.
4.4. Ningún archivo nuevo ni modificado del histórico SHALL superar 400 líneas.

### R5. Detalle dividido por sección (Fase 2)

5.1. `DetalleViaje` SHALL dividirse en secciones: acciones, ETA, fecha y hora, cierre, asignación, y accesos a ficha, histórico y expediente. Cada una con su hook cuando tenga estado propio.
5.2. El sistema SHALL mover fuera de `DetalleViaje.tsx` los estados de modal (`modalEtaAbierto`, `modalFechaHoraAbierto`, `modalAsignacionAbierto`, `causaPendiente`, `cierreAbierto`) hacia el hook de su sección.
5.3. Ningún archivo nuevo ni modificado del detalle SHALL superar 400 líneas.
5.4. La Fase 2 SHALL conservar sin cambios el comportamiento y los tests de la condición «Sin señal» y del aviso «No se pudo actualizar» que agregó el PR #56 (desactualizado, sinSenalAbierta), y el orden de avisos INCIDENCIA, SIN_SENAL, emergencias (E2-T14, D-3).
5.5. Los avisos en línea del detalle (Alert: incidencia, «Sin señal», «No se pudo actualizar», emergencias) no son toasts. Quedan fuera del mecanismo de R1 y solo se mueven de archivo si pertenecen a una sección extraída.

### R6. Sin cambio de comportamiento

6.1. Todos los tests existentes de `tests/viajes` SHALL pasar sin modificar su lógica. Solo se admite cambiar rutas de importación y selectores de estructura.
6.2. No SHALL cambiar ningún texto visible, rol, permiso, ruta, llamada al BFF ni tipo de `@ai27-tech/contracts`.
6.3. `typecheck`, `lint` y la suite de tests SHALL pasar.

### R7. Límite de 400 líneas

7.1. **Decidido por el Lead (2026-12-15).** El límite de 400 líneas aplica a `src/features/viajes/detalle/`, `src/features/viajes/historico/` y `src/lib/avisos/`. `CrearViaje.tsx` (677) y `FichaTecnicaViaje.tsx` (617) quedan fuera de esta entrega, no del objetivo general.
7.2. Antes de cerrar la tarjeta, el criterio de aceptación SHALL nombrar esas rutas. Mientras diga «ningún archivo del módulo de viajes», la tarjeta no se mueve a Done declarándolo cumplido. Esto bloquea el cierre de la Fase 2 y de la tarjeta, no la Fase 1.
7.3. Antes de cerrar la tarjeta SHALL existir una tarjeta de seguimiento enlazada para CrearViaje.tsx y FichaTecnicaViaje.tsx, y la estimación SHALL reestimarse por fase con las cifras actuales (M · 1.5 d ya no es confiable).
