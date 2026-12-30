/*
 * Columnas de la bandeja de viajes: Cliente | Ruta | Fecha de servicio | Estado | Escolta.
 * La fila completa navega con el ratón y el enlace de Cliente es la entrada del teclado.
 */
import type { MouseEvent, ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { BandejaViajes } from '@/features/viajes/BandejaViajes';
import { BFF_VIAJES, server } from './mswServer';

const navigateSpy = vi.fn();

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-de-prueba' },
    usuario: { id: 'u-1', rol: 'jefe_operativo' },
    logout: vi.fn(),
  }),
}));
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigateSpy,
  Link: ({
    children,
    to,
    params,
    onClick,
    ...props
  }: {
    children: ReactNode;
    to: string;
    params: { id: string };
    onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
    'aria-label'?: string;
  }) => (
    <a
      href={to.replace('$id', params.id)}
      {...props}
      onClick={(e) => {
        e.preventDefault();
        onClick?.(e);
      }}
    >
      {children}
    </a>
  ),
}));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  navigateSpy.mockReset();
});
afterAll(() => server.close());

function servir(items: object[]) {
  server.use(http.get(BFF_VIAJES, () => HttpResponse.json({ items, cursor_siguiente: null })));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(<BandejaViajes />, { wrapper: Wrapper });
}

const COMPLETO = {
  id: 'VJ-1',
  estado: 'EN_TRANSITO',
  origen: 'CDMX',
  cliente: { id: 'CLI-1', nombre: 'Cliente Norte' },
  unidades: [{ id: 'UN-1', economico: 'P-101' }],
  destinos: [{ nombre: 'Monterrey' }, { nombre: 'Laredo' }, { nombre: 'Houston' }],
  // 20:05 UTC es 14:05 en America/Mexico_City (DEC-156 #6 y #7).
  fecha_hora_servicio: '2026-11-30T20:05:00Z',
};

describe('columnas de la bandeja de viajes', () => {
  it('muestra Cliente, Ruta, Fecha de servicio, Estado y Escolta, sin la columna del UUID', async () => {
    servir([COMPLETO]);
    await screen.findByText('Cliente Norte');
    const encabezados = screen.getAllByRole('columnheader').map((c) => c.textContent);
    expect(encabezados).toEqual(['Cliente', 'Ruta', 'Fecha de servicio', 'Estado', 'Escolta']);
    expect(screen.queryByText('VJ-1')).not.toBeInTheDocument();
  });

  it('Ruta muestra el último destino con «+n» y la lista completa en el title', async () => {
    servir([COMPLETO]);
    const ruta = await screen.findByText('CDMX → Houston +2');
    expect(ruta).toHaveAttribute('title', 'CDMX → Monterrey → Laredo → Houston');
  });

  it('con un solo destino no agrega «+n»; sin destinos el destino es «—»', async () => {
    servir([
      { ...COMPLETO, id: 'VJ-2', destinos: [{ nombre: 'Monterrey' }] },
      { id: 'VJ-3', estado: 'APROBADO', origen: 'GDL' },
    ]);
    expect(await screen.findByText('CDMX → Monterrey')).toBeInTheDocument();
    expect(screen.getByText('GDL → —')).toBeInTheDocument();
  });

  it('la fecha va en la zona del panel y, sin fecha, dice «Sin fecha»', async () => {
    servir([
      COMPLETO,
      { id: 'VJ-2', estado: 'APROBADO', origen: 'GDL', fecha_hora_servicio: null },
      { id: 'VJ-3', estado: 'APROBADO', origen: 'MTY' },
    ]);
    expect(await screen.findByText('30 nov 2026, 14:05')).toBeInTheDocument();
    expect(screen.getAllByText('Sin fecha')).toHaveLength(2);
  });
});

describe('fila clicable', () => {
  it('el enlace de Cliente apunta al detalle y su nombre accesible es Cliente y Ruta', async () => {
    servir([COMPLETO]);
    const enlace = await screen.findByRole('link', {
      name: 'Cliente Norte, CDMX → Monterrey → Laredo → Houston',
    });
    expect(enlace).toHaveAttribute('href', '/viajes/VJ-1');
    expect(enlace).toHaveTextContent('Cliente Norte');
  });

  it('clic en la fila navega al detalle', async () => {
    servir([COMPLETO]);
    await userEvent.click(await screen.findByText('CDMX → Houston +2'));
    expect(navigateSpy).toHaveBeenCalledExactlyOnceWith({
      to: '/viajes/$id',
      params: { id: 'VJ-1' },
    });
  });

  it('clic en el enlace no dispara además el clic de la fila', async () => {
    servir([COMPLETO]);
    await userEvent.click(await screen.findByRole('link', { name: /^Cliente Norte/ }));
    expect(navigateSpy).not.toHaveBeenCalled();
  });
});
