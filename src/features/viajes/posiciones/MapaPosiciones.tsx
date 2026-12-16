// BRECHA-UI: @ai27-tech/ui no ofrece un mapa interactivo; integración local con Leaflet.
/*
 * Mapa de la escolta con Leaflet (DEC-159, corte C; librería elegida por el Lead). Se carga
 * de forma perezosa desde `SeccionPosicionesViaje` para no meter Leaflet en el bundle
 * inicial ni en jsdom.
 *
 * Mapa base: servicio en línea del INEGI, también para producción (DEC-174), con la
 * atribución de sus Términos de Libre Uso. Origen configurable en `configMapaBase.ts`
 * (`VITE_MAPA_BASE_*`) por si el INEGI no confirma el uso productivo.
 */

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { configMapaBase } from './configMapaBase';
import { ETIQUETA_ULTIMA_CONOCIDA } from './formatoPosicion';

export interface SeccionMarca {
  readonly titulo: string;
  readonly enLinea?: boolean;
  /** Solo con `enLinea`: texto secundario debajo de la línea (p. ej. la dirección). */
  readonly nota?: string;
  readonly filas: readonly { readonly etiqueta: string; readonly valor: string }[];
}

export interface MarcaUnidad {
  readonly unidadId: string;
  readonly etiqueta: string;
  readonly lat: number;
  readonly lon: number;
  readonly secciones?: readonly SeccionMarca[];
  readonly alternable?: { readonly expandida: boolean };
  /** La posición viene de una lectura anterior a un `503` o error degradado: última conocida. */
  readonly ultimaConocida?: boolean;
  /** La unidad reporta `sin_senal`: el punto va en advertencia. */
  readonly sinSenal?: boolean;
}

/** Escapa la etiqueta antes de meterla al HTML del `divIcon`. */
function escaparHtml(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );
}

function htmlBotonAlternar(expandida: boolean): string {
  const trazo = expandida ? 'm18 15-6-6-6 6' : 'm6 9 6 6 6-6';
  const etiqueta = expandida ? 'Ocultar ficha' : 'Mostrar ficha';
  return (
    `<button type="button" data-alternar-ficha aria-expanded="${expandida}" aria-label="${etiqueta}" ` +
    `title="${etiqueta}" style="display:inline-flex;align-items:center;margin-left:12px;padding:0;` +
    'cursor:pointer;color:var(--ui-color-text,#111);background:none;border:0">' +
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    `stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${trazo}"/></svg>` +
    '</button>'
  );
}

/** HTML de la ficha flotante. */
function htmlSecciones(
  secciones: readonly SeccionMarca[],
  alternable?: { readonly expandida: boolean },
): string {
  const apagado = 'color:var(--ui-color-text-muted,#666)';
  return secciones
    .map((seccion, i) => {
      const boton = i === 0 && alternable ? htmlBotonAlternar(alternable.expandida) : '';
      if (seccion.enLinea) {
        const datos = seccion.filas
          .map((fila) => `<span>${escaparHtml(fila.valor)}</span>`)
          .join(`<span style="${apagado};margin:0 6px">·</span>`);
        // La línea no se parte; la nota sí, con un ancho máximo para no ensanchar la ficha.
        const nota = seccion.nota
          ? `<div style="${apagado};margin-top:2px;white-space:normal;width:max-content;max-width:18rem">${escaparHtml(seccion.nota)}</div>`
          : '';
        return `<div style="display:flex;align-items:center">${datos}${boton}</div>${nota}`;
      }
      const filas = seccion.filas
        .map((fila) =>
          fila.etiqueta
            ? `<div><span style="${apagado}">${escaparHtml(fila.etiqueta)}: </span>${escaparHtml(fila.valor)}</div>`
            : `<div style="${apagado}">${escaparHtml(fila.valor)}</div>`,
        )
        .join('');
      const separador =
        i > 0
          ? 'margin-top:6px;padding-top:6px;border-top:1px solid var(--ui-color-border,#999);'
          : '';
      return (
        `<div style="${separador}"><div style="display:flex;align-items:center;justify-content:space-between;` +
        'font-weight:600;text-transform:uppercase;letter-spacing:.04em;' +
        `margin-bottom:2px"><span>${escaparHtml(seccion.titulo)}</span>${boton}</div>${filas}</div>`
      );
    })
    .join('');
}

