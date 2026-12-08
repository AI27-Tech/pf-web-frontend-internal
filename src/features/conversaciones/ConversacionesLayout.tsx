// BRECHA-UI: la librería no tiene layout maestro-detalle a pantalla completa con un panel a la vez en móvil (BRECHAS-UI #1).
import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Badge, Button } from '@ai27-tech/ui';
import estilos from './conversaciones.module.css';

interface ConversacionesLayoutProps {
  /**
   * Título de la lista. Sin `bajoEncabezado` es el de la página (aquí no hay `PageHeader`) y va como
   * `h1`; con encabezado encima es el de una sección y va como `h2`.
   */
  titulo: string;
  /** Conversaciones cargadas en la lista; `hayMas` agrega el "+". Sin valor (cargando) no se muestra. */
  total: number | undefined;
  hayMas: boolean;
  /** Hay una conversación elegida: en pantallas angostas se muestra ella y no la lista. */
  abierta: boolean;
  /** La página ya pone un encabezado encima (solicitudes): se descuenta su alto. */
  bajoEncabezado?: boolean;
  /** Regresa a la lista (barra "Volver a la lista" de las pantallas angostas). */
  onVolver: () => void;
  lista: ReactNode;
  detalle: ReactNode;
}

/**
 * Dos paneles a la altura de la ventana: la lista en la parte media y la conversación en una
 * columna fija a la derecha, cada uno con su scroll. No sabe de datos ni de roles.
 */
export function ConversacionesLayout({
  titulo,
  total,
  hayMas,
  abierta,
  bajoEncabezado = false,
  onVolver,
  lista,
  detalle,
}: ConversacionesLayoutProps) {
  const Titulo = bajoEncabezado ? 'h2' : 'h1';
  return (
    <div
      className={`${estilos.paneles} ${bajoEncabezado ? estilos.bajoEncabezado : estilos.sangrado}`}
      data-abierta={abierta ? 'true' : 'false'}
    >
      <section className={estilos.lista} aria-label="Lista de conversaciones">
        <header className={estilos.listaCabecera}>
          <Titulo className={estilos.listaTitulo}>{titulo}</Titulo>
          {total !== undefined && <Badge variant="neutral">{hayMas ? `${total}+` : total}</Badge>}
        </header>
        {lista}
      </section>
      <section className={estilos.detalle} aria-label="Conversación abierta">
        <div className={estilos.volverBarra}>
          <Button
            variant="ghost"
            size="sm"
            startIcon={<ArrowLeft aria-hidden="true" size={16} />}
            onClick={onVolver}
          >
            Volver a la lista
          </Button>
        </div>
        {detalle}
      </section>
    </div>
  );
}
