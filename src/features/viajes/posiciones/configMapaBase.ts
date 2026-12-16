/*
 * Configuración del mapa base de la escolta. Función pura, sin Leaflet, para poder probarla
 * en jsdom.
 *
 * Por defecto: OpenStreetMap estándar (decisión de Product Management del 2026-12-16, pendiente
 * de aprobación del Lead y de registro como DEC). Contradice DEC-174 (INEGI en producción) y
 * DEC-159 #16.10 (los tiles públicos de OSM no admiten tráfico productivo): no mezclar sin esa
 * aprobación. Uso bajo la Tile Usage Policy de la OSMF: URL exacta por HTTPS, atribución visible,
 * sin descarga masiva ni encabezados `no-cache`, sin `Referrer-Policy` restrictiva y sin SLA.
 *
 * INEGI sigue disponible con `VITE_MAPA_BASE_TIPO=wms`. `xyz` con URL y atribución explícitas usa
 * otro proveedor de teselas; con solo una de las dos se usa OpenStreetMap.
 */

export type TipoMapaBase = 'wms' | 'xyz';

/** Variables `VITE_MAPA_BASE_{TIPO,URL,CAPA,ATRIBUCION}`; `import.meta.env` cumple esta forma. */
export type EntornoMapaBase = Readonly<Record<string, string | undefined>>;

export interface ConfigMapaBase {
  readonly tipo: TipoMapaBase;
  readonly url: string;
  /** Solo WMS. */
  readonly capa: string;
  /** Solo WMS. La caché de INEGI únicamente sirve JPEG. */
  readonly formato: string;
  /** HTML; viene de variables de build, no de datos de usuario. */
  readonly atribucion: string;
  readonly maxZoom: number;
}

const TERMINOS_INEGI = 'https://www.inegi.org.mx/contenidos/inegi/doc/terminos_info.pdf';

/** Texto según los Términos de Libre Uso del INEGI, 1.f: "Fuente: INEGI, <producto>". */
export const ATRIBUCION_INEGI = `Fuente: <a href="${TERMINOS_INEGI}" target="_blank" rel="noopener noreferrer">INEGI</a>, Mapa Digital de México v6.1`;

/** Plantilla exacta que pide la Tile Usage Policy de la OSMF. */
const URL_OSM = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const ATRIBUCION_OSM =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';
const OSM = {
  tipo: 'xyz',
  url: URL_OSM,
  capa: '',
  formato: 'image/png',
  atribucion: ATRIBUCION_OSM,
  maxZoom: 19, // el máximo que sirve tile.openstreetmap.org
} as const satisfies ConfigMapaBase;
const INEGI = {
  tipo: 'wms',
  // Caché GeoWebCache del Mapa Digital de México; el WMS "wms61" no ofrece capa base opaca.
  url: 'https://gaia.inegi.org.mx/mdmCache/service/wms',
  capa: 'MapaBaseTopograficov61_sinsombreado',
  formato: 'image/jpeg',
  atribucion: ATRIBUCION_INEGI,
  maxZoom: 17, // verificado con tiles reales; más allá no se probó
} as const satisfies ConfigMapaBase;

/** Zoom máximo del XYZ genérico: el predeterminado de Leaflet, sin proveedor verificado. */
const MAX_ZOOM_XYZ = 18;

const vacioANada = (v: string | undefined) => (v?.trim() ? v.trim() : undefined);

export function configMapaBase(env: EntornoMapaBase): ConfigMapaBase {
  const url = vacioANada(env.VITE_MAPA_BASE_URL);
  const atribucion = vacioANada(env.VITE_MAPA_BASE_ATRIBUCION);
  if (vacioANada(env.VITE_MAPA_BASE_TIPO) === 'wms') {
    return {
      ...INEGI,
      url: url ?? INEGI.url,
      capa: vacioANada(env.VITE_MAPA_BASE_CAPA) ?? INEGI.capa,
      atribucion: atribucion ?? INEGI.atribucion,
    };
  }
  // Otro proveedor XYZ solo con URL y atribución; sin alguna de las dos, OpenStreetMap.
  if (url && atribucion)
    return { tipo: 'xyz', url, capa: '', formato: 'image/png', atribucion, maxZoom: MAX_ZOOM_XYZ };
  return OSM;
}
