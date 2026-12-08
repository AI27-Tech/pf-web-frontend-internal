import { useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';

import { Modal } from '@ai27-tech/ui';
import type { Column, FilterDefinition } from '@ai27-tech/ui';

import { EnlaceAccion } from '@/components/acciones/EnlaceAccion';
import type { Custodio } from '@/lib/contracts/catalogos';

import { CustodioForm } from './CustodioForm';
import { EstadoCatalogo } from './EstadoCatalogo';
import { mensajeErrorCatalogo } from './mensajes';
import { SeccionCatalogo } from './SeccionCatalogo';
import { useGuardarCustodio } from './useCatalogos';

const FILTROS: FilterDefinition[] = [
  {
    key: 'estado',
    label: 'Estado',
    placeholder: 'Todos',
    options: [
      { label: 'Activo', value: 'activo' },
      { label: 'Inactivo', value: 'inactivo' },
    ],
  },
];

export function SeccionCustodios({
  lista,
  escribe,
  alta,
  onAltaCerrada,
  onAviso,
}: {
  readonly lista: UseQueryResult<Custodio[], Error>;
  readonly escribe: boolean;
  /** El botón del encabezado pidió el alta de esta pestaña. */
  readonly alta: boolean;
  readonly onAltaCerrada: () => void;
  readonly onAviso: (texto: string) => void;
}) {
  const guardar = useGuardarCustodio();
  const [edicion, setEdicion] = useState<Custodio | null>(null);
  // El modal sirve a dos orígenes: el botón del encabezado (lta) y el enlace de cada fila.
  const abierto = alta || edicion !== null;

  const editar = (valor: Custodio) => {
    guardar.reset();
    setEdicion(valor);
  };
  const cerrar = () => {
    guardar.reset();
    setEdicion(null);
    onAltaCerrada();
  };

  const columnas: Column<Custodio>[] = [
    { key: 'nombre', header: 'Nombre', accessor: 'nombre' },
    { key: 'telefono', header: 'Teléfono', cell: (c) => c.telefono ?? '—' },
    {
      key: 'estado',
      header: 'Estado',
      cell: (c) => <EstadoCatalogo activo={c.estado === 'activo'} genero="o" />,
    },
    ...(escribe
      ? [
          {
            key: 'acciones',
            header: 'Acciones',
            align: 'right' as const,
            cell: (c: Custodio) => (
              <EnlaceAccion aria-label={`Editar custodio ${c.nombre}`} onClick={() => editar(c)}>
                Editar
              </EnlaceAccion>
            ),
          },
        ]
      : []),
  ];

  return (
    <>
      <SeccionCatalogo<Custodio>
        nombre="Custodios"
        plural="custodios"
        columnas={columnas}
        datos={lista.data}
        cargando={lista.isPending}
        error={lista.error}
        onReintentar={() => void lista.refetch()}
        filtros={FILTROS}
        textoBusqueda={(c) => `${c.nombre} ${c.telefono ?? ''}`}
        placeholderBusqueda="Buscar por nombre o teléfono"
      />
      <Modal open={abierto} onClose={cerrar} title={edicion ? 'Editar custodio' : 'Nuevo custodio'}>
        {abierto && (
          <CustodioForm
            key={edicion ? edicion.id : 'alta'}
            {...(edicion && { custodio: edicion })}
            enviando={guardar.isPending}
            error={guardar.error ? mensajeErrorCatalogo(guardar.error, 'custodio') : null}
            onCancelar={cerrar}
            onGuardar={(datos) =>
              guardar.mutate(datos, {
                onSuccess: () => {
                  cerrar();
                  onAviso('id' in datos ? 'Custodio actualizado.' : 'Custodio creado.');
                },
              })
            }
          />
        )}
      </Modal>
    </>
  );
}
