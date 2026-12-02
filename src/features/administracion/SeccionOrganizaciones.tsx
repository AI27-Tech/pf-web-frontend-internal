import { useMemo, useState } from 'react';
import { Building2, SearchX } from 'lucide-react';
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
  type FilterValues,
} from '@ai27-tech/ui';

import { EnlaceAccion } from '@/components/acciones/EnlaceAccion';
import { BloqueError } from '@/components/feedback/BloqueError';
import type { Organizacion } from '@/lib/contracts/administracion';

import { avisoDeEstado, estadoConsulta } from './estadoConsulta';
import { DesactivarOrganizacionDialog } from './DesactivarOrganizacionDialog';
import { OrganizacionFormDialog } from './OrganizacionFormDialog';
import { TEXTOS_ADMINISTRACION as TEXTOS } from './mensajes';
import { useInvalidarAdministracion, useOrganizaciones } from './consultasAdministracion';
import type { EnvioUnico } from './useEnvioUnico';

interface SeccionOrganizacionesProps {
  readonly envio: EnvioUnico;
  readonly onAviso: (texto: string, tipo: 'exito' | 'error') => void;
  /** El alta se abre desde el botón del encabezado de la pantalla: su estado vive arriba. */
  readonly crearAbierto: boolean;
  /** Pide abrir el alta (la acción del estado vacío). */
  readonly onCrear: () => void;
  readonly onCerrarCrear: () => void;
}

type DialogoOrganizacion =
  | { readonly tipo: 'editar'; readonly organizacion: Organizacion }
  | { readonly tipo: 'desactivar'; readonly organizacion: Organizacion }
  | null;

const TAMANOS_DE_PAGINA = [10, 25, 50];

/** Sin acentos y en minúsculas, para que "bajio" encuentre "Bajío". */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Lista plana de organizaciones de Cliente (R9). El tenant es solo lectura. No hay
 * organización padre ni reactivar: desactivar es terminal (PA-8), así que una
 * desactivada no ofrece «Editar». La lista llega
 * completa del `bff`, así que la búsqueda, el filtro y la paginación se resuelven aquí.
 */
