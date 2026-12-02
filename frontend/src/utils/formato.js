// Precio en bolivianos: 75 → "Bs 75,00"
const formatoPrecio = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function formatearPrecio(precio) {
  return `Bs ${formatoPrecio.format(precio)}`
}

// Fecha "AAAA-MM-DD" → "martes 1 de diciembre"
export function formatearFechaLarga(fecha) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' })
}
