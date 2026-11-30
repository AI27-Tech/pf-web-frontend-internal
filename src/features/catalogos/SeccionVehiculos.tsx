import { useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';

import { Modal } from '@ai27-tech/ui';
import type { Column, FilterDefinition } from '@ai27-tech/ui';

import { EnlaceAccion } from '@/components/acciones/EnlaceAccion';
import type { Vehiculo } from '@/lib/contracts/catalogos';

import { EstadoCatalogo } from './EstadoCatalogo';
import { etiquetaVehiculo, mensajeErrorCatalogo } from './mensajes';
import { SeccionCatalogo } from './SeccionCatalogo';
import { useGuardarVehiculo } from './useCatalogos';
import { VehiculoForm } from './VehiculoForm';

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
  alta,
  onAltaCerrada,
  onAviso,
}: {
  readonly lista: UseQueryResult<Vehiculo[], Error>;
  readonly escribe: boolean;
  /** El botón del encabezado pidió el alta de esta pestaña. */
  readonly alta: boolean;
  readonly onAltaCerrada: () => void;
  readonly onAviso: (texto: string) => void;
}) {
  const guardar = useGuardarVehiculo();
  const [edicion, setEdicion] = useState<Vehiculo | null>(null);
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

  const columnas: Column<Vehiculo>[] = [
    { key: 'economico', header: 'Económico', cell: (v) => v.economico ?? '—' },
    { key: 'placas', header: 'Placas', cell: (v) => v.placas ?? '—' },
    { key: 'tipo', header: 'Tipo', cell: (v) => (v.tipo === 'moto' ? 'Moto' : 'Coche') },
    {
      key: 'estado',
      header: 'Estado',
      cell: (v) => <EstadoCatalogo activo={v.estado === 'activa'} genero="a" />,
    },
    ...(escribe
      ? [
          {
            key: 'acciones',
            header: 'Acciones',
            align: 'right' as const,
            cell: (v: Vehiculo) => (
              <EnlaceAccion
                aria-label={`Editar vehículo ${etiquetaVehiculo(v)}`}
                onClick={() => editar(v)}
              >
                Editar
              </EnlaceAccion>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <SeccionCatalogo<Vehiculo>
        nombre="Vehículos"
        plural="vehículos"
        columnas={columnas}
        datos={lista.data}
        cargando={lista.isPending}
        error={lista.error}
        onReintentar={() => void lista.refetch()}
        filtros={FILTROS}
        textoBusqueda={(v) => `${v.economico ?? ''} ${v.placas ?? ''}`}
        placeholderBusqueda="Buscar por económico o placas"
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
