// BRECHA-UI: la librería no tiene RadioGroup que se integre con FormField (BRECHAS-UI #8).
/*
 * Alta y edición de un vehículo de la flota de AI27 (adelanto de E8-T16).
 *
 * Campos del contrato (tracer.39): tipo coche/moto, económico, placas y estado
 * activa/inactiva. Sin cliente: la flota es de AI27 (DEC-143). La edición envía
 * solo lo que cambió; el servidor crea la versión siguiente.
 *
 * Solo componentes de la librería: el tipo es un `FormField` con su grupo de radios, y su
 * error se muestra con la propia `error` del campo al intentar guardar sin elegirlo.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';

import {
  Alert,
  Button,
  Form,
  FormActions,
  FormField,
  FormRow,
  Inline,
  Input,
  Radio,
  Switch,
} from '@ai27-tech/ui';

import type { Vehiculo, VehiculoCambios, VehiculoEntrada } from '@/lib/contracts/catalogos';

import { validarVehiculo } from './validaciones';

type TipoVehiculo = VehiculoEntrada['tipo'];

export interface VehiculoFormProps {
  /** Vehículo a editar; sin él, el formulario es de alta. */
  readonly vehiculo?: Vehiculo;
  readonly enviando: boolean;
  readonly error: string | null;
  readonly onGuardar: (
    datos: { id: string; cambios: VehiculoCambios } | { entrada: VehiculoEntrada },
  ) => void;
  readonly onCancelar: () => void;
}

/**
 * Grupo de radios para meter en un FormField. El campo le inyecta id, invalid y
 * ria-describedby; aquí se usan el primero y el último (la ayuda y el error quedan ligados
 * al grupo) y invalid se descarta, porque un div no lo admite. La librería no trae
 * RadioGroup (BRECHAS-UI #8).
 */
function GrupoRadios({
  id,
  'aria-describedby': describedBy,
  children,
}: {
  id?: string;
  'aria-describedby'?: string;
  invalid?: boolean;
  children: ReactNode;
}) {
  return (
    <Inline
      id={id}
      gap={4}
      align="stretch"
      wrap={false}
      role="radiogroup"
      aria-label="Tipo de vehículo"
      aria-describedby={describedBy}
    >
      {children}
    </Inline>
  );
}

export function VehiculoForm({
  vehiculo,
  enviando,
  error,
  onGuardar,
  onCancelar,
}: VehiculoFormProps) {
  const [tipo, setTipo] = useState<TipoVehiculo | undefined>(vehiculo?.tipo);
  const [economico, setEconomico] = useState(vehiculo?.economico ?? '');
  const [placas, setPlacas] = useState(vehiculo?.placas ?? '');
  const [activa, setActiva] = useState((vehiculo?.estado ?? 'activa') === 'activa');
  // El error del tipo aparece al intentar guardar, no antes: así el botón nunca queda gris sin
  // decir por qué.
  const [intentoGuardar, setIntentoGuardar] = useState(false);
  const primerRadio = useRef<HTMLInputElement>(null);

  // En el alta, el foco empieza en el tipo: es lo único obligatorio. Se difiere un cuadro porque
  // el Modal coloca su propio foco al abrirse, después de montar a sus hijos.
  useEffect(() => {
    if (vehiculo) return;
    const cuadro = requestAnimationFrame(() => primerRadio.current?.focus());
    return () => cancelAnimationFrame(cuadro);
  }, [vehiculo]);

  const estado = activa ? 'activa' : 'inactiva';
  const cambios: VehiculoCambios = vehiculo
    ? {
        ...(tipo !== undefined && tipo !== vehiculo.tipo && { tipo }),
        ...(economico.trim() !== (vehiculo.economico ?? '') && { economico: economico.trim() }),
        ...(placas.trim() !== (vehiculo.placas ?? '') && { placas: placas.trim() }),
        ...(estado !== vehiculo.estado && { estado }),
      }
    : {};
  const sinCambios = vehiculo !== undefined && Object.keys(cambios).length === 0;
  const bloqueado = enviando || sinCambios;
  const errorTipo = intentoGuardar ? validarVehiculo({ tipo }).tipo : undefined;

  const enviar = () => {
    if (tipo === undefined) {
      setIntentoGuardar(true);
      primerRadio.current?.focus();
      return;
    }
    if (vehiculo) {
      onGuardar({ id: vehiculo.id, cambios });
      return;
    }
    onGuardar({
      entrada: {
        tipo,
        estado,
        ...(economico.trim() && { economico: economico.trim() }),
        ...(placas.trim() && { placas: placas.trim() }),
      },
    });
  };

  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        enviar();
      }}
    >
      <FormField
        label="Tipo de vehículo"
        required
        helpText="Un coche lleva uno o dos custodios; una moto, uno."
        error={errorTipo}
      >
        <GrupoRadios>
          {(['coche', 'moto'] as const).map((opcion, indice) => (
            <Radio
              key={opcion}
              name="tipo-vehiculo"
              value={opcion}
              label={opcion === 'coche' ? 'Coche' : 'Moto'}
              checked={tipo === opcion}
              disabled={enviando}
              invalid={errorTipo !== undefined}
              {...(indice === 0 && { inputRef: primerRadio })}
              onChange={() => setTipo(opcion)}
            />
          ))}
        </GrupoRadios>
      </FormField>

      <FormRow columns={2}>
        <FormField label="Económico" htmlFor="vehiculo-economico" showOptional>
          <Input
            id="vehiculo-economico"
            value={economico}
            disabled={enviando}
            onChange={(event) => setEconomico(event.target.value)}
          />
        </FormField>

        <FormField label="Placas" htmlFor="vehiculo-placas" showOptional>
          <Input
            id="vehiculo-placas"
            value={placas}
            disabled={enviando}
            onChange={(event) => setPlacas(event.target.value)}
          />
        </FormField>
      </FormRow>

      <Switch
        label="Vehículo activo"
        checked={activa}
        disabled={enviando}
        onChange={(event) => setActiva(event.target.checked)}
      />

      {error && <Alert variant="danger">{error}</Alert>}

      {sinCambios && !enviando && (
        <p className="ui-text-body-xs" style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}>
          No hay cambios por guardar.
        </p>
      )}

      <FormActions align="end">
        <Button variant="secondary" type="button" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </Button>
        <Button variant="primary" type="submit" disabled={bloqueado}>
          {enviando ? 'Guardando...' : 'Guardar vehículo'}
        </Button>
      </FormActions>
    </Form>
  );
}
