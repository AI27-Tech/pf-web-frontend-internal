import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import type { Rol } from '@ai27-tech/contracts/roles';
import type { EstadoEmergencia } from '@/lib/contracts/emergencias';
import {
  puedeAnotar,
  puedeCerrar,
  puedeDevolver,
  puedeActivar,
  puedeMostrarActivacion,
  puedeReclamar,
  puedeResolver,
  estadoAdmiteEmergencia,
  type CasoParaAfordancias,
} from './afordancias';
import { ESTADOS_VIAJE, EstadoViaje, esTerminal } from '@ai27-tech/contracts/estados';

const RECORRIDO: readonly EstadoViaje[] = [
  EstadoViaje.EnTransito,
  EstadoViaje.EnDestino,
  EstadoViaje.EnDescarga,
];

const ROLES = [
  'cliente',
  'jefe_operativo',
  'monitorista',
  'supervisor',
  'coordinador',
  'ejecutivo',
  'reaccion',
  'administrador',
] as const satisfies readonly Rol[];
const ESTADOS: EstadoEmergencia[] = ['abierta', 'en_atencion', 'resuelta', 'cerrada'];
const SUJETO = 'sujeto-a';
const OTRO = 'sujeto-b';

const arbRol = fc.constantFrom<Rol>(...ROLES);
const arbEstado = fc.constantFrom<EstadoEmergencia>(...ESTADOS);
const arbResponsable = fc.constantFrom<string | null>(SUJETO, OTRO, null);

function caso(estado: EstadoEmergencia, responsable: string | null): CasoParaAfordancias {
  return {
    estado,
    reclamo_activo:
      responsable === null
        ? null
        : {
            id: 'rc',
            conversacion_id: 'e',
            responsable_id: responsable,
            version: 1,
            abierto_en: '',
          },
  };
}

describe('afordancias de emergencias (P2: exclusividad por rol y estado)', () => {
  it('resolver implica rol reaccion y responsable igual al sujeto', () => {
    fc.assert(
      fc.property(arbRol, arbEstado, arbResponsable, (rol, estado, responsable) => {
        if (puedeResolver(rol, caso(estado, responsable), SUJETO)) {
          expect(rol).toBe('reaccion');
          expect(responsable).toBe(SUJETO);
        }
      }),
    );
  });

  it('cerrar implica estado resuelta y nunca reaccion ni ejecutivo', () => {
    fc.assert(
      fc.property(arbRol, arbEstado, arbResponsable, (rol, estado, responsable) => {
        if (puedeCerrar(rol, caso(estado, responsable))) {
          expect(estado).toBe('resuelta');
          expect(rol).not.toBe('reaccion');
          expect(rol).not.toBe('ejecutivo');
        }
      }),
    );
  });

  it('reclamar implica reaccion, abierta y sin responsable', () => {
    fc.assert(
      fc.property(arbRol, arbEstado, arbResponsable, (rol, estado, responsable) => {
        if (puedeReclamar(rol, caso(estado, responsable))) {
          expect(rol).toBe('reaccion');
          expect(estado).toBe('abierta');
          expect(responsable).toBeNull();
        }
      }),
    );
  });

  it('activar es falso para ejecutivo y reaccion en cualquier estado de viaje', () => {
    fc.assert(
      fc.property(
        fc.constantFrom<Rol>('ejecutivo', 'reaccion'),
        fc.string(),
        (rol, estadoViaje) => {
          expect(puedeActivar(rol, estadoViaje)).toBe(false);
        },
      ),
    );
  });

  it('activar es verdadero para monitoreo y administrador en el recorrido (decisión del Lead 5)', () => {
    for (const rol of ['monitorista', 'supervisor', 'coordinador', 'administrador'] as const) {
      for (const estado of RECORRIDO) expect(puedeActivar(rol, estado), estado).toBe(true);
    }
  });

  it('activar es falso fuera del recorrido, terminal o no (bff -m `admiteEmergencia`)', () => {
    for (const estado of ESTADOS_VIAJE.filter((e) => !RECORRIDO.includes(e))) {
      expect(puedeActivar('monitorista', estado), estado).toBe(false);
      expect(puedeActivar('administrador', estado), estado).toBe(false);
    }
  });

  it('el botón se muestra en todo estado no terminal y nunca en terminales', () => {
    for (const estado of ESTADOS_VIAJE) {
      expect(puedeMostrarActivacion('monitorista', estado), estado).toBe(!esTerminal(estado));
      expect(puedeMostrarActivacion('reaccion', estado), estado).toBe(false);
    }
  });

  it('el botón visible fuera del recorrido queda deshabilitado (mostrar sin poder activar)', () => {
    expect(puedeMostrarActivacion('monitorista', EstadoViaje.EnEmbarque)).toBe(true);
    expect(puedeActivar('monitorista', EstadoViaje.EnEmbarque)).toBe(false);
    expect(estadoAdmiteEmergencia(EstadoViaje.EnTransito)).toBe(true);
  });

  it('devolver se ofrece solo en en_atencion, al responsable o a supervisor/coordinador', () => {
    fc.assert(
      fc.property(arbRol, arbEstado, arbResponsable, (rol, estado, responsable) => {
        if (puedeDevolver(rol, caso(estado, responsable), SUJETO)) {
          expect(estado).toBe('en_atencion');
          expect(responsable === SUJETO || rol === 'supervisor' || rol === 'coordinador').toBe(
            true,
          );
        }
      }),
    );
  });

  it('anotar nunca se ofrece a un caso cerrada', () => {
    fc.assert(
      fc.property(arbRol, arbResponsable, (rol, responsable) => {
        expect(puedeAnotar(rol, caso('cerrada', responsable))).toBe(false);
      }),
    );
  });
});
