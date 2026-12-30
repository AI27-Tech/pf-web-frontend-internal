/*
 * Configuración del mapa base de la escolta. Función pura, sin Leaflet, para poder probarla
 * en jsdom.
 *
 * INEGI es el mapa base de producción del panel interno (DEC-174) y `VITE_MAPA_BASE_*`
 * conserva el respaldo. No hay preajuste de OpenStreetMap: sus tiles públicos no admiten
 * tráfico productivo (DEC-159 #16.10). `xyz` es un tipo genérico para el proveedor de
 * respaldo y solo se usa con URL y atribución explícitas (decisión del Lead, PR #42).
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

  if (vacioANada(env.VITE_MAPA_BASE_TIPO) === 'xyz') {
    // Sin URL o sin atribución no hay origen XYZ válido: se usa INEGI.
    if (!url || !atribucion) return INEGI;
    return { tipo: 'xyz', url, capa: '', formato: 'image/png', atribucion, maxZoom: MAX_ZOOM_XYZ };
  }

  return {
    ...INEGI,
    url: url ?? INEGI.url,
    capa: vacioANada(env.VITE_MAPA_BASE_CAPA) ?? INEGI.capa,
    atribucion: atribucion ?? INEGI.atribucion,
  };
}
