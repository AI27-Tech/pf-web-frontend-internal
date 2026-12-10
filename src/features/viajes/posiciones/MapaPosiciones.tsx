/*
 * Mapa de la escolta con Leaflet (DEC-159, corte C; librería elegida por el Lead). Se carga
 * de forma perezosa desde `SeccionPosicionesViaje` para no meter Leaflet en el bundle
 * inicial ni en jsdom.
 *
 * Mapa base: servicio en línea del INEGI para la prueba (DEC-159 #16.10.1), con la
 * atribución de sus Términos de Libre Uso. Origen configurable en `configMapaBase.ts`.
 * TODO(Angel/Lead): es un servidor ajeno y sin garantía de servicio publicada; la
 * decisión del proveedor para producción sigue abierta.
 */

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { configMapaBase } from './configMapaBase';

export interface MarcaUnidad {
  readonly unidadId: string;
  readonly etiqueta: string;
  readonly lat: number;
  readonly lon: number;
}

/** Escapa la etiqueta antes de meterla al HTML del `divIcon`. */
function escaparHtml(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );
}

export interface MapaPosicionesProps {
  readonly marcas: readonly MarcaUnidad[];
  readonly alto?: string;
  readonly etiqueta?: string;
  readonly radio?: string;
  readonly posicionZoom?: L.ControlPosition;
}

export default function MapaPosiciones({
  marcas,
  alto = '20rem',
  etiqueta = 'Mapa de la escolta',
  radio = 'var(--ui-radius-md, 8px)',
  posicionZoom = 'topleft',
}: MapaPosicionesProps) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);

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
    if (!instancia || marcas.length === 0) return;
    // Sin interpolación: cada vuelta del polling reemplaza las marcas en su posición reportada.
    // `divIcon` evita los PNG por defecto, que el bundler no resuelve. El punto queda en el
    // anclaje exacto (centro del ícono de 16 px); la etiqueta se desplaza a su derecha.
    const capa = L.layerGroup(
      marcas.map((marca) => {
        const nombre = escaparHtml(marca.etiqueta);
        return L.marker([marca.lat, marca.lon], {
          title: `Unidad ${marca.etiqueta}`,
          alt: `Unidad ${marca.etiqueta}`,
          icon: L.divIcon({
            className: '',
            iconSize: [16, 16],
            iconAnchor: [8, 8],
            html:
              `<span role="img" aria-label="Unidad ${nombre}" style="position:absolute;left:-8px;top:-8px;` +
              'width:16px;height:16px;box-sizing:border-box;border-radius:50%;' +
              'background:var(--ui-color-primary,#1d4ed8);border:3px solid var(--ui-color-surface,#fff);' +
              'box-shadow:0 0 0 1.5px var(--ui-color-text,#111),0 1px 4px rgba(0,0,0,.5)"></span>' +
              '<span class="ui-text-body-xs" style="position:absolute;left:22px;top:-6px;' +
              'background:var(--ui-color-surface,#fff);color:var(--ui-color-text,#111);' +
              'border:1px solid var(--ui-color-border,#999);border-radius:4px;padding:2px 6px;' +
              `white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.3)">${nombre}</span>`,
          }),
        });
      }),
    ).addTo(instancia);
    const limites = L.latLngBounds(marcas.map((m) => [m.lat, m.lon] as [number, number]));
    // Margen amplio, sobre todo a la derecha, para que ninguna etiqueta quede cortada.
    // maxZoom 17: el INEGI no sirve más cerca (verificado). Una sola unidad: zoom fijo.
    if (marcas.length === 1) instancia.setView(limites.getCenter(), 15, { animate: false });
    else
      instancia.fitBounds(limites, {
        paddingTopLeft: [60, 60],
        paddingBottomRight: [200, 60],
        maxZoom: 17,
        animate: false,
      });
    return () => {
      capa.remove();
    };
  }, [marcas]);

  return (
    <div
      ref={contenedor}
      role="region"
      aria-label={etiqueta}
      style={{ height: alto, width: '100%', borderRadius: radio }}
    />
  );
}
