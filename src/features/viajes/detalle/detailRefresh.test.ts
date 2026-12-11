/**
 * Pruebas de la cadencia de refresco del detalle (E2-T14).
 *
 * Solo los estados en curso en los que `SIN_SENAL` puede abrirse mantienen el
 * refresco periódico. El resto, incluidos los terminales, no consultan de más.
 */

import { describe, expect, it } from 'vitest';

import { EstadoViaje } from '@/lib/contracts/viajeDetalle';

import { DETAIL_REFRESH_INTERVAL_MS, detailRefreshInterval } from './detailRefresh';

describe('detailRefreshInterval', () => {
  it.each([
    EstadoViaje.EnEmbarque,
    EstadoViaje.EnTransito,
    EstadoViaje.EnDestino,
    EstadoViaje.EnDescarga,
  ])('refresca cada 15 s en curso (%s)', (estado) => {
    expect(detailRefreshInterval(estado)).toBe(DETAIL_REFRESH_INTERVAL_MS);
    expect(detailRefreshInterval(estado)).toBe(15_000);
  });

  it.each([
    EstadoViaje.Aprobado,
    EstadoViaje.Asignado,
    EstadoViaje.AptoParaSalida,
    EstadoViaje.PatrullaEnCamino,
    EstadoViaje.Cerrado,
    EstadoViaje.CanceladoPorCliente,
  ])('no refresca fuera de curso (%s)', (estado) => {
    expect(detailRefreshInterval(estado)).toBe(false);
  });

  it('no refresca con un estado desconocido', () => {
    expect(detailRefreshInterval('ESTADO_FUTURO')).toBe(false);
  });

  it('no refresca cuando todavía no hay estado', () => {
    expect(detailRefreshInterval(undefined)).toBe(false);
  });
});
