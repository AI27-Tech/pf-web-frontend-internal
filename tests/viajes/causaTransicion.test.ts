/*
 * Pruebas de causaTransicion.ts (E8-T8, Req 2.5).
 *
 * Verifica qué destinos exigen causa obligatoria antes de transicionar. Hoy ninguno:
 * el panel aún no ofrece cancelar (DEC-156 #1 y #2 lo piden con motivo obligatorio y ahí
 * CanceladoPorCliente volverá a exigir causa); el rechazo es de la solicitud (tracer.45).
 */

import { describe, expect, it } from 'vitest';

import { requiereCausa } from '@/features/viajes/detalle/causaTransicion';
import { ESTADOS_VIAJE, EstadoViaje } from '@/lib/contracts/viajes';

describe('requiereCausa', () => {
  it('no exige causa para la cancelación por cliente mientras el panel no la ofrezca (pendiente DEC-156)', () => {
    expect(requiereCausa(EstadoViaje.CanceladoPorCliente)).toBe(false);
  });

  it('ningún destino exige causa en V1', () => {
    for (const estado of ESTADOS_VIAJE) {
      expect(requiereCausa(estado)).toBe(false);
    }
  });
});
