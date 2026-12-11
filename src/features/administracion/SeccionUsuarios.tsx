import { useDeferredValue, useReducer, useState } from 'react';
import { SearchX, Users } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  FilterBar,
  Pagination,
  Section,
  Stack,
  Table,
  type Column,
} from '@ai27-tech/ui';
import type { Rol } from '@ai27-tech/contracts/roles';

import { BloqueError } from '@/components/feedback/BloqueError';
import type { UsuarioResumen } from '@/lib/contracts/administracion';
import { OPCIONES_ROL } from '@/lib/contracts/administracion';

import { avisoDeEstado, estadoConsulta } from './estadoConsulta';
import { etiquetaIdentificador, etiquetaUsuario } from './etiquetas';
import { ETIQUETAS_ROL } from '@/lib/etiquetasRol';
import { TEXTOS_ADMINISTRACION as TEXTOS } from './mensajes';
import { cursorDePagina, PAGINACION_INICIAL, reducirPaginacion } from './paginacionCursor';
import { useUsuarios } from './consultasAdministracion';

/**
 * La `Pagination` de la librería deriva las páginas de `pageSize` y `total`. El `bff` pagina por
 * cursor y no da el total: este tamaño es un espejo que solo sirve para posicionar el control. La
 * verdad de "hay más" la da `cursorSiguiente`. Si el `bff` publica su tamaño de página, leerlo de ahí.
 */
const TAMANO_PAGINA = 10;

interface SeccionUsuariosProps {
  readonly onAbrirUsuario: (id: string) => void;
  readonly onNuevoUsuario: () => void;
}

const COLUMNAS: Column<UsuarioResumen>[] = [
  { key: 'nombre', header: TEXTOS.columnaNombre, cell: (fila) => etiquetaUsuario(fila) },
  {
    key: 'identificador',
    header: TEXTOS.columnaIdentificador,
    cell: (fila) => etiquetaIdentificador(fila),
  },
  {
    key: 'rol',
    header: TEXTOS.columnaRol,
    cell: (fila) => (fila.rol ? ETIQUETAS_ROL[fila.rol] : TEXTOS.sinRol),
  },
  {
    key: 'organizacion',
    header: TEXTOS.columnaOrganizacion,
    cell: (fila) => fila.organizacion?.nombre ?? '—',
  },
  {
    key: 'estado',
    header: TEXTOS.columnaEstado,
    cell: (fila) => (
      <Badge variant={fila.activo ? 'secure' : 'neutral'} dot>
        {fila.activo ? TEXTOS.activo : TEXTOS.inactivo}
      </Badge>
    ),
  },
];

/**
 * Listado de usuarios con búsqueda, filtro por rol y paginación por cursor. Muestra
 * en el orden que recibe del `bff`. La tabla de la librería lleva el estado de carga
 * y el de vacío; los avisos de error, acceso y datos viejos van en una tarjeta.
 */
export function SeccionUsuarios({ onAbrirUsuario, onNuevoUsuario }: SeccionUsuariosProps) {
  const [texto, setTexto] = useState('');
  const [rol, setRol] = useState<string>('');
  const [paginacion, despachar] = useReducer(reducirPaginacion, PAGINACION_INICIAL);
  // React aplaza el valor mientras el usuario escribe: la búsqueda no lanza una consulta por tecla.
  const textoAplazado = useDeferredValue(texto);

  const consulta = useUsuarios({
    ...(textoAplazado.trim() ? { texto: textoAplazado.trim() } : {}),
    ...(rol ? { rol: rol as Rol } : {}),
    ...(cursorDePagina(paginacion) ? { cursor: cursorDePagina(paginacion) } : {}),
  });

  const estado = estadoConsulta(
    {
      isLoading: consulta.isLoading,
      isError: consulta.isError,
      error: consulta.error,
      data: consulta.data,
    },
    (datos) => datos.items.length === 0,
  );
  const aviso = avisoDeEstado(estado.estado);
  const hayFiltros = textoAplazado.trim() !== '' || rol !== '';
  const reiniciar = () => despachar({ tipo: 'reiniciar' });
  const pagina = paginacion.pagina + 1;
  const cursorSiguiente = consulta.data?.cursorSiguiente ?? null;
  const enPagina = consulta.data?.items.length ?? 0;
  // Con página siguiente, el total fuerza al control a ofrecerla; sin ella, la actual es la última.
  const total = cursorSiguiente
    ? pagina * TAMANO_PAGINA + 1
    : consulta.data
      ? (pagina - 1) * TAMANO_PAGINA + enPagina
      : pagina * TAMANO_PAGINA; // mientras carga la página, el control no cambia de forma
  const irAPagina = (destino: number) => {
    if (destino === pagina + 1) {
      if (cursorSiguiente) despachar({ tipo: 'siguiente', cursorSiguiente });
    } else {
      despachar({ tipo: 'ir', pagina: destino - 1 });
    }
  };

  return (
    <Section
      title={
        <span id="administracion-seccion-usuarios" tabIndex={-1} role="heading" aria-level={2}>
          {TEXTOS.usuariosTitulo}
        </span>
      }
    >
      <Stack gap={3}>
        {aviso && estado.estado === 'error' && (
          <BloqueError mensaje={aviso.texto} onReintentar={() => void consulta.refetch()} />
        )}
        {aviso && estado.estado !== 'error' && (
          <Alert variant={aviso.alerta ? 'danger' : 'info'}>{aviso.texto}</Alert>
        )}

        <FilterBar
          searchValue={texto}
          onSearchChange={(valor) => {
            setTexto(valor);
            reiniciar();
          }}
          searchPlaceholder={TEXTOS.buscarUsuario}
          filters={[
            {
              key: 'rol',
              label: TEXTOS.columnaRol,
              placeholder: TEXTOS.todosLosRoles,
              options: OPCIONES_ROL.map((opcion) => ({
                value: opcion,
                label: ETIQUETAS_ROL[opcion],
              })),
            },
          ]}
          filterValues={{ rol }}
          onFilterChange={(clave, valor) => {
            if (clave === 'rol') setRol(valor);
            reiniciar();
          }}
          onClear={() => {
            setTexto('');
            setRol('');
            reiniciar();
          }}
          showClear={hayFiltros}
        />

        <Table<UsuarioResumen>
          columns={COLUMNAS}
          data={[...(consulta.data?.items ?? [])]}
          rowKey={(fila) => fila.id}
          onRowClick={(fila) => onAbrirUsuario(fila.id)}
          loading={estado.estado === 'cargando'}
          emptyState={
            estado.estado !== 'vacio' ? (
              <></>
            ) : hayFiltros ? (
              <EmptyState
                size="sm"
                icon={<SearchX aria-hidden />}
                title={TEXTOS.sinResultadosTitulo}
                description={TEXTOS.sinResultadosDescripcion}
              />
            ) : (
              <EmptyState
                size="sm"
                icon={<Users aria-hidden />}
                title={TEXTOS.usuariosVaciosTitulo}
                description={TEXTOS.usuariosVaciosDescripcion}
                action={
                  <Button variant="primary" onClick={onNuevoUsuario}>
                    {TEXTOS.nuevoUsuario}
                  </Button>
                }
              />
            )
          }
          aria-label={TEXTOS.usuariosTitulo}
        />
        {(pagina > 1 || cursorSiguiente) && (
          <Pagination
            page={pagina}
            pageSize={TAMANO_PAGINA}
            total={total}
            showInfo={false}
            onPageChange={irAPagina}
          />
        )}
      </Stack>
    </Section>
  );
}
