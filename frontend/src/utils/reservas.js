// Texto y badge de cada estado de reserva
export const ESTADOS_RESERVA = {
  PENDIENTE: { texto: 'Pendiente', badge: 'badge-amarillo' },
  CONFIRMADA: { texto: 'Confirmada', badge: 'badge-verde' },
  RECHAZADA: { texto: 'Rechazada', badge: 'badge-rojo' },
  CANCELADA: { texto: 'Cancelada', badge: 'badge-gris' },
  ASISTIO: { texto: 'Asistió', badge: 'badge-verde' },
  NO_ASISTIO: { texto: 'No asistió', badge: 'badge-rojo' },
}

// Orden de los contadores de la bandeja de Recepción (textos en plural)
export const CONTADORES_RESERVA = [
  { estado: 'PENDIENTE', texto: 'Pendientes' },
  { estado: 'CONFIRMADA', texto: 'Confirmadas' },
  { estado: 'ASISTIO', texto: 'Asistió' },
  { estado: 'NO_ASISTIO', texto: 'No asistió' },
  { estado: 'RECHAZADA', texto: 'Rechazadas' },
  { estado: 'CANCELADA', texto: 'Canceladas' },
]

// "2026-12-01" + 1 → "2026-12-02". Solo aritmética de calendario (no decide qué día es hoy:
// "hoy" siempre lo da el backend).
export function sumarDiasAFecha(fecha, dias) {
  const [anio, mes, dia] = fecha.split('-').map(Number)
  const d = new Date(Date.UTC(anio, mes - 1, dia + dias))
  return d.toISOString().slice(0, 10)
}

// Celular boliviano: 8 dígitos, empieza con 6 o 7
export const PATRON_CELULAR = /^[67]\d{7}$/
