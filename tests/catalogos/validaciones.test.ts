/*
 * Reglas de validación de los formularios de catálogos. Son puras: no necesitan render.
 */

import { describe, expect, it } from 'vitest';

import {
  DIGITOS_TELEFONO,
  validarCustodio,
  validarTelefono,
  validarVehiculo,
} from '@/features/catalogos/validaciones';

describe('validarVehiculo', () => {
  it('el tipo es obligatorio', () => {
    expect(validarVehiculo({ tipo: undefined })).toEqual({ tipo: 'Elige coche o moto.' });
  });

  it('con tipo no hay errores', () => {
    expect(validarVehiculo({ tipo: 'moto' })).toEqual({});
  });
});

describe('validarTelefono', () => {
  it.each(['', '   '])('vacío es válido porque el campo es opcional: %j', (valor) => {
    expect(validarTelefono(valor)).toBeUndefined();
  });

  it.each([
    '+52 55 1000 0001',
    '5510000001',
    '(55) 1000-0001',
    '55.1000.0001',
    '1234567',
    '123456789012345',
  ])('acepta %s', (valor) => {
    expect(validarTelefono(valor)).toBeUndefined();
  });

  it.each(['55 abcd 0001', 'ext 123', '55#1000', '555-1000 x2'])(
    'rechaza caracteres que no son de teléfono: %s',
    (valor) => {
      expect(validarTelefono(valor)).toMatch(/solo números/);
    },
  );

  it('rechaza menos dígitos que el mínimo', () => {
    expect(validarTelefono('123456')).toBe(
      `El teléfono debe tener entre ${DIGITOS_TELEFONO.min} y ${DIGITOS_TELEFONO.max} dígitos.`,
    );
  });

  it('rechaza más dígitos que el máximo', () => {
    expect(validarTelefono('1234567890123456')).toMatch(/entre 7 y 15 dígitos/);
  });

  it('los espacios y signos no cuentan como dígitos', () => {
    expect(validarTelefono('+ ( ) - 12 34')).toMatch(/entre 7 y 15 dígitos/);
  });
});

describe('validarCustodio', () => {
  it('el nombre es obligatorio y no basta con espacios', () => {
    expect(validarCustodio({ nombre: '', telefono: '' }).nombre).toBe(
      'Escribe el nombre del custodio.',
    );
    expect(validarCustodio({ nombre: '   ', telefono: '' }).nombre).toBe(
      'Escribe el nombre del custodio.',
    );
  });

  it('un custodio válido no tiene errores, con o sin teléfono', () => {
    expect(validarCustodio({ nombre: 'Carla Ruiz', telefono: '' })).toEqual({});
    expect(validarCustodio({ nombre: 'Carla Ruiz', telefono: '+52 55 2000 0000' })).toEqual({});
  });

  it('informa el nombre y el teléfono a la vez', () => {
    const errores = validarCustodio({ nombre: '', telefono: 'abc' });
    expect(errores.nombre).toBeDefined();
    expect(errores.telefono).toBeDefined();
  });

  it('en edición, un teléfono antiguo que no se tocó no se vuelve a validar', () => {
    const original = { nombre: 'Rosa Díaz', telefono: 'ext 123' };
    expect(validarCustodio(original, original)).toEqual({});
  });

  it('en edición, un teléfono que sí se cambió se valida', () => {
    const original = { nombre: 'Rosa Díaz', telefono: 'ext 123' };
    expect(validarCustodio({ ...original, telefono: 'ext 124' }, original).telefono).toBeDefined();
  });
});
