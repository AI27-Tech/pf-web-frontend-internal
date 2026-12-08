/*
 * Los formularios de ETA y de fecha y hora del servicio precargan `DateTimeInput` con la hora de
 * pared del panel (`America/Mexico_City`, DEC-156 #6) a partir del instante UTC del contrato, y
 * `fechaHoraAISO` la vuelve a convertir a UTC con la misma zona, sin importar la del navegador.
 */
import { describe, expect, it } from 'vitest';
import { fechaHoraAISO } from '@/features/viajes/crear/adaptadorCrearViaje';
import { aHoraDeParedPanel } from '@/lib/fechas';

describe('aHoraDeParedPanel', () => {
  it('convierte un instante UTC a `YYYY-MM-DDTHH:mm` en la zona del panel', () => {
    expect(aHoraDeParedPanel('2026-10-21T13:05:00.000Z')).toBe('2026-10-21T07:05');
  });

  it('ida y vuelta con `fechaHoraAISO` conserva el instante (al minuto)', () => {
    const iso = '2026-11-04T05:59:00.000Z';
    expect(fechaHoraAISO(aHoraDeParedPanel(iso))).toBe(iso);
  });

  it('vacío, nulo o irreal da el valor vacío del control', () => {
    expect(aHoraDeParedPanel(undefined)).toBe('');
    expect(aHoraDeParedPanel(null)).toBe('');
    expect(aHoraDeParedPanel('')).toBe('');
    expect(aHoraDeParedPanel('no-es-fecha')).toBe('');
  });
});

describe('fechaHoraAISO', () => {
  it('interpreta la hora de pared en la zona del panel', () => {
    expect(fechaHoraAISO('2026-11-30T14:05')).toBe('2026-11-30T20:05:00.000Z');
  });

  it('un instante con zona solo se normaliza', () => {
    expect(fechaHoraAISO('2026-11-30T20:05:00Z')).toBe('2026-11-30T20:05:00.000Z');
  });

  it('un valor inválido se rechaza', () => {
    expect(() => fechaHoraAISO('no-es-fecha')).toThrow();
    expect(() => fechaHoraAISO('')).toThrow();
  });
});
