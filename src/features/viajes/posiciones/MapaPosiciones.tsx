/*
 * Mapa de la escolta con Leaflet y OpenStreetMap (DEC-159, corte C; librería elegida
 * por el Lead). Se carga de forma perezosa desde `SeccionPosicionesViaje` para no meter
 * Leaflet en el bundle inicial ni en jsdom.
 *
 * TODO(Angel/Lead): el servidor de tiles es decisión pendiente (costo y licencia). Los
 * tiles públicos de tile.openstreetmap.org sirven para la maqueta; su política de uso no
 * admite tráfico de producción, así que hay que elegir proveedor o servidor propio.
 */

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MarcaUnidad {
  readonly unidadId: string;
  readonly etiqueta: string;
  readonly lat: number;
  readonly lon: number;
}

const TILES_OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATRIBUCION_OSM =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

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

  useEffect(() => {
    if (!contenedor.current) return;
    const instancia = L.map(contenedor.current).setView([19.43, -99.13], 5);
    L.tileLayer(TILES_OSM, { maxZoom: 19, attribution: ATRIBUCION_OSM }).addTo(instancia);
    mapa.current = instancia;
    return () => {
      instancia.remove();
      mapa.current = null;
    };
  }, []);

  useEffect(() => {
    const instancia = mapa.current;
    if (!instancia || marcas.length === 0) return;
    // Sin interpolación: cada vuelta del polling reemplaza las marcas en su posición reportada.
    // `divIcon` con la etiqueta evita los íconos PNG por defecto, que el bundler no resuelve.
    const capa = L.layerGroup(
      marcas.map((marca) =>
        L.marker([marca.lat, marca.lon], {
          title: `Unidad ${marca.etiqueta}`,
          alt: `Unidad ${marca.etiqueta}`,
          icon: L.divIcon({
            className: '',
            iconAnchor: [0, 0],
            html:
              '<span class="ui-text-body-xs" style="background:var(--ui-color-surface,#fff);' +
              'color:var(--ui-color-text,#111);border:1px solid var(--ui-color-border,#999);' +
              `border-radius:4px;padding:2px 6px;white-space:nowrap">${escaparHtml(marca.etiqueta)}</span>`,
          }),
        }),
      ),
    ).addTo(instancia);
    instancia.fitBounds(L.latLngBounds(marcas.map((m) => [m.lat, m.lon] as [number, number])), {
      padding: [48, 48],
      maxZoom: 14,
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
      aria-label="Mapa de la escolta"
      style={{ height: '20rem', width: '100%', borderRadius: 'var(--ui-radius-md, 8px)' }}
    />
  );
}
