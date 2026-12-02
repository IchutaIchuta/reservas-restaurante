import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/cliente.js'
import { sumarDiasAFecha } from '../../utils/reservas.js'
import { formatearFecha } from '../../utils/formato.js'
import { GraficoColumnas } from './graficos.jsx'

// Inicio del ADMIN: reservas de los últimos 7 días (incluido hoy)
export default function MiniGraficoSemana() {
  const [datos, setDatos] = useState(null)

  useEffect(() => {
    api
      .get('/reservas/parametros')
      .then(({ data }) => api.get('/reportes/estadisticas', { params: { desde: sumarDiasAFecha(data.hoy, -6), hasta: data.hoy } }))
      .then(({ data }) => setDatos(data))
      .catch(() => setDatos(null)) // es un complemento del inicio: si falla, no se muestra
  }, [])

  if (!datos) return null

  return (
    <section className="tarjeta mb-8 p-5">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base">Últimos 7 días</h2>
          <p className="text-sm text-texto-suave">
            {datos.total} {datos.total === 1 ? 'reserva' : 'reservas'}
            {datos.tasaAsistencia !== null && `, ${datos.tasaAsistencia.toLocaleString('es-BO')} % de asistencia`}
          </p>
        </div>
        <Link to="/reportes" className="enlace text-sm">Ver reportes</Link>
      </div>
      <GraficoColumnas
        datos={datos.porDia}
        claveX="fecha"
        formatoX={(f) => formatearFecha(f, { weekday: 'short' }).replace('.', '')}
        formatoTooltip={(f) => formatearFecha(f, { weekday: 'long', day: 'numeric', month: 'long' })}
        alto={140}
        compacto
        etiquetaAria="Reservas por día en los últimos 7 días"
      />
    </section>
  )
}
