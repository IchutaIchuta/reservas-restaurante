import { Link, useSearchParams } from 'react-router-dom'
import { ToggleRight } from 'lucide-react'
import TabCategorias from './TabCategorias.jsx'
import TabPlatos from './TabPlatos.jsx'

const PESTANAS = [
  { id: 'platos', texto: 'Platos' },
  { id: 'categorias', texto: 'Categorías' },
]

// ADMIN: gestión de la carta en dos pestañas. La pestaña elegida queda en la URL (?pestana=...)
export default function CartaGestion() {
  const [parametros, setParametros] = useSearchParams()
  const pestana = parametros.get('pestana') === 'categorias' ? 'categorias' : 'platos'

  return (
    <div className="max-w-6xl">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="titulo-pagina">Carta</h1>
          <p className="mt-1 text-sm text-texto-suave">Categorías y platos que ven los clientes. La carta es solo de consulta.</p>
        </div>
        <Link to="/carta/disponibilidad" className="boton-secundario">
          <ToggleRight size={18} strokeWidth={1.75} />
          Disponibilidad de hoy
        </Link>
      </div>

      <div role="tablist" aria-label="Secciones de la carta" className="mb-5 flex gap-6 border-b border-borde">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            role="tab"
            id={`pestana-${p.id}`}
            aria-selected={pestana === p.id}
            aria-controls={`panel-${p.id}`}
            onClick={() => setParametros({ pestana: p.id }, { replace: true })}
            className={`-mb-px border-b-2 px-1 pb-2.5 text-sm font-medium transition-colors ${
              pestana === p.id ? 'border-acento text-acento' : 'border-transparent text-texto-suave hover:text-texto'
            }`}
          >
            {p.texto}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${pestana}`} aria-labelledby={`pestana-${pestana}`}>
        {pestana === 'platos' ? <TabPlatos /> : <TabCategorias />}
      </div>
    </div>
  )
}
