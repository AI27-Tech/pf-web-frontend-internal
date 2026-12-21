/* Texto atenuado para secciones sin datos de la ficha técnica. */

export function textoSecundario(texto: string) {
  return (
    <p className="ui-text-body-sm" style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}>
      {texto}
    </p>
  );
}
