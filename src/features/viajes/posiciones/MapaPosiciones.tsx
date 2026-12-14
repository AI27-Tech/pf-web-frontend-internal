// BRECHA-UI: @ai27-tech/ui no ofrece un mapa interactivo; integración local con Leaflet.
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
import { ETIQUETA_ULTIMA_CONOCIDA } from './formatoPosicion';

export interface MarcaUnidad {
  readonly unidadId: string;
  readonly etiqueta: string;
  readonly lat: number;
  readonly lon: number;
  /** La posición viene de una lectura anterior a un 5xx: se etiqueta como última conocida. */
  readonly ultimaConocida?: boolean;
}

/** Escapa la etiqueta antes de meterla al HTML del `divIcon`. */
function escaparHtml(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );
}

export default function MapaPosiciones({ marcas }: { readonly marcas: readonly MarcaUnidad[] }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const unidadesEncuadradas = useRef<string | null>(null);

  useEffect(() => {
    if (!contenedor.current) return;
    const instancia = L.map(contenedor.current).setView([19.43, -99.13], 5);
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
  }, []);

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
        return L.marker([marca.lat, marca.lon], {
          title: `Unidad ${marca.etiqueta}${sufijo}`,
          alt: `Unidad ${marca.etiqueta}${sufijo}`,
          icon: L.divIcon({
            className: '',
            iconSize: [16, 16],
            iconAnchor: [8, 8],
            html:
              `<span role="img" aria-label="Unidad ${nombre}${escaparHtml(sufijo)}" style="position:absolute;left:-8px;top:-8px;` +
              'width:16px;height:16px;box-sizing:border-box;border-radius:50%;' +
              'background:var(--ui-color-primary);border:3px solid var(--ui-color-surface);' +
              'box-shadow:0 0 0 1.5px var(--ui-color-text)"></span>' +
              '<span class="ui-text-body-xs" style="position:absolute;left:22px;top:-6px;' +
              'background:var(--ui-color-surface);color:var(--ui-color-text);' +
              'border:1px solid var(--ui-color-border);border-radius:var(--ui-radius-sm);padding:2px 6px;' +
              `white-space:nowrap;box-shadow:var(--ui-shadow-sm)">${texto}</span>`,
          }),
        });
      }),
    ).addTo(instancia);
    const limites = L.latLngBounds(marcas.map((m) => [m.lat, m.lon] as [number, number]));
    // El polling actualiza coordenadas, pero no debe deshacer el zoom o paneo del usuario.
    // Solo se reencuadra cuando cambia el conjunto de unidades de la escolta.
    const firmaUnidades = [...new Set(marcas.map((m) => m.unidadId))].sort().join('|');
    if (unidadesEncuadradas.current !== firmaUnidades) {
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
      unidadesEncuadradas.current = firmaUnidades;
    }
    return () => {
      capa.remove();
    };
  }, [marcas]);

  return (
    <div
      ref={contenedor}
      role="region"
      aria-label="Mapa de la escolta"
      style={{ height: '20rem', width: '100%', borderRadius: 'var(--ui-radius-md)' }}
    />
  );
}
