import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

// Gráficos de una sola serie (skill dataviz): barras finas (máx. 24 px) con la punta redondeada
// en el color de acento, grilla tenue de 1 px, ejes en el gris del texto secundario y tooltip.
// Sin leyenda: el título de cada gráfico dice qué se muestra.
const COLOR_SERIE = '#C2410C'
const COLOR_EJE = '#64748B'
const COLOR_GRILLA = '#E2E8F0'
const ESTILO_EJE = { fill: COLOR_EJE, fontSize: 12 }

// Tooltip con el estilo de las tarjetas
function Globo({ active, payload, label, formatoEtiqueta, unidad }) {
  if (!active || !payload?.length) return null
  const valor = payload[0].value
  return (
    <div className="rounded-lg border border-borde bg-white px-3 py-2 text-sm shadow-md">
      <p className="text-texto-suave">{formatoEtiqueta ? formatoEtiqueta(label) : label}</p>
      <p className="font-semibold tabular-nums">
        {valor} {unidad(valor)}
      </p>
    </div>
  )
}

const reservasTexto = (n) => (n === 1 ? 'reserva' : 'reservas')

// Columnas verticales (reservas por día, por hora y el mini gráfico del Inicio)
export function GraficoColumnas({ datos, claveX, formatoX, formatoTooltip, alto = 260, compacto = false, etiquetaAria }) {
  return (
    <div role="img" aria-label={etiquetaAria} style={{ height: alto }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={datos} margin={{ top: compacto ? 18 : 8, right: 4, bottom: 0, left: compacto ? 4 : -16 }}>
          {!compacto && <CartesianGrid vertical={false} stroke={COLOR_GRILLA} />}
          <XAxis
            dataKey={claveX}
            tickFormatter={formatoX}
            tick={ESTILO_EJE}
            tickLine={false}
            axisLine={{ stroke: COLOR_GRILLA }}
            interval="preserveStartEnd"
            minTickGap={compacto ? 0 : 12}
          />
          {!compacto && <YAxis allowDecimals={false} tick={ESTILO_EJE} tickLine={false} axisLine={false} width={40} />}
          <Tooltip
            cursor={{ fill: '#F1F5F9' }}
            content={<Globo formatoEtiqueta={formatoTooltip} unidad={reservasTexto} />}
            isAnimationActive={false}
          />
          <Bar dataKey="total" fill={COLOR_SERIE} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false}>
            {/* En el mini gráfico, el valor sobre cada columna (son solo 7) */}
            {compacto && <LabelList dataKey="total" position="top" fill="#1E293B" fontSize={12} />}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

// Barras horizontales con el valor en la punta (reservas por estado)
export function GraficoBarrasHorizontales({ datos, claveY, alto = 260, etiquetaAria }) {
  return (
    <div role="img" aria-label={etiquetaAria} style={{ height: alto }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={datos} layout="vertical" margin={{ top: 0, right: 36, bottom: 0, left: 0 }}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey={claveY} tick={ESTILO_EJE} tickLine={false} axisLine={false} width={84} />
          <Tooltip
            cursor={{ fill: '#F1F5F9' }}
            content={<Globo unidad={reservasTexto} />}
            isAnimationActive={false}
          />
          <Bar dataKey="total" fill={COLOR_SERIE} radius={[0, 4, 4, 0]} maxBarSize={20} isAnimationActive={false}>
            <LabelList dataKey="total" position="right" fill="#1E293B" fontSize={12} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

// Vista de tabla de un gráfico (accesible y para ver los números exactos)
export function TablaDatos({ titulo, filas }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="enlace cursor-pointer select-none">Ver como tabla</summary>
      <div className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-borde">
        <table className="tabla">
          <thead>
            <tr>
              <th>{titulo}</th>
              <th className="text-right">Reservas</th>
            </tr>
          </thead>
          <tbody>
            {filas.map(([etiqueta, valor]) => (
              <tr key={etiqueta}>
                <td>{etiqueta}</td>
                <td className="text-right tabular-nums">{valor}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
