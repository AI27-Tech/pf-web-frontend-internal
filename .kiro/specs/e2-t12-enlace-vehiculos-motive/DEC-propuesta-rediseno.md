# Propuesta de DEC: rediseño del enlace de Motive en Catálogos (E2-T12)

**Estado:** propuesta, **no registrada**. Es un borrador para que el Lead la confirme. No se escribió nada en `ai27-platform-context`.
**Número sugerido:** DEC-173 (último publicado al 2026-12-08: DEC-172, commit `892108a` del repo de contexto). Revisar antes de registrar.

### DEC-173 — Enlace de Motive en el panel: estado en la tabla y operación en un solo modal (enmienda a DEC-169 #7)

**Fecha:** 2026-12-08
**Estado:** PROPUESTA (pendiente de confirmar por el Lead)
**Owner:** Fabricio Fuentes (Lead), a confirmar
**Fuente:** revisión visual del flujo de enlazar con el equipo del panel, 2026-12-08. Enmienda a DEC-169 #7.
**Decisión propuesta:**

1. **Tabla de vehículos.** Muestra dos columnas informativas: «Motive» (estado: «Enlazado», «Sin enlazar» en tono neutro o «No aplica» en vehículos inactivos) y «ID en Motive» (el `vehicle_id` enlazado). Si no se pueden consultar los enlaces vigentes, muestra «Sin dato» y no ofrece enlazar.
2. **Entrada al enlace.** Un icono de enlace en la columna «Acciones», antes de «Editar», visible para `administrador`, `coordinador` y `jefe_operativo` aunque el rol no pueda editar. No se ofrece a vehículos inactivos.
3. **Modal único «Vehículo en Motive».** Enlazar, cambiar, quitar e historia se hacen en un solo modal con pestañas «Enlace» e «Historia». Cambiar y quitar piden confirmación dentro del mismo modal.
4. **Sugerencias.** El modal marca como «Sugerido» y lista primero los vehículos de Motive cuyo número coincide con el económico del vehículo. Nunca se preselecciona ni se enlaza sin acción de la persona (DEC-163 #5).
5. **Se retira** la tarjeta «Vehículos de Motive sin enlazar» sobre la tabla (DEC-169 #7). **Se conserva** el contador «N sin enlazar» de la cabecera de Catálogos (DEC-169 #4). Los vehículos de Motive sin vehículo en el catálogo solo se ven como opciones del selector del modal.
6. Se mantiene lo demás de DEC-169: pin `tracer.55`, orden por `number` con vacíos al final, `409` genérico con prevención en la interfaz, visibilidad por rol y recorrido completo de las listas.

**Impacto:**

- `pf-web-frontend-internal`: E2-T12 ya está implementado así en la rama `feat/e2-t12-enlace-vehiculos-motive`.
- `docs/hu` `E5-HU-039`: el escenario de la lista «sin enlazar» y del contador se reescriben a «modal con sugerencia».
- Se pierde la vista de la lista de pendientes (sus muestras y VIN). El contador de la cabecera conserva la cifra. Si se necesita la lista, se agrega después como filtro «Enlace» en la tabla o como reporte.
- «En reserva» (DEC-169 #1) sigue pendiente: no hay un grupo donde marcarlo.
