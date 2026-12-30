import { useMemo, useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';

import { Inline, Modal } from '@ai27-tech/ui';
import type { Column, FilterDefinition } from '@ai27-tech/ui';

import { EnlaceAccion } from '@/components/acciones/EnlaceAccion';
import type { Vehiculo } from '@/lib/contracts/catalogos';

import { EstadoCatalogo } from './EstadoCatalogo';
import { EnlaceMotiveDialog } from './enlaceMotive/EnlaceMotiveDialog';
import { AccionMotive } from './enlaceMotive/AccionMotive';
import { CeldaIdMotive, CeldaMotive } from './enlaceMotive/CeldaMotive';
import { useEnlacesVigentes } from './enlaceMotive/useEnlaceMotive';
import { etiquetaVehiculo, mensajeErrorCatalogo } from './mensajes';
import { SeccionCatalogo } from './SeccionCatalogo';
import { useGuardarVehiculo } from './useCatalogos';
import { VehiculoForm } from './VehiculoForm';

/** Valor del filtro «Enlace»: derivado, no viene del ff. */
type EstadoFiltroEnlace = 'enlazado' | 'sin_enlazar' | 'no_aplica' | '';

/** Vehículo del catálogo con el estado de enlace derivado, solo para filtrar la tabla. */
type VehiculoConEnlace = Vehiculo & { readonly enlace: EstadoFiltroEnlace };

const FILTRO_ENLACE: FilterDefinition = {
  key: 'enlace',
  label: 'Enlace',
  placeholder: 'Todos',
  options: [
    { label: 'Enlazado', value: 'enlazado' },
    { label: 'Sin enlazar', value: 'sin_enlazar' },
  ],
};

const FILTROS: FilterDefinition[] = [
  {
    key: 'tipo',
    label: 'Tipo',
    placeholder: 'Todos',
    options: [
      { label: 'Coche', value: 'coche' },
      { label: 'Moto', value: 'moto' },
    ],
  },
  {
    key: 'estado',
    label: 'Estado',
    placeholder: 'Todos',
    options: [
      { label: 'Activa', value: 'activa' },
      { label: 'Inactiva', value: 'inactiva' },
    ],
  },
];

export function SeccionVehiculos({
  lista,
  escribe,
  enlaza,
  alta,
  onAltaCerrada,
  onAviso,
}: {
  readonly lista: UseQueryResult<Vehiculo[], Error>;
  readonly escribe: boolean;
  /** Puede enlazar vehículos de Motive (`catalogos.enlazarMotive`), independiente de `escribe`. */
  readonly enlaza: boolean;
  /** El botón del encabezado pidió el alta de esta pestaña. */
  readonly alta: boolean;
  readonly onAltaCerrada: () => void;
  readonly onAviso: (texto: string) => void;
}) {
  const guardar = useGuardarVehiculo();
  const [edicion, setEdicion] = useState<Vehiculo | null>(null);
  const [enlaceMotive, setEnlaceMotive] = useState<Vehiculo | null>(null);
  // Enlace vigente de cada vehículo para la columna «Motive»; sin la capacidad no se pide.
  const vigentes = useEnlacesVigentes();
  const enlacePorVehiculo = useMemo(
    () => new Map((vigentes.data ?? []).map((e) => [e.vehiculo_id, e])),
    [vigentes.data],
  );
  // Con la lista de enlaces cortada en el tope (DEC-173 #5) no se sabe el estado de todos: «Sin dato».
  const sinDatoEnlace = vigentes.isError || vigentes.parcial;
  // Mientras carga o si no hay datos completos, el filtro no puede distinguir enlazados de pendientes.
  const filtroEnlaceDisponible = !vigentes.isPending && !sinDatoEnlace;
  // Estado de enlace derivado para el filtro «Enlace»; vacío si todavía no se conoce.
  const datos = useMemo<VehiculoConEnlace[] | undefined>(
    () =>
      lista.data?.map((v) => {
        let enlace: EstadoFiltroEnlace = '';
        if (v.estado !== 'activa') enlace = 'no_aplica';
        else if (vigentes.data && !sinDatoEnlace)
          enlace = enlacePorVehiculo.has(v.id) ? 'enlazado' : 'sin_enlazar';
        return { ...v, enlace };
      }),
    [lista.data, vigentes.data, sinDatoEnlace, enlacePorVehiculo],
  );
  // El modal sirve a dos orígenes: el botón del encabezado (lta) y el enlace de cada fila.
  const abierto = alta || edicion !== null;

  const editar = (valor: Vehiculo) => {
    guardar.reset();
    setEdicion(valor);
  };
  const cerrar = () => {
    guardar.reset();
    setEdicion(null);
    onAltaCerrada();
  };

  // La fila de la tabla lleva enlace; al abrir un modal se usa el vehículo original del ff.
  const original = (v: Vehiculo): Vehiculo => lista.data?.find((x) => x.id === v.id) ?? v;
  const columnas: Column<VehiculoConEnlace>[] = [
    { key: 'economico', header: 'Económico', cell: (v) => v.economico ?? '—' },
    { key: 'placas', header: 'Placas', cell: (v) => v.placas ?? '—' },
    { key: 'tipo', header: 'Tipo', cell: (v) => (v.tipo === 'moto' ? 'Moto' : 'Coche') },
    {
      key: 'estado',
      header: 'Estado',
      cell: (v) => <EstadoCatalogo activo={v.estado === 'activa'} genero="a" />,
    },
    ...(enlaza
      ? [
          {
            key: 'motive',
            header: 'Motive',
            cell: (v: Vehiculo) => (
              <CeldaMotive
                vehiculo={v}
                enlace={enlacePorVehiculo.get(v.id)}
                cargando={vigentes.isPending}
                error={sinDatoEnlace}
              />
            ),
          },
          {
            key: 'motive-id',
            header: 'ID en Motive',
            cell: (v: Vehiculo) => (
              <CeldaIdMotive
                vehiculo={v}
                enlace={enlacePorVehiculo.get(v.id)}
                cargando={vigentes.isPending}
              />
            ),
          },
        ]
      : []),
    ...(escribe || enlaza
      ? [
          {
            key: 'acciones',
            header: 'Acciones',
            align: 'right' as const,
            cell: (v: Vehiculo) => (
              <Inline gap={3} align="center" justify="end">
                {enlaza && !vigentes.isPending && !sinDatoEnlace && (
                  <AccionMotive
                    vehiculo={v}
                    enlazado={enlacePorVehiculo.has(v.id)}
                    onAbrir={(vehiculo) => setEnlaceMotive(original(vehiculo))}
                  />
                )}
                {escribe && (
                  <EnlaceAccion
                    aria-label={`Editar vehículo ${etiquetaVehiculo(v)}`}
                    onClick={() => editar(original(v))}
                  >
                    Editar
                  </EnlaceAccion>
                )}
              </Inline>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <SeccionCatalogo<VehiculoConEnlace>
        nombre="Vehículos"
        plural="vehículos"
        columnas={columnas}
        datos={datos}
        cargando={lista.isPending}
        error={lista.error}
        onReintentar={() => void lista.refetch()}
        filtros={enlaza && filtroEnlaceDisponible ? [...FILTROS, FILTRO_ENLACE] : FILTROS}
        textoBusqueda={(v) => `${v.economico ?? ''} ${v.placas ?? ''}`}
        placeholderBusqueda="Buscar por económico o placas"
      />
      <EnlaceMotiveDialog
        vehiculo={enlaceMotive}
        onCerrar={() => setEnlaceMotive(null)}
        onAviso={onAviso}
      />
      <Modal open={abierto} onClose={cerrar} title={edicion ? 'Editar vehículo' : 'Nuevo vehículo'}>
        {abierto && (
          <VehiculoForm
            key={edicion ? edicion.id : 'alta'}
            {...(edicion && { vehiculo: edicion })}
            enviando={guardar.isPending}
            error={guardar.error ? mensajeErrorCatalogo(guardar.error, 'vehiculo') : null}
            onCancelar={cerrar}
            onGuardar={(datos) =>
              guardar.mutate(datos, {
                onSuccess: () => {
                  cerrar();
                  onAviso('id' in datos ? 'Vehículo actualizado.' : 'Vehículo creado.');
                },
              })
            }
          />
        )}
      </Modal>
    </>
  );
}
