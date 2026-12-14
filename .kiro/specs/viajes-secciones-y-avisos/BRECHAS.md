# Brechas y puntos abiertos

Verificado el 2026-12-14 contra `pf-wfi-d` (`8448682`) y `@ai27-tech/ui` instalado en `node_modules`.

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

La tarjeta cita 797, 577, 447 y 410 líneas. El código tiene 942, 767, 677 y 366 (`FichaEditor`; la ficha técnica 617). El tamaño real es mayor, lo que afecta la estimación de 1.5 d. Se registra para corregir la estimación («la corrige quien hace la tarea», comentario del reparto).

## B-4. Dependencia de PR abiertos para la Fase 2

- #56 (Sin señal, E2-T14) edita `DetalleViaje.tsx`, `useDetalleViaje.ts` y `ViajeShell.tsx`.
- #42 (mapa de posiciones, borrador) edita `DetalleViaje.tsx` y tests de `tests/viajes`.
- **Acción:** la Fase 2 espera a #56. Pedir a Fabricio que fije el orden de merge.

## B-5. Solapamiento con otras tarjetas

- «Formularios y avisos de los modales de viajes» (Backlog) pide duración mayor para errores, mensajes que nombren el resultado y un aviso para códigos desconocidos. Este spec no lo hace; solo deja `duracionMs` listo.
- «Estados de carga, vacío, error y sin permiso compartidos» (Ready for Sprint) reemplaza `DelegacionSesion`, `SinPermiso` y `ViajeNoEncontrado`. Este spec los mueve a `estadosPantalla.tsx` sin cambiarlos, para que esa tarjeta los encuentre en un solo lugar.
- «Rediseño de Viajes» (In Progress) va después de esta tarjeta.
