import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button, Inline } from '@ai27-tech/ui';

/** Deja solo dígitos y el `+` inicial, que es lo que admite el esquema `tel:`. */
function paraMarcar(telefono: string): string {
  return telefono.replace(/(?!^\+)[^\d]/g, '');
}

/** Teléfono del custodio como enlace para llamar, con botón para copiarlo. */
export function TelefonoCustodio({ nombre, telefono }: { nombre: string; telefono: string }) {
  const [copiado, setCopiado] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(telefono);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      // Sin permiso de portapapeles: el número sigue visible y se puede seleccionar.
    }
  };

  return (
    <Inline gap={1} align="center" wrap={false}>
      <a
        href={`tel:${paraMarcar(telefono)}`}
        aria-label={`Llamar a ${nombre}`}
        style={{ color: 'var(--ui-color-primary)', textDecoration: 'underline' }}
      >
        {telefono}
      </a>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => void copiar()}
        aria-label={`Copiar teléfono de ${nombre}`}
      >
        {copiado ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
      </Button>
    </Inline>
  );
}
