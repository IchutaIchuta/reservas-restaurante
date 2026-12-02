import { Link, useSearchParams } from 'react-router-dom'
import { ToggleRight } from 'lucide-react'
import Pestanas from '../../componentes/Pestanas.jsx'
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

      <Pestanas
        pestanas={PESTANAS}
        activa={pestana}
        onCambiar={(id) => setParametros({ pestana: id }, { replace: true })}
        etiqueta="Secciones de la carta"
      />

      <div role="tabpanel" id={`panel-${pestana}`} aria-labelledby={`pestana-${pestana}`}>
        {pestana === 'platos' ? <TabPlatos /> : <TabCategorias />}
      </div>
    </div>
  )
}
