const colores = {
  error: 'bg-red-50 text-red-700 border-red-200',
  exito: 'bg-green-50 text-green-700 border-green-200',
  aviso: 'bg-amber-50 text-amber-800 border-amber-200',
}

export default function Alerta({ tipo = 'error', children }) {
  if (!children) return null
  return <div className={`rounded-lg border p-3 text-sm mb-4 ${colores[tipo]}`}>{children}</div>
}
