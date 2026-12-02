// Fecha de hoy (AAAA-MM-DD) en la zona horaria del restaurante.
// Se usa la zona del .env para que "hoy" sea el mismo día aunque el servidor
// esté en otro país (por ejemplo, en un hosting en UTC).
export function fechaHoy(): string {
  const zona = process.env.ZONA_HORARIA || 'America/La_Paz';
  // El formato en-CA devuelve justo AAAA-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona }).format(new Date());
}
