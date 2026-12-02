import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Phone } from 'lucide-react'
import api, { mensajeError } from '../../../api/cliente.js'
import Alerta from '../../../componentes/Alerta.jsx'
import { CONTADORES_RESERVA, ESTADOS_RESERVA } from '../../../utils/reservas.js'
import { formatearPersonas } from '../../../utils/formato.js'

// Inicio de Recepción y ADMIN: contadores de hoy y las próximas 5 reservas del día
export default function ResumenHoy() {
  const [resumen, setResumen] = useState(null)
  const [proximas, setProximas] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.get('/reservas/resumen'), api.get('/reservas', { params: { soloProximas: true } })])
      .then(([datosResumen, lista]) => {
        setResumen(datosResumen.data)
        setProximas(lista.data.slice(0, 5))
      })
      .catch((e) => setError(mensajeError(e)))
  }, [])

  if (error) return <Alerta>{error}</Alerta>
  if (!resumen) return null

  return (
    <div className="mb-8 grid gap-4 lg:grid-cols-[2fr_3fr]">
      <section className="tarjeta p-5">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="text-base">Hoy</h2>
          <span className="text-sm text-texto-suave">
            {resumen.total} {resumen.total === 1 ? 'reserva' : 'reservas'} en total
          </span>
        </div>
        <dl className="grid grid-cols-3 gap-x-3 gap-y-4">
          {CONTADORES_RESERVA.map((c) => (
            <div key={c.estado} className="flex flex-col-reverse">
              <dt className="text-xs text-texto-suave">{c.texto}</dt>
              <dd className={`text-2xl font-semibold tabular-nums ${resumen.contadores[c.estado] === 0 ? 'text-slate-300' : ''}`}>
                {resumen.contadores[c.estado]}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="tarjeta p-5">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 className="text-base">Próximas de hoy</h2>
          <Link to="/reservas-del-dia" className="enlace text-sm">Ver todas</Link>
        </div>
        {proximas.length === 0 ? (
          <p className="py-4 text-sm text-texto-suave">No quedan reservas pendientes ni confirmadas para hoy.</p>
        ) : (
          <ul className="divide-y divide-borde">
            {proximas.map((r) => (
              <li key={r.id} className="flex items-center gap-4 py-2.5">
                <span className="w-12 shrink-0 font-semibold tabular-nums">{r.horaInicio}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {r.nombreContacto}
                    {r.origen === 'TELEFONO' && (
                      <Phone size={13} strokeWidth={2} className="ml-1.5 inline text-texto-suave" aria-label="Por teléfono" />
                    )}
                  </span>
                  <span className="block text-xs text-texto-suave">
                    {formatearPersonas(r.personas)}, {r.mesa ? `mesa ${r.mesa.numero}` : 'sin mesa'}
                  </span>
                </span>
                <span className={ESTADOS_RESERVA[r.estado].badge}>{ESTADOS_RESERVA[r.estado].texto}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
