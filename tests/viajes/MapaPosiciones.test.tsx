import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import MapaPosiciones, { type MarcaUnidad } from '@/features/viajes/posiciones/MapaPosiciones';

const leaflet = vi.hoisted(() => {
  const capas: { addTo: ReturnType<typeof vi.fn>; remove: ReturnType<typeof vi.fn> }[] = [];
  const setView = vi.fn();
  const fitBounds = vi.fn();
  const removeMap = vi.fn();
  const mapa = { setView, fitBounds, remove: removeMap };
  setView.mockReturnValue(mapa);
  const wmsLayer = { addTo: vi.fn() };
  const xyzLayer = { addTo: vi.fn() };

  return {
    capas,
    setView,
    fitBounds,
    removeMap,
    map: vi.fn(() => mapa),
    wms: vi.fn(() => wmsLayer),
    xyz: vi.fn(() => xyzLayer),
    layerGroup: vi.fn(() => {
      const capa = { addTo: vi.fn(), remove: vi.fn() };
      capa.addTo.mockReturnValue(capa);
      capas.push(capa);
      return capa;
    }),
    // El marcador real trae `on` (clic); el control de zoom se coloca con `L.control.zoom`.
    marker: vi.fn(() => ({ on: vi.fn() })),
    control: { zoom: vi.fn(() => ({ addTo: vi.fn() })) },
    divIcon: vi.fn(),
    latLngBounds: vi.fn(() => ({ getCenter: vi.fn(() => [19.43, -99.13]) })),
  };
});

vi.mock('leaflet', () => ({
  default: {
    map: leaflet.map,
    tileLayer: Object.assign(leaflet.xyz, { wms: leaflet.wms }),
    layerGroup: leaflet.layerGroup,
    marker: leaflet.marker,
    control: leaflet.control,
    divIcon: leaflet.divIcon,
    latLngBounds: leaflet.latLngBounds,
  },
}));

const A: MarcaUnidad = { unidadId: 'UN-1', etiqueta: 'ECO-1', lat: 19.4, lon: -99.1 };
const B: MarcaUnidad = { unidadId: 'UN-2', etiqueta: 'ECO-2', lat: 19.5, lon: -99.2 };
const C: MarcaUnidad = { unidadId: 'UN-3', etiqueta: 'ECO-3', lat: 19.6, lon: -99.3 };

// El mapa base sale de `import.meta.env`: sin esto, un `.env.local` cambiaría el resultado.
const VARIABLES_MAPA_BASE = ['TIPO', 'URL', 'CAPA', 'ATRIBUCION'].map((v) => `VITE_MAPA_BASE_${v}`);
afterEach(() => {
  vi.unstubAllEnvs();
});
beforeEach(() => {
  for (const variable of VARIABLES_MAPA_BASE) vi.stubEnv(variable, undefined);
  leaflet.capas.length = 0;
  leaflet.setView.mockClear();
  leaflet.fitBounds.mockClear();
  leaflet.removeMap.mockClear();
  leaflet.map.mockClear();
  leaflet.wms.mockClear();
  leaflet.xyz.mockClear();
  leaflet.layerGroup.mockClear();
  leaflet.marker.mockClear();
  leaflet.divIcon.mockClear();
  leaflet.latLngBounds.mockClear();
});

describe('MapaPosiciones', () => {
  it('pinta marcadores y atribución, actualiza coordenadas sin reencuadrar y limpia al desmontar', () => {
    const vista = render(<MapaPosiciones marcas={[A, B]} />);

    expect(leaflet.map).toHaveBeenCalledTimes(1);
    expect(leaflet.wms).toHaveBeenCalledWith(
      'https://gaia.inegi.org.mx/mdmCache/service/wms',
      expect.objectContaining({ attribution: expect.stringContaining('INEGI') }),
    );
    expect(leaflet.marker).toHaveBeenCalledWith(
      [A.lat, A.lon],
      expect.objectContaining({ title: 'Unidad ECO-1' }),
    );
    expect(leaflet.marker).toHaveBeenCalledWith(
      [B.lat, B.lon],
      expect.objectContaining({ title: 'Unidad ECO-2' }),
    );
    expect(leaflet.fitBounds).toHaveBeenCalledTimes(1);
    const capaInicial = leaflet.capas[0];

    vista.rerender(
      <MapaPosiciones
        marcas={[
          { ...A, lat: 20 },
          { ...B, lat: 21 },
        ]}
      />,
    );

    expect(leaflet.marker).toHaveBeenCalledWith(
      [20, A.lon],
      expect.objectContaining({ title: 'Unidad ECO-1' }),
    );
    expect(leaflet.fitBounds).toHaveBeenCalledTimes(1);
    expect(capaInicial?.remove).toHaveBeenCalledTimes(1);

    vista.rerender(<MapaPosiciones marcas={[A, B, C]} />);
    expect(leaflet.fitBounds).toHaveBeenCalledTimes(2);

    vista.unmount();
    expect(leaflet.removeMap).toHaveBeenCalledTimes(1);
  });

  it('etiqueta las marcas como «Última posición conocida» sin reencuadrar', () => {
    const vista = render(<MapaPosiciones marcas={[A, B]} />);
    expect(leaflet.fitBounds).toHaveBeenCalledTimes(1);

    vista.rerender(
      <MapaPosiciones
        marcas={[
          { ...A, ultimaConocida: true },
          { ...B, ultimaConocida: true },
        ]}
      />,
    );

    expect(leaflet.marker).toHaveBeenCalledWith(
      [A.lat, A.lon],
      expect.objectContaining({ title: 'Unidad ECO-1 (última posición conocida)' }),
    );
    expect(leaflet.divIcon).toHaveBeenLastCalledWith(
      expect.objectContaining({ html: expect.stringContaining('Última posición conocida') }),
    );
    expect(leaflet.fitBounds).toHaveBeenCalledTimes(1);
  });

  it('la ficha en línea pinta la nota debajo, escapada', () => {
    render(
      <MapaPosiciones
        marcas={[
          {
            ...A,
            secciones: [
              {
                titulo: '',
                enLinea: true,
                nota: 'Av. Insurgentes <Sur> 100',
                filas: [{ etiqueta: '', valor: 'VJ-1' }],
              },
            ],
          },
        ]}
      />,
    );
    expect(leaflet.divIcon).toHaveBeenLastCalledWith(
      expect.objectContaining({ html: expect.stringContaining('Av. Insurgentes &lt;Sur&gt; 100') }),
    );
  });
  it('usa setView para una sola unidad y vuelve a encuadrar si cambia la escolta', () => {
    const vista = render(<MapaPosiciones marcas={[A]} />);

    expect(leaflet.setView).toHaveBeenCalledWith([19.43, -99.13], 15, { animate: false });
    expect(leaflet.fitBounds).not.toHaveBeenCalled();

    vista.rerender(<MapaPosiciones marcas={[A, B]} />);
    expect(leaflet.fitBounds).toHaveBeenCalledTimes(1);
  });
});
