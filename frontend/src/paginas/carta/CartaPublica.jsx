import { Link } from 'react-router-dom'
import { useConfiguracion } from '../../contexto/ConfiguracionContext.jsx'
import VistaCarta from './VistaCarta.jsx'

// Carta para visitantes sin sesión (ruta pública /carta)
export default function CartaPublica() {
  const { configuracion } = useConfiguracion()
  const { nombreRestaurante, horaApertura, horaCierre } = configuracion

  return (
    <div className="min-h-screen">
      <header className="border-b border-borde bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-10">
          <div className="min-w-0">
            <p className="truncate font-semibold">{nombreRestaurante}</p>
            {horaApertura && (
              <p className="text-xs text-texto-suave">Atendemos de {horaApertura} a {horaCierre}</p>
            )}
          </div>
          <Link to="/login" className="boton-primario shrink-0">Iniciar sesión</Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <h1 className="titulo-pagina mb-2">Carta</h1>
        <VistaCarta />
      </main>
    </div>
  )
}
