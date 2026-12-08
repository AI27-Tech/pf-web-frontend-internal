import { describe, expect, it } from 'vitest';

import { backoffDelay } from '@/lib/backoff';

describe('backoffDelay', () => {
  it('duplica la espera en cada intento a partir de la base', () => {
    expect(backoffDelay(1, 2_000, 15_000)).toBe(2_000);
    expect(backoffDelay(2, 2_000, 15_000)).toBe(4_000);
    expect(backoffDelay(3, 2_000, 15_000)).toBe(8_000);
  });

  it('no pasa del tope', () => {
    expect(backoffDelay(4, 2_000, 15_000)).toBe(15_000);
    expect(backoffDelay(50, 2_000, 15_000)).toBe(15_000);
  });

  it('trata un intento menor que 1 como el primero', () => {
    expect(backoffDelay(0, 2_000, 15_000)).toBe(2_000);
    expect(backoffDelay(-3, 2_000, 15_000)).toBe(2_000);
  });
});
