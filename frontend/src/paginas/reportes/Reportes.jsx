import { useEffect, useState } from 'react'
import { FileDown } from 'lucide-react'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'
import { ESTADOS_RESERVA, sumarDiasAFecha } from '../../utils/reservas.js'
import { formatearFecha } from '../../utils/formato.js'
import { descargarArchivo } from '../../utils/descargar.js'
import { GraficoBarrasHorizontales, GraficoColumnas, TablaDatos } from './graficos.jsx'

const MAXIMO_DIAS = 366
const numero = (n, decimales = 0) =>
  n.toLocaleString('es-BO', { minimumFractionDigits: decimales, maximumFractionDigits: decimales })

// Atajos de rango a partir de "hoy" (que lo da el backend)
function atajos(hoy) {
  return [
    { texto: 'Últimos 7 días', desde: sumarDiasAFecha(hoy, -6), hasta: hoy },
    { texto: 'Últimos 30 días', desde: sumarDiasAFecha(hoy, -29), hasta: hoy },
    { texto: 'Este mes', desde: `${hoy.slice(0, 8)}01`, hasta: hoy },
  ]
}

function diasDelRango(desde, hasta) {
  const ms = (f) => Date.UTC(...f.split('-').map((n, i) => (i === 1 ? Number(n) - 1 : Number(n))))
  return Math.round((ms(hasta) - ms(desde)) / 86400000) + 1
}

// Tarjeta de indicador: etiqueta, valor grande y una línea de detalle
function Indicador({ etiqueta, valor, detalle }) {
  return (
    <div className="tarjeta p-4">
      <p className="text-sm text-texto-suave">{etiqueta}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{valor}</p>
      {detalle && <p className="mt-0.5 text-xs text-texto-suave">{detalle}</p>}
    </div>
  )
}

function Panel({ titulo, subtitulo, children, className = '' }) {
  return (
    <section className={`tarjeta p-5 ${className}`}>
      <h2 className="text-base">{titulo}</h2>
      {subtitulo && <p className="mb-4 text-sm text-texto-suave">{subtitulo}</p>}
      {children}
    </section>
  )
}

