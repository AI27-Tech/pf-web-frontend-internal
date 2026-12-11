import { describe, expect, it } from 'vitest';
import { configMapaBase } from '../../src/features/viajes/posiciones/configMapaBase';

describe('configMapaBase', () => {
  it('por defecto usa el WMS en caché del INEGI con su atribución', () => {
    const c = configMapaBase({});
    expect(c.tipo).toBe('wms');
    expect(c.url).toBe('https://gaia.inegi.org.mx/mdmCache/service/wms');
    expect(c.capa).toBe('MapaBaseTopograficov61_sinsombreado');
    expect(c.formato).toBe('image/jpeg');
    expect(c.atribucion).toContain('Fuente:');
    expect(c.atribucion).toContain('INEGI');
    expect(c.atribucion).toContain('terminos_info.pdf');
  });

  it('las variables sustituyen el origen y la atribución; los vacíos se ignoran', () => {
    const c = configMapaBase({
      VITE_MAPA_BASE_URL: 'https://mapas.ejemplo/wms',
      VITE_MAPA_BASE_CAPA: 'otra',
      VITE_MAPA_BASE_ATRIBUCION: 'Propia',
    });
    expect(c).toMatchObject({
      url: 'https://mapas.ejemplo/wms',
      capa: 'otra',
      atribucion: 'Propia',
    });
    expect(configMapaBase({ VITE_MAPA_BASE_URL: '  ' }).url).toContain('gaia.inegi.org.mx');
  });

  it('xyz usa OpenStreetMap con su atribución y un tipo desconocido cae en wms', () => {
    const c = configMapaBase({ VITE_MAPA_BASE_TIPO: 'xyz' });
    expect(c.url).toBe('https://tile.openstreetmap.org/{z}/{x}/{y}.png');
    expect(c.atribucion).toContain('OpenStreetMap');
    expect(configMapaBase({ VITE_MAPA_BASE_TIPO: 'raro' }).tipo).toBe('wms');
  });
});
