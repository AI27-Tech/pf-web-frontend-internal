/*
 * Avisos de la posición de la escolta en el dashboard: se calculan sobre todos los viajes, de modo
 * que con errores mixtos ninguno tapa al otro.
 */
import { describe, expect, it } from 'vitest';
import {
  AVISO_DEGRADADO_SIN_DATOS,
  AVISO_FALLO,
  AVISO_ULTIMA_CONOCIDA,
  avisosPosiciones,
} from '@/features/monitoreo/dashboard/avisosPosiciones';
import type { PosicionesDeViaje } from '@/features/viajes/posiciones/usePosicionesViajes';
import { ApiError } from '@/lib/api/errors';

const viaje = (viajeId: string, parte: Partial<PosicionesDeViaje> = {}): PosicionesDeViaje => ({
  viajeId,
  posiciones: [],
  escolta: [],
  ultimaConocida: false,
  error: null,
  ...parte,
});
const degradado = () => new ApiError('degradado', 'no disponible', 503);
const fallo = () => new ApiError('red', 'falla', 500);
const prohibido = () => new ApiError('prohibido', 'sin permiso', 403);

describe('avisosPosiciones', () => {
  it('sin errores, o solo con 403, no avisa', () => {
    expect(avisosPosiciones([viaje('VJ-1'), viaje('VJ-2', { error: prohibido() })])).toEqual([]);
  });

  it('un degradado con lectura previa avisa la última posición conocida', () => {
    expect(avisosPosiciones([viaje('VJ-1', { error: degradado(), ultimaConocida: true })])).toEqual(
      [AVISO_ULTIMA_CONOCIDA],
    );
  });

  it('un degradado sin lectura previa avisa que la posición se mostrará después', () => {
    expect(avisosPosiciones([viaje('VJ-1', { error: degradado() })])).toEqual([
      AVISO_DEGRADADO_SIN_DATOS,
    ]);
  });

  it('con errores mixtos, el degradado primero no oculta el fallo duro', () => {
    expect(
      avisosPosiciones([
        viaje('VJ-1', { error: degradado(), ultimaConocida: true }),
        viaje('VJ-2', { error: fallo() }),
      ]),
    ).toEqual([AVISO_ULTIMA_CONOCIDA, AVISO_FALLO]);
  });

  it('con errores mixtos, el fallo duro primero no oculta el degradado', () => {
    expect(
      avisosPosiciones([viaje('VJ-1', { error: fallo() }), viaje('VJ-2', { error: degradado() })]),
    ).toEqual([AVISO_DEGRADADO_SIN_DATOS, AVISO_FALLO]);
  });
});
