import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { Clock } from 'lucide-react'
import { useAuth } from '../contexto/AuthContext.jsx'
import { useConfiguracion } from '../contexto/ConfiguracionContext.jsx'
import { NOMBRES_ROL, paginasDelMenu } from '../config/menu.js'
import ProximaReserva from './reservas/ProximaReserva.jsx'
import ResumenHoy from './reservas/recepcion/ResumenHoy.jsx'

// El mini gráfico usa Recharts: se carga aparte y solo para el ADMIN
const MiniGraficoSemana = lazy(() => import('./reportes/MiniGraficoSemana.jsx'))

// Página de inicio dentro del layout: saludo y accesos rápidos según el rol
export default function Inicio() {
  const { usuario } = useAuth()
  const { configuracion } = useConfiguracion()
  const accesos = paginasDelMenu(usuario.rol).filter((pagina) => pagina.ruta !== '/inicio')

  return (
    <div className="max-w-5xl">
      <div className="tarjeta mb-8 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="titulo-pagina">Hola, {usuario.nombreCompleto}</h1>
          <p className="mt-1 text-sm text-texto-suave">
            Ingresaste como <span className="font-medium text-texto">{NOMBRES_ROL[usuario.rol]}</span>
          </p>
        </div>
        {configuracion.horaApertura && (
          <p className="flex items-center gap-2 text-sm text-texto-suave">
            <Clock size={18} strokeWidth={1.75} />
            Horario de atención: {configuracion.horaApertura} a {configuracion.horaCierre}
          </p>
        )}
      </div>

      {usuario.rol === 'CLIENTE' && <ProximaReserva />}
      {(usuario.rol === 'RECEPCION' || usuario.rol === 'ADMIN') && <ResumenHoy />}
      {usuario.rol === 'ADMIN' && (
        <Suspense fallback={null}>
          <MiniGraficoSemana />
        </Suspense>
      )}

      <h2 className="mb-3 text-base font-semibold">Accesos rápidos</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {accesos.map(({ ruta, texto, icono: Icono }) => (
          <Link
            key={ruta}
            to={ruta}
            className="tarjeta flex items-center gap-3 p-4 transition-colors hover:border-acento/40 hover:bg-acento-suave/40"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-texto-suave">
              <Icono size={18} strokeWidth={1.75} />
            </span>
            <span className="text-sm font-medium">{texto}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}