export interface MapaPosicionesProps {
  readonly marcas: readonly MarcaUnidad[];
  readonly alto?: string;
  readonly etiqueta?: string;
  readonly radio?: string;
  readonly posicionZoom?: L.ControlPosition;
  /** Se llama con el `unidadId` al hacer click (o Enter) en un punto. */
  readonly onMarcaClick?: (unidadId: string) => void;
  readonly onAlternarFicha?: () => void;
  /** Unidad sobre la que se acerca el mapa. Sin valor, el mapa encuadra todas las marcas. */
  readonly unidadEnfocada?: string;
  /** Zona del mapa tapada por paneles flotantes.*/
  readonly rellenoPaneles?: {
    readonly izquierda?: number;
    readonly derecha?: number;
    readonly abajo?: number;
  };
}

/** Zoom al enfocar una unidad. */
const ZOOM_ENFOQUE = 15;

export default function MapaPosiciones({
  marcas,
  alto = '20rem',
  etiqueta = 'Mapa de la escolta',
  radio = 'var(--ui-radius-md, 8px)',
  posicionZoom = 'topleft',
  unidadEnfocada,
  onMarcaClick,
  onAlternarFicha,
  rellenoPaneles,
}: MapaPosicionesProps) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  // Última unidad enfocada: el polling renueva `marcas` y no debe recentrar el mapa cada vez.
  const enfocadaAplicada = useRef<string | undefined>(undefined);
  // En ref: cambiar el relleno no debe reconstruir las marcas ni recentrar.
  const relleno = useRef(rellenoPaneles);
  useEffect(() => {
    relleno.current = rellenoPaneles;
  });
  // En ref: el click no debe reconstruir las marcas cuando cambia el callback.
  const alClickMarca = useRef(onMarcaClick);
  useEffect(() => {
    alClickMarca.current = onMarcaClick;
  });
  const alAlternar = useRef(onAlternarFicha);
  useEffect(() => {
    alAlternar.current = onAlternarFicha;
  });
  // Unidades con las que se encuadró el mapa por última vez (ver el efecto de las marcas).
  const unidadesEncuadradas = useRef<string | null>(null);

  useEffect(() => {
    if (!contenedor.current) return;
    const instancia = L.map(contenedor.current, { zoomControl: false }).setView([19.43, -99.13], 5);
    L.control.zoom({ position: posicionZoom }).addTo(instancia);
    const base = configMapaBase(import.meta.env);
    const opciones = { maxZoom: base.maxZoom, attribution: base.atribucion };
    (base.tipo === 'wms'
      ? L.tileLayer.wms(base.url, {
          ...opciones,
          layers: base.capa,
          format: base.formato,
          version: '1.1.1',
        })
      : L.tileLayer(base.url, opciones)
    ).addTo(instancia);
    mapa.current = instancia;
    return () => {
      instancia.remove();
      mapa.current = null;
    };
  }, [posicionZoom]);

  useEffect(() => {
    const instancia = mapa.current;
    if (!instancia) return;
    if (marcas.length === 0) {
      unidadesEncuadradas.current = null;
      return;
    }
    // Sin interpolación: cada vuelta del polling reemplaza las marcas en su posición reportada.
    // `divIcon` evita los PNG por defecto, que el bundler no resuelve. El punto queda en el
    // anclaje exacto (centro del ícono de 16 px); la etiqueta se desplaza a su derecha.
    const capa = L.layerGroup(
      marcas.map((marca) => {
        const sufijo = marca.ultimaConocida ? ` (${ETIQUETA_ULTIMA_CONOCIDA.toLowerCase()})` : '';
        const nombre = escaparHtml(marca.etiqueta);
        const texto = marca.ultimaConocida
          ? `${nombre}<br>${escaparHtml(ETIQUETA_ULTIMA_CONOCIDA)}`
          : nombre;
        const puntero = L.marker([marca.lat, marca.lon], {
          title: `Unidad ${marca.etiqueta}${sufijo}`,
          alt: `Unidad ${marca.etiqueta}${sufijo}`,
          icon: L.divIcon({
            className: '',
            iconSize: [16, 16],
            iconAnchor: [8, 8],
            html:
              `<span role="img" aria-label="Unidad ${nombre}${escaparHtml(sufijo)}" style="position:absolute;left:-8px;top:-8px;` +
              'width:16px;height:16px;box-sizing:border-box;border-radius:50%;' +
              `background:var(${marca.sinSenal ? '--ui-color-warning' : '--ui-color-primary'});border:3px solid var(--ui-color-surface);` +
              'box-shadow:0 0 0 1.5px var(--ui-color-text)"></span>' +
              // Con ficha, usa el vidrio de los paneles del dashboard (clase `ficha-vidrio` en
              // `globals.css`); sin ficha, la etiqueta simple con la superficie de la librería.
              (marca.secciones && marca.secciones.length > 0
                ? `<span class="ui-text-body-xs ficha-vidrio" style="position:absolute;left:22px;top:8px;transform:translateY(-50%);${
                    marca.secciones.some((seccion) => seccion.enLinea)
                      ? 'padding:6px 10px;'
                      : 'padding:8px 10px;min-width:13rem;max-width:22rem;'
                  }white-space:${marca.secciones.some((seccion) => seccion.enLinea) ? 'nowrap' : 'normal'}">${htmlSecciones(marca.secciones, marca.alternable)}</span>`
                : '<span class="ui-text-body-xs ficha-vidrio" style="position:absolute;left:22px;top:-6px;' +
                  `padding:2px 8px;white-space:nowrap">${texto}</span>`),
          }),
        });
        puntero.on('click', (evento) => {
          const origen = evento.originalEvent.target;
          if (origen instanceof Element && origen.closest('[data-alternar-ficha]')) {
            alAlternar.current?.();
            return;
          }
          alClickMarca.current?.(marca.unidadId);
        });
        return puntero;
      }),
    ).addTo(instancia);
    const izquierda = relleno.current?.izquierda ?? 0;
    const derecha = relleno.current?.derecha ?? 0;
    const abajo = relleno.current?.abajo ?? 0;
    const objetivo = unidadEnfocada ? marcas.find((m) => m.unidadId === unidadEnfocada) : undefined;
    if (objetivo) {
      if (enfocadaAplicada.current !== unidadEnfocada) {
        instancia.fitBounds(L.latLngBounds([[objetivo.lat, objetivo.lon]]), {
          paddingTopLeft: [izquierda, 0],
          paddingBottomRight: [derecha, abajo],
          maxZoom: ZOOM_ENFOQUE,
          animate: true,
        });
        enfocadaAplicada.current = unidadEnfocada;
      }
      unidadesEncuadradas.current = null;
      return () => {
        capa.remove();
      };
    }
    enfocadaAplicada.current = undefined;
    const limites = L.latLngBounds(marcas.map((m) => [m.lat, m.lon] as [number, number]));
    // El polling actualiza coordenadas, pero no debe deshacer el zoom o paneo del usuario.
    // Solo se reencuadra cuando cambia el conjunto de unidades de la escolta (o al salir del
    // enfoque de un viaje). El relleno de los paneles se suma al margen para encuadrar en el área
    // libre.
    const firmaUnidades = [...new Set(marcas.map((m) => m.unidadId))].sort().join('|');
    if (unidadesEncuadradas.current !== firmaUnidades) {
      // Margen amplio, sobre todo a la derecha, para que ninguna etiqueta quede cortada.
      // maxZoom 17: el INEGI no sirve más cerca (verificado). Una sola unidad: zoom 15.
      const hayPaneles = izquierda > 0 || derecha > 0 || abajo > 0;
      // `setView` no admite relleno: con una sola unidad solo sirve si ningún panel tapa el mapa.
      if (marcas.length === 1 && !hayPaneles)
        instancia.setView(limites.getCenter(), ZOOM_ENFOQUE, { animate: false });
      else
        instancia.fitBounds(limites, {
          paddingTopLeft: [60 + izquierda, 60],
          paddingBottomRight: [200 + derecha, 60 + abajo],
          maxZoom: marcas.length === 1 ? ZOOM_ENFOQUE : 17,
          animate: false,
        });
      unidadesEncuadradas.current = firmaUnidades;
    }
    return () => {
      capa.remove();
    };
  }, [marcas, unidadEnfocada]);

  return (
    <div
      ref={contenedor}
      role="region"
      aria-label={etiqueta}
      style={{ height: alto, width: '100%', borderRadius: radio }}
    />
  );
}