export function SeccionOrganizaciones({
  envio,
  onAviso,
  crearAbierto,
  onCrear,
  onCerrarCrear,
}: SeccionOrganizacionesProps) {
  const consulta = useOrganizaciones();
  const invalidar = useInvalidarAdministracion();
  const [dialogo, setDialogo] = useState<DialogoOrganizacion>(null);
  const [busqueda, setBusqueda] = useState('');
  const [valores, setValores] = useState<FilterValues>({});
  const [pagina, setPagina] = useState(1);
  const [tamano, setTamano] = useState(TAMANOS_DE_PAGINA[0] ?? 10);

  const estado = estadoConsulta(
    {
      isLoading: consulta.isLoading,
      isError: consulta.isError,
      error: consulta.error,
      data: consulta.data,
    },
    (datos) => datos.length === 0,
  );
  const aviso = avisoDeEstado(estado.estado);

  const todas = useMemo(() => consulta.data ?? [], [consulta.data]);
  const filtradas = useMemo(() => {
    const termino = normalizar(busqueda.trim());
    return todas.filter((fila) => {
      if (valores.estado === 'activa' && !fila.activa) return false;
      if (valores.estado === 'inactiva' && fila.activa) return false;
      if (!termino) return true;
      return normalizar(`${fila.nombre} ${fila.correo ?? ''} ${fila.telefono ?? ''}`).includes(
        termino,
      );
    });
  }, [todas, busqueda, valores]);

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / tamano));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtradas.slice((paginaActual - 1) * tamano, paginaActual * tamano);
  const hayFiltros = busqueda.trim() !== '' || Boolean(valores.estado);
  const limpiar = () => {
    setBusqueda('');
    setValores({});
    setPagina(1);
  };

  const columnas: Column<Organizacion>[] = [
    { key: 'nombre', header: TEXTOS.columnaNombre, cell: (fila) => fila.nombre },
    { key: 'correo', header: TEXTOS.columnaCorreo, cell: (fila) => fila.correo ?? TEXTOS.sinDato },
    {
      key: 'telefono',
      header: TEXTOS.columnaTelefono,
      cell: (fila) => fila.telefono ?? TEXTOS.sinDato,
    },
    { key: 'tenant', header: TEXTOS.columnaTenant, cell: (fila) => fila.id },
    {
      key: 'usuarios',
      header: TEXTOS.columnaUsuariosActivos,
      cell: (fila) => fila.usuariosActivos,
    },
    {
      key: 'estado',
      header: TEXTOS.columnaEstado,
      cell: (fila) => (
        <Badge variant={fila.activa ? 'secure' : 'neutral'} dot>
          {fila.activa ? TEXTOS.activo : TEXTOS.inactivo}
        </Badge>
      ),
    },
    {
      key: 'acciones',
      header: TEXTOS.columnaAcciones,
      align: 'right',
      // Una organización desactivada no se edita: `actualizarOrganizacion` responde 409
      // `organizacion_desactivada` y la desactivación es terminal (DEC-139 #4).
      cell: (fila) =>
        fila.activa ? (
          <EnlaceAccion
            aria-label={`${TEXTOS.editar} ${fila.nombre}`}
            onClick={() => setDialogo({ tipo: 'editar', organizacion: fila })}
          >
            {TEXTOS.editar}
          </EnlaceAccion>
        ) : null,
    },
  ];

  const cerrar = () => setDialogo(null);
  const editando = dialogo?.tipo === 'editar' ? dialogo.organizacion : undefined;
  const desactivando = dialogo?.tipo === 'desactivar' ? dialogo.organizacion : undefined;

  const vacio =
    estado.estado !== 'vacio' && todas.length === 0 ? (
      <></>
    ) : todas.length === 0 ? (
      <EmptyState
        size="sm"
        icon={<Building2 aria-hidden />}
        title={TEXTOS.organizacionesVaciasTitulo}
        description={TEXTOS.organizacionesVaciasDescripcion}
        action={
          <Button variant="primary" onClick={onCrear}>
            {TEXTOS.nuevaOrganizacion}
          </Button>
        }
      />
    ) : (
      <EmptyState
        size="sm"
        icon={<SearchX aria-hidden />}
        title={TEXTOS.sinResultadosTitulo}
        description={TEXTOS.sinResultadosDescripcion}
      />
    );

  return (
    <Section
      title={
        <span
          id="administracion-seccion-organizaciones"
          tabIndex={-1}
          role="heading"
          aria-level={2}
        >
          {TEXTOS.organizacionesTitulo}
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
          searchValue={busqueda}
          onSearchChange={(valor) => {
            setBusqueda(valor);
            setPagina(1);
          }}
          searchPlaceholder={TEXTOS.buscarOrganizacion}
          filters={[
            {
              key: 'estado',
              label: TEXTOS.columnaEstado,
              placeholder: TEXTOS.todosLosEstados,
              options: [
                { value: 'activa', label: TEXTOS.activo },
                { value: 'inactiva', label: TEXTOS.inactivo },
              ],
            },
          ]}
          filterValues={{ estado: valores.estado ?? '' }}
          onFilterChange={(clave, valor) => {
            setValores((previos) => ({ ...previos, [clave]: valor }));
            setPagina(1);
          }}
          onClear={limpiar}
          showClear={hayFiltros}
        />

        <Table<Organizacion>
          columns={columnas}
          data={visibles}
          rowKey={(fila) => fila.id}
          loading={estado.estado === 'cargando'}
          emptyState={vacio}
          aria-label={TEXTOS.organizacionesTitulo}
        />

        {filtradas.length > (TAMANOS_DE_PAGINA[0] ?? 10) && (
          <Pagination
            page={paginaActual}
            pageSize={tamano}
            total={filtradas.length}
            onPageChange={setPagina}
            onPageSizeChange={(nuevo) => {
              setTamano(nuevo);
              setPagina(1);
            }}
            pageSizeOptions={TAMANOS_DE_PAGINA}
            showInfo={false}
          />
        )}

        <OrganizacionFormDialog
          abierto={crearAbierto || editando !== undefined}
          onCerrar={editando ? cerrar : onCerrarCrear}
          {...(editando ? { organizacion: editando } : {})}
          {...(editando?.activa
            ? { onDesactivar: () => setDialogo({ tipo: 'desactivar', organizacion: editando }) }
            : {})}
          envio={envio}
          onGuardada={(mensaje) => {
            onAviso(mensaje, 'exito');
            void invalidar();
          }}
        />
        {desactivando && (
          <DesactivarOrganizacionDialog
            abierto={dialogo?.tipo === 'desactivar'}
            onCerrar={cerrar}
            organizacion={desactivando}
            envio={envio}
            onCompletado={(mensaje) => onAviso(mensaje, 'exito')}
          />
        )}
      </Stack>
    </Section>
  );
}
