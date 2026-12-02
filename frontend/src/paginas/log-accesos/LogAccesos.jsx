import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileDown, Monitor, RotateCw, Search, Smartphone } from 'lucide-react'
import api, { mensajeError } from '../../api/cliente.js'
import Alerta from '../../componentes/Alerta.jsx'
import Paginador from '../../componentes/Paginador.jsx'
import { descargarArchivo } from '../../utils/descargar.js'
import { sumarDiasAFecha } from '../../utils/reservas.js'
import { formatearFecha } from '../../utils/formato.js'
import { NOMBRES_ROL } from '../../config/menu.js'

// Evento → texto y badge (CLAUDE.md: INGRESO verde, SALIDA gris, INTENTO_FALLIDO amarillo, BLOQUEO rojo)
const EVENTOS = {
  INGRESO: { texto: 'Ingreso', badge: 'badge-verde' },
  SALIDA: { texto: 'Salida', badge: 'badge-gris' },
  INTENTO_FALLIDO: { texto: 'Intento fallido', badge: 'badge-amarillo' },
  BLOQUEO: { texto: 'Bloqueo', badge: 'badge-rojo' },
}

const claseChip = (activo) =>
  `rounded-full border px-3.5 py-2 text-sm transition-colors ${
    activo ? 'border-texto bg-texto text-white' : 'border-borde bg-white hover:border-acento hover:text-acento'
  }`

// "2026-12-01" → "01/12/2026"
const fechaCorta = (fecha) => fecha.split('-').reverse().join('/')

