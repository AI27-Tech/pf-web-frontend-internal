/**
 * Pruebas de la cadencia de refresco del detalle (E2-T14).
 *
 * Solo los estados en curso en los que `SIN_SENAL` puede abrirse mantienen el
 * refresco periódico. El resto, incluidos los terminales, no consultan de más.
 */

import { describe, expect, it } from 'vitest';

import { EstadoViaje } from '@/lib/contracts/viajeDetalle';

import { INTERVALO_REFRESCO_DETALLE_MS, intervaloRefrescoDetalle } from './refrescoDetalle';

describe('intervaloRefrescoDetalle', () => {
  it.each([
    EstadoViaje.EnEmbarque,
    EstadoViaje.EnTransito,
    EstadoViaje.EnDestino,
    EstadoViaje.EnDescarga,
  ])('refresca cada 15 s en curso (%s)', (estado) => {
    expect(intervaloRefrescoDetalle(estado)).toBe(INTERVALO_REFRESCO_DETALLE_MS);
    expect(intervaloRefrescoDetalle(estado)).toBe(15_000);
  });

  it.each([
    EstadoViaje.Aprobado,
    EstadoViaje.Asignado,
    EstadoViaje.AptoParaSalida,
    EstadoViaje.PatrullaEnCamino,
    EstadoViaje.Cerrado,
    EstadoViaje.CanceladoPorCliente,
  ])('no refresca fuera de curso (%s)', (estado) => {
    expect(intervaloRefrescoDetalle(estado)).toBe(false);
  });

  it('no refresca con un estado desconocido', () => {
    expect(intervaloRefrescoDetalle('ESTADO_FUTURO')).toBe(false);
  });

  it('no refresca cuando todavía no hay estado', () => {
    expect(intervaloRefrescoDetalle(undefined)).toBe(false);
  });
});
