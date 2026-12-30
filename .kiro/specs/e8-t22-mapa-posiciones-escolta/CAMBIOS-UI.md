# Cambios de UI: E8-T22, tarea 12

**Fecha:** 2026-12-11
**Alcance:** cumplimiento visual de `SeccionPosicionesViaje` y `MapaPosiciones` con `@ai27-tech/ui@0.3.0-beta.3`. No se modificó comportamiento.

## Cambios realizados

- **Acomodo con la librería:** el contenedor del mapa y la lista pasó de un `div` con `display: grid` y medidas inline a `Grid minItemWidth="18rem" gap={4}`. La lista de unidades usa `Stack as="ul" gap={3}`, conservando su nombre accesible.
- **Colores del tema:** los marcadores y sus etiquetas dejaron de usar hexadecimales, `rgba()` y respaldos de color. Ahora usan `--ui-color-primary`, `--ui-color-surface`, `--ui-color-text`, `--ui-color-border`, `--ui-radius-sm` y `--ui-shadow-sm`.
- **Brecha marcada:** `MapaPosiciones.tsx` comienza con `// BRECHA-UI: @ai27-tech/ui no ofrece un mapa interactivo; integración local con Leaflet.` La integración se conserva porque el mapa interactivo no existe en la librería; no se agregó otra librería de componentes.
- **Sin archivo de código nuevo en el spec:** este documento queda en la carpeta del spec como registro. Los cambios de implementación están en `src/features/viajes/posiciones/`.

## Funcionalidad intacta

No cambiaron handlers, hooks, estado, efectos, consultas, permisos, textos de negocio, condiciones de visibilidad, datos mostrados ni atributos `aria-*`/`role`. El mapa conserva una marca por unidad, la atribución, la actualización por polling y el encuadre por conjunto de unidades.

## Verificación

- `pnpm run typecheck`: en verde.
- `pnpm run lint`: en verde.
- Pruebas dirigidas del mapa, polling y configuración: 20/20.
- Suite completa: 152 archivos, 2134 pruebas en verde. Una ejecución previa mostró la intermitencia ya conocida de `BandejaConversaciones.test.tsx`; esa prueba pasó 54/54 al repetirla aislada y la suite completa quedó en verde en la repetición.
- `pnpm run build`: en verde.
- Formato Prettier de los archivos tocados: en verde.

## Pendiente

La revisión visual en temas claro/oscuro, ancho móvil y teclado queda en la tarea 16. La sustitución del mapa local por un componente de la librería queda sujeta a que `@ai27-tech/ui` publique esa capacidad.
