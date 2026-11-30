/*
 * Alta y edición de un custodio (adelanto de E8-T16).
 *
 * Campos del contrato (tracer.39): nombre, teléfono y estado activo/inactivo. La
 * edición envía solo lo que cambió; el servidor crea la versión siguiente.
 *
 * Validaciones (reglas en `validaciones.ts`): el error de un campo aparece al intentar guardar
 * o al salir de un campo con algo escrito, y se va en cuanto se corrige. El botón no se
 * deshabilita por una validación: al guardar con errores, el foco va al primer campo inválido.
 */

import { useEffect, useState } from 'react';

import { Alert, Button, Form, FormActions, FormField, Input, Switch } from '@ai27-tech/ui';

import type { Custodio, CustodioCambios, CustodioEntrada } from '@/lib/contracts/catalogos';

import { validarCustodio } from './validaciones';

const ID_NOMBRE = 'custodio-nombre';
const ID_TELEFONO = 'custodio-telefono';

type Campo = 'nombre' | 'telefono';

export interface CustodioFormProps {
  /** Custodio a editar; sin él, el formulario es de alta. */
  readonly custodio?: Custodio;
  readonly enviando: boolean;
  readonly error: string | null;
  readonly onGuardar: (
    datos: { id: string; cambios: CustodioCambios } | { entrada: CustodioEntrada },
  ) => void;
  readonly onCancelar: () => void;
}

export function CustodioForm({
  custodio,
  enviando,
  error,
  onGuardar,
  onCancelar,
}: CustodioFormProps) {
  const [nombre, setNombre] = useState(custodio?.nombre ?? '');
  const [telefono, setTelefono] = useState(custodio?.telefono ?? '');
  const [activo, setActivo] = useState((custodio?.estado ?? 'activo') === 'activo');
  const [intentoGuardar, setIntentoGuardar] = useState(false);
  const [tocados, setTocados] = useState<ReadonlySet<Campo>>(new Set());

  // En el alta, el foco empieza en el nombre. Se difiere un cuadro porque el `Modal` coloca su
  // propio foco al abrirse, después de montar a sus hijos.
  useEffect(() => {
    if (custodio) return;
    const cuadro = requestAnimationFrame(() => document.getElementById(ID_NOMBRE)?.focus());
    return () => cancelAnimationFrame(cuadro);
  }, [custodio]);

  const estado = activo ? 'activo' : 'inactivo';
  const errores = validarCustodio(
    { nombre, telefono },
    custodio ? { nombre: custodio.nombre, telefono: custodio.telefono ?? '' } : undefined,
  );
  // Un campo muestra su error tras intentar guardar o tras salir de él con algo escrito.
  const errorVisible = (campo: Campo) =>
    intentoGuardar || tocados.has(campo) ? errores[campo] : undefined;
  const alSalir = (campo: Campo, valor: string) => {
    if (valor.trim() !== '') setTocados((previos) => new Set(previos).add(campo));
  };

  const cambios: CustodioCambios = custodio
    ? {
        ...(nombre.trim() !== custodio.nombre && { nombre: nombre.trim() }),
        ...(telefono.trim() !== (custodio.telefono ?? '') && { telefono: telefono.trim() }),
        ...(estado !== custodio.estado && { estado }),
      }
    : {};
  const sinCambios = custodio !== undefined && Object.keys(cambios).length === 0;
  const bloqueado = enviando || sinCambios;

  const enviar = () => {
    setIntentoGuardar(true);
    if (errores.nombre || errores.telefono) {
      document.getElementById(errores.nombre ? ID_NOMBRE : ID_TELEFONO)?.focus();
      return;
    }
    if (custodio) {
      onGuardar({ id: custodio.id, cambios });
      return;
    }
    onGuardar({
      entrada: {
        nombre: nombre.trim(),
        estado,
        ...(telefono.trim() && { telefono: telefono.trim() }),
      },
    });
  };

  return (
    <Form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        enviar();
      }}
    >
      <FormField label="Nombre" htmlFor={ID_NOMBRE} required error={errorVisible('nombre')}>
        <Input
          id={ID_NOMBRE}
          value={nombre}
          disabled={enviando}
          onChange={(event) => setNombre(event.target.value)}
          onBlur={() => alSalir('nombre', nombre)}
        />
      </FormField>

      <FormField
        label="Teléfono"
        htmlFor={ID_TELEFONO}
        showOptional
        helpText="De 7 a 15 dígitos; puedes usar espacios y + ( ) -."
        error={errorVisible('telefono')}
      >
        <Input
          id={ID_TELEFONO}
          type="tel"
          value={telefono}
          disabled={enviando}
          onChange={(event) => setTelefono(event.target.value)}
          onBlur={() => alSalir('telefono', telefono)}
        />
      </FormField>

      <Switch
        label="Custodio activo"
        checked={activo}
        disabled={enviando}
        onChange={(event) => setActivo(event.target.checked)}
      />

      {error && <Alert variant="danger">{error}</Alert>}

      <FormActions align="end">
        <Button variant="secondary" type="button" onClick={onCancelar} disabled={enviando}>
          Cancelar
        </Button>
        <Button variant="primary" type="submit" disabled={bloqueado}>
          {enviando ? 'Guardando...' : 'Guardar custodio'}
        </Button>
      </FormActions>
    </Form>
  );
}
