import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api/errors';
import {
  CAUSA_CIERRE_DESCONOCIDA,
  MENSAJE_CONFLICTO,
  clasificarErrorEnlace,
  mensajeErrorEnlace,
  textoCausaCierre,
} from '@/features/catalogos/enlaceMotive/mensajes';

describe('textoCausaCierre', () => {
  it.each([
    ['cambio', 'Cambiado por otro vehículo de Motive'],
    ['quitado', 'Enlace quitado'],
    ['baja_vehiculo', 'El vehículo se dio de baja'],
  ])('traduce %s', (causa, texto) => {
    expect(textoCausaCierre(causa)).toBe(texto);
  });

  it('usa un texto genérico, sin error, para una causa desconocida o ausente', () => {
    expect(textoCausaCierre('otra_causa')).toBe(CAUSA_CIERRE_DESCONOCIDA);
    expect(textoCausaCierre(null)).toBe(CAUSA_CIERRE_DESCONOCIDA);
    expect(textoCausaCierre(undefined)).toBe(CAUSA_CIERRE_DESCONOCIDA);
  });
});

describe('clasificarErrorEnlace', () => {
  it.each([
    [400, 'invalido'],
    [403, 'prohibido'],
    [404, 'noEncontrado'],
    [409, 'conflicto'],
    [500, 'servicio'],
    [503, 'servicio'],
  ] as const)('status %i es %s', (status, clase) => {
    expect(clasificarErrorEnlace(new ApiError('invalido', 'x', status))).toBe(clase);
  });

  it('distingue la falta de red cuando no hay status', () => {
    expect(clasificarErrorEnlace(new ApiError('red', 'x'))).toBe('red');
  });

  it('trata un error ajeno a ApiError como desconocido', () => {
    expect(clasificarErrorEnlace(new Error('x'))).toBe('desconocido');
  });
});

describe('mensajeErrorEnlace', () => {
  it('el 409 usa siempre el mensaje genérico, con o sin código', () => {
    expect(mensajeErrorEnlace(new ApiError('conflicto', 'x', 409))).toBe(MENSAJE_CONFLICTO);
    expect(mensajeErrorEnlace(new ApiError('conflicto', 'x', 409, 'vehiculo_inactivo'))).toBe(
      MENSAJE_CONFLICTO,
    );
    expect(mensajeErrorEnlace(new ApiError('conflicto', 'x', 409, 'otro_codigo'))).toBe(
      MENSAJE_CONFLICTO,
    );
  });

  it('el mensaje del bff no influye en el texto', () => {
    const a = mensajeErrorEnlace(new ApiError('invalido', 'uno', 400));
    const b = mensajeErrorEnlace(new ApiError('invalido', 'dos', 400));
    expect(a).toBe(b);
    expect(a).toBe('El identificador de Motive no es válido.');
  });

  it('cubre 403, 404, 5xx, red y desconocido', () => {
    expect(mensajeErrorEnlace(new ApiError('prohibido', 'x', 403))).toMatch(/permiso/);
    expect(mensajeErrorEnlace(new ApiError('noEncontrado', 'x', 404))).toMatch(/ya no existe/);
    expect(mensajeErrorEnlace(new ApiError('degradado', 'x', 502))).toMatch(/no está disponible/);
    expect(mensajeErrorEnlace(new ApiError('red', 'x'))).toMatch(/conectar/);
    expect(mensajeErrorEnlace(new Error('x'))).toMatch(/No se pudo completar/);
  });
});
