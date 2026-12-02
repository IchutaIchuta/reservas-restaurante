// Pestañas simples (subrayado con el color de acento).
// pestanas: [{ id, texto }]. El contenido del panel lo pinta quien la usa, con id="panel-<id>".
export default function Pestanas({ pestanas, activa, onCambiar, etiqueta }) {
  return (
    <div role="tablist" aria-label={etiqueta} className="mb-5 flex gap-6 border-b border-borde">
      {pestanas.map((p) => (
        <button
          key={p.id}
          role="tab"
          id={`pestana-${p.id}`}
          aria-selected={activa === p.id}
          aria-controls={`panel-${p.id}`}
          onClick={() => onCambiar(p.id)}
          className={`-mb-px border-b-2 px-1 pb-2.5 text-sm font-medium transition-colors ${
            activa === p.id ? 'border-acento text-acento' : 'border-transparent text-texto-suave hover:text-texto'
          }`}
        >
          {p.texto}
        </button>
      ))}
    </div>
  )
}
