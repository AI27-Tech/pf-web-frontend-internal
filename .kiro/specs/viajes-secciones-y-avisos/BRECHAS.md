# Brechas y puntos abiertos

Verificado el 2026-12-14 contra `pf-wfi-d` (`1da9a3b`, con #56), contexto en `caf550d` y contrato `v0.1.0-tracer.56`, y `@ai27-tech/ui` instalado en `node_modules`.

## B-1. La librería no trae un manejador de avisos

- **Qué falta:** un hook o proveedor de avisos (`useToast`, `ToastProvider`). `@ai27-tech/ui` solo exporta `Toast`, `ToastContainer` y sus tipos. `ToastContainer` indica que la lista de toasts vive en el estado del consumidor.
- **Qué se probó:** revisar el catálogo y los tipos exportados. La tarjeta pedía revisar si ya existía.
- **Resolución en este spec:** hook local `useAvisos` (design D-1). No es un componente visual, así que no lleva `// BRECHA-UI`. La parte visual usa los componentes de la librería.
- **Por qué sería útil en la librería (recomendación, no requisito):** `Toast` y `ToastContainer` solo dibujan; la lista, los ids y el `setTimeout` quedan en cada consumidor. Aquí ya hay dos copias con el mismo defecto (el temporizador no se cancela al desmontar) y `CrearViaje.tsx` tiene una tercera variante. Los tres portales que consumen la librería repetirían lo mismo.
- **En contra:** un manejador global (proveedor) haría que los avisos sobrevivan a la navegación, que es una decisión de diseño de la librería. Si solo lo necesita un portal, mantener el hook local cuesta poco (unas 40 líneas).
- **Estado:** solo documentada. No se notifica al equipo de la librería desde este spec. Si publican un manejador, se reemplaza `useAvisos` y se borra el local.

## B-2. Alcance del límite de 400 líneas (pendiente de decisión)

- **Contradicción:** el criterio dice «ningún archivo del módulo de viajes supera 400 líneas». Hoy lo superan `CrearViaje.tsx` (677) y `FichaTecnicaViaje.tsx` (617), además de detalle e histórico. La descripción de la tarjeta solo pide dividir detalle e histórico y menciona `CrearViaje` y `FichaEditor` como «también grandes».
- **Asunción de este spec:** el límite aplica a `detalle/` e `historico/`. `CrearViaje` y `FichaTecnicaViaje` quedan fuera.
- **Decide:** Fabricio (Lead). Si el límite aplica a todo el módulo, la tarjeta deja de ser M · 1.5 d y hay que dividirla.

## B-3. Cifras desactualizadas en la tarjeta

La tarjeta cita 797, 577, 447 y 410 líneas. El código tiene 958, 767, 677 y 366 (`FichaEditor`; la ficha técnica 617). El tamaño real es mayor, lo que afecta la estimación de 1.5 d. Se registra para corregir la estimación («la corrige quien hace la tarea», comentario del reparto).

## B-4. PR abiertos que tocan el detalle (Fase 2)

- #56 (Sin señal, E2-T14): **mergeado el 2026-12-14**, ya incorporado. Agregó `desactualizado`, `sinSenalAbierta` y dos `Alert` en el detalle.
- #42 (mapa de posiciones, borrador) edita `DetalleViaje.tsx` y tests de `tests/viajes`.
- **Acción:** la Fase 2 ya no espera a #56. Queda #42; pedir a Fabricio el orden de merge de #42 y del PR 4 de E2-T15.

## B-5. Solapamiento con otras tarjetas

- «Formularios y avisos de los modales de viajes» (Backlog) pide duración mayor para errores, mensajes que nombren el resultado y un aviso para códigos desconocidos. Este spec no lo hace; solo deja `duracionMs` listo.
- «Estados de carga, vacío, error y sin permiso compartidos» (Ready for Sprint) reemplaza `DelegacionSesion`, `SinPermiso` y `ViajeNoEncontrado`. Este spec los mueve a `estadosPantalla.tsx` sin cambiarlos, para que esa tarjeta los encuentre en un solo lugar.
- «Rediseño de Viajes» (In Progress) va después de esta tarjeta.

## B-6. Lo que el contexto no decide (verificado en caf550d)

Se buscó en decision-log.md, HARNESS.md y los steering del repo de contexto, y en el panel (.kiro/steering, README, plantilla de PR). **No existe** decisión ni documento sobre: un manejador de avisos o `useToast` en la librería, el límite de 400 líneas por archivo (no hay regla `max-lines` en el lint) ni una convención de nombres de rama. Por eso siguen abiertos B-1, B-2 y la convención `refactor/`, que se adoptó por acuerdo del equipo. La plantilla de PR del panel sí lista el tipo «Refactor (sin cambio de comportamiento)».

## B-7. Contrato racer.56 y checkout local

- El último tag es `v0.1.0-tracer.56` (E2-T15, DEC-170): agrega `canal` a `ViajeDetalle` y `PosicionesViaje`. El panel fija `tracer.55`, así que no lo usa todavía. No se sube el pin en este spec.
- Efecto en esta tarea: E2-T15 PR 4 agregará un aviso de canal caído en `DetalleViaje` y exige que el panel **conserve `canal`** cuando reemplaza el detalle con la respuesta de `transicionarViaje`, `fijarEta` o `completarFechaHora` (esas respuestas lo omiten). Los hooks de ETA, fecha y hora y transición de la Fase 2 no deben perder ese dato.
- El checkout de `pf-pkg-contracts` está en la rama `feat/ficha-tecnica-e-historico-tracer21` (60 commits por delante de su remoto), no en el tag. Para leer el contrato que aplica se usó `git show v0.1.0-tracer.56:...`.
