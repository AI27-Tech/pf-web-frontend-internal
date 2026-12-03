/*
 * Configuración del mapa base de la escolta (DEC-159 #16.10.1). Función pura, sin Leaflet,
 * para poder probarla en jsdom. El origen es configurable porque ningún servidor ajeno
 * da garantía publicada de servicio: INEGI por defecto, OSM como alternativa documentada.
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

export const ATRIBUCION_OSM =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const INEGI = {
  tipo: 'wms',
  // Caché GeoWebCache del Mapa Digital de México; el WMS "wms61" no ofrece capa base opaca.
  url: 'https://gaia.inegi.org.mx/mdmCache/service/wms',
  capa: 'MapaBaseTopograficov61_sinsombreado',
  formato: 'image/jpeg',
  atribucion: ATRIBUCION_INEGI,
  maxZoom: 17, // verificado con tiles reales; más allá no se probó
} as const satisfies ConfigMapaBase;

const OSM = {
  tipo: 'xyz',
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  capa: '',
  formato: 'image/png',
  atribucion: ATRIBUCION_OSM,
  maxZoom: 19,
} as const satisfies ConfigMapaBase;

const vacioANada = (v: string | undefined) => (v?.trim() ? v.trim() : undefined);

export function configMapaBase(env: EntornoMapaBase): ConfigMapaBase {
  const tipo: TipoMapaBase = vacioANada(env.VITE_MAPA_BASE_TIPO) === 'xyz' ? 'xyz' : 'wms';
  const base = tipo === 'xyz' ? OSM : INEGI;
  return {
    ...base,
    url: vacioANada(env.VITE_MAPA_BASE_URL) ?? base.url,
    capa: vacioANada(env.VITE_MAPA_BASE_CAPA) ?? base.capa,
    atribucion: vacioANada(env.VITE_MAPA_BASE_ATRIBUCION) ?? base.atribucion,
  };
}
