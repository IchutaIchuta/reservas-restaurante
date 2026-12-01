import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react'

const estilos = {
  error: { clases: 'border-red-200 bg-red-50 text-red-700', Icono: CircleAlert },
  exito: { clases: 'border-green-200 bg-green-50 text-green-700', Icono: CircleCheck },
  aviso: { clases: 'border-amber-200 bg-amber-50 text-amber-800', Icono: TriangleAlert },
}

export default function Alerta({ tipo = 'error', children }) {
  if (!children) return null
  const { clases, Icono } = estilos[tipo]
  return (
    <div role="alert" className={`mb-4 flex gap-2 rounded-lg border p-3 text-sm ${clases}`}>
      <Icono size={18} strokeWidth={1.75} className="mt-px shrink-0" />
      <div>{children}</div>
    </div>
  )
}
