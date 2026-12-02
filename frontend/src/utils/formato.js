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

// Fecha "AAAA-MM-DD" con las opciones de toLocaleDateString (sin problemas de zona horaria)
export function formatearFecha(fecha, opciones) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-BO', opciones)
}

// 1 → "1 persona", 4 → "4 personas"
export function formatearPersonas(n) {
  return `${n} ${n === 1 ? 'persona' : 'personas'}`
}

// 120 → "2 horas", 90 → "90 minutos"
export function formatearDuracion(minutos) {
  if (minutos % 60 !== 0) return `${minutos} minutos`
  const horas = minutos / 60
  return horas === 1 ? '1 hora' : `${horas} horas`
}