export default function Reportes() {
  const [hoy, setHoy] = useState(null)
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [estadoPdf, setEstadoPdf] = useState('')
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [descargando, setDescargando] = useState(false)

  // "Hoy" en la hora de Bolivia; por defecto, los últimos 30 días
  useEffect(() => {
    api
      .get('/reservas/parametros')
      .then(({ data }) => {
        setHoy(data.hoy)
        setDesde(sumarDiasAFecha(data.hoy, -29))
        setHasta(data.hoy)
      })
      .catch((e) => setError(mensajeError(e)))
  }, [])

  const errorRango = !desde || !hasta
    ? ''
    : desde > hasta
      ? 'La fecha "desde" no puede ser posterior a "hasta".'
      : diasDelRango(desde, hasta) > MAXIMO_DIAS
        ? `El rango puede tener como máximo ${MAXIMO_DIAS} días.`
        : ''

  useEffect(() => {
    if (!desde || !hasta || errorRango) return
    let vigente = true
    setCargando(true)
    setError('')
    api
      .get('/reportes/estadisticas', { params: { desde, hasta } })
      .then(({ data }) => vigente && setDatos(data))
      .catch((e) => vigente && setError(mensajeError(e)))
      .finally(() => vigente && setCargando(false))
    return () => {
      vigente = false
    }
  }, [desde, hasta, errorRango])

  async function descargarPdf() {
    setError('')
    setDescargando(true)
    try {
      const params = { desde, hasta, ...(estadoPdf ? { estado: estadoPdf } : {}) }
      const sufijo = estadoPdf ? `-${estadoPdf.toLowerCase()}` : ''
      await descargarArchivo('/reportes/reservas/pdf', `reporte-reservas-${desde}-a-${hasta}${sufijo}.pdf`, params)
    } catch (e) {
      setError(e.message)
    } finally {
      setDescargando(false)
    }
  }

  const fechaCorta = (f) => formatearFecha(f, { day: 'numeric', month: 'short' })
  const fechaTooltip = (f) => formatearFecha(f, { weekday: 'long', day: 'numeric', month: 'long' })
  const porEstado = datos?.porEstado.map((e) => ({ ...e, nombre: ESTADOS_RESERVA[e.estado].texto })) ?? []
  const contar = (estado) => datos?.porEstado.find((e) => e.estado === estado)?.total ?? 0
  const perdidas = contar('CANCELADA') + contar('NO_ASISTIO')
  const conAsistencia = contar('ASISTIO') + contar('NO_ASISTIO')
  const totalOrigen = datos ? datos.porOrigen.reduce((s, o) => s + o.total, 0) : 0
  const online = datos?.porOrigen.find((o) => o.origen === 'ONLINE')?.total ?? 0
  const maxMesa = datos?.mesasMasUsadas[0]?.reservas ?? 1

  return (
    <div className="max-w-6xl">
      <h1 className="titulo-pagina mb-6">Reportes</h1>

      {/* Filtros: una sola fila sobre los gráficos */}
      <div className="tarjeta mb-4 flex flex-col gap-4 p-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="etiqueta" htmlFor="desde">Desde</label>
              <input id="desde" type="date" className="campo" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} />
            </div>
            <div>
              <label className="etiqueta" htmlFor="hasta">Hasta</label>
              <input id="hasta" type="date" className="campo" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} />
            </div>
          </div>
          {hoy && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Atajos de rango">
              {atajos(hoy).map((a) => {
                const activo = a.desde === desde && a.hasta === hasta
                return (
                  <button
                    key={a.texto}
                    type="button"
                    onClick={() => {
                      setDesde(a.desde)
                      setHasta(a.hasta)
                    }}
                    aria-pressed={activo}
                    className={`rounded-full border px-3.5 py-2 text-sm transition-colors ${
                      activo ? 'border-texto bg-texto text-white' : 'border-borde bg-white hover:border-acento hover:text-acento'
                    }`}
                  >
                    {a.texto}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div>
            <label className="etiqueta" htmlFor="estado-pdf">Estado en el PDF</label>
            <select id="estado-pdf" className="campo" value={estadoPdf} onChange={(e) => setEstadoPdf(e.target.value)}>
              <option value="">Todos los estados</option>
              {Object.entries(ESTADOS_RESERVA).map(([clave, e]) => (
                <option key={clave} value={clave}>{e.texto}</option>
              ))}
            </select>
          </div>
          <button onClick={descargarPdf} disabled={descargando || Boolean(errorRango) || !desde} className="boton-primario whitespace-nowrap">
            <FileDown size={18} strokeWidth={1.75} />
            {descargando ? 'Generando...' : 'Descargar PDF'}
          </button>
        </div>
      </div>

      <Alerta>{errorRango || error}</Alerta>

      {!datos ? (
        cargando && <p className="text-sm text-texto-suave">Cargando estadísticas...</p>
      ) : (
        <div className={`space-y-4 transition-opacity ${cargando ? 'opacity-60' : ''}`}>
          {/* Indicadores */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Indicador
              etiqueta="Reservas"
              valor={numero(datos.total)}
              detalle={`${formatearFecha(datos.desde, { day: 'numeric', month: 'short' })} al ${formatearFecha(datos.hasta, { day: 'numeric', month: 'short', year: 'numeric' })}`}
            />
            <Indicador
              etiqueta="Tasa de asistencia"
              valor={datos.tasaAsistencia === null ? '—' : `${numero(datos.tasaAsistencia, 1)} %`}
              detalle={conAsistencia ? `${contar('ASISTIO')} de ${conAsistencia} con asistencia registrada` : 'Sin asistencias registradas'}
            />
            <Indicador
              etiqueta="Promedio de personas"
              valor={datos.promedioPersonas === null ? '—' : numero(datos.promedioPersonas, 1)}
              detalle="por reserva"
            />
            <Indicador
              etiqueta="Canceladas y no asistió"
              valor={numero(perdidas)}
              detalle={`${contar('CANCELADA')} canceladas, ${contar('NO_ASISTIO')} no asistió`}
            />
          </div>

          <Panel titulo="Reservas por día" subtitulo="Todas las reservas del rango, por fecha reservada.">
            <GraficoColumnas
              datos={datos.porDia}
              claveX="fecha"
              formatoX={fechaCorta}
              formatoTooltip={fechaTooltip}
              etiquetaAria="Gráfico de columnas: reservas por día"
            />
            <TablaDatos titulo="Fecha" filas={datos.porDia.map((d) => [fechaTooltip(d.fecha), d.total])} />
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel titulo="Reservas por estado" subtitulo="Cómo terminaron las reservas del rango.">
              <GraficoBarrasHorizontales datos={porEstado} claveY="nombre" alto={240} etiquetaAria="Gráfico de barras: reservas por estado" />
              <TablaDatos titulo="Estado" filas={porEstado.map((e) => [e.nombre, e.total])} />
            </Panel>
            <Panel titulo="Reservas por hora del día" subtitulo="Según la hora de llegada reservada.">
              <GraficoColumnas
                datos={datos.porHora}
                claveX="hora"
                formatoTooltip={(h) => `De ${h} a ${h.slice(0, 2)}:59`}
                alto={240}
                etiquetaAria="Gráfico de columnas: reservas por hora de llegada"
              />
              <TablaDatos titulo="Hora" filas={datos.porHora.map((h) => [h.hora, h.total])} />
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel titulo="Mesas más usadas" subtitulo="Reservas confirmadas, con asistencia o sin ella.">
              {datos.mesasMasUsadas.length === 0 ? (
                <p className="text-sm text-texto-suave">Ninguna reserva tuvo mesa asignada en este rango.</p>
              ) : (
                <ol className="space-y-3">
                  {datos.mesasMasUsadas.map((m) => (
                    <li key={m.id} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3 text-sm">
                      <span>
                        <span className="font-medium">Mesa {m.numero}</span>
                        <span className="block text-xs text-texto-suave">{m.ubicacion}</span>
                      </span>
                      <span className="h-2 rounded-full bg-slate-100" aria-hidden="true">
                        <span className="block h-2 rounded-full bg-acento" style={{ width: `${(m.reservas / maxMesa) * 100}%` }} />
                      </span>
                      <span className="tabular-nums">
                        {m.reservas} <span className="text-texto-suave">{m.reservas === 1 ? 'reserva' : 'reservas'}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
            <Panel titulo="Origen de las reservas" subtitulo="Hechas por el cliente en línea o registradas por teléfono.">
              {totalOrigen === 0 ? (
                <p className="text-sm text-texto-suave">Sin reservas en este rango.</p>
              ) : (
                <>
                  <div className="mb-4 flex h-3 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                    <span className="h-3 bg-acento" style={{ width: `${(online / totalOrigen) * 100}%` }} />
                  </div>
                  <dl className="grid grid-cols-2 gap-4">
                    {datos.porOrigen.map((o) => (
                      <div key={o.origen} className="flex flex-col-reverse">
                        <dt className="flex items-center gap-2 text-sm text-texto-suave">
                          <span className={`h-2.5 w-2.5 rounded-full ${o.origen === 'ONLINE' ? 'bg-acento' : 'bg-slate-200'}`} aria-hidden="true" />
                          {o.origen === 'ONLINE' ? 'En línea' : 'Teléfono'}
                        </dt>
                        <dd className="text-2xl font-semibold tabular-nums">
                          {o.total} <span className="text-sm font-normal text-texto-suave">({numero((o.total / totalOrigen) * 100)} %)</span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  )
}
