// Helper ÚNICO para "ahora" y "hoy" en la zona horaria del restaurante.
// Todas las validaciones de fechas y horas (reservas, carta) deben usar estas funciones,
// nunca new Date() directamente: así el resultado es el mismo aunque el servidor
// esté en otro país (por ejemplo, un hosting en UTC).
//
// Bolivia (America/La_Paz) está siempre en UTC-4 y no tiene horario de verano,
// por eso basta con trabajar con fechas "AAAA-MM-DD" y minutos desde la medianoche.

const ZONA = process.env.ZONA_HORARIA || 'America/La_Paz';

// Nombre de la zona, para usarla también en SQL (AT TIME ZONE)
export const ZONA_HORARIA = ZONA;

const formato = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export interface Ahora {
  fecha: string; // "2026-12-01"
  hora: string; // "20:45"
  minutos: number; // minutos desde la medianoche (20:45 → 1245)
}

// Fecha y hora actuales en la zona del restaurante
export function ahora(): Ahora {
  const partes = Object.fromEntries(formato.formatToParts(new Date()).map((p) => [p.type, p.value]));
  const hora = `${partes.hour}:${partes.minute}`;
  return { fecha: `${partes.year}-${partes.month}-${partes.day}`, hora, minutos: aMinutos(hora) };
}

// Un instante guardado (timestamptz, por ejemplo fecha_hora del log) en la zona del restaurante:
// { fecha: "2026-12-01", hora: "19:31:39" }
const formatoConSegundos = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
export function enZona(instante: Date) {
  const p = Object.fromEntries(formatoConSegundos.formatToParts(instante).map((x) => [x.type, x.value]));
  return { fecha: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}:${p.second}` };
}

// Fecha de hoy "AAAA-MM-DD" en la zona del restaurante
export function fechaHoy(): string {
  return ahora().fecha;
}

// "11:30" (o "11:30:00") → 690 minutos desde la medianoche
export function aMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

// 690 → "11:30"
export function aHora(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// "2026-12-01" + 30 días → "2026-12-31" (cálculo de calendario, sin zona horaria)
export function sumarDias(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split('-').map(Number);
  const resultado = new Date(Date.UTC(a, m - 1, d + dias));
  return resultado.toISOString().slice(0, 10);
}

// Días entre dos fechas "AAAA-MM-DD" (negativo si "hasta" es anterior)
export function diasEntre(desde: string, hasta: string): number {
  const aUtc = (f: string) => {
    const [a, m, d] = f.split('-').map(Number);
    return Date.UTC(a, m - 1, d);
  };
  return Math.round((aUtc(hasta) - aUtc(desde)) / 86_400_000);
}

// Minutos que faltan desde ahora hasta una fecha y hora del restaurante (negativo si ya pasó)
export function minutosHasta(fecha: string, hora: string): number {
  const actual = ahora();
  return diasEntre(actual.fecha, fecha) * 1440 + aMinutos(hora) - actual.minutos;
}

// true si el texto es una fecha real "AAAA-MM-DD" (rechaza 2026-02-30)
export function esFechaValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false;
  return sumarDias(fecha, 0) === fecha;
}