function Indicador({ etiqueta, valor, detalle, alerta = false }) {
  return (
    <div className={`tarjeta p-4 ${alerta ? 'border-red-200' : ''}`}>
      <p className="text-sm text-texto-suave">{etiqueta}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${alerta ? 'text-red-700' : ''}`}>{valor ?? '—'}</p>
      {detalle && <div className="mt-0.5 text-xs text-texto-suave">{detalle}</div>}
    </div>
  )
}

function Navegador({ texto }) {
  const movil = /Android|iOS/.test(texto)
  const Icono = movil ? Smartphone : Monitor
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icono size={16} strokeWidth={1.75} className="shrink-0 text-slate-400" aria-hidden="true" />
      {texto}
    </span>
  )
}

// Nombre + correo; si el correo no corresponde a ninguna cuenta, se aclara
function Usuario({ registro }) {
  if (!registro.usuario) {
    return (
      <div className="min-w-0">
        <p className="break-all font-medium">{registro.correo}</p>
        <p className="text-xs text-texto-suave">Correo no registrado</p>
      </div>
    )
  }
  return (
    <div className="min-w-0">
      <p className="font-medium">
        {registro.usuario.nombreCompleto}
        <span className="ml-2 text-xs font-normal text-texto-suave">{NOMBRES_ROL[registro.usuario.rol]}</span>
      </p>
      <p className="break-all text-sm text-texto-suave">{registro.correo}</p>
    </div>
  )
}

export default function LogAccesos() {
  const [hoy, setHoy] = useState(null)
  const [resumen, setResumen] = useState(null)

  // Filtros (buscar e IP se envían 300 ms después de dejar de escribir)
  const [buscar, setBuscar] = useState('')
  const [ip, setIp] = useState('')
  const [evento, setEvento] = useState('')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [pagina, setPagina] = useState(1)
  const [limite, setLimite] = useState(20)

  const [resultado, setResultado] = useState(null) // { datos, total }
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [descargando, setDescargando] = useState(false)

  const errorRango = desde && hasta && desde > hasta ? 'La fecha "desde" no puede ser posterior a "hasta".' : ''

  // "Hoy" lo da el backend (hora de Bolivia); por defecto se ven los últimos 7 días
  useEffect(() => {
    api
      .get('/reservas/parametros')
      .then(({ data }) => {
        setHoy(data.hoy)
        setDesde(sumarDiasAFecha(data.hoy, -6))
        setHasta(data.hoy)
      })
      .catch((e) => setError(mensajeError(e)))
  }, [])

  const cargarResumen = useCallback(() => {
    api
      .get('/log-accesos/resumen')
      .then(({ data }) => setResumen(data))
      .catch((e) => setError(mensajeError(e)))
  }, [])

  useEffect(cargarResumen, [cargarResumen])

  // Filtros que se envían al backend (los mismos para la lista y el PDF)
  const filtros = useCallback(() => {
    const params = {}
    if (buscar.trim()) params.buscar = buscar.trim()
    if (ip.trim()) params.ip = ip.trim()
    if (evento) params.evento = evento
    if (desde) params.desde = desde
    if (hasta) params.hasta = hasta
    return params
  }, [buscar, ip, evento, desde, hasta])

  const cargar = useCallback(async () => {
    if (errorRango) return
    setCargando(true)
    setError('')
    try {
      const { data } = await api.get('/log-accesos', { params: { ...filtros(), page: pagina, limit: limite } })
      setResultado(data)
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setCargando(false)
    }
  }, [filtros, pagina, limite, errorRango])

  useEffect(() => {
    if (!hoy) return // espera a conocer el rango por defecto
    const espera = setTimeout(cargar, 300)
    return () => clearTimeout(espera)
  }, [cargar, hoy])

  // Al cambiar un filtro se vuelve a la primera página
  function cambiarFiltro(asignar) {
    return (valor) => {
      asignar(valor)
      setPagina(1)
    }
  }

  function elegirRango(nuevoDesde, nuevoHasta) {
    setDesde(nuevoDesde)
    setHasta(nuevoHasta)
    setPagina(1)
  }

  function limpiarFiltros() {
    setBuscar('')
    setIp('')
    setEvento('')
    elegirRango('', '')
  }

  function actualizar() {
    cargarResumen()
    cargar()
  }

  async function descargarPdf() {
    setDescargando(true)
    setError('')
    try {
      const rango = desde || hasta ? `-${desde || 'inicio'}-a-${hasta || 'hoy'}` : ''
      await descargarArchivo('/log-accesos/pdf', `log-accesos${rango}.pdf`, filtros())
    } catch (e) {
      setError(e.message)
    } finally {
      setDescargando(false)
    }
  }

  const atajos = hoy
    ? [
        { texto: 'Hoy', desde: hoy, hasta: hoy },
        { texto: 'Últimos 7 días', desde: sumarDiasAFecha(hoy, -6), hasta: hoy },
        { texto: 'Todas las fechas', desde: '', hasta: '' },
      ]
    : []
  const hayFiltros = buscar || ip || evento || desde || hasta
  const registros = resultado?.datos ?? []

  return (
    <div className="max-w-6xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="titulo-pagina">Log de accesos</h1>
          <p className="mt-1 text-sm text-texto-suave">Ingresos, salidas, intentos fallidos y bloqueos. Horas en hora de Bolivia.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={actualizar} className="boton-secundario" aria-label="Actualizar">
            <RotateCw size={18} strokeWidth={1.75} />
            <span className="sm:hidden lg:inline">Actualizar</span>
          </button>
          <button onClick={descargarPdf} disabled={descargando || Boolean(errorRango)} className="boton-primario flex-1 whitespace-nowrap sm:flex-none">
            <FileDown size={18} strokeWidth={1.75} />
            {descargando ? 'Generando...' : 'Descargar PDF'}
          </button>
        </div>
      </div>

      {/* Indicadores */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador etiqueta="Ingresos de hoy" valor={resumen?.ingresosHoy} />
        <Indicador etiqueta="Intentos fallidos" valor={resumen?.intentosFallidos24h} detalle="Últimas 24 horas" />
        <Indicador etiqueta="Bloqueos" valor={resumen?.bloqueos24h} detalle="Últimas 24 horas" />
        <Indicador
          etiqueta="Cuentas bloqueadas"
          valor={resumen?.cuentasBloqueadas}
          alerta={resumen?.cuentasBloqueadas > 0}
          detalle={
            resumen?.cuentasBloqueadas > 0 ? (
              <Link to="/usuarios" className="enlace">Ver en Usuarios</Link>
            ) : (
              'En este momento'
            )
          }
        />
      </div>

      {/* Filtros */}
      <div className="tarjeta mb-4 space-y-4 p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
          <div className="relative">
            <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="campo pl-10"
              placeholder="Buscar por nombre o correo"
              aria-label="Buscar por nombre o correo"
              value={buscar}
              onChange={(e) => cambiarFiltro(setBuscar)(e.target.value)}
              maxLength={120}
            />
          </div>
          <input
            className="campo"
            placeholder="IP, por ejemplo 192.168"
            aria-label="Filtrar por IP"
            value={ip}
            onChange={(e) => cambiarFiltro(setIp)(e.target.value)}
            maxLength={60}
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por evento">
          <button type="button" onClick={() => cambiarFiltro(setEvento)('')} aria-pressed={!evento} className={claseChip(!evento)}>
            Todos los eventos
          </button>
          {Object.entries(EVENTOS).map(([clave, e]) => (
            <button key={clave} type="button" onClick={() => cambiarFiltro(setEvento)(clave)} aria-pressed={evento === clave} className={claseChip(evento === clave)}>
              {e.texto}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-borde pt-4 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="etiqueta" htmlFor="log-desde">Desde</label>
              <input id="log-desde" type="date" className="campo" value={desde} max={hasta || hoy || undefined} onChange={(e) => elegirRango(e.target.value, hasta)} />
            </div>
            <div>
              <label className="etiqueta" htmlFor="log-hasta">Hasta</label>
              <input id="log-hasta" type="date" className="campo" value={hasta} min={desde || undefined} max={hoy || undefined} onChange={(e) => elegirRango(desde, e.target.value)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Atajos de fechas">
            {atajos.map((a) => {
              const activo = a.desde === desde && a.hasta === hasta
              return (
                <button key={a.texto} type="button" onClick={() => elegirRango(a.desde, a.hasta)} aria-pressed={activo} className={claseChip(activo)}>
                  {a.texto}
                </button>
              )
            })}
          </div>
          {hayFiltros && (
            <button type="button" onClick={limpiarFiltros} className="enlace py-2 text-sm sm:ml-auto">
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      <Alerta>{errorRango || error}</Alerta>

      {!resultado ? (
        cargando && <p className="text-sm text-texto-suave">Cargando registros...</p>
      ) : registros.length === 0 ? (
        <div className="tarjeta p-8 text-center text-sm text-texto-suave">
          No hay registros con estos filtros.
          {hayFiltros && (
            <button type="button" onClick={limpiarFiltros} className="enlace ml-1">
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <div className={`space-y-4 transition-opacity ${cargando ? 'opacity-60' : ''}`}>
          {/* Tabla (PC) */}
          <div className="tarjeta hidden overflow-x-auto md:block">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Fecha y hora</th>
                  <th>Usuario</th>
                  <th>Evento</th>
                  <th>IP</th>
                  <th>Navegador</th>
                </tr>
              </thead>
              <tbody>
                {registros.map((r) => (
                  <tr key={r.id} className="transition-colors hover:bg-slate-50">
                    <td className="whitespace-nowrap">
                      <p className="tabular-nums">{fechaCorta(r.fecha)}</p>
                      <p className="text-sm text-texto-suave tabular-nums">{r.hora}</p>
                    </td>
                    <td><Usuario registro={r} /></td>
                    <td className="whitespace-nowrap"><span className={EVENTOS[r.evento].badge}>{EVENTOS[r.evento].texto}</span></td>
                    <td className="whitespace-nowrap text-texto-suave tabular-nums">{r.ip}</td>
                    <td className="text-sm text-texto-suave"><Navegador texto={r.navegador} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tarjetas (celular) */}
          <ul className="space-y-3 md:hidden">
            {registros.map((r) => (
              <li key={r.id} className="tarjeta p-4">
                <div className="mb-2 flex items-start justify-between gap-3">
                  <Usuario registro={r} />
                  <span className={`${EVENTOS[r.evento].badge} shrink-0`}>{EVENTOS[r.evento].texto}</span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-borde pt-2 text-sm text-texto-suave">
                  <span className="tabular-nums">
                    {formatearFecha(r.fecha, { day: 'numeric', month: 'short' })}, {r.hora}
                  </span>
                  <span className="tabular-nums">{r.ip}</span>
                  <Navegador texto={r.navegador} />
                </div>
              </li>
            ))}
          </ul>

          <Paginador
            pagina={pagina}
            limite={limite}
            total={resultado.total}
            onPagina={(p) => {
              setPagina(p)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            onLimite={(n) => {
              setLimite(n)
              setPagina(1)
            }}
          />
        </div>
      )}
    </div>
  )
}
