/** Sufijo institucional que conserva el título previo del panel. */
const SUFIJO_TITULO = 'AI27 · Panel interno';

/** Títulos de las rutas sin segmentos dinámicos. */
const TITULOS_ESTATICOS: Readonly<Record<string, string>> = {
  '/login': 'Iniciar sesión',
  '/two-factor': 'Verificación en dos pasos',
  '/monitoreo/dashboard': 'Dashboard de Monitoreo',
  '/jefe-operativo/panel': 'Pendientes',
  '/solicitudes': 'Solicitudes',
  '/viajes': 'Viajes',
  '/viajes/crear': 'Crear viaje por Operación',
  '/roster': 'Roster de unidades',
  '/conversaciones': 'Conversaciones',
  '/emergencias': 'Emergencias',
  '/catalogos': 'Catálogos',
  '/reportes': 'Reportes',
  '/administracion': 'Administración',
};

/**
 * Compone el título del documento con el nombre propio de la pantalla.
 * Sin nombre propio conserva el título institucional.
 */
export function buildScreenTitle(title: string | null | undefined): string {
  return title ? `${title} · ${SUFIJO_TITULO}` : SUFIJO_TITULO;
}

/** Quita diagonales finales y garantiza la diagonal inicial. */
function normalizePath(pathname: string): string {
  const withLeadingSlash = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const trimmed = withLeadingSlash.replace(/\/+$/, '');
  return trimmed || '/';
}

/** Decodifica un segmento sin romper la navegación si la URL está mal formada. */
function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

interface DynamicTitleRoute {
  readonly pattern: RegExp;
  readonly title: (id: string) => string;
}

/** Las rutas hijas van antes que la ruta genérica del detalle. */
const TITULOS_DINAMICOS: readonly DynamicTitleRoute[] = [
  { pattern: /^\/viajes\/([^/]+)\/ficha$/, title: (id) => `Ficha técnica del viaje: ${id}` },
  { pattern: /^\/viajes\/([^/]+)\/historico$/, title: (id) => `Histórico del viaje: ${id}` },
  { pattern: /^\/viajes\/([^/]+)\/expediente$/, title: (id) => `Expediente del viaje: ${id}` },
  { pattern: /^\/viajes\/([^/]+)$/, title: (id) => `Detalle del viaje: ${id}` },
  {
    pattern: /^\/emergencias\/([^/]+)\/bitacora$/,
    title: (id) => `Bitácora de la emergencia: ${id}`,
  },
  { pattern: /^\/emergencias\/([^/]+)$/, title: (id) => `Detalle de la emergencia: ${id}` },
];

/** Lee el identificador de solicitud del query string sin confiar en su tipo. */
function readSolicitudId(search: Readonly<Record<string, unknown>>): string {
  const id = search['id'];
  return typeof id === 'string' ? id.trim() : '';
}

/** Resuelve el título propio de una ruta estática o dinámica. */
export function resolveScreenTitle(
  pathname: string,
  search: Readonly<Record<string, unknown>> = {},
): string {
  const path = normalizePath(pathname);
  if (path === '/solicitudes') {
    const id = readSolicitudId(search);
    if (id) return `Solicitud ${id}`;
  }

  const staticTitle = TITULOS_ESTATICOS[path];
  if (staticTitle !== undefined) return staticTitle;

  for (const route of TITULOS_DINAMICOS) {
    const segment = route.pattern.exec(path)?.[1];
    if (segment) return route.title(decodeSegment(segment));
  }
  return '';
}

/**
 * Identifica la pantalla para decidir si corresponde mover el foco.
 * Los query params de filtros, pestañas y selección no cambian la identidad;
 * el detalle de solicitud sí, porque reemplaza la bandeja.
 */
export function resolveScreenIdentity(
  pathname: string,
  search: Readonly<Record<string, unknown>> = {},
): string {
  const path = normalizePath(pathname);
  if (path === '/solicitudes') {
    const id = readSolicitudId(search);
    if (id) return `${path}?id=${id}`;
  }
  return path;
}
