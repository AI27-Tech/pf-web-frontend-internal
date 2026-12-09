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
                error={vigentes.isError}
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
                {enlaza && !vigentes.isPending && !vigentes.isError && (
                  <AccionMotive
                    vehiculo={v}
                    enlazado={enlacePorVehiculo.has(v.id)}
                    onAbrir={setEnlaceMotive}
                  />
                )}
                {escribe && (
                  <EnlaceAccion
                    aria-label={`Editar vehículo ${etiquetaVehiculo(v)}`}
                    onClick={() => editar(v)}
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
